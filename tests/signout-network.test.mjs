import test from 'node:test';
import assert from 'node:assert/strict';

import { signOutWithLocalFallback } from '../src/lib/signOutFallback.js';

test('a successful server sign-out does not run the local fallback', async () => {
  const calls = [];
  const result = await signOutWithLocalFallback(async (options) => {
    calls.push(options);
    return { error: null };
  });

  assert.deepEqual(calls, [undefined]);
  assert.deepEqual(result, { remoteError: null, clearStoredSession: false });
});

test('a returned server error retries for this browser only', async () => {
  const remoteError = new Error('server unavailable');
  const calls = [];
  const result = await signOutWithLocalFallback(async (options) => {
    calls.push(options);
    return options ? { error: null } : { error: remoteError };
  });

  assert.deepEqual(calls, [undefined, { scope: 'local' }]);
  assert.equal(result.remoteError, remoteError);
  assert.equal(result.clearStoredSession, false);
});

test('a rejected connection still reaches the local fallback', async () => {
  const remoteError = new Error('synthetic connection rejection');
  const calls = [];
  const result = await signOutWithLocalFallback(async (options) => {
    calls.push(options);
    if (!options) throw remoteError;
    return { error: null };
  });

  assert.deepEqual(calls, [undefined, { scope: 'local' }]);
  assert.equal(result.remoteError, remoteError);
  assert.equal(result.clearStoredSession, false);
});

test('two rejected sign-out requests require clearing the stored browser session', async () => {
  const remoteError = new Error('synthetic remote rejection');
  const localError = new Error('synthetic local rejection');
  const calls = [];
  const result = await signOutWithLocalFallback(async (options) => {
    calls.push(options);
    throw options ? localError : remoteError;
  });

  assert.deepEqual(calls, [undefined, { scope: 'local' }]);
  assert.equal(result.remoteError, remoteError);
  assert.equal(result.clearStoredSession, true);
});
