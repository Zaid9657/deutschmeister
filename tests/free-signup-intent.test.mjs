import { runInNewContext } from 'node:vm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clearBuyIntent, clearSupersededBuyIntent, peekBuyIntent, postAuthPath, setBuyIntent } from '../src/lib/buyIntent.js';
import { nextPath, returnPath } from '../src/lib/loginReturn.js';
import { setReturnPath } from '../src/lib/returnPath.js';
import { KEEP_PROGRESS_DOORS, keepProgressSignupHref, LESSON_AI_DOORS, lessonAiSignupHref, saveProgressSignupHref } from '../src/lib/course/saveProgressAsk.js';
import { levelLockSignupHref, lessonEndOfferSignupHref } from '../src/lib/lockDoor.js';
import { onsiteHref, surfaceForPath } from '../astro-site/src/lib/onsiteLinks.js';

function browser(t) {
  const original = globalThis.window;
  t.after(() => {
    if (original === undefined) delete globalThis.window;
    else globalThis.window = original;
  });
  const values = new Map();
  const localStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  };
  return (href) => {
    const location = new URL(href, 'https://example.test');
    globalThis.window = { location, localStorage };
    clearSupersededBuyIntent(location);
  };
}

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const home = read('astro-site/src/pages/index.astro').match(/const HOME_SIGNUP_HREF = '([^']+)'/)[1];
const arabic = onsiteHref('signup', 'ar-home', 'steps');
const savedLesson = '/course/a1.1/l/1';

test('the free doors of the course keep their names: the list in buyIntent.js and the sign-up counts read them', () => {
  assert.deepEqual(LESSON_AI_DOORS, { explain: 'lesson-ai-explain', writing: 'lesson-ai-writing', speaking: 'lesson-ai-speaking', readaloud: 'lesson-ai-readaloud' });
  assert.deepEqual(KEEP_PROGRESS_DOORS, { home: 'save-progress-home', lock: 'save-progress-lock' });
});

test('free links discard abandoned checkout before signup and preserve the course return through confirmation', (t) => {
  assert.match(read('src/main.jsx'), /clearSupersededBuyIntent\(window.location\);[\s\S]*ReactDOM\.createRoot/);
  const enter = browser(t);
  for (const href of [
    home, arabic, '/signup?entry=free', onsiteHref('signup', 'grammar', 'index'),
    onsiteHref('signup', 'leitfaden', 'dtz'), ...['/', '/ar/', '/grammar/', '/leitfaden/dtz/'].map((path) => onsiteHref('signup', surfaceForPath(path), 'nav')),
    ...['first', 'recap'].map((door) => saveProgressSignupHref({ door, level: 'a1.1', lektionNr: 1 })),
    ...Object.keys(KEEP_PROGRESS_DOORS).map((door) => keepProgressSignupHref({ door, level: 'a1.1' })),
    ...Object.keys(LESSON_AI_DOORS).map((door) => lessonAiSignupHref({ door, level: 'a1.1', lektionNr: 1 })),
    '/signup?ref=level-test&utm_medium=onsite&utm_content=a1.1',
  ]) {
    enter('/pricing/');
    setBuyIntent('course_a1_2');
    setReturnPath(savedLesson);
    enter(href);
    assert.equal(peekBuyIntent(), null, href);
    assert.equal(postAuthPath(), savedLesson);
    enter('/login');
    assert.equal(postAuthPath(), savedLesson, 'the confirmation tab must not reopen checkout');
  }
});

test('explicit purchases, untagged hand-offs, unrelated pages and ambiguous tags preserve checkout', (t) => {
  const enter = browser(t);
  for (const href of [
    '/signup?entry=free&entry=free', '/signup?entry=free&continue=lesson',
    '/signup?entry=free&buy=course_a1_2', '/signup?entry=other',
    '/signup', '/signup?continue=%2Fsubscription%3Fbuy%3Dcourse_a1_2', levelLockSignupHref('a1.2'),
    lessonEndOfferSignupHref('a1.2'), arabic.replace('/signup', '/login'),
    arabic + '&ref=home', home + '&utm_medium=other', home.replace('hero', 'other'),
  ]) {
    enter('/pricing/');
    setBuyIntent('course_a1_2');
    enter(href);
    assert.equal(postAuthPath(), '/subscription?buy=course_a1_2', href);
  }
  enter(arabic + '&buy=course_a1_1');
  assert.equal(postAuthPath(), '/subscription?buy=course_a1_1');
});

test('free signup in a storage-restricted window still opens normally', (t) => {
  const enter = browser(t);
  enter(arabic);
  Object.defineProperty(window, 'localStorage', { get() { throw new Error('denied'); } });
  clearSupersededBuyIntent(window.location);
  assert.equal(postAuthPath(), '/dashboard');
});

test('free app links make a document request so the entry check runs before signup renders', () => {
  for (const file of ['src/components/Navbar.jsx', 'src/pages/PodcastsPage.jsx']) {
    assert.match(read(file), /<(?:a|Button) href="\/signup\?entry=free"/);
  }
});

test('leaving a purchase keeps the current auth form and resumes the saved lesson without checkout', (t) => {
  const enter = browser(t);
  const source = read('src/components/PurchaseSummary.jsx');
  const handler = source.match(/const continueWithoutBuying = \(\) => \{([\s\S]*?)\n {2}\};/);
  assert.ok(handler, 'a learner must be able to leave the purchase before submitting');
  assert.match(source, /!confirming && \([\s\S]*?<button\s+type="button"\s+onClick=\{continueWithoutBuying\}/);
  for (const loggingIn of [false, true]) {
    const form = loggingIn ? '/login' : '/signup';
    const grammar = '/grammar/a1.1/articles/?tab=rules#examples';
    const encoded = encodeURIComponent(grammar);
    for (const [query, from, expected] of [
      ['', null, '/login'],
      ['?buy=course_a1_2', null, '/login'],
      ['', { pathname: '/subscription', search: '?buy=course_a1_2' }, '/login'],
      ['?next=https%3A%2F%2Fexample.test', null, '/login'],
      [`?next=${encoded}`, null, `/login?next=${encoded}`],
      ['', { pathname: savedLesson }, `/login?next=${encodeURIComponent(savedLesson)}`],
    ]) {
      enter(form + query);
      setReturnPath(savedLesson);
      setBuyIntent('course_a1_2');
      assert.equal(postAuthPath(), '/subscription?buy=course_a1_2');
      const moves = [];
      runInNewContext(handler[1], {
        clearBuyIntent, loggingIn, nextPath, returnPath, URLSearchParams,
        location: { search: query, state: { from } },
        navigate(path, options) {
          moves.push([path, options.replace]);
          // Client navigation does not run the document entry cleanup.
          window.location = new URL(path, window.location);
        },
      });
      assert.deepEqual(moves, [[loggingIn ? expected : '/signup?entry=free', true]]);
      assert.equal(postAuthPath(), savedLesson);
      enter('/login');
      assert.equal(postAuthPath(), savedLesson);
    }
  }
});
