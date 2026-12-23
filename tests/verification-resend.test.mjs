import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { resendRefusal, RESEND_COOLDOWN_SECONDS } from '../src/lib/signupConfirmation.js';

const source = readFileSync(new URL('../src/pages/VerifyEmailPage.jsx', import.meta.url), 'utf8');

// Run the page handler with a synthetic transport. A send never leaves the test.
function panel() {
  const handler = source.match(/const handleResend = async \(\) => \{([\s\S]*?)\n {2}\};/);
  assert.ok(handler);
  const calls = [];
  const state = {
    user: { email: 'demo@example.invalid' },
    window: { location: { origin: 'https://example.invalid' } },
    AUTH_CONTINUITY_ENABLED: false, resendRefusal, RESEND_COOLDOWN_SECONDS,
    resendState: 'idle', cooldown: 0, lastRefusal: null, tracked: 0,
    setCooldown(value) { state.cooldown = value; },
    setResendState(value) { state.resendState = value; },
    setRefusal(value) { state.lastRefusal = value; },
    trackVerificationEmailResent() { state.tracked++; },
  };
  const send = async (reply) => {
    state.supabase = { auth: { resend: async (request) => {
      calls.push(request);
      if (reply instanceof Error) throw reply;
      return { error: reply };
    } } };
    await runInNewContext('(async () => {' + handler[1] + '})()', state);
  };
  return { state, send, calls };
}

test('verification enforces the server wait and prevents immediate duplicate sends after success', async () => {
  const { state, send, calls } = panel();
  await send({ status: 429, message: 'Please request this after 36 seconds.' });
  assert.equal(state.cooldown, 36);
  await send(null);
  assert.equal(calls.length, 1);
  assert.equal(state.tracked, 0);
  state.cooldown = 0;
  await send(null);
  assert.equal(state.resendState, 'sent');
  assert.equal(state.cooldown, RESEND_COOLDOWN_SECONDS);
  assert.equal(state.lastRefusal, null);
  assert.equal(state.tracked, 1);
  await send(null);
  assert.equal(calls.length, 2);
  assert.equal(calls[1].options.emailRedirectTo, 'https://example.invalid/login');
});

test('verification distinguishes repeated untimed refusals and recovers from transport failures', async () => {
  const { state, send } = panel();
  for (const limitReached of [false, true]) {
    await send({ status: 429 });
    assert.equal(state.lastRefusal.limitReached, limitReached);
    assert.equal(state.cooldown, RESEND_COOLDOWN_SECONDS);
    state.cooldown = 0;
  }
  for (const failure of [new Error('offline'), { status: 503 }]) {
    await send(failure);
    assert.equal(state.resendState, 'error');
    assert.equal(state.lastRefusal, null);
    assert.equal(state.cooldown, 0);
    assert.equal(state.tracked, 0);
  }
  await send(null);
  assert.equal(state.tracked, 1);
});
