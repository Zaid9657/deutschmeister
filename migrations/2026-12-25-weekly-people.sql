-- ============================================================================
-- DRAFT / NOT APPLIED. OWNER-APPLIED.
--
-- What it adds: one new function, public.weekly_people_metrics(), for the
-- Monday mail (netlify/functions/weekly-truth.mjs). weekly_truth_metrics()
-- counts events of the last days: how many signed up, how many courses were
-- sold. It cannot say what became of the PEOPLE of one sign-up week. This one
-- does: signed up, confirmed within a day, back on a second day, bought,
-- refunded, bought again. It also counts the courses A2.1 to B2.2, which save
-- in their own tables and were missing from every figure.
--
-- Nothing existing changes: no table, no policy, no data, and
-- weekly_truth_metrics() stays as it is. Until this is applied, the Monday
-- mail reads exactly as before. No deploy order: apply it before or after.
--
-- What each number means (always people, never orders or clicks)
--   week               sign-up week, Monday to Sunday, German time. The eight
--                      complete weeks before the running one.
--   signed_up          accounts created. Deleted accounts are gone from it.
--   with_google        of these, signed up with Google (confirmed at once).
--   confirmed_1d       address confirmed within 24 hours of the sign-up.
--   second_day         used something on two different German calendar days
--                      within 14 days of the sign-up.
--   second_day_final   false while those 14 days are still running for some of
--                      the week's people: the number can only grow.
--   bought             paid at least one order above 0 euros (public.purchases:
--                      courses and packs; not the old subscriptions).
--   refunded           at least one of those paid orders was refunded.
--   bought_again       two or more paid orders that were not refunded. An
--                      exchange (one refunded, one kept) is not a second sale.
--   ever               the same three money counts over all accounts.
--   courses            A2.1 to B2.2, last 7 days: people who worked in the
--                      course, and lesson parts whose recap they reached. The
--                      owner's free seats (dm_edition.seats) are left out.
--                      null when those tables cannot be read; their days are
--                      then missing from second_day too, and the mail says so.
--
-- Known limits: a saved place keeps only its LAST date, so a return to the same
-- lesson part counts once. The owner's own test accounts count as people.
--
-- Security: SECURITY DEFINER, because it reads auth.users. EXECUTE is revoked
-- from PUBLIC, anon and authenticated and granted to service_role only. It
-- returns counts by week: no address, no name, no id.
--
-- How to test after applying:
--   SELECT jsonb_pretty(public.weekly_people_metrics());
--   SELECT proacl FROM pg_proc WHERE proname = 'weekly_people_metrics';
--     -- only the owner and service_role
-- Rollback: DROP FUNCTION IF EXISTS public.weekly_people_metrics();
--   The mail then goes back to its old text by itself.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.weekly_people_metrics()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  this_week  date := date_trunc('week', now() AT TIME ZONE 'Europe/Berlin')::date;
  first_week date := date_trunc('week', now() AT TIME ZONE 'Europe/Berlin')::date - 56;
  newer_days jsonb; -- [{u, t}]: who worked in A2.1 to B2.2, and when
  courses    jsonb; -- null: those tables could not be read
  answer     jsonb;
BEGIN
  -- The dm_edition tables were made outside migrations/. EXECUTE, so a missing
  -- or changed table costs these two figures and not the whole Monday mail.
  BEGIN
    EXECUTE $q$
      SELECT coalesce(jsonb_agg(jsonb_build_object('u', p.user_id, 't', p.touched)), '[]'::jsonb)
      FROM dm_edition.level_places p
      WHERE p.touched >= $1
    $q$ INTO newer_days USING (first_week::timestamp AT TIME ZONE 'Europe/Berlin');

    EXECUTE $q$
      SELECT jsonb_agg(to_jsonb(c) ORDER BY c.level)
      FROM (
        SELECT l.level,
               count(DISTINCT p.user_id) AS learners_7d,
               count(p.name) FILTER (WHERE p.name LIKE 'pilot-recap-%') AS parts_finished_7d
        FROM (VALUES ('a2.1', 'a21'), ('a2.2', 'a22'), ('b1.1', 'b11'),
                     ('b1.2', 'b12'), ('b2.1', 'b21'), ('b2.2', 'b22')) AS l (level, slug)
        LEFT JOIN dm_edition.level_places p
               ON p.slug = l.slug
              AND p.touched > now() - interval '7 days'
              AND NOT EXISTS (SELECT 1 FROM dm_edition.seats s WHERE s.user_id = p.user_id)
        GROUP BY l.level
      ) c
    $q$ INTO courses;
  EXCEPTION
    WHEN undefined_table OR undefined_column OR invalid_schema_name OR insufficient_privilege THEN
      newer_days := NULL;
      courses := NULL;
  END;

  WITH
  people AS (
    SELECT u.id, u.created_at, u.email_confirmed_at,
           coalesce(u.raw_app_meta_data ->> 'provider', '') = 'google' AS google,
           date_trunc('week', u.created_at AT TIME ZONE 'Europe/Berlin')::date AS week
    FROM auth.users u
    WHERE u.created_at >= (first_week::timestamp AT TIME ZONE 'Europe/Berlin')
      AND u.created_at <  (this_week::timestamp AT TIME ZONE 'Europe/Berlin')
  ),
  acts AS (
    SELECT user_id, created_at AS ts FROM public.lesson_attempts
    UNION ALL SELECT user_id, updated_at FROM public.lesson_progress
    UNION ALL SELECT user_id, created_at FROM public.user_grammar_progress
    UNION ALL SELECT user_id, last_accessed FROM public.user_grammar_progress
    UNION ALL SELECT user_id, completed_at FROM public.user_listening_progress
    UNION ALL SELECT user_id, last_read_at FROM public.user_reading_progress
    UNION ALL SELECT user_id, created_at FROM public.speaking_sessions
    UNION ALL SELECT user_id, created_at FROM public.writing_submissions
    UNION ALL SELECT user_id, created_at FROM public.exam_attempts
    UNION ALL SELECT user_id, used_at FROM public.xray_usage
    UNION ALL SELECT (d ->> 'u')::uuid, (d ->> 't')::timestamptz
              FROM jsonb_array_elements(coalesce(newer_days, '[]'::jsonb)) AS d
  ),
  days AS (
    SELECT p.id AS user_id, count(DISTINCT (a.ts AT TIME ZONE 'Europe/Berlin')::date) AS n
    FROM people p
    JOIN acts a ON a.user_id = p.id
    WHERE a.ts >= p.created_at AND a.ts < p.created_at + interval '14 days'
    GROUP BY p.id
  ),
  buyers AS (
    SELECT user_id,
           count(*) FILTER (WHERE status = 'refunded') AS refunded,
           count(*) FILTER (WHERE status <> 'refunded') AS kept
    FROM public.purchases
    WHERE coalesce(price_paid, 0) > 0
    GROUP BY user_id
  ),
  weeks AS (
    SELECT w.week,
           count(p.id) AS signed_up,
           count(p.id) FILTER (WHERE p.google) AS with_google,
           count(p.id) FILTER (WHERE p.email_confirmed_at <= p.created_at + interval '24 hours') AS confirmed_1d,
           count(p.id) FILTER (WHERE d.n >= 2) AS second_day,
           ((w.week + 21)::timestamp AT TIME ZONE 'Europe/Berlin') <= now() AS second_day_final,
           count(b.user_id) AS bought,
           count(b.user_id) FILTER (WHERE b.refunded > 0) AS refunded,
           count(b.user_id) FILTER (WHERE b.kept >= 2) AS bought_again
    FROM (SELECT first_week + 7 * g AS week FROM generate_series(0, 7) AS g) w
    LEFT JOIN people p ON p.week = w.week
    LEFT JOIN days d ON d.user_id = p.id
    LEFT JOIN buyers b ON b.user_id = p.id
    GROUP BY w.week
  )
  SELECT jsonb_build_object(
    'weeks', (SELECT jsonb_agg(to_jsonb(weeks) ORDER BY weeks.week DESC) FROM weeks),
    'ever', (SELECT jsonb_build_object(
      'bought', count(*),
      'refunded', count(*) FILTER (WHERE refunded > 0),
      'bought_again', count(*) FILTER (WHERE kept >= 2)) FROM buyers),
    'courses', courses
  ) INTO answer;

  RETURN answer;
END;
$function$;

REVOKE ALL ON FUNCTION public.weekly_people_metrics() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.weekly_people_metrics() TO service_role;
