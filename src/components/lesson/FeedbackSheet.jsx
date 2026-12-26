import { useEffect, useRef } from 'react';
import { Check, AlertTriangle, X, Sparkles, Eye, RotateCcw } from 'lucide-react';
import Button from '../ui/Button.jsx';
import { OtherLanguage, inline, isolateLatin } from './NoticeStage.jsx';
import { t, useLessonLang } from '../../lib/lesson/strings.js';
import { RESULT } from '../../lib/lesson/check.js';

// Full literal class strings per tone — never built by template concatenation
// (design-tokens.js: Tailwind's JIT scanner reads raw source text, so a class
// name assembled at runtime never reaches the built CSS).
const TONE = {
  [RESULT.CORRECT]: {
    Icon: Check,
    key: 'feedback.correct',
    className: 'border-siegel bg-siegel-wash text-siegel-deep sm:shadow-raise-siegel',
  },
  [RESULT.TYPO]: {
    Icon: AlertTriangle,
    key: 'feedback.typo',
    className: 'border-accent-aprikose bg-accent-aprikose-wash text-accent-aprikose-ink sm:shadow-raise-aprikose',
  },
  [RESULT.WRONG]: {
    Icon: X,
    key: 'feedback.wrong',
    className: 'border-accent-himbeer bg-accent-himbeer-wash text-accent-himbeer-ink sm:shadow-raise-himbeer',
  },
  // Finished after fixing a wrong try on the spot (matching): done, but not a
  // first-try success and not a typo — the aprikose "attention" tone with its
  // own icon and words.
  [RESULT.CORRECTED]: {
    Icon: RotateCcw,
    key: 'feedback.corrected',
    className: 'border-accent-aprikose bg-accent-aprikose-wash text-accent-aprikose-ink sm:shadow-raise-aprikose',
  },
  // Requeue-only "I don't know" escape hatch (after-evaluation gap #3): a
  // reveal is neither a correct nor a graded-wrong answer to LOOK at — it is
  // the learner asking to be shown — so it gets its own neutral tone rather
  // than borrowing the WRONG red, even though it still grades wrong for
  // accuracy purposes (mastery.js counts first-attempt correctness only).
  revealed: {
    Icon: Eye,
    key: 'feedback.revealed',
    className: 'border-rule bg-paper-sunk text-ink sm:shadow-raise',
  },
};

/**
 * The post-"Check" feedback, as a bottom sheet (Wave 2, 2026-09-19).
 *
 * Correctness stays TEXT + ICON + COLOUR, never colour alone, and the three
 * tones are the existing `Chip`/`Card` accents (limette-adjacent siegel for
 * correct, aprikose for typo, himbeer for wrong) — never the four kasus
 * colours (those mean a grammatical case, design-tokens.js rule 1) and never
 * the retired amber/rose CTA gradient.
 *
 * Fixed to the viewport bottom on mobile (thumb reach, one glance without
 * scrolling past the item), an ordinary card in flow at >=sm, where pinning a
 * sheet over the screen just hides more of it for no reason. It carries the
 * ONE primary action for this screen — "Continue" — and nothing to dismiss
 * it: standard §4 is one action per screen, so there is deliberately no close
 * control, and Escape/outside-tap do nothing (there is nothing to cancel back
 * to; the only way off this screen is Continue).
 *
 * Motion: slides up on mount (`.animate-feedback-sheet`, src/index.css) and
 * sits still under prefers-reduced-motion, both via the site-wide
 * `@media (prefers-reduced-motion: reduce)` gate and the `motion-reduce:`
 * class here as a second line of defence (src/lib/motion.js's own pattern).
 */
export default function FeedbackSheet({ result, expected, hint, hintAr = null, explanation, otherExplanation, onExplain, explainNote = null, onContinue, primaryLabel, revealed, hintOnly = false, showAnswer = false, arrival = false }) {
  const [lang] = useLessonLang();
  const continueRef = useRef(null);
  // The Check button unmounts the moment it is pressed, which dropped keyboard focus to <body>.
  // Focus lands on the one way forward instead — the verdict itself is read by the live region.
  // An answer field that checks on Enter must preventDefault that keydown, or the same key press
  // goes on to activate this Continue and skips the feedback (measured in the browser, 2026-10-06).
  useEffect(() => {
    if (result && continueRef.current) continueRef.current.focus({ preventScroll: true });
  }, [result]);
  // A clue written in Arabic is shown as it stands; every other line comes from the page's translation.
  const arabicHint = hintAr && typeof window !== 'undefined' && window.dmReviewLanguage === 'ar' ? hintAr : null;
  const tone = result ? (revealed ? TONE.revealed : (TONE[result] || TONE[RESULT.WRONG])) : null;
  const verdictLabel = tone && (arrival && hintOnly && (hint || arabicHint) && lang !== 'de'
    ? typeof window !== 'undefined' && window.dmReviewLanguage === 'ar'
      ? 'جرّب مرة أخرى مع هذا التلميح.'
      : 'Try once more with this clue.'
    : t(hintOnly ? 'otter.retry' : tone.key, lang));
  const announcement = tone
    ? [verdictLabel, !hintOnly && (result !== RESULT.CORRECT || showAnswer) && expected ? `${t('feedback.correctIs', lang)} ${expected}` : '', arabicHint ? '' : hint || ''].filter(Boolean).join(' ')
    : '';
  return (
    <>
      {/* Mounted BEFORE there is anything to say: a live region inserted together with its text
          is not reliably announced (VoiceOver), and the verdict alone — not the whole sheet with
          its buttons — is what should be spoken. */}
      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{announcement}{tone && arabicHint && <span lang="ar"> {arabicHint}</span>}</p>
      {tone && (
        <div
          className={
            // bottom: above the cookie banner while it is open (public/consent.js sets --dm-consent-h).
            `dm-action-sheet fixed inset-x-0 bottom-[var(--dm-consent-h,0px)] z-40 max-h-[calc(100dvh-var(--dm-consent-h,0px)-0.5rem)] overflow-y-auto animate-feedback-sheet motion-reduce:animate-none border-t p-4 ` +
            `pb-[calc(1rem+env(safe-area-inset-bottom))] sm:static sm:z-auto sm:mt-4 sm:max-h-none sm:overflow-visible sm:rounded-clay sm:border ` +
            `${tone.className}`
          }
        >
          <div className="mx-auto max-w-2xl">
            <p className="flex items-center gap-2 font-bold">
              <tone.Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              {verdictLabel}
            </p>
            {!hintOnly && (result !== RESULT.CORRECT || showAnswer) && expected && (
              <p className="mt-2 text-[0.9375rem]">
                {t('feedback.correctIs', lang)} <strong className="font-bold" lang="de">{expected}</strong>
              </p>
            )}
            {arabicHint
              ? <p lang="ar" dir="rtl" className="mt-2 text-[0.9375rem] font-bold leading-relaxed">{isolateLatin(arabicHint)}</p>
              : hint && <p className="mt-2 text-[0.9375rem] font-bold">{hint}</p>}
            {!hintOnly && explanation && <p className="mt-2 text-[0.875rem] leading-relaxed">{inline(explanation)}</p>}
            {!hintOnly && otherExplanation && <OtherLanguage text={otherExplanation} lang={lang} className="mt-2" />}
            {/* A visitor has no AI explanation: what it needs stands here instead of a button that ends in “log in”. */}
            {!hintOnly && explainNote && <div className="mt-2 border-t border-current/20 pt-2">{explainNote}</div>}
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {!hintOnly && onExplain && (
                <button
                  type="button"
                  onClick={onExplain}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-pill border border-current bg-white/60 px-3 py-1.5 text-[0.8125rem] font-bold"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" /> {t('feedback.explain', lang)}
                </button>
              )}
              <Button ref={continueRef} onClick={onContinue} size="lg" className="w-full sm:ml-auto sm:w-auto">
                {primaryLabel || t('action.next', lang)}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
