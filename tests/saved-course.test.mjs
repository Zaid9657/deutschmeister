import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { elements, memoryStorage, pageHooks, words } from './helpers/screenText.mjs';
import { freshBrowser, signupPage } from './helpers/signupPage.mjs';
import * as pricing from '../src/data/pricing.js';
import * as marketing from '../src/data/marketing.js';
import * as parts from '../src/data/firstParts.js';
import { SUPPORT_LINK } from '../src/data/navigation.js';
import { bremen } from '../src/data/design-tokens.js';
import { courseGuide } from '../src/data/courseGuide.js';
import { FIRST_LESSON_HREF } from '../src/lib/firstRun.js';
import { sayIn } from '../src/lib/uiLanguage.js';
import * as bookmark from '../src/lib/savedCourse.js';

const { saveCourse, readSavedCourse, forgetSavedCourse, SAVED_COURSE_KEY: KEY, SAVED_COURSE_TTL: TTL } = bookmark;
const now = Date.parse(pricing.LAUNCH_ENDS_AT);

beforeEach(() => {
  globalThis.window = Object.assign(new EventTarget(), { localStorage: memoryStorage() });
});
afterEach(() => {
  delete globalThis.window;
  delete globalThis.localStorage;
  delete globalThis.sessionStorage;
});

test('one local selection, without price, coupon, identity, checkout or consent side effects', () => {
  const store = window.localStorage;
  assert.equal(KEY, 'dm_saved_course_v1');
  assert.equal(readSavedCourse(now), null);
  assert.equal(store.length, 0);
  store.setItem('dm_buy_intent', 'course_a1_2');
  store.setItem('dm_cookie_consent', 'declined');
  for (const level of pricing.SELLABLE_LEVELS) {
    assert.equal(saveCourse(level, now), true);
    assert.deepEqual(JSON.parse(store.getItem(KEY)), { level, savedAt: now });
    assert.equal(store.length, 3);
  }
  for (const level of ['A1.1', 'a1-1', 'course_a1_1', 'b2.3', 'a1_exam_pack', 'all_access', 'constructor', null]) {
    assert.equal(saveCourse(level, now), false);
  }
  assert.equal(readSavedCourse(now).level, pricing.SELLABLE_LEVELS.at(-1));
  assert.equal(forgetSavedCourse(), true);
  assert.equal(readSavedCourse(now), null);
  assert.equal(store.getItem('dm_buy_intent'), 'course_a1_2');
  assert.equal(store.getItem('dm_cookie_consent'), 'declined');
});

test('reading does not renew the seven days and discards malformed, changed or future records', () => {
  assert.equal(TTL, 7 * 86400000);
  assert.equal(saveCourse('a1.1', now), true);
  assert.deepEqual(readSavedCourse(now + TTL - 1), { level: 'a1.1', savedAt: now });
  assert.equal(readSavedCourse(now + TTL), null);
  assert.equal(window.localStorage.length, 0);
  for (const bad of [
    '{', 'null', '[]', '{}', JSON.stringify({ level: 'A1.1', savedAt: now }),
    JSON.stringify({ level: 'a1.1', savedAt: now + 1 }), JSON.stringify({ level: 'a1.1', savedAt: String(now) }),
    JSON.stringify({ level: 'a1.1', savedAt: now, coupon: 'test' }),
  ]) {
    window.localStorage.setItem(KEY, bad);
    assert.equal(readSavedCourse(now), null);
    assert.equal(window.localStorage.length, 0);
  }
});

test('blocked storage never claims a successful save or interrupts checkout', () => {
  Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } });
  assert.equal(readSavedCourse(), null);
  assert.equal(saveCourse('a1.1'), false);
  assert.equal(forgetSavedCourse(), false);
});

async function view(lang = 'en') {
  const hooks = pageHooks();
  const signals = [];
  const component = await loadJsxModule('src/components/CheckoutChoice.jsx', {
    react: hooks.react, 'lucide-react': { Bookmark: 'Bookmark', BookmarkCheck: 'BookmarkCheck', MessageCircle: 'MessageCircle' },
    '../data/design-tokens.js': { bremen }, '../data/courseGuide.js': { courseGuide }, '../data/firstParts.js': parts,
    '../data/marketing.js': marketing, '../data/navigation.js': { SUPPORT_LINK }, '../data/pricing.js': pricing,
    '../hooks/useUiText.js': { default: () => ({ lang, say: sayIn(lang) }) }, '../lib/firstRun.js': { FIRST_LESSON_HREF },
    '../lib/shopSignals.js': { courseSignal: (action, level) => signals.push([action, level]) },
    '../lib/savedCourse.js': bookmark, './ui/Card.jsx': { default: 'Card' },
  }, { window, setTimeout: () => 1, clearTimeout() {} });
  return { ...component, signals, state: () => hooks.render(() => component.useCourseChoice()) };
}

test('the actual button saves only on click, syncs with other tabs, and lets the visitor remove it', async () => {
  const { state, SaveCourseButton, signals } = await view();
  const render = () => SaveCourseButton({ level: 'a1.1', choice: state() });
  const button = () => elements(render()).find((e) => e.type === 'button');
  assert.equal(button().props.type, 'button');
  assert.equal(readSavedCourse(), null);
  button().props.onClick();
  assert.equal(readSavedCourse().level, 'a1.1');
  assert.match(words(button()), /Remove/);
  saveCourse('a2.1');
  window.dispatchEvent(Object.assign(new Event('storage'), { key: KEY }));
  assert.match(words(button()), /instead/);
  button().props.onClick();
  assert.equal(readSavedCourse().level, 'a1.1');
  button().props.onClick();
  assert.deepEqual(signals, [['saved', 'a1.1'], ['saved', 'a1.1'], ['cancelled', 'a1.1']]);
  assert.equal(readSavedCourse(), null);
  assert.equal(window.localStorage.length, 0);
  Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } });
  button().props.onClick();
  assert.match(words(render()), /Could not update/);
});

test('restoring leads to an existing eligible card only and re-prices on both sides of the launch boundary', async () => {
  const level = 'a1.1';
  const item = { ...pricing.courseForLevel(level), variantId: 'configured-in-test' };
  const choice = { saved: { level, savedAt: now }, restored: true };
  for (const lang of ['en', 'de', 'ar']) {
    const { SavedCourseOffer, CourseSummaryFrame } = await view(lang);
    const offer = (courses, at) => SavedCourseOffer({ choice, courses, now: at });
    assert.equal(offer([], now), null);
    assert.equal(offer([{ ...item, variantId: '' }], now), null);
    assert.equal(offer([{ ...item, comingSoon: true }], now), null);
    for (const at of [now, now + 1000]) {
      const tree = offer([item], at);
      assert.ok(words(tree).includes(pricing.coursePriceLine(level, at, lang)));
      assert.ok(words(tree).includes(sayIn(lang)(pricing.PRICE_TAX_NOTE, pricing.PRICE_TAX_NOTE_DE, pricing.PRICE_TAX_NOTE_AR)));
      assert.deepEqual(elements(tree).filter((e) => e.type === 'a').map((e) => e.props.href), [`#review-${item.key}`]);
      const summary = CourseSummaryFrame({ purchase: item, now: at, children: 'original' });
      const amount = elements(summary).find((e) => e.type === 'bdi');
      assert.equal(words(amount), (lang === 'de' ? pricing.deEur : pricing.eur)(pricing.currentPrice(level, at)));
    }
    assert.equal(CourseSummaryFrame({ purchase: pricing.OFFER_PRODUCTS.a1_exam_pack, children: 'exam' }), 'exam');
  }
  assert.equal(window.localStorage.length, 0);
});

test('help is opt-in and uses the real free sample, placement and support links in all three languages', async () => {
  for (const lang of ['en', 'de', 'ar']) {
    const { CourseQuestions, CourseSummaryFrame } = await view(lang);
    for (const level of pricing.SELLABLE_LEVELS) {
      const tree = CourseQuestions({ level });
      const all = elements(tree);
      assert.equal(tree.type, 'details');
      assert.equal(tree.props.open, undefined);
      assert.ok(!all.some((e) => e.type === 'form' || e.type === 'input'));
      assert.deepEqual(all.filter((e) => e.type === 'a').map((e) => e.props.href), [
        '/level-test/', parts.firstPartOf(level) ? parts.firstPartHref(level) : FIRST_LESSON_HREF, `${SUPPORT_LINK.href}?topic=payment`,
      ]);
      for (const n of [pricing.COURSE_PRO_DAYS, marketing.PRO_SPEAKING_SESSIONS_PER_MONTH, marketing.PRO_WRITING_EVALUATIONS_PER_MONTH, marketing.PRO_DAILY_LIMIT]) {
        assert.ok(words(tree).includes(String(n)));
      }
      const summary = CourseSummaryFrame({ purchase: pricing.courseForLevel(level), now });
      const picture = elements(summary).find((e) => e.type === 'img');
      assert.ok(existsSync(new URL('../public' + picture.props.src, import.meta.url)), picture.props.src);
    }
  }
});

test('sign-up preserves the free and exam paths, with the bookmark after the existing course submit only', async () => {
  for (const purchase of [null, 'a1_exam_pack', 'course_a1_1']) {
    freshBrowser();
    const all = elements((await signupPage({ purchase })).render());
    const save = all.findIndex((e) => e.type === 'SaveCourseButton');
    const submit = all.findIndex((e) => e.type === 'Button' && e.props.type === 'submit');
    assert.ok(submit >= 0);
    if (purchase === 'course_a1_1') assert.ok(save > submit);
    else assert.equal(save, -1);
    assert.equal(readSavedCourse(), null);
  }
});
