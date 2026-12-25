// The level-test results screen (src/components/LevelTest/LevelTestResults.jsx).
//
//   1. "Areas to Focus On" and the "Review …" card name topics up to one band
//      above the result (C-165). Ranked by wrong count alone, an all-skip A1.1
//      run was sent to Relative Clauses and Konjunktiv I; grouped by display
//      name, "Reading Comprehension" linked whichever of four levels was missed
//      first, possibly a paid one.
//   2. The primary button lands in a lesson that is open (C-168): Lektion 1 of
//      the free course for an A1.1 result — the most common one — and the
//      learner's own course for an account that has it.
//   3. Everybody else gets the page of the course their level needs, with its
//      name, description and price (2026-12-25): „Start your first lesson“ led
//      from A1.2 upwards to a locked door. Every figure comes from pricing.js,
//      every name from courseGuide.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { calculatePlacement, focusTopics, topicLink } from '../src/components/LevelTest/placementResult.js';
import { drawQuestions } from '../src/components/LevelTest/drawQuestions.js';
import { FIRST_LESSON_HREF, placedCourseHref } from '../src/lib/firstRun.js';
import { getTopicsForLevel } from '../src/data/grammarTopics.js';
import { stationFor } from '../src/data/offers.js';
import { firstPartHref, firstPartOf } from '../src/data/firstParts.js';
import { fullCourseReason } from '../src/lib/levelEntitlement.js';
import { currentPrice, coursePriceLine, LAUNCH_ENDS_AT, eur, productKeyForLevel } from '../src/data/pricing.js';
import { PLACEMENT_REF } from '../src/lib/placement.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const RESULTS = 'src/components/LevelTest/LevelTestResults.jsx';
const BANK = JSON.parse(read('src/data/levelTestQuestions.json')).questions;

function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── 1. focus topics ─────────────────────────────────────────────────────────

test('an all-skip A1.1 run never shows a B1/B2 chip or Review card', () => {
  for (let seed = 1; seed <= 500; seed++) {
    const questions = drawQuestions(BANK, { random: seeded(seed) });
    const placement = calculatePlacement({ answers: [], questions });
    assert.equal(placement.sublevel, 'A1.1');
    const shown = focusTopics(placement.weakTopics, placement.sublevel);
    assert.ok(shown.length > 0 && shown.length <= 3);
    for (const topic of shown) assert.ok(['A1', 'A2'].includes(topic.level), `seed ${seed}: ${topic.topic} (${topic.level})`);
  }
});

test('focus topics: up to one band above the result, most-missed first, the lower band on a tie', () => {
  const weak = [
    { topic: 'Konjunktiv I', url: '/grammar/b2.1/k/', wrong: 4, level: 'B2' },
    { topic: 'Relative Clauses', url: '/grammar/b1.1/r/', wrong: 3, level: 'B1' },
    { topic: 'Dative', url: '/grammar/a2.1/d/', wrong: 2, level: 'A2' },
    { topic: 'sein', url: '/grammar/a1.1/s/', wrong: 2, level: 'A1' },
    { topic: 'Articles', url: '/grammar/a1.1/a/', wrong: 1, level: 'A1' },
  ];
  assert.deepEqual(focusTopics(weak, 'A1.1').map((t) => t.topic), ['sein', 'Dative', 'Articles']);
  assert.deepEqual(focusTopics(weak, 'A2.2').map((t) => t.topic), ['Relative Clauses', 'sein', 'Dative']);
  assert.deepEqual(focusTopics(weak, 'B1.1').map((t) => t.topic), ['Konjunktiv I', 'Relative Clauses', 'sein']);
  assert.deepEqual(focusTopics([], 'B2.2'), []);
});

test('weak topics are grouped by the page they link, and each link follows its trailing-slash case', () => {
  const reading = BANK.filter((q) => q.type === 'reading');
  const placement = calculatePlacement({ answers: [], questions: reading });
  assert.equal(placement.weakTopics.length, 4, 'one entry per reading level, not one "Reading Comprehension" for four');
  assert.deepEqual(placement.weakTopics.map((t) => t.url), ['/reading/a1.1', '/reading/a2.1', '/reading/b1.1', '/reading/b2.1']);
  for (const q of BANK) {
    const url = topicLink(q.relatedTopicUrl);
    if (url.startsWith('/grammar/')) assert.match(url, /\/$/, `${q.id}: Astro pages end in a slash`);
    else assert.doesNotMatch(url, /\/$|\/(\?|$)|=[^&]*\/$/, `${q.id}: app routes carry no slash (${url})`);
  }
  assert.equal(topicLink('/level/a1.1?tab=vocabulary'), '/level/a1.1?tab=vocabulary', 'the tab survives');
});

test('the screen ranks with focusTopics for both the chips and the Review card', () => {
  const src = read(RESULTS);
  assert.match(src, /const topWeakTopics = focusTopics\(weakTopics, finalSublevel\);/);
  assert.match(src, /\{topWeakTopics\.map\(\(topic, index\) => \(/);
  assert.match(src, /\{topWeakTopics\[0\] && \(/);
  assert.doesNotMatch(src, /\[\.\.\.weakTopics\]\.sort/);
});

// ── 2 & 3. where the result leads, evaluated from the screen's own code ─────

/** The screen's destination block, run with the real modules for one result. */
function destinations(finalSublevel, { priceNow = Date.parse('2026-11-27T12:00:00Z'), purchases = [], lang = 'en' } = {}) {
  const hasFullCourse = (level) => Boolean(fullCourseReason({ profile: { created_at: '2026-12-01T00:00:00Z' }, purchases }, level, priceNow));
  const src = read(RESULTS);
  const block = src.slice(src.indexOf('  const placedCourse = placedCourseHref(finalSublevel);'), src.indexOf('  // The placement hook into the free A1.1 course'));
  assert.ok(block.includes('stationFor(finalSublevel)'), 'the destination block moved');
  return new Function('finalSublevel', 'placedCourseHref', 'getTopicsForLevel', 'stationFor', 'hasFullCourse', 'coursePriceLine', 'priceNow', 'lang', 'PLACEMENT_REF', 'firstPartOf', 'firstPartHref',
    `${block}\nreturn { placedCourse, nextStep, toCoursePage, station, placedTicket, courseComingSoon, freePart };`)(
    finalSublevel, placedCourseHref, getTopicsForLevel, stationFor, hasFullCourse, coursePriceLine, priceNow, lang, PLACEMENT_REF, firstPartOf, firstPartHref);
}
const bought = (level) => [{ product_key: productKeyForLevel(level), status: 'active', created_at: '2026-12-02T00:00:00Z' }];

test('an A1.1 result starts Lektion 1 of the free course (a router link), with no offer', () => {
  const d = destinations('A1.1');
  assert.deepEqual(d.nextStep, { to: FIRST_LESSON_HREF });
  assert.equal(d.toCoursePage, false);
  assert.equal(FIRST_LESSON_HREF, '/course/a1.1/l/1');
  assert.equal(d.placedTicket, null);
  assert.equal(d.courseComingSoon, null);
  assert.match(read(RESULTS), /<Button variant="celebrate" size="lg" \{\.\.\.nextStep\} className="flex-1">\s*\{toCoursePage \? courseCta : say\('Start your first lesson', 'Die erste Lektion beginnen'\)\}/);
});

const HIGHER = ['A1.2', 'A2.1', 'A2.2', 'B1.1', 'B1.2', 'B2.1', 'B2.2'];

test('without the course every result from A1.2 up leads to its course page, priced from pricing.js', () => {
  for (const level of HIGHER) {
    const lower = level.toLowerCase();
    // Owning the neighbour opens nothing here: a purchase opens only its own course.
    for (const purchases of [[], bought(lower === 'a1.2' ? 'a2.1' : 'a1.2')]) {
      const d = destinations(level, { purchases });
      assert.equal(d.placedTicket.owned, false, level);
      assert.deepEqual(d.nextStep, { href: d.placedTicket.ticketHref }, `${level}: never a lesson behind a purchase`);
      assert.equal(d.toCoursePage, true);
      assert.equal(d.freePart, lower === 'a1.2' ? null : `/course/first?level=${lower}`, `${level}: its free first part, where the course has one`);
      assert.ok(d.placedTicket.priceLine.includes(eur(currentPrice(lower, '2026-11-27'))), `${level}: current price from pricing.js`);
      assert.equal(d.placedTicket.priceLine, coursePriceLine(lower, '2026-11-27'));
      const u = new URL(d.placedTicket.ticketHref, 'https://deutsch-meister.de');
      assert.equal(u.pathname, stationFor(lower).coursePage, 'the Astro ticket page (trailing slash)');
      assert.match(u.pathname, /\/$/);
      assert.equal(u.searchParams.get('ref'), PLACEMENT_REF);
      assert.equal(u.searchParams.get('utm_medium'), 'onsite');
      assert.equal(u.searchParams.get('utm_content'), lower);
      assert.equal(d.courseComingSoon, null);
    }
    assert.equal(destinations(level, { lang: 'de' }).placedTicket.priceLine, coursePriceLine(lower, '2026-11-27', 'de'));
  }
  const src = read(RESULTS);
  // The note names the level, then the shared exam-route copy (offers.js, no price:
  // tests/telc-pilot-gate.test.mjs). No AI Practice route is offered any more.
  assert.match(src, /<p[^>]*data-placement-coming-soon>\{courseComingSoon\} \{EXAM_ROUTE\.body\}<\/p>/);
  assert.doesNotMatch(src, /proHref|data-placement-pro/);
});

test('an account that has the course opens it from the result', () => {
  for (const level of HIGHER) {
    const lower = level.toLowerCase();
    const d = destinations(level, { purchases: bought(lower) });
    const start = lower === 'a1.2' ? '/course/a1.2/l/1' : `/course/${lower}`;
    assert.equal(d.placedTicket.owned, true, level);
    assert.equal(d.placedTicket.to, start);
    assert.deepEqual(d.nextStep, { to: start }, `${level}: the course, not a grammar slug`);
    assert.equal(d.toCoursePage, false);
    assert.equal(d.freePart, null, `${level}: an owner is not asked to try the course`);
  }
});

test('the offer card is built from offers.js and the A1.1 card stays for every result', () => {
  const src = read(RESULTS);
  assert.match(src, /import \{ stationFor, EXAM_ROUTE \} from '\.\.\/\.\.\/data\/offers\.js';/);
  assert.doesNotMatch(src, /€\s?\d|\d\s?€|EUR\b/, 'no price typed by hand');
  assert.match(src, /\{placedTicket && \(/);
  assert.match(src, /placedTicket\.owned \? \(\s*<Button className="mt-4" to=\{placedTicket\.to\}>/, 'the course is an SPA route, offered to its owner only');
  assert.match(src, /<Button href=\{placedTicket\.ticketHref\}>/, 'the ticket page is an Astro page: a full load that keeps the tag');
  assert.match(src, /data-placement-price>\{placedTicket\.priceLine\}/);
  assert.match(src, /const guide = placedTicket && courseGuide\[station\.level\];/, 'one name and description per course');
  assert.match(src, /const \{ hasFullCourse \} = useSubscription\(\);/, 'the shared access rule');
  assert.match(src, /<Card interactive as=\{Link\} to=\{courseHref\}/, 'the free A1.1 card is still offered');
});

// The results screen uses the same clock as every other SPA price surface.
test('the placed-course price changes at the launch boundary with its launch label', () => {
  const end = Date.parse(LAUNCH_ENDS_AT);
  for (const now of [end, end + 1000]) {
    const d = destinations('A1.2', { priceNow: now });
    assert.equal(d.placedTicket.priceLine, coursePriceLine('a1.2', now));
    assert.ok(d.placedTicket.priceLine.includes(eur(currentPrice('a1.2', now))));
    assert.equal(d.placedTicket.priceLine.includes('launch price'), now === end);
  }
  assert.match(read(RESULTS), /const priceNow = usePriceNow\(\);/);
});
