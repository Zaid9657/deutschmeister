import { ArrowLeft } from 'lucide-react';
import Button from '../ui/Button.jsx';
import CommandHelp from './CommandHelp.jsx';
import { partEyebrow, t, useLessonLang } from '../../lib/lesson/strings.js';

// Wave 2 (2026-09-19): a background wash per stage kind, so ten screens in a
// row don't read as one undifferentiated white card. Token classes only —
// `wash` for input-like stages (dialogue, notice), `paper` (default) for a
// plain white card, `sunk` for the recessed panel a recap/summary reads well
// on. Never a new colour: these are the same tones Card.jsx already carries.
const VARIANTS = {
  input: 'bg-siegel-wash',
  practice: '',
  speaking: 'bg-siegel-wash',
  writing: '',
  recap: 'bg-paper-sunk',
};

/**
 * One stage = one screen (standard §4). The shell owns the three constants of
 * that screen: the eyebrow that says where you are, the content, and ONE
 * primary action, normally at the bottom. Back is always allowed — a locked-in
 * exercise is a reason to close the tab. Its two fixed labels (Back, and the
 * default primary) come from the lesson string table in the chrome language.
 *
 * `variant` changes only the background wash and eyebrow tone (design-tokens
 * rule 2: energy is a wash, never a new interactive colour) — callers that
 * pass nothing keep today's plain paper look.
 *
 * `primaryVariant="secondary"` is for the one screen whose main button stands in its content (the course offer on
 * the recap): the way back is then the quiet one, so no screen has two filled buttons.
 *
 * `part` is the stage's part of the Lektion (`stage.part`, set for every stage
 * by the player): the eyebrow then reads „Part 2 of 3 · Grammar“ — the one
 * numbering on every stage header (partEyebrow in strings.js).
 */
export default function StageShell({
  stage = null,
  eyebrow: name,
  part = null,
  title,
  lead,
  onBack,
  primaryLabel = null,
  onPrimary,
  primaryDisabled = false,
  primaryFirst = false,
  deferHelp = false,
  primaryVariant = 'primary',
  secondary = null,
  variant = null,
  children,
}) {
  const [lang] = useLessonLang();
  const arabicPrompt = stage?.kind === 'pretest' && typeof window !== 'undefined' && window.dmReviewLanguage === 'ar';
  const eyebrow = name && partEyebrow(part, name, lang);
  const wash = VARIANTS[variant] || '';
  // Keep a single action in reading and keyboard order, even on long introductions.
  const actions = (
    // Only a row with a usable main button stays above the cookie bar; a row with nothing but Back would lie over the
    // stage's own Check or Submit button.
    <footer className={`${onPrimary && !primaryDisabled ? 'dm-action-row ' : ''}${primaryFirst ? 'mb-5' : 'mt-8'} flex flex-col gap-3 border-t border-rule pt-4 sm:flex-row sm:items-center sm:justify-between`}>
      {onBack ? (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 self-start text-sm font-bold text-graphite hover:text-siegel-deep"
        >
          <ArrowLeft className="h-4 w-4" /> {t('shell.back', lang)}
        </button>
      ) : (
        <span />
      )}
      <div className="flex items-center gap-3 sm:justify-end">
        {secondary}
        {onPrimary && (
          <Button onClick={onPrimary} size="lg" variant={primaryVariant} disabled={primaryDisabled} className="w-full sm:w-auto">
            {primaryLabel || t('action.next', lang)}
          </Button>
        )}
      </div>
    </footer>
  );
  return (
    <section data-first-sentence={stage?.kind === 'pretest' && stage.pretest?.modelFirst ? '' : undefined}
      className={`flex min-h-[60vh] flex-col ${wash ? `-mx-4 rounded-clay px-4 pt-4 sm:-mx-6 sm:px-6 ${wash}` : ''}`}>
      <header className="mb-5">
        {eyebrow && (
          <p className="font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-siegel-deep">{eyebrow}</p>
        )}
        {title && (
          <h1 className="mt-2 font-display text-[1.375rem] font-semibold leading-tight tracking-[-0.018em] sm:text-[1.75rem]">
            {arabicPrompt ? <span lang="de">{title}</span> : title}
          </h1>
        )}
        {/* The meaning of the first task stands open in Arabic, as it does in English (2026-12-26). */}
        {lead && <p className="mt-2 text-[0.9375rem] leading-relaxed text-graphite">{lead}</p>}
        {!deferHelp && <CommandHelp stage={stage} />}
      </header>

      {primaryFirst && actions}
      <div className="flex-1">{children}{deferHelp && <CommandHelp stage={stage} />}</div>

      {!primaryFirst && actions}
    </section>
  );
}
