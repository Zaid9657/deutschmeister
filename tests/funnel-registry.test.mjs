// AN-002 (website programme, 2026-12): every event a track* helper fires is
// defined in the registry, so the GA mirror (which only forwards registry
// events) and PostHog see the same funnel; checkout_started names its product.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const { EVENTS, ALLOWED_PROPS, sanitizeProps } = await import(pathToFileURL(join(ROOT, 'src/data/events.js')).href);

const walk = (dir, out = []) => {
  for (const name of readdirSync(join(ROOT, dir))) {
    const rel = join(dir, name);
    if (statSync(join(ROOT, rel)).isDirectory()) walk(rel, out);
    else out.push(rel);
  }
  return out;
};

/** Every event name a source fires with a string literal: track('x'), emit('x'). */
const firedNames = (source) => [...source.matchAll(/\b(?:track|emit)\(\s*'([a-z][a-z0-9_]*)'/g)].map((m) => m[1]);

test('every event name fired anywhere in the SPA or the static site is defined in the registry', () => {
  const files = [
    ...walk('src').filter((f) => /\.(js|jsx)$/.test(f)),
    ...walk('astro-site/src').filter((f) => /\.(astro|js|jsx)$/.test(f)),
  ];
  const missing = [];
  let seen = 0;
  for (const f of files) {
    for (const name of firedNames(read(f))) {
      seen += 1;
      if (!Object.hasOwn(EVENTS, name)) missing.push(`${f}: ${name}`);
    }
  }
  assert.ok(seen >= 25, `the scan found the call sites (${seen})`);
  assert.deepEqual(missing, [], 'fired but not in src/data/events.js');
  assert.ok(read('src/lib/funnelTracking.js').includes("track('landing_viewed'"), 'the helper file is part of the scan');
});

test('the scanner flags an unregistered name in either call form', () => {
  assert.deepEqual(firedNames("track('made_up_event', {}); emit('another_fake');"), ['made_up_event', 'another_fake']);
  assert.ok(!Object.hasOwn(EVENTS, 'made_up_event'));
});

test('the events that were already registered keep their names', () => {
  for (const n of ['offer_viewed', 'demo_started', 'demo_completed', 'course_selected', 'checkout_intent', 'checkout_opened', 'signup_started', 'signup_completed', 'email_verified', 'onboarding_completed', 'dashboard_viewed', 'dashboard_action', 'lesson_started', 'lesson_completed', 'lesson_first_sentence', 'lesson_resumed', 'lesson_stage_viewed', 'lesson_sync_failed', 'speaking_first_turn', 'paywall_shown', 'social_clicked', 'checkout_started', 'checkout_completed']) {
    assert.ok(Object.hasOwn(EVENTS, n), n);
  }
});

test('checkout_started carries the product key and nothing personal', () => {
  const ft = read('src/lib/funnelTracking.js');
  assert.match(ft, /trackCheckoutStarted = \(product\) => track\('checkout_started', \{ product \}\)/);
  assert.match(ft, /trackCheckoutStarted\(plan\)/);
  assert.deepEqual(sanitizeProps({ product: 'course_a1_1' }), { product: 'course_a1_1' });
});

test('the props the newly registered events send survive sanitising', () => {
  for (const k of ['score', 'competitor', 'cta_type']) assert.ok(ALLOWED_PROPS.includes(k), k);
  assert.deepEqual(sanitizeProps({ competitor: 'babbel', cta_type: 'signup', score: 80 }), { competitor: 'babbel', cta_type: 'signup', score: 80 });
});
