// What a visitor sees of a course before buying (2026-12-25): one name, picture and description per course, the
// price and the buy button before the list of what is included, and an honest look inside A2.1 to B2.2.
// The lines and tasks of the samples stay word for word those of the courses; the private courses are not in this
// repository, so the comparison itself runs outside it. Here: shape, limits, single source, Arabic.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { courseGuide, levelOfGuide } from '../src/data/courseGuide.js';
import { GUIDES } from '../astro-site/src/data/guides/index.js';
import { courseNames } from '../src/data/courseNames.js';
import { outlines } from '../src/data/courseOutlines.js';
import { ALL_LEVELS, coursePriceLine, coursePriceFallback, currentPrice, LAUNCH_ENDS_AT } from '../src/data/pricing.js';
import { COURSE_FACTS_EN, COURSE_FACTS_DE } from '../src/data/marketing.js';
import { inside, sampleFor, chapterSentence, SHOW_SAMPLE } from '../astro-site/src/data/courseInside.js';
import { renderCoursePrice } from '../astro-site/src/lib/coursePriceDisplay.js';

const ROOT = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, ROOT), 'utf8');
const PAGE = read('astro-site/src/pages/courses/[level].astro');
const LIST = read('astro-site/src/pages/courses/index.astro');
const HIGHER = ALL_LEVELS.slice(2);
const arabic = Object.assign({}, ...readdirSync(new URL('translations/', ROOT)).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(read(`translations/${f}`))));

test('a course has one name, one picture and one description, all from the guide', () => {
  assert.deepEqual(Object.keys(courseGuide), ALL_LEVELS);
  assert.deepEqual(Object.keys(courseNames), ALL_LEVELS);
  for (const [level, guide] of Object.entries(courseGuide)) {
    for (const field of ['band', 'bandDe', 'name', 'nameDe', 'title', 'titleDe', 'copy', 'copyDe', 'scene', 'alt', 'say', 'en']) assert.ok(guide[field]?.trim(), `${level}: ${field}`);
    assert.deepEqual([guide.name, guide.nameDe], [courseNames[level].name, courseNames[level].nameDe]);
  }
  for (const outline of Object.values(outlines)) assert.deepEqual(Object.keys(outline).sort(), ['lessons', 'units'], 'the outline keeps no second name, picture or text');
  assert.equal((PAGE.match(/<Scene name=\{guide\.scene\} alt=\{guide\.alt\} hero/g) || []).length, 2, 'both kinds of page show the picture of the guide');
  for (const file of ['astro-site/src/layouts/Layout.astro', 'src/components/Navbar.jsx']) assert.match(read(file), /courseNames\[st\.level\]\.name/, `${file}: the phone menu names the course`);
});

test('price, then the button, then the list: on both kinds of course page', () => {
  const cards = PAGE.split('<aside class="c4-level-price"').slice(1).map((part) => part.slice(0, part.indexOf('</aside>')));
  assert.equal(cards.length, 2);
  for (const card of cards) {
    const order = ['<CoursePrice level={level} stacked', '<PurchaseDoor level={level} surface="level_hero"', '{PRICE_TAX_NOTE}', 'href="/level-test/"', '<ul class="c4-checks"'].map((part) => card.indexOf(part));
    assert.ok(order.every((at) => at >= 0), 'everything is there');
    assert.deepEqual(order, [...order].sort((a, b) => a - b));
  }
  assert.equal((PAGE.match(/surface="level_close"/g) || []).length, 2, 'a second button at the end of every page');
});

test('the three facts stand on the course pages, the list and the price page', () => {
  assert.match(COURSE_FACTS_EN, /at your own pace\. No live teacher\. Explanations in English or German, with help in Arabic\./);
  assert.match(COURSE_FACTS_DE, /Ohne Live-Lehrkraft/);
  assert.equal((PAGE.match(/\{COURSE_FACTS_EN\}/g) || []).length, 2);
  for (const page of [LIST, read('astro-site/src/pages/pricing.astro')]) assert.match(page, /\{COURSE_FACTS_EN\}/);
  // Minutes only from the lesson's own estimate, never typed; none for the courses nobody has measured.
  assert.match(PAGE, /curriculum\.lektionen\.map\(lektionPartEstimate\)/);
  assert.doesNotMatch(read('astro-site/src/data/courseInside.js') + Object.values(courseGuide).map((g) => g.copy).join(' '), /\b\d+ (?:minutes|hours|weeks|months)\b/i);
});

test('inside A2.1 to B2.2: story, four goals, twelve chapters, one conversation, one task', () => {
  assert.deepEqual(Object.keys(inside), HIGHER);
  for (const [level, course] of Object.entries(inside)) {
    assert.equal(course.goals.length, 4, level);
    assert.equal(course.chapters.length, outlines[level].lessons.length, `${level}: an English title for every chapter`);
    const [least, most] = course.unitsPerChapter;
    assert.ok(outlines[level].units >= 12 * least && outlines[level].units <= 12 * most, `${level}: units per chapter fit the total`);
    assert.match(chapterSentence(course.unitsPerChapter), /^A chapter is one situation from everyday life, split into (?:one|two|three) (?:or|to) (?:two|three|four) units\.$/);
    const { lines, task } = course.sample;
    assert.equal(lines.length, 4, `${level}: four lines, as the page says, not the conversation`);
    assert.ok(task.options.includes(task.answer) && new Set(task.options).size === task.options.length, level);
    assert.ok(task.why.trim());
  }
});

test('the samples bring no recording, picture or further answer into the public repository', () => {
  const source = read('astro-site/src/data/courseInside.js');
  assert.doesNotMatch(source, /\.(?:mp3|m4a|wav|ogg|mp4|webm|webp|png|jpe?g)\b|https?:|\/audio\//i);
  assert.equal((source.match(/\banswer:/g) || []).length, HIGHER.length, 'one task per course');
  assert.doesNotMatch(read('astro-site/src/components/concept/CourseStory.astro'), /<(?:audio|video|img)\b/);
});

test('one line switches the sample of a course off', () => {
  assert.deepEqual(Object.keys(SHOW_SAMPLE), HIGHER);
  for (const level of HIGHER) {
    const before = SHOW_SAMPLE[level];
    SHOW_SAMPLE[level] = false;
    assert.equal(sampleFor(level), null);
    SHOW_SAMPLE[level] = true;
    assert.equal(sampleFor(level), inside[level].sample);
    SHOW_SAMPLE[level] = before;
  }
  assert.equal((read('astro-site/src/components/concept/CourseStory.astro').match(/\{sample && </g) || []).length, 2, 'conversation and task both wait for it');
});

test('every English line of the samples has its Arabic', () => {
  const lines = [COURSE_FACTS_EN];
  for (const [level, course] of Object.entries(inside)) {
    const { place, lines: talk, task } = course.sample;
    lines.push(course.story, ...course.goals, ...course.chapters, ...Object.values(course.fresh || {}), ...course.people.map(([, role]) => role),
      chapterSentence(course.unitsPerChapter), place, ...talk.map(([, , en]) => en).filter(Boolean), task.en, task.why, courseGuide[level].title);
  }
  assert.deepEqual(lines.filter((line) => !/[ء-ي]/.test(arabic[line] || '')), []);
});

test('a grammar level and every guide name the course of their own level', () => {
  assert.match(read('astro-site/src/pages/grammar/[level].astro'), /<CourseLine level=\{level\}/);
  const wanted = (slug) => (/a1|deutsch-1$/.test(slug) ? 'a1.1' : /a2/.test(slug) ? 'a2.1' : /b2/.test(slug) ? 'b2.1' : 'b1.1');
  for (const { slug } of GUIDES) assert.equal(levelOfGuide(slug), wanted(slug), slug);
  assert.equal(levelOfGuide('ein-anderes-thema'), undefined, 'no level, no line');
  // The German line on a German guide also has its Arabic, for the Arabic edition of that guide.
  for (const level of new Set(GUIDES.map(({ slug }) => levelOfGuide(slug)))) {
    const code = level.toUpperCase(), size = outlines[level] ? '· 12 Kapitel, einmal zahlen' : '· 12 Lektionen, einmal zahlen';
    for (const line of [`Sie lernen das ganze Niveau ${code}?`, courseGuide[level].titleDe, size, `Zum Kurs ${code} →`]) assert.match(arabic[line] || '', /[ء-ي]/, line);
  }
});

test('the price renderer uses the current amount in every language; the chooser links to pricing', () => {
  const amount = (line) => { const node = { dataset: { priceLayout: 'amount' } }; renderCoursePrice(node, line); return node.textContent; };
  const end = Date.parse(LAUNCH_ENDS_AT);
  for (const level of ALL_LEVELS) for (const now of [end, end + 1000]) {
    const euros = String(currentPrice(level, now));
    for (const language of ['en', 'de', 'ar']) assert.equal(amount(coursePriceLine(level, now, language)).replace(/[€\s]/g, ''), euros, `${level} ${language}`);
    assert.equal(amount(coursePriceFallback(level)).replace('€', ''), String(currentPrice(level, end + 1000)));
  }
  assert.doesNotMatch(LIST, /<CoursePrice|data-course-cost|currentPrice\(|€/, 'no duplicate price claim in the chooser');
  assert.match(LIST, /href="\/pricing\/">Compare prices/);
  for (const path of ['scripts/prerender-spa-routes.mjs', 'src/pages/FAQPage.jsx']) {
    assert.match(read(path), /href="\/pricing\/"[^>]*>See all courses with their prices/);
  }
});

test('every course page has its own share picture of 1200 x 630', () => {
  assert.match(PAGE, /ogImage=\{sharePicture\} ogImageAlt=/);
  for (const level of ALL_LEVELS) {
    const jpg = readFileSync(new URL(`public/social/courses/${level.replace('.', '-')}.jpg`, ROOT));
    let at = 2;
    while (!(jpg[at] === 0xff && jpg[at + 1] >= 0xc0 && jpg[at + 1] <= 0xc2)) at += 2 + jpg.readUInt16BE(at + 2);
    assert.deepEqual([jpg.readUInt16BE(at + 7), jpg.readUInt16BE(at + 5)], [1200, 630], level);
    assert.ok(jpg.length < 200_000, `${level}: small enough for every messenger`);
  }
});
