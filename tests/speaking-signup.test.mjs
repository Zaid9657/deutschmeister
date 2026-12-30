import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { elements, memoryStorage, pageHooks, words } from './helpers/screenText.mjs';
import * as taskReturn from '../src/lib/taskReturn.js';
import * as buy from '../src/lib/buyIntent.js';
import { signupTask } from '../src/lib/taskSignupCopy.js';
import { speakingGate } from '../src/lib/speakingGate.js';
import { sayIn } from '../src/lib/uiLanguage.js';
import * as limits from '../src/data/marketing.js';
import { COURSE_PRO_DAYS } from '../src/data/pricing.js';

const location = { pathname: '/speaking/', search: '?level=A1.2&mission=3&utm_content=ignore' };
const destination = '/speaking/?level=a1.2&mission=3';
beforeEach(() => {
  globalThis.window = { localStorage: memoryStorage(), sessionStorage: memoryStorage(), location };
  globalThis.localStorage = window.localStorage;
  globalThis.sessionStorage = window.sessionStorage;
});

test('the speaking offer is the same at the gate, before hydration and during email signup', () => {
  const page = readFileSync(new URL('../src/pages/SpeakingPage.jsx', import.meta.url), 'utf8');
  const staticPage = readFileSync(new URL('../scripts/prerender-spa-routes.mjs', import.meta.url), 'utf8');
  for (const key of ['trial', 'terms', 'disclosure', 'course', 'guest', 'lesson', 'test']) {
    assert.ok(page.includes(`{gate.${key}}`));
    assert.ok(staticPage.includes(`{gate.${key}}`));
  }
  assert.equal(speakingGate().trial, `First ${limits.TRIAL_DAYS} days: ${limits.TRIAL_SPEAKING_SESSIONS} free AI speaking sessions, no card`);
  assert.match(speakingGate().terms, /free account.*wallet credit/);
  assert.match(speakingGate().disclosure, /AI feedback.*No live teacher.*A1 recordings use AI voices/);
  for (const lang of ['en', 'de', 'ar']) {
    const gate = speakingGate(lang);
    const task = signupTask(location, lang);
    assert.equal(task.name, gate.trial);
    assert.equal(task.lead, gate.terms);
    assert.ok(gate.terms.includes(String(limits.PRO_INCLUDED_SESSION_MINUTES)));
    assert.ok(gate.course.includes(String(COURSE_PRO_DAYS)));
    assert.ok(gate.course.includes(String(limits.PRO_SPEAKING_SESSIONS_PER_MONTH)));
    assert.ok(gate.test.includes(String(limits.PLACEMENT_TEST_MINUTES)));
    if (lang !== 'en') assert.notEqual(gate.trial, speakingGate('en').trial);
  }
});

test('one click starts the existing Google flow from speaking, recovers on failure, and leaves email available', async () => {
  const hooks = pageHooks();
  const calls = [];
  let enabled = true;
  const provider = () => loadJsxModule('src/components/ui/GoogleButton.jsx', {
    react: hooks.react, 'lucide-react': {}, './Button': { default: 'button' },
    '../../lib/googleSignIn.js': { GOOGLE_SIGNIN_ENABLED: enabled },
    '../../hooks/useUiText.js': { default: () => ({ say: sayIn('en') }) },
    '../../contexts/AuthContext': { useAuth: () => ({ signInWithGoogle: async () => {
      calls.push('provider');
      if (calls.length === 2) throw new Error('offline');
      return { error: null };
    } }) },
  });
  const { default: Button } = await provider();
  const props = { onStart: () => calls.push('start') };
  const button = () => elements(hooks.render(Button, props)).find(n => n.type === 'button');
  assert.match(words(button()), /Continue with Google/);
  await button().props.onClick();
  assert.deepEqual(calls, ['start', 'provider']);
  assert.ok(elements(hooks.render(Button, props)).some(n => n.props.role === 'alert'));
  assert.equal(button().props.disabled, false);
  await button().props.onClick();
  assert.deepEqual(calls, ['start', 'provider', 'start', 'provider']);
  assert.equal(button().props.disabled, true);
  enabled = false;
  assert.equal(hooks.render((await provider()).default, props), null);
  const page = readFileSync(new URL('../src/pages/SpeakingPage.jsx', import.meta.url), 'utf8');
  assert.match(page, /<GoogleButton onStart=\{\(\) => \{ rememberSpeaking\(\); trackSignupStarted\(\); \}\} \/>/);
  assert.match(page, /to="\/signup\?entry=free" state=\{\{ from: location \}\} onClick=\{rememberSpeaking\}/);
});

test('the return preserves only an allowed level and integer mission, never arbitrary input or a checkout override', () => {
  const now = Date.now();
  taskReturn.enterTaskDoor(location, now);
  assert.equal(buy.postAuthPath(), destination);
  buy.setBuyIntent('course_a1_2');
  assert.equal(buy.postAuthPath(), '/subscription?buy=course_a1_2');
  assert.equal(taskReturn.peekTaskReturn(now + 4 * 86400000), null);
  for (const bad of ['/speaking/../admin', '/speaking/?level=b3.1', '/speaking/?level=a1.1&mission=0',
    '/speaking/?mission=3', '/speaking/?level=a1.1&level=a1.2', destination + '&continue=//elsewhere']) {
    assert.equal(taskReturn.safeTaskPath(bad), null, bad);
  }
  assert.equal(taskReturn.taskDoor({ pathname: '/speaking' }).path, '/speaking/');
});

test('only the requested speaking setup defers onboarding, and opening it consumes the remembered task', async () => {
  const hooks = pageHooks();
  let current = location;
  const { default: Gate } = await loadJsxModule('src/components/onboarding/OnboardingGate.jsx', {
    react: { ...hooks.react, lazy: () => 'Intro', Suspense: 'Suspense' },
    'react-router-dom': { useLocation: () => current }, 'lucide-react': {},
    '../../lib/authContinuityFlag.js': { AUTH_CONTINUITY_ENABLED: false },
    '../../lib/returnPath.js': {}, '../../lib/taskReturn.js': taskReturn,
    '../../lib/writingDraft.js': { draftWaits: () => false },
    '../../contexts/AuthContext': { useAuth: () => ({ user: { id: 'guest' } }) },
    '../../hooks/useOnboarding': { useOnboarding: () => ({ profileLoaded: true, needsOnboarding: true }) },
  });
  const show = () => hooks.render(Gate, { children: 'SETUP' });
  assert.equal(show().type, 'Suspense');
  taskReturn.enterTaskDoor(location);
  current = { ...location, search: '?level=a2.1' };
  assert.equal(show().type, 'Suspense');
  current = location;
  assert.equal(show(), 'SETUP');
  assert.equal(taskReturn.peekTaskReturn(), null);
  assert.equal(show(), 'SETUP');
  current = { pathname: '/dashboard', search: '' };
  assert.equal(show().type, 'Suspense');
});
