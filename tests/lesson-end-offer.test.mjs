import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { shouldShowLessonEndOffer } from '../src/lib/course/lessonEndOffer.js';
import { courseBuyDestination } from '../src/lib/course/buyDestination.js';
import { ALL_LEVELS, courseForLevel } from '../src/data/pricing.js';
import { freeLektionen } from '../src/config/freeTier.js';
import { fullCourseReason } from '../src/lib/levelEntitlement.js';
import { levelLockSignupHref, lessonEndOfferSignupHref } from '../src/lib/lockDoor.js';
import { sanitizeProps, isFunnelEvent } from '../src/data/events.js';
import { levelToSlug } from '../src/data/courseContents.js';
import { STRINGS } from '../src/lib/lesson/strings.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const ready = { hasFullCourse: false, authLoading: false, subscriptionLoading: false };

test('an offer needs the last free Lektion, a live gate and resolved non-ownership', () => {
  for (const level of [...ALL_LEVELS, 'unknown', null]) {
    const free = freeLektionen(level);
    for (const nr of [undefined, 0, free - 1, free, free + 1]) {
      for (const hasFullCourse of [true, false, undefined]) {
        for (const authLoading of [true, false]) for (const subscriptionLoading of [true, false]) {
          const input = { level, lektion: { nr }, hasFullCourse, authLoading, subscriptionLoading };
          assert.equal(shouldShowLessonEndOffer(input), freeLektionen(level) > 0 && nr === freeLektionen(level)
            && hasFullCourse === false && !authLoading && !subscriptionLoading, JSON.stringify(input));
          assert.equal(shouldShowLessonEndOffer({ ...input, gateFrom: null }), false, 'a disabled gate never sells at recap');
        }
      }
    }
  }
  assert.equal(shouldShowLessonEndOffer({ ...ready, level: 'a1.1', lektion: null }), false);
  const now = Date.parse('2026-12-02T12:00:00Z');
  for (const account of [
    { profile: { created_at: '2026-01-01T00:00:00Z' } },
    { purchases: [{ product_key: 'course_a1_1', status: 'active', created_at: '2026-12-01T12:00:00Z' }] },
  ]) {
    const hasFullCourse = Boolean(fullCourseReason(account, 'a1.1', now));
    assert.equal(hasFullCourse, true, 'legacy accounts and buyers own the whole course');
    assert.equal(shouldShowLessonEndOffer({ ...ready, level: 'a1.1', lektion: { nr: 1 }, hasFullCourse }), false);
  }
});

test('every shared purchase destination preserves the course, return state and surface door', () => {
  const previous = globalThis.window;
  const storage = new Map();
  globalThis.window = { localStorage: {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: (key) => storage.delete(key),
  } };
  try {
    for (const level of ALL_LEVELS.filter((l) => !courseForLevel(l).comingSoon)) for (const surface of ['lock', 'lesson_end']) {
      const course = { ...courseForLevel(level), comingSoon: false };
      const location = { pathname: `/course/${level}/l/1`, search: '', hash: '', key: 'recap' };
      const input = { course, level, surface, location, variantId: 'configured' };
      const signedIn = courseBuyDestination({ ...input, user: { id: 'learner' } });
      assert.equal(signedIn.to, `/subscription?buy=${course.key}`);
      assert.equal(signedIn.state.from, location);
      const guest = courseBuyDestination({ ...input, user: null });
      assert.equal(guest.href, surface === 'lesson_end' ? lessonEndOfferSignupHref(level) : levelLockSignupHref(level));
      assert.equal(guest.to, undefined, 'signup is a full page load');
      guest.onClick();
      assert.match(storage.get('dm_buy_intent'), new RegExp(course.key));
      assert.match(storage.get('dm_return_to'), new RegExp(location.pathname));
      for (const variantId of ['', undefined, null]) for (const user of [null, { id: 'learner' }]) {
        const fallback = courseBuyDestination({ ...input, variantId, user });
        assert.equal(fallback.href, `/courses/${levelToSlug(level)}/`);
        assert.equal(fallback.to, undefined);
        assert.equal(fallback.onClick, undefined, 'no purchase intent when checkout is unavailable');
      }
      const coming = courseBuyDestination({ ...input, course: { ...course, comingSoon: true } });
      assert.equal(coming.href, `/courses/${levelToSlug(level)}/`);
      assert.equal(courseBuyDestination({ ...input, level: level.toUpperCase(), variantId: '' }).href, coming.href,
        'public fallback uses the product’s canonical level');
    }
  } finally {
    if (previous === undefined) delete globalThis.window; else globalThis.window = previous;
  }
});

test('both purchase surfaces delegate to one action, which has an actionable missing-checkout fallback', () => {
  for (const file of ['src/components/LockedContentOverlay.jsx', 'src/components/course/CourseOfferCard.jsx']) {
    const source = read(file);
    assert.match(source, /<CourseBuyAction level=\{level\}/, file);
    assert.doesNotMatch(source, /setBuyIntent|setReturnPath|subscription\?buy=|SignupHref/, file);
    assert.match(source, /<CoursePrice level=\{level\}/, file);
  }
  const action = read('src/components/course/CourseBuyAction.jsx');
  assert.match(action, /courseBuyDestination\(\{ course, level, variantId, user, location, surface \}\)/);
  assert.match(action, /<Button \{\.\.\.destination\}/);
  assert.match(action, /buyable \? 'offer.buy' : 'offer.coursePage'/);
  assert.match(action, /COURSE_PAYMENT_REASSURANCE_DE : COURSE_PAYMENT_REASSURANCE/);
  assert.match(action, /LEMONSQUEEZY_CONFIG.levelCourses\[course.key\]\?\.variantId/);
  const lock = read('src/components/LockedContentOverlay.jsx');
  assert.match(lock, /beyondFreeLektionen\(location.pathname\)/);
  assert.match(lock, /curriculum\?\.lektionen.filter\(\(l\) => l.nr > free\).length/);
  assert.match(lock, /curriculum.checkpoints.length/);
  assert.match(lock, /curriculum.testSlug/);
  assert.match(lock, /<Link to=\{courseHome\(level\)\}/);
  assert.match(lock, /<Link to=\{SUPPORT_LINK.href\}/);
  const offer = read('src/components/course/CourseOfferCard.jsx');
  assert.match(offer, /curriculum\?\.lektionen.find\(\(l\) => l.nr > lektion.nr\)/);
  assert.match(offer, /title: next.title/);
});

test('recap placement, neutral course-home action and existing consent-based surface tracking stay explicit', () => {
  const recap = read('src/components/lesson/RecapStage.jsx');
  assert.ok(recap.indexOf('<CourseOfferCard') > recap.indexOf('</Card>'));
  assert.ok(recap.indexOf('<CourseOfferCard') < recap.indexOf('<SaveProgressCard'));
  assert.match(recap, /primaryLabel=\{courseHomePrimary \? t\('action.backToCourse', lang\)/);
  assert.match(recap, /onPrimary=\{courseHomePrimary \? onCourseHome : onNext\}/);
  assert.match(read('src/pages/lesson/LessonPlayerPage.jsx'), /onCourseHome=\{\(\) => \{[\s\S]*?navigate\(courseHome\(curriculum.level\)\)/);
  assert.match(read('src/components/course/CourseOfferCard.jsx'), /trackPaywallShown\(level, \{ surface: 'lesson_end' \}\)/);
  assert.match(read('src/components/LockedContentOverlay.jsx'), /trackPaywallShown\(level \|\| 'unknown', \{ surface: 'lock' \}\)/);
  assert.equal(isFunnelEvent('paywall_shown'), true);
  assert.deepEqual(sanitizeProps({ surface: 'lesson_end', feature: 'a1.1' }), { surface: 'lesson_end', feature: 'a1.1' });
});

test('an offer sentence never carries a typed number, price or deadline: those come from course and pricing data', () => {
  for (const lang of ['en', 'de']) {
    const keys = Object.keys(STRINGS[lang]).filter((key) => key.startsWith('offer.'));
    assert.ok(keys.length >= 5, `${lang} has the offer lines`);
    assert.deepEqual(keys, Object.keys(STRINGS.en).filter((key) => key.startsWith('offer.')), `${lang} has every offer line`);
    for (const key of keys) assert.doesNotMatch(STRINGS[lang][key], /\d|€|EUR/, `${lang} ${key}`);
  }
  const offer = read('src/components/course/CourseOfferCard.jsx');
  assert.match(offer, /curriculum\.lektionen\.filter\(\(l\) => l\.nr > free\)\.length/, 'the remaining Lektionen are counted');
  assert.match(offer, /curriculum\.checkpoints\?\.length/, 'the checkpoints are counted');
  assert.match(offer, /curriculum\.testSlug \? 'offer\.opensWithTest' : 'offer\.opens'/, 'the final test is named only where one exists');
  // The payment line stands beside a real Buy button only, never beside the course-page fallback.
  assert.match(read('src/components/course/CourseBuyAction.jsx'), /\{buyable && <p[^>]*>\{language === 'de' \? COURSE_PAYMENT_REASSURANCE_DE/);
});
