// Two choices inside a lesson belong to the device, not to the account: the
// language of the buttons (DE / EN) and the Arabic help.
//
// The lessons of A2.1 to B2.2 ask for both through `window.__dmEdition.local`,
// the store that also holds the learner's place. bookmark() in edition.js lets
// only places and finished units reach the server, so both choices were gone at
// the next visit (site check of 2026-12-25, use.md problem 1). The help rows
// inside a lesson read `localStorage` themselves. So both values live in the
// device's storage and the store passes them through. Nothing of it is sent, and
// every other key goes where it went before.
import { safeGet, safeRemove, safeSet } from '../../utils/safeStorage.js';
import { LESSON_LANG_KEY, LESSON_LANGS, writeLessonLang } from '../lesson/lessonLang.js';

export const ARABIC_HELP_KEY = 'dm_ar_help';
/** Set while the site controls the default. An explicit device choice clears this flag. */
export const HELP_BY_SITE_KEY = 'dm_ar_help_by_site';

const CHOICES = { [LESSON_LANG_KEY]: LESSON_LANGS, [ARABIC_HELP_KEY]: ['1', '0'] };
const isChoice = (key) => key === LESSON_LANG_KEY || key === ARABIC_HELP_KEY;
const read = (key) => { const value = safeGet(key); return CHOICES[key].includes(value) ? value : null; };

/** On the Arabic website the help starts switched on. It ends with the Arabic website, unless the learner chose it. */
export function startArabicHelp(arabicSite) {
  const bySite = safeGet(HELP_BY_SITE_KEY);
  if (arabicSite && (bySite === '0' || read(ARABIC_HELP_KEY) === null)) {
    if (safeSet(ARABIC_HELP_KEY, '1')) safeSet(HELP_BY_SITE_KEY, '1');
  } else if (!arabicSite && bySite === '1') {
    safeRemove(ARABIC_HELP_KEY);
    safeRemove(HELP_BY_SITE_KEY);
  }
}

/** The language a lesson opens in: chosen in a lesson before, else German on the German website, else English. */
export const lessonStartLang = (siteLang) => siteLang === 'ar' ? 'en' : read(LESSON_LANG_KEY) ?? (siteLang === 'de' ? 'de' : 'en');

/**
 * The same store, with the two choices kept on this device.
 * A device that refuses storage keeps them for this visit, as before.
 * @param store what the lessons read and write (editionStore)
 * @param {{ siteLang?: string, arabicSite?: boolean, onChoice?: (key: string, value: string) => void }} [site]
 */
export function withDeviceChoices(store, { siteLang = 'en', arabicSite = false, onChoice } = {}) {
  startArabicHelp(arabicSite);
  // The package interprets a missing preference as enabled. Its card hints
  // also consult device storage directly, so supply the same default there.
  if (!arabicSite && read(ARABIC_HELP_KEY) === null && safeSet(ARABIC_HELP_KEY, '0')) {
    safeSet(HELP_BY_SITE_KEY, '0');
  }
  const visit = { [LESSON_LANG_KEY]: lessonStartLang(siteLang), [ARABIC_HELP_KEY]: read(ARABIC_HELP_KEY) ?? (arabicSite ? '1' : '0') };
  const { getItem, setItem, removeItem } = store;
  return Object.assign(store, {
    getItem: (key) => {
      // The Arabic reader uses the English source. An older device choice must
      // not bypass it. An explicit change within this visit still wins.
      if (key === LESSON_LANG_KEY && siteLang === 'ar') return visit[key];
      return isChoice(key) ? read(key) ?? visit[key] : getItem(key);
    },
    setItem(key, value) {
      if (!isChoice(key)) { setItem(key, value); return; }
      const choice = String(value);
      if (!CHOICES[key].includes(choice)) return;
      visit[key] = choice;
      if (key === LESSON_LANG_KEY) writeLessonLang(choice);
      else { safeSet(key, choice); safeRemove(HELP_BY_SITE_KEY); }
      onChoice?.(key, choice);
    },
    removeItem(key) {
      if (!isChoice(key)) { removeItem(key); return; }
      visit[key] = null;
      safeRemove(key);
      if (key === ARABIC_HELP_KEY) safeRemove(HELP_BY_SITE_KEY);
    },
  });
}
