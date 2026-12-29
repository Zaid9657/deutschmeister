// The words of /ueber-uns/, once. src/pages/UeberUnsPage.jsx renders them, and scripts/prerender-spa-routes.mjs
// writes the same words into the static page, so the two cannot say different things (tests/claims.test.mjs).
//
// Every sentence is a fact that can be checked in the product: figures come from offers.js and pricing.js, the
// sentence about the team is the approved one from marketing.js and is rendered by both callers themselves.
// No names, no place, no year: whatever the owner has not approved stays out (list in the release report).
// `en` is also the key of the Arabic text in translations/night-app.json.
import { STATIONS, FREE_COURSE_HREF } from './offers.js';
import { COURSE_PRO_DAYS } from './pricing.js';
import { COURSE_UNIT_COUNT, LEVEL_COUNT } from './marketing.js';
import { SUPPORT_LINK } from './navigation.js';

/** One course for each level (tests/shop-pages.test.mjs adds them up). */
export const COURSE_COUNT = LEVEL_COUNT;
const first = STATIONS[0].level.toUpperCase();
const last = STATIONS.at(-1).level.toUpperCase();

export const ABOUT = {
  title: { en: 'About us · Why we built DeutschMeister', de: 'Über uns · Warum wir DeutschMeister entwickelt haben' },
  actions: {
    free: { href: `${FREE_COURSE_HREF}/l/1`, en: 'Try lesson 1 free', de: 'Lektion 1 kostenlos testen' },
    courses: { href: '/courses/', en: 'See all courses', de: 'Alle Kurse ansehen' },
    prices: { href: '/pricing/', en: 'See prices', de: 'Preise ansehen' },
    help: { href: SUPPORT_LINK.href, en: 'Write to us', de: 'Schreiben Sie uns' },
    story: { href: '/share-your-story/', en: 'Share your experience', de: 'Ihre Erfahrung teilen' },
    // The sister site's own address module is astro-site/src/data/step1germany.js (same origin and label, tested).
    sister: { href: 'https://step1germany.com/en/?utm_source=deutschmeister&utm_medium=about', hrefAr: 'https://step1germany.com/ar/?utm_source=deutschmeister&utm_medium=about', en: 'Open Step 1 Germany', de: 'Step 1 Germany öffnen (auf Englisch)' },
  },
  factsLabel: { en: 'DeutschMeister in numbers', de: 'DeutschMeister in Zahlen' },
  facts: [
    { figure: String(COURSE_COUNT), en: `courses, from ${first} to ${last}`, de: `Kurse, von ${first} bis ${last}` },
    { figure: String(COURSE_UNIT_COUNT), en: 'lessons and units', de: 'Lektionen und Einheiten' },
    { figure: '1', en: 'payment per course, no subscription', de: 'Zahlung pro Kurs, kein Abonnement' },
  ],
  why: {
    title: { en: 'We knew the words. Then someone answered.', de: 'Wir kannten die Wörter. Dann kam die Antwort.' },
    body: [
      {
        en: 'When we arrived in Germany, we could read sentences that we struggled to understand out loud. We could prepare a question before a phone call. What if the person on the other end spoke quickly or asked us something back?',
        de: 'Als wir nach Deutschland kamen, konnten wir Sätze lesen, die wir beim Hören kaum verstanden. Vor einem Anruf konnten wir uns eine Frage zurechtlegen. Aber was, wenn unser Gegenüber schnell sprach oder eine Rückfrage stellte?',
      },
      {
        en: 'We had spent hours memorising vocabulary and filling in blanks. We needed more chances to listen, think and answer in our own words.',
        de: 'Wir hatten stundenlang Vokabeln gelernt und Lückentexte ausgefüllt. Was uns fehlte, waren Gelegenheiten, zuzuhören, kurz nachzudenken und in eigenen Worten zu antworten.',
      },
      {
        en: 'That is why we built DeutschMeister around everyday situations. Take an appointment. You hear the time, realise you cannot make it and suggest another day. Our goal is for you to practise that exchange before you need it in Germany.',
        de: 'Deshalb stehen bei DeutschMeister Alltagssituationen im Mittelpunkt. Etwa ein Termin: Sie hören die Uhrzeit, merken, dass es nicht passt, und schlagen einen anderen Tag vor. Wir möchten, dass Sie das Gespräch üben können, bevor Sie es in Deutschland brauchen.',
      },
    ],
  },
  what: {
    title: { en: 'What you find here', de: 'Was Sie hier finden' },
    items: [
      {
        key: 'courses',
        title: { en: 'Complete courses', de: 'Vollständige Kurse' },
        body: {
          en: 'You can start any of them today. Each one has checkpoints on the way and a final test at the end.',
          de: 'Sie können jeden davon heute beginnen. Jeder hat Checkpoints unterwegs und einen Abschlusstest am Ende.',
        },
      },
      {
        key: 'free',
        title: { en: 'Free to try', de: 'Kostenlos testen' },
        body: {
          en: 'Lesson 1 of A1.1 and the first part of every course from A2.1 to B2.2 are free. You need no account.',
          de: 'Lektion 1 von A1.1 und der erste Teil jedes Kurses von A2.1 bis B2.2 sind kostenlos. Sie brauchen kein Konto.',
        },
      },
      {
        key: 'practice',
        title: { en: 'Speaking and writing', de: 'Sprechen und Schreiben' },
        body: {
          en: `You speak and write in German, and an AI shows you what to correct. Every course includes ${COURSE_PRO_DAYS} days of AI Practice.`,
          de: `Sie sprechen und schreiben auf Deutsch, und eine KI zeigt Ihnen, was Sie verbessern können. Zu jedem Kurs gehören ${COURSE_PRO_DAYS} Tage AI Practice.`,
        },
      },
      {
        key: 'recordings',
        title: { en: 'Recordings in A1', de: 'Aufnahmen in A1' },
        body: {
          en: 'The recordings in A1.1 and A1.2 are made with AI voices, and the lessons say so. There is no live teacher.',
          de: 'Die Aufnahmen in A1.1 und A1.2 sind mit KI-Stimmen gemacht, und in den Lektionen steht das auch. Eine Live-Lehrkraft gibt es nicht.',
        },
      },
    ],
  },
  pay: {
    title: { en: 'How you pay', de: 'So bezahlen Sie' },
    body: {
      en: 'You pay once for each course. A course is not a subscription, and nothing renews by itself. Lemon Squeezy handles the payment.',
      de: 'Sie bezahlen jeden Kurs einmal. Ein Kurs ist kein Abonnement, und nichts verlängert sich von selbst. Lemon Squeezy wickelt die Zahlung ab.',
    },
  },
  honesty: {
    title: { en: 'How we handle facts', de: 'Wie wir mit Fakten umgehen' },
    items: [
      {
        en: 'Exam facts show their sources and the date we last checked them.',
        de: 'Prüfungsfakten zeigen ihre Quellen und das Datum unserer letzten Prüfung.',
      },
      {
        en: 'Numbers about our content are counted, not estimated.',
        de: 'Zahlen zu unseren Inhalten sind gezählt, nicht geschätzt.',
      },
      {
        en: 'We do not invent reviews. You will see one here only when a real learner wrote it and agreed.',
        de: 'Wir erfinden keine Bewertungen. Hier steht erst eine, wenn eine echte Lernende oder ein echter Lernender sie geschrieben und zugestimmt hat.',
      },
    ],
  },
  sister: {
    title: { en: 'From the same team: Step 1 Germany', de: 'Vom selben Team: Step 1 Germany' },
    body: {
      en: 'Step 1 Germany is our free guide to moving to Germany. There you find the steps, here you learn the language.',
      de: 'Step 1 Germany ist unser kostenloser Leitfaden für den Umzug nach Deutschland. Dort finden Sie die Schritte, hier lernen Sie die Sprache.',
    },
  },
  contact: {
    title: { en: 'Talk to the team', de: 'Schreiben Sie dem Team' },
    body: {
      en: 'A question, a mistake in a lesson or a problem with a payment? Write to us, and we reply by email.',
      de: 'Eine Frage, ein Fehler in einer Lektion oder ein Problem mit einer Zahlung? Schreiben Sie uns. Wir antworten per E-Mail.',
    },
  },
  start: { title: { en: 'See for yourself.', de: 'Überzeugen Sie sich selbst.' } },
};

/** Every sentence of the page as { en, de }, for the tests and the Arabic catalogue. */
export function aboutTexts(node = ABOUT, found = []) {
  if (Array.isArray(node)) node.forEach((child) => aboutTexts(child, found));
  else if (node && typeof node === 'object') {
    if (typeof node.en === 'string') found.push({ en: node.en, de: node.de });
    Object.values(node).forEach((child) => { if (child && typeof child === 'object') aboutTexts(child, found); });
  }
  return found;
}
