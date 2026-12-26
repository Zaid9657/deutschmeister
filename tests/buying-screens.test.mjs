// The screens around a purchase, as a learner sees them (site check of
// 2026-12-25). Each state is the real page or component, run with an invented
// account: the start page the day after the free lesson, the exam goal, the
// speaking page when the AI days are over, the page after a payment, the strip
// of the trial. Every sentence of these states must also have its Arabic.
import * as writingStandIn from '../src/lib/writingStandIn.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { livePage } from './helpers/liveHooks.mjs';
import { arabicTranslator, leftInLatin } from './helpers/arabicUi.mjs';
import { curriculumFor, curriculumPath } from '../src/data/curricula/index.js';
import { EXAM_TRACKS, examTrackByKey } from '../src/data/examTracks.js';
import { COURSE_PRO_DAYS, SELLABLE_LEVELS, courseForLevel, isProductOnSale, levelsForProduct } from '../src/data/pricing.js';
import { speakingLimitOffer } from '../src/lib/speakingOffer.js';
import { openPurchaseOffer } from '../src/lib/openPurchase.js';
import { dashboardPlan } from '../src/lib/dashboardPlan.js';
import { STARTING_POINTS } from '../src/lib/firstRun.js';
import { flattenCourse } from '../src/lib/courseFlow.js';
import { courseFor } from '../src/data/courses/index.js';
import { deriveCurrent } from '../src/services/currentPosition.js';
import { fullCourseReason, courseAccessReason } from '../src/lib/levelEntitlement.js';
import { sayIn } from '../src/lib/uiLanguage.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const translate = arabicTranslator();
const inArabic = (page, what) => assert.deepEqual(leftInLatin(page.tree, translate), [], `${what}: these stay in English on the Arabic page`);
const day = (offset) => {
  const d = new Date(); d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const router = { Link: 'Link' };
// The Arabic reading runs on the English screen: tests/dashboard-german.test.mjs reads these screens in German.
const english = { default: () => ({ lang: 'en', say: sayIn('en') }) };
const memory = () => { const map = new Map(); return { safeGetJSON: (k) => map.get(k) ?? null, safeSetJSON: (k, v) => { map.set(k, v); }, safeRemove: (k) => { map.delete(k); }, map }; };
const bought = (level) => ({ product_key: courseForLevel(level).key, status: 'active', created_at: '2026-09-01T10:00:00Z' });

/** What SubscriptionContext says about an invented account, through the site's own access rules. */
const account = ({ purchases = [], profile = {}, trialDays = 0, billingVerified = true, ...rest } = {}) => ({
  purchases, profile, billingVerified, courseSeat: false, subscription: null,
  hasLevelAccess: (level) => Boolean(courseAccessReason({ profile, subscription: null, purchases }, level)),
  hasFullCourse: (level) => Boolean(fullCourseReason({ profile, subscription: null, purchases }, level)),
  hasAccess: trialDays > 0, isInFreeTrial: () => trialDays > 0, getTrialDaysRemaining: () => trialDays, hasActiveSubscription: () => false,
  refreshSubscription: async () => {}, ...rest,
});

// ---------------------------------------------------------------- start page
const steps = (level, n) => new Set(curriculumPath(curriculumFor(level)).slice(0, n).map((node) => node.id));
async function dashboard({ done = new Set(), due = 0, dueFails = false, reads = [], ...who } = {}) {
  const me = account({ profile: { current_level: 'a1' }, ...who });
  const page = await livePage('src/pages/DashboardPage.jsx', {
    'react-router-dom': router,
    '../hooks/useUiText.js': english,
    '../contexts/AuthContext': { useAuth: () => ({ user: { id: 'learner', user_metadata: {} } }) },
    '../contexts/ProgressContext': { useProgress: () => ({ progress: {}, loading: false }) },
    '../contexts/SubscriptionContext': { useSubscription: () => me },
    '../lib/lesson/runState.js': { readRun: () => null },
    '../lib/analytics': { track() {} },
    '../services/dashboardStats': { DAILY_GOAL_TARGET: 1, loadDashboardStats: async () => ({ lessonActivity: done.size > 0, streakForgiving: 0, activitiesToday: 0, speakingSessions: 0, xrayChecks: 0 }) },
    '../services/programProgress': { getProgramProgress: async () => done },
    '../services/examActivity': { fetchExamActivity: async () => false },
    '../services/examService': { listAttempts: async () => [] },
    '../services/nextWritingTask.js': { fetchNextWritingTask: async () => 'task-3' },
    '../lib/writingStandIn.js': writingStandIn,
    '../services/reviewService.js': { fetchReviewCounts: async (user, level) => { reads.push([user, level]); if (dueFails) throw new Error('offline'); return { total: due, due }; } },
    '../utils/withTimeout.js': { withTimeout: (promise) => promise },
    '../components/course/OpenPurchaseLine.jsx': { default: ({ fallback }) => fallback },
  });
  page.render();
  for (let i = 0; i < 4; i += 1) await page.settle();
  const main = page.nodes((n) => n.props?.['data-dashboard-action'])[0];
  return { page, me, reads, main, link: (label) => page.nodes((n) => (n.props?.href || n.props?.to) && page.text(n).startsWith(label))[0] };
}

test('start page, day 2: the due review is the one main button, with the count from the account', async () => {
  const day2 = await dashboard({ done: steps('a1.1', 1), due: 25, trialDays: 6 });
  assert.deepEqual(day2.reads, [['learner', 'a1.1']]);
  assert.equal(day2.page.text(day2.main), 'Review lesson 1 · 25 cards, about 4 min');
  assert.equal(day2.main.props.to, '/course/a1.1/review');
  assert.equal(day2.page.nodes((n) => n.type === 'Button').length, 1, 'one main button');
  assert.equal(day2.link('See the full A1.1 course').props.href, '/courses/a1-1/');
  assert.match(day2.page.text(), /Your words from lesson 1 are ready/);
  assert.match(day2.page.text(), /Your AI practice trial has 6 days left\. Course purchases are separate\./);
  assert.equal((await dashboard({ done: steps('a1.1', 1), due: 7 })).page.text().includes('7 cards, about 1 min'), true);
  inArabic({ tree: day2.page.nodes((n) => n.props?.['aria-labelledby'] === 'next-step') }, 'day 2');
});

test('start page: no due card or an unread count keeps the course, an owner goes on with the course', async () => {
  for (const state of [{ due: 0 }, { due: 25, dueFails: true }]) {
    const page = await dashboard({ done: steps('a1.1', 1), ...state });
    assert.equal(page.main.props.href, '/courses/a1-1/');
    assert.equal(page.page.text(page.link('Repeat Lesson 1 for free')), 'Repeat Lesson 1 for free');
    inArabic({ tree: page.page.nodes((n) => n.props?.['aria-labelledby'] === 'next-step') }, 'after lesson 1');
  }
  const owner = await dashboard({ done: steps('a1.1', 1), due: 25, purchases: [bought('a1.1')] });
  assert.deepEqual(owner.reads, [], 'an owner’s next lesson is open: the count is not even read');
});

test('start page: an owner of A1.1 sees the next course from lesson 10, once, and never one they own', async () => {
  const tenth = curriculumPath(curriculumFor('a1.1')).findIndex((n) => n.kind === 'lektion' && n.nr === 10) + 1;
  const line = (d) => d.page.nodes((n) => n.props?.['data-next-course']);
  const owner = await dashboard({ done: steps('a1.1', tenth), purchases: [bought('a1.1')] });
  assert.equal(line(owner).length, 1);
  assert.equal(owner.page.text(line(owner)[0]), 'Your next course: A1.2. See what is inside'.replace('. See', '.See'));
  assert.equal(owner.link('See what is inside').props.href, '/courses/a1-2/');
  inArabic({ tree: line(owner) }, 'the next course');
  assert.equal(line(await dashboard({ done: steps('a1.1', tenth - 1), purchases: [bought('a1.1')] })).length, 0);
  assert.equal(line(await dashboard({ done: steps('a1.1', tenth), purchases: [bought('a1.1'), bought('a1.2')] })).length, 0);
});

test('start page of an exam learner: the main button opens a task, and the exam page is the second link', async () => {
  const telc = await dashboard({ profile: { current_level: 'B1.1', exam_track: 'telc_b1' } });
  assert.equal(telc.page.text(telc.main), 'Open your next writing task');
  assert.equal(telc.main.props.to, '/schreiben/telc-b1?task=task-3');
  assert.equal(telc.link('Explore the exam').props.href, '/pruefung/telc-b1/');
  const goethe = await dashboard({ profile: { current_level: 'B1.1', exam_track: 'goethe_b1' } });
  assert.equal(goethe.main.props.to, '/schreiben/goethe-b1?task=task-3');
  assert.match(goethe.page.text(), /B1 letter in telc style\. The format of your exam is different\./);
  for (const page of [telc, goethe]) assert.equal(page.page.nodes((n) => String(n.props?.to || n.props?.href).startsWith('/modelltest')).length, 0);
});

// ---------------------------------------------------------------- course page (the start page of a free learner after the trial)
async function courseHome({ done = steps('a1.1', 1), due = 0, signedIn = true, ...who } = {}) {
  const me = { ...account({ profile: { current_level: 'a1' }, ...who }), loading: false, accountVerified: true };
  const user = signedIn ? { id: 'learner' } : null;
  const page = await livePage('src/pages/CurriculumHomePage.jsx', {
    'react-router-dom': { Link: 'Link', useSearchParams: () => [new URLSearchParams()] },
    '../contexts/AuthContext': { useAuth: () => ({ user }) },
    '../contexts/SubscriptionContext': { useSubscription: () => me },
    '../services/programProgress': { getProgramProgress: async () => done },
    '../services/dashboardStats': { loadDashboardStats: async () => ({ streakForgiving: 0 }) },
    '../services/reviewService.js': { fetchReviewCounts: async () => ({ total: due, due }) },
    '../services/checkpointService.js': { reconcileCheckpoints: async () => [] },
    '../lib/course/levelTestReconcile.js': { onlyFinalTestOpen: () => false, reconcileLevelTest: async () => false },
    '../lib/course/localProgress.js': { hasLocalProgress: () => false, localDoneIds: () => done, mergeLocalProgress: async () => {} },
    '../lib/course/syncOutbox.js': { flushOutbox: async () => {} },
    '../lib/course/checkShown.js': { checksShown: () => new Set() },
    '../lib/lesson/runState.js': { latestRun: () => null },
    '../lib/lesson/strings.js': { useLessonLang: () => ['en', () => {}] },
    '../hooks/useScreenTitle.js': { useScreenTitle() {} },
    '../config/lemonsqueezy.js': { LEMONSQUEEZY_CONFIG: { levelCourses: { course_a1_1: { variantId: 'x' } } } },
    '../lib/buyIntent.js': { setBuyIntent() {} }, '../lib/lockDoor.js': { levelLockSignupHref: () => '/signup' },
    '../lib/returnPath.js': { clearReturnPath() {}, setReturnPath() {} },
  }, { globals: { window: { addEventListener() {}, removeEventListener() {} } }, props: { curriculum: curriculumFor('a1.1') } });
  page.render();
  for (let i = 0; i < 8; i += 1) await page.settle();
  const buttons = page.nodes((n) => n.type === 'Button').map((n) => [page.text(n), n.props.variant, n.props.to]);
  return { page, buttons };
}

/** The next lesson is locked: the card itself says what it is about, what the course costs, and buys it. */
function assertOffer(page, { second }) {
  const [card] = page.nodes((n) => n.props?.['data-next-step']);
  assert.equal(card.props['data-next-step'], 'offer');
  assert.deepEqual(page.nodes((n) => n.type === 'LessonGoals').map((n) => [n.props.level, n.props.nr]), [['a1.1', 2]]);
  assert.match(page.text(card), /This lesson is part of the A1\.1 course\./);
  assert.equal(page.nodes((n) => n.type === 'CoursePrice' && n.props.level === 'a1.1').length, 1, 'the price once, from pricing.js');
  assert.deepEqual(page.nodes((n) => n.type === 'CourseBuyAction').map((n) => [n.props.level, n.props.second]), [['a1.1', second]]);
  assert.equal(page.nodes((n) => n.type === 'Button' && n.props.to === '/course/a1.1/l/2').length, 0);
}

test('course page, day 2: the free review is the main button, the paid lesson the second', async () => {
  const { page, buttons } = await courseHome({ due: 25 });
  assert.deepEqual(buttons, [['Start my review →', 'primary', '/course/a1.1/review']], 'one main button, and no "Continue" that opens a bare lock (2026-12-26)');
  assertOffer(page, { second: true });
  assert.match(page.text(), /Your words from lesson 1 are ready25 cards, about 4 min/);
  const [card] = page.nodes((n) => n.props && 'data-review-due' in n.props);
  inArabic({ tree: card }, 'review card');
  // The open payment is offered here too: after the trial the dashboard sends a free learner to this page.
  assert.deepEqual(page.nodes((n) => n.type === 'OpenPurchaseLine').map((n) => n.props.userId), ['learner']);
});

test('course page: no due card or an owned course keeps the next lesson as the main button', async () => {
  const none = await courseHome();
  assert.equal(none.page.nodes((n) => n.props && 'data-review-due' in n.props).length, 0);
  assert.deepEqual(none.buttons, [], 'the buy action is the one main button');
  assertOffer(none.page, { second: false });
  const owner = await courseHome({ due: 12, purchases: [bought('a1.1')] });
  assert.deepEqual(owner.buttons.slice(0, 2).map(([, variant]) => variant), ['secondary', 'primary']);
  assert.equal(owner.buttons[1][2], '/course/a1.1/l/2', 'an owner continues with the lesson itself');
  assert.equal(owner.page.nodes((n) => n.type === 'CourseBuyAction').length, 0);
  assert.match(owner.page.text(), /A short review first12 cards, about 2 min/);
  const visitor = await courseHome({ signedIn: false });
  assert.equal(visitor.page.nodes((n) => n.type === 'OpenPurchaseLine').length, 0);
  assertOffer(visitor.page, { second: false });
  assert.deepEqual(visitor.page.nodes((n) => n.type === 'KeepProgressLink').map((n) => n.props.door), ['home']);
  assert.equal(none.page.nodes((n) => n.type === 'KeepProgressLink').length, 0, 'a learner with an account is not asked for one');
});

test('every sentence the start page can choose has its Arabic', () => {
  const missing = new Set();
  const say = (extra) => {
    const who = account({ profile: { current_level: 'a1' }, ...extra });
    const cur = deriveCurrent({}, who.profile.current_level);
    const chosen = dashboardPlan({ progress: {}, cur, walkLevel: cur.level, lessonActivity: false, examActivity: false, ...who, ...extra });
    const german = ['course', 'checkpoint', 'test', 'grammar', 'exam'].includes(chosen.kind); // the title is the German name of the step
    for (const text of [german ? null : chosen.title, chosen.kind === 'grammar' ? null : chosen.detail, chosen.cta, chosen.secondary?.cta]) {
      if (text && /[a-z]{3,}/i.test(translate(text).replace(/telc/g, ''))) missing.add(text);
    }
    return chosen.kind;
  };
  const kinds = new Set();
  for (const level of ['a1.1', 'a1.2', 'a2.1', 'a2.2']) {
    const ids = curriculumFor(level) ? curriculumPath(curriculumFor(level)).map((n) => n.id) : flattenCourse(courseFor(level)).map((i) => i.id);
    for (let n = 0; n <= ids.length; n += 1) {
      for (const purchases of [[], [bought(level)]]) for (const lessonActivity of [true, false, null]) for (const reviewDue of [0, 1, 2, 5, 14, 15, 25, 60]) {
        kinds.add(say({ purchases, lessonActivity, reviewDue, doneIds: new Set(ids.slice(0, n)) }));
      }
    }
  }
  kinds.add(say({ doneIds: null })); kinds.add(say({ doneIds: new Set(), startingPoint: STARTING_POINTS.SOME }));
  for (const track of EXAM_TRACKS) for (const owns of [false, true]) {
    kinds.add(say({ doneIds: new Set(), profile: { current_level: track.sublevels[0].toUpperCase(), exam_track: track.key }, purchases: [], ...(owns ? { hasFullCourse: () => true } : {}) }));
  }
  for (const product_key of ['a1_exam_pack', 'telc_b1_komplett']) kinds.add(say({ doneIds: new Set(), purchases: [{ product_key, status: 'active' }] }));
  assert.deepEqual([...missing], []);
  for (const kind of ['review', 'offer', 'course', 'checkpoint', 'test', 'complete', 'exam', 'placement', 'unknown']) assert.ok(kinds.has(kind), `${kind} was looked at`);
});

// ---------------------------------------------------------------- a payment left open
test('the line of a closed payment: every product in Arabic, "Remove" forgets it, an owner never sees it', async () => {
  const line = async ({ key, purchases = [], billingVerified = true }) => {
    let kept = key;
    const page = await livePage('src/components/course/OpenPurchaseLine.jsx', {
      'react-router-dom': router,
      '../../contexts/SubscriptionContext': { useSubscription: () => account({ purchases, billingVerified }) },
      '../../lib/openPurchase.js': { openPurchaseOffer, readOpenPurchase: () => kept, forgetOpenPurchase: () => { kept = null; } },
      '../../lib/funnelTracking.js': { trackOpenPurchaseContinued() {} },
    }, { props: { userId: 'learner' } });
    return { page: page.render(), kept: () => kept };
  };
  const onSale = [...SELLABLE_LEVELS.map((level) => courseForLevel(level).key), 'a1_exam_pack', 'telc_b1_komplett'].filter(isProductOnSale);
  assert.ok(onSale.length >= SELLABLE_LEVELS.length);
  for (const key of onSale) {
    const open = await line({ key });
    assert.match(open.page.text(), /^You were about to buy the .+\.ContinueRemove$/, key);
    assert.equal(open.page.nodes((n) => n.type === 'Link')[0].props.state.paymentClosed, true);
    inArabic(open.page, `closed payment, ${key}`);
    open.page.button('Remove').props.onClick(); open.page.render();
    assert.equal(open.page.text(), ''); assert.equal(open.kept(), null);
  }
  assert.equal((await line({ key: 'not_a_product' })).page.text(), '');
  const owner = await line({ key: 'course_a1_1', purchases: [bought('a1.1')] });
  assert.equal(owner.page.text(), ''); assert.equal(owner.kept(), null, 'bought meanwhile: forgotten');
  const unread = await line({ key: 'course_a1_1', billingVerified: false });
  assert.equal(unread.page.text(), ''); assert.equal(unread.kept(), 'course_a1_1', 'an unread account forgets nothing');
});

// ---------------------------------------------------------------- exam goal
async function examGoal({ date = null, track = 'telc_b1', store = memory(), fails = false, purchases = [] } = {}) {
  const writes = []; let me = account({ purchases, profile: { exam_date: date } }); let refreshed = 0;
  const page = await livePage('src/components/dashboard/ExamGoal.jsx', {
    'react-router-dom': router,
    '../../hooks/useUiText.js': english,
    '../../contexts/SubscriptionContext': { useSubscription: () => ({ ...me, refreshSubscription: async () => { refreshed += 1; me = account({ purchases, profile: { exam_date: writes.at(-1).exam_date } }); } }) },
    '../../utils/supabase': { supabase: { from: (table) => ({ update: (row) => ({ eq: async (column, id) => { writes.push({ table, column, id, ...row }); return { error: fails ? { message: 'offline' } : null }; } }) }) } },
    '../../utils/safeStorage.js': store,
  }, { props: { examTrack: examTrackByKey(track), userId: 'learner', readiness: null }, globals: { console: { error() {} } } });
  page.render();
  const form = () => page.nodes((n) => n.type === 'form')[0];
  const save = async (value) => {
    page.nodes((n) => n.props?.type === 'date')[0].props.onChange({ target: { value } }); page.render();
    form().props.onSubmit({ preventDefault() {} }); await page.settle(); await page.settle();
  };
  return { page, writes, store, form, save, refreshed: () => refreshed };
}

test('exam goal: without a date it asks, saves to the learner’s own row and then counts the weeks', async () => {
  const goal = await examGoal();
  assert.match(goal.page.text(), /When is your exam\?/);
  assert.equal(goal.page.nodes((n) => n.props?.type === 'date')[0].props.min, day(0), 'a past day cannot be chosen');
  inArabic(goal.page, 'exam goal without a date');
  await goal.save(day(56));
  assert.deepEqual(goal.writes, [{ table: 'profiles', column: 'id', id: 'learner', exam_date: day(56) }]);
  assert.equal(goal.refreshed(), 1);
  assert.match(goal.page.text(), /8 weeks until your exam/);
  assert.equal(goal.form(), undefined);
  inArabic(goal.page, 'exam goal with a date');
});

test('exam goal: "No date yet" is remembered on this device and leaves a way back', async () => {
  const goal = await examGoal();
  goal.page.button('No date yet').props.onClick(); goal.page.render();
  assert.equal(goal.form(), undefined);
  assert.equal(goal.writes.length, 0, 'nothing is written to the account');
  const again = await examGoal({ store: goal.store });
  assert.equal(again.form(), undefined, 'not asked again on the next visit');
  inArabic(again.page, 'exam goal, no date yet');
  again.page.button('Add your exam date').props.onClick(); again.page.render();
  assert.ok(again.form());
  await again.save(day(30));
  assert.equal(goal.store.map.size, 0, 'a saved date ends the note on this device');
});

test('exam goal: a past date is asked again, a failed save is said, the last days are counted in days', async () => {
  const past = await examGoal({ date: day(-3), fails: true });
  assert.match(past.page.text(), /The date you saved has passed\./);
  assert.ok(past.form());
  await past.save(day(20));
  assert.match(past.page.text(), /The date was not saved\. Please try again\./);
  assert.equal(past.refreshed(), 0);
  inArabic(past.page, 'exam goal, failed save');
  for (const [offset, words] of [[0, 'Exam day is today'], [1, '1 day until your exam'], [2, '2 days until your exam'], [12, '12 days until your exam'], [14, '2 weeks until your exam'], [15, '3 weeks until your exam'], [80, '12 weeks until your exam']]) {
    const goal = await examGoal({ date: day(offset) });
    assert.ok(goal.page.text().includes(words), `${offset} days: ${words}`);
    inArabic(goal.page, words);
  }
});

test('exam goal: it names the courses of the level the learner does not have, and promises no exam', async () => {
  const names = (goal) => goal.page.nodes((n) => String(n.props?.href).startsWith('/courses/')).map((n) => [goal.page.text(n), n.props.href]);
  assert.deepEqual(names(await examGoal()), [['B1.1', '/courses/b1-1/'], ['B1.2', '/courses/b1-2/']]);
  assert.match((await examGoal()).page.text(), /Guided courses at this level: B1\.1 · B1\.2\. Each is a one-time purchase\./);
  const half = await examGoal({ purchases: [bought('b1.1')] });
  assert.deepEqual(names(half), [['B1.2', '/courses/b1-2/']]);
  assert.match(half.page.text(), /Guided course at this level: B1\.2\. It is a one-time purchase\./);
  inArabic(half.page, 'one course left');
  assert.equal((await examGoal({ purchases: [bought('b1.1'), bought('b1.2')] })).page.nodes((n) => n.props?.['data-level-courses']).length, 0);
  for (const track of EXAM_TRACKS) {
    const goal = await examGoal({ track: track.key });
    assert.deepEqual(names(goal).map(([name]) => name.toLowerCase()), track.sublevels.filter((l) => SELLABLE_LEVELS.includes(l)));
  }
  assert.doesNotMatch(read('src/components/dashboard/ExamGoal.jsx').replace(/\/\/.*$/gm, ''), /prepar|pass (?:the|your) exam|ready for/i);
});

// ---------------------------------------------------------------- speaking
async function limit({ purchases, level = 'a1.1' }) {
  const offer = speakingLimitOffer({ profileLevel: level.toUpperCase(), checkoutIdFor: (key) => `id-${key}`, ownedLevels: purchases.flatMap((p) => levelsForProduct(p.product_key)) });
  const page = await livePage('src/components/speaking/SpeakingLimitOffer.jsx', {
    '../../contexts/SubscriptionContext': { useSubscription: () => account({ purchases }) },
    '../../lib/funnelTracking': { trackPaywallShown() {} },
  }, { props: { offer, moment: 'trial_over' } });
  return page.render();
}

test('speaking, AI days over: it says so, says the course stays, and links the next course without a price', async () => {
  const page = await limit({ purchases: [bought('a1.1')] });
  assert.equal(page.text(), `Your ${COURSE_PRO_DAYS} days of AI Practice have ended.Your A1.1 course stays open.The next course includes ${COURSE_PRO_DAYS} new days.See the A1.2 course`);
  assert.equal(page.nodes((n) => n.props?.href)[0].props.href, '/courses/a1-2/');
  assert.equal(page.nodes((n) => n.type === 'CoursePrice' || n.type === 'Button').length, 0);
  inArabic(page, 'AI days over');
});

test('speaking: the next course is not named when they have it or there is none, a refunded course is not called open', async () => {
  const both = await limit({ purchases: [bought('a1.1'), bought('a1.2')] });
  assert.match(both.text(), /Your A1\.1 course stays open\.$/);
  assert.equal(both.nodes((n) => n.props?.href).length, 0);
  assert.match((await limit({ purchases: [bought('b2.2')], level: 'b2.2' })).text(), /Your B2\.2 course stays open\.$/);
  const refunded = await limit({ purchases: [{ ...bought('a1.1'), status: 'refunded' }] });
  assert.doesNotMatch(refunded.text(), /stays open\.|days of AI Practice have ended/);
  // Somebody without the course still gets the course with its price.
  const buyer = await limit({ purchases: [] });
  assert.equal(buyer.nodes((n) => n.type === 'CoursePrice').length, 1);
});

// ---------------------------------------------------------------- after a payment
async function successPage({ purchases = [], pending = 'course_a1_1' } = {}) {
  const calls = []; const forgotten = [];
  const store = { dm_checkout_pending: pending && { plan: pending } };
  const page = await livePage('src/pages/SubscriptionSuccessPage.jsx', {
    'react-router-dom': { useNavigate: () => (to) => calls.push(to) },
    '../contexts/SubscriptionContext': { useSubscription: () => ({ ...account({ purchases }), refreshSubscription: async () => { calls.push('refresh'); }, verifySubscription: async () => { calls.push('verify'); } }) },
    '../lib/confetti.js': { default: () => {} },
    '../lib/funnelTracking': { consumeCheckoutSuccess() {} },
    '../lib/openPurchase.js': { forgetOpenPurchase: () => forgotten.push(true) },
    '../utils/safeStorage': { safeGetJSON: (key) => store[key] ?? null, safeRemove: (key) => { delete store[key]; } },
  }, { globals: { setTimeout: (fn) => { Promise.resolve().then(fn); return 0; } } });
  page.render();
  for (let i = 0; i < 12; i += 1) await page.settle();
  return { page, calls, forgotten };
}

test('success page, not confirmed: "Check again" is the main button and the start page is a small link', async () => {
  const { page, calls, forgotten } = await successPage();
  assert.match(page.text(), /Payment not yet confirmed/);
  assert.match(page.text(), /please do not pay again/);
  const main = page.nodes((n) => n.type === 'Button');
  assert.deepEqual(main.map((n) => [page.text(n), n.props.size, n.props.variant]), [['Check again', 'lg', undefined]], 'one button, large and primary');
  assert.equal(page.button('Go to Dashboard').type, 'button', 'a small text link, not a second button');
  assert.equal(forgotten.length, 1, 'the start page must not offer to pay again');
  calls.length = 0;
  main[0].props.onClick(); await page.settle();
  assert.deepEqual(calls, ['refresh']);
  inArabic(page, 'payment not confirmed');
});

test('success page, confirmed: the heading names what is open', async () => {
  const now = new Date().toISOString();
  const { page } = await successPage({ purchases: [{ ...bought('a1.1'), created_at: now, access_until: '2027-03-25T00:00:00Z' }] });
  assert.equal(page.text(page.nodes((n) => n.type === 'h1')[0]), 'Your A1.1 course is open.');
  assert.match(page.text(), /AI speaking, writing feedback and Sentence X-Ray are open until 25 March 2027\./);
  inArabic({ tree: page.nodes((n) => n.type === 'h1' || n.type === 'li' || n.type === 'Button') }, 'payment confirmed');
  const pack = await successPage({ pending: 'a1_exam_pack', purchases: [{ product_key: 'a1_exam_pack', status: 'active', created_at: now }] });
  assert.equal(pack.page.text(pack.page.nodes((n) => n.type === 'h1')[0]), 'Your A1 Exam Pack is open.');
});

// ---------------------------------------------------------------- the strip of the trial
async function strip(days, under24h = false) {
  const page = await livePage('src/components/TrialBanner.jsx', {
    'react-router-dom': { useLocation: () => ({ pathname: '/speaking/' }) },
    '../contexts/AuthContext': { useAuth: () => ({ user: { id: 'learner' } }) },
    '../contexts/SubscriptionContext': { useSubscription: () => ({ ...account({ trialDays: days }), profile: { trial_ends_at: new Date(Date.now() + (under24h ? 0.5 : days) * 864e5).toISOString() } }) },
    '../utils/safeStorage': { safeGet: () => null, safeSet() {} },
  });
  return page.render();
}

test('the strip counts the AI practice trial, never "full access"', async () => {
  for (const days of [4, 5, 6, 7]) {
    const page = await strip(days);
    assert.ok(page.text().includes(`Your AI practice trial has ${days} days left.`), page.text());
    inArabic(page, `strip, ${days} days`);
  }
  for (const days of [1, 2, 3]) inArabic(await strip(days), `strip, ${days} days`);
  assert.doesNotMatch(read('src/components/TrialBanner.jsx').replace(/\/\/.*$/gm, ''), /full access/);
});
