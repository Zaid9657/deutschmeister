import { test } from 'node:test';
import assert from 'node:assert/strict';
import { practiceBalance } from '../netlify/functions/_shared/practiceBalance.mjs';
import { EXAM_TRACKS } from '../src/data/examTracks.js';
import { startPage, STATES } from './helpers/startPage.mjs';
import { readFileSync } from 'node:fs';

const now = new Date('2026-12-29T20:05:00Z');
function ledger(failure) {
  const calls = [];
  const rows = ['2026-11-01', '2026-12-02'].map(created_at => ({ task_key: 'a11-l01', created_at }));
  const client = { from(table) {
    const call = { table };
    calls.push(call);
    return {
      select(fields) { call.fields = fields; return this; },
      eq(key, value) { call[key] = value; return this; },
      gte(field, value) { call[field] = value; return this; },
      like() { return this; }, order() { return this; }, maybeSingle() { return this; },
      then(resolve) {
        assert.equal(call.user_id, 'me');
        if (failure === table) return resolve({ error: 'unavailable' });
        if (table === 'speaking_wallet') return resolve({ data: { balance_cents: 340 } });
        if (call.fields !== 'id') return resolve({ count: 2, data: rows });
        resolve({ count: table === 'xray_usage' ? 7 : 3 });
      },
    };
  } };
  return { calls, client };
}

test('balances are read-only, private to the caller, UTC-based, and skip the qualifying revision', async () => {
  const { client, calls } = ledger();
  assert.deepEqual(await practiceBalance(client, 'me', 'pro', now), {
    writing: { used: 2, limit: 20 }, xray: { used: 7, limit: 50 }, walletCents: 340,
  });
  assert.equal(calls.find(c => c.created_at).created_at, '2026-12-01T00:00:00.000Z');
  assert.equal(calls.find(c => c.used_at).used_at, '2026-12-29T00:00:00.000Z');
  const { client: trial, calls: lifetime } = ledger('xray_usage');
  assert.deepEqual(await practiceBalance(trial, 'me', 'free_trial', now),
    { writing: { used: 1, limit: 2 }, xray: null, walletCents: 340 });
  assert.ok(lifetime.every(c => !c.created_at));
  assert.equal((await practiceBalance(ledger('writing_submissions').client, 'me', 'pro', now)).writing, null);
  const expired = await practiceBalance(ledger('speaking_wallet').client, 'me', 'free_expired', now);
  assert.equal(expired.walletCents, null);
  assert.equal(expired.writing.limit, 0);
  assert.equal(expired.xray.limit, 1);
});

test('dashboard uses verified identity and never settles a session on a balance-only request', async () => {
  const code = readFileSync('netlify/functions/check-speaking-usage.mjs', 'utf8')
    .replace(/^import .*$/gm, '').replace('export const handler =', 'return ');
  const calls = [];
  let id = null;
  const handler = Function('supabaseKey','supabase','getAuthenticatedUserId','unauthorizedResponse','checkUsage','practiceBalance','closeOutStaleSessions','voiceSetUp',code)(
    'mock', {}, async () => id, () => ({statusCode:401}), async uid => ({tier: 'pro', uid}), async (_,uid,t) => { calls.push([uid,t]); return {}; }, async () => calls.push('settled'), () => true);
  const req = { httpMethod:'POST', queryStringParameters: { view: 'dashboard', user_id:'other' }, body:'{"user_id":"other"}' };
  assert.equal((await handler(req)).statusCode,401);
  id = 'me';
  const res = await handler(req);
  assert.equal(res.headers['Cache-Control'], 'private, no-store');
  assert.deepEqual(calls,[['me','pro']]);
  await handler({httpMethod:'POST'});
  assert.deepEqual(calls,[['me','pro'],'settled']);
});

test('the desk shows remaining numbers and uses a retry instead of fake zeros', async () => {
  const snapshot = { tier:'pro', limit:30, used:3, practice:{writing:{used:6,limit:20}, xray:{used:9,limit:50}, walletCents:340} };
  for (const lang of ['ar','en']) {
    const page = await startPage({...STATES['buyer of A1.1, lesson 2'], snapshot}, lang);
    const panel = page.nodes(n => n.props?.['aria-labelledby'] === 'practice-left')[0];
    for (const label of ['27 / 30','14 / 20','41 / 50']) assert.ok(page.text(panel).includes(label), page.text(panel));
  }
  const page = await startPage({...STATES['buyer of A1.1, lesson 2'], snapshot:{...snapshot, practice:{...snapshot.practice, writing:null}}},'en');
  const content = page.text(page.nodes(n => n.props?.['aria-labelledby'] === 'practice-left')[0]);
  assert.match(content,/Retry/);
  assert.doesNotMatch(content,/0 \/ 20/);
});

test('all exam goals take priority over the dashboard level, including the disclosed stand-ins', async () => {
  for (const track of EXAM_TRACKS) {
    const page = await startPage({...STATES['buyer of A1.1, lesson 2'],profile:{exam_track:track.key}},'en');
    const write = page.nodes(n => n.props?.['data-dashboard-skill'] && page.text(n) === 'Writing')[0];
    assert.equal(write.props.to, '/schreiben/' + track.slug);
  }
});

test('writing feedback uses the requested language and keeps corrections in German', async () => {
  const { buildWritingPrompt } = await import('../netlify/functions/evaluate-writing.mjs');
  const { WRITING_TASKS } = await import('../src/data/writingTasks.js');
  for (const task of WRITING_TASKS.filter(task => !task.course)) {
    for (const [lang, label] of [['ar', 'Arabisch'], ['en', 'Englisch']]) {
      const prompt = buildWritingPrompt(task, 'Guten Tag!', lang);
      assert.ok(prompt.includes('Feedback auf ' + label));
      assert.ok(prompt.includes('"original" und "corrected" bleiben Deutsch'));
    }
    assert.match(buildWritingPrompt(task, 'Guten Tag!', 'invalid'), /Feedback auf Deutsch/);
  }
});
