import { Languages } from 'lucide-react';
import { LESSON_LANGS, t, useLessonLang } from '../../lib/lesson/strings.js';

/**
 * The Deutsch-Modus toggle: one small control in the header row of the player,
 * the checkpoint and the review screen. Two pills, `aria-pressed` on the one
 * that is on, persisted through useLessonLang (`dm_lesson_lang`). Default
 * English (docs/language-strategy.md: English chrome, German content). It
 * switches the CHROME only — the dialogue, the questions and the answers are
 * German in both modes, because that is what is being learned.
 *
 * Each pill is labelled in its own language („Deutsch" / "English") so the
 * learner who cannot read the current chrome can still find the way out.
 */
export default function LangToggle({ className = '', syncQuery = false }) {
  const [lang, setLang] = useLessonLang();
  const review = typeof window !== 'undefined' && window.dmReviewLanguage;
  const arabic = review === 'ar';
  // Room links can pin ?lang=. Update it as well as local storage so a
  // reload of the same tab cannot restore the previous language.
  const pinned = syncQuery && review && new URLSearchParams(window.location.search).has('lang');
  return (
    <div data-language-picker
      role="group"
      aria-label={t('lang.label', lang)}
      className={`inline-flex shrink-0 items-center rounded-pill border border-rule bg-white ${className}`}
    >
      <Languages className="me-1 ms-2.5 h-4 w-4 text-graphite max-sm:hidden" aria-hidden="true" />
      {(review ? [...LESSON_LANGS, 'ar'] : LESSON_LANGS).map((code) => {
        const on = (arabic ? 'ar' : lang) === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => arabic || code === 'ar' || pinned ? window.dmSelectLanguage(code) : setLang(code)}
            aria-pressed={on}
            className={`min-h-11 min-w-11 rounded-pill px-1.5 font-data text-xs font-bold uppercase tracking-[0.02em] sm:px-2 sm:tracking-[0.08em] transition-colors duration-100 motion-reduce:transition-none ${
              on ? 'bg-siegel text-white' : 'text-graphite hover:text-siegel-deep'
            }`}
          >
            {code === 'ar' ? 'العربية' : t(`lang.${code}`, lang)}
          </button>
        );
      })}
    </div>
  );
}
