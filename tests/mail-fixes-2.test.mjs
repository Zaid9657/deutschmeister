// Website programme, mail fixes round 2 (MAIL-002, 005, 006, 010, 014).
import test from 'node:test';
import assert from 'node:assert/strict';
// The mailers read their secrets at import time and fail closed without them.
process.env.UNSUB_SECRET = 'test-only-unsub-secret';
const trial = await import('../netlify/functions/trial-lifecycle.mjs');

const NOW = Date.parse('2026-12-10T08:00:00Z');
const USER = '11111111-1111-4111-8111-111111111111';
const withEnv = (vars, fn) => {
  const prior = {};
  for (const k of Object.keys(vars)) { prior[k] = process.env[k]; if (vars[k] === undefined) delete process.env[k]; else process.env[k] = vars[k]; }
  try { return fn(); } finally { for (const k of Object.keys(vars)) { if (prior[k] === undefined) delete process.env[k]; else process.env[k] = prior[k]; } }
};
const viewDb = (rows, { fail = false } = {}) => ({
  from(table) {
    assert.equal(table, 'lifecycle_customer_state');
    return { select: () => ({ in: async (_c, ids) => (fail
      ? { data: null, error: { message: 'boom' } }
      : { data: rows.filter((r) => ids.includes(r.user_id)), error: null }) }) };
  },
});

// ─── MAIL-002 ────────────────────────────────────────────────────────────────
test('MAIL-002: "saved progress" is said only to learners with lesson activity', () => {
  const active = trial.mailItem('trial_ended', { id: USER, email: 'a@example.test', hasActivity: true }, { now: NOW });
  assert.equal(active.subject, 'Your progress is saved');
  assert.match(active.html, /Your saved progress is still in your account/);
  for (const hasActivity of [false, null, undefined]) {
    const item = trial.mailItem('trial_ended', { id: USER, email: 'a@example.test', hasActivity }, { now: NOW });
    assert.equal(item.subject, 'Your trial has ended');
    assert.doesNotMatch(item.html, /progress|saved/i);
    assert.match(item.html, /Lektion 1 of A1\.1 stays free\./);
  }
});

test('MAIL-002: the German variant branches the same way', () => {
  withEnv({ LIFECYCLE_LATE_TRIAL_ENABLED: 'true', LIFECYCLE_LATE_TRIAL_COHORT_START: '2026-11-01T00:00:00Z' }, () => {
    const active = trial.mailItem('trial_ended', { id: USER, email: 'a@example.test', hasActivity: true }, { now: NOW });
    assert.equal(active.subject, 'Ihr Lernfortschritt bleibt gespeichert');
    const neutral = trial.mailItem('trial_ended', { id: USER, email: 'a@example.test', hasActivity: false }, { now: NOW });
    assert.equal(neutral.subject, 'Ihre Testphase ist beendet');
    assert.match(neutral.html, /lang="de"/);
    assert.doesNotMatch(neutral.html, /Lernfortschritt|gespeichert/);
  });
});

test('MAIL-002: other kinds are untouched by the activity flag', () => {
  for (const kind of ['trial_day3', 'trial_day6']) {
    const a = trial.mailItem(kind, { id: USER, email: 'a@example.test', hasActivity: false }, { now: NOW });
    const b = trial.mailItem(kind, { id: USER, email: 'a@example.test' }, { now: NOW });
    assert.equal(a.subject, b.subject);
    assert.equal(a.html, b.html);
  }
});

test('MAIL-002: withLessonActivity reads the view, never drops or adds a recipient, and fails neutral', async () => {
  const recipients = [{ id: 'u1', email: 'a@x.test' }, { id: 'u2', email: 'b@x.test' }, { id: 'u3', email: 'c@x.test' }];
  const db = viewDb([{ user_id: 'u1', has_lesson_activity: true }, { user_id: 'u2', has_lesson_activity: false }]);
  const out = await trial.withLessonActivity('trial_ended', recipients, db);
  assert.deepEqual(out.map((r) => [r.id, r.hasActivity]), [['u1', true], ['u2', false], ['u3', null]]);
  const failed = await trial.withLessonActivity('trial_ended', recipients, viewDb([], { fail: true }));
  assert.deepEqual(failed.map((r) => [r.id, r.hasActivity]), [['u1', null], ['u2', null], ['u3', null]]);
  const day6 = [{ id: 'u1' }];
  assert.equal(await trial.withLessonActivity('trial_day6', day6, viewDb([], { fail: true })), day6, 'other kinds read nothing');
});

// ─── MAIL-005 ────────────────────────────────────────────────────────────────
test('MAIL-005: the confirmation nudge makes no claim about how long ago signup was', async () => {
  process.env.CAMPAIGN_SECRET = process.env.CAMPAIGN_SECRET || 'test-only-campaign-secret';
  const nudge = await import('../netlify/functions/confirmation-nudge.mjs');
  const html = nudge.bodyHtml('https://deutsch-meister.de/continue?x=1');
  assert.doesNotMatch(html, /a while ago|never happened/i);
  assert.match(html, /confirming your email — hasn't happened yet/);
});
