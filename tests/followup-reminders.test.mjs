import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { preferenceHandler } from '../netlify/functions/followup-preference.mjs';
import { reminderHandler, draftForRow, followupItem } from '../netlify/functions/followup-reminders.mjs';
import { handleUnsubscribe } from '../netlify/functions/unsubscribe.mjs';
import { FOLLOWUP_NOTICE, followupRequest, recordFollowupIntent } from '../src/lib/followup.js';

const now = Date.now();
const at = hours => new Date(now - hours * 3600000).toISOString();
const actor = '12345678-0000-4000-8000-000000000001';
const receipt = '12345678-0000-4000-8000-000000000002';
const claim = '12345678-0000-4000-8000-000000000003';
const person = { id: actor, email: 'learner@invalid.test', email_confirmed_at: at(36), created_at: at(37) };
const binding = createHash('sha256').update(person.email).digest('hex');
const signal = (type, hours) => ({ type, at: Date.parse(at(hours)) });
const row = {
  user_id: actor, consent_id: receipt, kind: 'saved', level: 'a1.1', locale: 'ar', latest_at: at(25),
  signals: [signal('saved', 25)], address_binding: binding, profile_created_at: person.created_at,
};
const env = { FOLLOWUP_ENABLED: 'true', RESEND_API_KEY: 'synthetic-only', UNSUB_SECRET: 'fake-test-key' };
const scheduled = { body: JSON.stringify({ next_run: at(-1) }) };
const payload = input => ({ httpMethod: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input) });
const auth = user => ({ admin: { getUserById: async id => { assert.equal(id, actor); return { data: { user } }; } } });
const decode = response => JSON.parse(response.body);

test('preference is a new affirmative grant tied to Auth, never a body address, legacy flag or signup metadata', async () => {
  const calls = [];
  const db = { auth: auth(person), rpc(name, args) {
    calls.push({ name, args });
    return { data: { enabled: args.p_action === 'opt-in', eligible: true, blocked: false, recorded: false } };
  } };
  const make = (identify = () => actor, config = env) => preferenceHandler({ identify, db, env: config });
  const opt = { action: 'opt-in', source: 'dashboard', locale: 'ar', notice: FOLLOWUP_NOTICE };
  assert.equal((await make(() => null)(payload(opt))).statusCode, 401);
  assert.equal((await make(undefined, {})(payload(opt))).statusCode, 403);
  for (const patch of [{ notice: null }, { email: person.email }, { user_id: actor }, { action: 'signup' }, { locale: 'de' }, { source: 'cookie' }]) {
    assert.equal((await make()(payload({ ...opt, ...patch }))).statusCode, 400);
  }
  db.auth = auth({ ...person, email_confirmed_at: null });
  assert.equal((await make()(payload(opt))).statusCode, 403);
  assert.equal(calls.length, 0);
  db.auth = auth(person);
  assert.equal(decode(await make()(payload({ action: 'status' }))).enabled, false);
  assert.equal(decode(await make()(payload(opt))).enabled, true);
  assert.deepEqual(calls.at(-1), { name: 'dm_followup_record', args: {
    p_actor: actor, p_binding: binding, p_created: person.created_at, p_action: 'opt-in', p_level: null,
    p_locale: 'ar', p_notice: FOLLOWUP_NOTICE, p_source: 'dashboard',
  } });
  assert.equal((await make()(payload({ action: 'checkout', level: 'A1.1' }))).statusCode, 400);
  assert.equal((await make(undefined, {})(payload({ action: 'opt-out' }))).statusCode, 200);
  assert.equal((await make(undefined, {})(payload({ action: 'cancelled', level: 'a1.1' }))).statusCode, 200);
});

test('the client sends only the selected level and kind and never interrupts a checkout without a session', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => { calls.push({ url, init }); return { ok: true, json: () => ({ recorded: true }) }; });
  const client = { auth: { getSession: async () => ({ data: { session: { access_token: 'fixture', user: person } } }) } };
  assert.equal(await recordFollowupIntent(null, 'saved', 'a1.1'), false);
  assert.equal(await recordFollowupIntent(client, 'signup', 'a1.1'), false);
  await assert.rejects(followupRequest(client, { action: 'opt-in' }, 'someone-else'));
  assert.equal(calls.length, 0);
  for (const type of ['viewed','saved','checkout','cancelled']) {
    assert.ok(await recordFollowupIntent(client, type, 'b1.2'));
    assert.equal(calls.at(-1).init.headers.Authorization, 'Bearer fixture');
    assert.deepEqual(JSON.parse(calls.at(-1).init.body), { action: type, level: 'b1.2' });
  }
  const component = readFileSync(new URL('../src/components/FollowupPreference.jsx', import.meta.url), 'utf8');
  assert.match(component, /checked=\{state.enabled === true\}/);
  assert.doesNotMatch(component, /defaultChecked|dm_cookie_consent/);
  assert.match(component, /safeSetJSON\(hideKey, true\)/);
});

test('24h welcome/view/save or 2h checkout, most advanced intent, no stale messages or grandfathered access', () => {
  for (const kind of ['signup', 'viewed', 'saved', 'checkout']) {
    const age = kind === 'checkout' ? 2 : 24;
    const candidate = { ...row, kind, signals: [signal(kind, age)] };
    assert.equal(draftForRow(candidate, now).type, kind);
    assert.equal(draftForRow(candidate, now - 1), null);
    assert.equal(draftForRow(candidate, now + 7 * 86400000), null);
  }
  const signals = [signal('checkout', 3), signal('viewed', 2)];
  assert.equal(draftForRow({ ...row, kind: 'checkout', signals }, now)?.type, 'checkout');
  assert.equal(draftForRow({ ...row, kind: 'viewed', signals }, now), null);
  assert.equal(draftForRow({ ...row, kind: 'checkout', signals: [...signals, signal('saved', 1)] }, now), null);
  assert.equal(draftForRow({ ...row, profile_created_at: '2021-01-01T00:00:00Z' }), null);
});

function worker({ config = {}, final = [row], claimId = claim, changed = {}, failed, response } = {}) {
  const events = [], sent = [], writes = [];
  let reads = 0;
  const db = {
    auth: { admin: { getUserById() {
      events.push('auth');
      return { data: { user: ++reads === 1 ? person : { ...person, ...changed } } };
    } } },
    rpc(name, args) {
      const op = name === 'dm_followup_claim' ? 'claim' : args.p_claim ? 'recheck' : 'select';
      events.push(op);
      if (failed === op) return { error: { message: 'synthetic error' } };
      if (op === 'claim') return { data: claimId };
      return { data: op === 'recheck' ? final : [row] };
    },
    from(name) {
      assert.equal(name, 'followup_claims');
      return {
        update(fields) { writes.push(fields); return this; },
        eq() { return this; }, select() { return this; },
        single() { return { data: { id: claim } }; },
      };
    },
  };
  const send = async (url, init) => {
    events.push('send');
    sent.push({ url, init });
    if (failed === 'send') throw new Error('test outage');
    return response || { ok: true, json: async () => ({ id: 'synthetic-id' }) };
  };
  const handler = reminderHandler({ db, env: { ...env, ...config }, send, pause: async () => {} });
  return { events, sent, writes, run: event => handler(event || scheduled) };
}

test('disabled, conflicting legacy ledgers, failed lookups, dry run and canary mismatch never send or claim', async () => {
  for (const config of [{ FOLLOWUP_ENABLED: '' }, { LIFECYCLE_RETRY_ENABLED: 'true' },
    { LIFECYCLE_LATE_TRIAL_ENABLED: 'true' }, { RESEND_API_KEY: '' }, { UNSUB_SECRET: '' },
    { FOLLOWUP_DRY_RUN: 'true' }, { NETLIFY_DEV: 'true' }, { CONTEXT: 'deploy-preview' },
    { FOLLOWUP_TEST_RECIPIENTS: 'another@invalid.test' }]) {
    const x = worker({ config });
    await x.run();
    assert.deepEqual(x.sent, []);
    assert.ok(!x.events.includes('claim'));
  }
  const x = worker({ failed: 'select' });
  assert.equal((await x.run()).statusCode, 503);
  assert.equal((await x.run({ body: '{}' })).statusCode, 401);
  assert.deepEqual(x.sent, []);
  const dry = worker({ config: { CAMPAIGN_SECRET: 'manual-test' } });
  assert.equal(decode(await dry.run({ headers: { 'x-campaign-secret': 'manual-test' } })).dry, true);
  assert.deepEqual(dry.events, ['select','auth']);
});

test('a concurrent claim, opt-out, order, changed intent or unverified address before dispatch fail closed', async () => {
  for (const fixture of [{ claimId: null }, { final: [] }, { final: [{ ...row, consent_id: actor }] },
    { final: [{ ...row, level: 'a2.1' }] }, { failed: 'recheck' }, { failed: 'claim' },
    { changed: { email: 'other@invalid.test' } }, { changed: { email_confirmed_at: null } },
    { changed: { banned_until: at(-8) } }]) {
    const x = worker(fixture);
    await x.run();
    assert.deepEqual(x.sent, []);
    assert.ok(x.events.includes('claim'));
    if (!('claimId' in fixture) && fixture.failed !== 'claim') assert.equal(x.writes.length, 1);
    assert.ok(x.writes.every(w => w.status === 'skipped'));
  }
});

test('real bilingual renderer, Resend payload, permanent claim and one-click opt-out use only synthetic transports', async t => {
  const before = process.env.UNSUB_SECRET;
  process.env.UNSUB_SECRET = env.UNSUB_SECRET;
  t.after(() => { if (before) process.env.UNSUB_SECRET = before; else delete process.env.UNSUB_SECRET; });
  const x = worker();
  const report = await x.run();
  assert.equal(decode(report).accepted, 1);
  assert.ok(!report.body.includes(person.email));
  assert.deepEqual(x.events, ['select','auth','claim','auth','recheck','send']);
  assert.equal(x.writes[0].status, 'accepted');
  assert.equal(x.writes[0].provider_id, 'synthetic-id');
  assert.equal(x.sent[0].init.headers['Idempotency-Key'], 'followup/' + claim);
  const item = JSON.parse(x.sent[0].init.body);
  assert.match(item.html, /lang="ar" dir="rtl"/);
  assert.deepEqual(item.to, [person.email]);
  assert.match(item.html, /\/ar\/courses\/a1-1\//);
  assert.equal(item.headers['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click');
  const url = new URL(item.headers['List-Unsubscribe'].slice(1,-1));
  assert.ok(item.html.includes(url.href));
  const queryStringParameters = Object.fromEntries(url.searchParams);
  const page = await handleUnsubscribe({ queryStringParameters, httpMethod: 'GET' });
  assert.match(page.body, /lang="ar" dir="rtl"/);
  assert.match(page.body, /إلغاء الاشتراك/);
  const changes = [];
  const client = { from: () => ({ update(value) { changes.push(value); return { eq: async () => ({}) }; } }) };
  await handleUnsubscribe({ queryStringParameters, httpMethod: 'POST', body: 'List-Unsubscribe=One-Click' }, { client });
  assert.deepEqual(changes, [{ email_daily_sentence: false }]);
  const en = { ...row, locale: 'en' };
  const enItem = followupItem(en, person.email, draftForRow(en));
  assert.match(enItem.html, /lang="en" dir="ltr"/);
  assert.match(enItem.text, /Unsubscribe from DeutschMeister emails/);
  const failed = worker({ failed: 'send' });
  await failed.run();
  assert.equal(failed.writes[0].status, 'unknown');
  assert.equal(failed.sent.length, 1);
});
