// Which language a screen is read in, and one sentence in that language.
//
// The Arabic reading runs on top of the English app: public/arabic.js replaces
// the sentences it knows and leaves Arabic text alone. A sentence that is new
// therefore brings its own Arabic instead of waiting for the catalogue.
export const uiLanguage = (language) => {
  if (typeof window !== 'undefined' && window.dmReviewLanguage === 'ar') return 'ar';
  return String(language || '').startsWith('de') ? 'de' : 'en';
};

/** say(english, german, arabic). No German or Arabic given = English, which the catalogue may replace. */
export const sayIn = (lang) => (en, de, ar) => {
  if (lang === 'ar') return ar ?? en;
  return lang === 'de' ? de ?? en : en;
};
