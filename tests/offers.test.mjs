// Guard suite for the offer layer (src/data/offers.js + its Astro twin) and the
// v4 homepage that renders it (docs/redesign-2026-10/strategy.md).
//
//   1. Every station says what the commerce layer says: status from pricing.js,
//      price derived, the free stop is A1.1, "Im Bau" levels are never sold.
//   2. The content facts a ticket states are counted, not typed: the lessons,
//      checkpoints and lesson times are recounted from the live curricula.
//   3. The fit chooser and the course pages describe a level in the same words.
//   4. The claims this business does not make never appear on an offer
//      surface: no "most popular", scarcity, countdown, guarantee, learner
//      counts or testimonials.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  STATIONS, TICKET_STATIONS, FIT_CHOICES, FREE_COURSE_HREF, stationFor, ticketLines, planLine, OFFER_FAQ,
} from '../src/data/offers.js';
import { COMING_SOON_LEVELS, COURSE_PRO_DAYS, ALL_LEVELS, currentPrice, coursePriceLine, productKeyForLevel } from '../src/data/pricing.js';
import { PRO_WRITING_EVALUATIONS_PER_MONTH, PRO_DAILY_LIMIT } from '../src/data/marketing.js';
import { LEVEL_OUTCOME_EN, SITUATIONAL_COURSES } from '../src/data/courseContents.js';
import { curriculumFor } from '../src/data/curricula/index.js';
import { courseMinutesEstimate } from '../src/data/curricula/a11.meta.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

test('stations follow the commerce layer: current ticket prices, Im Bau never sold', () => {
  assert.deepEqual(STATIONS.map((s) => s.level), ALL_LEVELS);
  for (const s of STATIONS) {
    if (COMING_SOON_LEVELS.includes(s.level)) {
      assert.equal(s.status, 'building', `${s.code} is coming soon`);
    } else {
      assert.equal(s.status, 'ticket');
      assert.equal(s.price, currentPrice(s.level));
      assert.equal(s.priceLabel, coursePriceLine(s.level));
      assert.equal(s.productKey, productKeyForLevel(s.level));
    }
    assert.match(s.coursePage, /^\/courses\/[ab][12]-[12]\/$/, 'course pages carry the trailing slash');
  }
  assert.ok(TICKET_STATIONS.every((s) => s.status === 'ticket'));
  assert.equal(FREE_COURSE_HREF, '/course/a1.1');
});

test('the course facts are recounted from the curriculum a buyer opens', () => {
  for (const [level, facts] of Object.entries(SITUATIONAL_COURSES)) {
    const curriculum = curriculumFor(level);
    assert.deepEqual(facts, {
      lessons: curriculum.lektionen.length, checkpoints: curriculum.checkpoints.length, minutes: courseMinutesEstimate(curriculum),
    }, `${level}: refresh SITUATIONAL_COURSES in courseContents.js`);
  }
  for (const s of TICKET_STATIONS) {
    assert.ok(s.plan, `${s.code} says what the course is`);
    if (s.plan.chapters) {
      assert.equal(s.plan.chapters, 12);
      assert.equal(s.plan.units, ({'a2.1':22, 'a2.2':28, 'b1.1':30, 'b1.2':37, 'b2.1':39, 'b2.2':39})[s.level]);
      assert.match(planLine(s), new RegExp(`12 chapters and ${s.plan.units} units`));
      continue;
    }
    assert.equal(planLine(s), `${s.plan.lessons} lessons, ${s.plan.checkpoints} checkpoints and a final test.`);
  }
  assert.deepEqual(Object.keys(SITUATIONAL_COURSES), TICKET_STATIONS.filter((s) => !s.plan.chapters).map((s) => s.level));
});

test('no offer describes the retired 28-day plans, and the lesson time is named as our estimate', () => {
  const text = [...TICKET_STATIONS.flatMap((s) => [planLine(s), ...ticketLines(s.level).map((l) => l.body)]), ...OFFER_FAQ.map((f) => f.a)].join(' ');
  assert.doesNotMatch(text, /28-day|plan day|\d+ steps|words for review|speaking missions/);
  const { a: time } = OFFER_FAQ.find((f) => /little time/.test(f.q));
  for (const level of ['a1.1', 'a1.2']) {
    const { lo, hi } = courseMinutesEstimate(curriculumFor(level));
    assert.ok(time.includes(level.toUpperCase()) && time.includes(`${lo} to ${hi} minutes (our estimate)`), `${level}: ${time}`);
  }
});

test('every ticket line states derived figures, never typed ones', () => {
  for (const s of TICKET_STATIONS) {
    const lines = ticketLines(s.level);
    assert.equal(lines.length, 4);
    const text = lines.map((l) => `${l.title} ${l.body}`).join(' ');
    for (const fact of [COURSE_PRO_DAYS, PRO_WRITING_EVALUATIONS_PER_MONTH, PRO_DAILY_LIMIT, ...(s.plan.chapters ? [s.plan.chapters, s.plan.units] : [`${s.plan.lessons} lessons`, `${s.plan.checkpoints} checkpoints`])]) {
      assert.ok(text.includes(String(fact)), `${s.code}: the ticket states ${fact}`);
    }
    assert.match(text, /No subscription/);
    for (const l of lines) assert.match(l.removes, /^[a-z].*\.$/, 'removes completes "No more …"');
  }
  assert.equal(ticketLines('a1.1').length, 4, 'A1.1 is a paid course with a free first Lektion');
  assert.equal(ticketLines('b1.1').length, 4);
  assert.deepEqual(ticketLines('invalid'), []);
});

test('the fit chooser points each answer at the next stop, in the course pages’ words', () => {
  for (const c of FIT_CHOICES) {
    if (!c.level) continue;
    const s = stationFor(c.level);
    assert.ok(s && s.status !== 'building', `${c.id} points at an open stop`);
    if (c.level !== 'a1.1') {
      const previous = ALL_LEVELS[ALL_LEVELS.indexOf(c.level) - 1];
      assert.equal(c.detail, LEVEL_OUTCOME_EN[previous], `${c.id}: quotes the ${previous} outcome`);
    }
  }
  assert.ok(FIT_CHOICES.some((c) => c.level === null), 'there is a route for visitors past A2');
});

const OFFER_SURFACES = [
  'src/data/offers.js',
  'astro-site/src/pages/pricing.astro',
  'astro-site/src/pages/courses/index.astro',
  'astro-site/src/pages/courses/[level].astro',
  ...readdirSync(join(ROOT, 'astro-site/src/components/concept')).map((f) => `astro-site/src/components/concept/${f}`),
  'astro-site/src/pages/index.astro',
  ...readdirSync(join(ROOT, 'astro-site/src/components/linie')).map((f) => `astro-site/src/components/linie/${f}`),
];

test('offer surfaces make none of the claims this business does not make', () => {
  const banned = [
    [/most popular|best[- ]?seller|bestseller/i, 'popularity without evidence'],
    [/only \d+ (left|spots|seats)|limited (time|offer|spots)|selling fast|almost gone/i, 'scarcity'],
    [/count ?down|offer ends|ends (today|tonight|in \d)|expires in/i, 'a deadline'],
    [/guarantee|guaranteed|pass rate|you will pass|fluent in \d/i, 'an outcome promise'],
    [/\b\d[\d,.]*\+? (learners|students|users|customers|members)\b/i, 'a usage count'],
    [/testimonial|★|⭐|rated \d/i, 'testimonials or ratings'],
  ];
  for (const file of OFFER_SURFACES) {
    const src = read(file).replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '');
    for (const [re, what] of banned) assert.doesNotMatch(src, re, `${file}: ${what}`);
  }
  // Refunds are an owner decision (strategy.md): no refund promise on a sales surface yet.
  for (const item of OFFER_FAQ) assert.doesNotMatch(`${item.q} ${item.a}`, /refund|money[- ]back/i);
});

test('a Buy button renders only behind a checkout id, and never for an unbuilt course', () => {
  const src = read('astro-site/src/components/concept/PurchaseDoor.astro');
  assert.match(src, /course\?\.variantId \?/);
  assert.match(src, /data-course-variant=\{course.variantId\}/);
  assert.ok(src.indexOf('course?.comingSoon ?') < src.indexOf('course?.variantId ?'));
  const variants = read('astro-site/src/lib/courseVariants.js');
  assert.match(variants, /c\.comingSoon \? ''/);
});

test('pricing separates course ownership and included tools while preserving existing subscribers', () => {
  const pricing = read('astro-site/src/pages/pricing.astro');
  assert.match(pricing, /Each purchase opens that course only/);
  assert.match(pricing, /COURSE_PRO_DAYS/);
  // The line for them names the older subscription and leads to its own page (2026-12-26); their access is decided in
  // SubscriptionContext and is untouched by the wording.
  assert.match(pricing, /Older AI Practice subscription\? <a href=\{BILLING_PORTAL_URL\}>Manage or cancel it here<\/a>/);
  assert.match(pricing, /BILLING_PORTAL_URL/);
  assert.match(read('src/pages/PodcastsPage.jsx'), /isLevelFree\(level\) \|\|/);
});
