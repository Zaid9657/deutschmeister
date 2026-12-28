import test from 'node:test';
import assert from 'node:assert/strict';
import { livePage } from './helpers/liveHooks.mjs';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { sayIn } from '../src/lib/uiLanguage.js';
import { productKeyForLevel } from '../src/data/pricing.js';
import { curriculumFor } from '../src/data/curricula/index.js';

const ui = lang => ({ default: () => ({ lang, say: sayIn(lang) }) });
const one = (page, type) => page.nodes(n => n.type === type)[0];
const first = curriculumFor('a1.1').lektionen[0].id;

async function dashboard(done, verified = true) {
  const page = await livePage('src/pages/DashboardPage.jsx', {
    'react-router-dom': { Link: 'Link' },
    '../hooks/useUiText.js': ui('en'),
    '../contexts/AuthContext': { useAuth: () => ({ user: { id: 'learner', user_metadata: {} } }) },
    '../contexts/ProgressContext': { useProgress: () => ({ progress: {}, loading: false }) },
    '../contexts/SubscriptionContext': { useSubscription: () => ({
      profile: { current_level: 'a1' }, purchases: [], accountVerified: verified, billingVerified: true,
      isInFreeTrial: () => false, hasActiveSubscription: () => false, hasLevelAccess: () => true,
      hasFullCourse: () => false, getTrialDaysRemaining: () => 0,
    }) },
    '../lib/analytics': { track() {} },
    '../services/dashboardStats': { DAILY_GOAL_TARGET: 1, loadDashboardStats: async () => ({ lessonActivity: !!done?.size }) },
    '../services/programProgress': { getProgramProgress: async () => done },
    '../services/studyResume.js': { readStudyResume: async () => null },
    '../services/reviewService.js': { fetchReviewCounts: async () => ({ due: 0 }) },
    '../services/examActivity': { fetchExamActivity: async () => false },
    '../services/examService': { listAttempts: async () => [] },
    '../services/nextWritingTask.js': { fetchNextWritingTask: async () => null },
    '../utils/withTimeout.js': { withTimeout: promise => promise },
  });
  page.render();
  for (let i = 0; i < 5; i++) await page.settle();
  return page;
}

test('the first-lesson invitation needs the actual first ledger entry and a verified account', async () => {
  for (const [done, verified, expected] of [[new Set([first]), true, true], [new Set([first]), false, false],
    [new Set(), true, false], [null, true, false], [new Set([curriculumFor('a1.1').lektionen[1].id]), true, false]]) {
    const page = await dashboard(done, verified);
    assert.equal(one(page, 'FriendExercise').props.firstLessonDone, expected);
    assert.equal(Boolean(one(page, 'CourseRating')?.props.lessonDone), expected);
  }
});

test('the café activity can be saved or shared as plain text with no link or identifying fields', async () => {
  for (const lang of ['en', 'ar', 'de']) {
    const sent = [];
    const navigator = { share: payload => sent.push(payload) };
    const page = await livePage('src/components/dashboard/FriendExercise.jsx',
      { '../../hooks/useUiText.js': ui(lang) },
      { props: { firstLessonDone: true }, globals: { navigator, window: { location: { origin: 'https://example.test', search: '?email=private' } } } });
    page.render();
    assert.equal(sent.length, 0);
    const download = page.nodes(n => n.props?.download)[0].props;
    const text = decodeURIComponent(download.href.split(',')[1]);
    assert.match(text, /A · Was möchten Sie trinken\?\nB · Einen Kaffee, bitte\./);
    assert.doesNotMatch(text, /https?:|private|ref=|@/);
    await one(page, 'Button').props.onClick();
    assert.equal(sent.length, 1);
    assert.deepEqual(Object.keys(sent[0]), ['text']);
    assert.equal(sent[0].text, text);
  }
});

test('the optional story form is independent of analytics and never sends an answer on its own', async () => {
  for (const lang of ['ar', 'en', 'de']) {
    const props = { level: 'a1.1' };
    const account = { accountVerified: true, hasLevelAccess: () => true };
    const page = await livePage('src/components/dashboard/CourseRating.jsx', {
      '../../hooks/useUiText.js': ui(lang),
      '../../contexts/SubscriptionContext': { useSubscription: () => account },
      '../../utils/safeStorage.js': { safeGet: () => 'rejected' },
      '../../lib/analytics': { track: () => assert.fail('unexpected tracking') },
    }, { props });
    page.render();
    assert.equal(page.text(), '');
    props.lessonDone = true;
    page.render();
    assert.equal(one(page, 'a').props.href, (lang === 'ar' ? '/ar' : '') + '/share-your-story/');
    assert.equal(one(page, 'button'), undefined);
    assert.equal(one(page, 'form'), undefined);
    account.accountVerified = false;
    page.render();
    assert.equal(page.text(), '');
  }
});

async function confirmation({ owner, verified = true, seat = false, age = 0, lang = 'ar', key = productKeyForLevel('a1.1') } = {}) {
  const purchases = [{ product_key: key, status: 'active', created_at: new Date(Date.now() - age).toISOString() }];
  if (owner) purchases.push({ product_key: owner, status: 'active' });
  const globals = { document: { documentElement: { lang } }, window: { dmReviewLanguage: lang } };
  const page = await livePage('src/pages/SubscriptionSuccessPage.jsx', {
    '../lib/uiLanguage.js': await loadJsxModule('src/lib/uiLanguage.js', {}, globals),
    'react-router-dom': { useNavigate: () => () => {} },
    '../contexts/SubscriptionContext': { useSubscription: () => ({
      purchases, hasLevelAccess: () => true, hasFullCourse: level => level === 'a1.1', hasActiveSubscription: () => false,
      refreshSubscription: async () => {}, accountVerified: verified, billingVerified: verified, courseSeat: seat,
    }) },
    '../lib/confetti.js': { default: () => {} },
    '../lib/funnelTracking': { consumeCheckoutSuccess() {} },
    '../lib/openPurchase.js': { forgetOpenPurchase() {} },
    '../utils/safeStorage': { safeGetJSON: () => ({ plan: key }), safeRemove() {} },
  }, { globals });
  return page.render();
}

test('verified A1.1 purchase offers only optional A1.2 details after the receipt, never a new checkout', async () => {
  for (const lang of ['ar', 'en', 'de']) {
    const page = await confirmation({ lang });
    const action = one(page, 'Button').props.to;
    assert.equal(one(page, 'a').props.href, (lang === 'ar' ? '/ar' : '') + '/courses/a1-2/');
    one(page, 'button').props.onClick();
    page.render();
    assert.equal(one(page, 'aside'), undefined);
    assert.equal(one(page, 'Button').props.to, action);
  }
  for (const state of [{ verified: false }, { age: 3600000 }, { seat: true }, { owner: 'all_access' }, { owner: 'course_a1' },
    { owner: productKeyForLevel('a1.2') }, { key: productKeyForLevel('a1.2') }]) {
    assert.equal(one(await confirmation(state), 'aside'), undefined);
  }
});
