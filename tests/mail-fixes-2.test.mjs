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

// ─── MAIL-006 ────────────────────────────────────────────────────────────────
import { readFileSync } from 'node:fs';
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('MAIL-006: batch keys follow campaign/<id>/batch-<i> and reject bad input', async () => {
  const campaign = await import('../netlify/functions/send-campaign.mjs');
  assert.equal(campaign.campaignBatchKey('launch-2026-12', 3), 'campaign/launch-2026-12/batch-3');
  assert.throws(() => campaign.campaignBatchKey('', 0));
  assert.throws(() => campaign.campaignBatchKey('a/b', 0));
  assert.throws(() => campaign.campaignBatchKey('launch', -1));
  assert.equal(campaign.isCampaignId('ab'), false);
  assert.equal(campaign.isCampaignId(undefined), false);
});

test('MAIL-006: sendBatch sends the key, reports a 409 as a conflict, sends no key when none is given', async () => {
  const campaign = await import('../netlify/functions/send-campaign.mjs');
  const seen = [];
  const fetchWith = (status) => async (_url, init) => { seen.push(init.headers); return { status, ok: status < 300, text: async () => 'x' }; };
  assert.equal(await campaign.sendBatch('k', [], 'campaign/x-1/batch-0', fetchWith(200)), 'accepted');
  assert.equal(seen[0]['Idempotency-Key'], 'campaign/x-1/batch-0');
  assert.equal(await campaign.sendBatch('k', [], 'campaign/x-1/batch-0', fetchWith(409)), 'conflict');
  assert.equal(await campaign.sendBatch('k', [], undefined, fetchWith(200)), 'accepted');
  assert.equal('Idempotency-Key' in seen[2], false, 'a test send carries no key');
  await assert.rejects(campaign.sendBatch('k', [], 'campaign/x-1/batch-0', fetchWith(500)), /Resend batch 500/);
});

test('MAIL-006: a live request without a campaignId is refused with 400 before any audience read', async () => {
  process.env.CAMPAIGN_SECRET = 'test-only-campaign-secret';
  process.env.RESEND_API_KEY = 'test-key';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-key';
  const mod = await import(`../netlify/functions/send-campaign.mjs?fresh=${Date.now()}`);
  const call = (payload) => mod.handler({ httpMethod: 'POST', headers: { 'x-campaign-secret': 'test-only-campaign-secret' }, body: JSON.stringify(payload) });
  const res = await call({ subject: 's', body: '<p>b</p>' });
  assert.equal(res.statusCode, 400);
  assert.match(res.body, /campaignId/);
  assert.equal((await call({ subject: 's', body: '<p>b</p>', campaignId: 'a/b' })).statusCode, 400);

  const src = read('netlify/functions/send-campaign.mjs');
  assert.ok(src.indexOf('!isCampaignId(campaignId)') < src.indexOf('recipients = await fetchAllUserEmails()'), 'validated before the audience is read');
  assert.ok(src.includes('campaignBatchKey(campaignId'), 'every live batch is keyed');
});

test('MAIL-006: the operator scripts pass a campaignId', () => {
  assert.match(read('drafts/send-launch-sublevel-1.sh'), /CAMPAIGN_ID="launch-sublevel-1-\$\{HASH:0:12\}"[\s\S]*campaignId/);
  assert.match(read('drafts/send-launch-email-1.sh'), /campaignId: "launch-telc-b1-1"/);
});

// ─── MAIL-010 ────────────────────────────────────────────────────────────────
test('MAIL-010: the late-trial "Lernbereich öffnen" button opens the course, not the purchase page', async () => {
  const { lateTrialItem, LATE_TRIAL_DAYS } = await import('../netlify/functions/_shared/lateTrial.mjs');
  for (const kind of Object.keys(LATE_TRIAL_DAYS)) {
    const { html } = lateTrialItem(kind, { id: USER, email: 'a@example.test' });
    const m = html.match(/<a[^>]*href="([^"]+)"[^>]*>\s*Lernbereich öffnen\s*<\/a>/);
    assert.ok(m, 'the button exists');
    const url = new URL(m[1].replaceAll('&amp;', '&'));
    assert.equal(url.pathname, '/course/a1.1');
    assert.equal(url.searchParams.get('utm_content'), 'cta');
    assert.doesNotMatch(html, /\/subscription/);
  }
});
