// The sister site, step1germany.com: a free guide to moving to Germany by the same team, with an
// official source for every fact. This module is everything DeutschMeister says about it and every
// address it links there. Rendered by components/Step1Handover.astro (exam pages and guides) and by
// layouts/Layout.astro (footer line, welcome line).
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

// 40 is the length of the level test (tests/step1-handover.test.mjs holds it to the test's own page).
export const STEP1_WELCOME = {
  de: { hello: 'Sie kommen von Step 1 Germany?', test: 'Finden Sie Ihr Niveau mit 40 Fragen', or: ', oder', lesson: 'beginnen Sie mit Lektion 1' },
  en: { hello: 'Coming from Step 1 Germany?', test: 'Find your level in 40 questions', or: ', or', lesson: 'start with lesson 1' },
  ar: { hello: 'هل وصلت من موقع Step 1 Germany؟', test: 'حدّد مستواك من خلال 40 سؤالًا', or: '، أو', lesson: 'ابدأ بالدرس الأول' },
};
