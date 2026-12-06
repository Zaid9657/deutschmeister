import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { A11_FIRST_STEPS } from '../src/data/curricula/a11.firstSteps.js';
import { A11_META } from '../src/data/curricula/a11.meta.js';
import { CURRICULUM_A11 } from '../src/data/curricula/a11.js';
import { coursePriceLine, LAUNCH_ENDS_AT } from '../src/data/pricing.js';

process.env.UNSUB_SECRET = 'test-only-unsub-secret';
delete process.env.SUPABASE_SERVICE_ROLE_KEY;
const { LEKTION1_KIND, LEKTION1_ID, lektion1Enabled, lektion1Template, selectLektion1Recipients, runLektion1Done, isTrialMailDay } = await import('../netlify/functions/_shared/lektion1Done.mjs');
const { mailItem, selectCandidates: activationCandidates } = await import('../netlify/functions/activation-lifecycle.mjs');
const { selectRecipients: trialRecipients, TRIAL_KINDS } = await import('../netlify/functions/trial-lifecycle.mjs');
const { canOpenStep } = await import('../netlify/functions/course-reminder.mjs');
const { unsubscribeHeaders, unsubscribeUrl } = await import('../netlify/functions/_shared/unsubscribe.mjs');

const HOUR = 3600000;
const NOW = Date.UTC(2026, 11, 3, 9, 30);
const iso = (t) => new Date(t).toISOString();
const ENABLED = { LIFECYCLE_LEKTION1_DONE_ENABLED: 'true' };
const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

function learner(id, { hours = 3, status = 'complete', level = 'a1.1', lektion = LEKTION1_ID, confirmed = iso(NOW - 46 * HOUR), state = {}, profile = {}, purchases = [], subscriptions = [], ledger = [], email = id + '@example.test' } = {}) {
  return {
    progress: { user_id: id, level, lektion_id: lektion, status, completed_at: iso(NOW - hours * HOUR) },
    state: { user_id: id, status: 'activated', is_subscribed: false, email_opted_out: false, has_lesson_activity: true, registered_at: iso(NOW - 48 * HOUR), ...state },
    profile: { id, created_at: iso(NOW - 48 * HOUR), trial_started_at: iso(NOW - 48 * HOUR), trial_ends_at: iso(NOW + 5 * 24 * HOUR), is_subscribed: false, email_daily_sentence: true, ...profile },
    user: { id, email, email_confirmed_at: confirmed },
    purchases: purchases.map((r) => ({ user_id: id, status: 'active', ...r })),
    subscriptions: subscriptions.map((r) => ({ user_id: id, ...r })),
    ledger: ledger.map((r) => ({ user_id: id, ...r })),
  };
}

// Relational fake with atomic CHECK rejection and unique user+kind claims.
// The real selector and sender run against this fake; no provider or SQL.
function database(people, { claimError = null, errorTable = null, concurrentClaim = false, beforeRecheck = null } = {}) {
  const tables = {
    lesson_progress: people.map((p) => p.progress),
    lifecycle_customer_state: people.map((p) => p.state),
    profiles: people.map((p) => p.profile),
    purchases: people.flatMap((p) => p.purchases),
    subscriptions: people.flatMap((p) => p.subscriptions),
    lifecycle_emails: people.flatMap((p) => p.ledger),
  };
  const events = [];
  let progressReads = 0;
  class Q {
    constructor(table) { this.table = table; this.filters = []; this.bounds = null; this.pending = null; }
    select() { return this; }
    order() { return this; }
    range(a, b) { this.bounds = [a, b]; return this; }
    eq(k, v) { this.filters.push((r) => r[k] === v); return this; }
    ilike(k, v) { this.filters.push((r) => String(r[k]).toLowerCase() === v.toLowerCase()); return this; }
    in(k, vs) { this.filters.push((r) => vs.includes(r[k])); return this; }
    gt(k, v) { this.filters.push((r) => r[k] > v); return this; }
    gte(k, v) { this.filters.push((r) => r[k] >= v); return this; }
    lte(k, v) { this.filters.push((r) => r[k] <= v); return this; }
    lt(k, v) { this.filters.push((r) => r[k] < v); return this; }
    upsert(rows, options) {
      assert.deepEqual(options, { onConflict: 'user_id,kind', ignoreDuplicates: true });
      this.pending = rows;
      return this;
    }
    then(resolve, reject) {
      if (this.pending) {
        events.push('claim');
        if (claimError) return Promise.resolve({ data: null, error: claimError }).then(resolve, reject);
        const fresh = this.pending.filter((r) => !concurrentClaim && !tables.lifecycle_emails.some((old) => old.user_id === r.user_id && old.kind === r.kind));
        tables.lifecycle_emails.push(...fresh.map((r) => ({ ...r, sent_at: iso(NOW) })));
        return Promise.resolve({ data: fresh, error: null }).then(resolve, reject);
      }
      if (this.table === 'lesson_progress' && ++progressReads === 2) beforeRecheck?.(tables);
      const rows = tables[this.table].filter((r) => this.filters.every((f) => f(r)));
      const data = this.bounds ? rows.slice(this.bounds[0], this.bounds[1] + 1) : rows;
      return Promise.resolve({ data, error: this.table === errorTable ? { message: 'read unavailable' } : null }).then(resolve, reject);
    }
  }
  return { tables, events, from: (t) => new Q(t), auth: { admin: { listUsers: async () => ({ data: { users: people.map((p) => p.user) }, error: null }) } } };
}

function sender(db, { failSend = false } = {}) {
  const delivered = [];
  return {
    delivered,
    run: (extra = {}) => runLektion1Done({
      client: db, resendKey: 'test-only-resend-key', env: ENABLED, now: NOW,
      makeItem: (r, opts) => mailItem(LEKTION1_KIND, r, opts),
      fetchImpl: async (_url, init) => {
        db.events.push('send');
        const items = JSON.parse(init.body);
        for (const item of items) assert.ok(db.tables.lifecycle_emails.some((r) => r.kind === LEKTION1_KIND && r.user_id + '@example.test' === item.to[0]), 'every send has a prior claim');
        delivered.push(...items);
        return { ok: !failSend, status: failSend ? 503 : 200, text: async () => '{}' };
      },
      ...extra,
    }),
  };
}

test('shared course statements retain their source and canonical lesson ids', () => {
  assert.equal(LEKTION1_ID, CURRICULUM_A11.lektionen[0].id);
  assert.deepEqual(Object.keys(A11_FIRST_STEPS), CURRICULUM_A11.lektionen.slice(0, 2).map((l) => l.id));
  for (const [id, intro] of Object.entries(A11_FIRST_STEPS)) assert.deepEqual(A11_META.lektionIntro[id], intro);
  assert.equal(read('src/data/curricula/a11.firstSteps.js'), read('netlify/functions/_shared/a11.firstSteps.mjs'));
});

test('selection: completed/gold, correct lesson and level, confirmed, no access, no opt-out, never sent, 2-48 hours', async () => {
  const people = [
    learner('complete'), learner('gold', { status: 'gold', level: 'A1.1' }), learner('floor', { hours: 2 }),
    learner('young', { hours: 1.999 }), learner('ceiling', { hours: 48 }), learner('old', { hours: 49 }),
    learner('started', { status: 'started' }), learner('other-lesson', { lektion: 'a1.1-l02' }), learner('other-level', { level: 'a1.2' }),
    learner('unconfirmed', { confirmed: null }), learner('welcome-pending', { confirmed: iso(NOW - HOUR) }),
    learner('opted-out', { state: { email_opted_out: true } }), learner('unknown-opt-out', { state: { email_opted_out: null } }),
    learner('subscribed', { state: { is_subscribed: true } }), learner('missing-activity-column', { state: { has_lesson_activity: undefined } }),
    learner('bought', { purchases: [{ product_key: 'course_a1_1' }] }), learner('all-access', { purchases: [{ product_key: 'all_access' }] }),
    learner('other-course-buyer', { purchases: [{ product_key: 'course_a1_2', created_at: iso(NOW - HOUR) }] }),
    learner('historical-buyer', { purchases: [{ product_key: 'course_a1_1', status: 'refunded' }] }),
    learner('premium', { profile: { subscription_tier: 'premium' } }),
    learner('grandfathered', { profile: { created_at: '2026-11-01T00:00:00Z' } }),
    learner('paid-period', { subscriptions: [{ status: 'cancelled', plan_type: 'monthly', subscription_start: '2026-11-01T00:00:00Z', subscription_end: iso(NOW + HOUR) }] }),
    learner('old-purchase-access', { purchases: [{ product_key: 'pro_days', created_at: '2026-11-01T00:00:00Z', access_until: iso(NOW + HOUR) }] }),
    learner('already', { ledger: [{ kind: LEKTION1_KIND, sent_at: iso(NOW - 100 * HOUR) }] }),
    learner('recent-other', { ledger: [{ kind: 'welcome', sent_at: iso(NOW - 23 * HOUR) }] }),
    learner('burner', { email: 'learner@mailinator.com' }),
  ];
  assert.deepEqual((await selectLektion1Recipients(database(people), { now: NOW })).map((r) => r.id), ['complete', 'gold', 'floor']);
});

test('exact enable flag defaults off: no reads, claims or sends', async () => {
  for (const value of [undefined, 'false', 'TRUE', '1']) {
    const env = { LIFECYCLE_LEKTION1_DONE_ENABLED: value };
    assert.equal(lektion1Enabled(env), false);
    const db = database([learner('learner')]);
    db.from = () => { throw new Error('flag-off read'); };
    const mail = sender(db);
    assert.equal((await mail.run({ env })).sent, 0);
    assert.deepEqual(db.events, []);
    assert.deepEqual(mail.delivered, []);
  }
});

test('dry/canary leave non-allowlisted users unclaimed; clearing canary resumes them', async () => {
  const db = database([learner('allowed'), learner('other')]);
  const mail = sender(db);
  const canary = new Set(['allowed@example.test']);
  assert.equal((await mail.run({ dry: true, canary })).wouldSend, 1);
  assert.deepEqual(db.events, []);
  assert.equal((await mail.run({ canary })).sent, 1);
  assert.deepEqual(db.tables.lifecycle_emails.map((r) => r.user_id), ['allowed']);
  assert.equal((await mail.run()).sent, 1);
});

test('claim precedes send; repeat/concurrent runs and failed delivery never send again', async () => {
  const db = database([learner('learner')]);
  const mail = sender(db);
  assert.equal((await mail.run()).sent, 1);
  assert.deepEqual(db.events, ['claim', 'send']);
  assert.equal((await mail.run()).sent, 0);
  assert.equal(mail.delivered.length, 1);
  const concurrent = database([learner('learner')], { concurrentClaim: true });
  assert.equal((await sender(concurrent).run()).sent, 0);
  assert.deepEqual(concurrent.events, ['claim']);
  const failed = database([learner('learner')]);
  const failedMail = sender(failed, { failSend: true });
  assert.equal((await failedMail.run()).failed, 1);
  assert.equal((await failedMail.run()).sent, 0);
  assert.equal(failedMail.delivered.length, 1);
});

test('unapplied kind CHECK is logged and skipped with no partial claims or send', async () => {
  const db = database([learner('one'), learner('two')], { claimError: { code: '23514', message: 'lifecycle_emails_kind_check rejects kind' } });
  const mail = sender(db);
  const warnings = [];
  const previous = console.warn;
  let result;
  try {
    console.warn = (...args) => warnings.push(args.join(' '));
    result = await mail.run();
  } finally { console.warn = previous; }
  assert.equal(result.skipped, 'kind_not_migrated');
  assert.equal(result.sent, 0);
  assert.deepEqual(db.events, ['claim']);
  assert.deepEqual(db.tables.lifecycle_emails, []);
  assert.deepEqual(mail.delivered, []);
  assert.match(warnings.join(' '), /2026-11-29-lektion1-done.sql/);
});

test('failed eligibility/ledger reads fail closed before claims', async () => {
  for (const errorTable of ['lesson_progress', 'lifecycle_customer_state', 'profiles', 'purchases', 'subscriptions', 'lifecycle_emails']) {
    const db = database([learner('learner')], { errorTable });
    await assert.rejects(sender(db).run(), /unavailable/, errorTable);
    assert.deepEqual(db.events, []);
  }
});

test('purchase, opt-out, other mail or incomplete progress just before claim stops the send', async () => {
  for (const change of [
    (tables) => tables.purchases.push({ user_id: 'learner', product_key: 'course_a1_1', status: 'active' }),
    (tables) => { tables.lifecycle_customer_state[0].email_opted_out = true; },
    (tables) => tables.lifecycle_emails.push({ user_id: 'learner', kind: 'welcome', sent_at: iso(NOW) }),
    (tables) => { tables.lesson_progress[0].status = 'started'; },
  ]) {
    const db = database([learner('learner')], { beforeRecheck: change });
    assert.equal((await sender(db).run()).sent, 0);
    assert.deepEqual(db.events, []);
  }
});

test('real trial-mail days are reserved without a ledger claim; activation/reminder audiences are disjoint', async () => {
  assert.match(read('netlify/functions/trial-lifecycle.mjs'), /schedule\('0 8 \* \* \*'/);
  for (let day = 0; day < 10; day++) {
    for (let hour = 0; hour < 24; hour++) {
      const start = NOW - (day * 24 + hour) * HOUR;
      const person = learner('learner', { profile: { trial_started_at: iso(start), trial_ends_at: iso(start + 7 * 24 * HOUR) } });
      const db = database([person]);
      const trialRun = Date.UTC(2026, 11, 3, 8);
      const selected = (await Promise.all(TRIAL_KINDS.map((kind) => trialRecipients(kind, { client: db, now: trialRun })))).flat();
      if (selected.length) {
        assert.equal(isTrialMailDay(person.profile, NOW), true);
        assert.deepEqual(await selectLektion1Recipients(db, { now: NOW }), []);
      }
    }
  }
  const person = learner('learner');
  const db = database([person]);
  assert.equal((await selectLektion1Recipients(db, { now: NOW })).length, 1);
  for (const kind of ['activation_d1', 'activation_d4']) assert.deepEqual(await activationCandidates(kind, { client: db, now: NOW }), []);
  assert.equal(canOpenStep('a1.1', { kind: 'lektion', nr: 2 }, { profile: person.profile, purchases: [] }, NOW), false);
});

test('short canonical copy, one tagged purchase button, shared unsubscribe and footer', () => {
  const item = mailItem(LEKTION1_KIND, { id: 'learner', email: 'learner@example.test' }, { now: NOW });
  const template = lektion1Template(NOW);
  assert.equal(item.subject, template.subject);
  const visible = item.html.replace(/<[^>]*>/g, ' ');
  assert.doesNotMatch(visible, /\bpro\b|per month|\/month|monat|unlimited|haven.t started|inactive|last chance|hurry|guarantee/i);
  for (const line of A11_FIRST_STEPS[LEKTION1_ID].canDoEn.slice(0, 3)) assert.ok(item.html.includes(line.replace(/^I can /, 'You can now ').replace(/\bmy\b/g, 'your')));
  assert.ok(item.html.includes(A11_FIRST_STEPS['a1.1-l02'].situationEn));
  assert.equal((template.body.match(/<p\b/g) || []).length, 3);
  const links = [...item.html.matchAll(/href="([^"]+)"/g)].map((m) => new URL(m[1]));
  const ctas = links.filter((u) => u.searchParams.get('utm_content') === 'cta');
  assert.equal(ctas.length, 1);
  assert.equal(ctas[0].origin, 'https://deutsch-meister.de');
  assert.equal(ctas[0].pathname, '/subscription');
  assert.equal(ctas[0].searchParams.get('buy'), 'course_a1_1');
  assert.equal(ctas[0].searchParams.get('utm_source'), 'email');
  assert.equal(ctas[0].searchParams.get('utm_medium'), 'lifecycle');
  assert.equal(ctas[0].searchParams.get('utm_campaign'), 'lektion1-done');
  assert.deepEqual(item.headers, unsubscribeHeaders(unsubscribeUrl('learner')));
  assert.ok(links.some((u) => u.href === unsubscribeUrl('learner')));
  assert.match(item.html, /Unsubscribe from DeutschMeister emails/);
  assert.match(item.html, /DeutschMeister ·/);
  assert.match(item.html, /Follow us:/);
});

test('no typed price; full price line equals pricing data on both sides of launch deadline', () => {
  const source = read('netlify/functions/_shared/lektion1Done.mjs');
  assert.doesNotMatch(source, /[€$]\s*\d|\d[\d.,]*\s*(?:€|\bEUR\b)|\b\d+[.,]\d{2}\b/);
  for (const now of [Date.parse(LAUNCH_ENDS_AT) - 1, Date.parse(LAUNCH_ENDS_AT) + 1000]) {
    const item = mailItem(LEKTION1_KIND, { id: 'learner', email: 'learner@example.test' }, { now });
    const price = coursePriceLine('a1.1', now);
    assert.ok(item.html.includes(price));
    assert.deepEqual(item.html.match(/€\d+\.\d{2}/g), price.match(/€\d+\.\d{2}/g));
  }
});

test('migration preserves live CHECK and claims; activation flags are independent', () => {
  const sql = read('migrations/2026-11-29-lektion1-done.sql');
  assert.match(sql, /pg_get_expr\(conbin, conrelid\)/);
  assert.match(sql, /OR kind = %L/);
  assert.match(sql, /'lektion1_done'/);
  assert.doesNotMatch(sql, /DELETE FROM|DROP TABLE|DROP VIEW|DROP INDEX/i);
  assert.match(read('scripts/shared-files.mjs'), /a11\.firstSteps\.js', 'netlify\/functions\/_shared\/a11\.firstSteps\.mjs/);
  const job = read('netlify/functions/activation-lifecycle.mjs');
  assert.match(job, /LIFECYCLE_ACTIVATION_ENABLED !== 'true' && !lektion1Enabled\(\)/);
  assert.match(job, /LIFECYCLE_ACTIVATION_ENABLED === 'true' \? Object\.keys\(WINDOWS\) : \[\]/);
  assert.match(job, /export const handler = schedule\('30 9 \* \* \*'/);
});