// The app's first language on a visit where nobody has chosen one yet.
//
// The app opened in English unless the visitor had pressed the language switch
// before. The exam pages under /pruefung/ and most guides are German only, so a
// visitor who pressed "Übungstest starten" there met an English box. The order:
//
//   1. a choice made with the switch (the stored language) always wins;
//   2. a link may carry the language: `?lang=de` or `?lang=en`;
//   3. the language this visit already started with (session storage);
//   4. the page of this site the visitor came from: exam pages and guides.
//
// Steps 2 to 4 last for the visit only and are never stored as the visitor's
// choice, so the static pages keep offering their own language. The Arabic
// reading (window.dmReviewLanguage) replaces English text afterwards, so it
// always starts from English.
export const VISIT_LANG_KEY = 'dm_visit_lang';

/** The two guides written in English; every other guide is German. tests/visit-language.test.mjs compares them. */
export const ENGLISH_GUIDES = Object.freeze(['goethe-b1-speaking-presentation', 'goethe-b1-writing-examples']);

const known = (lang) => (lang === 'de' || lang === 'en' ? lang : null);

/** `?lang=` of an address, when it is given exactly once and names one of the two languages. */
export function langFromSearch(search = '') {
  const values = new URLSearchParams(search).getAll('lang');
  return values.length === 1 ? known(values[0]) : null;
}

/** The language of the page of this site that led here, or null. */
export function langFromReferrer(referrer, origin) {
  if (!referrer || !origin) return null;
  let page;
  try {
    page = new URL(referrer);
  } catch {
    return null;
  }
  if (page.origin !== origin) return null;
  const [, area, slug] = /^\/(pruefung|leitfaden)(?:\/([^/]+))?\/?$/.exec(page.pathname) || [];
  if (area === 'pruefung') return 'de';
  if (area === 'leitfaden' && slug) return ENGLISH_GUIDES.includes(slug) ? 'en' : 'de';
  return null;
}

/**
 * @param {{ stored?: unknown, search?: string, visit?: unknown, referrer?: string, origin?: string, arabic?: boolean }} from
 * @returns {{ lang: 'de'|'en', visit: 'de'|'en'|null }} the language to start with, and what to remember for this visit
 */
export function startLanguage({ stored, search, visit, referrer, origin, arabic = false } = {}) {
  const chosen = known(stored);
  if (chosen) return { lang: chosen, visit: null };
  if (arabic) return { lang: 'en', visit: null };
  const found = langFromSearch(search) || known(visit) || langFromReferrer(referrer, origin);
  return { lang: found || 'en', visit: found };
}
