// The dashboard under account and progress reads that fail or never settle
// (website programme findings DASH-001, DASH-004, DASH-005, 2026-12-10).
//
// The rule: unknown is neither "no access" nor "access", and a failed read is
// never "no progress". The real SubscriptionProvider (providerHarness) supplies
// the account; the real DashboardPage renders under a small hooks renderer
// that keeps state between renders, so a background refresh can be replayed
// against a dashboard that is already on screen.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { transformWithEsbuild } from 'vite';

import { h, Fragment } from './helpers/renderJsx.mjs';
import { providerHarness, settle } from './helpers/subscriptionProvider.mjs';
import { fullCourseReason } from '../src/lib/levelEntitlement.js';
import { curriculumFor, curriculumPath } from '../src/data/curricula/index.js';
import * as pricing from '../src/data/pricing.js';
import * as levels from '../src/data/courses/levels.js';
import * as examTracks from '../src/data/examTracks.js';
import * as modelltestGate from '../src/data/modelltestGate.js';
import * as dashboardPractice from '../src/data/dashboardPractice.js';
import * as marketing from '../src/data/marketing.js';
import * as courseNext from '../src/lib/courseNext.js';
import * as firstRun from '../src/lib/firstRun.js';
import * as plan from '../src/lib/dashboardPlan.js';
import * as path from '../src/lib/dashboardPath.js';
import * as currentPosition from '../src/services/currentPosition.js';

const USER = { id: 'learner', user_metadata: {} };
const EXAM_PACK = { product_key: 'a1_exam_pack', status: 'active', created_at: '2026-12-02T10:00:00Z', access_until: '2099-02-01T00:00:00Z' };
// Created before the Lektion gate: the whole A1.1 course is theirs (grandfathered).
const OLD_PROFILE = { trial_started_at: '2026-10-15T00:00:00Z', trial_ends_at: '2026-10-22T00:00:00Z', created_at: '2026-10-15T00:00:00Z' };
const STATS = { lessonActivity: true, streakForgiving: 0, activitiesToday: 0, speakingSessions: 0, xrayChecks: 0, incomplete: false };
const done = (level, count) => new Set(curriculumPath(curriculumFor(level)).slice(0, count).map((n) => n.id));
const ICONS = ['ArrowRight', 'ArrowUpRight', 'BookOpen', 'Check', 'FileText', 'Headphones', 'Lock', 'Mic', 'RotateCcw', 'ScanSearch'];

/** A component tree with its local function components called, so text and props can be read. */
function expand(node) {
  if (Array.isArray(node)) return node.map(expand);
  if (!node || typeof node !== 'object') return node;
  if (typeof node.type === 'function') return expand(node.type(node.props));
  return { type: node.type, props: { ...node.props, children: expand(node.props.children) } };
}
const walk = (node, visit) => {
  if (Array.isArray(node)) return node.forEach((n) => walk(n, visit));
  if (!node || typeof node !== 'object') return;
  visit(node);
  walk(node.props.children, visit);
};
const textOf = (tree) => {
  const parts = [];
  const collect = (node) => {
    if (Array.isArray(node)) return node.forEach(collect);
    if (typeof node === 'string' || typeof node === 'number') return parts.push(String(node));
    if (node && typeof node === 'object') collect(node.props.children);
  };
  collect(tree);
  return parts.join(' ');
};
const find = (tree, type) => { const out = []; walk(tree, (n) => { if (n.type === type) out.push(n); }); return out; };

/**
 * The real DashboardPage with hooks that keep their state between renders.
 * `sub` and `progress` are read on every render, so a test can change them.
 */
async function dashboard(env) {
  const slots = [];
  let cursor = 0;
  let pending = [];
  const timers = [];
  const same = (a, b) => a && b && a.length === b.length && a.every((v, i) => Object.is(v, b[i]));
  const react = {
    useState(initial) {
      const slot = slots[cursor++] ??= { value: typeof initial === 'function' ? initial() : initial };
      return [slot.value, (next) => { slot.value = typeof next === 'function' ? next(slot.value) : next; }];
    },
    useRef(current) { return slots[cursor++] ??= { current }; },
    useMemo(fn, deps) {
      const index = cursor++;
      if (!same(slots[index]?.deps, deps)) slots[index] = { deps, value: fn() };
      return slots[index].value;
    },
    useEffect(fn, deps) {
      const index = cursor++;
      if (!same(slots[index]?.deps, deps)) {
        const slot = slots[index] = { deps, cleanup: slots[index]?.cleanup };
        pending.push(() => { slot.cleanup?.(); slot.cleanup = fn(); });
      }
    },
  };
  const stubs = {
    react,
    'react-router-dom': { Link: 'Link' },
    'lucide-react': Object.fromEntries(ICONS.map((name) => [name, name])),
    '../contexts/AuthContext': { useAuth: () => ({ user: USER }) },
    '../contexts/ProgressContext': { useProgress: () => env.progress },
    '../contexts/SubscriptionContext': { useSubscription: () => env.sub },
    '../data/pricing.js': pricing,
    '../data/courses/levels.js': levels,
    '../data/examTracks.js': examTracks,
    '../data/modelltestGate.js': modelltestGate,
    '../data/dashboardPractice.js': dashboardPractice,
    '../data/marketing.js': marketing,
    '../lib/courseNext.js': courseNext,
    '../lib/firstRun.js': firstRun,
    '../lib/dashboardPlan.js': plan,
    '../lib/dashboardPath.js': path,
    '../lib/dashboardSelection.js': { readDashboardLevel: () => null, selectDashboardLevel() {} },
    '../lib/lesson/runState.js': { readRun: () => null },
    '../lib/deviceCourseWork.js': { sendDeviceWork: async () => null, withDeviceWork: (done) => done },
    '../utils/withTimeout.js': { withTimeout: (p) => p },
    '../lib/analytics': { track() {} },
    '../services/currentPosition': currentPosition,
    '../services/dashboardStats': { loadDashboardStats: async () => ({ ...STATS }), DAILY_GOAL_TARGET: 3 },
    '../services/programProgress': { getProgramProgress: async () => env.doneIds },
    '../services/examActivity': { fetchExamActivity: async () => false },
    '../services/examService': { listAttempts: async () => [] },
    '../services/readiness': { readinessFromAttempts: () => null },
    '../components/SEO': { default: 'SEO' },
    '../components/CourseAccessRetry.jsx': { default: 'CourseAccessRetry' },
    '../components/ui/Button.jsx': { default: 'Button' },
    '../components/dashboard/QuickPractice.jsx': { default: 'QuickPractice' },
    '../components/dashboard/RealLifePractice.jsx': { default: 'RealLifePractice' },
    '../components/dashboard/LessonScene.jsx': { default: 'LessonScene' },
  };
  const file = 'src/pages/DashboardPage.jsx';
  const { code } = await transformWithEsbuild(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), file, {
    loader: 'jsx', jsx: 'transform', jsxFactory: 'h', jsxFragment: 'Fragment', format: 'cjs', target: 'es2020',
  });
  const module = { exports: {} };
  const require = (spec) => {
    if (!Object.prototype.hasOwnProperty.call(stubs, spec)) throw new Error(`${file}: no stub for import '${spec}'`);
    return { __esModule: true, ...stubs[spec] };
  };
  vm.runInNewContext(code, {
    module, exports: module.exports, require, h, Fragment, console, Date, Promise,
    setTimeout: (fn, ms) => timers.push({ fn, ms }) - 1,
    clearTimeout: (id) => { if (timers[id]) timers[id].fn = null; },
    window: { location: { reload() { env.reloaded = (env.reloaded || 0) + 1; } }, addEventListener() {}, removeEventListener() {} },
  });
  const LearnerDashboard = module.exports.default({}).type;
  const once = () => {
    cursor = 0;
    const tree = LearnerDashboard({ user: USER });
    const effects = pending;
    pending = [];
    effects.forEach((effect) => effect());
    return tree;
  };
  return {
    /** Render until the loaders' answers have landed. */
    async render() {
      once();
      await settle();
      once();
      await settle();
      return expand(once());
    },
    /** Fire every timer that is still armed (time passes). */
    elapse() { timers.splice(0).forEach((t) => t.fn?.()); },
  };
}

async function account(services) {
  const h = providerHarness({ fullCourseReason, ...services });
  h.account(USER.id);
  h.render();
  await settle();
  return h;
}

const SELLS = [/See the full/, /Full course required/, /· Free lesson/, /Free lesson complete/, /part of the paid/];

test('DASH-001: a dashboard built while the profile is unverified never sells, locks or grants from unknown data', async () => {
  // Control: the same account with its profile read sees its own course.
  const ok = await account({ getPurchases: async () => [EXAM_PACK], getUserProfile: async () => OLD_PROFILE });
  const verified = ok.render();
  assert.equal(verified.accountVerified, true);
  const env = { sub: verified, progress: { progress: {}, loading: false }, doneIds: done('a1.1', 5) };
  const control = textOf(await (await dashboard(env)).render());
  assert.match(control, /Continue to lesson|Lesson/);
  for (const sell of SELLS) assert.doesNotMatch(control, sell, 'control: the grandfathered course is open');

  // Billing reads succeed, the profile read fails on the first load.
  const failed = await account({
    getPurchases: async () => [EXAM_PACK],
    getUserProfile: async () => { throw new Error('profiles 503'); },
  });
  const sub = failed.render();
  assert.equal(sub.billingVerified, true);
  assert.equal(sub.accountVerified, false);
  const tree = await (await dashboard({ ...env, sub })).render();
  const text = textOf(tree);
  for (const sell of SELLS) assert.doesNotMatch(text, sell, `no sell or lock from an unread profile (${sell})`);
  assert.doesNotMatch(text, /Continue to lesson/, 'and no access decided from it either');
  assert.equal(find(tree, 'CourseAccessRetry').length, 1, 'the unknown state is shown, with a retry');
});

test('DASH-004: a failed background refresh keeps the verified dashboard and its practice, with an inline retry', async () => {
  let clock = Date.parse('2026-12-10T10:00:00Z');
  class Clock extends Date { static now() { return clock; } }
  let reads = 0;
  const h = await account({
    Date: Clock,
    getPurchases: async () => [EXAM_PACK],
    getUserProfile: async () => OLD_PROFILE,
    getSubscription: async () => { if (reads++ > 0) throw new Error('subscriptions offline'); return null; },
  });
  const env = { sub: h.render(), progress: { progress: {}, loading: false }, doneIds: done('a1.1', 5) };
  assert.equal(env.sub.accountVerified, true);
  const page = await dashboard(env);
  const before = await page.render();
  assert.equal(find(before, 'QuickPractice').length, 1);
  assert.equal(find(before, 'RealLifePractice').length, 1);

  // The learner comes back to the tab; the re-read of subscriptions fails.
  clock += 6000;
  h.visible();
  await settle();
  env.sub = h.render();
  assert.equal(env.sub.billingVerified, false);
  assert.equal(env.sub.accountVerified, false);
  const after = await page.render();
  assert.equal(find(after, 'RealLifePractice').length, 1, 'the practice in progress stays mounted');
  assert.equal(find(after, 'QuickPractice').length, 1);
  assert.match(textOf(after), /Continue to lesson|Lesson/, 'the last verified plan stays usable');
  const notices = find(after, 'CourseAccessRetry');
  assert.equal(notices.length, 1);
  assert.equal(notices[0].props.inline, true, 'an unobtrusive notice, not the full-page retry');
});

test('DASH-004: while a refresh is unverified the kept dashboard sells nothing and shows no locks', async () => {
  let clock = Date.parse('2026-12-10T10:00:00Z');
  class Clock extends Date { static now() { return clock; } }
  let reads = 0;
  // A post-gate account: Lesson 2 onwards is paid, so the verified view sells.
  const h = await account({
    Date: Clock,
    getPurchases: async () => [EXAM_PACK],
    getUserProfile: async () => ({ ...OLD_PROFILE, created_at: '2026-12-01T00:00:00Z' }),
    getSubscription: async () => { if (reads++ > 0) throw new Error('subscriptions offline'); return null; },
  });
  const env = { sub: h.render(), progress: { progress: {}, loading: false }, doneIds: done('a1.1', 5) };
  const page = await dashboard(env);
  assert.match(textOf(await page.render()), /See the full A1\.1 course/, 'control: verified, the offer is right');

  clock += 6000;
  h.visible();
  await settle();
  env.sub = h.render();
  assert.equal(env.sub.accountVerified, false);
  const after = await page.render();
  const text = textOf(after);
  for (const sell of SELLS) assert.doesNotMatch(text, sell, `no sell or lock while unverified (${sell})`);
  assert.equal(find(after, 'Lock').length, 0, 'no lock icon');
  assert.equal(find(after, 'RealLifePractice').length, 1);
  assert.equal(find(after, 'QuickPractice').length, 1);
  assert.equal(find(after, 'CourseAccessRetry')[0]?.props.inline, true);
});

test('DASH-005: a progress read that never settles ends in a retry, not "Finding your next step…" forever', async () => {
  const ok = await account({ getPurchases: async () => [EXAM_PACK], getUserProfile: async () => OLD_PROFILE });
  const env = { sub: ok.render(), progress: { progress: {}, loading: true }, doneIds: done('a1.1', 5) };
  const page = await dashboard(env);
  assert.match(textOf(await page.render()), /Finding your next step/);
  page.elapse();
  const stalled = await page.render();
  const text = textOf(stalled);
  assert.doesNotMatch(text, /Finding your next step/);
  assert.match(text, /We could not load your progress/);
  assert.doesNotMatch(text, /Lesson 1|topic 1/i, 'unknown progress is not a fresh start');
  const retry = find(stalled, 'button').find((b) => textOf(b) === 'Retry progress');
  assert.ok(retry, 'a retry button');
  retry.props.onClick();
  assert.equal(env.reloaded, 1, 'the retry reads progress again');
});

// The grammar loader used to return {} for an error and for "no rows" alike, so a failed read
// restarted the grammar path at topic 1. It now throws; ProgressContext turns that into
// progressError with retryProgress (tests/progress-identity.test.mjs), and the plan says unknown.
test('DASH-005: a failed grammar progress read is distinguishable from no progress', async () => {
  const source = readFileSync(new URL('../src/services/grammarService.js', import.meta.url), 'utf8')
    .replace(/^import[^\n]+\n/gm, '').replace(/^export /gm, '');
  const load = (response) => vm.runInNewContext(`${source}\nloadUserGrammarProgress('learner')`, {
    supabase: { from: () => ({ select() { return this; }, eq: async () => response }) },
    console, Map,
  });
  const empty = await load({ data: [], error: null });
  const failed = await load({ data: null, error: { message: 'Failed to fetch' } }).catch((error) => ({ error }));
  // JSON: each vm realm has its own Object.prototype, which deepEqual would count as a difference.
  assert.notEqual(JSON.stringify(failed), JSON.stringify(empty), 'an error must not look like a learner with no grammar progress');
  // A B1 owner whose progress could not be read is not restarted at topic 1.
  const purchases = [{ product_key: 'course_b1', status: 'active', created_at: '2026-12-02T10:00:00Z' }];
  const profile = { current_level: 'B1.1', created_at: '2026-12-01T00:00:00Z' };
  const cur = currentPosition.deriveCurrent({}, 'B1.1');
  const result = plan.dashboardPlan({
    purchases, profile, cur, walkLevel: cur.level, progress: {}, progressUnknown: true, lessonActivity: true, examActivity: false, doneIds: null,
    hasLevelAccess: (l) => l.startsWith('b1') || l === 'a1.1', hasFullCourse: (l) => l.startsWith('b1'), hasAccess: false,
  });
  assert.equal(result.kind, 'unknown');
  assert.notEqual(result.href, `/grammar/b1.1/${cur.topics[0].slug}/`);
});

test('DASH-005: the dashboard says a failed grammar read is unknown and its retry reads progress again', async () => {
  const B1 = { product_key: 'course_b1', status: 'active', created_at: '2026-12-02T10:00:00Z' };
  const ok = await account({ getPurchases: async () => [B1], getUserProfile: async () => ({ ...OLD_PROFILE, current_level: 'B1.1' }) });
  let retried = 0;
  const env = { sub: ok.render(), progress: { progress: {}, loading: false, progressError: true, retryProgress: () => { retried++; } }, doneIds: null };
  const page = await dashboard(env);
  const tree = await page.render();
  const text = textOf(tree);
  assert.match(text, /We could not load your progress/);
  const first = currentPosition.deriveCurrent({}, 'B1.1').topics[0];
  const links = [];
  walk(tree, (n) => { if (n.props?.href) links.push(n.props.href); if (n.props?.to) links.push(n.props.to); });
  assert.ok(!links.includes(`/grammar/b1.1/${first.slug}/`), 'no link restarts the path at topic 1');
  find(tree, 'button').find((b) => textOf(b) === 'Retry progress').props.onClick();
  assert.equal(retried, 1, 'the retry reads grammar progress again');
});
