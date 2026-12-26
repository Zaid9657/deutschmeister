import { test } from 'node:test';
import assert from 'node:assert/strict';
import { livePage } from './helpers/liveHooks.mjs';
import { sayIn } from '../src/lib/uiLanguage.js';
import { curriculumFor } from '../src/data/curricula/index.js';

test('the desk keeps the resume destination and sends each course to its own review or plan', async () => {
  for (const [level, seat, href] of [
    ['a1.1', false, '/course/a1.1/review?ui=ar'],
    ['a1.2', true, '/course/edition?focus=a1.2&ui=ar#/learn/a12/00/plan'],
    ['b1.2', false, '/course/edition?level=b1.2&ui=ar#/learn/b12/00/plan'],
  ]) {
    const edition = seat || level === 'b1.2';
    const primary = { kind: 'lesson', label: 'Resume', target: { to: '/course/a1.1/l/3' } };
    const page = await livePage('src/components/dashboard/CourseLibrary.jsx', {
      '../../hooks/useUiText.js': { default: () => ({ lang: 'ar', say: sayIn('ar') }) },
    }, { props: { primary, courseSeat: seat, library: { edition, level, levels: [level] } } });
    page.render();
    assert.equal(page.nodes(n => n.props.className === 'study-shortcut')[0].props.href, href);
    if (!edition) {
      assert.equal(page.nodes(n => n.props['data-dashboard-action'] === 'lesson')[0].props.to, primary.target.to);
      primary.kind = 'review';
      assert.equal(page.render().nodes(n => n.props.className === 'study-shortcut').length, 0);
    }
  }
});

test('the review link follows only a current, unfinished, entitled bookmark on this account', async () => {
  const level = 'a1.1';
  const savedAt = Date.now();
  let full = true;
  let language = 'en';
  let user = { id: 'one' };
  const seen = [];
  const page = await livePage('src/pages/lesson/ReviewPage.jsx', {
    'react-router-dom': { useParams: () => ({ level }) },
    '../../contexts/AuthContext': { useAuth: () => ({ user, loading: false }) },
    '../../contexts/SubscriptionContext': { useSubscription: () => ({ hasFullCourse: () => full }) },
    '../../services/courseCursor.js': { readCourseCursor: async (owner, code) => {
      seen.push([owner, code]);
      return { level, nr: 2, savedAt };
    } },
    '../../services/programProgress.js': { getProgramProgress: async owner =>
      new Set(owner === 'two' ? [curriculumFor(level).lektionen[1].id] : []) },
    '../../services/reviewService.js': {
      fetchDueCards: async () => [], fetchNextDueAt: async () => null, buildCardIndex: () => new Map(),
    },
    '../../services/lessonService.js': {},
    '../../lib/lesson/speech.js': { stopSound() {} },
    '../../lib/uiLanguage.js': { sayIn, uiLanguage: () => language },
    '../../hooks/useScreenTitle.js': { useScreenTitle() {} },
    '../../lib/lesson/strings.js': { useLessonLang: () => ['en'], t: key => key },
    '../../components/lesson/StudentDesk.jsx': { DeskNav: 'DeskNav' },
  });
  const target = () => page.nodes(n => n.type === 'DeskNav')[0].props.lessonHref;
  page.render();
  assert.equal(target(), '/course/a1.1');
  await page.settle();
  assert.equal(target(), '/course/a1.1/l/2');
  assert.equal(page.nodes(n => n.props.to === target() && page.text(n) === 'Resume lesson 2').length, 1);
  language = 'ar';
  page.render();
  assert.equal(target(), '/course/a1.1/l/2?ui=ar');
  assert.equal(page.nodes(n => n.props.to === target() && page.text(n) === 'متابعة الدرس 2').length, 1);
  language = 'en';
  full = false;
  page.render();
  assert.equal(target(), '/course/a1.1');
  full = true;
  user = { id: 'two' };
  page.render();
  assert.equal(target(), '/course/a1.1');
  await page.settle();
  assert.equal(target(), '/course/a1.1');
  user = null;
  page.render();
  assert.equal(target(), '/course/a1.1');
  assert.deepEqual(seen, [['one', level], ['two', level]]);
});

test('the map drops a previous account’s progress while the new account loads', async () => {
  const curriculum = curriculumFor('a1.1');
  let user = { id: 'one' };
  const page = await livePage('src/pages/CurriculumHomePage.jsx', {
    'react-router-dom': { Link: 'Link', useSearchParams: () => [new URLSearchParams()] },
    '../contexts/AuthContext': { useAuth: () => ({ user, loading: false }) },
    '../contexts/SubscriptionContext': { useSubscription: () => ({ hasFullCourse: () => true, accountVerified: true }) },
    '../services/programProgress': { getProgramProgress: async id =>
      new Set(id === 'one' ? [curriculum.lektionen[0].id] : []) },
    '../services/courseCursor.js': { readCourseCursor: async (id, level) =>
      id === 'one' ? { level, nr: 2, savedAt: Date.now() } : null },
    '../services/dashboardStats': { loadDashboardStats: async () => null },
    '../services/reviewService.js': { fetchReviewCounts: async () => ({ due: 0 }) },
    '../lib/course/localProgress.js': { hasLocalProgress: () => false },
    '../lib/course/syncOutbox.js': { flushOutbox: async () => {} },
    '../lib/course/checkShown.js': { checksShown: () => new Set() },
    '../lib/lesson/strings.js': { useLessonLang: () => ['en'] },
    '../hooks/useScreenTitle.js': { useScreenTitle() {} },
    '../config/lemonsqueezy.js': { LEMONSQUEEZY_CONFIG: { levelCourses: {} } },
    '../lib/returnPath.js': { clearReturnPath() {} },
  }, { props: { curriculum }, globals: { window: { addEventListener() {}, removeEventListener() {} } } });
  page.render();
  await page.settle();
  await page.settle();
  assert.match(page.text(), /Course progress1 \/ /);
  assert.match(page.text(), /Pick up where you stopped/);
  user = { id: 'two' };
  page.render();
  assert.match(page.text(), /Loading your progress/);
  assert.doesNotMatch(page.text(), /Course progress1 \/ |Pick up where you stopped/);
  await page.settle();
  await page.settle();
  assert.match(page.text(), /Course progress0 \/ /);
  assert.match(page.text(), /Start here/);
});
