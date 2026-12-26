// The sister site, step1germany.com: a free guide to moving to Germany by the same team, with an
// official source for every fact. This module is everything DeutschMeister says about it and every
// address it links there. Rendered by components/Step1Handover.astro (exam pages and guides), by
// components/Step1Welcome.astro (the welcome line for its readers) and by layouts/Layout.astro (footer line).
//
// ADDRESSES. German and English pages link the ENGLISH guides (the German ones are machine
// translated, so a German page says „auf Englisch"); the Arabic mirror links the Arabic guides
// (astro-site/arabic-links.mjs). utm_campaign is OUR page, so the other site can see which page
// sent the reader.
//
// LIMIT. The sister site's facts are the sister site's: no level, fee or rule is repeated here, and
// the block names no buying page. A reader about to pay is not sent away (isBuyingPage).
//
// The Arabic strings are used by the hand-written /ar/ page and must equal translations/
// step1germany.json, which the generated Arabic pages use (tests/step1-handover.test.mjs).

import { firstPartOf, firstPartHref } from '../../../src/data/firstParts.js';

export const STEP1_ORIGIN = 'https://step1germany.com';

/** The value step1germany.com puts in utm_source on its links to us. */
export const STEP1_SOURCE = 'step1germany';

// Each address answered 200 in English and in Arabic on 2026-12-24.
export const STEP1_GUIDES = {
  'german-levels-a1-c1': {
    de: 'Deutschniveaus A1 bis C1: Was wofür verlangt wird',
    en: 'German levels A1 to C1: what each one is asked for',
  },
  'german-language-exams': {
    de: 'Welche Deutschprüfung passt zu Ihrem Ziel?',
    en: 'Which German exam fits your goal?',
  },
  'dtz-leben-in-deutschland': {
    de: 'DTZ und „Leben in Deutschland“: die Prüfungen im Integrationskurs',
    en: 'DTZ and “Life in Germany”: the integration course exams',
  },
  'german-citizenship': {
    de: 'Deutsche Staatsangehörigkeit: Voraussetzungen und Schritte',
    en: 'German citizenship: requirements and steps',
  },
};

// ONE guide per page. Why these four, and not the others that were read:
//   A1, A2   the levels guide says which visa or job asks for which level. The guide on family
//            reunification was the obvious pick for Start Deutsch 1 and is wrong for it: it is about
//            workers' spouses, whom the law exempts from proving German.
//   DTZ      the guide on that very exam and the second test of the integration course.
//   B1       citizenship is the step that asks for exactly B1.
//   B2, and the guides that cover several exams: the guide on choosing an exam. The nursing guide
//            speaks to one profession only.
export const STEP1_EXAM_PAGES = {
  'start-deutsch-1': 'german-levels-a1-c1',
  'goethe-a2': 'german-levels-a1-c1',
  dtz: 'dtz-leben-in-deutschland',
  'telc-b1': 'german-citizenship',
  'goethe-b1': 'german-citizenship',
  'telc-b2': 'german-language-exams',
};

export const STEP1_GUIDE_PAGES = {
  'start-deutsch-1': 'german-levels-a1-c1',
  'goethe-a2': 'german-levels-a1-c1',
  dtz: 'dtz-leben-in-deutschland',
  'dtz-brief-termin-absagen': 'dtz-leben-in-deutschland',
  'dtz-brief-vermieter': 'dtz-leben-in-deutschland',
  'dtz-gemeinsam-etwas-planen': 'dtz-leben-in-deutschland',
  'dtz-sprechen-bild-beschreiben': 'dtz-leben-in-deutschland',
  'telc-b1': 'german-citizenship',
  'telc-b1-brief-beschwerde': 'german-citizenship',
  'telc-b1-email-einladung': 'german-citizenship',
  'telc-b1-gemeinsam-etwas-planen': 'german-citizenship',
  'telc-b1-sprechen-ueber-ein-thema': 'german-citizenship',
  'goethe-b1': 'german-citizenship',
  'goethe-b1-speaking-presentation': 'german-citizenship',
  'goethe-b1-writing-examples': 'german-citizenship',
  'brief-schreiben-b1': 'german-language-exams',
  'modelltest-deutsch-b1': 'german-language-exams',
  'telc-b2': 'german-language-exams',
};

const PAGES = { exam_page: STEP1_EXAM_PAGES, guide: STEP1_GUIDE_PAGES };

const labelled = (path, medium, campaign) => `${STEP1_ORIGIN}${path}?${new URLSearchParams({
  utm_source: 'deutschmeister', utm_medium: medium, ...(campaign && { utm_campaign: campaign }),
})}`;

/** The one guide for an exam page (`exam_page`) or a Leitfaden (`guide`). A page without one stops the build. */
export function step1Guide(medium, slug) {
  const key = PAGES[medium]?.[slug];
  if (!key) throw new Error(`step1germany: no guide chosen for ${medium} "${slug}"`);
  return { ...STEP1_GUIDES[key], href: labelled(`/en/articles/${key}/`, medium, slug) };
}

/** The sister site's home page, for the footer line. */
export const step1Home = (lang) => labelled(lang === 'ar' ? '/ar/' : '/en/', 'footer');

/** The pages that sell something: no way out to another site there, not even in the footer. */
export const isBuyingPage = (pathname) => /^\/(?:pricing|courses|telc-b1-komplettvorbereitung)(?:\/|$)/.test(pathname);

export const STEP1_BLOCK = {
  de: {
    heading: 'Brauchen Sie das Zertifikat für ein Visum, eine Arbeitsstelle oder die Einbürgerung?',
    body: 'Step 1 Germany zeigt Ihnen, was außerdem verlangt wird: kostenlos und mit offiziellen Quellen. Vom selben Team wie DeutschMeister.',
    language: '(auf Englisch)',
  },
  en: {
    heading: 'Do you need the certificate for a visa, a job or citizenship?',
    body: 'Step 1 Germany shows you what else is required: free, and with official sources. From the same team as DeutschMeister.',
  },
};

export const STEP1_FOOTER = {
  de: 'Vom selben Team: Step 1 Germany, ein kostenloser Leitfaden für den Umzug nach Deutschland (auf Englisch)',
  en: 'From the same team: Step 1 Germany, a free guide to moving to Germany',
  ar: 'من الفريق نفسه: Step 1 Germany، دليل مجاني للانتقال إلى ألمانيا',
};

// THE WELCOME LINE. A reader sent by the sister site gets one sentence under the header, with a free
// next step that fits the page and the guide just read. Its links say which guide and which language:
//   ?utm_source=step1germany&utm_medium=article_practice&utm_campaign=ar-plan-b1-b2&utm_content=s1g_articles_ar
//
// 40 is the length of the level test and eight the number of courses (tests/step1-handover.test.mjs holds
// both to their own source). German has only the words its pages use: the guides are followed on the
// home page and the free first parts stand on course pages, and both are in English and Arabic.
export const STEP1_WELCOME = {
  de: {
    hello: 'Sie kommen von Step 1 Germany?',
    test: 'Finden Sie Ihr Niveau mit 40 Fragen', free: ', ohne Konto.', or: ', oder', lesson: 'beginnen Sie mit Lektion 1',
  },
  en: {
    hello: 'Coming from Step 1 Germany?',
    test: 'Find your level in 40 questions', free: ', no account needed.', or: ', or', lesson: 'start with lesson 1',
    courses: 'see all eight courses',
    first: 'Try the first part of this course free', orTest: 'find your level first',
    exams: 'See what each exam asks for', examNames: ': Goethe, telc and DTZ (in German).',
    dtz: 'See what the DTZ asks for', dtzPractice: ', with practice (in German).',
  },
  ar: {
    hello: 'هل وصلت من موقع Step 1 Germany؟',
    test: 'حدّد مستواك من خلال 40 سؤالًا', free: '، دون حساب.', or: '، أو', lesson: 'ابدأ بالدرس الأول',
    courses: 'اطّلع على الدورات الثماني',
    first: 'جرّب الجزء الأول من هذه الدورة مجانًا', orTest: 'حدّد مستواك أولًا',
    exams: 'تعرّف على ما يتطلبه كل امتحان', examNames: ': Goethe وtelc وDTZ.',
    dtz: 'تعرّف على ما يتطلبه امتحان DTZ', dtzPractice: '، مع تدريبات عليه.',
  },
};

/** Which words of STEP1_WELCOME are links, and where they lead. */
const LINKS = { test: '/level-test/', orTest: '/level-test/', lesson: '/course/a1.1/l/1', courses: '/courses/', exams: '/pruefung/', dtz: '/pruefung/dtz/' };

/** The sentences after the greeting, as words of STEP1_WELCOME. */
export const STEP1_LINES = {
  start: ['test', 'or', 'lesson'],
  test: ['test', 'free'],
  courses: ['test', 'or', 'courses'],
  exams: ['exams', 'examNames'],
  dtz: ['dtz', 'dtzPractice'],
  first: ['first', 'or', 'orTest'],
};

/** The guides (utm_campaign without its language) whose readers get another line than `start` on the home page. */
export const STEP1_READERS = {
  test: ['german-levels-a1-c1', 'german-apps-resources', 'job-interview-germany', 'pathway-language-planning', 'pathway-ausbildung-planning'],
  courses: ['plan-b1-b2', 'learn-german-while-working', 'pathway-language-next'],
  exams: ['german-language-exams'],
  dtz: ['dtz-leben-in-deutschland', 'integrationskurs'],
};

// Lesson 1 is the first lesson of A1.1: nobody on a page about an exam or a higher level is sent there.
const BEYOND_LESSON_1 = /^\/(?:pruefung|leitfaden|telc-b1-komplettvorbereitung)\/|^\/courses\/(?!a1-1\/)|^\/grammar\/(?!a1\.1\/)[ab]/;

/**
 * The welcome lines of one page, the usual one first. Every sentence is a list of { text, href }.
 * `guides`: the readers of these guides get this line instead.
 * `lang`: on a German page, the line for every reader who did not come from a German one.
 */
export function step1Lines(pathname, lang = 'en') {
  const path = pathname.replace(/^\/ar\//, '/');
  const level = path.match(/^\/courses\/([ab][12])-([12])\/$/)?.slice(1).join('.');
  const line = (name, language = lang, extra = {}) => ({
    ...extra,
    parts: ['hello', ...STEP1_LINES[name]].map((word) => ({
      text: STEP1_WELCOME[language][word],
      href: word === 'first' ? firstPartHref(level) : LINKS[word],
    })),
  });
  const name = firstPartOf(level) ? 'first' : BEYOND_LESSON_1.test(path) ? 'test' : 'start';
  if (lang === 'de') return [line(name), line(name, 'en', { lang: 'en' })];
  if (path !== '/') return [line(name)];
  return [line(name), ...Object.entries(STEP1_READERS).map(([key, guides]) => line(key, lang, { guides }))];
}
