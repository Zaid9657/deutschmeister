import { useTranslation } from 'react-i18next';
import useUiText from '../../hooks/useUiText.js';

const NAMES = { en: 'English', de: 'Deutsch', ar: 'العربية' };

/**
 * English, Deutsch, العربية: the site's own language choice, on the page itself.
 *
 * Nothing new is stored. English and German go through i18next like the menu's
 * switch; Arabic, and the way out of it, goes through window.dmSelectLanguage,
 * which reloads the page. That function only exists in the published site, so on
 * the dev server the Arabic button is not offered. Every name is in its own
 * language, for a reader who cannot read the page as it is.
 */
export default function PlanLanguage() {
  const { i18n } = useTranslation();
  const { lang, say } = useUiText();
  const hasArabic = typeof window !== 'undefined' && Boolean(window.dmReviewLanguage);
  const choose = (code) => {
    if (code === lang) return;
    if (code === 'ar' || lang === 'ar') window.dmSelectLanguage(code);
    else i18n.changeLanguage(code);
  };
  return (
    <div
      data-language-picker
      role="group"
      aria-label={say('Language of this page', 'Sprache dieser Seite', 'لغة هذه الصفحة')}
      className="inline-flex shrink-0 rounded-pill border border-rule bg-white p-0.5"
    >
      {Object.keys(NAMES).filter((code) => code !== 'ar' || hasArabic).map((code) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-pressed={lang === code}
          onClick={() => choose(code)}
          className={`min-h-11 rounded-pill px-3 text-[0.8125rem] font-bold transition-colors duration-100 motion-reduce:transition-none ${
            lang === code ? 'bg-siegel text-white' : 'text-graphite hover:text-siegel-deep'
          }`}
        >
          {NAMES[code]}
        </button>
      ))}
    </div>
  );
}
