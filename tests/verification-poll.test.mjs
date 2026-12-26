import test from 'node:test';
import assert from 'node:assert/strict';

import { createVerificationCheck } from '../src/lib/verificationPoll.js';

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

test('confirmation polling keeps only one request in flight', async () => {
  const request = deferred();
  let calls = 0;
  const check = createVerificationCheck(() => {
    calls += 1;
    return request.promise;
  }, () => {});

  const first = check();
  const overlapping = await check();

  assert.equal(calls, 1);
  assert.equal(overlapping, false);

  request.resolve({ data: { user: { email_confirmed_at: null } } });
  assert.equal(await first, false);
});

test('a transient polling failure permits the next scheduled retry', async () => {
  let calls = 0;
  const check = createVerificationCheck(async () => {
    calls += 1;
    if (calls === 1) throw new Error('synthetic network failure');
    return { data: { user: { email_confirmed_at: null } } };
  }, () => {});

  assert.equal(await check(), false);
  assert.equal(await check(), false);
  assert.equal(calls, 2);
});

test('confirmation is reported once and stops later checks', async () => {
  let calls = 0;
  let verified = 0;
  const check = createVerificationCheck(async () => {
    calls += 1;
    return { data: { user: { email_confirmed_at: '2026-12-23T00:00:00Z' } } };
  }, () => {
    verified += 1;
  });

  assert.equal(await check(), true);
  assert.equal(await check(), false);
  assert.equal(calls, 1);
  assert.equal(verified, 1);
});

test('an in-flight response cannot navigate after the page is unmounted', async () => {
  const request = deferred();
  let verified = 0;
  const check = createVerificationCheck(() => request.promise, () => {
    verified += 1;
  });

  const pending = check();
  check.stop();
  request.resolve({ data: { user: { email_confirmed_at: '2026-12-23T00:00:00Z' } } });

  assert.equal(await pending, false);
  assert.equal(verified, 0);
});
