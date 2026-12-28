// The static shop pages as one shop (2026-12-26): the homepage shows the product, one buy button has one name, every
// course has a free try beside its price, /pricing/ opens where the visitor comes from, and the telc B1 page sells the
// courses that exist. Figures are added up again from the course data, so no sentence can outlive them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as marketing from '../src/data/marketing.js';
import { SELLABLE_LEVELS } from '../src/data/pricing.js';
import { courseBoxLines, stationFor } from '../src/data/offers.js';
import { firstParts, firstPartHref, firstPartOf } from '../src/data/firstParts.js';
import { outlines } from '../src/data/courseOutlines.js';
import { EXAM_TRACKS } from '../src/data/examTracks.js';
import { CURRICULUM_A11 } from '../src/data/curricula/a11.js';
import { CURRICULUM_A12 } from '../src/data/curricula/a12.js';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const C = 'astro-site/src/components/concept/';
const home = read('astro-site/src/pages/index.astro');
const course = read('astro-site/src/pages/courses/[level].astro');
const pricing = read('astro-site/src/pages/pricing.astro');
const ladder = read(`${C}Ladder.astro`);
const layout = read('astro-site/src/layouts/Layout.astro');
const hub = read('astro-site/src/pages/pruefung/[slug].astro');
const count = (text, part) => text.split(part).length - 1;

test('8 courses and 219 lessons and units: added up again from the courses themselves', () => {
  assert.equal(SELLABLE_LEVELS.length, marketing.LEVEL_COUNT);
  const a1 = CURRICULUM_A11.lektionen.length + CURRICULUM_A12.lektionen.length;
  const units = SELLABLE_LEVELS.filter((level) => !level.startsWith('a1')).map((level) => stationFor(level).plan.units);
  assert.equal(a1, 24);
  assert.deepEqual(units, [22, 28, 30, 37, 39, 39]);
  assert.equal(a1 + units.reduce((sum, n) => sum + n, 0), marketing.COURSE_UNIT_COUNT);
  assert.deepEqual(Object.values(outlines).map((o) => o.units), units, 'the course outlines say the same');
  assert.deepEqual(Object.values(firstParts).map((p) => p.units), units, 'and so does the list of the free parts');
});

test('The strip on the homepage shows the product; the library counts stand in the library', () => {
  const strip = read(`${C}ProofCounts.astro`);
  assert.match(strip, /String\(LEVEL_COUNT\)/);
  assert.match(strip, /String\(COURSE_UNIT_COUNT\)/);
  assert.match(strip, /big: 'Pay once', small: 'per course, no subscription'/);
  assert.match(strip, /FREE_LESSON_LABEL\} free`, small: 'no account needed'/);
  assert.doesNotMatch(strip, /GRAMMAR_TOPIC_COUNT|VOCAB|READING|LISTENING/, 'the free library is not the product');
  const library = read(`${C}FreeLibrary.astro`);
  for (const name of ['GRAMMAR_TOPIC_COUNT', 'READING']) assert.match(library, new RegExp(name), name);
  assert.match(home, /<Levels \/>[\s\S]*<FreeLibrary \/>/);
  assert.match(home, /<summary id="goals-h">[^<]+<\/summary>\s*<ProofCounts \/>\s*<RouteBand \/>\s*<Offers \/>/);
  assert.equal(count(home, '<ProofCounts />'), 1);
});

test('The homepage ends with one main action and one quiet one; the team has a place of its own', () => {
  const close = home.slice(home.indexOf('data-home-close'), home.indexOf('<CourseCheckout />'));
  assert.ok(close.length > 200);
  assert.equal(count(close, 'class="c4-button"'), 1);
  assert.match(close, /<a href="\/course\/a1\.1\/l\/1" class="c4-button"[^>]*>Try lesson 1 free /);
  assert.equal(count(close, 'class="c4-text-link"'), 1);
  assert.match(close, /<a href="\/courses\/" class="c4-text-link">See all courses →<\/a>/);
  assert.equal(count(home, '<TeamLine band />'), 1);
  // The first course's card is about the course. Only the hand-written Arabic page, which visitors do not get, keeps the line there.
  assert.deepEqual([...read(`${C}HomeDoors.astro`).matchAll(/\{?[^\n{]*<TeamLine/g)].map((m) => m[0].trim()), ['{arabic && <TeamLine']);
});

test('The exam card links every exam page', () => {
  const doors = read(`${C}HomeDoors.astro`);
  assert.equal(EXAM_TRACKS.length, 6);
  assert.match(doors, /EXAM_TRACKS\.map\(\(track\) => <li><a href=\{`\/pruefung\/\$\{track\.slug\}\/`\}/);
  assert.match(doors, /<a href="\/pruefung\/" class="c4-button c4-button-outline">/);
});

test('One buy button, one name, one line on what comes next', () => {
  const course = read(`${C}PurchaseDoor.astro`);
  const product = read(`${C}ProductDoor.astro`);
  assert.match(course, />Get the \{course\.code\} course <span aria-hidden="true">→<\/span><\/button>/);
  assert.match(course, /\{next && <p class="c4-next" data-anon-only data-buy-next>\{BUY_NEXT_EN\}<\/p>\}/);
  assert.match(product, />Get \{product\.name\} <span aria-hidden="true">→<\/span><\/button><p class="c4-next" data-anon-only data-buy-next>\{BUY_NEXT_EN\}<\/p>/);
  for (const door of [course, product]) assert.doesNotMatch(door, />\s*(Buy|Order|Unlock)\b/);
  assert.equal(marketing.BUY_NEXT_EN, 'Next: create a free account, then pay.');
  for (const line of [marketing.BUY_NEXT_EN, marketing.BUY_NEXT_DE, marketing.BUY_NEXT_AR]) assert.ok(line.length > 20 && !/€|\d/.test(line));
  // The line is true because the checkout script opens the sign-up page first when nobody is signed in.
  assert.match(read('astro-site/src/components/CourseCheckout.astro'), /signup|\/register|buyHref|setBuyIntent|dm_buy_intent/i);
});

test('All eight course pages say the same four sentences in the price box', () => {
  assert.equal(count(course, 'courseBoxLines(level).map((line) => <li>{line}</li>)'), 2, 'both kinds of course page');
  const [first, ...others] = SELLABLE_LEVELS.map(courseBoxLines);
  assert.equal(first.length, 4);
  for (const lines of others) assert.deepEqual(lines.slice(1), first.slice(1));
  assert.equal(first[1], 'Pay once for this course only, no subscription');
  for (const level of SELLABLE_LEVELS) assert.match(courseBoxLines(level)[0], /^12 (lessons|chapters · \d+ units) · 4 checkpoints · 1 final test$/, level);
  const boxes = [...course.matchAll(/<aside class="c4-level-price"[\s\S]*?<\/aside>/g)].map((m) => m[0].replace(/\s+/g, ' '));
  assert.equal(boxes.length, 2);
  assert.equal(boxes[0], boxes[1], 'the box itself is the same, too');
});

test('Refund and payment method: an empty place, never an invented sentence', () => {
  for (const note of [marketing.REFUND_NOTE, marketing.PAYMENT_NOTE]) {
    assert.deepEqual(Object.keys(note), ['en', 'de']);
    assert.equal(Boolean(note.en), Boolean(note.de), 'both languages or none');
  }
  assert.match(read(`${C}OwnerNotes.astro`), /\[PAYMENT_NOTE\.en, REFUND_NOTE\.en\]\.filter\(Boolean\)/);
  assert.equal(count(course, '<OwnerNotes />'), 4);
  assert.equal(count(ladder, '<OwnerNotes />'), 1);
  // As long as the owner has written nothing, no page of the shop promises money back.
  if (!marketing.REFUND_NOTE.en) for (const text of [home, course, pricing, ladder]) assert.doesNotMatch(text, /refund|money[- ]back/i);
});

test('A free try stands beside every price, and it opens the lesson itself', () => {
  assert.match(ladder, /<PurchaseDoor level=\{level\} surface="ladder_level" \/>\s*<FreePart level=\{level\} surface="ladder_free" \/>/);
  assert.equal(count(course, '<FreePart level={level}'), 4);
  const free = read(`${C}FreePart.astro`);
  for (const level of SELLABLE_LEVELS) {
    if (level.startsWith('a1')) assert.match(free, new RegExp(`\\{level === '${level.replace('.', '\\.')}' && <div data-buyer-only data-free-part=\\{level\\}>\\s*<a href="/course/a1\\.1/l/1"`), level);
    else {
      assert.ok(firstPartOf(level), level);
      assert.equal(firstPartHref(level), `/course/first?level=${level}`);
    }
  }
  assert.match(free, /level === 'a1\.2'[\s\S]*Try A1\.1 lesson 1 free/, 'A1.2 has no free part and says so');
  assert.deepEqual(Object.keys(firstParts), SELLABLE_LEVELS.filter((level) => !level.startsWith('a1')));
  for (const [name, text] of Object.entries({ pricing, promise: read(`${C}PromiseBand.astro`) })) {
    for (const [, href] of text.matchAll(/<a[^>]*href="([^"]+)"[^>]*>Try lesson 1 free/g)) assert.equal(href, '/course/a1.1/l/1', name);
    assert.match(text, /href="\/course\/a1\.1\/l\/1"/, name);
  }
  assert.match(pricing, /Older AI Practice subscription\? <a href=\{BILLING_PORTAL_URL\}>Manage or cancel it here<\/a>/);
});

test('/pricing/ opens at the level of the page before it', () => {
  const script = ladder.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/<HTML(?:Button)?Element>/g, '').replace(/: HTMLButtonElement/g, '');
  const opened = (referrer) => {
    const buttons = ['A1', 'A2', 'B1', 'B2', ''].map((band) => ({ dataset: { band }, addEventListener() {}, setAttribute(k, v) { this[k] = v; } }));
    const courses = ['A1', 'A1', 'A2', 'A2', 'B1', 'B1', 'B2', 'B2'].map((courseBand) => ({ dataset: { courseBand }, hidden: false }));
    const root = { querySelector: () => ({ hidden: true }), querySelectorAll: (sel) => (sel === '[data-band]' ? buttons : courses) };
    vm.runInNewContext(script, { document: { referrer, querySelectorAll: () => [root] }, location: { origin: 'https://deutsch-meister.de' }, URL, String, Boolean });
    const on = buttons.filter((b) => b['aria-pressed'] === 'true');
    assert.equal(on.length, 1, referrer);
    assert.deepEqual([...new Set(courses.filter((c) => !c.hidden).map((c) => c.dataset.courseBand))], [on[0].dataset.band], referrer);
    return on[0].dataset.band;
  };
  const site = 'https://deutsch-meister.de';
  for (const [from, band] of [
    [`${site}/courses/b1-1/`, 'B1'], [`${site}/ar/courses/a2-2/`, 'A2'], [`${site}/course/b2.1/l/3`, 'B2'], [`${site}/pruefung/telc-b1/`, 'B1'],
    [`${site}/courses/`, 'A1'], [`${site}/`, 'A1'], ['', 'A1'], ['https://example.org/courses/b2-1/', 'A1'],
  ]) assert.equal(opened(from), band, from);
});

test('An exam page without a plan on sale sells the two courses of its level', () => {
  assert.match(hub, /const sellsCourses = !hub\.courseHref \|\| planClosed;/, 'telc B1, Goethe B1, DTZ and telc B2');
  const section = hub.slice(hub.indexOf('data-exam-courses>'), hub.indexOf('</section>', hub.indexOf('data-exam-courses>')));
  assert.ok(section.length > 300);
  assert.match(section, /Die passenden Kurse: \{levelCourses\.map/);
  assert.doesNotMatch(section, /nicht mehr buchbar|Tage-Plan|Komplettvorbereitung|Fahrplan/, 'a closed plan is no argument for a course');
  assert.match(section, /<CoursePrice level=\{course\.level\} language="de" compact \/>/);
  assert.match(section, /<a href=\{course\.coursePage\} class=\{BTN_PRIMARY\}>Zum \{course\.code\}-Kurs<\/a>/);
  assert.match(section, /href=\{firstPartHref\(course\.level\)\}[^>]*>Ersten Teil kostenlos testen<\/a>/);
  assert.match(section, /Sie sind keine Prüfungskurse\./);
});

test('The bar with the buy button on the phone stays out of the way', () => {
  const bar = read(`${C}BuyBar.astro`);
  assert.equal(count(course, '<BuyBar level={level} />'), 2);
  assert.equal(count(course, 'data-buy-start'), 2);
  assert.equal(count(course, 'data-buy-close'), 2);
  // It stands between the two boxes, so the Tab key reaches it while it is on the screen.
  for (const part of course.split('data-buy-start').slice(1)) assert.ok(part.indexOf('<BuyBar') > 0 && part.indexOf('<BuyBar') < part.indexOf('data-buy-close'));
  assert.match(bar, /\{course\?\.variantId && <aside/, 'no bar without a real checkout');
  assert.match(bar, /bottom: var\(--dm-consent-h, 0px\)/, 'above the cookie question');
  assert.match(bar, /visibility: hidden/, 'a closed bar is out of the Tab order');
  assert.match(bar, /\.buy-bar\[data-open\] \{ transform: none; visibility: visible;/);
  assert.match(bar, /html\.buy-bar-open\) \{ scroll-padding-bottom:/);
  assert.match(bar, /!document\.querySelector\('\[data-course-return-bar\]'\)/, 'never two bars');
  assert.match(bar, /prefers-reduced-motion: reduce/);
  assert.match(bar, /@media \(max-width: 800px\)/);
});

test('The header: the library is a menu item, one main button, one language link in the account group', () => {
  const menu = layout.slice(layout.indexOf('class="c4-desktop-nav"'), layout.indexOf('class="c4-nav-account"'));
  assert.match(menu, /<a class="c4-library-link c4-library-wide"[^>]*>\{libraryLabel\}<\/a>/);
  assert.match(layout, /const libraryLabel = lang === 'ar' \? '[^']+' : 'Free library';/);
  assert.equal(count(layout, '>Try lesson 1 free</a>'), 2, 'row and phone menu');
  assert.doesNotMatch(layout, />Try A1\.1 lesson 1 free</);
  for (const [, tag] of layout.matchAll(/(<a [^>]*>)Try lesson 1 free<\/a>/g)) assert.match(tag, /href="\/course\/a1\.1\/l\/1" data-anon-only/);
  assert.equal(count(layout, 'c4-language-link'), 1);
});

test('A1.1: adult Ana and a Bremen tram stand beside "Transport and travel"', () => {
  const sales = read('astro-site/src/data/salesCurriculum.js');
  assert.match(sales, /name: 'bremen-tram', alt: 'Ana in Bremen with a tram outside the town hall\.'/);
  assert.doesNotMatch(sales, /an otter|a badger|a11\/l10-bahnhof/);
  assert.ok(read(`${C}Scene.astro`).includes('/bremen/journey/0.webp'));
  assert.match(read(`${C}Scene.astro`), /a11\//);
});

test('Course pages on the phone: nothing below 12 pixels, bubbles inside, links on one line', () => {
  const css = read('astro-site/src/styles/course-page.css') + read('astro-site/src/styles/concept4.css');
  for (const [, size] of css.matchAll(/font-size:\s*(\.?\d*\.?\d+)rem/g)) assert.ok(Number(size) >= 0.75, `${size}rem is below 12 px`);
  assert.match(css, /\.c4-lesson-number \{[^}]*2rem/);
  const story = read(`${C}CourseStory.astro`);
  assert.doesNotMatch(story, /margin-(right|inline-end):\s*-/, 'no bubble is pushed over the edge');
});
