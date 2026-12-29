// THE offer layer — what each station of the line sells, in words a buyer can
// check. "Die Linie" (docs/redesign-2026-10/strategy.md): the CEFR ladder is a
// transit line of eight stations; A1.1 is the free first stop, every buyable
// level is a one-time ticket, and the levels still being rebuilt are "Im Bau".
//
// DUPLICATED between the SPA and the Astro site (byte-identical, enforced by
// scripts/check-duplicates.mjs). The homepage, /pricing/, /courses/ and the
// app's checkout and success screens all describe the same ticket from here.
//
// RULE: derive, never retype. Every price comes from pricing.js, every limit
// and count from marketing.js, every content figure from courseContents.js.
// tests/offers.test.mjs checks that each line below still says what the data
// says, and bans the claims this business does not make: no "most popular",
// no scarcity, no countdowns, no outcome or pass guarantees, no learner counts.
//
// Whether a ticket can be BOUGHT is not decided here: that is the checkout id
// (courseVariants.js on the static site, lemonsqueezy.js in the app). A ticket
// whose id is unset renders without a Buy button — never a dead checkout.
import {
  ALL_LEVELS, COMING_SOON_LEVELS, COURSE_PRO_DAYS, LEVEL_COURSES, MONTHLY_PRICE_EUR, PLANS,
  COURSES as EXAM_COURSES, eur, productKeyForLevel, currentPrice, coursePriceLine,
} from './pricing.js';
import {
  LEVELS, LEVEL_COUNT, PRO_DAILY_LIMIT, PRO_SPEAKING_SESSIONS_PER_MONTH, PRO_INCLUDED_SESSION_MINUTES, PRO_WRITING_EVALUATIONS_PER_MONTH,
  ANON_DAILY_LIMIT, FREE_DAILY_LIMIT, FREE_LESSON_LABEL, PLACEMENT_TEST_MINUTES,
} from './marketing.js';
import { outlines } from './courseOutlines.js';
import { COURSE_CONTENTS, LEVEL_OUTCOME_EN, SITUATIONAL_COURSES, levelToSlug } from './courseContents.js';

/** The free first stop. Its course needs no account (src/config/freeTier.js). */
export const FREE_LEVEL = 'a1.1';

/** The door every "start free" link uses (tests/astro-course-front-door.test.mjs). */
export const FREE_COURSE_HREF = '/course/a1.1';

/**
 * One station per sub-level, ladder order.
 *   status 'free'     — the free first stop
 *   status 'ticket'   — priced and buyable once its checkout id is set
 *   status 'building' — "Im Bau": listed, priced, not sold (COMING_SOON_LEVELS)
 */
export const STATIONS = ALL_LEVELS.map((level, index) => {
  const meta = LEVELS[index];
  const course = LEVEL_COURSES[productKeyForLevel(level)] || null;
  const status = COMING_SOON_LEVELS.includes(level) ? 'building' : 'ticket';
  return {
    level,
    code: meta.code,
    band: meta.band,
    name: meta.subtitle,
    outcome: LEVEL_OUTCOME_EN[level],
    status,
    productKey: course ? course.key : null,
    get price() { return course ? currentPrice(level) : null; },
    get priceLabel() { return course ? coursePriceLine(level) : null; },
    plan: outlines[level] ? { chapters: outlines[level].lessons.length, units: outlines[level].units } : SITUATIONAL_COURSES[level] || null,
    contents: COURSE_CONTENTS[level],
    coursePage: `/courses/${levelToSlug(level)}/`,
    index,
  };
});

export const stationFor = (level) => STATIONS.find((s) => s.level === String(level || '').toLowerCase()) || null;

/** Stations a visitor can buy (once their checkout id is set). */
export const TICKET_STATIONS = STATIONS.filter((s) => s.status === 'ticket');

/** Short status line under a station's code — what it costs and how. */
export const stationStatusLine = (station) => {
  if (station.status === 'free') return 'Free · no account';
  if (station.status === 'building') return 'Coming next';
  return `Pay once · this course, yours to keep`;
};

/** What one level's course is, in one honest line. */
export const planLine = (station) => {
  if (!station.plan) return null;
  const { chapters, units, lessons, checkpoints } = station.plan;
  if (chapters) return `${chapters} chapters and ${units} units, with four checkpoints and a final test.`;
  return `${lessons} lessons, ${checkpoints} checkpoints and a final test.`;
};

/** The four ticks under the price: the same sentences on all eight course pages, only the figures differ. */
export const courseBoxLines = (level) => {
  const { chapters, units, lessons, checkpoints } = stationFor(level).plan;
  return [
    chapters ? `${chapters} chapters · ${units} units · 4 checkpoints · 1 final test` : `${lessons} lessons · ${checkpoints} checkpoints · 1 final test`,
    'Pay once for this course only, no subscription',
    'Yours to keep: lessons, tests and review',
    `${COURSE_PRO_DAYS} days of AI Practice within usage limits`,
  ];
};

/**
 * What one ticket carries. Each line names the obstacle it removes — the
 * reason it belongs in the bundle — so the ticket reads as a plan, not a pile
 * of bonuses. `removes` completes the phrase "No more …". Counts come from the
 * data; nothing here is a valuation.
 */
export const ticketLines = (level) => {
  const s = stationFor(level);
  if (!s || s.status !== 'ticket') return [];
  return [
    {
      key: 'plan',
      title: `${s.code}, yours to keep`,
      body: s.plan?.chapters ? planLine(s) : `${planLine(s)} The course stays yours. AI Practice is included for ${COURSE_PRO_DAYS} days.`,
      removes: 'guessing what to study next.',
    },
    {
      key: 'pro',
      title: `${COURSE_PRO_DAYS} days of AI Practice on board`,
      body: `AI speaking practice, ${PRO_WRITING_EVALUATIONS_PER_MONTH} writing feedbacks a month and ${PRO_DAILY_LIMIT} Sentence X-Ray analyses a day.`,
      removes: 'practising speaking and writing with no one to correct you.',
    },
    {
      key: 'terms',
      title: 'One payment. No subscription.',
      body: `Nothing renews and nothing is charged again. When the ${COURSE_PRO_DAYS} days end, ${s.code} stays yours and AI Practice goes back to the free allowance.`,
      removes: 'paying every month for a level you finish once.',
    },
    {
      key: 'progress',
      title: 'Your progress, saved',
      body: 'Resume your lesson on another device. Practice recordings and unfinished test answers stay in your current session.',
      removes: 'starting over on a new device.',
    },
  ];
};

/** AI Practice, framed against the ticket: optional practice alongside a course. */
export const PRO_OFFER = {
  onSale: false,
  monthly: PLANS.monthly,
  yearly: PLANS.yearly,
  lines: [
    'Existing subscribers keep their current access',
    `${PRO_WRITING_EVALUATIONS_PER_MONTH} AI writing feedbacks a month`,
    'AI speaking practice',
    `${PRO_DAILY_LIMIT} Sentence X-Ray analyses a day`,
    'Cancel anytime in the billing portal',
  ],
  monthlyLabel: `${eur(MONTHLY_PRICE_EUR)} a month`,
};

/** A one-line, derived comparison the ticket may carry: AI Practice alone, per month. */
export const proAloneLine = () => 'New AI Practice subscriptions are off sale. Each course includes its own days of AI Practice.';

/** The separate telc B1 exam course (its own page). */
export const EXAM_COURSE = EXAM_COURSES.telc_b1_komplett;

/**
 * "Where do you get on?" — what you can already do decides the stop. Each
 * answer quotes the PREVIOUS level's outcome line, so the chooser and the
 * course pages describe a level with the same words.
 */
export const FIT_CHOICES = [
  {
    id: 'zero',
    label: 'I’m starting from zero',
    detail: 'Greetings, numbers and the alphabet are still new.',
    level: 'a1.1',
  },
  {
    id: 'a11-done',
    label: 'I can introduce myself',
    detail: LEVEL_OUTCOME_EN['a1.1'],
    level: 'a1.2',
  },
  {
    id: 'a12-done',
    label: 'I can talk about my day',
    detail: LEVEL_OUTCOME_EN['a1.2'],
    level: null,
  },
  {
    id: 'a21-done',
    label: 'I handle everyday errands',
    detail: LEVEL_OUTCOME_EN['a2.1'],
    level: null,
  },
  {
    id: 'b1-route',
    label: 'I’m heading for B1 or B2 now',
    detail: 'You are past A2, or an exam date is close.',
    level: null,
  },
];

/**
 * The route for visitors already past A2: the B1/B2 stations are Im Bau.
 * No price for the telc B1 course: this copy renders on the homepage, /courses/,
 * /pricing/ and the level-test result whatever its sale switch says, and until
 * 2026-10-25 it quoted the package on all four while it was off sale. The link
 * goes to the telc B1 exam page, which lists what can be used today; the
 * package's own page is no destination for a new visitor while it is off sale
 * (tests/telc-pilot-gate.test.mjs, scripts/check-built-html.mjs).
 */
export const EXAM_ROUTE = {
  title: 'Looking ahead to B1 or B2?',
  body: "Choose any of the eight levels from A1.1 to B2.2. From A2.1 on, you can try the first part of every course for free. Each course is a separate one-time purchase. The separate telc B1 package is not on sale.",
  links: [
    { label: 'See courses', href: '/courses/' },
    { label: 'Exam routes · DE', href: '/pruefung/', lang: 'de' },
    { label: 'telc B1 practice · DE', href: '/pruefung/telc-b1/', lang: 'de' },
  ],
};

/** What the free first stop includes (no account). */
export const FREE_STOP_LINES = [
  `${FREE_LESSON_LABEL} of the ${STATIONS[0].code} course: free, with no account`,
  `Sentence X-Ray: ${ANON_DAILY_LIMIT} free analysis a day`,
  `The grammar explanations of all ${LEVEL_COUNT} levels, to read`,
];

/**
 * The questions that stop a purchase, answered from the data. Refunds are
 * deliberately absent: no refund policy is published as a sales promise until
 * the owner confirms its wording (docs/redesign-2026-10/strategy.md, decisions).
 */
export const OFFER_FAQ = [
  {
    q: 'I don’t know my level. Where should I start?',
    a: `Start with A1.1 if you are a beginner, or take the free ${PLACEMENT_TEST_MINUTES}-minute level test. The first ${STATIONS[0].code} lesson is free, so you can try it and move up if it feels easy.`,
  },
  {
    q: 'What does buying a level give me, exactly?',
    a: `That level for good, with its lessons, exercises, reading, listening, vocabulary and final test, plus ${COURSE_PRO_DAYS} days of AI Practice. One payment, nothing renews.`,
  },
  {
    q: `What happens when the ${COURSE_PRO_DAYS} days of AI Practice end?`,
    a: `The level you bought stays open. AI Practice goes back to the free allowance (Sentence X-Ray: ${FREE_DAILY_LIMIT} a day). Nothing renews automatically.`,
  },
  {
    q: 'Does one purchase open other courses?',
    a: `Each course purchase opens that course only, including its lessons, checkpoints, final test, review and certificate. It includes ${COURSE_PRO_DAYS} days of AI Practice. Existing subscriptions and older purchases keep their current access.`,
  },
  {
    q: 'How much AI Practice do I get?',
    a: `Each course includes ${COURSE_PRO_DAYS} days of AI Practice. Your account shares ${PRO_SPEAKING_SESSIONS_PER_MONTH} speaking sessions of ${PRO_INCLUDED_SESSION_MINUTES} minutes and ${PRO_WRITING_EVALUATIONS_PER_MONTH} writing evaluations per calendar month, plus ${PRO_DAILY_LIMIT} Sentence X-Ray analyses per day. Longer conversations use separate wallet credit.`,
  },
  {
    q: 'I’m nervous about speaking.',
    a: 'Practise with the AI partner first: no audience, as many attempts as your allowance allows, and feedback on grammar, vocabulary and clarity after each session. Your microphone is only used when you start a session.',
  },
  {
    q: 'I only have a little time each day.',
    a: `In A1.1 and A1.2 a lesson takes about ${SITUATIONAL_COURSES['a1.2'].minutes.lo} to ${SITUATIONAL_COURSES['a1.2'].minutes.hi} minutes (our estimate). You can stop after each part.`,
  },
  {
    q: 'Who do I contact if something goes wrong?',
    a: 'Use Help & feedback, linked in the footer of every page.',
  },
];
