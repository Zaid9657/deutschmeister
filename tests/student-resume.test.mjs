import test from 'node:test';
import assert from 'node:assert/strict';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { livePage, fakeClock } from './helpers/liveHooks.mjs';
import { guidedResume, editionResume } from '../src/lib/course/resume.js';
import { RUN_MAX_AGE_MS, packRun, runKey } from '../src/lib/lesson/runState.js';

const now = Date.parse('2026-12-26T12:00:00Z');
const level = 'a1.1';
const owner = 'learner';
const resume = (evidence, overrides = {}) => guidedResume({ owner, level, now, doneIds: new Set(), fullCourse: true, evidence, ...overrides });
const cursor = { level, nr: 4, savedAt: now - 700 };
const row = (id, age = 5000, status = 'started') => ({ lektion_id: id, status, updated_at: new Date(now - age).toISOString() });

test('latest valid account lesson wins, not first unticked; a started row alone means lesson not exact item', () => {
  const rows = [row('a1.1-l07'), row('a1.1-l04', 6000), row('a1.1-l05', 1, 'gold')];
  assert.equal(resume({ cursor, rows }).href, '/course/a1.1/l/4');
  assert.equal(resume({ cursor, rows }).exact, true);
  assert.equal(resume({ rows }).href, '/course/a1.1/l/7');
  assert.equal(resume({ rows }).exact, false);
  assert.equal(resume({ cursor, rows: [row('a1.1-l04', 0, 'complete')] }), null);
  assert.equal(resume({ cursor }, { doneIds: new Set(['a1.1-l04']) }), null);
  assert.equal(resume({ cursor }, { doneIds: null }), null);
});

test('stale, invalid, inaccessible, wrong-level or ownerless places cannot choose a lesson', () => {
  for (const change of [{ level: 'a1.2' }, { nr: 0 }, { nr: '4' }, { nr: 13 }, { savedAt: now - RUN_MAX_AGE_MS - 1 }, { savedAt: now + 61000 }]) {
    assert.equal(resume({ cursor: { ...cursor, ...change } }), null);
  }
  assert.equal(resume({ cursor }, { owner: null }), null);
  assert.equal(resume({ cursor }, { fullCourse: false }), null);
  assert.equal(resume({ rows: [row('a1.1-l04'), row('a1.1-l01')] }, { fullCourse: false }).href, '/course/a1.1/l/1');
  assert.equal(resume({ cursor: { ...cursor, level: 'a1.2' } }, { level: 'a1.2', fullCourse: false }), null);
  assert.equal(resume({ rows: [row('a1.1-l04'), row('//example.org')] }, { level: 'a1.2' }), null);
});

test('when a cursor is missing the verified free account resumes its own local lesson only', () => {
  const oldWindow = globalThis.window;
  const records = new Map();
  globalThis.window = { localStorage: { getItem: key => records.get(key) ?? null } };
  const save = (who, id, age, stageKey = 'scene') => records.set(runKey(level, id, who), JSON.stringify(packRun({ stageKey, flow: 'guided' }, now - age)));
  try {
    save(null, 'a1.1-l02', 1);
    save('different', 'a1.1-l03', 2);
    save(owner, 'a1.1-l04', 1, 'recap');
    save(owner, 'a1.1-l05', RUN_MAX_AGE_MS + 1);
    assert.equal(resume(null), null);
    save(owner, 'a1.1-l01', 40);
    assert.equal(resume(null, { fullCourse: false }).href, '/course/a1.1/l/1');
    assert.equal(resume({ cursor }).href, '/course/a1.1/l/1');
    assert.equal(resume({ cursor: { ...cursor, savedAt: now } }).href, '/course/a1.1/l/4');
  } finally {
    if (oldWindow === undefined) delete globalThis.window;
    else globalThis.window = oldWindow;
  }
});

test('an individual edition cannot inherit another course; combined access honours an authorised recent unit', () => {
  const library = { level: 'b1.2', levels: ['a1.1', 'b1.2'], edition: true };
  const unit = (recent, seat = false) => editionResume({ recent }, library, seat);
  assert.equal(unit('/learn/b12/02/b').href, '/course/edition?level=b1.2');
  assert.equal(unit('/learn/a11/01/a'), null);
  assert.deepEqual(unit('/learn/a11/01/a', true), { level: 'a1.1', href: '/course/edition?focus=a1.1', place: '01A' });
  for (const invalid of [undefined, '/learn/a21/01/a', '/learn/b12/00/plan', '/learn/b12/01/a#extra', '//example.org', '/learn/b12/13/b']) {
    assert.equal(unit(invalid, true), null);
  }
});

test('only the sign-in handoff redirects, with replace and the selected language; a failed read consumes the handoff', async () => {
  const location = { pathname: '/dashboard' };
  const { default: ResumeEntry } = await loadJsxModule('src/components/dashboard/ResumeEntry.jsx', {
    'react-router-dom': { useLocation: () => location, Navigate: 'Navigate' },
  });
  const props = { href: '/course/a1.1/l/4', lang: 'ar' };
  assert.equal(ResumeEntry(props), null);
  location.search = '?resume=1';
  assert.equal(ResumeEntry(props).props.to, '/course/a1.1/l/4?ui=ar');
  location.search = '?resume=1&next=/subscription';
  assert.equal(ResumeEntry(props), null);
  location.search = '';
  location.state = { resumeLesson: true };
  assert.equal(ResumeEntry(props).props.to, '/course/a1.1/l/4?ui=ar');
  assert.equal(ResumeEntry(props).props.replace, true);
  assert.equal(ResumeEntry({ href: '/course/edition?level=b1.2', lang: 'en' }).props.to, '/course/edition?level=b1.2&ui=en');
  assert.equal(ResumeEntry({ href: null }).props.to, '/dashboard');
  location.search = '?level=a1.2';
  assert.equal(ResumeEntry(props), null);
  location.search = '';
  location.hash = '#learning-path';
  assert.equal(ResumeEntry(props), null);
});

test('a plain login stays on the dashboard; explicit returns, protected links and checkouts keep their destination', async () => {
  const location = { pathname: '/login', search: '', hash: '' };
  const moves = [];
  let pending = false;
  const page = await livePage('src/pages/LoginPage.jsx', {
    'react-router-dom': { Link: 'Link', useLocation: () => location, useSearchParams: () => [new URLSearchParams(location.search)],
      useNavigate: () => (path, options) => moves.push([path, options.state?.resumeLesson]) },
    'react-i18next': { useTranslation: () => ({ t: key => key }) },
    'framer-motion': { motion: { div: 'div' } },
    '../lib/authContinuityFlag.js': { AUTH_CONTINUITY_ENABLED: false },
    '../lib/funnelTracking': {},
    '../utils/supabase': {},
    '../hooks/useUiText.js': { default: () => ({ lang: 'en', say: text => text }) },
    '../contexts/AuthContext': { useAuth: () => ({ user: { id: owner }, loading: false }) },
    '../components/CoursePrice.jsx': { usePriceNow: () => now },
    '../lib/buyIntent': { postAuthPath: () => pending ? '/subscription?buy=course_a1_1' : '/dashboard' },
    '../lib/buyIntent.js': { peekBuyIntent: () => pending ? 'course_a1_1' : null },
  }, { globals: { window: { location } } });
  page.render();
  assert.deepEqual(moves.pop(), ['/dashboard', undefined]);
  location.state = { from: { pathname: '/dashboard' } };
  page.render();
  assert.deepEqual(moves.pop(), ['/dashboard', undefined]);
  location.state = null;
  location.search = '?next=%2Fcourse%2Fa1.1%2Fl%2F3';
  page.render();
  assert.deepEqual(moves.pop(), ['/course/a1.1/l/3', undefined]);
  location.search = '';
  pending = true;
  page.render();
  assert.deepEqual(moves.pop(), ['/subscription?buy=course_a1_1', undefined]);
});

test('only a verified free dashboard fallback reads a lesson; a slow response cannot hijack the course', async () => {
  const clock = fakeClock();
  const location = { pathname: '/dashboard', state: { resumeLesson: true } };
  const sub = { hasAccess: false, accountVerified: false, purchases: [], hasLevelAccess: key => key === level };
  const calls = [];
  let finish;
  const page = await livePage('src/components/SubscriptionGuard.jsx', {
    'react-router-dom': { Navigate: 'Navigate', useLocation: () => location },
    'react-i18next': { useTranslation: () => ({ t: key => key }) },
    '../contexts/AuthContext': { useAuth: () => ({ user: { id: owner } }) },
    '../contexts/SubscriptionContext': { useSubscription: () => sub },
    '../lib/funnelTracking': { trackPaywallShown: () => assert.fail('unexpected paywall') },
    '../services/studyResume.js': { freeResume: (...args) => {
      calls.push(args);
      return calls.length === 1 ? '/course/a1.1/l/1' : new Promise(resolve => { finish = resolve; });
    } },
  }, { globals: clock.globals, props: { freeFallback: true } });
  page.render();
  await page.settle();
  assert.equal(page.tree.type, 'CourseAccessRetry');
  assert.equal(calls.length, 0);
  sub.accountVerified = true;
  page.render();
  await page.settle();
  assert.deepEqual(calls, [[owner, level]]);
  assert.equal(page.tree.props.to, '/course/a1.1/l/1');
  location.state = null;
  page.render();
  assert.equal(page.tree.props.to, '/course/a1.1');
  location.state = { resumeLesson: true };
  page.render();
  await page.settle();
  await clock.pass(2600, page.settle);
  assert.equal(page.tree.props.to, '/course/a1.1');
  finish('/course/a1.1/l/1');
  await page.settle();
  assert.equal(page.tree.props.to, '/course/a1.1');
});

test('a fresh device can compare both owned A1 courses with per-course completions; free fallback reads one', async () => {
  const reads = [];
  const queries = [];
  const done = new Set();
  const service = await loadJsxModule('src/services/studyResume.js', {
    '../utils/supabase.js': { supabase: { from: table => {
      const filter = {};
      queries.push([table, filter]);
      return {
        select() { return this; },
        eq(key, value) {
          filter[key] = value;
          return key === 'level' ? Promise.resolve({ data: [] }) : this;
        },
      };
    } } },
    '../utils/withTimeout.js': { withTimeout: promise => promise },
    './courseCursor.js': { readCourseCursor: async (id, l) => {
      reads.push([id, l]);
      return { level: l, nr: 1, savedAt: Date.now() - 500 };
    } },
    './programProgress.js': { getProgramProgress: async () => done },
    '../lib/course/resume.js': { guidedResume },
    '../lib/courseNext.js': { programKeyForCourse: l => l },
  });
  assert.equal(await service.freeResume(owner, level), '/course/a1.1/l/1');
  assert.deepEqual(reads, [[owner, level]]);
  assert.deepEqual(queries, [['lesson_progress', { user_id: owner, level }]]);
  assert.equal((await service.readStudyResume(owner, level, true)).other.href, '/course/a1.2/l/1');
  assert.deepEqual(reads.slice(1), [[owner, level], [owner, 'a1.2']]);
  done.add('a1.2-l01');
  assert.equal((await service.readStudyResume(owner, level, true)).other, null);
  assert.equal((await service.readStudyResume(owner, level)).other, undefined);
});
