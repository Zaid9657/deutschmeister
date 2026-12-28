// Guard suite for the lifecycle email jobs. Run with `npm test`.
//
// What it pins, and why each pin exists:
//
//   1. WINDOW DISJOINTNESS. The trial sequence (trial-lifecycle.mjs) fires on
//      fixed days from signup; the activation sequence must not land on the
//      same day, or a stalled user gets two lifecycle mails in one morning.
//      The trial days are hardcoded here WITH their source locations — if you
//      move a trial window, update this table in the same commit or the test
//      will pin the old reality. Days alone were not enough (review X-097,
//      2026-10-25): the jobs run at 08:00 and 09:30, and while each measured
//      from its own run, a trial begun between those times got trial_day3 and
//      activation_d4 on the same morning. 1b replays both crons, read from the
//      schedule() literals, through the jobs' own selections.
//
//   2. CLAIM DISCIPLINE. Activation copy asserts the reader has not started a
//      lesson, so the code path that keeps that true (the eligibility re-read
//      before the claim, the master switch, claim-before-send) is asserted
//      structurally against the source.
//
//   3. COPY BANS. Same bans as everywhere else: no price digits and no minute
//      figures (the function cannot import src/data, so the safe rule is no
//      figures at all; "ten minutes" for the level test was allowed here until
//      2026-10-25, against about 20 in marketing.js), no "unlimited", and CTA
//      links follow CLAUDE.md's trailing-slash rule: a prerendered route with
//      its slash, the course (an SPA route) without one.
//
//   6. THE AUDIENCE COUNTS EVERY LESSON. The activation mail goes to status
//      'new' in lifecycle_customer_state. Until 2026-09-28 that view counted
//      three progress tables, and the A1.1 course player writes none of them,
//      so learners in the middle of a Lektion were mailed (scorecard §3 #8c:
//      6 of 160 mails in 30 days; 30 across every uncounted source). The class
//      is closed here: every table the app writes is classified as a lesson
//      source or not, and the newest view must list exactly the sources.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { WINDOWS, TEMPLATES, selectCandidates as activationCandidates } from '../netlify/functions/activation-lifecycle.mjs';
import { TRIAL_KINDS, TRIAL_WINDOWS, selectRecipients as trialRecipients, utcDayStart } from '../netlify/functions/trial-lifecycle.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const DAY = 24 * 60 * 60 * 1000;

// ---------------------------------------------------------------------------
// 1. Windows
// ---------------------------------------------------------------------------

// Days-from-signup ranges the TRIAL sequence occupies, for a 7-day trial.
// Sources: netlify/functions/trial-lifecycle.mjs selectRecipients() —
//   trial_day3  selects trial_started_at in [3,4) days ago            → day 3
//   trial_day6  selects trial_ends_at within the next 24h             → day 6–7
//   trial_ended selects trial_ends_at 1–2 days ago                    → day 8–9
const TRIAL_OCCUPIED = [
  [3, 4],
  [6, 7],
  [8, 9],
];

// The two mails around the confirmation, in HOURS (2026-11-15, plan "Stop the
// leaks", step 2). Sources: netlify/functions/confirmation-nudge.mjs —
//   confirm_nudge  unconfirmed accounts aged [1 h, 90 d), hourly at :20,
//                  once ever                            → hour 1–2 after signup
//   welcome        addresses confirmed in the last 72 h, hourly at :20, once
//                  ever (send-welcome-email.mjs sends it at creation only to an
//                  address confirmed then, a Google sign-up)
//                                                       → within the hour after confirmation
// The nudge mails only unconfirmed accounts and every other lifecycle mail
// only confirmed ones, so the nudge never shares a day with them by audience,
// not by arithmetic. The welcome follows the confirmation that ends the nudge.
const CONFIRMATION_OCCUPIED_HOURS = {
  confirm_nudge: { from: 'signup', hours: [1, 90 * 24] },
  welcome: { from: 'confirmation', hours: [0, 72] },
};

const overlaps = ([a1, a2], [b1, b2]) => a1 < b2 && b1 < a2;

test('activation windows are pinned and sane', () => {
  assert.deepEqual(WINDOWS.activation_d1, { lowerDays: 1, upperDays: 2 });
  assert.deepEqual(WINDOWS.activation_d4, { lowerDays: 4, upperDays: 5 });
  for (const [kind, w] of Object.entries(WINDOWS)) {
    assert.ok(w.lowerDays >= 1, `${kind} would mail within 24h of signup — too soon after the welcome mail`);
    assert.ok(w.lowerDays < w.upperDays, `${kind} window is empty or inverted`);
  }
});

test('activation windows never land on a trial-mail day', () => {
  for (const [kind, w] of Object.entries(WINDOWS)) {
    for (const trial of TRIAL_OCCUPIED) {
      assert.ok(
        !overlaps([w.lowerDays, w.upperDays], trial),
        `${kind} [${w.lowerDays},${w.upperDays}) collides with a trial-sequence day [${trial}) — a stalled user would get two lifecycle mails in one day`,
      );
    }
  }
});

// ---------------------------------------------------------------------------
// 1b. The real run times (review X-097, 2026-10-25)
// ---------------------------------------------------------------------------

/** Minutes after 00:00 UTC, in ms, of a daily schedule('M H * * *') literal. */
const cronAt = (file) => {
  const [minute, hour] = read(file).match(/schedule\('([^']+)'/)[1].split(' ').map(Number);
  return (hour * 60 + minute) * 60000;
};
const TRIAL_RUN = cronAt('netlify/functions/trial-lifecycle.mjs');
const ACTIVATION_RUN = cronAt('netlify/functions/activation-lifecycle.mjs');

/**
 * Signups (7-day trials, confirmed a minute later, no lessons, not opted out,
 * nothing mailed yet) behind the reads the two selections make.
 */
function signupDb(signups) {
  const iso = (t) => new Date(t).toISOString();
  const tables = {
    profiles: signups.map(({ id, at }) => ({ id, email_daily_sentence: true, is_subscribed: false, trial_started_at: iso(at), trial_ends_at: iso(at + 7 * DAY) })),
    lifecycle_customer_state: signups.map(({ id, at }) => ({ user_id: id, status: 'new', email_opted_out: false, has_lesson_activity: false, registered_at: iso(at) })),
    lifecycle_emails: [],
  };
  const users = signups.map(({ id, at }) => ({ id, email: `${id}@example.test`, email_confirmed_at: iso(at + 60000) }));
  class Q {
    constructor(rows) { this.rows = rows; }
    select() { return this; }
    gte(k, v) { this.rows = this.rows.filter((r) => r[k] >= v); return this; }
    lt(k, v) { this.rows = this.rows.filter((r) => r[k] < v); return this; }
    eq(k, v) { this.rows = this.rows.filter((r) => r[k] === v); return this; }
    in(k, vs) { this.rows = this.rows.filter((r) => vs.includes(r[k])); return this; }
    then(res, rej) { return Promise.resolve({ data: this.rows, error: null }).then(res, rej); }
  }
  return {
    from: (t) => new Q([...(tables[t] || [])]),
    auth: { admin: { listUsers: async ({ page = 1 } = {}) => ({ data: { users: page === 1 ? users : [] }, error: null }) } },
  };
}

/** Every mail each signup gets when both jobs run daily at their crons: id → [{ kind, day }]. */
async function replay(signups, days) {
  const db = signupDb(signups);
  const mails = new Map(signups.map((s) => [s.id, []]));
  for (const day of days) {
    for (const kind of TRIAL_KINDS) {
      for (const r of await trialRecipients(kind, { client: db, now: day + TRIAL_RUN })) mails.get(r.id).push({ kind, day });
    }
    for (const kind of Object.keys(WINDOWS)) {
      for (const r of await activationCandidates(kind, { client: db, now: day + ACTIVATION_RUN })) mails.get(r.id).push({ kind, day });
    }
  }
  return mails;
}

test('replayed at their real cron times, no signup gets two lifecycle mails on one UTC day, and each mail goes out once', async () => {
  assert.ok(TRIAL_RUN < ACTIVATION_RUN, 'the replay models trial first, activation after it, on the same day');
  const start = Date.UTC(2026, 9, 1);
  // Three days of signups, one every 30 minutes, so every time of day is covered.
  const signups = Array.from({ length: 3 * 48 }, (_, i) => ({ id: `s${i}`, at: start + i * 30 * 60000 }));
  const days = Array.from({ length: 16 }, (_, i) => start + i * DAY);
  const mails = await replay(signups, days);
  const every = [...TRIAL_KINDS, ...Object.keys(WINDOWS)].sort();
  for (const s of signups) {
    const got = mails.get(s.id);
    const when = new Date(s.at).toISOString();
    assert.deepEqual(got.map((m) => m.kind).sort(), every, `trial begun ${when}: each mail exactly once`);
    const byDay = new Map();
    for (const m of got) byDay.set(m.day, [...(byDay.get(m.day) || []), m.kind]);
    for (const [day, kinds] of byDay) {
      assert.equal(kinds.length, 1, `trial begun ${when}: ${kinds.join(' + ')} on ${new Date(day).toISOString().slice(0, 10)}`);
    }
  }
  // Review X-097's learner: a trial begun 2026-10-20 09:00 UTC gets day 3 on the
  // 24th (08:00) and activation day 4 on the 25th (09:30), never both on the 24th.
  const x = await replay([{ id: 'x097', at: Date.UTC(2026, 9, 20, 9) }], Array.from({ length: 12 }, (_, i) => Date.UTC(2026, 9, 18) + i * DAY));
  const on = (kind) => new Date(x.get('x097').find((m) => m.kind === kind).day).toISOString().slice(0, 10);
  assert.equal(on('trial_day3'), '2026-10-24');
  assert.equal(on('activation_d4'), '2026-10-25');
});

test('control: measured from each job’s own run (the pre-2026-10-25 arithmetic), the same crons collide', () => {
  // trial_day3 at D+08:00 took signups in [run-4d, run-3d); activation_d4 at
  // D+09:30 took [run-5d, run-4d). Their overlap is the 90 minutes between runs.
  const day = Date.UTC(2026, 9, 24);
  const trialRun = day + TRIAL_RUN;
  const activationRun = day + ACTIVATION_RUN;
  const signup = Date.UTC(2026, 9, 20, 9);
  const w3 = TRIAL_WINDOWS.trial_day3;
  const w4 = WINDOWS.activation_d4;
  const oldTrial = signup >= trialRun + w3.lowerDays * DAY && signup < trialRun + w3.upperDays * DAY;
  const oldActivation = signup >= activationRun - w4.upperDays * DAY && signup < activationRun - w4.lowerDays * DAY;
  assert.ok(oldTrial && oldActivation, 'the replay above would not catch the class if the old arithmetic did not collide here');
  // Measured from 00:00 UTC of the run's day, the two never meet.
  const ref = utcDayStart(trialRun);
  assert.equal(ref, utcDayStart(activationRun), 'both jobs of a day share one reference');
  const newTrial = signup >= ref + w3.lowerDays * DAY && signup < ref + w3.upperDays * DAY;
  const newActivation = signup >= ref - w4.upperDays * DAY && signup < ref - w4.lowerDays * DAY;
  assert.ok(!(newTrial && newActivation));
});

// ---------------------------------------------------------------------------
// 2. The code paths that keep the copy honest
// ---------------------------------------------------------------------------

test('the function ships off, re-checks eligibility, and claims before sending', () => {
  const src = read('netlify/functions/activation-lifecycle.mjs');

  // Master switch: exact-string gate, so a typo'd value stays off.
  assert.ok(
    src.includes(`process.env.LIFECYCLE_ACTIVATION_ENABLED !== 'true'`),
    'master switch gate missing — the job would run by default',
  );

  // The eligibility re-read must happen inside the send loop, before the claim.
  const loopBody = src.slice(src.indexOf('for (let i = 0; i < recipients.length'));
  const recheckAt = loopBody.indexOf('recheckStillNew(');
  const claimAt = loopBody.indexOf(".upsert(");
  assert.ok(recheckAt !== -1, 'eligibility re-read missing from the send loop');
  assert.ok(claimAt !== -1, 'claim upsert missing from the send loop');
  assert.ok(recheckAt < claimAt, 'eligibility must be re-read BEFORE the claim, not after');

  // Claim-before-send with the shared unique key.
  assert.ok(src.includes(`onConflict: 'user_id,kind'`), 'claim must use the lifecycle_emails unique key');

  // Selection reads the one shared definition of funnel status.
  assert.ok(src.includes(`from('lifecycle_customer_state')`), 'selection must read lifecycle_customer_state');
});

test('the migration admits the new kinds and defines the view', () => {
  const sql = read('migrations/2026-08-22-activation-lifecycle.sql');
  for (const kind of Object.keys(WINDOWS)) {
    assert.ok(sql.includes(`'${kind}'`), `migration does not admit kind ${kind} — the claim insert would fail`);
  }
  assert.ok(sql.includes('lifecycle_customer_state'), 'migration must create the funnel-state view');
  assert.ok(/REVOKE ALL ON public\.lifecycle_customer_state FROM anon, authenticated/.test(sql), 'view must not be client-readable');
});

// ---------------------------------------------------------------------------
// 3. Copy bans
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// 4. Confirmation nudge (the third job — unconfirmed accounts only)
// ---------------------------------------------------------------------------
//
// Its audience is the mirror image of the other two: trial and activation
// mail ONLY confirmed users; the nudge mails ONLY unconfirmed ones. That
// disjointness replaces window arithmetic, and it is what these pins defend.

test('the nudge ships off, claims before sending, and mails only unconfirmed accounts', () => {
  const src = read('netlify/functions/confirmation-nudge.mjs');

  assert.ok(
    src.includes(`process.env.CONFIRM_NUDGE_ENABLED !== 'true'`),
    'master switch gate missing — the nudge would run by default',
  );

  // Audience disjointness: selection keeps only users WITHOUT a confirmation
  // timestamp, while both other jobs filter the opposite way.
  assert.ok(src.includes('!u.email_confirmed_at'), 'selection must keep only unconfirmed users');
  for (const other of ['netlify/functions/trial-lifecycle.mjs', 'netlify/functions/activation-lifecycle.mjs']) {
    assert.ok(
      read(other).includes('u.email_confirmed_at)'),
      `${other} no longer filters to confirmed users — the audiences would overlap`,
    );
  }

  // Claim-before-send with the shared unique key, and the claim precedes the
  // Resend call in source order.
  assert.ok(src.includes(`onConflict: 'user_id,kind'`), 'claim must use the lifecycle_emails unique key');
  assert.ok(src.indexOf('.upsert(') < src.indexOf('await sendBatch(resendKey'), 'claim must come BEFORE the send');

  // Hygiene: disposable domains and opted-out profiles are excluded, the
  // per-run cap exists, and the copy's "only reminder" promise is structural.
  assert.ok(src.includes('isBlockedEmail'), 'disposable-domain hygiene missing');
  // Opt-outs go through the one shared reader (which filters
  // email_daily_sentence = false and throws on error); tests/email-opt-out.test.mjs
  // runs this selection against it and proves an opted-out account is left out.
  assert.ok(src.includes('fetchOptedOutIds(client)'), 'opt-out exclusion missing');
  assert.ok(/PER_RUN\s*=\s*\d+/.test(src), 'per-run send cap missing');
});

test('the confirmation windows match the table above, and the job runs hourly', async () => {
  const nudge = await import('../netlify/functions/confirmation-nudge.mjs');
  assert.deepEqual(
    { confirm_nudge: [nudge.MIN_AGE_HOURS, nudge.MAX_AGE_DAYS * 24], welcome: [0, nudge.WELCOME_WINDOW_HOURS] },
    Object.fromEntries(Object.entries(CONFIRMATION_OCCUPIED_HOURS).map(([k, v]) => [k, v.hours])),
  );
  // An hour-long window only means "after one hour" if the job runs every hour.
  assert.equal(read('netlify/functions/confirmation-nudge.mjs').match(/schedule\('([^']+)'/)[1], '20 * * * *');
  // The welcome is no longer sent at account creation to an unconfirmed address.
  const welcome = read('netlify/functions/send-welcome-email.mjs');
  assert.ok(welcome.indexOf('!lookup.user.email_confirmed_at') !== -1, 'the webhook must skip unconfirmed accounts');
  assert.ok(welcome.indexOf('!lookup.user.email_confirmed_at') < welcome.indexOf("fetchImpl('https://api.resend.com/emails'"), 'the skip comes before the send');
  // Both welcome paths claim the same kind before sending.
  for (const file of ['netlify/functions/send-welcome-email.mjs', 'netlify/functions/confirmation-nudge.mjs']) {
    const src = read(file);
    assert.ok(/kind: WELCOME_KIND/.test(src), `${file}: the welcome claim is missing`);
  }
  assert.ok(read('migrations/2026-11-15-welcome-after-confirmation.sql').includes(`'welcome'`), 'the migration must admit the welcome kind');
  assert.ok(read('migrations/2026-11-01-retryable-lifecycle-mail.sql').includes(`'welcome'`), 'the draft CHECK must not drop the welcome kind');
});

test('nudge copy keeps its promises and carries no figures', async () => {
  const { bodyHtml, MIN_AGE_HOURS, MAX_AGE_DAYS, PER_RUN } = await import('../netlify/functions/confirmation-nudge.mjs');
  const html = bodyHtml('https://deutsch-meister.de/.netlify/functions/confirm-continue?uid=x&exp=1&token=y');
  // "It's the only reminder we'll send" is made true by the ledger; the copy
  // must keep saying it as long as the ledger enforces it (and vice versa).
  assert.ok(/only reminder/.test(html), 'the one-shot promise left the copy — re-check it against the ledger');
  assert.ok(!/€\s?\d|\d+[.,]\d\d\s?€/.test(html), 'price figure in nudge copy');
  assert.ok(!/\b(unbegrenzt\w*|unlimited)\b/i.test(html), 'unlimited claim in nudge copy');
  // One hour since 2026-11-15 (two days before): enough for the normal
  // confirmation email to land first, soon enough to reach the learner while
  // they still want in.
  assert.ok(MIN_AGE_HOURS >= 1, 'nudging within the first hour races the normal confirmation email');
  assert.ok(MAX_AGE_DAYS <= 90, 'mailing addresses older than 90 days is a deliverability risk');
  assert.ok(PER_RUN <= 100, 'per-run cap too high for a cold-ish list');
});

test('confirm-continue verifies an expiring token and never links confirmed accounts', () => {
  const src = read('netlify/functions/confirm-continue.mjs');
  // exp is part of the signed string AND checked against the clock.
  assert.ok(src.includes('`confirm:${userId}:${expEpochSeconds}`'), 'exp must be inside the HMAC input');
  assert.ok(src.includes('expNum * 1000 < Date.now()'), 'token expiry check missing');
  assert.ok(src.includes('timingSafeEqual'), 'token comparison must be constant-time');
  // Already-confirmed users get the login page, not a fresh session link.
  assert.ok(src.indexOf('email_confirmed_at) return redirect') !== -1, 'confirmed accounts must not be re-linked');
});

test('the nudge migration admits the confirm_nudge kind', () => {
  const sql = read('migrations/2026-09-02-confirmation-nudge.sql');
  assert.ok(sql.includes(`'confirm_nudge'`), 'migration does not admit confirm_nudge');
  // And it must keep admitting every kind the other jobs still use.
  for (const kind of ['trial_day3', 'trial_day6', 'trial_ended', 'activation_d1', 'activation_d4']) {
    assert.ok(sql.includes(`'${kind}'`), `migration dropped kind ${kind} — existing jobs would fail to claim`);
  }
});

// ---------------------------------------------------------------------------
// 5. Copy bans (activation)
// ---------------------------------------------------------------------------

test('activation copy carries no figures, no unlimited claims, and correctly slashed CTAs', () => {
  assert.ok(Object.keys(TEMPLATES).length >= 2, 'templates missing');
  for (const [kind, tpl] of Object.entries(TEMPLATES)) {
    const text = `${tpl.subject} ${tpl.body}`;
    // No euro amounts, big counts or minute figures: the function cannot import
    // src/data, so any figure here would be retyped and would rot. The level
    // test was promised here as "ten minutes" (about 20 in marketing.js) until
    // 2026-10-25, when the allowance for "10 minutes" was dropped.
    assert.ok(!/€\s?\d|\d+[.,]\d\d\s?€/.test(text), `${kind}: price figure in copy`);
    assert.ok(
      !/\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|fifteen|twenty|thirty)[\s-]+minutes?\b/i.test(text.replace(/<[^>]+>/g, ' ')),
      `${kind}: a minute figure in copy`,
    );
    assert.ok(!/\b(unbegrenzt\w*|unlimited)\b/i.test(text), `${kind}: unlimited claim`);
    // CLAUDE.md trailing slashes: a prerendered route is linked with its slash
    // (a 301 on every click otherwise); the course is an SPA rewrite route and
    // takes none.
    const path = new URL(tpl.ctaHref).pathname;
    assert.ok(
      /\/$/.test(path) || /^\/course\/[a-z][0-9]\.[0-9](?:\/(?:l|checkpoint)\/\d+)?$/.test(path),
      `${kind}: CTA "${tpl.ctaHref}" — a prerendered route needs its trailing slash, the course route none`,
    );
  }
});

// ---------------------------------------------------------------------------
// 6. The activation audience counts every kind of lesson activity (#8c)
// ---------------------------------------------------------------------------
//
// A lesson-activity source is a table where a row means the learner opened or
// answered teaching content. The activation copy assumes the reader has none,
// so every such table must feed lifecycle_customer_state.status. Add a table
// the app writes and this suite makes you decide which list it belongs in.

const LESSON_ACTIVITY_SOURCES = {
  user_grammar_progress: 'a grammar lesson opened or finished',
  user_listening_progress: 'a listening lesson finished',
  user_reading_progress: 'a reading lesson read',
  lesson_progress: 'course player: a Lektion opened or finished (/course/:level/l/:nr)',
  lesson_attempts: 'course player or checkpoint: an answered item',
  review_cards: 'course spaced review, seeded by a finished Lektion',
  program_progress: 'a course or program item ticked done',
  writing_submissions: 'an AI-graded writing task',
  exam_attempts: 'a mock exam or Abschlusstest section',
  vocab_srs_cards: 'a word in the vocabulary trainer',
  speaking_sessions: 'an AI speaking session (the SQL leaves out the placement check)',
};

// Written by the app or a function, but a row does NOT mean a lesson.
const NOT_LESSON_ACTIVITY = {
  profiles: 'account and settings',
  signup_attempts: 'written before the account exists',
  audit_logs: 'logins and other events; a login is not a lesson',
  subscriptions: 'money',
  purchases: 'money',
  payment_failures: 'money',
  webhook_logs: 'money',
  coupons: 'admin: discount governance',
  coupon_redemptions: 'money',
  lifecycle_emails: 'our own mail ledger',
  mail_delivery_claims: 'durable outbound mail claims, not learner activity',
  followup_claims: 'delivery claims for explicitly requested course reminders',
  followup_consents: 'email preference receipts, independent of course progress',
  followup_intents: 'commerce and signup signals, no lesson opened or answered',
  weekly_metrics: 'our own metrics',
  agent_incidents: 'the hourly sentinel’s incident ledger (ops, no learner row)',
  support_tickets: 'support',
  support_ticket_messages: 'support',
  admin_audit_log: 'admin',
  video_library: 'admin content',
  xray_usage: 'Sentence X-Ray is a tool, used signed out too; the d4 mail recommends it',
  speaking_messages: 'exists only inside a speaking_sessions row, which is counted',
  speaking_evaluations: 'exists only after a speaking_sessions row, which is counted',
  speaking_usage: 'the allowance meter of a speaking session, which is counted',
  speaking_wallet: 'credit balance',
  speaking_wallet_transactions: 'credit ledger',
};

// The only files allowed to write through a table name held in a lowercase
// variable, which the scan below cannot resolve. They edit content rows, never
// a learner's. A learner-progress write must name its table literally or
// through an UPPER_CASE const.
const DYNAMIC_WRITE_FILES = ['netlify/functions/admin-content.mjs'];

const walk = (dir, out = []) => {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules') continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(m?js|jsx)$/.test(name)) out.push(p);
  }
  return out;
};

// Every table written (insert/upsert/update) by the SPA or a Netlify function.
// A chain runs from `.from(...)` to the next `.from(` or statement end.
function writtenTables() {
  const written = new Map();
  const dynamic = [];
  for (const file of [...walk(join(ROOT, 'src')), ...walk(join(ROOT, 'netlify/functions'))]) {
    const rel = file.slice(ROOT.length + 1);
    const src = readFileSync(file, 'utf8');
    const consts = new Map([...src.matchAll(/const\s+([A-Z_][A-Z0-9_]*)\s*=\s*'([a-z_]+)'/g)].map((m) => [m[1], m[2]]));
    for (const m of src.matchAll(/\.from\(\s*(?:'([a-z_]+)'|([A-Za-z_][A-Za-z0-9_]*))\s*\)/g)) {
      const rest = src.slice(m.index + m[0].length, m.index + m[0].length + 300);
      const stop = rest.search(/\.from\(|;\s*\n/);
      const chain = stop === -1 ? rest : rest.slice(0, stop);
      if (!/\.(insert|upsert|update)\(/.test(chain)) continue;
      const table = m[1] || consts.get(m[2]);
      if (!table) {
        dynamic.push(rel);
        continue;
      }
      if (!written.has(table)) written.set(table, new Set());
      written.get(table).add(rel);
    }
  }
  return { written, dynamic };
}

// The newest migration that (re)defines the view is the definition once it is
// applied; migrations/README.md says which ones are.
function newestViewMigration() {
  const files = readdirSync(join(ROOT, 'migrations'))
    .filter((f) => f.endsWith('.sql'))
    .sort()
    .filter((f) => /CREATE OR REPLACE VIEW public\.lifecycle_customer_state/.test(read(`migrations/${f}`)));
  assert.ok(files.length > 0, 'no migration defines lifecycle_customer_state');
  const file = files[files.length - 1];
  return { file, sql: read(`migrations/${file}`) };
}

const stripSqlComments = (s) => s.replace(/--[^\n]*/g, '');

test('every table the app writes is classified as a lesson source or not', () => {
  const { written, dynamic } = writtenTables();

  const both = Object.keys(LESSON_ACTIVITY_SOURCES).filter((t) => t in NOT_LESSON_ACTIVITY);
  assert.deepEqual(both, [], `classified both ways: ${both.join(', ')}`);

  const unclassified = [...written.keys()]
    .filter((t) => !(t in LESSON_ACTIVITY_SOURCES) && !(t in NOT_LESSON_ACTIVITY))
    .map((t) => `${t} (${[...written.get(t)].join(', ')})`);
  assert.deepEqual(
    unclassified,
    [],
    'new written table(s). If a row means the learner opened or answered teaching content, add it to ' +
      'LESSON_ACTIVITY_SOURCES and to lifecycle_customer_state in a new migration; otherwise add it to ' +
      `NOT_LESSON_ACTIVITY with the reason: ${unclassified.join('; ')}`,
  );

  // Scanner sanity: it must see every source being written, including the
  // course player's (review_cards is written through a TABLE const).
  const unseen = Object.keys(LESSON_ACTIVITY_SOURCES).filter((t) => !written.has(t));
  assert.deepEqual(unseen, [], `scan no longer sees writes to: ${unseen.join(', ')} (scanner broken, or the source is gone)`);

  const hidden = [...new Set(dynamic)].filter((f) => !DYNAMIC_WRITE_FILES.includes(f));
  assert.deepEqual(hidden, [], `write through an unresolvable table variable in: ${hidden.join(', ')}. Name the table literally or via an UPPER_CASE const`);
});

test('the newest lifecycle_customer_state counts exactly the lesson sources', () => {
  const { file, sql } = newestViewMigration();
  const begin = sql.indexOf('-- lesson-activity sources: begin');
  const end = sql.indexOf('-- lesson-activity sources: end');
  assert.ok(begin !== -1 && end > begin, `${file}: lesson-activity source markers missing`);

  const block = stripSqlComments(sql.slice(begin, end));
  const inView = new Set([...block.matchAll(/FROM\s+public\.([a-z_]+)/g)].map((m) => m[1]));
  const missing = Object.keys(LESSON_ACTIVITY_SOURCES).filter((t) => !inView.has(t));
  const extra = [...inView].filter((t) => !(t in LESSON_ACTIVITY_SOURCES));
  assert.deepEqual(missing, [], `${file}: lesson source(s) missing from the view, so their learners stay 'new' and get mailed: ${missing.join(', ')}`);
  assert.deepEqual(extra, [], `${file}: table(s) in the view that are not listed as sources: ${extra.join(', ')}`);

  // The block is the has_lesson_activity expression, and status reads it:
  // the only way to 'activated'.
  assert.match(sql.slice(end), /^-- lesson-activity sources: end\s*\)\s*AS has_lesson_activity/, `${file}: the source block must close into has_lesson_activity`);
  const view = stripSqlComments(sql.slice(sql.indexOf('CREATE OR REPLACE VIEW public.lifecycle_customer_state')));
  assert.match(view, /WHEN\s+a\.has_lesson_activity\s+THEN\s+'activated'/, `${file}: status must read has_lesson_activity`);
  assert.equal((view.match(/THEN\s+'activated'/g) || []).length, 1, `${file}: a second path to 'activated' bypasses the source list`);

  // Posture: no privilege added, service role only.
  assert.match(sql, /WITH \(security_invoker = true\)/, `${file}: the view must stay security_invoker`);
  assert.match(sql, /REVOKE ALL ON public\.lifecycle_customer_state FROM PUBLIC, anon, authenticated/, `${file}: view must not be client-readable (name PUBLIC too)`);
  assert.match(sql, /GRANT SELECT ON public\.lifecycle_customer_state TO service_role/, `${file}: service role must keep SELECT`);
});

test('the activation mailer reads the one definition and never re-derives it', () => {
  const src = read('netlify/functions/activation-lifecycle.mjs');
  for (const table of Object.keys(LESSON_ACTIVITY_SOURCES)) {
    assert.ok(!src.includes(`from('${table}')`), `activation-lifecycle.mjs queries ${table} itself; read lifecycle_customer_state instead`);
  }
  // Both reads, selection and the pre-claim re-read, require the column only
  // the 2026-09-28 view has, so an unmigrated view fails closed.
  assert.ok(src.includes(`.eq('has_lesson_activity', false)`), 'selection must require has_lesson_activity = false');
  const recheck = src.slice(src.indexOf('async function recheckStillNew'), src.indexOf('async function sendBatch'));
  assert.ok(recheck.includes('has_lesson_activity === false'), 'the pre-claim re-read must require has_lesson_activity = false');
});
