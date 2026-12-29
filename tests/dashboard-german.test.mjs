// The start page in German, in every state a learner can meet it in
// (tests/helpers/startPage.mjs). The list of English sentences is not written
// down here: it is what the same state shows in English, so a new sentence
// without its German fails by itself.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { titles } from '../src/data/guideTitles.js';
import { STATES, startPage, wordsOf, clickThrough } from './helpers/startPage.mjs';
import { EXAM_TRACKS } from '../src/data/examTracks.js';
import { productInfo } from '../src/data/pricing.js';
import { getTopicsForLevel } from '../src/data/grammarTopics.js';
import { LEVEL_ORDER } from '../src/config/levels.js';
import { curriculumFor, curriculumPath } from '../src/data/curricula/index.js';
import { courseFor } from '../src/data/courses/index.js';
import { flattenCourse } from '../src/lib/courseFlow.js';
import { REAL_LIFE_LESSONS } from '../src/data/realLifeLessons.js';
import { REAL_LIFE_DE, SITUATIONS_DE } from '../src/data/realLifeLessonsDe.js';
import { SITUATIONS } from '../src/lib/realLifePractice.js';

// What is rightly the same in both languages: names of products and exams, and
// titles of the course and the grammar, whose German the English page shows too.
const NAMES = ['a1_exam_pack', 'a1_complete', 'all_access', 'telc_b1_komplett'].map((key) => productInfo(key).name);
const SAME = new Set([
  'Guten Tag', ', Lina', ...NAMES, ...EXAM_TRACKS.map((track) => track.nameDe),
  ...LEVEL_ORDER.flatMap((level) => getTopicsForLevel(level.toLowerCase())).map((t) => t.titleDe),
  ...['a1.1', 'a1.2'].flatMap((level) => curriculumPath(curriculumFor(level)).map((node) => node.title)),
  ...flattenCourse(courseFor('a2.1')).map((node) => node.title),
]);
const ENGLISH = /\b(the|and|your|you|with|for|is|are|of|to|at|this|that|it|now|next|open|continue|review|lessons?|courses?|exam|practi[cs]e|free|days?|weeks?|steps?|topics?|today|not|see|find|try)\b/i;
const DU = /\b(du|dich|dir|dein(?:e|em|en|er|es)?|euch|euer|eure[mnrs]?)\b/i;

const letters = (text) => /\p{L}{2}/u.test(text);
/** English that is left, and words to the learner that are not Sie, in one German render. */
function problems(german, english) {
  const known = new Set(english.filter((w) => w.marked !== 'de').map((w) => w.text));
  return german.filter((w) => !w.marked && letters(w.text)).flatMap(({ text }) => {
    if (SAME.has(text)) return [];
    const own = [...NAMES, 'AI Practice'].reduce((rest, name) => rest.replaceAll(name, ''), text);
    return [known.has(text) && `English: ${text}`, ENGLISH.test(own) && `English word: ${text}`, DU.test(text) && `not Sie: ${text}`].filter(Boolean);
  });
}
/** Every address and what the page passes along with it, in order. */
// A guide stays at the same topic, with only its public language prefix translated.
const addresses = (page, lang) => page.nodes((n) => n.props?.to || n.props?.href)
  .map(({ props: { to, href, state } }) => {
    if (href?.startsWith('https://step1germany.com/')) {
      assert.ok(href.startsWith('https://step1germany.com/' + lang + '/articles/'), href);
      href = href.replace('/' + lang + '/articles/', '/en/articles/');
    }
    return JSON.stringify([to || href, state || null]);
  });

for (const [name, state] of Object.entries(STATES)) {
  test(`start page in German: ${name}`, async () => {
    const german = await startPage(state, 'de');
    const english = await startPage(state, 'en');
    assert.deepEqual(problems(wordsOf(german.tree), wordsOf(english.tree)), []);
    assert.deepEqual(addresses(german, 'de'), addresses(english, 'en'), 'the language changes no address and no step');
    // English stands in the German page only behind "Englische Übersetzung".
    const shown = german.nodes((n) => n.type !== 'details' && [n.props?.children].flat(Infinity).some((child) => child?.props?.lang === 'en'));
    assert.deepEqual(shown.map((n) => german.text(n)), []);
  });
}

test('start page in German before anything has loaded', async () => {
  for (const name of ['new learner in the trial', 'buyer of B1.2', 'exam learner, telc_b1']) {
    const [german, english] = await Promise.all(['de', 'en'].map((lang) => startPage(STATES[name], lang, { wait: false })));
    assert.deepEqual(problems(wordsOf(german.tree), wordsOf(english.tree)), [], name);
  }
});

test('everything that opens on the start page is German too: exercise, exam date, situations', async () => {
  const english = new Map();
  await clickThrough('en', (step, page) => english.set(step, wordsOf(page.tree)));
  assert.ok(english.size > 60, `${english.size} steps`);
  let steps = 0;
  await clickThrough('de', (step, page) => {
    const translated = step.endsWith('with English');
    assert.ok(translated || english.has(step), step);
    const words = wordsOf(page.tree);
    assert.deepEqual(problems(words, english.get(step) || []), [], step);
    const lesson = page.nodes((n) => n.props?.id === 'real-life-practice')[0];
    assert.equal(wordsOf(lesson).some((w) => w.marked === 'en'), translated, `${step}: English only when asked for`);
    steps += 1;
  });
  assert.equal(steps, english.size + 2, 'the translation is opened once on each level');
});

test('the Arabic reading keeps the same page, with the localized guide and CTA', async () => {
  for (const [name, state] of Object.entries(STATES)) {
    const [arabic, english] = await Promise.all(['ar', 'en'].map((lang) => startPage(state, lang)));
    const partner = page => addresses(page, page === arabic ? 'ar' : 'en').filter(row => row.includes('https://step1germany.com/'));
    assert.deepEqual(partner(arabic), partner(english), name);
    const card = english.nodes(n => n.props?.href?.startsWith('https://step1germany.com/en/articles/'));
    if (!card.length) {
      // The loading and verification fallback has no primary action or guide.
      assert.deepEqual(wordsOf(arabic.tree), wordsOf(english.tree), name);
      continue;
    }
    assert.equal(card.length, 1, name);
    const title = titles[new URL(card[0].props.href).pathname.split('/')[3]];
    const balance = new Map([
      ['AI practice left on your account', 'المتبقي من التدريب الذكي في حسابك'],
      ['Some balances could not be checked.', 'تعذّر التحقق من بعض الأرصدة.'],
      ['Retry', 'إعادة المحاولة'],
    ]);
    const expected = wordsOf(english.tree).map(w => {
      if (balance.has(w.text)) return { ...w, text: balance.get(w.text) };
      if (w.marked !== 'en' || !['', 'Step1Germany', 'Open guide', '↗', title.en].includes(w.text)) return w;
      const text = w.text === title.en ? title.ar : w.text === 'Open guide' ? 'افتح الدليل' : w.text;
      return { ...w, text, marked: 'ar' };
    });
    assert.deepEqual(wordsOf(arabic.tree), expected, name);
  }
});

test('one is one and two are two', async () => {
  const text = async (state) => (await startPage({ ...state }, 'de')).text();
  assert.match(await text({ trialDays: 1 }), /läuft noch 1 Tag\./);
  assert.match(await text({ trialDays: 2 }), /läuft noch 2 Tage\./);
  const due = STATES['review due, one card'];
  assert.match(await text(due), /· 1 Karte, etwa 1 Min\./);
  assert.match(await text({ ...due, due: 2 }), /· 2 Karten, etwa 1 Min\./);
});

test('the German situations are the English ones: same grammar example, same right answer, three different options', () => {
  assert.deepEqual(Object.keys(SITUATIONS_DE), SITUATIONS.map((s) => s.id));
  assert.deepEqual(Object.keys(REAL_LIFE_DE), Object.keys(REAL_LIFE_LESSONS));
  for (const [id, bands] of Object.entries(REAL_LIFE_LESSONS)) {
    assert.ok(SITUATIONS_DE[id].title && SITUATIONS_DE[id].cue, id);
    assert.deepEqual(Object.keys(REAL_LIFE_DE[id]), Object.keys(bands), id);
    for (const [band, lesson] of Object.entries(bands)) {
      const german = REAL_LIFE_DE[id][band]; const at = `${id}, ${band}`;
      assert.deepEqual(Object.keys(german), ['title', 'grammar', 'question'], `${at}: words, dialogue and speaking task stay the lesson’s own`);
      assert.equal(german.grammar.example, lesson.grammar.example, at);
      assert.equal(german.question.correct, lesson.question.correct, at);
      assert.equal(new Set(german.question.options).size, lesson.question.options.length, at);
      for (const text of [german.title, german.grammar.explanation, german.question.prompt, german.question.explanation]) assert.ok(text.trim(), at);
    }
  }
});
