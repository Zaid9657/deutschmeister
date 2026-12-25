// Guard suite for the weekly measurement loop.
//
//   1. The schedule is declared in both places and they agree.
//   2. The history table is service-role only (RLS on, no policies) and the
//      metrics function cannot be called by clients.
//   3. The function STORES before it EMAILS, and never emails without a key.
//   4. renderSummary flags failed webhooks at the top and survives a null
//      previous row (the first run ever has none).
//   5. The A1.1 course funnel (2026-09-19) is rendered, its L1→L2 ratio is
//      null-safe, an older function without the block is tolerated, and the
//      re-declaring migration keeps the security lines and every old key.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

test('the weekly schedule is declared identically in the function and netlify.toml', () => {
  const fn = read('netlify/functions/weekly-truth.mjs');
  const m = fn.match(/schedule\('([^']+)'/);
  assert.ok(m, 'schedule() wrapper missing');
  const toml = read('netlify.toml');
  const t = toml.match(/\[functions\."weekly-truth"\]\s*\n\s*schedule = "([^"]+)"/);
  assert.ok(t, 'netlify.toml has no weekly-truth schedule');
  assert.equal(m[1], t[1], 'the two schedule declarations disagree');
});

test('weekly_metrics is service-role only and the metrics function is not client-callable', () => {
  const sql = read('migrations/2026-09-03-weekly-metrics.sql');
  assert.ok(/ALTER TABLE public\.weekly_metrics ENABLE ROW LEVEL SECURITY/.test(sql));
  assert.ok(!/CREATE POLICY[^;]*weekly_metrics/i.test(sql), 'no client policy may exist on weekly_metrics');
  assert.ok(/SECURITY DEFINER/.test(sql), 'the function reads auth.users and must be SECURITY DEFINER');
  assert.ok(/REVOKE ALL ON FUNCTION public\.weekly_truth_metrics\(\) FROM anon, authenticated/.test(sql));
});

test('the function stores before it emails and fails closed without keys', () => {
  const fn = read('netlify/functions/weekly-truth.mjs');
  const store = fn.search(/\.from\('weekly_metrics'\)\r?\n\s+\.insert\(/);
  const mail = fn.indexOf('https://api.resend.com/emails');
  assert.ok(store > 0 && mail > 0 && store < mail, 'the insert must precede the Resend call');
  assert.ok(fn.includes('if (!resendKey)'), 'a missing Resend key must be handled, never a crash after storing');
  assert.ok(fn.includes('return { statusCode: 401'), 'unauthenticated manual calls must be rejected');
});

test('renderSummary flags failed webhooks first and tolerates no previous row', async () => {
  const { renderSummary } = await import('../netlify/functions/weekly-truth.mjs');
  const m = {
    measured_at: '2026-09-07T06:00:00Z',
    users: { total: 1600, confirmed: 1100, signups_7d: 40, signups_30d: 170 },
    subscriptions: { paying: 4, live_any: 6, course_pro_windows: 0, mrr: 45.2 },
    purchases: { sales_7d: 2, revenue_7d: 98, sales_all: 3, revenue_all: 98, by_product_7d: { course_a1: 2 } },
    grammar: { active_users_7d: 20, new_cohort_14d: 30, one_and_done_14d: 15 },
    lifecycle_emails_7d: { trial_d3: 5 },
    webhooks_7d: { total_7d: 3, failed_7d: 1 },
    ai_7d: { speaking_7d: 1, writing_7d: 0, exams_7d: 0, xray_7d: 50 },
  };
  const text = renderSummary(m, null);
  assert.ok(text.startsWith('!! 1 webhook event(s) FAILED'), 'failed webhooks must be the first line');
  assert.ok(text.includes('MRR €45.20 (no previous)'));
  assert.ok(text.includes('one-and-done 15 (50%)'));
  const text2 = renderSummary(
    { ...m, webhooks_7d: { total_7d: 3, failed_7d: 0 } },
    { subscriptions: { mrr: 40 }, users: { total: 1500 } },
  );
  assert.ok(text2.startsWith('DeutschMeister weekly truth'));
  assert.ok(text2.includes('MRR €45.20 (prev €40.00, +€5.20)'));
});

test('the course funnel line leads with the L1→L2 cohort, labels the SQL ratio, and is null-safe', async () => {
  const { renderCourseLine, renderSummary } = await import('../netlify/functions/weekly-truth.mjs');
  const course = {
    level: 'a1.1', window_days: 14,
    l01_started: 40, l01_finished: 25, l02_started: 10, l03_finished: 4, l12_finished: 1,
    checkpoint1_passed: 2, one_and_done_14d: 12, l1_to_l2_pct: 40, active_learners_7d: 9,
    l1_cohort: 25, l1_cohort_to_l2: 8, l1_to_l2_cohort_pct: 32,
  };
  const line = renderCourseLine(course);
  assert.equal(
    line,
    'Kurs A1.1: L1→L2-Kohorte 32 % (8 von 25) · L1 gestartet 40 · beendet 25 · L2 gestartet 10 (Zeilenquote 40 %) · one-and-done 12'
      + ' · L3 beendet 4 · L12 beendet 1 · CP1 bestanden 2 · aktiv (7d) 9',
  );
  // Nobody finished L1: the SQL yields null (nullif), never 0 %; so does the cohort.
  const empty = renderCourseLine({ ...course, l01_finished: 0, l02_started: 0, l1_to_l2_pct: null, l1_cohort: 0, l1_cohort_to_l2: 0, l1_to_l2_cohort_pct: null });
  assert.ok(empty.includes('L2 gestartet 0 (Zeilenquote n/a)'), empty);
  assert.ok(empty.includes('L1→L2-Kohorte n/a'), empty);
  // Older payload without the SQL ratio but with counts: derived client-side.
  const derived = renderCourseLine({ ...course, l1_to_l2_pct: undefined });
  assert.ok(derived.includes('(Zeilenquote 40 %)'), derived);
  // A row stored before the cohort existed (or a failed cohort read) says n/a, never undefined.
  const { l1_cohort: _a, l1_cohort_to_l2: _b, l1_to_l2_cohort_pct: _c, ...old } = course;
  assert.ok(renderCourseLine(old).startsWith('Kurs A1.1: L1→L2-Kohorte n/a · '), renderCourseLine(old));
  // The line sits in the email between Learning and AI.
  const text = renderSummary({ measured_at: '2026-09-21T06:00:00Z', course }, null);
  const learning = text.indexOf('Learning:');
  const kurs = text.indexOf('Kurs A1.1:');
  const ai = text.indexOf('AI this week:');
  assert.ok(learning < kurs && kurs < ai, 'course line must follow Learning and precede AI');
});

test('a metrics payload without the course block (function not yet migrated) is tolerated', async () => {
  const { renderCourseLine, renderSummary } = await import('../netlify/functions/weekly-truth.mjs');
  for (const missing of [undefined, null, 'x']) {
    const line = renderCourseLine(missing);
    assert.ok(line.startsWith('Kurs A1.1: nicht gemessen'), line);
    assert.ok(line.includes('2026-09-19-course-funnel.sql'), 'must name the migration to apply');
  }
  const text = renderSummary({ measured_at: '2026-09-21T06:00:00Z', webhooks_7d: { failed_7d: 0 } }, null);
  assert.ok(text.includes('Kurs A1.1: nicht gemessen'));
  assert.ok(!text.includes('Kurs A1.1: L1 gestartet undefined'));
});

test('the course-funnel migration re-declares the function with the same security and every old key', () => {
  const sql = read('migrations/2026-09-19-course-funnel.sql');
  assert.ok(/CREATE OR REPLACE FUNCTION public\.weekly_truth_metrics\(\)/.test(sql));
  assert.ok(/SECURITY DEFINER/.test(sql), 'the function reads auth.users and must stay SECURITY DEFINER');
  assert.ok(/SET search_path = public, auth/.test(sql));
  assert.ok(/REVOKE ALL ON FUNCTION public\.weekly_truth_metrics\(\) FROM PUBLIC/.test(sql));
  assert.ok(/REVOKE ALL ON FUNCTION public\.weekly_truth_metrics\(\) FROM anon, authenticated/.test(sql));
  assert.ok(!/GRANT\s+EXECUTE/i.test(sql), 'no client GRANT may appear');
  // Every top-level key of the 2026-09-03 body survives, plus the new block.
  const old = read('migrations/2026-09-03-weekly-metrics.sql');
  const keys = [...old.matchAll(/^\s{4}'([a-z_0-9]+)', /gm)].map((m) => m[1]);
  assert.ok(keys.includes('grammar') && keys.includes('ai_7d'), 'key extraction sanity');
  for (const k of keys) assert.ok(sql.includes(`'${k}', `), `old key ${k} dropped`);
  for (const k of ['l01_started', 'l01_finished', 'l02_started', 'l03_finished', 'l12_finished',
    'checkpoint1_passed', 'one_and_done_14d', 'l1_to_l2_pct', 'active_learners_7d']) {
    assert.ok(sql.includes(`'${k}'`), `course key ${k} missing`);
  }
  assert.ok(/lower\(level\) = 'a1\.1'/.test(sql), 'level must be normalised with lower()');
  assert.ok(/nullif\(l01_finished, 0\)/.test(sql), 'the ratio must be null-safe');
});

// ---------------------------------------------------------------------------
// The L1 → L2 cohort (review 2026-10-25, X-029)
// ---------------------------------------------------------------------------
// The SQL's l1_to_l2_pct divides two independent 14-day row counts, so one
// recent L1 finisher plus two returning L2 learners read as 200 %. The cohort
// counts, of the learners who finished L1 in the window, those with any L2 row.

/** lesson_progress behind the two reads courseCohort makes. */
function progressDb(rows) {
  class Q {
    constructor() { Object.assign(this, { rows: [...rows], lo: 0, hi: Infinity }); }
    select() { return this; }
    eq(k, v) { this.rows = this.rows.filter((r) => r[k] === v); return this; }
    in(k, vs) { this.rows = this.rows.filter((r) => vs.includes(r[k])); return this; }
    gt(k, v) { this.rows = this.rows.filter((r) => r[k] != null && r[k] > v); return this; }
    order() { return this; }
    range(a, b) { this.lo = a; this.hi = b; return this; }
    then(res, rej) { return Promise.resolve({ data: this.rows.slice(this.lo, this.hi + 1), error: null }).then(res, rej); }
  }
  return { from: (table) => { assert.equal(table, 'lesson_progress'); return new Q(); } };
}

test('the L1→L2 cohort is a share of people who finished L1, so it never passes 100 %', async () => {
  const { courseCohort, renderCourseLine } = await import('../netlify/functions/weekly-truth.mjs');
  const now = Date.parse('2026-10-26T06:00:00Z');
  const daysAgo = (d) => new Date(now - d * 86400000).toISOString();
  const l1 = (user, d, status = 'complete') => ({ user_id: user, lektion_id: 'a1.1-l01', status, completed_at: d == null ? null : daysAgo(d) });
  const l2 = (user) => ({ user_id: user, lektion_id: 'a1.1-l02', status: 'started', completed_at: null });
  // X-029's case: one recent L1 finisher who has not continued, two returning learners on L2.
  const rows = [
    l1('new', 2), // finished L1 this window, no L2 yet
    l1('old1', 40), l2('old1'), // finished L1 long ago, on L2 now: not in the cohort
    l1('old2', 30), l2('old2'),
  ];
  const sqlStyle = Math.round((100 * 2) / 1); // the row ratio the SQL reports here: 200 %
  assert.equal(sqlStyle, 200);
  assert.deepEqual(await courseCohort(progressDb(rows), { now, windowDays: 14 }), { l1_cohort: 1, l1_cohort_to_l2: 0, l1_to_l2_cohort_pct: 0 });

  const mixed = [
    l1('a', 1), l2('a'),
    l1('b', 3, 'gold'), l2('b'),
    l1('c', 5),
    l1('d', 13),
    l1('e', 6, 'started'), l2('e'), // not finished: not in the cohort
    l1('f', null), // complete without a date: not in the window
    l2('g'), // never finished L1
  ];
  const cohort = await courseCohort(progressDb(mixed), { now, windowDays: 14 });
  assert.deepEqual(cohort, { l1_cohort: 4, l1_cohort_to_l2: 2, l1_to_l2_cohort_pct: 50 });
  assert.ok(renderCourseLine({ level: 'a1.1', ...cohort }).includes('L1→L2-Kohorte 50 % (2 von 4)'));

  // Nobody finished L1: no percentage at all, never 0 % or NaN.
  assert.deepEqual(await courseCohort(progressDb([l2('x')]), { now }), { l1_cohort: 0, l1_cohort_to_l2: 0, l1_to_l2_cohort_pct: null });

  // Property: whatever the rows, the cohort share stays within 0..100.
  for (let seed = 1; seed <= 25; seed += 1) {
    const random = (n) => { seed = (seed * 16807) % 2147483647; return seed % n; };
    const many = [];
    for (let u = 0; u < 60; u += 1) {
      if (random(2)) many.push(l1(`u${u}`, random(30), random(4) ? 'complete' : 'started'));
      if (random(2)) many.push(l2(`u${u}`));
    }
    const { l1_to_l2_cohort_pct: p } = await courseCohort(progressDb(many), { now });
    assert.ok(p === null || (p >= 0 && p <= 100), `cohort share ${p} %`);
  }
});

test('the weekly run adds the cohort to the stored course block, and a failed read leaves only the ratio', () => {
  const fn = read('netlify/functions/weekly-truth.mjs');
  const rpc = fn.indexOf("rpc('weekly_truth_metrics')");
  const cohort = fn.indexOf('await courseCohort(supabase');
  const store = fn.search(/\.from\('weekly_metrics'\)\r?\n\s+\.insert\(/);
  assert.ok(rpc > 0 && cohort > rpc && store > cohort, 'computed after the SQL and before the row is stored');
  assert.match(fn.slice(cohort - 200, cohort + 400), /catch \(e\)/, 'a failed cohort read must not lose the week\'s row');
});

// ---------------------------------------------------------------------------
// People by sign-up week (2026-12-25)
// ---------------------------------------------------------------------------
// migrations/2026-12-25-weekly-people.sql is applied by hand, so the mail must
// read exactly as before until then, and a failure there must never cost the
// week's row. The SQL itself was run in an in-memory Postgres when written.

const PEOPLE = {
  weeks: [
    { week: '2026-12-14', signed_up: 14, with_google: 4, confirmed_1d: 11, second_day: 1, second_day_final: false, bought: 1, refunded: 0, bought_again: 0 },
    { week: '2026-11-30', signed_up: 20, with_google: 6, confirmed_1d: 15, second_day: 3, second_day_final: true, bought: 2, refunded: 1, bought_again: 1 },
  ],
  ever: { bought: 7, refunded: 2, bought_again: 1 },
  courses: [{ level: 'a2.1', learners_7d: 2, parts_finished_7d: 5 }, { level: 'b2.2', learners_7d: 0, parts_finished_7d: 0 }],
};
const BASE = { measured_at: '2026-12-21T06:00:00Z', users: { total: 10 }, webhooks_7d: { failed_7d: 0 } };

test('the Monday mail follows the people of each sign-up week', async () => {
  const { renderSummary } = await import('../netlify/functions/weekly-truth.mjs');
  const text = renderSummary({ ...BASE, people: PEOPLE }, null);
  assert.ok(text.includes('- 2026-12-14: 14 signed up (4 with Google), 11 confirmed within a day, 1 back on a second day so far, 1 bought, 0 refunded, 0 bought again'), text);
  assert.ok(text.includes('- 2026-11-30: 20 signed up (6 with Google), 15 confirmed within a day, 3 back on a second day, 2 bought, 1 refunded, 1 bought again'), text);
  assert.ok(text.includes('All accounts ever: 7 bought, 2 refunded, 1 bought again'));
  assert.ok(text.includes('Newer courses, last 7 days: A2.1 2 learners, 5 lesson parts finished; B2.2 0 learners, 0 lesson parts finished'));
  assert.ok(!/undefined|null|NaN/.test(text.split('Raw JSON:')[0].split('People by sign-up week')[1]));
  const blind = renderSummary({ ...BASE, people: { ...PEOPLE, courses: null } }, null);
  assert.ok(blind.includes('Newer courses A2.1 to B2.2: not measured'), 'a table that cannot be read is said, never shown as 0');
});

test('without the people function the mail, the stored row and the figures are as before', async () => {
  const { peopleMetrics, renderPeople, renderSummary } = await import('../netlify/functions/weekly-truth.mjs');
  const warn = console.warn;
  console.warn = () => {};
  try {
    const client = (answer) => ({ rpc: async (name) => { assert.equal(name, 'weekly_people_metrics'); return answer(); } });
    assert.equal(await peopleMetrics(client(() => ({ data: null, error: { code: 'PGRST202', message: 'Could not find the function' } }))), null);
    assert.equal(await peopleMetrics(client(() => ({ data: {}, error: null }))), null);
    assert.equal(await peopleMetrics(client(() => { throw new Error('network'); })), null);
    assert.deepEqual(await peopleMetrics(client(() => ({ data: PEOPLE, error: null }))), PEOPLE);
  } finally { console.warn = warn; }
  for (const none of [undefined, null, {}, 'x']) assert.deepEqual(renderPeople(none), []);
  const before = renderSummary(BASE, null);
  assert.ok(!before.includes('People by') && !before.includes('Newer courses'));
  assert.ok(before.includes('Webhooks: undefined events, 0 failed\n\nRule of thumb'), 'no empty lines where the section would be');
});

test('the whole Monday run, without a network: the row is stored first, with the people only when they were measured', async () => {
  const keys = ['SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_URL', 'CAMPAIGN_SECRET', 'RESEND_API_KEY', 'WEEKLY_TRUTH_RECIPIENT'];
  const before = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
  const real = { fetch: globalThis.fetch, warn: console.warn, log: console.log };
  Object.assign(process.env, { SUPABASE_SERVICE_ROLE_KEY: 'test-only', SUPABASE_URL: 'http://database.test', CAMPAIGN_SECRET: 'test-only', RESEND_API_KEY: 'test-only', WEEKLY_TRUTH_RECIPIENT: 'owner@example.test' });
  console.warn = () => {}; console.log = () => {};
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  try {
    const { handler, renderSummary } = await import('../netlify/functions/weekly-truth.mjs?whole-run');
    for (const measured of [false, true]) {
      const calls = [];
      globalThis.fetch = async (url, init = {}) => {
        const { pathname, host } = new URL(String(url));
        const body = init.body ? JSON.parse(init.body) : null;
        calls.push({ host, pathname, method: init.method || 'GET', body });
        if (host === 'api.resend.com') return json({ id: 'not-sent' });
        assert.equal(host, 'database.test');
        if (pathname.endsWith('/rpc/weekly_truth_metrics')) return json(BASE);
        if (pathname.endsWith('/rpc/weekly_people_metrics')) return measured ? json(PEOPLE) : json({ code: 'PGRST202', message: 'Could not find the function' }, 404);
        return (init.method || 'GET') === 'POST' ? new Response(null, { status: 201 }) : json([]);
      };
      const res = await handler({ body: '{}', headers: {}, queryStringParameters: { secret: 'test-only' } });
      assert.deepEqual(JSON.parse(res.body), { stored: true, emailed: true });
      const stored = calls.findIndex((c) => c.method === 'POST' && c.pathname.endsWith('/weekly_metrics'));
      const mail = calls.findIndex((c) => c.host === 'api.resend.com');
      assert.ok(stored >= 0 && stored < mail, 'stored before mailed');
      const expected = measured ? { ...BASE, people: PEOPLE } : BASE;
      assert.deepEqual(calls[stored].body.metrics, expected);
      assert.equal(calls[mail].body.text, renderSummary(expected, null));
      assert.deepEqual(calls[mail].body.to, ['owner@example.test']);
    }
  } finally {
    globalThis.fetch = real.fetch; console.warn = real.warn; console.log = real.log;
    for (const k of keys) { if (before[k] === undefined) delete process.env[k]; else process.env[k] = before[k]; }
  }
});

test('the people function is service-role only, returns counts and changes nothing else', () => {
  const file = read('migrations/2026-12-25-weekly-people.sql');
  const sql = file.replace(/--[^\n]*/g, '');
  assert.match(file, /DRAFT \/ NOT APPLIED\. OWNER-APPLIED\./);
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.weekly_people_metrics\(\)[\s\S]*STABLE\s+SECURITY DEFINER\s+SET search_path TO ''/);
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.weekly_people_metrics\(\) FROM PUBLIC, anon, authenticated;/);
  assert.deepEqual([...sql.matchAll(/GRANT[^;]*;/g)].map((m) => m[0]), ['GRANT EXECUTE ON FUNCTION public.weekly_people_metrics() TO service_role;']);
  // One function and its two grants: no table, policy or data, and never the old function.
  assert.doesNotMatch(sql, /\b(INSERT|UPDATE|DELETE|DROP|ALTER|TRUNCATE|CREATE TABLE|CREATE POLICY)\b/);
  assert.doesNotMatch(sql, /weekly_truth_metrics/);
  // Paid orders only; no address, name or order id leaves it.
  assert.match(sql, /coalesce\(price_paid, 0\) > 0/);
  assert.doesNotMatch(sql, /\bu\.email\b|full_name|lemonsqueezy_order_id/);
  // The courses the figures left out, and the tables that may be missing.
  for (const level of ['a2.1', 'a2.2', 'b1.1', 'b1.2', 'b2.1', 'b2.2']) assert.ok(sql.includes(`('${level}', '${level.replace('.', '')}')`), level);
  assert.match(sql, /WHEN undefined_table OR undefined_column OR invalid_schema_name OR insufficient_privilege THEN/);
});
