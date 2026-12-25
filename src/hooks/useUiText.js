import { useTranslation } from 'react-i18next';
import { sayIn, uiLanguage } from '../lib/uiLanguage.js';

/** `lang` ('de' | 'en' | 'ar') of this screen and `say(english, german, arabic)` in it. */
export default function useUiText() {
  const { i18n } = useTranslation();
  const lang = uiLanguage(i18n.language);
  return { lang, say: sayIn(lang) };
}
