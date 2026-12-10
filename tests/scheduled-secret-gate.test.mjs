// SEC-001: the scheduler marker (`body.next_run` is a string) is forgeable, so it must never
// unlock dry-run / preview output. Every scheduled job that has such a switch refuses it
// (401, the function's existing shape) unless the valid CAMPAIGN_SECRET is on the request,
// and a refused request makes no outbound call at all. A genuine scheduled run (a body with
// only next_run, no query switches) is not touched.
//
// Behavioural: each handler is imported as a fresh module instance with env set and
// globalThis.fetch replaced by a recorder (no network, no real keys; the Supabase client
// captures the recorder too, so any database call is recorded as well).

import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const SECRET = 'test-only-campaign-secret';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/** function file -> extra env that gets the handler past its own master switch. */
const JOBS = {
  'weekly-truth': { switches: ['dry'] },
  'trial-lifecycle': { switches: ['dry'] },
  'activation-lifecycle': { env: { LIFECYCLE_ACTIVATION_ENABLED: 'true' }, switches: ['dry'] },
  'confirmation-nudge': { switches: ['dry'] },
  'course-reminder': { env: { COURSE_REMINDER_ENABLED: 'true' }, switches: ['dry'] },
  sentinel: { env: { SENTINEL_ENABLED: 'true', PAYMENT_RECOVERY_RETRY_ENABLED: 'true' }, switches: ['dry'] },
  'support-agent': {
    env: { SUPPORT_AGENT_MODE: 'draft', OWNER_ALERT_EMAIL: 'owner@example.test', ANTHROPIC_API_KEY: 'test-only-anthropic' },
    switches: ['dry', 'preview'],
  },
};

let n = 0;
async function harness(job, { secret, respond = null }) {
  const saved = { fetch: globalThis.fetch, env: { ...process.env } };
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push(`${init?.method || 'GET'} ${String(url)}`);
    const custom = respond?.(String(url), init);
    if (custom !== undefined) return new Response(custom, { status: 200, headers: { 'content-type': 'application/json' } });
    const body = String(url).includes('rpc/weekly_truth_metrics') ? JSON.stringify({ measured_at: '2026-12-10T00:00:00Z' }) : '[]';
    return new Response(body, { status: 200, headers: { 'content-type': 'application/json' } });
  };
  Object.assign(process.env, {
    RESEND_API_KEY: 'test-only-resend',
    SUPABASE_SERVICE_ROLE_KEY: 'test-only-service-role',
    UNSUB_SECRET: 'test-only-unsub-secret',
    ...(JOBS[job].env || {}),
  });
  if (secret === null) delete process.env.CAMPAIGN_SECRET; else process.env.CAMPAIGN_SECRET = secret;
  const { handler } = await import(`../netlify/functions/${job}.mjs?sec001-${++n}`);
  const call = (event) => handler({ httpMethod: 'POST', queryStringParameters: {}, body: null, ...event }, {});
  const restore = () => { globalThis.fetch = saved.fetch; process.env = saved.env; };
  return { call, calls, restore };
}

const forged = JSON.stringify({ next_run: '2026-12-11T00:00:00Z' });

function assertRefused(res, calls, what) {
  assert.equal(res.statusCode, 401, `${what}: expected 401, got ${res.statusCode} ${String(res.body).slice(0, 120)}`);
  assert.deepEqual(JSON.parse(res.body), { error: 'Unauthorized' }, what);
  assert.equal(calls.length, 0, `${what}: no outbound call may happen, saw ${calls.join(', ')}`);
}

for (const [job, cfg] of Object.entries(JOBS)) {
  test(`SEC-001 ${job}: forged next_run + ${cfg.switches.join('/')} without the secret is refused, zero calls`, async () => {
    const h = await harness(job, { secret: SECRET });
    try {
      for (const sw of cfg.switches) {
        const q = { dry: '1', ...(sw === 'preview' ? { preview: '1' } : {}) };
        assertRefused(await h.call({ body: forged, queryStringParameters: q }), h.calls, `${sw} no secret`);
        assertRefused(await h.call({ body: forged, queryStringParameters: { ...q, secret: 'wrong' } }), h.calls, `${sw} wrong secret`);
        assertRefused(await h.call({ body: forged, queryStringParameters: { ...q, secret: '' } }), h.calls, `${sw} empty secret`);
      }
      assertRefused(await h.call({ body: forged, queryStringParameters: { dry: '0' } }), h.calls, 'dry=0 is still a diagnostic switch');
    } finally { h.restore(); }
  });

  test(`SEC-001 ${job}: CAMPAIGN_SECRET unset or empty fails closed`, async () => {
    for (const secret of [null, '']) {
      const h = await harness(job, { secret });
      try {
        assertRefused(await h.call({ body: forged, queryStringParameters: { dry: '1', preview: '1' } }), h.calls, 'no secret configured');
        assertRefused(await h.call({ body: forged, queryStringParameters: { dry: '1', secret: '' } }), h.calls, 'empty == empty must not pass');
        assertRefused(await h.call({ queryStringParameters: { dry: '1', secret: '' } }), h.calls, 'no marker, empty secret');
      } finally { h.restore(); }
    }
  });

  test(`SEC-001 ${job}: the valid secret still reaches the job in dry mode`, async () => {
    const h = await harness(job, { secret: SECRET });
    try {
      const q = { dry: '1', secret: SECRET, ...(cfg.switches.includes('preview') ? { preview: '1' } : {}) };
      for (const body of [null, forged]) {
        const res = await h.call({ body, queryStringParameters: q });
        assert.notEqual(res.statusCode, 401, 'authenticated dry must not be refused');
        assert.ok(h.calls.length > 0, 'the job ran (it read from the database)');
        assert.ok(!h.calls.some((c) => c.startsWith('POST https://api.resend.com')), 'dry sends no mail');
      }
    } finally { h.restore(); }
  });

  test(`SEC-001 ${job}: a genuine scheduled run (next_run only) is not refused`, async () => {
    const h = await harness(job, { secret: SECRET });
    try {
      const res = await h.call({ body: forged });
      assert.notEqual(res.statusCode, 401);
      assert.ok(h.calls.length > 0, 'the scheduled run proceeds into the job');
    } finally { h.restore(); }
  });
}

// The dunning follow-up is the one extra side effect of the sentinel wrapper; its read is the only
// request that selects raw_payload from payment_failures (lemonsqueezy-webhook.mjs sendDunningFollowups).
const dunningRead = (c) => c.includes('payment_failures') && c.includes('raw_payload');

test('SEC-001 sentinel: a refused (forged + dry/preview, no secret) call never runs the dunning follow-up', async () => {
  const h = await harness('sentinel', { secret: SECRET });
  try {
    for (const q of [{ dry: '1' }, { preview: '1' }, { dry: '1', secret: 'wrong' }]) {
      const res = await h.call({ body: forged, queryStringParameters: q });
      assert.equal(res.statusCode, 401);
    }
    assert.deepEqual(h.calls, [], 'no request at all, so no dunning read');
  } finally { h.restore(); }
});

test('SEC-001 sentinel: a plain scheduler call still runs the dunning follow-up (unchanged)', async () => {
  const h = await harness('sentinel', { secret: SECRET });
  try {
    await h.call({ body: forged });
    assert.ok(h.calls.some(dunningRead), 'dunning read expected, saw: ' + h.calls.join(' | '));
  } finally { h.restore(); }
});

test('SEC-001 every scheduled job with a dry/preview switch carries the shared gate (source level)', () => {
  const gate = /!secretOk\s*&&\s*\(\s*!isScheduled\s*\|\|\s*wantsDiagnostics\s*\)/;
  for (const job of Object.keys(JOBS)) {
    const src = readFileSync(join(ROOT, `netlify/functions/${job}.mjs`), 'utf8');
    assert.match(src, gate, `${job} must refuse dry/preview without the secret`);
  }
});

// SEC-001 R2: weekly-truth stored a row and mailed the owner on every forged call. Without the secret
// it now does neither once a row exists in the CURRENT ISO week (Monday 00:00 UTC onward). The genuine
// Monday run therefore always finds last week's (or no) row, even after an owner's manual run on a
// Thursday; the owner's manual run (secret) always works. Store stays before mail.
const weeklyWorld = (rowIso) => (url) => {
  if (url.includes('rpc/weekly_truth_metrics')) return JSON.stringify({ measured_at: new Date().toISOString() });
  if (url.includes('/rest/v1/weekly_metrics') && url.includes('select=')) {
    return JSON.stringify(rowIso == null ? [] : [{ metrics: null, measured_at: rowIso }]);
  }
  return undefined;
};
const stored = (calls) => calls.filter((c) => c.startsWith('POST') && c.includes('/rest/v1/weekly_metrics')).length;
const mailed = (calls) => calls.filter((c) => c.startsWith('POST https://api.resend.com')).length;

for (const [label, nowIso, rowIso, withSecret, runs] of [
  ['Thursday manual row -> the following Monday scheduled run', '2026-12-14T06:00:03Z', '2026-12-10T10:00:00Z', false, true],
  ['second forged call the same Monday after the scheduled run', '2026-12-14T09:30:00Z', '2026-12-14T06:00:05Z', false, false],
  ['forged call on Wednesday after the Monday run', '2026-12-16T12:00:00Z', '2026-12-14T06:00:05Z', false, false],
  ['Sunday 23:59 UTC row vs a Monday 00:00 UTC run', '2026-12-14T00:00:00Z', '2026-12-13T23:59:00Z', false, true],
  ['no row at all', '2026-12-14T06:00:03Z', null, false, true],
  ['row from this week but the owner runs it with the secret', '2026-12-16T12:00:00Z', '2026-12-14T06:00:05Z', true, true],
]) {
  test(`SEC-001 weekly-truth: ${label} -> ${runs ? 'stores then mails' : 'neither stores nor mails'}`, async (t) => {
    mock.timers.enable({ apis: ['Date'], now: Date.parse(nowIso) });
    const h = await harness('weekly-truth', { secret: SECRET, respond: weeklyWorld(rowIso) });
    try {
      const res = await h.call({ body: forged, queryStringParameters: withSecret ? { secret: SECRET } : {} });
      assert.equal(res.statusCode, 200, res.body);
      if (runs) {
        assert.equal(stored(h.calls), 1);
        assert.equal(mailed(h.calls), 1);
        const iStore = h.calls.findIndex((c) => c.startsWith('POST') && c.includes('/rest/v1/weekly_metrics'));
        assert.ok(iStore < h.calls.findIndex((c) => c.startsWith('POST https://api.resend.com')), 'store before email');
        assert.deepEqual(JSON.parse(res.body), { stored: true, emailed: true });
      } else {
        assert.equal(stored(h.calls), 0, 'no row stored');
        assert.equal(mailed(h.calls), 0, 'no mail');
        assert.equal(JSON.parse(res.body).stored, false);
      }
    } finally { h.restore(); mock.timers.reset(); }
  });
}
