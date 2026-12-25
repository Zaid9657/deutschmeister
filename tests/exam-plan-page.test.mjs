// The page of a bought exam plan (src/components/programs/ExamPlanPage.jsx), opened
// for the first time and on later days, in three languages. Rendered for real with a
// fake account behind it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { loadJsxModule } from './helpers/renderJsx.mjs';
import { elements, pageHooks, words } from './helpers/screenText.mjs';
import { PROGRAM, PROGRAM_KEY } from '../src/data/programs/startDeutsch1.js';
import { WORDS } from '../src/data/programs/words/startDeutsch1.js';
import { resetDashboardScroll } from '../src/lib/chrome.js';
import * as planWords from '../src/lib/planWords.js';
import { sayIn } from '../src/lib/uiLanguage.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const icons = (path) => Object.fromEntries([...read(path).match(/import \{([^}]*)\} from 'lucide-react'/)[1].matchAll(/\w+/g)].map(([name]) => [name, name]));
const days = planWords.planDays(PROGRAM);
const idsOf = (...n) => n.flatMap((x) => days[x - 1].items.map((item) => item.id));
const tick = () => new Promise((resolve) => { setImmediate(resolve); });

const PLAN = { programKey: PROGRAM_KEY, program: PROGRAM, words: WORDS, chip: 'Start Deutsch 1', home: '/start-deutsch-1-kurs', level: 'a1.2', testHref: '/modelltest/start-deutsch-1' };

async function openPlan({ lang = 'en', saved = [], save = async () => true } = {}) {
  const hooks = pageHooks();
  const contexts = []; const writes = [];
  const load = { answer: saved && new Set(saved), calls: [] };
  const { default: Page } = await loadJsxModule('src/components/programs/ExamPlanPage.jsx', {
    // The plan never changes while the page is open, so its lists are made once, as React does.
    react: { ...hooks.react, useMemo: (make) => { const kept = hooks.react.useRef(null); kept.current ??= make(); return kept.current; } },
    'react-router-dom': { Link: 'Link' },
    'lucide-react': icons('src/components/programs/ExamPlanPage.jsx'),
    '../../contexts/AuthContext': { useAuth: () => ({ user: { id: 'u1' } }) },
    '../../services/programProgress': {
      getProgramProgress: async (...args) => { load.calls.push(args); return load.answer; },
      setProgramItemDone: async (...args) => { writes.push(args); return save(...args); },
    },
    '../../hooks/useUiText.js': { default: () => ({ lang, say: sayIn(lang) }) },
    '../../hooks/useScreenTitle.js': { useScreenTitle: () => {} },
    '../../lib/courseFlow.js': { clearCourseContext: () => contexts.push(null), saveCourseContext: (ctx) => contexts.push(ctx) },
    '../../lib/planWords.js': planWords,
    '../ui/Button.jsx': { default: 'Button' }, '../ui/Card.jsx': { default: 'Card' }, '../ui/Chip.jsx': { default: 'Chip' },
    './PlanLanguage.jsx': { default: 'PlanLanguage' },
  });
  const render = () => hooks.render(Page, { plan: PLAN });
  render(); await tick();
  const screen = () => {
    const tree = render();
    const all = elements(tree);
    const top = all.find((el) => el.type === 'section');
    return { all, top, text: words(tree), topText: words(top), topEls: elements(top), boxes: all.filter((el) => el.props.type === 'checkbox') };
  };
  return { screen, contexts, writes, load };
}
const button = (els, label) => els.find((el) => ['button', 'Button'].includes(el.type) && words(el).startsWith(label));

test('opened for the first time: what to do today, how long, what is done, where to go on', async () => {
  const page = await openPlan();
  const { topText, text, topEls } = page.screen();
  assert.match(topText, /^Start here Day 1 of 30 3 tasks · about 50 minutes/);
  assert.match(topText, /Nouns & Gender Grammar · 20 min/);
  assert.match(topText, /A1\.1 dialogues, exercise 1 Hören \(listening\) · 15 min/);
  assert.match(topText, /One A1\.1 text of your choice Lesen \(reading\) · 15 min/);
  assert.match(topText, /come back to this page and tick the box/);
  assert.equal(button(topEls, 'Start with task 1').props.href, '/grammar/a1.1/nouns-gender/', 'a grammar page needs a full page load');
  assert.match(text, /30 days, about 40 to 60 minutes a day/);
  assert.match(text, /0 of 76 tasks done/);
  assert.match(text, /You need the basics of A1\.1 and A1\.2 first/);
  assert.equal(page.load.calls[0][1], 'sd1_30_tage');
  assert.deepEqual({ ...page.load.calls[0][2] }, { unknownOnError: true });
});

test('English shows no German sentence, German shows the plan, Arabic is Arabic', async () => {
  const en = (await openPlan()).screen().text;
  for (const german of ['Woche', 'Tag ', 'Fortschritt', 'Aufgabe', 'Wiederhol', 'Übung ', ' und ', 'Prüfung']) assert.ok(!en.includes(german), german);
  const de = (await openPlan({ lang: 'de' })).screen().text;
  assert.match(de, /Hier geht es los Tag 1 von 30 3 Aufgaben · etwa 50 Minuten Nomen und Genus 20 Min\. Hören: A1\.1-Dialoge, Übung 1 15 Min\./);
  assert.ok(de.includes(PROGRAM.subtitle) && PROGRAM.weeks.every((week) => de.includes(week.title) && de.includes(week.intro)));
  assert.doesNotMatch(de, /\b(du|dein\w*|dir|dich)\b/i);
  const ar = (await openPlan({ lang: 'ar' })).screen().text;
  assert.match(ar, /ابدأ من هنا اليوم 1 من 30 3 مهمّات · نحو 50 دقيقة الأسماء والجنس النحوي/);
  assert.doesNotMatch(ar, /\b(week|task|day|minutes|Woche|Tag|Aufgabe|Übung|Lesen:|Hören:)\b/i);
});

test('a tick shows at once and is saved under the old id', async () => {
  const page = await openPlan();
  await page.screen().boxes.find((box) => box.props.id === 'today-listening-a1.1-1').props.onChange();
  assert.deepEqual(page.writes, [['u1', 'sd1_30_tage', 'listening-a1.1-1', true]]);
  const { topText, text, boxes } = page.screen();
  assert.match(topText, /Today Day 1 of 30 2 of 3 tasks left · about 35 minutes/);
  assert.match(text, /1 of 76 tasks done/);
  assert.equal(boxes.find((box) => box.props.id === 'item-listening-a1.1-1').props.checked, true, 'the same task in its week');
});

test('a tick that was not saved goes away again, and the page says so', async () => {
  const page = await openPlan({ save: async () => false });
  await page.screen().boxes[0].props.onChange();
  const { all, text, boxes } = page.screen();
  assert.equal(boxes[0].props.checked, false);
  assert.match(text, /0 of 76 tasks done/);
  assert.match(words(all.filter((el) => el.props.role === 'alert')), /Your last tick was not saved/);
});

test('ticks that cannot be loaded are not shown as zero, and nothing can be overwritten', async () => {
  const page = await openPlan({ saved: null });
  const { text, topText, topEls, boxes } = page.screen();
  assert.match(topText, /could not be loaded.*still saved in your account/);
  assert.doesNotMatch(text, /0 of/);
  assert.ok(boxes.length === 76 && boxes.every((box) => box.props.disabled));
  await boxes[0].props.onChange();
  assert.deepEqual(page.writes, []);
  page.load.answer = new Set(idsOf(1));
  button(topEls, 'Try again').props.onClick();
  page.screen(); await tick();
  assert.match(page.screen().topText, /^Today Day 2 of 30/);
});

test('later days: the finished day says so and leads on, a skipped task is not forgotten', async () => {
  const page = await openPlan({ saved: [...idsOf(1).slice(1), ...idsOf(2), ...idsOf(3).slice(1)] });
  let { topText, topEls, boxes } = page.screen();
  assert.match(topText, /^Today Day 3 of 30 1 of 3 tasks left/);
  assert.match(topText, /Still open from earlier days: 1 task\. Show day 1/);
  await boxes[0].props.onChange();
  ({ topText, topEls } = page.screen());
  assert.match(topText, /^Done Day 3 of 30/, 'the day stays until the reader goes on');
  assert.match(topText, /Day 3 is done\. You can stop here for today, or go on now\./);
  button(topEls, 'Go on with day 4').props.onClick();
  ({ topText } = page.screen());
  assert.match(topText, /^Today Day 4 of 30/);
});

test('all done: no day, no promise', async () => {
  const page = await openPlan({ saved: idsOf(...days.map((d) => d.n)) });
  const { topText, topEls, text } = page.screen();
  assert.match(topText, /^All 76 tasks are done\./);
  assert.equal(button(topEls, 'Open the practice test').props.to, '/modelltest/start-deutsch-1');
  assert.match(text, /76 of 76 tasks done/);
  assert.doesNotMatch(text, /will pass|guarantee|ready for the exam/i);
});

test('a tick of another plan does not count', async () => {
  assert.match((await openPlan({ saved: ['something-else', ...idsOf(1)] })).screen().text, /3 of 76 tasks done/);
});

test('every task leaves a way back to the plan; an official PDF opens beside it', async () => {
  const page = await openPlan({ lang: 'ar' });
  const { all } = page.screen();
  assert.deepEqual(page.contexts, [null], 'the way back of an earlier task is cleared');
  const lesson = all.find((el) => el.props.href === '/grammar/a1.1/nouns-gender/');
  lesson.props.onClick();
  assert.deepEqual({ ...page.contexts.at(-1) }, {
    level: 'a1.2', code: 'اليوم 1', itemId: 'a1.1-nouns-gender', title: 'الأسماء والجنس النحوي',
    homeHref: '/start-deutsch-1-kurs', returnTo: '/start-deutsch-1-kurs', returnLabel: 'العودة إلى الخطّة',
  });
  const pdfs = all.filter((el) => el.type === 'a' && /goethe\.de/.test(el.props.href));
  assert.equal(pdfs.length, 3);
  for (const pdf of pdfs) assert.deepEqual([pdf.props.target, pdf.props.rel], ['_blank', 'noopener noreferrer']);
  for (const link of all.filter((el) => el.type === 'Link')) assert.doesNotMatch(link.props.to, /^\/(grammar|leitfaden)\//, 'static pages are not app routes');
});

test('labels and boxes belong together, and every box has its own id and name', async () => {
  const { all, boxes } = (await openPlan()).screen();
  const ids = boxes.map((box) => box.props.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(all.filter((el) => el.type === 'label').map((el) => el.props.htmlFor), ids);
  for (const box of boxes) assert.match(box.props['aria-label'], /^Done: \S/);
});

async function language({ lang, arabic }) {
  const calls = [];
  const window = { ...(arabic ? { dmReviewLanguage: lang === 'ar' ? 'ar' : 'original' } : {}), dmSelectLanguage: (code) => calls.push(['reload', code]) };
  const { default: Choice } = await loadJsxModule('src/components/programs/PlanLanguage.jsx', {
    'react-i18next': { useTranslation: () => ({ i18n: { changeLanguage: (code) => calls.push(['switch', code]) } }) },
    '../../hooks/useUiText.js': { default: () => ({ lang, say: sayIn(lang) }) },
  }, { window });
  const buttons = elements(Choice()).filter((el) => el.type === 'button');
  return { calls, buttons, names: buttons.map(words) };
}

test('the language choice is the one of the site', async () => {
  const en = await language({ lang: 'en', arabic: true });
  assert.deepEqual(en.names, ['English', 'Deutsch', 'العربية']);
  assert.deepEqual(en.buttons.map((b) => b.props['aria-pressed']), [true, false, false]);
  en.buttons.forEach((b) => b.props.onClick());
  assert.deepEqual(en.calls, [['switch', 'de'], ['reload', 'ar']]);
  const ar = await language({ lang: 'ar', arabic: true });
  ar.buttons.forEach((b) => b.props.onClick());
  assert.deepEqual(ar.calls, [['reload', 'en'], ['reload', 'de']], 'out of Arabic only with a reload');
  assert.deepEqual((await language({ lang: 'en', arabic: false })).names, ['English', 'Deutsch'], 'no Arabic where the page cannot show it');
  assert.match(read('src/components/programs/PlanLanguage.jsx'), /data-language-picker/, 'the Arabic reading leaves the names alone');
});

test('the menu bar (h-16, fixed) covers no plan page', () => {
  const pages = ['src/components/programs/ExamPlanPage.jsx', ...['A11PhasePage', 'A12PhasePage', 'A21PhasePage', 'A22PhasePage', 'TelcB1KursPage'].map((name) => `src/pages/${name}.jsx`)];
  for (const path of pages) {
    const [, space] = /className="(?=[^"]*max-w-3xl)[^"]*\bpt-(\d+)\b/.exec(read(path)) || [];
    assert.ok(Number(space) >= 16, `${path}: the content starts under the menu bar`);
  }
  for (const name of ['StartDeutsch1KursPage', 'GoetheA2KursPage']) assert.match(read(`src/pages/${name}.jsx`), /<ExamPlanPage plan=\{PLAN\} \/>/);
});

test('a task opened far down the plan starts at the top of its page, and so does the plan on the way back', () => {
  for (const plan of ['/start-deutsch-1-kurs', '/goethe-a2-kurs', '/telc-b1-kurs', '/a1-1-phase', '/a1-2-phase', '/a2-1-phase', '/a2-2-phase']) {
    assert.match(read('src/App.jsx'), new RegExp(`path="${plan}"`), `${plan} is a real address`);
    assert.equal(resetDashboardScroll(plan, '/listening/a1.1/1', '', 'PUSH'), true);
    assert.equal(resetDashboardScroll('/listening/a1.1/1', plan, '', 'PUSH'), true);
    assert.equal(resetDashboardScroll(plan, '/listening/a1.1/1', '', 'POP'), false, 'Back keeps its place');
  }
  assert.equal(resetDashboardScroll('/reading/a1.1', '/listening/a1.1/1', '', 'PUSH'), false, 'other pages as before');
});
