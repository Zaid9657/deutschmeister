-- ============================================================================
-- PROPOSAL, NOT APPLIED. Owner decision required. Do not run from CI or an agent.
-- (2026-12-11, AN-004 follow-up from the batch 4/5 review, finding M1)
--
-- Problem: every on-site door (level-test, save-progress-first, grammar, ...)
-- stores acquisition_medium = 'onsite'. weekly_truth_metrics() groups signups
-- and purchases by acquisition_source only, so an internal door is listed as if
-- it were an outside source in the Monday mail.
--
-- Change: a row whose acquisition_medium is 'onsite' is keyed 'onsite:<source>';
-- everything else is keyed as before ('untracked' for a NULL source). It is the
-- same rule as netlify/functions/_shared/acquisitionKey.mjs (admin Marketing page).
-- Only the three source groupings (aq_s, aq_s30, aq_p) differ from the current
-- definition in migrations/2026-09-20-acquisition-attribution.sql; every other
-- key of the function is unchanged. Campaign grouping (aq_c) is left alone.
--
-- Rollback: re-run the CREATE OR REPLACE FUNCTION block of
-- migrations/2026-09-20-acquisition-attribution.sql.
-- Apply by hand, as the owner (see migrations/README.md), then test:
--   SELECT public.weekly_truth_metrics()->'acquisition';
-- ============================================================================

CREATE OR REPLACE FUNCTION public.weekly_truth_metrics()
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $function$
  WITH
  u AS (
    SELECT count(*) AS total,
           count(email_confirmed_at) AS confirmed,
           count(*) FILTER (WHERE created_at > now() - interval '7 days') AS signups_7d,
           count(*) FILTER (WHERE created_at > now() - interval '30 days') AS signups_30d
    FROM auth.users
  ),
  s AS (
    SELECT count(*) FILTER (WHERE subscription_end > now() AND plan_type IN ('monthly','yearly','quarterly') AND coalesce(price_paid,0) > 0 AND status = 'active') AS paying,
           count(*) FILTER (WHERE subscription_end > now() AND plan_type IN ('monthly','yearly','quarterly') AND coalesce(price_paid,0) > 0 AND status <> 'active') AS at_risk,
           count(*) FILTER (WHERE subscription_end > now() AND plan_type IN ('monthly','yearly','quarterly')) AS live_any,
           count(*) FILTER (WHERE subscription_end > now() AND plan_type = 'course') AS course_pro_windows,
           round(coalesce(sum(CASE WHEN subscription_end > now() AND coalesce(price_paid,0) > 0 AND status = 'active' THEN
             CASE plan_type WHEN 'yearly' THEN price_paid/12 WHEN 'quarterly' THEN price_paid/3 WHEN 'monthly' THEN price_paid ELSE 0 END END), 0), 2) AS mrr
    FROM public.subscriptions
  ),
  p AS (
    SELECT count(*) FILTER (WHERE created_at > now() - interval '7 days') AS sales_7d,
           coalesce(sum(price_paid) FILTER (WHERE created_at > now() - interval '7 days'), 0) AS revenue_7d,
           count(*) AS sales_all,
           coalesce(sum(price_paid), 0) AS revenue_all
    FROM public.purchases WHERE status = 'active'
  ),
  pb AS (
    SELECT coalesce(jsonb_object_agg(product_key, n), '{}'::jsonb) AS j
    FROM (SELECT product_key, count(*) AS n FROM public.purchases
          WHERE status = 'active' AND created_at > now() - interval '7 days' GROUP BY product_key) t
  ),
  g AS (
    SELECT count(DISTINCT user_id) AS active_users_7d
    FROM public.user_grammar_progress
    WHERE coalesce(last_accessed, created_at) > now() - interval '7 days'
  ),
  f AS (
    SELECT user_id, min(created_at) AS first_at, count(*) AS topics
    FROM public.user_grammar_progress GROUP BY user_id
  ),
  o AS (
    SELECT count(*) FILTER (WHERE first_at > now() - interval '14 days') AS new_cohort_14d,
           count(*) FILTER (WHERE first_at > now() - interval '14 days' AND topics = 1) AS one_and_done_14d
    FROM f
  ),
  l AS (
    SELECT coalesce(jsonb_object_agg(kind, n), '{}'::jsonb) AS j
    FROM (SELECT kind, count(*) AS n FROM public.lifecycle_emails
          WHERE sent_at > now() - interval '7 days' GROUP BY kind) t
  ),
  w AS (
    SELECT count(*) AS total_7d,
           count(*) FILTER (WHERE processed = false) AS failed_7d
    FROM public.webhook_logs WHERE created_at > now() - interval '7 days'
  ),
  a AS (
    SELECT (SELECT count(*) FROM public.speaking_sessions WHERE created_at > now() - interval '7 days') AS speaking_7d,
           (SELECT count(*) FROM public.writing_submissions WHERE created_at > now() - interval '7 days') AS writing_7d,
           (SELECT count(*) FROM public.exam_attempts WHERE created_at > now() - interval '7 days') AS exams_7d,
           (SELECT count(*) FROM public.xray_usage WHERE used_at > now() - interval '7 days') AS xray_7d
  ),
  cp AS (
    SELECT user_id, lower(level) AS level, lektion_id, status, completed_at, updated_at
    FROM public.lesson_progress
    WHERE lower(level) = 'a1.1'
  ),
  cf AS (
    SELECT count(*) FILTER (WHERE lektion_id = 'a1.1-l01' AND updated_at > now() - interval '14 days') AS l01_started,
           count(*) FILTER (WHERE lektion_id = 'a1.1-l01' AND status IN ('complete','gold') AND completed_at > now() - interval '14 days') AS l01_finished,
           count(*) FILTER (WHERE lektion_id = 'a1.1-l02' AND updated_at > now() - interval '14 days') AS l02_started,
           count(*) FILTER (WHERE lektion_id = 'a1.1-l03' AND status IN ('complete','gold') AND completed_at > now() - interval '14 days') AS l03_finished,
           count(*) FILTER (WHERE lektion_id = 'a1.1-l12' AND status IN ('complete','gold') AND completed_at > now() - interval '14 days') AS l12_finished,
           count(*) FILTER (WHERE lektion_id = 'a1.1-cp1' AND status IN ('complete','gold') AND completed_at > now() - interval '14 days') AS checkpoint1_passed,
           count(DISTINCT user_id) FILTER (WHERE updated_at > now() - interval '7 days') AS active_learners_7d
    FROM cp
  ),
  co AS (
    SELECT count(*) AS one_and_done_14d
    FROM (
      SELECT user_id
      FROM public.lesson_progress
      GROUP BY user_id
      HAVING count(*) = 1
         AND bool_and(lower(level) = 'a1.1' AND lektion_id = 'a1.1-l01' AND status = 'started' AND completed_at IS NULL)
         AND max(updated_at) BETWEEN now() - interval '14 days' AND now() - interval '2 days'
    ) t
  ),
  -- Acquisition: first-touch source on profiles. 'untracked' = signed up
  -- before the capture existed or arrived direct; the two are not separable.
  aq_s AS (
    SELECT coalesce(jsonb_object_agg(src, n), '{}'::jsonb) AS j
    FROM (SELECT CASE WHEN acquisition_medium = 'onsite' THEN 'onsite:' || coalesce(acquisition_source, 'untracked') ELSE coalesce(acquisition_source, 'untracked') END AS src, count(*) AS n
          FROM public.profiles WHERE created_at > now() - interval '7 days' GROUP BY 1) t
  ),
  aq_s30 AS (
    SELECT coalesce(jsonb_object_agg(src, n), '{}'::jsonb) AS j
    FROM (SELECT CASE WHEN acquisition_medium = 'onsite' THEN 'onsite:' || coalesce(acquisition_source, 'untracked') ELSE coalesce(acquisition_source, 'untracked') END AS src, count(*) AS n
          FROM public.profiles WHERE created_at > now() - interval '30 days' GROUP BY 1) t
  ),
  aq_p AS (
    SELECT coalesce(jsonb_object_agg(src, n), '{}'::jsonb) AS j
    FROM (SELECT CASE WHEN pr.acquisition_medium = 'onsite' THEN 'onsite:' || coalesce(pr.acquisition_source, 'untracked') ELSE coalesce(pr.acquisition_source, 'untracked') END AS src, count(*) AS n
          FROM public.purchases pu LEFT JOIN public.profiles pr ON pr.id = pu.user_id
          WHERE pu.status = 'active' AND pu.created_at > now() - interval '30 days' GROUP BY 1) t
  ),
  aq_c AS (
    SELECT coalesce(jsonb_object_agg(c, n), '{}'::jsonb) AS j
    FROM (SELECT acquisition_source || ' / ' || acquisition_campaign AS c, count(*) AS n
          FROM public.profiles
          WHERE created_at > now() - interval '30 days' AND acquisition_campaign IS NOT NULL AND acquisition_source IS NOT NULL
          GROUP BY 1) t
  )
  SELECT jsonb_build_object(
    'measured_at', now(),
    'users', (SELECT to_jsonb(u) FROM u),
    'subscriptions', (SELECT to_jsonb(s) FROM s),
    'purchases', (SELECT to_jsonb(p) || jsonb_build_object('by_product_7d', (SELECT j FROM pb)) FROM p),
    'grammar', jsonb_build_object(
      'active_users_7d', (SELECT active_users_7d FROM g),
      'new_cohort_14d', (SELECT new_cohort_14d FROM o),
      'one_and_done_14d', (SELECT one_and_done_14d FROM o)),
    'lifecycle_emails_7d', (SELECT j FROM l),
    'webhooks_7d', (SELECT to_jsonb(w) FROM w),
    'ai_7d', (SELECT to_jsonb(a) FROM a),
    'course', (SELECT jsonb_build_object(
      'level', 'a1.1',
      'window_days', 14,
      'l01_started', l01_started,
      'l01_finished', l01_finished,
      'l02_started', l02_started,
      'l03_finished', l03_finished,
      'l12_finished', l12_finished,
      'checkpoint1_passed', checkpoint1_passed,
      'one_and_done_14d', (SELECT one_and_done_14d FROM co),
      'l1_to_l2_pct', round(100.0 * l02_started / nullif(l01_finished, 0), 1),
      'active_learners_7d', active_learners_7d) FROM cf),
    'acquisition', jsonb_build_object(
      'signups_by_source_7d', (SELECT j FROM aq_s),
      'signups_by_source_30d', (SELECT j FROM aq_s30),
      'signups_by_campaign_30d', (SELECT j FROM aq_c),
      'purchases_by_source_30d', (SELECT j FROM aq_p))
  );
$function$;

REVOKE ALL ON FUNCTION public.weekly_truth_metrics() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.weekly_truth_metrics() TO service_role;
