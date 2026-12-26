// What the app's own pages say about the courses, the prices and the level test (2026-12-26).
//
//   1. Each of the eight courses is described by what IT contains.
//   2. The price sentence of the FAQ follows pricing.js on both sides of the launch.
//   3. Before the level test a visitor reads what a visitor gets.
//   4. German sentences of the test read left to right, and the sample question answers a tap.
//   5. Every new English sentence of these pages has its Arabic one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

import { STATIONS } from '../src/data/offers.js';
import { ALL_LEVELS, SELLABLE_LEVELS, launchPrice, regularPrice, LAUNCH_ENDS_AT, eur } from '../src/data/pricing.js';
import { PLACEMENT_TEST_MINUTES } from '../src/data/marketing.js';
import { PLACEMENT_PREVIEW } from '../src/data/placementPreview.js';
import { courseContentsLine } from '../src/lib/examDoorCopy.js';
import { aboutTexts } from '../src/data/aboutPage.js';
import * as faq from '../src/data/faqContent.js';
import * as levelTest from '../src/data/levelTestPage.js';
import { drawQuestions } from '../src/components/LevelTest/drawQuestions.js';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { elements, words } from './helpers/screenText.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const BANK = JSON.parse(read('src/data/levelTestQuestions.json')).questions;

// ── 1. eight courses, eight descriptions ────────────────────────────────────

test('the contents line of every course names its own lessons or units, exercises and checkpoints', () => {
  assert.equal(STATIONS.length, 8);
  const lines = STATIONS.map(({ level, plan }) => {
    const count = plan.lessons || plan.units;
    const checks = plan.checkpoints ?? 4;
    const [en, de, ar] = ['en', 'de', 'ar'].map((lang) => courseContentsLine(level, null, lang));
    assert.ok(en.includes(`The whole ${level.toUpperCase()} course: `) && en.includes(`${count} ${plan.lessons ? 'lessons' : 'units'}`), `${level}: "${en}"`);
    if (plan.units) assert.ok(en.includes(`${plan.chapters} chapters with`), `${level}: "${en}"`);
    assert.ok(en.includes(`${checks} checkpoints and a final test`), `${level}: "${en}"`);
    assert.ok(de.includes(`Der ganze Kurs ${level.toUpperCase()}: `) && de.includes(`${count} ${plan.lessons ? 'Lektionen' : 'Einheiten'}`), `${level}: "${de}"`);
    assert.ok(ar.includes(String(count)) && ar.includes(String(checks)) && /[\u0600-\u06ff]/.test(ar), `${level}: "${ar}"`);
    // What a course is not: the free library's shelves.
    assert.doesNotMatch(en, /grammar topics|reading texts|listening exercises|library/i, level);
    return en;
  });
  assert.equal(new Set(lines).size, 8, 'eight courses, eight lines');
});

// ── 2. the price sentence ───────────────────────────────────────────────────

test('the FAQ price range is the cheapest and the dearest course of pricing.js, before and after the launch', () => {
  const ends = Date.parse(LAUNCH_ENDS_AT);
  const span = (priceOf) => { const all = SELLABLE_LEVELS.map(priceOf); return [eur(Math.min(...all)), eur(Math.max(...all))]; };
  const before = faq.courseCostLine(ends - 1000);
  const after = faq.courseCostLine(ends + 1000);
  for (const price of [...span(launchPrice), ...span(regularPrice)]) assert.ok(before.includes(price), `${price} in "${before}"`);
  assert.match(before, /launch price/);
  for (const price of span(regularPrice)) assert.ok(after.includes(price));
  assert.doesNotMatch(after, /launch|until/, 'no launch price after the launch');
  assert.doesNotMatch(read('src/data/faqContent.js'), /€\s?\d/, 'no typed price');
});

test('the FAQ speaks of prices and payment; the old subscription stands last and says it is old', () => {
  const titles = faq.FAQ_CATEGORIES.map((c) => c.title);
  assert.ok(titles.includes('Prices and payment') && !titles.some((t) => /subscription/i.test(t)));
  const items = faq.FAQ_CATEGORIES.find((c) => c.title === 'Prices and payment').items;
  assert.match(items.at(-1).q, /older AI Practice subscription/);
  assert.equal(items.filter((i) => /subscription/i.test(i.q)).length, 1);
  assert.doesNotMatch(JSON.stringify(faq.FAQ_CATEGORIES), /Lektion/, 'one word for a lesson in English');
});

// ── 3. the promise before the test ──────────────────────────────────────────

test('a visitor reads 40 questions, one recording, the minutes, and that speaking needs an account', () => {
  assert.equal(levelTest.WRITTEN_QUESTIONS, drawQuestions(BANK).length);
  assert.match(levelTest.LEVEL_TEST_LEAD, new RegExp(`^${levelTest.WRITTEN_QUESTIONS} questions and one recording, about ${PLACEMENT_TEST_MINUTES} minutes\\. You need no account`));
  const guest = Object.fromEntries(levelTest.levelTestSteps(false).map((s) => [s.key, s]));
  assert.match(guest.listening.body, /^One recording for beginners/);
  assert.match(guest.speaking.body, /needs a free account/);
  assert.equal(guest.speaking.time, 'With an account');
  assert.equal(levelTest.levelTestFacts(false).find((f) => f.key === 'sections').value, '2');
  // The three facts it rests on, in the code that runs the test.
  assert.match(read('src/components/LevelTest/LevelTestSpeaking.jsx'), /if \(!authLoading && !user && stage === 'intro'\) onSkip\(\);/);
  assert.match(read('src/components/LevelTest/LevelTestListening.jsx'), /You hear 1 recording at level A1\.1\./);
  const member = Object.fromEntries(levelTest.levelTestSteps(true).map((s) => [s.key, s]));
  assert.match(member.listening.body, /^4 recordings/);
  assert.doesNotMatch(member.speaking.body, /account/);
  // Nothing on the page, in its data or in the answers promises a visitor the speaking part.
  for (const { q, a } of levelTest.LEVEL_TEST_FAQS) if (/speaking/i.test(a)) assert.match(a, /With a free account/, q);
  assert.doesNotMatch(levelTest.LEVEL_TEST_QUIZ_DESCRIPTION, /speaking/i);
});

test('the page, its structured data and the static copy read the same words', () => {
  const landing = read('src/components/LevelTest/LevelTestLanding.jsx');
  const page = read('src/pages/LevelTest.jsx');
  const fixed = read('scripts/prerender-spa-routes.mjs').split("path: '/level-test'")[1].split("path: '/analyze'")[0];
  for (const name of ['levelTestFacts', 'levelTestSteps', 'LEVEL_TEST_RESULT', 'LEVEL_TEST_TIP', 'LEVEL_TEST_TITLE', 'LEVEL_TEST_EYEBROW', 'LEVEL_TEST_LEAD']) {
    assert.ok(landing.includes(name) && fixed.includes(name), name);
  }
  for (const source of [page, fixed]) assert.ok(source.includes('LEVEL_TEST_FAQS') && source.includes('LEVEL_TEST_QUIZ_DESCRIPTION'));
  assert.doesNotMatch(landing + page + fixed, /15.20 min|100% free|Results are instant|completely free/);
});

// ── 4. the sample and the direction of German ───────────────────────────────

test('a tap on the sample question answers it: right, or not right with the answer, and why', async () => {
  let picked = null;
  const { default: Preview } = await loadJsxModule('src/components/LevelTest/PlacementPreview.jsx', {
    react: { useState: () => [picked, (value) => { picked = value; }] }, '../../data/placementPreview.js': { PLACEMENT_PREVIEW },
  });
  const buttons = () => elements(Preview()).filter((e) => e.type === 'button');
  assert.deepEqual(buttons().map((b) => words(b)), PLACEMENT_PREVIEW.options, 'every option is a button');
  assert.match(words(Preview()), /Tap an answer\./);
  assert.ok(!words(Preview()).includes(PLACEMENT_PREVIEW.explanation), 'the answer is not given away');
  const wrong = PLACEMENT_PREVIEW.options.find((o) => o !== PLACEMENT_PREVIEW.answer);
  buttons().find((b) => words(b) === wrong).props.onClick();
  assert.equal(buttons().find((b) => words(b) === wrong).props['aria-pressed'], true);
  assert.ok(words(Preview()).includes('Not quite. The right answer is:') && words(Preview()).includes(PLACEMENT_PREVIEW.explanation));
  buttons().find((b) => words(b) === PLACEMENT_PREVIEW.answer).props.onClick();
  assert.match(words(Preview()), /That is right\./);
  assert.ok(elements(Preview()).some((e) => e.props.role === 'status'), 'a screen reader hears it');
});

test('question, passage, answers and recordings are marked German and read left to right', () => {
  const question = read('src/components/LevelTest/LevelTestQuestion.jsx');
  assert.match(question, /<h2 className="[^"]*text-left[^"]*" lang="de" dir="ltr">/);
  assert.match(question, /dir="ltr">\s*<p className="text-left [^"]*" lang="de">\{question\.passage\}<\/p>/);
  assert.match(question, /<div className="mt-5 flex flex-col gap-2\.5" dir="ltr">/);
  assert.match(question, /lang="de">\{option\}<\/span>/);
  const listening = read('src/components/LevelTest/LevelTestListening.jsx');
  assert.match(listening, /<Card key=\{question\.id\} className="p-4" dir="ltr">/);
  assert.match(listening, /lang="de">\s*\{qIndex \+ 1\}\. \{question\.question_text\}/);
  assert.match(listening, /lang="de">\{option\}<\/span>/);
  assert.match(listening, /user \? 'Continue to speaking' : 'See my result'/, 'a visitor is not sent to a part he cannot take');
  assert.match(read('src/components/LevelTest/PlacementPreview.jsx'), /lang="de" dir="ltr">\{sample\.question\}/);
});

// ── 5. Arabic ───────────────────────────────────────────────────────────────

test('every sentence of About, the FAQ and the level-test start page has its Arabic one', () => {
  const folder = new URL('../translations/', import.meta.url);
  const catalogue = Object.assign({}, ...readdirSync(folder).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(new URL(f, folder), 'utf8'))),
    JSON.parse(read('translations/snapshot/sentences.json')));
  const wanted = new Set([...aboutTexts().map((t) => t.en), PLACEMENT_PREVIEW.explanation, ...BANK.map((q) => q.topicDisplayName)]);
  const ends = Date.parse(LAUNCH_ENDS_AT);
  for (const { title, items } of faq.FAQ_CATEGORIES) {
    wanted.add(title);
    for (const { q, a } of items) {
      wanted.add(q); wanted.add(a);
      // The price sentence changes by itself when the launch ends, and its Arabic is ready for that day.
      if (a.includes(faq.courseCostLine())) for (const now of [ends - 1000, ends + 1000]) wanted.add(a.replace(faq.courseCostLine(), faq.courseCostLine(now)));
    }
  }
  const collect = (value) => { if (typeof value === 'string') wanted.add(value); else if (value && typeof value === 'object') Object.entries(value).forEach(([key, child]) => key !== 'key' && collect(child)); };
  Object.values(levelTest).forEach((value) => (typeof value === 'function' ? [true, false].forEach((signedIn) => collect(value(signedIn))) : collect(value)));
  const missing = [...wanted].filter((text) => /[a-z]{2}/i.test(text.replace(/\b[AB][12]\b/g, '')) && !catalogue[text]);
  assert.deepEqual(missing, []);
  for (const [key, value] of Object.entries(JSON.parse(read('translations/night-app.json')))) {
    assert.match(value, /[\u0600-\u06ff]/, `"${key}" is not Arabic`);
    const marks = (text) => (text.match(/\{\w+\}/g) || []).sort();
    assert.deepEqual(marks(value), marks(key), `placeholders of "${key}"`);
    const figures = (text) => (text.match(/€\d+\.\d\d/g) || []).sort();
    assert.deepEqual(figures(value), figures(key), `prices of "${key}"`);
  }
});

// ── 6. one look ─────────────────────────────────────────────────────────────

test('the main button is a pill in the body face, and the typewriter face is kept for codes', async () => {
  const { default: config } = await import('../tailwind.config.js');
  const { extend } = config.theme;
  assert.deepEqual(extend.fontFamily.sans, extend.fontFamily.body, 'text without a class is in the body face');
  const button = read('src/components/ui/Button.jsx');
  assert.match(button, /rounded-pill min-h-11/);
  assert.match(button, /font-extrabold/);
  assert.doesNotMatch(button, /btn-shimmer/, 'no gloss');
  assert.doesNotMatch(read('src/index.css'), /btn-shimmer/);
  // The pages a visitor or a buyer meets outside the lessons.
  for (const file of ['src/pages/LoginPage.jsx', 'src/pages/SignupPage.jsx', 'src/pages/VerifyEmailPage.jsx', 'src/pages/ResetPasswordPage.jsx', 'src/pages/UpdatePasswordPage.jsx',
    'src/pages/SubscriptionPage.jsx', 'src/pages/SubscriptionSuccessPage.jsx', 'src/pages/UeberUnsPage.jsx', 'src/pages/FAQPage.jsx', 'src/pages/LevelTest.jsx', 'src/pages/ProfilePage.jsx',
    'src/pages/Modelltest/ModelltestHub.jsx', 'src/components/ui/Button.jsx', 'src/components/ui/SectionHeading.jsx', 'src/components/ui/GoogleButton.jsx', 'src/components/ui/AccountPreview.jsx',
    ...readdirSync(new URL('../src/components/LevelTest/', import.meta.url)).filter((f) => f.endsWith('.jsx')).map((f) => `src/components/LevelTest/${f}`)]) {
    assert.doesNotMatch(read(file), /font-data/, file);
  }
});

test('the header has the free library in the row of menu items, and a buy button names its course', () => {
  const navbar = read('src/components/Navbar.jsx');
  const row = navbar.slice(navbar.indexOf('<div className="c4-desktop-nav">'), navbar.indexOf('<LanguageMenu />'));
  assert.match(row, /promoted\.map\([\s\S]*<a className=\{`c4-library-link c4-library-wide [^`]*`\} href="\/#free-library">/, 'after the promoted doors, as on the static pages');
  assert.equal((navbar.match(/c4-library-wide/g) || []).length, 1, 'and nowhere else in the bar');
  // concept4.css gives the link its own display, so only the important form hides it.
  assert.match(row, /isGerman \? 'max-\[1200px\]:!hidden'/, 'the longer German words need its place');
  assert.match(navbar, /className="c4-library-item"/, 'where the row does not fit, the same door is in the menu');
  const page = read('src/pages/SubscriptionPage.jsx');
  assert.match(page, /\{isGerman \? `\$\{c\.code\}-Kurs kaufen` : `Get the \$\{c\.code\} course`\}/);
  assert.doesNotMatch(page, /'Kaufen' : 'Buy'/, 'never the bare word');
  const arabic = JSON.parse(read('translations/courses.json'));
  for (const level of ALL_LEVELS) assert.match(arabic[`Get the ${level.toUpperCase()} course`] || '', /[ء-ي]/, level);
});
