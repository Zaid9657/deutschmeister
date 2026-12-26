// What the copy CLAIMS — every user-facing number and limit statement.
//
// DUPLICATED between the SPA and the Astro site (byte-identical, enforced by
// scripts/check-duplicates.mjs). Companion: ./pricing.js — what the checkout
// charges. Never state a claim from memory; import it from here.
//
// EVERY VALUE CARRIES ITS PROVENANCE INLINE — the file it was verified against
// and when. A claim that disagrees with the server that enforces it is
// irreführende Werbung under UWG §5, not a typo, so "where did this number come
// from" has to be answerable without archaeology. When you change one, re-verify
// it against the named source and update the date.
//
// Two rules learned the hard way here:
//
//   1. NEVER STATE A PRICE WITH A BLANKET "UNLIMITED" BESIDE IT. AI Practice is
//      unlimited in *content* (all 8 levels, every lesson) and metered in *AI*
//      (X-Ray 50/day, speaking 30/month). "9,99 €/Monat (AI Practice) — unbegrenzt"
//      shipped on the Lingoda comparison and was false about the AI features
//      the page was selling. Use UNLIMITED_CONTENT_LINE, which says what is
//      actually unlimited, or name the metered figure.
//
//   2. A COUNT THAT READS PLAUSIBLE IS THE ONE THAT ROTS. Only counts verified
//      against a live table appear below. Reading-lesson totals used to be
//      deliberately ABSENT here because the three audit documents disagreed
//      (52 / 66 / 74) while the per-level figures hardcoded in
//      scripts/prerender-spa-routes.mjs and src/pages/ReadingSectionPage.jsx were
//      a smooth 3,4,5,6,7,8,9,10 ramp matching no measurement. That re-count has
//      now been done (2026-08-24, see READING_LESSON_COUNT): the true total is 66
//      and the true shape is flat — 8 per level, 10 at B2.2. Every one of the
//      three audited totals was wrong, and so was the ramp; /reading/ had been
//      publishing "52 Total Lessons" and "3 reading lessons" for A1.1, which
//      actually holds 8.

import { MONTHLY_PRICE_EUR, YEARLY_PRICE_EUR, deEur, eur } from './pricing.js';

// Payment section, astro-site/src/pages/privacy.astro; one-time level products,
// src/data/pricing.js LEVEL_COURSES. Verified against repository sources 2026-11-28.
export const COURSE_PAYMENT_REASSURANCE = 'Lemon Squeezy handles your payment. This course is a one-time purchase, with no subscription.';
export const COURSE_PAYMENT_REASSURANCE_DE = 'Lemon Squeezy wickelt Ihre Zahlung ab. Sie kaufen diesen Kurs einmalig, ohne Abonnement.';
export const COURSE_PAYMENT_REASSURANCE_AR = 'تتولّى \u2066Lemon Squeezy\u2069 معالجة الدفع؛ شراء الدورة دفعة واحدة، دون اشتراك.';

// What happens after a tap on a buy button when nobody is signed in: the checkout script (CourseCheckout.astro,
// setBuyIntent in the app) opens the sign-up page first and goes on to the payment from there. Verified 2026-12-26.
// Somebody who is signed in goes straight to the payment and does not see the line (data-anon-only).
export const BUY_NEXT_EN = 'Next: create a free account, then pay.';
export const BUY_NEXT_DE = 'Danach: kostenloses Konto anlegen, dann bezahlen.';
export const BUY_NEXT_AR = 'الخطوة التالية: أنشئ حسابًا مجانيًا، ثم ادفع.';

/**
 * TWO SENTENCES ONLY THE OWNER CAN WRITE. Both are empty, and an empty one renders nothing at all
 * (astro-site/src/components/concept/OwnerNotes.astro: under every price on /pricing/ and on the eight course pages).
 * To switch one on, write one true sentence in English and German here AND in the twin of this file, and put the
 * English sentence with its Arabic into translations/night-shop.json. Never guess either of them.
 *   REFUND_NOTE:   the real rule when a course does not suit somebody (deadline, condition, whom to write to).
 *   PAYMENT_NOTE:  the ways to pay that are really switched on in the shop account.
 */
export const REFUND_NOTE = { en: '', de: '' };
export const PAYMENT_NOTE = { en: '', de: '' };

// A1.1 starts with greetings and introductions in a11.js / a11.meta.js.
// This is beginner course copy, not the A1.2 prerequisite or its later situations.
export const BEGINNER_COURSE_COPY = {
  prerequisiteQuestion: 'Do I need any German before I start?',
  prerequisiteAnswer: 'No. This course starts with greetings and introductions.',
  outcomes: 'Start with greetings, introductions and simple questions.',
  close: 'Start with a greeting and build your first conversations in German.',
};

// ---------------------------------------------------------------------------
// Limits — these MUST match the server-side gates, which are the real
// enforcement. The client cannot grant what the server refuses.
// ---------------------------------------------------------------------------

/** Anonymous visitor, per UTC day. Source: DAILY_LIMITS.anonymous, netlify/functions/analyze-sentence.mjs (2026-08-22). */
export const ANON_DAILY_LIMIT = 1;

/** Signed-up account during the trial, per UTC day. Source: DAILY_LIMITS.free_trial (2026-08-22). */
export const TRIAL_DAILY_LIMIT = 10;

/** Signed-up account after the trial ends, per UTC day. Source: DAILY_LIMITS.free_expired (2026-08-22). */
export const FREE_DAILY_LIMIT = 1;

/** AI Practice subscriber, per UTC day. Source: DAILY_LIMITS.pro (2026-08-22). */
export const PRO_DAILY_LIMIT = 50;

/** Speaking sessions included with AI Practice, per month. Source: PRO_MONTHLY_LIMIT, netlify/functions/_shared/speakingUsage.mjs:8 (2026-08-22). */
export const PRO_SPEAKING_SESSIONS_PER_MONTH = 30;

/** Free speaking sessions during the trial, in TOTAL (not per month). Source: TRIAL_TOTAL_LIMIT, speakingUsage.mjs:9 (2026-08-22). */
export const TRIAL_SPEAKING_SESSIONS = 2;

/**
 * Length, in minutes, of the sessions the speaking allowances above include.
 * Only a 5-minute session is free inside PRO_SPEAKING_SESSIONS_PER_MONTH (and
 * TRIAL_SPEAKING_SESSIONS); 10- and 15-minute sessions are paid from credit.
 * State it wherever the allowance is weighed against hour-long lessons.
 * Source: the costCents rule `plannedMinutes === 5 && usage.allowed`,
 * netlify/functions/speaking-session.mjs (2026-10-25).
 */
export const PRO_INCLUDED_SESSION_MINUTES = 5;

/** AI writing evaluations included with AI Practice, per month. Source: WRITING_LIMITS.pro, netlify/functions/evaluate-writing.mjs (2026-08-31). */
export const PRO_WRITING_EVALUATIONS_PER_MONTH = 20;

/** Free writing evaluations during the trial, in TOTAL (not per month). Source: WRITING_LIMITS.free_trial, evaluate-writing.mjs (2026-08-31). */
export const TRIAL_WRITING_EVALUATIONS = 2;

/**
 * AI-graded writing tasks inside the free A1.1 course, in TOTAL (lifetime), for
 * learners who are not paying — the twelve `a11-…` course tasks, one per Lektion.
 * This is a SEPARATE allowance from TRIAL_WRITING_EVALUATIONS above: the course
 * is advertised as free, so its writing may not be gated behind the two trial
 * evaluations. AI Practice learners' course tasks count inside PRO_WRITING_EVALUATIONS_PER_MONTH.
 * Owner decision 2026-09-12 (docs plan P2). One per Lektion, verified against
 * evaluate-writing.mjs COURSE_WRITING_FREE_LIFETIME on 2026-09-13.
 */
export const COURSE_WRITING_FREE_LIFETIME = 12;

/**
 * The WHOLE free A1.1 course writing allowance, lifetime — the twelve Lektion
 * tasks above PLUS the four checkpoint writing tasks (one per checkpoint,
 * same task_key as the Lektion it closes out, so it counts against the same
 * lifetime total). This is the figure a claim should state if it means the
 * complete allowance rather than the per-Lektion half above.
 * Source: courseAllowanceFor("a11-l01") in netlify/functions/evaluate-writing.mjs
 * = 12 Lektionen + CHECKPOINTS_PER_COURSE 4, verified 2026-09-13.
 */
export const COURSE_WRITING_FREE_TOTAL_A11 = 16;

/**
 * Scored read-aloud clips per user and day, across the whole product. Source:
 * READALOUD_DAILY_LIMIT, netlify/functions/score-readaloud.mjs (2026-09-12) —
 * the function is built in the same plan phase (P3); tests/claims.test.mjs
 * compares the two as soon as it exists and says so while it does not.
 */
export const READALOUD_DAILY_LIMIT = 60;

/** Length of the free trial. Source: src/config/limits.js, unchanged since launch. */
export const TRIAL_DAYS = 7;

/** Approximate CEFR placement-test duration. Source: the free level test in OFFER_FAQ, src/data/offers.js (2026-10-19); an editorial estimate, not a server limit. */
export const PLACEMENT_TEST_MINUTES = 20;

// ---------------------------------------------------------------------------
// Content — counted against live tables. See rule 2 above before adding.
// ---------------------------------------------------------------------------

/** CEFR sub-levels shipped, a1.1 through b2.2. Source: grammar_topics distinct level (2026-08-16 audit). */
export const LEVEL_COUNT = 8;

/**
 * Lessons and units in the eight courses together: what somebody who bought them all would work through.
 * Source, counted 2026-12-26: 12 lessons in A1.1 and 12 in A1.2 (src/data/curricula/a11.js and a12.js, one
 * guided lesson each) + the units of A2.1 to B2.2 (src/data/courseOutlines.js, the same figures as
 * src/data/firstParts.js: 22 + 28 + 30 + 37 + 39 + 39 = 195). tests/shop-pages.test.mjs adds them up again from
 * those files, so a course that grows or shrinks turns the suite red until this number follows.
 */
export const COURSE_UNIT_COUNT = 219;

/** Grammar topics (A1.1, A1.2, A2.1, A2.2 and B1.1 have 12; every other level has 8). Source: counted against grammar-content-cache.json on 2026-09-07 (Wave 7 PR A). */
export const GRAMMAR_TOPIC_COUNT = 84;

/** Listening dialogue lines, audio confirmed in Storage. Source: EVALUATION.md content audit (2026-08-16).
 *  NOTE: never call them native speakers. Every exercise stores a computer-voice speed (-20 %), and no
 *  human speaker is on record (measured 2026-12-22). */
export const LISTENING_DIALOGUE_COUNT = 480;

/** The levels that have published podcast episodes, first to last. Source: the public feed /podcast-feed.xml (2026-12-23).
 *  No episode count on purpose: 24 was claimed while 14 were published, two of them the same file. The page
 *  counts what it lists. NOTE: transcripts are empty — never claim transcripts; no human speaker is on record. */
export const PODCAST_LEVELS = ['A1.1', 'A1.2', 'A2.1', 'A2.2', 'B1.1'];

/** Grammar rule explanations across all 84 topics. Source: counted against grammar-content-cache.json on 2026-09-08 (Wave 7 PR A2). */
export const GRAMMAR_RULE_COUNT = 672;

/** Worked examples across all 84 topics. Source: counted against grammar-content-cache.json on 2026-09-08 (Wave 7 PR A2). */
export const GRAMMAR_EXAMPLE_COUNT = 933;

/** Interactive exercises across all 84 topics. Source: counted against grammar-content-cache.json on 2026-09-08 (Wave 7 PR A2). */
export const GRAMMAR_EXERCISE_COUNT = 1614;

/** Listening exercises, 6 per CEFR level. Source: listening_exercises count via Supabase (2026-08-24). */
export const LISTENING_EXERCISE_COUNT = 48;

/** Vocabulary words, every one carrying a level. Source: the live per-level counts checked
 *  on 2026-09-05 (225+247+248+247+234+250+238+246 = 1935) matched the standing constant
 *  exactly, so that value plus the 114 rows of migrations/2026-09-05-a1-1-wortliste.sql
 *  (A1.1 Wortliste, Course Factory Wave 2 PR B) gave 2049. Counted: live 2049 + 166 A1.2
 *  additions in migrations/2026-09-05-a1-2-wortliste.sql (A1.2 Wortliste, Course Factory
 *  Wave 3 PR B) = 2215 (2026-09-05). Counted: live 2215 + 175 A2.1 additions in
 *  migrations/2026-09-06-a2-1-wortliste.sql (A2.1 Wortliste, Course Factory Wave 4 PR B)
 *  = 2390 (2026-09-06); + 171 A2.2 additions (Course Factory Wave 5, PR B, migrations/2026-09-06-a2-2-wortliste.sql) = 2561 (2026-09-06).
 *  NOTE: llms.txt and llms-full.txt claimed 1,982 until 2026-08-24 — overstated by 47. */
export const VOCAB_WORD_COUNT = 2561;

/** Vocabulary example sentences. Source: sentences count via Supabase (2026-08-24). */
export const VOCAB_SENTENCE_COUNT = 945;

/**
 * Reading lessons per level, and the total. Source: reading_lessons count via
 * Supabase (2026-08-24) — `select level, count(*) group by level`.
 *
 * This replaces the 3,4,5,6,7,8,9,10 ramp that rule 2 above disowned. The real
 * distribution is flat, so a rising ramp was never a rounding error — it was
 * invented. Re-measure before changing; do not interpolate.
 */
export const READING_LESSON_COUNTS_BY_LEVEL = {
  'a1.1': 10, 'a1.2': 10, 'a2.1': 10, 'a2.2': 10,
  'b1.1': 8, 'b1.2': 8, 'b2.1': 8, 'b2.2': 10,
};
/** a1.1 went 8 → 10 with the exam-format lessons added 2026-09-05 (Course
 *  Factory Wave 2, PR C: migrations/2026-09-05-a1-1-reading.sql). a1.2 went
 *  8 → 10 the same way on 2026-09-05 (Course Factory Wave 3, PR C:
 *  migrations/2026-09-05-a1-2-reading.sql), and a2.1 on 2026-09-06 (Course
 *  Factory Wave 4, PR C: migrations/2026-09-06-a2-1-reading.sql). */
export const READING_LESSON_COUNT = 74;

/** Levels readable without paying, and without an account. Source: FREE_LEVELS, src/config/freeTier.js. */
export const FREE_LEVEL_LABEL = 'A1.1';

/**
 * What of the guided A1.1 COURSE is open without paying (its grammar, listening and reading library is free whole).
 * Source: FREE_LEKTIONEN, src/config/freeTier.js (tests/free-claims.test.mjs holds them together).
 */
export const FREE_LEKTION_LABEL = 'Lektion 1';
/** The same free part in the English of the static pages, which say "lesson", never "Lektion". */
export const FREE_LESSON_LABEL = 'Lesson 1';

/**
 * The CEFR ladder the product is built on, in order. Codes match the DB's
 * uppercase `sub_level` values; URLs use the lowercase form (see CLAUDE.md).
 * Subtitles are the ones already shipped in src/utils/listeningHelpers.js and
 * scripts/prerender-spa-routes.mjs — one wording, three places.
 *
 * Deliberately carries NO exam-requirement or study-duration claims. "B1 is
 * required for X" is a statement about German law, and "≈8 months at 3h/week"
 * is a number the product has never measured. The ladder's job is to show
 * DISTANCE — how much of the product a learner needs — which is true by
 * construction.
 */
export const LEVELS = [
  { code: 'A1.1', band: 'A1', subtitle: 'Beginner I' },
  { code: 'A1.2', band: 'A1', subtitle: 'Beginner II' },
  { code: 'A2.1', band: 'A2', subtitle: 'Elementary I' },
  { code: 'A2.2', band: 'A2', subtitle: 'Elementary II' },
  { code: 'B1.1', band: 'B1', subtitle: 'Intermediate I' },
  { code: 'B1.2', band: 'B1', subtitle: 'Intermediate II' },
  { code: 'B2.1', band: 'B2', subtitle: 'Upper Intermediate I' },
  { code: 'B2.2', band: 'B2', subtitle: 'Upper Intermediate II' },
];

// ---------------------------------------------------------------------------
// Claim lines — the sanctioned phrasings. Rendering these instead of prose is
// what keeps a price change from silently falsifying the copy.
// ---------------------------------------------------------------------------

/** The only sanctioned blanket-access claim. Says what is actually unlimited. */
export const UNLIMITED_CONTENT_LINE = 'AI writing feedback, AI speaking practice and Sentence X-Ray';

/** German equivalent. Compounds take the singular: "8-Level-Zugang", not "8-Levels". */
export const UNLIMITED_CONTENT_LINE_DE = 'KI-Schreibfeedback, KI-Sprechtraining und Satz-Röntgen';

/** AI Practice's AI speaking allowance, stated with its period. Never as "unlimited". */
export const SPEAKING_LINE = 'AI speaking practice';
export const SPEAKING_LINE_DE = 'KI-Sprechtraining';

/** AI Practice's X-Ray allowance, stated with its period. */
export const XRAY_LINE = `${PRO_DAILY_LIMIT} Sentence X-Ray analyses per day`;
export const XRAY_LINE_DE = `${PRO_DAILY_LIMIT} Satz-Röntgen-Analysen pro Tag`;

/** The free offer, stated with what it actually includes. */
export const FREE_OFFER_LINE = `${FREE_LEKTION_LABEL} of ${FREE_LEVEL_LABEL} is free, no account needed`;
export const FREE_OFFER_LINE_DE = `${FREE_LEKTION_LABEL} von ${FREE_LEVEL_LABEL} kostenlos, ohne Konto`;

/**
 * The founder-experience line — the site's "Who", told anonymously. It asserts
 * facts about a real person, so ONLY this sanctioned wording may render (the
 * full first-person story lives on /ueber-uns/, which the line should link to).
 * Shipped on /vergleich/babbel/ and /leitfaden/telc-b1/ since launch
 * (drafts/eeat-author-identity.md measured it present on 2 of 92 pages);
 * exported here so every guide, exam hub and comparison renders it identically.
 * Owner decision 2026-09-02: stays anonymous — no name, no Person schema.
 */
export const FOUNDER_LINE_DE =
  'Entwickelt von einem Team von Ärzten, die den Lernweg aus eigener Erfahrung kennen.';

/**
 * The same sanctioned line for the English pages (homepage proof section,
 * 2026-10-04): a translation of FOUNDER_LINE_DE, adding no fact to it. Same
 * rules — anonymous, no name, no Person schema; link to /ueber-uns/ for the story.
 */
export const FOUNDER_LINE_EN =
  'Built by a team of doctors who know this learning path from experience.';

/**
 * Three facts every buyer asks for before paying (2026-12-25): you learn alone and at your own pace, there
 * is no live teacher, and the explanations are in English or German with help in Arabic. Checked against the
 * lesson data and the players of all eight courses on that date: every course has English and German
 * explanations and an Arabic help text. It stands on the course pages, the course list and the price page.
 */
export const COURSE_FACTS_EN = 'Learn alone, at your own pace. No live teacher. Explanations in English or German, with help in Arabic.';
export const COURSE_FACTS_DE = 'Allein lernen, im eigenen Tempo. Ohne Live-Lehrkraft. Erklärungen auf Englisch oder Deutsch, mit Hilfe auf Arabisch.';

/**
 * Price + what it buys, in one string, so the two can never be separated by a
 * later edit. This is the MedMeister `priceLine()` pattern: quoting the price
 * alone is not something an edit can do by accident.
 */
export const monthlyPriceLine = () => `${eur(MONTHLY_PRICE_EUR)}/month — ${UNLIMITED_CONTENT_LINE}, ${SPEAKING_LINE}`;
export const monthlyPriceLineDe = () =>
  `${deEur(MONTHLY_PRICE_EUR)}/Monat — ${UNLIMITED_CONTENT_LINE_DE}, ${SPEAKING_LINE_DE}`;
export const yearlyPriceLine = () => `${eur(YEARLY_PRICE_EUR)}/year — ${UNLIMITED_CONTENT_LINE}, ${SPEAKING_LINE}`;

/**
 * THE PROMISE. Until 2026-12-25 it read "The best … 10 times more …" (founder's words, 2026-11-09). No
 * measurement stands behind either half, so it now says something a visitor can check in one click: the
 * whole first lesson, before paying and without an account (src/config/freeTier.js). It still renders with
 * its reason beside it. Founder's rule: the promise never comes with a repayment pledge of any kind
 * (tests/refund-claims.test.mjs guards that). tests/promise.test.mjs pins the wording and bans superlatives.
 */
export const PROMISE_LABEL = 'Our promise';
export const PROMISE_LINE = 'Try a full lesson before you pay. No account needed.';
export const PROMISE_REASON =
  'In a group class you wait for your turn. Here every minute is yours: you write and speak, and each answer is checked in seconds.';
// Short Arabic restatement of the promise and its reason above, without a new outcome claim.
export const PROMISE_START_AR = 'جرّب درسًا كاملًا قبل أن تدفع، ودون حساب. كل دقيقة لك للكتابة والتحدّث مع التحقّق من كل إجابة خلال ثوانٍ.';
