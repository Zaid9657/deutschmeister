-- Replay equivalent. Production updated and renamed the existing policy in place.
-- Keep replacement inside the transaction for migration scanner compatibility.
-- Keep this schema outside the PostgREST exposed schema list.
begin;
create schema dm_reading;
revoke all on schema dm_reading from public, anon, authenticated;

-- No actor parameter. Only verified Auth claims identify the caller.
create function dm_reading.allowed_levels() returns text[]
language plpgsql stable security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  claim_sid text := auth.jwt()->>'session_id';
  levels text[] := array['a1.1','a1.2','a2.1','a2.2','b1.1','b1.2','b2.1','b2.2'];
  pricing_from constant timestamptz := '2026-11-28 11:00:00+00';
  owned text[];
begin
  if actor is null then return array[]::text[]; end if;
  if exists (select from public.profiles where id=actor and subscription_tier='premium')
    or exists (
      select from (
        select * from public.subscriptions where user_id=actor
        order by subscription_end desc nulls last limit 1
      ) s
      where s.status in ('active','on_trial','cancelled','past_due','paused')
        and s.subscription_end > now()
        and coalesce(s.subscription_start,s.created_at) <
          case when s.plan_type in ('course','grant') then pricing_from
               else '2026-11-10 00:00:00+00'::timestamptz end
    )
    or exists (select from public.purchases where user_id=actor and status='active'
               and created_at < pricing_from and access_until > now())
  then return levels; end if;

  if claim_sid ~ '^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$' then
    if exists (select from dm_edition.current_sessions s where s.user_id=actor and s.sid=claim_sid::uuid)
    then return levels; end if;
  end if;

  select array_agg(distinct l) into owned
  from unnest(levels) l
  join public.purchases p on p.user_id=actor and p.status='active'
    and (p.product_key in ('all_access','course_alle','course_'||split_part(l,'.',1),
                          'course_'||replace(l,'.','_'))
         or (l='a1.2' and p.product_key in ('a1_complete','a1_exam_pack')));
  return coalesce(owned,array[]::text[]);
end;
$$;
revoke all on function dm_reading.allowed_levels() from public, anon, authenticated;
grant execute on function dm_reading.allowed_levels() to authenticated;

alter table public.reading_lessons enable row level security;
drop policy "Reading lessons readable by authenticated" on public.reading_lessons;
create policy "Reading lessons by entitlement" on public.reading_lessons for select
  to authenticated using (level='a1.1' or level = any ((select dm_reading.allowed_levels())::text[]));
commit;
