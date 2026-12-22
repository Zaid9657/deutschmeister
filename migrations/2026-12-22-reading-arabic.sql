-- Translations are loaded independently, never stored in the public repository.
create table public.reading_arabic (
  id uuid primary key references public.reading_lessons(id) on delete cascade,
  level text not null check (level in ('a1.2','a2.1','a2.2','b1.1','b1.2','b2.1','b2.2')),
  terms jsonb not null check (jsonb_typeof(terms)='object')
);
alter table public.reading_arabic enable row level security;
revoke all on public.reading_arabic from public,anon,authenticated,service_role;
grant select on public.reading_arabic to service_role;
