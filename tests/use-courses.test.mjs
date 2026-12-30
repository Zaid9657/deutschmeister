// Using a course, as a learner sees it (site check of 2026-12-25, use.md):
// the higher courses keep the two choices of the device and nothing else moves,
// the start page says a place and a number only when the server gave them, a
// lock always says what opens it, and /level/<level> is a library.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fakeClock, livePage } from './helpers/liveHooks.mjs';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { arabicTranslator, leftInLatin } from './helpers/arabicUi.mjs';
import { curriculumFor, curriculumPath } from '../src/data/curricula/index.js';
import { A11_META } from '../src/data/curricula/a11.meta.js';
import { outlines } from '../src/data/courseOutlines.js';
import { bookmark, editionStore } from '../src/lib/course/edition.js';
import { ARABIC_HELP_KEY, HELP_BY_SITE_KEY, lessonStartLang, withDeviceChoices } from '../src/lib/course/deviceChoices.js';
import { editionAction, editionProgress } from '../src/lib/course/editionProgress.js';
import { dashboardPath } from '../src/lib/dashboardPath.js';
import { LESSON_LANG_KEY } from '../src/lib/lesson/lessonLang.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const translate = arabicTranslator('/course/a1.1');
const inArabic = (tree, what) => assert.deepEqual(leftInLatin(tree, translate).filter((text) => !/aufstehen/.test(text)), [], `${what}: these stay in English on the Arabic page`);
const words = (lang) => ({ default: () => ({ lang, say: (en, de) => (lang === 'de' ? de : en) }) });
const HIGHER = ['a2.1', 'a2.2', 'b1.1', 'b1.2', 'b2.1', 'b2.2'];

/** The device's storage; a phone that refuses storage throws, as Safari does. */
function device(values = {}, { refuses = false } = {}) {
  const map = new Map(Object.entries(values));
  const no = () => { throw new Error('refused'); };
  globalThis.window = { localStorage: refuses ? { getItem: no, setItem: no, removeItem: no } : {
    getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k),
  } };
  globalThis.localStorage = globalThis.window.localStorage;
  return map;
}
const cleanUp = () => { delete globalThis.window; delete globalThis.localStorage; };

// ------------------------------------------------- the choices of the device
test('language and Arabic help stay on the device, and places and finished units go to the server exactly as before', (t) => {
  t.after(cleanUp);
  const phone = device();
  const place = '/learn/b12/03/b';
  const run = 'dm_lesson_run:dm-journey-v1-b1.2:b12-03b';
  const position = JSON.stringify({ v: 1, savedAt: 5, stageKey: 'read', stageIndex: 2, itemIndex: 1, attempt: 0, answers: ['private text'] });
  const work = (store) => {
    store.setItem('recent', place);
    store.setItem('pilot-recap-b12-03b', '1');
    store.setItem(run, position);
    store.setItem('my-draft', 'a private sentence');
    store.removeItem('dm-journey-v1-check-b12');
  };
  const plain = []; const wrapped = [];
  const saved = { recent: '/learn/b12/01/a', 'dm-journey-v1-check-b12': 'yes' };
  work(editionStore({ ...saved }, (k, v) => plain.push([k, v])));
  const store = withDeviceChoices(editionStore({ ...saved }, (k, v) => wrapped.push([k, v])), { siteLang: 'ar', accountId: 'learner' });
  store.setItem(LESSON_LANG_KEY, 'de');
  store.setItem(ARABIC_HELP_KEY, '0');
  work(store);
  store.removeItem(ARABIC_HELP_KEY);
  assert.deepEqual(wrapped, plain, 'the store reports the same changes with and without the choices');
  assert.equal(store.getItem('recent'), place);
  assert.equal(store.length, 4, 'and holds the same entries: place, unit, run, draft');
  assert.equal(bookmark(LESSON_LANG_KEY, 'de'), undefined, 'the server is never sent the language');
  assert.equal(bookmark(ARABIC_HELP_KEY, '1'), undefined, 'nor the help');
  assert.equal(phone.get(LESSON_LANG_KEY), 'de');
  assert.ok([...phone.keys()].every((k) => [LESSON_LANG_KEY, ARABIC_HELP_KEY, HELP_BY_SITE_KEY].includes(k)), 'no place, unit or draft is written to the device');
});

test('the choices are there again at the next visit, for the lesson that reads the store and for the help that reads the device', (t) => {
  t.after(cleanUp);
  const phone = device();
  const heard = [];
  withDeviceChoices(editionStore({}, () => {}), { onChoice: (...c) => heard.push(c) }).setItem(LESSON_LANG_KEY, 'de');
  assert.deepEqual(heard, [[LESSON_LANG_KEY, 'de']], 'the words around the lesson hear the change');
  const next = withDeviceChoices(editionStore({}, () => {}), { siteLang: 'en' });
  assert.equal(next.getItem(LESSON_LANG_KEY), 'de');
  next.setItem(ARABIC_HELP_KEY, '1');
  assert.equal(phone.get(ARABIC_HELP_KEY), '1', 'the help rows ask localStorage themselves');
  next.setItem(LESSON_LANG_KEY, 'fr');
  assert.equal(next.getItem(LESSON_LANG_KEY), 'de', 'an unknown value changes nothing');
  assert.equal(lessonStartLang('en'), 'de');
  phone.clear();
  assert.equal(lessonStartLang('de'), 'de', 'the German website opens a lesson in German');
  assert.equal(lessonStartLang('en'), 'en');
  assert.equal(lessonStartLang('ar'), 'en');
});

test('a stale help preference grants no opt-in to another account, guest, language or visit', (t) => {
  t.after(cleanUp);
  const mount = (siteLang, accountId) => withDeviceChoices(editionStore({}, () => assert.fail('device only')), { siteLang, accountId });
  for (const siteLang of ['en', 'de', 'ar']) {
    const phone = device({ [ARABIC_HELP_KEY]: '1' });
    const guest = mount(siteLang);
    assert.equal(guest.getItem(ARABIC_HELP_KEY), '0');
    assert.equal(phone.get(ARABIC_HELP_KEY), '0');
    guest.setItem(ARABIC_HELP_KEY, '1');
    assert.equal(guest.getItem(ARABIC_HELP_KEY), '1');
    assert.equal(mount(siteLang, 'one').getItem(ARABIC_HELP_KEY), siteLang === 'ar' ? '1' : '0');
  }
  const phone = device();
  const english = mount('en', 'one');
  english.setItem(ARABIC_HELP_KEY, '1');
  assert.equal(mount('en', 'two').getItem(ARABIC_HELP_KEY), '0');
  mount('en', 'two').setItem(ARABIC_HELP_KEY, '1');
  assert.equal(mount('de', 'two').getItem(ARABIC_HELP_KEY), '0');
  const arabic = mount('ar', 'two');
  assert.equal(arabic.getItem(ARABIC_HELP_KEY), '1');
  arabic.setItem(ARABIC_HELP_KEY, '0');
  assert.equal(mount('ar', 'two').getItem(ARABIC_HELP_KEY), '0');
  device(Object.fromEntries(phone));
  assert.equal(mount('ar', 'two').getItem(ARABIC_HELP_KEY), '0', 'explicit off survives reload');
  mount('en', 'two').setItem(ARABIC_HELP_KEY, '1');
  device({ [ARABIC_HELP_KEY]: '1' });
  assert.equal(mount('en', 'two').getItem(ARABIC_HELP_KEY), '0', 'a new visit needs opt-in');
});

test('a language change updates only the native help switch and respects a manual off', async t => {
  const { syncHelpLanguage } = await import('../src/lib/course/helpSwitch.js');
  t.after(cleanUp);
  const phone = device();
  const store = withDeviceChoices(editionStore({}, () => assert.fail('no progress change')), { siteLang: 'ar', accountId: 'one' });
  let pressed = true;
  const chip = {
    dataset: { arHelpChip: 'true' }, getAttribute: () => String(pressed),
    click() { pressed = !pressed; store.setItem(ARABIC_HELP_KEY, pressed ? '1' : '0'); },
  };
  const root = { querySelectorAll: () => [{ textContent: 'Listen', click: () => assert.fail() }, chip] };
  for (const lang of ['en', 'ar', 'de', 'ar']) {
    syncHelpLanguage(root, lang, store);
    assert.equal(pressed, lang === 'ar');
    assert.equal(phone.get(ARABIC_HELP_KEY), pressed ? '1' : '0');
  }
  chip.click();
  syncHelpLanguage(root, 'en', store);
  syncHelpLanguage(root, 'ar', store);
  assert.equal(pressed, false);
});

test('a device that refuses storage keeps both choices for the visit', (t) => {
  t.after(cleanUp);
  device({}, { refuses: true });
  const store = withDeviceChoices(editionStore({}, () => assert.fail('nothing is sent')), { siteLang: 'ar', accountId: 'learner' });
  assert.equal(store.getItem(ARABIC_HELP_KEY), '1');
  store.setItem(LESSON_LANG_KEY, 'de');
  store.setItem(ARABIC_HELP_KEY, '0');
  assert.deepEqual([store.getItem(LESSON_LANG_KEY), store.getItem(ARABIC_HELP_KEY)], ['de', '0']);
});

// ------------------------------------------------------ the player's frame
/** The page as arabic.js walks it: the site's own visit(), run on a few plain nodes. */
function walkInArabic(root) {
  const script = read('astro-site/arabic.js');
  const start = script.indexOf('  function visit(');
  const visit = script.slice(start, script.indexOf('\n  }\n', start) + 4);
  const named = (name) => script.match(new RegExp(`^  const ${name} = .*$`, 'm'))[0];
  const context = vm.createContext({ root, question() {}, pages: new Set(), location: { pathname: '/dashboard', origin: 'https://example.invalid' }, translate });
  vm.runInContext(`${named('skip')}\n${named('lesson')}\n${visit}\nvisit(root);`, context);
}
const el = (attrs, ...kids) => {
  const node = { nodeType: 1, attrs, parentElement: null, childNodes: [],
    has: (part) => { const m = part.match(/^\[([\w-]+)(?:=(\w+))?\]$/); return !!m && m[1] in attrs && (!m[2] || attrs[m[1]] === m[2]); },
    matches: (list) => list.split(',').some((part) => node.has(part)),
    closest: (list) => { for (let at = node; at; at = at.parentElement) if (at.matches(list)) return at; return null; },
    hasAttribute: (k) => k in attrs, getAttribute: (k) => attrs[k], setAttribute: (k, v) => { attrs[k] = v; },
    get textContent() { return node.childNodes.map((x) => x.textContent).join(''); } };
  node.childNodes = kids.map((kid) => (typeof kid === 'string' ? { nodeType: 3, data: kid, get textContent() { return this.data; } } : kid));
  node.childNodes.forEach((kid, i) => { kid.parentElement = node; kid.previousSibling = node.childNodes[i - 1] ?? null; kid.nextSibling = node.childNodes[i + 1] ?? null; });
  return node;
};

test('the Arabic word list never touches a lesson, and "About 32 min" is whole everywhere else', () => {
  const inside = () => el({ title: 'Back' }, el({}, 'About ', '32', ' min'), el({}, 'Vocabulary'));
  const lesson = el({ 'data-course-player': '' }, inside());
  walkInArabic(el({}, lesson));
  walkInArabic(lesson.childNodes[0]);
  walkInArabic(lesson.childNodes[0].childNodes[1].childNodes[0]);
  assert.equal(lesson.textContent, 'About 32 minVocabulary', 'not from the page, not from a part that changed later');
  assert.equal(lesson.childNodes[0].attrs.title, 'Back');
  const page = el({}, inside(), el({}, 'About'));
  walkInArabic(page);
  const [time, vocabulary] = page.childNodes[0].childNodes;
  assert.match(time.textContent, /^نحو 32/, 'an estimate, not the page about the website');
  assert.doesNotMatch(page.textContent, /[a-z]{3}/i);
  assert.equal(vocabulary.textContent, translate('Vocabulary'));
  assert.equal(page.childNodes[1].textContent, translate('About'));
  assert.notEqual(translate('About'), 'نحو');
  assert.match(read('src/pages/EditionPage.jsx'), /<div ref=\{node\} hidden=\{!!status\} dir="ltr" lang=\{lessonLang\} data-course-player="" \/>/);
});

async function player({ lang = 'en', refuse, owns = false, saved = {} } = {}) {
  const asked = []; let store; let loggedOut = 0;
  device();
  const win = { ...globalThis.window, location: { search: '?level=b1.2', hash: '' }, addEventListener() {}, removeEventListener() {} };
  const page = await livePage('src/pages/EditionPage.jsx', {
    '../contexts/AuthContext': { useAuth: () => ({ user: { id: 'u1', email: 'learner@example.invalid' }, signOut: () => { loggedOut += 1; } }) },
    '../contexts/SubscriptionContext': { useSubscription: () => ({ loading: false, billingVerified: true, hasFullCourse: () => owns }) },
    '../lib/course/edition': { courseFolder: () => '/lesson-files/b12/', bookmark, editionStore,
      editionRequest: async (id, op, changes) => { asked.push([op, changes ?? null]); if (refuse) throw Object.assign(new Error('no'), { status: refuse }); return saved; } },
    '../hooks/useUiText.js': words(lang),
    '../components/SEO': { default: 'SEO' },
  }, { globals: {
    window: win, queueMicrotask, setInterval: () => 1, clearInterval() {},
    document: { addEventListener() {}, removeEventListener() {}, head: { appendChild(el) { store = win.__dmEdition; Promise.resolve().then(() => el.onload()); } }, createElement: () => ({ remove() {} }) },
  } });
  page.render(); for (let i = 0; i < 4; i += 1) await page.settle();
  return { page, asked, store: () => store, loggedOut: () => loggedOut };
}

test('an account without the course gets a page that helps: the course, another email, help', async (t) => {
  t.after(cleanUp);
  for (const [lang, title, see, again, help] of [
    ['en', 'This account has no B1.2 course.', 'See the B1.2 course', 'Bought with another email? Log in again', 'Help'],
    ['de', 'Zu diesem Konto gehört kein Kurs B1.2.', 'Kurs B1.2 ansehen', 'Mit anderer E-Mail gekauft? Neu anmelden', 'Hilfe'],
    ['ar', 'This account has no B1.2 course.', 'See the B1.2 course', 'Bought with another email? Log in again', 'Help'],
  ]) {
    const { page, asked, loggedOut } = await player({ lang, refuse: 403 });
    const box = page.nodes((n) => n.props?.['data-no-course'])[0];
    assert.equal(box.props['data-no-course'], 'none');
    assert.equal(page.text(page.nodes((n) => n.type === 'h1')[0]), title);
    assert.ok(page.text().includes('learner@example.invalid'), 'the learner sees which account this is');
    const door = page.nodes((n) => n.props?.href && page.text(n) === see)[0];
    assert.equal(door.props.href, '/courses/b1-2/');
    assert.equal(page.nodes((n) => n.type === 'a' && page.text(n) === help)[0].props.href, '/support');
    page.button(again).props.onClick();
    assert.equal(loggedOut(), 1);
    assert.deepEqual(asked, [['open', null]], 'and nothing was saved');
    if (lang === 'ar') inArabic(page.tree, 'no course');
  }
});

test('a buyer whose course is refused is never told that there is no course, and a lost connection is called a connection', async (t) => {
  t.after(cleanUp);
  const closed = await player({ refuse: 403, owns: true });
  assert.equal(closed.page.nodes((n) => n.props?.['data-no-course'])[0].props['data-no-course'], 'closed');
  assert.match(closed.page.text(), /We can’t open your B1\.2 course right now\./);
  assert.doesNotMatch(closed.page.text(), /has no|See the/);
  inArabic(closed.page.tree, 'refused for an owner');
  const offline = await player({ refuse: 500, owns: true });
  assert.equal(offline.page.nodes((n) => n.props?.['data-no-course']).length, 0);
  assert.match(offline.page.text(), /Check your connection/);
  inArabic(offline.page.tree, 'no connection');
});

// ---------------------------------------- the start page and the higher courses
test('place and number come from the saved record alone, and odd or missing data shows none', () => {
  const units = outlines['b1.2'].units;
  const recap = (...ids) => Object.fromEntries(ids.map((id) => [`pilot-recap-b12-${id}`, '1']));
  const say = (en) => en; const german = (en, de) => de;
  for (const nothing of [null, undefined, [], 'x', true, 7]) assert.equal(editionProgress('b1.2', nothing), null);
  assert.equal(editionProgress('a1.1', {}), null, 'A1 keeps its progress elsewhere');
  assert.equal(editionAction('b1.2', null, say), 'Open B1.2', 'not known: nothing is claimed');
  assert.equal(editionAction('b1.2', null, german), 'B1.2 öffnen');
  const first = editionProgress('b1.2', {});
  assert.deepEqual(first, { place: null, started: false, finished: null, total: units });
  assert.equal(editionAction('b1.2', first, say), 'Start B1.2');
  assert.equal(editionAction('b1.2', first, german), 'B1.2 beginnen');
  const going = editionProgress('b1.2', { recent: '/learn/b12/01/a', ...recap('01', '02', '03b') });
  assert.deepEqual(going, { place: '01A', started: true, finished: 3, total: units });
  assert.equal(editionAction('b1.2', going, say), 'Continue: unit 01A');
  assert.equal(editionAction('b1.2', going, german), 'Weiter: Einheit 01A');
  // The plan page, a checkpoint or the final test is a place, but no unit.
  for (const recent of ['/learn/b12/00/plan', '/learn/b12/03/checkpoint']) {
    const at = editionProgress('b1.2', { recent });
    assert.equal(at.place, null); assert.equal(at.finished, null);
    assert.equal(editionAction('b1.2', at, say), 'Continue B1.2');
  }
  // Another level, another value, another key: not counted.
  const other = editionProgress('b1.2', { recent: '/learn/a21/01/a', 'pilot-recap-a21-01': '1', 'pilot-recap-b12-01': '0', 'pilot-recap-b12-13': '1', 'pilot-recap-b12-01-x': '1' });
  assert.equal(other.place, null); assert.equal(other.finished, null);
  // One record for all levels: work we cannot name is not "you have not started".
  assert.equal(editionProgress('b1.2', { 'dm-journey-v1-check-x': 'yes' }, true).started, null);
  // More marks than units is a fault of the record, never "40 of 37".
  const all = Array.from({ length: 12 }, (_, i) => ['', 'b', 'c', 'd'].map((x) => String(i + 1).padStart(2, '0') + x)).flat();
  assert.ok(all.length > units);
  assert.equal(editionProgress('b1.2', recap(...all)).finished, null);
  for (const level of HIGHER) assert.equal(editionProgress(level, {}).total, outlines[level].units);
});

async function startPage(answer, { buys = ['course_b1_2'], pass = 0 } = {}) {
  const clock = fakeClock(); const asked = [];
  const me = { purchases: buys.map((product_key) => ({ product_key, status: 'active' })), profile: { current_level: 'b1' }, billingVerified: true, courseSeat: false,
    subscription: null, hasLevelAccess: () => true, hasFullCourse: (level) => buys.includes(`course_${level.replace('.', '_')}`), hasAccess: false, isInFreeTrial: () => false, getTrialDaysRemaining: () => 0, hasActiveSubscription: () => false };
  const page = await livePage('src/pages/DashboardPage.jsx', {
    'react-router-dom': { Link: 'Link' }, '../hooks/useUiText.js': words('en'),
    '../contexts/AuthContext': { useAuth: () => ({ user: { id: 'learner', user_metadata: {} } }) },
    '../contexts/ProgressContext': { useProgress: () => ({ progress: {}, loading: false }) },
    '../contexts/SubscriptionContext': { useSubscription: () => me },
    '../lib/lesson/runState.js': { readRun: () => null }, '../lib/analytics': { track() {} },
    '../lib/course/edition': { editionRequest: (...args) => { asked.push(args); return answer(); } },
    '../services/dashboardStats': { DAILY_GOAL_TARGET: 1, loadDashboardStats: async () => ({ lessonActivity: false, streakForgiving: 0, activitiesToday: 0, speakingSessions: 0, xrayChecks: 0 }) },
    '../services/programProgress': { getProgramProgress: async () => new Set() },
    '../services/examActivity': { fetchExamActivity: async () => false }, '../services/examService': { listAttempts: async () => [] },
    '../services/nextWritingTask.js': { fetchNextWritingTask: async () => null },
    '../services/reviewService.js': { fetchReviewCounts: async () => ({ total: 0, due: 0 }) },
    '../utils/withTimeout.js': { withTimeout: (promise) => promise },
    '../utils/safeStorage.js': { safeGetJSON: () => null, safeSetJSON() {}, safeRemove() {}, safeGet: () => null, safeSet() {} },
  }, { globals: { window: { addEventListener() {}, removeEventListener() {}, location: { search: '' } }, document: { addEventListener() {}, removeEventListener() {} }, ...clock.globals } });
  page.render(); for (let i = 0; i < 6; i += 1) await page.settle();
  if (pass) await clock.pass(pass, page.settle);
  return { asked, page, place: () => page.nodes((n) => n.type === 'CourseLibrary')[0]?.props.place };
}
test('the start page asks the server once for the place, saves nothing, and goes on without an answer', async () => {
  const known = await startPage(async () => ({ recent: '/learn/b12/02/b', 'pilot-recap-b12-01': '1' }));
  assert.deepEqual(known.asked, [['learner', 'open', null, false, 'b1.2']], 'one read of the course on the page, no save');
  assert.deepEqual(known.place(), { place: '02B', started: true, finished: 1, total: outlines['b1.2'].units });
  const down = await startPage(async () => { throw new Error('offline'); });
  assert.equal(down.place(), null, 'no answer: no place and no number');
  let late; const slow = await startPage(() => new Promise((done) => { late = done; }), { pass: 1000 });
  assert.equal(slow.place(), undefined, 'the page waits a moment');
  const goesOn = await startPage(() => new Promise((done) => { late = done; }), { pass: 1300 });
  assert.equal(goesOn.place(), null, 'then it opens without the place');
  late({ recent: '/learn/b12/01/a' }); await goesOn.page.settle();
  assert.equal(goesOn.place().place, '01A', 'and learns it when the answer comes');
  const a1 = await startPage(async () => assert.fail('never asked'), { buys: ['course_a1_1'] });
  assert.deepEqual(a1.asked, [], 'A1 has its progress in the account already');
  assert.doesNotMatch(read('src/lib/course/editionProgress.js'), /setItem|editionRequest\(|fetch\(|supabase/);
});

async function shelf(props, lang = 'en') {
  const page = await livePage('src/components/dashboard/CourseLibrary.jsx', { '../../hooks/useUiText.js': words(lang) }, {
    props: { library: { level: 'b1.2', levels: ['a2.1', 'b1.2'], edition: true }, courseSeat: false, onSelect() {}, primary: { kind: 'lesson', label: '', target: {} }, ...props },
  });
  return page.render();
}
test('the course on the start page: German for German learners, the real number, and correct Arabic', async () => {
  const place = { place: '01A', started: true, finished: 3, total: 37 };
  const de = await shelf({ place }, 'de');
  for (const part of ['Meine Kurse', 'Alle Kurse →', 'Weiter: Einheit 01A', '3 von 37 Einheiten fertig', '12 Kapitel · 37 Einheiten', 'Ganzer Kurs']) assert.ok(de.text().includes(part), part);
  assert.doesNotMatch(de.text(), /My courses|All courses|Open B1\.2|units finished|chapters/);
  const en = await shelf({ place });
  assert.ok(en.text().includes('3 of 37 units finished'));
  for (const unknown of [null, { place: null, started: true, finished: null, total: 37 }]) {
    const page = await shelf({ place: unknown });
    assert.equal(page.nodes((n) => n.props?.['data-units-finished']).length, 0);
    assert.doesNotMatch(page.text(), /finished|0 of/);
  }
  assert.equal(translate('12 chapters · 37 units'), '12 فصلًا · 37 وحدة');
  assert.equal(translate('Continue B1.2 →'), 'متابعة B1.2 ←', 'the arrow points where an Arabic page goes on');
  for (const level of HIGHER) for (const verb of ['Open', 'Start', 'Continue']) assert.match(translate(`${verb} ${level.toUpperCase()}`), /[ء-ي]/);
  for (const text of ['Continue: unit 01A', '3 of 37 units finished', 'My courses', 'Your German courses', 'More practice for A1.1', 'Library']) assert.match(translate(text), /^[^a-z]*$/, text);
});

// -------------------------------------------------------------------- locks
const LEVEL = 'a1.1';
const steps = (n) => new Set(curriculumPath(curriculumFor(LEVEL)).slice(0, n).map((node) => node.id));
async function courseHome({ done = new Set(), user = null, full = false, lang = 'en', loading = false } = {}) {
  const page = await livePage('src/pages/CurriculumHomePage.jsx', {
    'react-router-dom': { Link: 'Link', useSearchParams: () => [new URLSearchParams('')] },
    '../contexts/AuthContext': { useAuth: () => ({ user }) },
    '../contexts/SubscriptionContext': { useSubscription: () => ({ profile: {}, loading, accountVerified: true, hasFullCourse: () => full }) },
    '../services/programProgress': { getProgramProgress: async () => done },
    '../services/dashboardStats': { loadDashboardStats: async () => ({ streakForgiving: 0 }) },
    '../services/reviewService.js': { fetchReviewCounts: async () => ({ total: 0, due: 0 }) },
    '../services/checkpointService.js': { reconcileCheckpoints: async () => [] },
    '../lib/course/levelTestReconcile.js': { onlyFinalTestOpen: () => false, reconcileLevelTest: async () => false },
    '../lib/course/localProgress.js': { hasLocalProgress: () => done.size > 0, localDoneIds: () => done, mergeLocalProgress: async () => {} },
    '../lib/course/syncOutbox.js': { flushOutbox: async () => {} },
    '../lib/course/checkShown.js': { checksShown: () => new Set() },
    '../lib/lesson/runState.js': { latestRun: () => null },
    '../lib/lesson/strings.js': { useLessonLang: () => [lang, () => {}] },
    '../hooks/useScreenTitle.js': { useScreenTitle() {} },
    '../config/lemonsqueezy.js': { LEMONSQUEEZY_CONFIG: { levelCourses: { course_a1_1: { variantId: 'x' } } } },
    '../lib/buyIntent.js': { setBuyIntent() {} }, '../lib/lockDoor.js': { levelLockSignupHref: () => '/signup' },
    '../lib/returnPath.js': { clearReturnPath() {}, setReturnPath() {} },
  }, { globals: { window: { addEventListener() {}, removeEventListener() {} } }, props: { curriculum: curriculumFor(LEVEL) } });
  page.render(); for (let i = 0; i < 8; i += 1) await page.settle();
  return page;
}
const LOCKED = /Part of the full A1\.1 course|Teil des ganzen Kurses A1\.1/;
const lockedLinks = (page) => page.nodes((n) => n.type === 'Link' && LOCKED.test(page.text(n)));
const later = (page) => page.nodes((n) => n.type === 'button' && 'aria-expanded' in n.props && n.props.onClick && /rounded-full/.test(n.props.className));
const inPath = curriculumPath(curriculumFor(LEVEL)).length;

test('not bought: every locked step is a link to its own page, which says what opens it', async () => {
  for (const [who, lang, name] of [[{}, 'en', 'Part of the full A1.1 course'], [{ user: { id: 'u' }, done: steps(1) }, 'de', 'Teil des ganzen Kurses A1.1']]) {
    const page = await courseHome({ ...who, lang });
    const locks = lockedLinks(page);
    assert.equal(locks.length, inPath - 1, 'all but the free lesson');
    assert.ok(locks.every((n) => page.text(n).endsWith(name)));
    assert.ok(locks.some((n) => n.props.to === '/course/a1.1/l/5'));
    assert.ok(locks.every((n) => /^\/course\/a1\.1\/(l|checkpoint)\/\d+$|^\/modelltest\//.test(n.props.to)), 'the address of the step itself');
    assert.equal(later(page).length, 0, 'and no question to someone who cannot open it');
    if (lang === 'en') inArabic(page.tree, 'course page, visitor');
  }
  assert.match(read('src/components/LevelSubscriptionGuard.jsx'), /hasFullCourse/, 'the guard of that page still decides');
});

test('bought: no lock is shown, and a step further on asks one calm question', async () => {
  const page = await courseHome({ user: { id: 'u' }, full: true, done: steps(1) });
  assert.equal(lockedLinks(page).length, 0);
  assert.equal(page.nodes((n) => n.type === 'Lock').length, 0);
  const doors = later(page);
  assert.equal(doors.length, inPath - 2, 'all but the finished and the next step');
  const five = doors.find((n) => page.text(n).includes('Im Klassenzimmer'));
  assert.equal(five.props['aria-expanded'], false);
  five.props.onClick(); await page.settle();
  assert.ok(page.text().includes('We suggest lesson 2 first. Open this one anyway?'));
  const [first] = page.nodes((n) => n.props?.to === '/course/a1.1/l/2' && page.text(n) === 'Go to lesson 2');
  const [anyway] = page.nodes((n) => n.props?.to === '/course/a1.1/l/5' && page.text(n) === 'Open anyway');
  assert.ok(first && anyway, 'both answers are ordinary links');
  inArabic(page.tree, 'the question');
  const german = await courseHome({ user: { id: 'u' }, full: true, done: steps(1), lang: 'de' });
  later(german).find((n) => german.text(n).includes('Im Klassenzimmer')).props.onClick(); await german.settle();
  assert.ok(german.text().includes('Wir empfehlen zuerst Lektion 2. Trotzdem öffnen?'));
  assert.ok(german.nodes((n) => n.props?.to === '/course/a1.1/l/5' && german.text(n) === 'Trotzdem öffnen').length);
});

test('while the account is still being read, no step claims to be locked or open', async () => {
  const page = await courseHome({ user: { id: 'u' }, loading: true });
  assert.equal(lockedLinks(page).length, 0);
  assert.equal(later(page).length, 0);
});

test('locked rows of the start page lead to the page of the step, and nothing else opens', async () => {
  const closed = dashboardPath(LEVEL, steps(1), false);
  const row = closed.visible.find((n) => n.locked);
  assert.equal(row.href, null, 'the row itself opens nothing');
  assert.equal(row.lockedHref, '/course/a1.1/l/2');
  assert.ok(dashboardPath(LEVEL, steps(1), true).visible.every((n) => !n.locked && n.lockedHref === null));
  const page = await livePage('src/components/dashboard/CoursePath.jsx', { 'react-router-dom': { Link: 'Link' }, '../../hooks/useUiText.js': words('en') }, { props: { level: LEVEL, path: closed, heading: '', linkClass: '' } });
  page.render();
  const link = page.nodes((n) => n.type === 'Link' && n.props.to === '/course/a1.1/l/2')[0];
  assert.match(page.text(link), /Part of the full A1\.1 course/);
});

// ------------------------------------------------- the explanations, the library
test('the closed box of the course page is all in Arabic and has no label under 12 px', async () => {
  const { default: Welcome } = await loadJsxModule('src/components/course/CourseWelcome.jsx', {
    'lucide-react': {}, '../ui/Card.jsx': { default: 'Card' }, '../ui/Reveal.jsx': { default: 'Reveal' }, './CourseOutcomes.jsx': { default: 'CourseOutcomes' },
    '../illustrations/CharacterAvatar.jsx': { default: 'Avatar' }, '../../lib/lesson/strings.js': { useLessonLang: () => ['en'] },
  });
  const left = leftInLatin(Welcome({ curriculum: curriculumFor(LEVEL), meta: A11_META }), translate);
  const names = new Set(A11_META.characters.map((one) => one.name));
  assert.deepEqual(left.filter((x) => !names.has(x) && !/„Hallo“|Bürgerbüro/.test(x)), []);
  for (const file of ['src/pages/CurriculumHomePage.jsx', 'src/components/course/CourseWelcome.jsx', 'src/components/course/CourseOutcomes.jsx', 'src/components/lesson/LangToggle.jsx']) {
    for (const [, size] of read(file).matchAll(/text-\[([\d.]+)rem\]/g)) assert.ok(Number(size) * 16 >= 12, `${file}: ${size}rem is under 12 px`);
  }
});

test('/level/<level> is a library: no percentage, no plan, one way to the course', () => {
  const page = read('src/pages/LevelPage.jsx');
  assert.match(page, /say\(`\$\{displayLevel\} library: extra practice`, `Bibliothek \$\{displayLevel\}: zusätzlich üben`\)/);
  assert.doesNotMatch(page, /getLevelProgress|strokeDasharray|dashboard\.progress|28-day|28 Tage|-phase|"@type": "Course"/);
  assert.equal(page.split("say('Open the course', 'Kurs öffnen')").length - 1, 2, 'one button, to the course that this account has');
  assert.match(page, /ownsEdition = !level\.startsWith\('a1\.'\) && hasFullCourse\(level\);/);
  assert.match(page, /className="min-h-11 whitespace-nowrap"/, 'the tabs can be tapped');
  for (const text of ['A1.1 library: extra practice', 'Practise in any order. This does not change your place in the course.', 'Your next lesson is in the A1.1 course.', 'Open the course']) assert.match(translate(text), /[ء-ي]/, text);
  // The plans themselves are untouched.
  for (const plan of ['a1-1', 'a1-2', 'a2-1', 'a2-2']) assert.ok(read('src/App.jsx').includes(`/${plan}-phase`));
});

test('the DE / EN switch in a lesson can be tapped', () => {
  assert.match(read('src/components/lesson/LangToggle.jsx'), /min-h-11 min-w-11/);
});

test('English and German editions explicitly disable Arabic hints until the learner opts in', (t) => {
  t.after(cleanUp);
  const phone = device();
  const mount = siteLang => withDeviceChoices(editionStore({}, () => assert.fail('device only')), { siteLang, accountId: 'learner' });
  for (const lang of ['en','ar','en','de','ar','de']) {
    const expected = lang === 'ar' ? '1' : '0';
    assert.equal(mount(lang).getItem(ARABIC_HELP_KEY), expected);
    assert.equal(phone.get(ARABIC_HELP_KEY), expected, 'the flip cards read device storage directly');
  }
  mount('en').setItem(ARABIC_HELP_KEY,'1');
  assert.equal(mount('en').getItem(ARABIC_HELP_KEY),'1');
  device({}, { refuses:true });
  assert.equal(mount('en').getItem(ARABIC_HELP_KEY),'0');
});

test('native Arabic help label follows the interface, keeping the button and its pressed state', async t => {
  const { labelHelpSwitch } = await import('../src/lib/course/helpSwitch.js');
  let callback;
  globalThis.MutationObserver = class {
    constructor(fn) { callback = fn; }
    observe() {}
    disconnect() { callback = null; }
  };
  t.after(() => { delete globalThis.MutationObserver; });
  const node = { nodeType:3, data:'مساعدة بالعربية' };
  const button = { childNodes:[node], get textContent() { return node.data; }, pressed:false };
  const root = { contains:n => n === node, querySelectorAll:selector => selector === 'button[aria-pressed]' ? [button] : [] };
  for (const [lang, title] of [['en','Arabic help'],['de','Arabische Hilfe']]) {
    const clear = labelHelpSwitch(root, lang);
    assert.equal(node.data, title);
    node.data = 'مساعدة بالعربية';
    callback();
    assert.equal(node.data, title);
    assert.equal(button.pressed, false);
    clear();
    assert.equal(node.data, 'مساعدة بالعربية');
    assert.equal(callback, null);
  }
});

test('edition help chip localizes both spans and the title, without replacing the native toggle', async t => {
  const { labelHelpSwitch } = await import('../src/lib/course/helpSwitch.js');
  globalThis.MutationObserver = class { observe() {} disconnect() {} };
  t.after(() => { delete globalThis.MutationObserver; });
  const nodes = ['مساعدة', 'مساعدة بالعربية'].map(data => ({ nodeType:3, data }));
  const spans = nodes.map(n => ({childNodes:[n]}));
  const button = {dataset:{arHelpChip:'true'}, title:nodes[1].data, lang:'ar', childNodes:spans, querySelectorAll:() => spans};
  const clear = labelHelpSwitch({querySelectorAll:() => [button]}, 'en');
  assert.deepEqual(nodes.map(n => n.data), ['Arabic help','Arabic help']);
  assert.equal(button.title, 'Arabic help');
  assert.equal(button.lang, 'en');
  clear();
  assert.deepEqual(nodes.map(n => n.data), ['مساعدة','مساعدة بالعربية']);
  assert.equal(button.title, 'مساعدة بالعربية');
  assert.equal(button.lang, 'ar');
});
