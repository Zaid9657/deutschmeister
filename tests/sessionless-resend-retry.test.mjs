import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { resendRefusal, RESEND_COOLDOWN_SECONDS } from '../src/lib/signupConfirmation.js';

function panel(page, enabled) {
  const source = readFileSync(new URL('../src/pages/' + page + 'Page.jsx', import.meta.url), 'utf8');
  const handler = source.match(/const handleResend = async \(\) => \{([\s\S]*?)\n {2}\};/);
  assert.ok(handler);
  const address = 'demo@example.invalid';
  const calls = [];
  const state = {
    email: address, sentTo: address, from: '/course/a1.1/l/1',
    window: { location: { origin: 'https://example.invalid' } },
    AUTH_CONTINUITY_ENABLED: enabled, resendRefusal, RESEND_COOLDOWN_SECONDS,
    postAuthPath: () => '/course/a1.1/l/1',
    confirmationEmailRedirect: (origin, path) => origin + '/login?next=' + encodeURIComponent(path),
    waiting: false, resendState: 'idle', cooldown: 0, resendRefused: null,
    untimedRefusals: 0, limitReached: false, error: '', tracked: 0,
    setError(v) { state.error = v; },
    setCooldown(v) { state.cooldown = v; state.waiting = Boolean(v?.seconds); },
    setResendState(v) { state.resendState = v; },
    setResendRefused(v) { state.resendRefused = v; },
    setUntimedRefusals(v) { state.untimedRefusals = v; },
    setLimitReached(v) { state.limitReached = v; },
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
  return { state, send, calls, source };
}

for (const page of ['Login', 'Signup']) {
  for (const enabled of [false, true]) {
    test(page + ' resend recovers from a rejected transport and preserves its redirect (continuity=' + enabled + ')', async () => {
      const { state, send, calls, source } = panel(page, enabled);
      await send(new Error('Synthetic offline error'));
      assert.equal(state.resendState, 'idle');
      assert.match(state.error, /check your connection and try again/i);
      assert.equal(state.tracked, 0);
      assert.match(source, /\{error && \(\s*<motion.div\s+role="alert"/);
      await send(null);
      assert.equal(state.resendState, 'sent');
      assert.equal(state.tracked, 1);
      assert.equal(state.error, '');
      assert.equal(calls.length, 2);
      for (const request of calls) {
        assert.equal(request.type, 'signup');
        assert.equal(request.email, state.email);
        assert.equal(request.options.emailRedirectTo, enabled
          ? 'https://example.invalid/login?next=%2Fcourse%2Fa1.1%2Fl%2F1'
          : 'https://example.invalid/login');
      }
    });
  }
  test(page + ' still respects a named server wait and never tracks a refusal as sent', async () => {
    const { state, send, calls } = panel(page, false);
    await send({status: 429, message: 'Please request this after 19 seconds.'});
    assert.equal(page === 'Login' ? state.cooldown.seconds : state.cooldown, 19);
    await send(null);
    assert.equal(calls.length, 1);
    assert.equal(state.tracked, 0);
    state.cooldown = 0;
    state.waiting = false;
    await send(null);
    assert.equal(state.tracked, 1);
  });
}
