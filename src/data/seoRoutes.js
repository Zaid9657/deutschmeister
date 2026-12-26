// One head registry for the prerendered SPA routes.
//
// Before this file, scripts/prerender-spa-routes.mjs and the <SEO> calls in
// src/pages/*.jsx each owned a copy of the same titles and descriptions, with
// nothing comparing them. All six titles had drifted (fixed 2026-08-24), and
// when the guard for titles landed, four descriptions were STILL drifting
// underneath it — the crawler read one description from the prerendered HTML
// and Google's renderer read another from Helmet. A guard can only detect the
// drift; a single source removes it.
//
// Rules of this file (same regime as marketing.js):
//   - Plain ESM, no JSX, no React, no import.meta.env — it is imported by both
//     the Vite app and node scripts (scripts/prerender-spa-routes.mjs), exactly
//     like marketing.js already is.
//   - Counts and prices are DERIVED from marketing.js / pricing.js, never
//     retyped. That is why /podcasts, /listening and /reading interpolate.
//   - Titles are stored BARE (no " | DeutschMeister"). SEO.jsx appends the
//     brand idempotently; the prerender script appends it via fullTitle().
//   - JSON-LD stays with each consumer: the prerendered blocks and the
//     client-side blocks have diverged deliberately (webFeed, offers) and
//     unifying them here would re-couple decisions that were separated on
//     purpose. This registry owns title / description / keywords / locale.
//
// tests/claims.test.mjs asserts both consumers actually read from here.

import {
  PODCAST_LEVELS,
  LISTENING_EXERCISE_COUNT,
  LISTENING_DIALOGUE_COUNT,
  READING_LESSON_COUNT,
  PLACEMENT_TEST_MINUTES,
} from './marketing.js';

export const SITE_TITLE = 'DeutschMeister';

/** "<bare title> | DeutschMeister", idempotent — mirrors SEO.jsx's rule. */
export const fullTitle = (title) =>
  title.trim().endsWith(SITE_TITLE) ? title.trim() : `${title} | ${SITE_TITLE}`;

/**
 * Keyed by the slash-less route; every one of these canonicalises to the
 * trailing-slash form (CLAUDE.md trailing-slash case 2). `url` carries the
 * canonical form so neither consumer retypes the rule.
 *
 * `updated` is the date the route's prerendered copy last changed — its head
 * here, its body in scripts/prerender-spa-routes.mjs (the /faq/ answers also in
 * faqContent.js, FAQ_COPY_UPDATED). public/sitemap-spa.xml carries lastmod by
 * hand and may never fall behind it (tests/sitemap-lastmod.test.mjs): change a
 * route's copy, set its `updated`, bump its lastmod.
 */
export const SEO_ROUTES = {
  '/speaking': {
    updated: '2026-10-25',
    title: 'German Speaking Practice with AI',
    // The evaluation comes when the conversation ends ("Finish & get feedback"),
    // never during it — not "instant" (2026-10-25, tests/claims.test.mjs).
    description:
      'Practice speaking German with an AI conversation partner: guided missions or free conversation, and feedback after each session. Levels A1 to B2.',
    keywords:
      'German speaking practice, speak German with AI, German conversation practice, practice German online',
  },
  '/level-test': {
    updated: '2026-12-26',
    title: 'Free German Level Test (A1–B2)',
    // The duration is the claims registry's (it said a retyped "15 minutes"), and the sections are the ones
    // everybody gets: the speaking part needs an account, so the head does not promise it (2026-12-26).
    description: `Free German level test: find your CEFR level in about ${PLACEMENT_TEST_MINUTES} minutes. Written questions and one listening text, no account needed, then the course that fits.`,
    keywords:
      'German level test, CEFR test, German placement test, what level is my German, German proficiency test, free German test',
  },
  '/analyze': {
    updated: '2026-08-24',
    title: 'Sentence X-Ray — Analyze German Sentences',
    description:
      'Paste any German sentence and instantly see the grammatical breakdown. Color-coded cases, word roles, and explanations for why each word works the way it does.',
    keywords:
      'German grammar analyzer, German sentence analysis, German cases, nominative accusative dative genitive, learn German grammar',
  },
  '/podcasts': {
    updated: '2026-10-22',
    title: 'German Podcasts for Learners A1–B1',
    description: `German podcasts for learners: conversations on everyday topics, graded from ${PODCAST_LEVELS[0]} to ${PODCAST_LEVELS.at(-1)}, with free public listening material. Build listening skills while you commute or relax.`,
    keywords:
      'German podcast for beginners, learn German podcast, German listening practice, German audio lessons, German podcast by CEFR level',
  },
  '/listening': {
    updated: '2026-08-24',
    // "48 exercises built from 480 dialogue lines", not "480 dialogues" — the
    // flat form overstated the count by an order of magnitude (lines ≠ dialogues).
    description: `Improve your German listening comprehension with ${LISTENING_EXERCISE_COUNT} exercises built from ${LISTENING_DIALOGUE_COUNT} dialogue lines, across all CEFR levels. Questions and instant feedback.`,
    title: 'German Listening Practice A1–B2',
    keywords:
      'German listening practice, German audio exercises, German listening comprehension, learn German listening, German dialogues',
  },
  '/reading': {
    updated: '2026-08-24',
    title: 'German Reading Practice A1–B2',
    description: `Improve your German reading comprehension with ${READING_LESSON_COUNT} leveled reading passages. Everyday texts with comprehension questions for all CEFR levels from A1 to B2.`,
    keywords:
      'German reading practice, German reading comprehension, learn German reading, German texts for learners, CEFR reading exercises',
  },
  '/faq': {
    updated: '2026-12-26',
    title: 'Frequently Asked Questions',
    description:
      'Answers about DeutschMeister pricing, exam preparation, AI speaking practice, Sentence X-Ray, privacy, and learning German from A1 to B2.',
    keywords:
      'DeutschMeister FAQ, learn German, Goethe exam, telc exam, DTZ, AI speaking practice, Sentence X-Ray, German grammar',
  },
  '/ueber-uns': {
    updated: '2026-12-26',
    title: 'About DeutschMeister',
    description:
      'Who makes DeutschMeister, why a team of doctors built it, what the courses contain, what is free and how you pay.',
    keywords:
      'DeutschMeister, about us, learn German, AI speaking practice, German exam preparation, Goethe, telc, DTZ',
  },
};

/**
 * Props for a page's <SEO> call: title/description/keywords from the registry,
 * plus the canonical trailing-slash path and (for German pages) lang.
 */
export const seoProps = (route) => {
  const entry = SEO_ROUTES[route];
  return {
    title: entry.title,
    description: entry.description,
    ...(entry.keywords ? { keywords: entry.keywords } : {}),
    ...(entry.lang ? { lang: entry.lang } : {}),
    path: `${route}/`,
  };
};
