// CMP-003: the welcome cards stand in front of the page a learner opened. After them the
// learner is on that page (not on a beginner start), and a finished onboarding is not shown
// twice for the same account on the same device, even when the server write was lost.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { onboardingExitPath } from '../src/lib/firstRun.js';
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
  const gate = read('src/components/onboarding/OnboardingGate.jsx');
  assert.match(gate, /const requestedPath = location\.pathname === '\/dashboard' \? null : `\$\{location\.pathname\}\$\{location\.search\}`;/);
  assert.match(gate, /<IntroSlides onComplete=\{completeOnboarding\} requestedPath=\{requestedPath\} \/>/);
});

test('the last card offers the opened page first and demotes the A1.1 start behind it', () => {
  const slides = read('src/components/onboarding/IntroSlides.jsx');
  assert.match(slides, /requestedPath && \(\s*<Button onClick=\{\(\) => finish\('requested', \{ returnTo: requestedPath \}\)\} shimmer/);
  assert.match(slides, /chooseStart\(STARTING_POINTS\.NEW\)\} shimmer=\{!requestedPath\} variant=\{requestedPath \? 'secondary' : undefined\}/);
  for (const lang of ['en', 'de']) assert.ok(introCopy(lang).continueRequested);
});

test('completion is remembered on the device before the server write, and honoured on load', () => {
  const hook = read('src/hooks/useOnboarding.js');
  assert.match(hook, /safeSet\(onboardingDoneKey\(user\.id\), '1'\);\s*const \{ error \} = await supabase/);
  assert.match(hook, /stored === null && safeGet\(onboardingDoneKey\(userId\)\)/);
  // the server write's failure is only logged (the cause of a repeat when the backend forgets writes)
  assert.match(hook, /console\.error\('Failed to mark onboarding complete:', error\)/);
});
