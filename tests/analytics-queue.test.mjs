// AN-001 (website programme, 2026-12): PostHog analytics must neither lose early
// events nor carry personal data.
//   * identify() never sends the email (or any trait outside an allow-list);
//   * an event fired while the lazy posthog-js import is still downloading is
//     kept in a small bounded in-memory queue and sent right after init, and the
//     queue exists only while the visitor has accepted analytics;
//   * the properties PostHog receives pass through sanitizeProps, like the GA copy.
// The consent gate (dm_cookie_consent === 'accepted') is untouched: no consent,
// nothing queued, nothing sent, nothing initialised.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const { sanitizeProps } = await import(pathToFileURL(new URL('../src/data/events.js', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')).href);

function harness(choice = 'accepted') {
  const store = new Map(choice ? [['dm_cookie_consent', choice]] : []);
  const calls = [];
  let resolveImport;
  const loading = new Promise((resolve) => { resolveImport = resolve; });
  const posthog = Object.fromEntries(
    ['init', 'register', 'identify', 'capture', 'reset', 'opt_in_capturing', 'opt_out_capturing']
      .map((method) => [method, (...args) => calls.push([method, ...args])]),
  );
  const source = read('src/lib/analytics.js')
    .replace(/^import .*;\n/gm, '')
    .replaceAll('import.meta.env.VITE_POSTHOG_KEY', "'test-key'")
    .replaceAll('import.meta.env.VITE_POSTHOG_HOST', "'test-host'")
    .replace("import('posthog-js')", 'loadPosthog()')
    .replace(/^export /gm, '');
  const context = vm.createContext({
    window: { localStorage: { getItem: (key) => store.get(key) ?? null }, location: { pathname: '/dashboard' } },
    getAttribution: () => null,
    isFunnelEvent: () => false,
    GA4_STANDARD_EVENTS: {},
    sanitizeProps,
    loadPosthog: () => loading,
    console,
  });
  vm.runInContext(source, context);
  return { api: context, store, calls, finishImport: () => resolveImport({ default: posthog }) };
}

const captured = (calls) => calls.filter(([m]) => m === 'capture').map(([, name, props]) => [name, props]);

test('identify never sends the email, only the user id and non-personal traits', async () => {
  const { api, calls, finishImport } = harness();
  const loading = api.initAnalytics();
  api.identify('learner-a', { email: 'a@example.com', name: 'A', signup_date: '2026-12-01T00:00:00Z' });
  finishImport();
  await loading;
  const [, id, traits] = calls.find(([m]) => m === 'identify');
  assert.equal(id, 'learner-a');
  assert.deepEqual({ ...traits }, { signup_date: '2026-12-01T00:00:00Z' });
  api.identify('learner-a', { email: 'a@example.com' });
  assert.ok(calls.filter(([m]) => m === 'identify').every(([, , t]) => !JSON.stringify(t ?? {}).includes('@')));
});

test('AuthContext no longer hands the email to identify()', () => {
  assert.doesNotMatch(read("src/contexts/AuthContext.jsx"), /email:\s*session\.user\.email/);
});

test('an event fired before the import resolves is delivered after init', async () => {
  const { api, calls, finishImport } = harness();
  const loading = api.initAnalytics();
  api.track('signup_completed', { surface: 'x' });
  api.track('lesson_stage_viewed', { step: 'intro' });
  assert.deepEqual(captured(calls), [], 'nothing is captured before init');
  finishImport();
  await loading;
  assert.deepEqual(captured(calls), [['signup_completed', { surface: 'x' }], ['lesson_stage_viewed', { step: 'intro' }]]);
  api.track('later', {});
  assert.equal(captured(calls).length, 3, 'after init events go straight through');
});

test('queued events follow identify so they attach to the learner', async () => {
  const { api, calls, finishImport } = harness();
  const loading = api.initAnalytics();
  api.identify('learner-a', {});
  api.track('signup_completed');
  finishImport();
  await loading;
  assert.deepEqual(calls.map(([m]) => m).filter((m) => m !== 'register'), ['init', 'identify', 'capture']);
});

test('without consent nothing is queued, sent or initialised', async () => {
  const { api, store, calls, finishImport } = harness(null);
  api.track('signup_completed');
  await api.initAnalytics();
  store.set('dm_cookie_consent', 'accepted');
  const loading = api.initAnalytics();
  finishImport();
  await loading;
  assert.deepEqual(captured(calls), [], 'an event fired before consent is never replayed after it');
});

test('declined consent: init stays off and the queue is discarded', async () => {
  const { api, store, calls, finishImport } = harness();
  const loading = api.initAnalytics();
  api.track('signup_completed');
  store.set('dm_cookie_consent', 'declined');
  api.withdrawAnalytics();
  finishImport();
  await loading;
  assert.deepEqual(calls, []);
  store.set('dm_cookie_consent', 'accepted');
  await api.initAnalytics();
  assert.deepEqual(captured(calls), [], 'withdrawn events are gone for good');
});

test('sign-out discards queued events', async () => {
  const { api, calls, finishImport } = harness();
  const loading = api.initAnalytics();
  api.track('lesson_started', { level: 'a1.1' });
  api.resetAnalytics();
  finishImport();
  await loading;
  assert.deepEqual(captured(calls), []);
});

test('the queue is bounded', async () => {
  const { api, calls, finishImport } = harness();
  const loading = api.initAnalytics();
  for (let i = 0; i < 500; i += 1) api.track('lesson_stage_viewed', { step: `s${i}` });
  finishImport();
  await loading;
  const n = captured(calls).length;
  assert.equal(n, 50, 'the backlog is capped at exactly 50 events');
});

test('properties sent to PostHog pass through sanitizeProps', async () => {
  const { api, calls, finishImport } = harness();
  const loading = api.initAnalytics();
  finishImport();
  await loading;
  api.track('x', { surface: 'hero', email: 'a@example.com', note: 'free text here please', feature: 'a b c d e f g' });
  assert.deepEqual(captured(calls), [['x', { surface: 'hero' }]]);
});
