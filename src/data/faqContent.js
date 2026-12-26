// The FAQ content, shared between the /faq page (src/pages/FAQPage.jsx) and the
// prerender (scripts/prerender-spa-routes.mjs) — 22 answers of real copy that
// used to exist only inside the accordion component, where a crawler saw the
// questions but never the answers (they render on click), even though the
// FAQPage JSON-LD promised all of them.
//
// Same regime as marketing.js / seoRoutes.js: plain ESM, importable by node
// and Vite alike; prices and counts are DERIVED, never retyped. Icons stay in
// the page component — this file is data, and lucide components don't belong
// in a module the prerender imports.

import {
  COURSE_PRO_DAYS, LAUNCH_ENDS_AT, PRICE_TAX_NOTE, SELLABLE_LEVELS, eur, isLaunchActive, launchPrice, regularPrice,
} from './pricing.js';
import { COURSE_COUNT } from './aboutPage.js';
import {
  TRIAL_SPEAKING_SESSIONS,
  ANON_DAILY_LIMIT,
  TRIAL_DAILY_LIMIT,
  TRIAL_DAYS,
  FREE_LEVEL_LABEL,
  GRAMMAR_TOPIC_COUNT,
  FOUNDER_LINE_EN,
  COURSE_UNIT_COUNT,
} from './marketing.js';
import { EXAM_TRACKS } from './examTracks.js';
import { BILLING_PORTAL_URL } from '../lib/billingPortal.js';

/**
 * The date of the last change to the FAQ copy below. public/sitemap-spa.xml
 * carries /faq/'s lastmod by hand (the prerendered copy changes when this file
 * changes, not on every build), and tests/sitemap-lastmod.test.mjs fails while
 * that lastmod is older than this date. Bumping it is part of any FAQ copy
 * change; the check needs no repository history, so a shallow CI clone runs it.
 */
export const FAQ_COPY_UPDATED = '2026-12-26';

// The exams the product prepares for, from the exam-track registry — the only
// list (2026-10-25: the answers named TestDaF, which has no track, while the
// support agent tells customers it is not offered; supportAgentLib.mjs).
const EXAM_NAMES = EXAM_TRACKS.map((t) => t.nameDe);
const examList = `${EXAM_NAMES.slice(0, -1).join(', ')}, and ${EXAM_NAMES.at(-1)}`;

// Where a subscriber cancels: the Lemon Squeezy customer portal (content agent,
// 2026-10-02, from support's handoff). The answer used to say you can cancel but
// not where; the app holds no cancel control. The address is derived from the
// SPA's one copy (src/lib/billingPortal.js, pinned to the mailed one), shown
// without the scheme like the /pricing/ answer. tests/cancel-path.test.mjs.
const BILLING_PORTAL_LABEL = BILLING_PORTAL_URL.replace(/^https:\/\//, '');

// What a course costs, as the range over every course on sale: from pricing.js, never typed. During the launch the
// answer names both ranges with their dates, so the static page stays true when the launch ends before the next build.
const berlinDate = (at) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Berlin' }).format(at);
const range = (priceOf) => {
  const prices = SELLABLE_LEVELS.map(priceOf);
  return `between ${eur(Math.min(...prices))} and ${eur(Math.max(...prices))}`;
};
export const courseCostLine = (now = Date.now()) => (isLaunchActive(now)
  ? `A course costs ${range(launchPrice)} until ${berlinDate(Date.parse(LAUNCH_ENDS_AT))} (launch price), and ${range(regularPrice)} from ${berlinDate(Date.parse(LAUNCH_ENDS_AT) + 1000)}, depending on the level.`
  : `A course costs ${range(regularPrice)}, depending on the level.`);

/** The address of one question on the FAQ page: /faq/#can-i-request-a-refund. */
export const faqAnchor = (question) => question.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const FAQ_CATEGORIES = [
  {
    title: 'About DeutschMeister',
    items: [
      {
        q: 'What is DeutschMeister?',
        a: `DeutschMeister is a website with ${COURSE_COUNT} German courses from A1.1 to B2.2, together ${COURSE_UNIT_COUNT} lessons and units. The explanations are in English or German, with help in Arabic. You can also practise speaking and writing with an AI.`,
      },
      {
        q: 'How does a course work?',
        a: 'You open the course in your browser and learn alone, at your own pace. Each chapter is one everyday situation: you learn the words and the grammar, practise them, and then speak and write yourself. Checkpoints show what you can do already, and a final test closes the course. There is no live teacher.',
      },
      {
        q: 'Who is the platform for?',
        a: 'It is for learners who need to use German in real life—especially migrants, professionals, students, and people preparing for Goethe, telc, or DTZ exams.',
      },
      {
        q: 'Who is behind DeutschMeister?',
        a: FOUNDER_LINE_EN,
      },
      {
        q: 'Which levels are covered?',
        a: `A1.1 through B2.2, from complete beginner to upper intermediate, with one course for each of the ${COURSE_COUNT} levels. The library adds ${GRAMMAR_TOPIC_COUNT} grammar topics plus listening, reading, and speaking practice across the levels.`,
      },
    ],
  },
  {
    title: 'Learning and content',
    items: [
      {
        q: 'How is DeutschMeister different from Duolingo or Babbel?',
        a: 'DeutschMeister focuses on understanding why German grammar works and then applying it in speaking practice. It is designed as a focused alternative for learners who want detailed English explanations, sentence analysis, and AI-guided conversation.',
      },
      {
        q: 'Do I get speaking practice or only exercises?',
        a: 'You can have level-appropriate conversations with an AI partner and receive feedback on grammar, vocabulary and clarity, rather than only repeating fixed sentences.',
      },
      {
        q: 'How does AI speaking feedback work?',
        a: 'When you finish a conversation, the system analyses what you said and shows what worked, what could improve, and which phrasing may sound more natural. AI feedback can make mistakes, so treat it as practice support rather than an official assessment.',
      },
      {
        q: 'What is the Sentence X-Ray tool?',
        a: 'Enter a German sentence and the tool breaks it into cases, sentence roles, and parts of speech with colour-coded explanations. It helps you understand, for example, why a sentence uses “dem” instead of “den”.',
      },
      // Podcasts (support, 2026-10-07): one of the first two in-app tickets (2026-10-04)
      // asked for podcast transcripts, and the AI draft for it said there were no podcasts.
      // The page exists (SEO_ROUTES '/podcasts'); every published episode's
      // transcript_de and transcript_en is empty (measured 2026-10-07: 14 of 14). No
      // episode count and no level range here: the "24 episodes, A1 to B2" claim against
      // 14 published (A1.1-B1.1) is an open owner decision. tests/faq-podcasts.test.mjs.
      {
        q: 'Are there German podcasts, and do they have transcripts?',
        a: 'Yes, there are podcasts: the podcasts page (deutsch-meister.de/podcasts/) has audio episodes for learners, each labelled with its CEFR level. The episodes have no transcripts at the moment, neither in German nor in English.',
      },
      {
        q: 'How much time should I study each day?',
        a: 'A consistent 15–20 minutes can be useful: one grammar lesson, a few exercises, and a short speaking session. A little every day is usually more sustainable than one long weekly session.',
      },
    ],
  },
  {
    title: 'Prices and payment',
    items: [
      {
        q: 'How much does DeutschMeister cost?',
        a: `${courseCostLine()} ${PRICE_TAX_NOTE} You pay once for each course, with ${COURSE_PRO_DAYS} days of AI Practice included. There is no subscription. The price page (deutsch-meister.de/pricing/) shows every course.`,
      },
      {
        q: 'Is there a free version?',
        // The speaking sessions belong to the account trial (speaking needs a
        // signed-in user), never to the no-account tier (2026-10-25).
        a: `Yes. Lesson 1 of the ${FREE_LEVEL_LABEL} course and the first part of every course from A2.1 to B2.2 are free without an account. So are the grammar explanations of every level, the ${FREE_LEVEL_LABEL} grammar exercises and ${ANON_DAILY_LIMIT} Sentence X-Ray analysis a day. A free account starts a ${TRIAL_DAYS}-day AI Practice trial with ${TRIAL_SPEAKING_SESSIONS} AI speaking sessions and ${TRIAL_DAILY_LIMIT} X-Ray analyses a day.`,
      },
      {
        q: 'Can I request a refund?',
        a: 'Write to support with the email address you paid with, and the request will be reviewed. Payments are processed by Lemon Squeezy, and your statutory rights as a consumer are not affected.',
      },
      {
        q: 'Which payment methods are available?',
        a: 'Available payment methods are shown by Lemon Squeezy at checkout and can vary by country and device.',
      },
      // Subscriptions are not sold any more (courses are bought once). The question is for the learners who still
      // have one, so it stands last and says so.
      {
        q: 'I have an older AI Practice subscription. How do I cancel it?',
        a: `You cancel in the Lemon Squeezy customer portal (${BILLING_PORTAL_LABEL}), where you sign in with the email address you subscribed with. You keep AI Practice until the end of the period you have already paid for, and the subscription does not renew. New subscriptions are not on sale, and a course has nothing to cancel.`,
      },
    ],
  },
  {
    title: 'Exam preparation',
    items: [
      {
        q: 'Which exams does DeutschMeister prepare for?',
        a: `DeutschMeister prepares for ${examList}. Each has a preparation page and a German-language exam guide; the grammar, vocabulary, listening, and speaking materials cover skills these exams test, and some exercises simulate oral-exam situations. TestDaF, DSH, ÖSD, and C1 or C2 exams are not offered.`,
      },
      {
        q: 'Is DeutschMeister enough for a B1 or B2 exam?',
        a: 'DeutschMeister can build grammar, listening, reading, and speaking skills. You should also work through official sample papers from your exam provider, because only those define the current format and scoring.',
      },
      {
        q: 'How many weeks before the exam should I start?',
        a: 'A common planning range is 8–12 weeks of consistent study, but your starting level and target exam matter more than a fixed number. Take the level test and compare your results with the official exam requirements.',
      },
      {
        q: 'Are mock exams available?',
        // Who opens it: src/components/ExamSubscriptionGuard.jsx. The trial and AI Practice alone do not (new accounts).
        a: 'Yes. We have a short practice test for each of these exams. It opens with the course named on the exam’s page, for example B1.2 for Goethe B1. It is ours, not an official paper, so please also work through the latest official sample papers from your exam provider.',
      },
    ],
  },
  {
    title: 'Technical and privacy',
    items: [
      {
        q: 'Does it work on mobile devices?',
        a: 'Yes. DeutschMeister runs in a modern browser on desktop, tablet, and mobile devices; no separate app is required.',
      },
      {
        q: 'Do I need a microphone for speaking practice?',
        a: 'Yes. A built-in laptop, phone, or tablet microphone is normally sufficient; an external microphone is optional.',
      },
      {
        q: 'How is my data handled?',
        a: 'Account and learning features use service providers including Supabase. AI, analytics, payment, and email providers are described in the Privacy Policy, and optional analytics loads only after consent. The controller and vendor details are still undergoing release review.',
      },
    ],
  },
];

/** The FAQPage JSON-LD, built once from the same data both surfaces render. */
export const faqPageJsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQ_CATEGORIES.flatMap((cat) =>
    cat.items.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  ),
});
