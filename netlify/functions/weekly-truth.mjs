// Weekly truth run — the measurement loop.
//
// Every Monday 06:00 UTC: one SQL pass (public.weekly_truth_metrics(), see
// migrations/2026-09-03-weekly-metrics.sql), one row into weekly_metrics, one
// plain-text email to the owner with the deltas against last week. No product
// behaviour, no customer email. The row is what agent sessions read first, so
// nobody re-derives revenue from stale docs again.
//
// Order of operations is deliberate: STORE, then email. A Resend outage must
// never lose a week of history; a stored row with no email is recoverable, the
// reverse is not. Manual run: ?secret=<CAMPAIGN_SECRET> (same auth as the
// lifecycle jobs); ?dry=1 computes and returns without storing or sending.

import { schedule } from '@netlify/functions';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL || 'https://omqyueddktqeyrrqvnyq.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const CAMPAIGN_SECRET = process.env.CAMPAIGN_SECRET;
const OWNER = process.env.WEEKLY_TRUTH_RECIPIENT || 'zaid@deutsch-meister.de';
const FROM_ADDRESS = 'DeutschMeister Truth <zaid@deutsch-meister.de>';

let supabase;
try {
  supabase = supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;
} catch (e) {
  console.error('Supabase init error:', e.message);
}

const eur = (n) => `€${Number(n || 0).toFixed(2)}`;
const delta = (now, prev, fmt = (x) => String(x)) => {
  if (prev == null) return `${fmt(now)} (no previous)`;
  const d = Number(now) - Number(prev);
  const sign = d > 0 ? '+' : '';
  return `${fmt(now)} (prev ${fmt(prev)}, ${sign}${fmt(d)})`;
};
const pct = (a, b) => (Number(b) > 0 ? `${Math.round((Number(a) / Number(b)) * 100)}%` : 'n/a');
const DAY_MS = 24 * 60 * 60 * 1000;
const DONE = ['complete', 'gold'];

/**
 * Lektion 1 → Lektion 2 continuation as a COHORT: of the learners who finished
 * A1.1 Lektion 1 in the window, the share with any Lektion 2 row. Read with the
 * service role here, so the SQL function stays as it is.
 *
 * Why (2026-10-25, review X-029): the SQL's l1_to_l2_pct divides two
 * independent 14-day row counts, L2 rows touched by L1 rows finished. Learners
 * who finished L1 earlier and open L2 now count in the numerator only, so the
 * course's success metric could read 200 %. Here the numerator is a subset of
 * the denominator by construction, so the figure never passes 100 %. The row
 * ratio stays in the line, labelled as what it is.
 * → { l1_cohort, l1_cohort_to_l2, l1_to_l2_cohort_pct } (pct null when nobody finished L1).
 */
export async function courseCohort(client, { now = Date.now(), windowDays = 14 } = {}) {
  const since = new Date(Number(now) - windowDays * DAY_MS).toISOString();
  const finished = new Set();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await client.from('lesson_progress')
      .select('user_id')
      .eq('lektion_id', 'a1.1-l01')
      .in('status', DONE)
      .gt('completed_at', since)
      .order('user_id')
      .range(from, from + 999);
    if (error) throw new Error(`L1 cohort read failed: ${error.message}`);
    for (const row of data || []) finished.add(row.user_id);
    if (!data || data.length < 1000) break;
  }
  const ids = [...finished];
  const continued = new Set();
  for (let i = 0; i < ids.length; i += 100) {
    const { data, error } = await client.from('lesson_progress')
      .select('user_id')
      .eq('lektion_id', 'a1.1-l02')
      .in('user_id', ids.slice(i, i + 100));
    if (error) throw new Error(`L2 continuation read failed: ${error.message}`);
    for (const row of data || []) if (finished.has(row.user_id)) continued.add(row.user_id);
  }
  return {
    l1_cohort: finished.size,
    l1_cohort_to_l2: continued.size,
    l1_to_l2_cohort_pct: finished.size > 0 ? Math.round((1000 * continued.size) / finished.size) / 10 : null,
  };
}

/**
 * The A1.1 course funnel line (migrations/2026-09-19-course-funnel.sql). The
 * rebuild's success metric is Lektion 1 → Lektion 2 continuation, so it gets
 * its own line and leads it, as the cohort figure (courseCohort). The SQL's
 * l1_to_l2_pct follows as "Zeilenquote" (a ratio of row counts, not a share of
 * people). An older function without the `course` block says so instead of
 * rendering "undefined" — the migration must be applied by hand.
 */
export function renderCourseLine(course) {
  if (!course || typeof course !== 'object') {
    return 'Kurs A1.1: nicht gemessen — migrations/2026-09-19-course-funnel.sql noch nicht angewendet';
  }
  const n = (v) => (v == null ? '–' : String(v));
  const cohort = course.l1_to_l2_cohort_pct != null
    ? `${Number(course.l1_to_l2_cohort_pct)} % (${n(course.l1_cohort_to_l2)} von ${n(course.l1_cohort)})`
    : 'n/a';
  const ratio = course.l1_to_l2_pct != null
    ? `${Number(course.l1_to_l2_pct)} %`
    : (Number(course.l01_finished) > 0 ? pct(course.l02_started, course.l01_finished).replace('%', ' %') : 'n/a');
  const level = String(course.level || 'a1.1').toUpperCase();
  return `Kurs ${level}: L1→L2-Kohorte ${cohort} · L1 gestartet ${n(course.l01_started)} · beendet ${n(course.l01_finished)} · L2 gestartet ${n(course.l02_started)} (Zeilenquote ${ratio}) · one-and-done ${n(course.one_and_done_14d)}`
    + ` · L3 beendet ${n(course.l03_finished)} · L12 beendet ${n(course.l12_finished)} · CP1 bestanden ${n(course.checkpoint1_passed)} · aktiv (7d) ${n(course.active_learners_7d)}`;
}

/**
 * What became of the people of each sign-up week, and who works in A2.1 to
 * B2.2 (migrations/2026-12-25-weekly-people.sql, applied by hand). Returns null
 * when the function is missing or fails: the mail then reads as it did before.
 */
export async function peopleMetrics(client) {
  try {
    const { data, error } = await client.rpc('weekly_people_metrics');
    if (error || !Array.isArray(data?.weeks)) {
      console.warn('[weekly-truth] people by sign-up week not measured (2026-12-25-weekly-people.sql applied?):', error?.message || 'empty');
      return null;
    }
    return data;
  } catch (e) {
    console.warn('[weekly-truth] people by sign-up week not measured:', e.message);
    return null;
  }
}

/** The lines for peopleMetrics(); [] without them, so the mail stays as it was. */
export function renderPeople(people) {
  if (!Array.isArray(people?.weeks)) return [];
  const lines = ['', 'People by sign-up week (Monday to Sunday, German time)'];
  for (const w of people.weeks) {
    lines.push(`- ${w.week}: ${w.signed_up} signed up (${w.with_google} with Google), ${w.confirmed_1d} confirmed within a day, ${w.second_day} back on a second day${w.second_day_final ? '' : ' so far'}, ${w.bought} bought, ${w.refunded} refunded, ${w.bought_again} bought again`);
  }
  if (people.ever) lines.push(`All accounts ever: ${people.ever.bought} bought, ${people.ever.refunded} refunded, ${people.ever.bought_again} bought again`);
  lines.push('"Back on a second day" = used something on two different days within 14 days of signing up.');
  lines.push(Array.isArray(people.courses)
    ? `Newer courses, last 7 days: ${people.courses.map((c) => `${String(c.level).toUpperCase()} ${c.learners_7d} learners, ${c.parts_finished_7d} lesson parts finished`).join('; ')}`
    : 'Newer courses A2.1 to B2.2: not measured, their tables could not be read. Their learners are missing from "second day" too.');
  return lines;
}

/** The email body. Pure so tests and dry runs can render it. */
export function renderSummary(m, prev) {
  const p = prev || {};
  const date = new Date(m.measured_at).toISOString().slice(0, 10);
  const lines = [];
  if (Number(m.webhooks_7d?.failed_7d) > 0) {
    lines.push(`!! ${m.webhooks_7d.failed_7d} webhook event(s) FAILED this week — read webhook_logs before anything else.`);
    lines.push('');
  }
  lines.push(`DeutschMeister weekly truth — ${date}`);
  lines.push('');
  lines.push(`Revenue: MRR ${delta(m.subscriptions?.mrr, p.subscriptions?.mrr, eur)} from ${m.subscriptions?.paying} renewing subs; ${m.subscriptions?.at_risk ?? 0} paid-but-not-renewing (cancelled/unpaid grace)`);
  lines.push(`Courses: ${m.purchases?.sales_7d} sold this week (${eur(m.purchases?.revenue_7d)}); lifetime ${m.purchases?.sales_all} for ${eur(m.purchases?.revenue_all)}; by product: ${JSON.stringify(m.purchases?.by_product_7d || {})}`);
  lines.push(`Users: ${delta(m.users?.total, p.users?.total)} total, ${m.users?.signups_7d} new this week, ${m.users?.confirmed} confirmed (${pct(m.users?.confirmed, m.users?.total)})`);
  lines.push(`Learning: ${m.grammar?.active_users_7d} users did grammar this week; new cohort (14d) ${m.grammar?.new_cohort_14d}, one-and-done ${m.grammar?.one_and_done_14d} (${pct(m.grammar?.one_and_done_14d, m.grammar?.new_cohort_14d)})`);
  lines.push(renderCourseLine(m.course));
  lines.push(`AI this week: speaking ${m.ai_7d?.speaking_7d}, writing ${m.ai_7d?.writing_7d}, exams ${m.ai_7d?.exams_7d}, X-Ray ${m.ai_7d?.xray_7d}`);
  lines.push(`Lifecycle emails sent: ${JSON.stringify(m.lifecycle_emails_7d || {})}`);
  lines.push(`Webhooks: ${m.webhooks_7d?.total_7d} events, ${m.webhooks_7d?.failed_7d} failed`);
  if (m.acquisition) {
    lines.push(`Acquisition (first-touch source): signups 7d ${JSON.stringify(m.acquisition.signups_by_source_7d || {})}; signups 30d ${JSON.stringify(m.acquisition.signups_by_source_30d || {})}; course sales 30d ${JSON.stringify(m.acquisition.purchases_by_source_30d || {})}; campaigns 30d ${JSON.stringify(m.acquisition.signups_by_campaign_30d || {})} — "untracked" = signed up before 2026-09-20 or arrived direct`);
  }
  lines.push(...renderPeople(m.people));
  lines.push('');
  lines.push('Rule of thumb: €10k/month needs ~80 bundle sales a month. Everything above is measured, nothing is estimated.');
  lines.push('');
  lines.push('Raw JSON:');
  lines.push(JSON.stringify(m, null, 2));
  return lines.join('\n');
}

const innerHandler = async (event) => {
  if (!supabaseKey || !supabase) return { statusCode: 500, body: 'SUPABASE_SERVICE_ROLE_KEY not set' };

  const qs = event.queryStringParameters || {};
  let bodyPayload = {};
  try { bodyPayload = JSON.parse(event.body || '{}'); } catch { /* ignore */ }
  const isScheduled = typeof bodyPayload.next_run === 'string';
  const secretOk = Boolean(CAMPAIGN_SECRET) && qs.secret === CAMPAIGN_SECRET;
  if (!isScheduled && !secretOk) {
    console.warn('[weekly-truth] rejected unauthenticated invocation');
    return { statusCode: 401, body: JSON.stringify({ error: 'Unauthorized' }) };
  }
  const dry = qs.dry === '1';

  const { data: metrics, error: rpcError } = await supabase.rpc('weekly_truth_metrics');
  if (rpcError || !metrics) {
    console.error('[weekly-truth] rpc failed (migration applied?):', rpcError?.message);
    return { statusCode: 500, body: JSON.stringify({ error: `metrics failed: ${rpcError?.message || 'empty'}` }) };
  }

  // The cohort figure joins the course block, so the stored row carries it too.
  // A failed read leaves it out ("n/a" in the line): the week's row matters more.
  if (metrics.course && typeof metrics.course === 'object') {
    try {
      Object.assign(metrics.course, await courseCohort(supabase, {
        now: Date.parse(metrics.measured_at) || Date.now(),
        windowDays: Number(metrics.course.window_days) || 14,
      }));
    } catch (e) {
      console.error('[weekly-truth] L1→L2 cohort read failed:', e.message);
    }
  }

  // Joins the stored row as `people`, only when it could be measured.
  const people = await peopleMetrics(supabase);
  if (people) metrics.people = people;

  const { data: prevRows } = await supabase
    .from('weekly_metrics')
    .select('metrics, measured_at')
    .order('measured_at', { ascending: false })
    .limit(1);
  const prev = prevRows?.[0]?.metrics || null;
  const summary = renderSummary(metrics, prev);

  if (dry) return { statusCode: 200, body: JSON.stringify({ dry: true, summary, metrics }) };

  // Store first — history must survive a mail failure.
  const { error: insertError } = await supabase
    .from('weekly_metrics')
    .insert({ metrics, summary });
  if (insertError) {
    console.error('[weekly-truth] insert failed:', insertError.message);
    return { statusCode: 500, body: JSON.stringify({ error: `store failed: ${insertError.message}` }) };
  }

  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) {
    console.error('[weekly-truth] RESEND_API_KEY not set — stored, not emailed');
    return { statusCode: 200, body: JSON.stringify({ stored: true, emailed: false }) };
  }
  let emailed = false;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: FROM_ADDRESS,
        to: [OWNER],
        subject: `Weekly truth ${new Date(metrics.measured_at).toISOString().slice(0, 10)}: MRR ${eur(metrics.subscriptions?.mrr)}, ${metrics.purchases?.sales_7d} course sales`,
        text: summary,
      }),
    });
    emailed = res.ok;
    if (!res.ok) console.error(`[weekly-truth] Resend ${res.status}:`, (await res.text()).slice(0, 300));
  } catch (e) {
    console.error('[weekly-truth] email threw:', e.message);
  }

  console.log('[weekly-truth]', summary.split('\n').slice(0, 8).join(' | '));
  return { statusCode: 200, body: JSON.stringify({ stored: true, emailed }) };
};

// Mirrored in netlify.toml ([functions."weekly-truth"]); this wrapper is authoritative.
export const handler = schedule('0 6 * * 1', innerHandler);
