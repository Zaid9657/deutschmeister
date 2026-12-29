// The whole start page (/dashboard) of an invented learner, with every part the
// page really shows, in one language. tests/dashboard-german.test.mjs reads it
// in every state of STATES.
//
// Not a suite itself: `npm test` runs only tests/*.test.mjs.
import { livePage } from './liveHooks.mjs';
import { curriculumFor, curriculumPath } from '../../src/data/curricula/index.js';
import { courseFor } from '../../src/data/courses/index.js';
import { flattenCourse } from '../../src/lib/courseFlow.js';
import { getTopicsForLevel } from '../../src/data/grammarTopics.js';
import { EXAM_TRACKS } from '../../src/data/examTracks.js';
import { courseForLevel } from '../../src/data/pricing.js';
import { courseAccessReason, fullCourseReason } from '../../src/lib/levelEntitlement.js';
import * as openPurchase from '../../src/lib/openPurchase.js';
import { STARTING_POINT_KEY, STARTING_POINTS } from '../../src/lib/firstRun.js';
import { sayIn } from '../../src/lib/uiLanguage.js';

export const day = (offset) => {
  const d = new Date(); d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const bought = (...levels) => levels.map((level) => ({ product_key: courseForLevel(level).key, status: 'active', created_at: '2026-09-01T10:00:00Z' }));
const product = (...keys) => keys.map((product_key) => ({ product_key, status: 'active', created_at: '2026-09-01T10:00:00Z' }));
const path = (level) => (curriculumFor(level) ? curriculumPath(curriculumFor(level)) : flattenCourse(courseFor(level)));
/** The first `n` steps of a course, or every step before `stop`. */
const done = (level, n) => new Set(path(level).slice(0, typeof n === 'function' ? path(level).findIndex(n) : n).map((node) => node.id));
const topics = (level, n, entry = {}) => ({ [level]: { grammarTopics: Object.fromEntries(getTopicsForLevel(level).slice(0, n).map((t) => [t.id,
  { completed: true, progress: 100, score: 80, completedAt: '2026-09-01T10:00:00Z', ...entry }])) } });
const half = (level) => ({ [level]: { grammarTopics: { [getTopicsForLevel(level)[0].id]: { completed: false, progress: 40 } } } });
const attempt = (score, when) => ({ status: 'completed', score, max_score: 100, completed_at: when });
const quiet = { lessonActivity: true, streakForgiving: 0, activitiesToday: 0, speakingSessions: 0, xrayChecks: 0 };

/** Every state a learner can meet the page in. `lang` never decides which of them it is. */
export const STATES = {
  'new learner in the trial': { trialDays: 7, stats: { lessonActivity: false } },
  'new learner with some German': { trialDays: 7, stats: { lessonActivity: false }, startingPoint: STARTING_POINTS.SOME },
  'free learner in the middle of lesson 1, last day of the trial': { trialDays: 1, saved: true },
  'after the free lesson, nothing due': { trialDays: 6, done: done('a1.1', 1) },
  'review due, one card': { trialDays: 6, done: done('a1.1', 1), due: 1 },
  'review due, 25 cards': { trialDays: 6, done: done('a1.1', 1), due: 25 },
  'progress not loaded': { trialDays: 3, done: null },
  'account not checked': { billingVerified: false },
  'buyer of A1.1, first lesson': { purchases: bought('a1.1'), stats: { lessonActivity: false } },
  'buyer of A1.1, lesson 2': { purchases: bought('a1.1'), done: done('a1.1', 1) },
  'buyer of A1.1, in the middle of lesson 3': { purchases: bought('a1.1'), done: done('a1.1', 2), saved: true },
  'buyer of A1.1 at a checkpoint': { purchases: bought('a1.1'), done: done('a1.1', (n) => n.kind === 'checkpoint') },
  'buyer of A1.1 after lesson 10': { purchases: bought('a1.1'), done: done('a1.1', (n) => n.kind === 'lektion' && n.nr === 11) },
  'buyer of A1.1 at the final test': { purchases: bought('a1.1'), done: done('a1.1', (n) => n.kind === 'leveltest') },
  'A1.1 finished': { purchases: bought('a1.1'), done: done('a1.1') },
  'A1.1 finished, A1.2 bought too': { purchases: bought('a1.1', 'a1.2'), selected: 'a1.1', done: done('a1.1') },
  'buyer of A1.2, lesson 7': { purchases: bought('a1.2'), done: done('a1.2', (n) => n.kind === 'lektion' && n.nr === 7) },
  ...Object.fromEntries(['a2.1', 'a2.2', 'b1.1', 'b1.2', 'b2.1', 'b2.2'].map((level) => [`buyer of ${level.toUpperCase()}`,
    { purchases: bought(level), profile: { current_level: level.toUpperCase() }, stats: { lessonActivity: false }, place: {} }])),
  'buyer of B1.2 with a place': { purchases: bought('b1.2'), place: { recent: '/learn/b12/02/b', 'pilot-recap-b12-01': '1' } },
  'buyer of B1.2, place not loaded': { purchases: bought('b1.2'), place: null },
  'two courses': { purchases: bought('a1.1', 'b1.2'), selected: 'b1.2', place: {} },
  'all courses': { purchases: product('all_access'), place: {} },
  'free seat in the courses': { courseSeat: true, place: {} },
  'older packs': { purchases: product('a1_complete', 'course_b1'), place: {} },
  ...Object.fromEntries(EXAM_TRACKS.flatMap((track) => {
    const profile = { current_level: track.sublevels[0].toUpperCase(), exam_track: track.key, exam_date: null };
    return [[`exam learner, ${track.key}`, { profile, trialDays: 5, stats: { lessonActivity: false } }],
      [`exam learner with their own practice test, ${track.key}`, { profile: { ...profile, exam_date: day(20) }, full: true, exam: false, attempts: [attempt(60, day(-9))] }],
      [`exam learner after a practice test, ${track.key}`, { profile: { ...profile, exam_date: day(1) }, full: true, exam: true, attempts: [attempt(60, day(-9)), attempt(72, day(-2))] }]];
  })),
  'exam learner, date passed': { profile: { current_level: 'B1.1', exam_track: 'telc_b1', exam_date: day(-3) } },
  'exam learner on exam day': { profile: { current_level: 'B1.1', exam_track: 'telc_b1', exam_date: day(0) } },
  'exam learner with a course': { profile: { current_level: 'a1', exam_track: 'goethe_a1', exam_date: day(56) }, purchases: bought('a1.1'), done: done('a1.1', 2) },
  'exam learner with half the level': { profile: { current_level: 'B1.1', exam_track: 'telc_b1' }, purchases: bought('b1.1'), place: {} },
  'A1 exam pack': { profile: { current_level: 'a1', exam_track: 'goethe_a1' }, purchases: product('a1_exam_pack') },
  'A1 exam pack without a goal': { purchases: product('a1_exam_pack') },
  'telc B1 plan': { profile: { current_level: 'B1.1' }, purchases: product('telc_b1_komplett') },
  'A2.1 day plan, first step': { profile: { current_level: 'A2.1' }, open: true, stats: { lessonActivity: false } },
  'A2.1 day plan, step 4': { profile: { current_level: 'A2.1' }, open: true, done: done('a2.1', 3) },
  'A2.1 day plan finished': { profile: { current_level: 'A2.1' }, open: true, done: done('a2.1') },
  'grammar at B1.1': { profile: { current_level: 'B1.1' }, trialDays: 4, progress: half('b1.1') },
  'grammar at B1.1 with a topic to review': { profile: { current_level: 'B1.1' }, open: true, progress: topics('b1.1', 1) },
  'grammar at B2.2 finished': { profile: { current_level: 'B2.2' }, open: true, progress: topics('b2.2') },
  'history of one day': { trialDays: 2, progress: topics('a1.1', 1), stats: { streakForgiving: 1, activitiesToday: 1, speakingSessions: 1, xrayChecks: 1 } },
  'history of several days': { trialDays: 2, progress: topics('a1.1', 2), stats: { streakForgiving: 5, activitiesToday: 3, speakingSessions: 4, xrayChecks: 12 } },
  'history not complete': { stats: { incomplete: true } },
  'speaking history not loaded': { stats: { speakingSessions: null } },
  'X-Ray history not loaded': { stats: { xrayChecks: null } },
  'no history loaded': { stats: { speakingSessions: null, xrayChecks: null } },
  'payment left open, A1.1': { trialDays: 5, done: done('a1.1', 1), open_purchase: 'course_a1_1' },
  'payment left open, A1 Exam Pack': { trialDays: 5, open_purchase: 'a1_exam_pack' },
};

/** The page of one state in one language ('en', 'de' or 'ar'). */
export async function startPage(state, lang, { wait = true } = {}) {
  const { purchases = [], trialDays = 0, billingVerified = true, courseSeat = false, open = false, full = false } = state;
  const profile = { current_level: 'a1', ...state.profile };
  const access = { profile, subscription: null, purchases };
  const me = {
    purchases, profile, billingVerified, courseSeat, subscription: null, refreshSubscription: async () => {},
    hasLevelAccess: (level) => open || full || Boolean(courseAccessReason(access, level)),
    hasFullCourse: (level) => courseSeat || Boolean(fullCourseReason(access, level)),
    hasAccess: full || trialDays > 0, isInFreeTrial: () => trialDays > 0, getTrialDaysRemaining: () => trialDays, hasActiveSubscription: () => false,
  };
  if (full) me.hasFullCourse = (level) => EXAM_TRACKS.find((t) => t.key === profile.exam_track).sublevels.at(-1) === level;
  const stats = { ...quiet, ...state.stats };
  const element = () => ({ focus() {}, addEventListener() {}, removeEventListener() {} });
  const page = await livePage('src/pages/DashboardPage.jsx', {
    'react-router-dom': { Link: 'Link', useLocation: () => ({ key: 'entry', pathname: '/dashboard' }) },
    'src/hooks/useUiText.js': { default: () => ({ lang, say: sayIn(lang) }) },
    'src/components/SEO.jsx': { default: 'SEO' },
    'src/components/ui/Button.jsx': { default: 'Button' },
    'src/contexts/AuthContext.jsx': { useAuth: () => ({ user: { id: 'learner', user_metadata: { full_name: 'Lina Muster', [STARTING_POINT_KEY]: state.startingPoint } } }) },
    'src/contexts/ProgressContext.jsx': { useProgress: () => ({ progress: state.progress || {}, loading: false }) },
    'src/contexts/SubscriptionContext.jsx': { useSubscription: () => me },
    'src/lib/dashboardSelection.js': { readDashboardLevel: () => state.selected || null, selectDashboardLevel() {} },
    'src/lib/lesson/runState.js': { readRun: () => (state.saved ? { stage: 2 } : null) },
    'src/lib/lesson/speech.js': { playWord: async () => ({ ok: false }), stopSound() {} },
    'src/lib/analytics.js': { track() {} },
    'src/lib/funnelTracking.js': { trackOpenPurchaseContinued() {} },
    'src/lib/openPurchase.js': { ...openPurchase, readOpenPurchase: () => state.open_purchase || null, forgetOpenPurchase() {} },
    'src/lib/course/edition.js': { editionRequest: async () => { if (state.place === null) throw new Error('offline'); return state.place; } },
    'src/services/dashboardStats.js': { DAILY_GOAL_TARGET: 1, loadDashboardStats: async () => ({ ...stats }) },
    'src/services/programProgress.js': { getProgramProgress: async () => (state.done === undefined ? new Set() : state.done),
      startedPrograms: async () => (state.startedPlans === null ? null : new Set(state.startedPlans)) },
    'src/services/examActivity.js': { fetchExamActivity: async () => state.exam ?? false },
    'src/services/examService.js': { listAttempts: async () => state.attempts || [] },
    'src/services/nextWritingTask.js': { fetchNextWritingTask: async () => 'task-3' },
    'src/services/reviewService.js': { fetchReviewCounts: async () => ({ total: state.due || 0, due: state.due || 0 }) },
    'src/utils/withTimeout.js': { withTimeout: (promise) => promise },
    'src/utils/supabase.js': { getAuthHeaders: async () => state.snapshot ? { Authorization: 'Bearer synthetic' } : {}, supabase: { from: () => ({ update: () => ({ eq: async () => ({ error: { message: 'offline' } }) }) }) } },
  }, { deep: true, globals: { fetch: async () => ({ ok: true, json: async () => state.snapshot }), document: element(), window: element(), AbortController, console: { ...console, error() {} } } });
  page.render();
  if (wait) for (let i = 0; i < 8; i += 1) await page.settle();
  return page;
}

/** Every text and accessible name of the page with the language it is marked with, one entry per text node. */
export function wordsOf(tree) {
  const out = [];
  const walk = (node, marked) => {
    if (Array.isArray(node)) { node.forEach((child) => walk(child, marked)); return; }
    if (typeof node === 'string' || typeof node === 'number') { if (String(node).trim()) out.push({ text: String(node).trim(), marked }); return; }
    if (!node || typeof node !== 'object' || !node.props) return;
    const here = node.props.lang || marked;
    for (const key of ['aria-label', 'title', 'placeholder', 'alt', 'description']) {
      if (typeof node.props[key] === 'string') out.push({ text: node.props[key], marked: here, name: key });
    }
    walk(node.props.children, here);
  };
  walk(tree, null);
  return out;
}

/** Click through everything the page opens in place; `visit(name, page)` sees each step. */
export async function clickThrough(lang, visit) {
  const say = sayIn(lang);
  const press = async (page, label) => {
    const key = page.button(label);
    if (!key) throw new Error(`${lang}: no "${label}" to press`);
    key.props.onClick({ preventDefault() {}, button: 0 });
    await page.settle();
  };
  const named = (page, name) => page.nodes((n) => n.props?.['aria-label'] === name)[0];

  // The exercise: a wrong answer, then the right one.
  const buyer = STATES['buyer of A1.1, lesson 2'];
  let page = await startPage(buyer, lang);
  const answers = () => page.nodes((n) => n.type === 'Button' && 'aria-disabled' in n.props);
  for (const i of [0, 1]) {
    answers()[i].props.onClick(); await page.settle(); visit(`exercise, answer ${i + 1}`, page);
  }

  // The exam date: not saved, no date yet, changed.
  page = await startPage(STATES['exam learner, telc_b1'], lang);
  const form = () => page.nodes((n) => n.type === 'form')[0];
  page.nodes((n) => n.props?.id === 'exam-goal-date')[0].props.onChange({ target: { value: day(30) } }); await page.settle();
  const saving = form().props.onSubmit({ preventDefault() {} }); page.render(); visit('exam date, saving', page);
  await saving; await page.settle(); visit('exam date, not saved', page);
  await press(page, say('No date yet', 'Noch kein Datum')); visit('exam date, none yet', page);

  // The situations: both levels, every step, a word kept and removed, a search with and without a result.
  page = await startPage(STATES['new learner in the trial'], lang);
  await press(page, say('Choose a situation', 'Situation auswählen'));
  const search = async (value) => { page.nodes((n) => n.type === 'input' && n.props.type === 'search')[0].props.onChange({ target: { value } }); await page.settle(); };
  await search('xyz'); visit('search without a result', page);
  await search('Miete'); visit('search with a result', page);
  await search('');
  const situations = () => page.nodes((n) => n.type === 'button' && String(n.props.className).includes('hover:bg-paper-sunk'));
  for (const band of ['easy', 'stretch']) {
    page.nodes((n) => n.type === 'select')[0].props.onChange({ target: { value: band } }); await page.settle();
    for (let i = 0; i < 5; i += 1) {
      const at = `situation ${i + 1}, ${band}`;
      situations()[i].props.onClick(); await page.settle(); visit(`${at}, words`, page);
      if (i === 0) {
        const keep = () => page.nodes((n) => n.type === 'button' && 'aria-pressed' in n.props)[0];
        keep().props.onClick(); await page.settle(); visit(`${at}, word kept`, page);
        page.nodes((n) => n.type === 'button' && page.text(n) === '' && /^(Listen to|Anhören)/.test(n.props['aria-label']))[0].props.onClick();
        await page.settle(); visit(`${at}, no voice`, page);
        keep().props.onClick(); await page.settle(); visit(`${at}, word removed`, page);
        if (lang === 'de') { await press(page, 'Englische Übersetzung zeigen'); visit(`${at}, with English`, page); await press(page, 'Englische Übersetzung ausblenden'); }
        keep().props.onClick(); await page.settle();
      }
      await press(page, say('Conversation', 'Gespräch')); visit(`${at}, conversation`, page);
      await press(page, say('Quick check', 'Kurze Frage')); visit(`${at}, question`, page);
      const options = () => page.nodes((n) => ['button', 'Button'].includes(n.type) && 'aria-pressed' in n.props);
      for (let k = 0; k < options().length; k += 1) { options()[k].props.onClick(); await page.settle(); visit(`${at}, answer ${k + 1}`, page); }
      const on = page.nodes((n) => n.type === 'Button' && page.text(n) === say('Speaking', 'Sprechen')).at(-1);
      if (on.props.disabled) throw new Error(`${at}: no answer was right`);
      on.props.onClick(); await page.settle();
      visit(`${at}, speaking`, page);
      await press(page, say('Finish lesson', 'Übung beenden'));
    }
  }
  page.nodes((n) => n.type === 'button' && /^(Saved|Gespeichert) \(/.test(page.text(n)))[0].props.onClick(); await page.settle();
  visit('kept words', page);
  if (!named(page, say('Close practice', 'Übung schließen'))) throw new Error(`${lang}: the panel cannot be closed`);
}
