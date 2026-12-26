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
  assert.match(read(RESULTS), /\{\.\.\.nextStep\} className="flex-1">\s*\{toCoursePage \? courseCta : say\('Start your first lesson', 'Die erste Lektion beginnen'\)\}/, 'an owner starts, nothing is called free');
  assert.match(read(RESULTS), /startCourse && !startCourse\.owned && nextStep\.to === FIRST_LESSON_HREF\s*\? <Button variant="celebrate" size="lg" to=\{FIRST_LESSON_HREF\} className="flex-1">\{say\('Try lesson 1 free'/, 'the free lesson has one name');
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

test('the offer card is built from offers.js and the free first lesson stays for every result', () => {
  const src = read(RESULTS);
  assert.match(src, /import \{ stationFor, EXAM_ROUTE \} from '\.\.\/\.\.\/data\/offers\.js';/);
  assert.doesNotMatch(src, /€\s?\d|\d\s?€|EUR\b/, 'no price typed by hand');
  assert.match(src, /\{placedTicket && \(/);
  assert.match(src, /placedTicket\.owned \? \(\s*<Button className="mt-4" to=\{placedTicket\.to\}>/, 'the course is an SPA route, offered to its owner only');
  assert.match(src, /<Button href=\{placedTicket\.ticketHref\}>/, 'the ticket page is an Astro page: a full load that keeps the tag');
  assert.match(src, /data-placement-price>\{placedTicket\.priceLine\}/);
  assert.match(src, /const guide = placedTicket && courseGuide\[station\.level\];/, 'one name and description per course');
  assert.match(src, /const \{ hasFullCourse \} = useSubscription\(\);/, 'the shared access rule');
  assert.match(src, /<Card interactive as=\{Link\} to=\{FIRST_LESSON_HREF\}/, 'the free first lesson is still offered above A1.1');
  assert.match(src, /<Button to=\{FIRST_LESSON_HREF\}>/, 'and is the main button of an A1.1 result');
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

// ── 4. what stands first, and no prize for nothing (2026-12-26) ─────────────

/** The results screen for one run, as a guest or a learner, in words and elements. */
async function resultScreen({ answers = [], questions, user = null, lang = 'en', listeningScore = null, again = false }) {
  const { loadJsxModule } = await import('./helpers/renderJsx.mjs');
  const { elements, words } = await import('./helpers/screenText.mjs');
  const { sayIn } = await import('../src/lib/uiLanguage.js');
  const shell = (name) => Object.assign(({ children, ...props }) => ({ type: name, props: { ...props, children } }), {});
  let bursts = 0;
  const icons = Object.fromEntries(['Trophy', 'BookOpen', 'RefreshCw', 'Headphones', 'Mic', 'PenTool', 'CheckCircle2', 'Repeat'].map((n) => [n, n]));
  const { default: Results } = await loadJsxModule(RESULTS, {
    react: { useEffect: (run) => { run(); }, useRef: (current) => ({ current }) }, 'react-router-dom': { Link: 'Link' }, 'lucide-react': icons,
    '../../contexts/AuthContext': { useAuth: () => ({ user }) }, '../../contexts/SubscriptionContext': { useSubscription: () => ({ hasFullCourse: () => false }) },
    '../../data/grammarTopics': { getTopicsForLevel }, '../ui/Button.jsx': { default: shell('Button') }, '../ui/Card.jsx': { default: shell('Card') },
    '../ui/Chip.jsx': { default: shell('Chip') }, '../ui/Reveal.jsx': { default: shell('Reveal') }, '../../lib/confetti.js': { default: () => { bursts += 1; } },
    '../../lib/placement.js': { placementSignupHref: () => '/signup?ref=level-test', rememberPlacement() {}, PLACEMENT_REF }, '../../lib/firstRun.js': { placedCourseHref, FIRST_LESSON_HREF },
    './placementResult.js': { focusTopics }, '../../data/marketing.js': await import('../src/data/marketing.js'), '../../data/offers.js': await import('../src/data/offers.js'),
    '../../data/firstParts.js': { firstPartHref, firstPartOf }, '../../data/courseGuide.js': await import('../src/data/courseGuide.js'), '../../data/pricing.js': await import('../src/data/pricing.js'),
    '../CoursePrice.jsx': { usePriceNow: () => Date.parse('2026-12-26T12:00:00Z') }, '../../hooks/useUiText.js': { default: () => ({ lang, say: sayIn(lang) }) },
  }, { URLSearchParams });
  const tree = Results({ placement: calculatePlacement({ answers, questions, listeningScore }), listeningScore, speakingScore: null, guestRun: !user, onRetake() {}, again });
  return { all: elements(tree), text: words(tree), bursts };
}
const answered = (questions, upTo) => questions.filter((q) => upTo.includes(q.level)).map((q) => ({ questionId: q.id, isCorrect: true }));

test('the course with its price and its free try stands before the account, at every level', async () => {
  const questions = drawQuestions(BANK, { random: seeded(4) });
  for (const [bands, level, free] of [[['A1'], 'A1.2', null], [['A1', 'A2'], 'A2.2', '/course/first?level=a2.2'], [['A1', 'A2', 'B1', 'B2'], 'B2.2', '/course/first?level=b2.2']]) {
    const { all, text } = await resultScreen({ questions, answers: answered(questions, bands) });
    const at = (test, what) => { const i = all.findIndex(test); assert.ok(i >= 0, `${level}: ${what} is missing`); return i; };
    assert.ok(text.startsWith(`Your suggested German level ${level}`), text.slice(0, 80));
    const card = at((e) => e.props['data-placement-station'] === level.toLowerCase(), 'the course');
    const price = at((e) => 'data-placement-price' in e.props, 'the price');
    const save = at((e) => 'data-placement-save' in e.props, 'the account');
    assert.ok(card < price && price < save, `${level}: course, price, account`);
    if (free) assert.ok(at((e) => e.props.href === free, 'the free first part') < save);
    // The way back for somebody who guessed: the free first lesson, never the A1.1 course home.
    assert.ok(all.some((e) => 'data-placement-course' in e.props && e.props.to === FIRST_LESSON_HREF));
    assert.ok(!all.some((e) => /^\/course\/a1\.1(\?|$)/.test(e.props.to || e.props.href || '')), `${level}: a door to the A1.1 home`);
  }
});

test('an A1.1 result shows the course, its price and lesson 1 as the free try', async () => {
  const questions = drawQuestions(BANK, { random: seeded(4) });
  for (const lang of ['en', 'de']) {
    const { all, text } = await resultScreen({ questions, answers: answered(questions, ['A1']).slice(0, 2), lang });
    assert.ok(text.includes(coursePriceLine('a1.1', Date.parse('2026-12-26T12:00:00Z'), lang)), text.slice(0, 400));
    const card = all.find((e) => e.props['data-placement-station'] === 'a1.1');
    assert.ok(card, 'the A1.1 card');
    assert.ok(all.findIndex((e) => e.props.to === FIRST_LESSON_HREF) < all.findIndex((e) => 'data-placement-save' in e.props));
    if (lang === 'en') assert.doesNotMatch(text, /Lektion/, 'one word for a lesson in English');
  }
});

test('nothing right: no trophy, no confetti, no tick, and a sentence that says why', async () => {
  const questions = drawQuestions(BANK, { random: seeded(4) });
  const none = await resultScreen({ questions, listeningScore: 0 });
  assert.ok(!none.all.some((e) => ['Trophy', 'CheckCircle2'].includes(e.type)), 'a prize for 0 of 40');
  assert.equal(none.bursts, 0);
  assert.match(none.text, /0\/40 correct/);
  assert.match(none.text, /No answer was right this time/);
  const some = await resultScreen({ questions, answers: answered(questions, ['A1']) });
  assert.ok(some.all.some((e) => e.type === 'Trophy') && some.all.some((e) => e.type === 'CheckCircle2'));
  assert.equal(some.bursts, 1);
  assert.equal((await resultScreen({ questions, answers: answered(questions, ['A1']), again: true })).bursts, 0, 'opened again: no second party');
  assert.doesNotMatch(some.text, /No answer was right/);
});

test('a guest is told that speaking needs an account, a learner that it was skipped', async () => {
  const questions = drawQuestions(BANK, { random: seeded(4) });
  assert.match((await resultScreen({ questions })).text, /Speaking Only with an account/);
  const learner = await resultScreen({ questions, user: { id: 'learner-a' } });
  assert.match(learner.text, /Speaking Skipped/);
  assert.ok(!learner.all.some((e) => 'data-placement-save' in e.props), 'an account is not asked to make one');
});
