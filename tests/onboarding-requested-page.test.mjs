// CMP-003: the welcome cards stand in front of the page a learner opened. After them the
// learner is on that page (not on a beginner start). The "cards come back on reload" half of the
// finding was the local demo's stand-in backend discarding the write; on live the write lands
// (measured 2026-12-11), so completion has ONE store: profiles.onboarding_completed_at.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { onboardingExitPath, requestedPathFor } from '../src/lib/firstRun.js';
import { introCopy } from '../src/lib/introCopy.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('the "requested" exit lands on the opened in-app page and on nothing else', () => {
  for (const p of ['/modelltest/telc-b1', '/level/b1.1', '/schreiben/telc-b1?task=x']) {
    assert.equal(onboardingExitPath('requested', { returnTo: p }), p);
  }
  for (const bad of ['//evil.test', 'https://evil.test/', '\\evil', 'modelltest', '', undefined, null]) {
    assert.equal(onboardingExitPath('requested', { returnTo: bad }), '/dashboard', String(bad));
  }
});

test('the gate hands its own route to the cards, except the normal sign-up landing', () => {
  assert.equal(requestedPathFor({ pathname: '/dashboard', search: '', hash: '' }), null);
  assert.equal(requestedPathFor({ pathname: '/dashboard/', search: '?x=1', hash: '' }), null);
  assert.equal(requestedPathFor({ pathname: '/modelltest/telc-b1', search: '', hash: '' }), '/modelltest/telc-b1');
  // query and hash survive, so a deep link lands where it pointed
  assert.equal(requestedPathFor({ pathname: '/subscription', search: '?buy=course_a1_1', hash: '#offer' }), '/subscription?buy=course_a1_1#offer');
  assert.equal(onboardingExitPath('requested', { returnTo: requestedPathFor({ pathname: '/level/b1.1', search: '', hash: '#rules' }) }), '/level/b1.1#rules');
  const gate = read('src/components/onboarding/OnboardingGate.jsx');
  assert.match(gate, /requestedPathFor\(location\)/);
  assert.match(gate, /<IntroSlides onComplete=\{completeOnboarding\} requestedPath=\{requestedPath\} \/>/);
});

test('the last card offers the opened page first and demotes the A1.1 start behind it', () => {
  const slides = read('src/components/onboarding/IntroSlides.jsx');
  assert.match(slides, /requestedPath && \(\s*<Button onClick=\{\(\) => finish\('requested', \{ returnTo: requestedPath \}\)\} shimmer/);
  assert.match(slides, /chooseStart\(STARTING_POINTS\.NEW\)\} shimmer=\{!requestedPath\} variant=\{requestedPath \? 'secondary' : undefined\}/);
  for (const lang of ['en', 'de']) assert.ok(introCopy(lang).continueRequested);
});

test('a finished onboarding has one store, the profile row: nothing about it is kept on the device', () => {
  const hook = read('src/hooks/useOnboarding.js');
  assert.doesNotMatch(hook, /dm_onboarding_done|safeSet|localStorage/);
  assert.match(hook, /onboarding_completed_at/);
});
