// The four 28-day plans ("A1.1-Phase" to "A2.2-Phase") are out of the interface
// (owner decision 2026-12-25): they stood beside the courses and competed with
// them. This suite guards the three sides of that decision:
//   1. nobody who has not started a plan is led to one, on any page;
//   2. whoever has started one still finds it, and it works as before;
//   3. the four addresses stay, and for everybody else they lead to the course.
// Started = at least one saved tick (a row in program_progress). Not known is
// never "not started".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

import { livePage } from './helpers/liveHooks.mjs';
import { startPage, STATES } from './helpers/startPage.mjs';
import { arabicTranslator, leftInLatin } from './helpers/arabicUi.mjs';
import { PHASE_PLANS, PHASE_PLAN_KEYS, startedPlans } from '../src/lib/phasePlans.js';
import { courseLink } from '../src/lib/courseLibrary.js';
import { courseAccessReason, fullCourseReason } from '../src/lib/levelEntitlement.js';
import { curriculumFor } from '../src/data/curricula/index.js';
import * as courseTests from '../src/data/courseTests/index.js';
import { MOCK_EXAMS } from '../src/data/mockExams/index.js';
import { sayIn } from '../src/lib/uiLanguage.js';
import * as a11 from '../src/data/programs/a11Phase.js';
import * as a12 from '../src/data/programs/a12Phase.js';
import * as a21 from '../src/data/programs/a21Phase.js';
import * as a22 from '../src/data/programs/a22Phase.js';

const ROOT = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, ROOT), 'utf8');
const PROGRAMS = { 'a1.1': a11, 'a1.2': a12, 'a2.1': a21, 'a2.2': a22 };
const pageOf = (level) => `src/pages/${level.toUpperCase().replace('.', '')}PhasePage.jsx`;
const PLAN_ADDRESS = /\/a[12]-[12]-phase\b/;
/** Every address a rendered page leads to. */
const addresses = (page) => page.nodes((n) => n.props?.to || n.props?.href).map((n) => n.props.to || n.props.href);
const planAddresses = (page) => addresses(page).filter((a) => PLAN_ADDRESS.test(a));
const settle = async (page) => { for (let i = 0; i < 6; i += 1) await page.settle(); return page; };

const files = (dir) => readdirSync(new URL(dir, ROOT), { withFileTypes: true })
  .flatMap((entry) => entry.isDirectory() ? files(`${dir}${entry.name}/`) : [`${dir}${entry.name}`]);

// ------------------------------------------------------------ the list itself
test('the list of the four plans matches the plans, their pages and their routes', () => {
  assert.deepEqual(PHASE_PLANS.map((p) => p.level), Object.keys(PROGRAMS));
  const app = read('src/App.jsx'); const netlify = read('netlify.toml');
  for (const { level, href, programKey } of PHASE_PLANS) {
    assert.equal(programKey, PROGRAMS[level].PROGRAM_KEY, `${level}: the key its ticks are saved under`);
    assert.match(app, new RegExp(`path="${href}"[\\s\\S]{0,120}<LevelSubscriptionGuard level="${level.replace('.', '\\.')}">`), `${href} is still a route`);
    assert.ok(netlify.includes(`from = "${href}"`), `${href} is still served`);
    const page = read(pageOf(level));
    assert.match(page, new RegExp(`<PhasePlanGate level="${level.replace('.', '\\.')}" programKey=\\{PROGRAM_KEY\\} Plan=`), `${level}: the page opens through the gate`);
    assert.doesNotMatch(page, /getProgramProgress/, `${level}: one place decides who has started`);
  }
  assert.deepEqual(startedPlans(new Set(['a21_phase', 'a11_phase', 'a11_course'])).map((p) => p.level), ['a1.1', 'a2.1']);
  for (const unknown of [null, undefined, new Set()]) assert.deepEqual(startedPlans(unknown), []);
});

// ------------------------------------------------------------------ no entry
test('no file writes an address of a plan, except the list, the routes and the chrome', () => {
  const allowed = new Set(['src/lib/phasePlans.js', 'src/App.jsx', 'src/components/FloatingIntroButton.jsx']);
  const sources = [...files('src/'), ...files('astro-site/src/'), ...files('netlify/functions/')].filter((f) => /\.(?:m?js|jsx|astro)$/.test(f));
  assert.ok(sources.length > 300, `${sources.length} files read`);
  const written = sources.filter((f) => /["'`(](?:https:\/\/deutsch-meister\.de)?\/a[12]-[12]-phase/.test(read(f)));
  assert.deepEqual(written.filter((f) => !allowed.has(f)), []);
  assert.doesNotMatch(read('src/components/FloatingIntroButton.jsx'), /(?:to|href)=\{?["'`]\/a[12]/, 'the chrome only knows on which pages it stays away');

  // Whoever uses the list asks first who has started.
  const users = sources.filter((f) => /lib\/phasePlans\.js'/.test(read(f)));
  assert.deepEqual(users.sort(), ['src/components/course/StartedPlanLinks.jsx', 'src/pages/Modelltest/ModelltestHub.jsx']);
  for (const f of users) {
    assert.match(read(f), /startedPrograms\(userId, PHASE_PLAN_KEYS\)\.catch\(\(\) => null\)/, f);
    assert.doesNotMatch(read(f), /\bPHASE_PLANS\b/, `${f}: only through startedPlans()`);
  }
});

test('the static files, the search files and the mails do not name a plan', () => {
  const published = files('public/').filter((f) => /\.(?:txt|xml|html|json|js)$/.test(f));
  assert.ok(published.includes('public/llms.txt') && published.includes('public/sitemap-spa.xml'));
  for (const f of [...published, ...files('netlify/functions/'), ...files('astro-site/src/pages/'), ...files('astro-site/src/components/')]) {
    assert.doesNotMatch(read(f), /\/a[12]-[12]-phase|[AB][12]\.[12]-Phase|28-Tage-Plan|28-day plan/i, f);
  }
});

test('the end of a plan leads on to a course or an exam plan, never into a second 28-day plan', () => {
  for (const { level, programKey } of PHASE_PLANS) {
    const { PROGRAM } = PROGRAMS[level];
    const items = PROGRAM.weeks.flatMap((w) => w.days.flatMap((d) => d.items));
    assert.deepEqual(items.filter((item) => PLAN_ADDRESS.test(item.href)), [], programKey);
    const text = [PROGRAM.subtitle, ...PROGRAM.weeks.flatMap((w) => [w.title, w.intro]), ...items.map((i) => i.title)].join('\n');
    assert.doesNotMatch(text, /[AB][12]\.[12]-Phase/, `${programKey} recommends no other plan`);
  }
  // Ticks are saved by id: the ids of the two changed tasks are the old ones.
  assert.equal(a11.allItemIds().at(-1), 'd28-next');
  assert.equal(a21.allItemIds().at(-1), 'd28-next');
});

// ------------------------------------------------------------ the four pages
async function planPage(level, { saved = new Set(), user = { id: 'u1' }, auth = {}, courseSeat = false, lang = 'en' } = {}) {
  const calls = []; const writes = []; const now = { saved, user, loading: false, ...auth };
  const page = await livePage(pageOf(level), {
    'react-router-dom': { Link: 'Link', useLocation: () => ({ pathname: '/here' }) },
    'src/contexts/AuthContext.jsx': { useAuth: () => ({ user: now.user, loading: now.loading }) },
    'src/contexts/SubscriptionContext.jsx': { useSubscription: () => ({ courseSeat, hasFullCourse: () => true }) },
    'src/services/programProgress.js': {
      getProgramProgress: (...args) => { calls.push(args); return typeof now.saved === 'function' ? now.saved() : Promise.resolve(now.saved); },
      setProgramItemDone: async (...args) => { writes.push(args); return true; },
    },
    'src/hooks/useUiText.js': { default: () => ({ lang, say: sayIn(lang) }) },
    'src/utils/withTimeout.js': { withTimeout: (promise) => promise },
    ...Object.fromEntries(['Aurora', 'Button', 'Card', 'Chip', 'Reveal'].map((name) => [`src/components/ui/${name}.jsx`, { default: name }])),
  }, { deep: true });
  page.render();
  const note = () => page.nodes((n) => n.props?.['data-plan-retired'])[0];
  const boxes = () => page.nodes((n) => n.type === 'input' && n.props.type === 'checkbox');
  return { page, calls, writes, now, note, boxes };
}

for (const { level, programKey } of PHASE_PLANS) {
  const code = level.toUpperCase();
  const ids = PROGRAMS[level].allItemIds();

  test(`${code}: opened by somebody who has not started it, a short note with one button to the course`, async () => {
    const { page, calls, note, boxes } = await planPage(level);
    assert.equal(note(), undefined, 'nothing is said before the answer is there');
    assert.equal(boxes().length, 0, 'and no plan flashes up');
    assert.match(page.text(), /One moment/);
    await settle(page);
    assert.ok(note());
    assert.equal(boxes().length, 0, 'there is nothing to tick: the plan cannot be started');
    assert.match(page.text(note()), new RegExp(`^We no longer offer the 28-day plan for ${code}Please learn with the ${code} course\\.`));
    const buttons = page.nodes((n) => n.type === 'Button');
    assert.deepEqual(buttons.map((b) => page.text(b)), [`Open the ${code} course`]);
    assert.deepEqual(addresses(page), [level.startsWith('a1.') ? `/course/${level}` : `/course/edition?level=${level}`]);
    assert.deepEqual(calls.map((c) => [c[0], c[1], { ...c[2] }]), [['u1', programKey, { unknownOnError: true }]]);
  });

  test(`${code}: whoever has started it works on as before`, async () => {
    const { page, writes, note, boxes } = await planPage(level, { saved: new Set([ids[0]]) });
    await settle(page);
    assert.equal(note(), undefined);
    assert.equal(boxes().length, ids.length, 'every task of the plan');
    assert.deepEqual(boxes().filter((b) => b.props.checked).map((b) => b.props.id), [`item-${ids[0]}`], 'the saved ticks are there');
    assert.ok(page.text().includes(`1/${ids.length}`));
    boxes()[1].props.onChange(); await settle(page);
    assert.deepEqual(writes.at(-1), ['u1', programKey, ids[1], true]);
    assert.ok(page.text().includes(`2/${ids.length}`));
    // Taking back every tick does not close the plan under the learner's hands.
    boxes()[0].props.onChange(); await settle(page);
    boxes()[1].props.onChange(); await settle(page);
    assert.equal(boxes().filter((b) => b.props.checked).length, 0);
    assert.equal(boxes().length, ids.length);
    assert.equal(note(), undefined);
  });

  test(`${code}: a finished plan stays open, up to 100 %`, async () => {
    const { page, boxes } = await planPage(level, { saved: new Set(ids) });
    await settle(page);
    assert.ok(boxes().every((b) => b.props.checked));
    assert.ok(page.text().includes('100%'));
  });
}

test('a page whose ticks could not be read says so and tries again; it never says "not started"', async () => {
  for (const failed of [null, () => Promise.reject(new Error('offline'))]) {
    const { page, now, note, boxes } = await planPage('a2.1', { saved: failed });
    await settle(page);
    assert.equal(note(), undefined);
    assert.match(page.text(), /could not be loaded.*still saved in your account/);
    now.saved = new Set([a21.allItemIds()[0]]);
    page.button('Try again').props.onClick(); page.render();
    assert.match(page.text(), /One moment/);
    await settle(page);
    assert.equal(boxes().length, a21.allItemIds().length);
  }
});

test('the page waits for the account, then for the ticks of that account', async () => {
  const { page, now, calls, note, boxes } = await planPage('a1.1', { user: null, auth: { loading: true }, saved: new Set(['x']) });
  await settle(page);
  assert.equal(note(), undefined); assert.equal(calls.length, 0);
  assert.match(page.text(), /One moment/);
  Object.assign(now, { user: { id: 'u1' }, loading: false }); page.render();
  assert.equal(note(), undefined, 'signed in, ticks still on their way');
  await settle(page);
  assert.ok(boxes().length > 0);
  // Another account on the same device: its own answer, not the last one.
  Object.assign(now, { user: { id: 'u2' }, saved: new Set() }); page.render();
  assert.equal(boxes().length, 0); assert.equal(note(), undefined);
  await settle(page);
  assert.ok(note());
});

test('signed out, the note also tells how to come back to a started plan', async () => {
  const { page, note } = await planPage('a1.1', { user: null });
  await settle(page);
  assert.ok(note());
  assert.deepEqual(addresses(page), ['/course/a1.1', '/login']);
  assert.match(page.text(), /already started this plan\? Your progress is saved/);
});

test('a free seat in the courses is led into its own player', async () => {
  const { page } = await planPage('a1.2', { courseSeat: true });
  await settle(page);
  assert.deepEqual(addresses(page), ['/course/edition?focus=a1.2']);
});

test('the note is German for German readers and Arabic for Arabic readers', async () => {
  const translate = arabicTranslator('/a2-1-phase');
  for (const saved of [new Set(), null]) for (const user of [{ id: 'u1' }, null]) {
    const de = await planPage('a2.1', { lang: 'de', saved, user }); await settle(de.page);
    assert.doesNotMatch(de.page.text(), /\b(?:the|course|plan for|you|your)\b/i);
    const ar = await planPage('a2.1', { lang: 'ar', saved, user }); await settle(ar.page);
    assert.deepEqual(leftInLatin(ar.page.tree, translate), []);
  }
});

// ------------------------------------------------------------- the start page
test('start page: no plan for anybody who has not started one, in every state', async () => {
  for (const [name, state] of Object.entries(STATES)) {
    const page = await startPage(state, 'en');
    assert.deepEqual(planAddresses(page), [], name);
    assert.equal(page.nodes((n) => n.props?.['data-started-plans']).length, 0, `${name}: and no empty box`);
  }
});

test('start page: one link to each plan the learner has started, whatever else the page shows', async () => {
  const translate = arabicTranslator('/dashboard');
  for (const name of ['new learner in the trial', 'buyer of A1.1, lesson 2', 'buyer of A2.1', 'free seat in the courses', 'exam learner, telc_b1', 'history of one day']) {
    for (const { href, programKey, level } of PHASE_PLANS) {
      const page = await startPage({ ...STATES[name], startedPlans: [programKey] }, 'en');
      assert.deepEqual(planAddresses(page), [href], `${name}, ${programKey}`);
      assert.ok(page.text().includes(`Your 28-day plan`) && page.text().includes(`Go on with the ${level.toUpperCase()} plan`));
    }
  }
  const all = { ...STATES['buyer of A2.1'], startedPlans: PHASE_PLAN_KEYS };
  assert.deepEqual(planAddresses(await startPage(all, 'en')), PHASE_PLANS.map((p) => p.href));
  const box = (page) => page.nodes((n) => n.props?.['data-started-plans'])[0];
  const de = await startPage(all, 'de');
  assert.match(de.text(box(de)), /^Ihre 28-Tage-Pläne.*Weiter mit dem Plan A1\.1/);
  const ar = await startPage(all, 'ar');
  assert.deepEqual(leftInLatin(box(ar), translate), []);
  assert.deepEqual(planAddresses(await startPage({ ...all, startedPlans: null }, 'en')), [], 'not known: no link, no error');
});

test('nobody who can open A1.2, A2.1 or A2.2 lacks the whole course, so the start page never falls back to the old day path', () => {
  const now = Date.parse('2026-12-25T12:00:00Z');
  const accounts = [
    { purchases: [] }, { profile: { subscription_tier: 'premium' } },
    ...['course_a1_2', 'course_a2_1', 'course_a2_2', 'a1_complete', 'all_access'].map((product_key) => ({ purchases: [{ product_key, status: 'active', created_at: '2026-12-01T00:00:00Z' }] })),
    ...['2026-09-01T00:00:00Z', '2026-12-01T00:00:00Z'].map((start) => ({ subscription: { status: 'active', plan_type: 'monthly', subscription_start: start, subscription_end: '2027-12-01T00:00:00Z' } })),
  ];
  for (const account of accounts) for (const level of ['a1.2', 'a2.1', 'a2.2']) {
    assert.equal(Boolean(fullCourseReason(account, level, now)), Boolean(courseAccessReason(account, level, now)), `${level} ${JSON.stringify(account)}`);
  }
});

// -------------------------------------------------------- the A1 course homes
async function courseHome(level, { user = { id: 'u1' }, started = new Set(), lang = 'en' } = {}) {
  const page = await livePage('src/pages/CurriculumHomePage.jsx', {
    'react-router-dom': { Link: 'Link', useSearchParams: () => [new URLSearchParams('')] },
    '../contexts/AuthContext': { useAuth: () => ({ user }) },
    '../contexts/SubscriptionContext': { useSubscription: () => ({ profile: {}, loading: false, accountVerified: true, hasFullCourse: () => true }) },
    '../services/programProgress': { getProgramProgress: async () => new Set() },
    '../services/dashboardStats': { loadDashboardStats: async () => ({ streakForgiving: 0 }) },
    '../services/reviewService.js': { fetchReviewCounts: async () => ({ total: 0, due: 0 }) },
    '../services/checkpointService.js': { reconcileCheckpoints: async () => [] },
    '../lib/course/levelTestReconcile.js': { onlyFinalTestOpen: () => false, reconcileLevelTest: async () => false },
    '../lib/course/localProgress.js': { hasLocalProgress: () => false, localDoneIds: () => new Set(), mergeLocalProgress: async () => {} },
    '../lib/course/syncOutbox.js': { flushOutbox: async () => {} },
    '../lib/course/checkShown.js': { checksShown: () => new Set() },
    '../lib/lesson/runState.js': { latestRun: () => null },
    '../lib/lesson/strings.js': { useLessonLang: () => [lang, () => {}] },
    '../hooks/useScreenTitle.js': { useScreenTitle() {} },
    '../config/lemonsqueezy.js': { LEMONSQUEEZY_CONFIG: { levelCourses: {} } },
    '../lib/buyIntent.js': { setBuyIntent() {} }, '../lib/lockDoor.js': { levelLockSignupHref: () => '/signup' },
    '../lib/returnPath.js': { clearReturnPath() {}, setReturnPath() {} },
  }, { globals: { window: { addEventListener() {}, removeEventListener() {} } }, props: { curriculum: curriculumFor(level) } });
  await settle(page.render());
  const line = page.nodes((n) => n.type === 'StartedPlanLinks')[0];
  if (!line) return null;
  return settle((await livePage('src/components/course/StartedPlanLinks.jsx', {
    'react-router-dom': { Link: 'Link' },
    '../../services/programProgress': { startedPrograms: async () => started },
    '../../hooks/useUiText.js': { default: () => ({ lang, say: sayIn(lang) }) },
  }, { props: line.props })).render());
}

test('course home of A1.1 and A1.2: only the plan of this level, only for whoever has started it', async () => {
  assert.equal(await courseHome('a1.1', { user: null }), null, 'a visitor is asked nothing');
  for (const level of ['a1.1', 'a1.2']) {
    assert.equal((await courseHome(level)).text(), '', `${level}: nothing for a learner of the course`);
    assert.equal((await courseHome(level, { started: null })).text(), '', `${level}: nothing when it is not known`);
    const both = await courseHome(level, { started: new Set(PHASE_PLAN_KEYS) });
    assert.deepEqual(planAddresses(both), [`/${level.replace('.', '-')}-phase`]);
  }
});

// ------------------------------------------------------- the practice tests
async function hub({ started = new Set(), full = () => false } = {}) {
  const page = await livePage('src/pages/Modelltest/ModelltestHub.jsx', {
    'react-router-dom': { Link: 'Link' },
    '../../contexts/AuthContext': { useAuth: () => ({ user: { id: 'u1' } }) },
    '../../contexts/SubscriptionContext': { useSubscription: () => ({ hasFullCourse: full, courseSeat: false }) },
    '../../data/mockExams': { MOCK_EXAMS }, '../../data/courseTests': courseTests,
    '../../services/programProgress': { startedPrograms: async (...args) => { assert.deepEqual([args[0], [...args[1]]], ['u1', [...PHASE_PLAN_KEYS]]); return started; } },
  });
  page.render();
  return page;
}

test('practice tests: under each course test the course of its level, and the plan only if started', async () => {
  const levels = courseTests.COURSE_TESTS.map((ct) => ct.level);
  assert.deepEqual(levels, PHASE_PLANS.map((p) => p.level));
  const courses = (page) => page.nodes((n) => /^Zum Kurs A/.test(page.text(n)) && (n.props.to || n.props.href)).map((n) => n.props.to || n.props.href);

  const fresh = await hub();
  const before = courses(fresh);
  assert.deepEqual(before, ['/course/a1.1', '/course/a1.2', '/courses/a2-1/', '/courses/a2-2/']);
  await settle(fresh);
  assert.deepEqual(planAddresses(fresh), []);
  assert.doesNotMatch(fresh.text(), /28-Tage-Plan/);

  const owner = await settle(await hub({ full: () => true, started: new Set(['a21_phase']) }));
  assert.deepEqual(courses(owner), ['/course/a1.1', '/course/a1.2', '/course/edition?level=a2.1', '/course/edition?level=a2.2']);
  assert.deepEqual(planAddresses(owner), ['/a2-1-phase']);

  const starter = await hub({ started: new Set(PHASE_PLAN_KEYS) });
  await settle(starter);
  assert.deepEqual(courses(starter), before, 'the link to the course does not change when the answer arrives');
  assert.deepEqual(planAddresses(starter), PHASE_PLANS.map((p) => p.href));
  assert.deepEqual(planAddresses(await settle(await hub({ started: null }))), [], 'not known: the course alone');

  const translate = arabicTranslator('/modelltest');
  for (const text of [...levels.map((l) => `Zum Kurs ${l.toUpperCase()}`), 'Zum 28-Tage-Plan', 'Nächster Schritt: A2.2 — die zweite Hälfte von A2.', 'Weiter mit dem Kurs A1.2', 'Weiter mit dem Kurs A2.2']) {
    assert.match(translate(text), /^[^a-zäöü]*[ء-ي][^a-zäöü]*$/, text);
  }
});

test('the result of the A2.1 test leads to the A2.2 course', () => {
  const source = read('src/pages/Modelltest/ModelltestResult.jsx');
  const block = source.slice(source.indexOf('const COURSE_NEXT = {'), source.indexOf('const courseNext'));
  assert.match(block, /'a2\.1': \{[^}]*primary: \{ level: 'a2\.2'/);
  assert.doesNotMatch(block, /-phase|28-Tage/);
});

test('a link to a course: the course itself where it opens, else the page that describes it', () => {
  const none = { hasFullCourse: () => false }; const all = { hasFullCourse: () => true };
  assert.deepEqual(courseLink('a1.1', none), { to: '/course/a1.1' });
  assert.deepEqual(courseLink('a1.2', all), { to: '/course/a1.2' });
  assert.deepEqual(courseLink('a2.1', none), { href: '/courses/a2-1/' });
  assert.deepEqual(courseLink('a2.2', all), { href: '/course/edition?level=a2.2' });
  assert.deepEqual(courseLink('a2.2', { ...none, courseSeat: true }), { href: '/course/edition?focus=a2.2' });
});
