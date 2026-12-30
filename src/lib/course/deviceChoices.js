// A2.1–B2.2 use window.__dmEdition.local for both device choices and
// progress. Keep choices out of account bookmarks. Some packaged hint rows
// also read localStorage directly, treating a missing value as enabled.
import { safeGet, safeRemove, safeSet } from '../../utils/safeStorage.js';
import { LESSON_LANG_KEY, LESSON_LANGS, writeLessonLang } from '../lesson/lessonLang.js';

export const ARABIC_HELP_KEY = 'dm_ar_help';
/** Set while the site controls the default. An explicit device choice clears this flag. */
export const HELP_BY_SITE_KEY = 'dm_ar_help_by_site';

const CHOICES = { [LESSON_LANG_KEY]: LESSON_LANGS, [ARABIC_HELP_KEY]: ['1', '0'] };
const isChoice = (key) => key === LESSON_LANG_KEY || key === ARABIC_HELP_KEY;
const read = (key) => { const value = safeGet(key); return CHOICES[key].includes(value) ? value : null; };

// A stored '1' has no owner or language. Only a choice made in this visit
// can opt in. Keep the scope in memory, never in localStorage or bookmarks.
const helpVisits = new WeakMap();

function lessonHelp(accountId, language) {
  const previous = helpVisits.get(window);
  const sameLearner = previous && previous.accountId === accountId;
  const visit = { accountId, language, choice: null };
  if (sameLearner && previous.language === language) visit.choice = previous.choice;
  // An explicit opt-out remains in force after reload. Defaults are marked
  // separately so visiting English first doesn't disable an Arabic account.
  if (previous?.choice === '0' && sameLearner ||
      !previous && read(ARABIC_HELP_KEY) === '0' && safeGet(HELP_BY_SITE_KEY) === null) visit.choice = '0';
  helpVisits.set(window, visit);

  const save = () => {
    const value = visit.choice ?? (accountId && visit.language === 'ar' ? '1' : '0');
    if (safeSet(ARABIC_HELP_KEY, value)) {
      if (visit.choice === null) safeSet(HELP_BY_SITE_KEY, value);
      else safeRemove(HELP_BY_SITE_KEY);
    }
    return value;
  };
  let value = save();
  return {
    get: () => value,
    set(next) {
      if (next === value) return; // A native rerender must not convert a default into a choice.
      visit.choice = next;
      value = save();
    },
    changeLanguage(next) {
      if (next === visit.language) return;
      visit.language = next;
      if (visit.choice === '1') visit.choice = null;
      value = save();
      return value;
    },
  };
}

/** The language a lesson opens in: chosen in a lesson before, else German on the German website, else English. */
export const lessonStartLang = (siteLang) => siteLang === 'ar' ? 'en' : read(LESSON_LANG_KEY) ?? (siteLang === 'de' ? 'de' : 'en');

/**
 * The same store, with the two choices kept on this device.
 * A device that refuses storage keeps them for this visit, as before.
 * @param store what the lessons read and write (editionStore)
 * @param {{ siteLang?: string, accountId?: string, onChoice?: (key: string, value: string) => void }} [site]
 */
export function withDeviceChoices(store, { siteLang = 'en', accountId, onChoice } = {}) {
  const visit = { [LESSON_LANG_KEY]: lessonStartLang(siteLang) };
  const help = lessonHelp(accountId, siteLang === 'ar' ? 'ar' : visit[LESSON_LANG_KEY]);
  const { getItem, setItem, removeItem } = store;
  return Object.assign(store, {
    changeHelpLanguage: help.changeLanguage,
    getItem: (key) => {
      if (key === ARABIC_HELP_KEY) return help.get();
      // The Arabic reader uses the English source. An older device choice must
      // not bypass it. An explicit change within this visit still wins.
      if (key === LESSON_LANG_KEY && siteLang === 'ar') return visit[key];
      return isChoice(key) ? read(key) ?? visit[key] : getItem(key);
    },
    setItem(key, value) {
      if (!isChoice(key)) { setItem(key, value); return; }
      const choice = String(value);
      if (!CHOICES[key].includes(choice)) return;
      if (key === ARABIC_HELP_KEY) help.set(choice);
      else {
        visit[key] = choice;
        writeLessonLang(choice);
      }
      onChoice?.(key, choice);
    },
    removeItem(key) {
      if (!isChoice(key)) { removeItem(key); return; }
      if (key === ARABIC_HELP_KEY) { help.set('0'); return; }
      visit[key] = null;
      safeRemove(key);
    },
  });
}
