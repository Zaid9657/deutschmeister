// CMP-004: the floating "Watch Intro" pill appears only on an explicit list of public pages.
// A new route has no pill unless someone adds it to the list on purpose.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { INTRO_PILL_ROUTES, showsIntroPill } from '../src/lib/introPill.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const appRoutes = [...read('src/App.jsx').matchAll(/<Route\s+path="([^"]+)"/g)].map((m) => m[1]);
// A parameterised route is exercised with a sample value.
const sample = (r) => r.replace(/:[A-Za-z]+/g, 'x');

test('the pill list is public SPA pages that exist, matched exactly', () => {
  assert.ok(appRoutes.length > 30, 'premise: the route list was read');
  for (const r of INTRO_PILL_ROUTES) assert.ok(appRoutes.includes(r), `${r} is a route in src/App.jsx`);
  for (const r of INTRO_PILL_ROUTES) assert.ok(!/[:*]/.test(r), `${r} has no parameter`);
});

test('every other route in src/App.jsx gets no pill, including the purchase and account steps', () => {
  const shown = appRoutes.filter((r) => showsIntroPill(sample(r)));
  assert.deepEqual(shown.sort(), [...INTRO_PILL_ROUTES].sort());
  for (const p of ['/subscription', '/subscription/success', '/dashboard', '/profile', '/course/a1.1', '/course/a1.1/l/1',
    '/level/a1.1', '/modelltest/telc-b1', '/login', '/signup', '/verify-email', '/level-test', '/analyze', '/speaking',
    '/schreiben/telc-b1', '/faq', '/ueber-uns', '/intro', '/telc-b1-kurs', '/podcasts/x', '/reading/a1.1', '/future-route']) {
    assert.equal(showsIntroPill(p), false, p);
  }
  assert.equal(showsIntroPill('/podcasts/'), true, 'a prerendered trailing slash is the same page');
});

test('the component asks the list and keeps no suppression list of its own', () => {
  const c = read('src/components/FloatingIntroButton.jsx');
  assert.match(c, /!showsIntroPill\(location\.pathname, Boolean\(user\)\)/);
  assert.doesNotMatch(c, /SUPPRESSED_ROUTES/);
});

test('a signed-in learner gets no pill on any route, including the five public ones', () => {
  for (const r of INTRO_PILL_ROUTES) {
    assert.equal(showsIntroPill(r, false), true, `${r}: a visitor sees it`);
    assert.equal(showsIntroPill(r, true), false, `${r}: a signed-in learner does not`);
    assert.equal(showsIntroPill(`${r}/`, true), false, `${r}/`);
  }
  for (const r of appRoutes) assert.equal(showsIntroPill(sample(r), true), false, r);
  assert.equal(showsIntroPill('/reading'), true, 'the default is a visitor');
});
