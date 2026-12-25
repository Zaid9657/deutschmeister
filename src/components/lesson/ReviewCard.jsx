import { useEffect } from 'react';
import { Check, Volume2, X } from 'lucide-react';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import Chip from '../ui/Chip.jsx';
import { AudioSourceBadge } from './DialogStage.jsx';
import { FeedbackArabicHelp } from './ArabicHelp.jsx';
import { inline } from './NoticeStage.jsx';
import { SoundIcon } from './PlayButton.jsx';
import { usePlayback } from '../../lib/lesson/usePlayback.js';
import { t } from '../../lib/lesson/strings.js';

// The per-mode review-card renderer, pulled out of src/pages/lesson/ReviewPage.jsx
// (the Wiederholen screen) so the lesson player's warm-up stage (stage 0) can
// render the SAME four card faces — flashcard, listening, typed, say-it — for
// its due cards instead of the flat read-only list it used to show. One
// component, two callers: ReviewPage.jsx and LessonPlayerPage.jsx's warm-up.

/** Which of a card kind's modes to use for its Nth review — rotates so the same word isn't always met the same way. */
export const MODES_BY_KIND = {
  word: ['flashcard', 'listening', 'typed'],
  // Not typed: the typed face showed the German rule paragraph and accepted only the notice's
  // example sentences, so correct German („Ich bin Lehrer." on the `sein` card) was marked wrong
  // (Codex review, 2026-10-09). Typed comes back with authored prompt/answer pairs per pattern.
  pattern: ['flashcard'],
  sentence: ['listening', 'say', 'flashcard'],
};

export const modeForCard = (kind, index) => {
  const modes = MODES_BY_KIND[kind] || MODES_BY_KIND.word;
  return modes[index % modes.length];
};

/**
 * `content` is a cardIndex entry (kind/front/back/speak/detail/lektionNr/
 * accepted/caseSensitive) — never a database row. `onGrade(correct)` is the
 * caller's job: ReviewPage writes through `gradeCard` and moves to the next
 * due card; the player's warm-up grades the same way but never blocks the
 * lesson on the write (see LessonPlayerPage.jsx's warm-up section).
 *
 * `onPlay()` begins the card's sound and resolves to the checked player's result (speech.js). A listening card starts
 * it by itself, and the card says when no sound came or it broke off, with the way out: try again, or show the text
 * (Codex rescore, 2026-10-15 — a silent card looked like a heard one). A press while it plays stops it.
 */
export default function ReviewCard({
  content,
  mode,
  lang,
  revealed,
  onReveal,
  typed,
  onTypedChange,
  onCheckTyped,
  verdict,
  onPlay,
  hasRecording,
  onGrade,
}) {
  const sound = usePlayback({ item: content });
  const listen = () => sound.play(onPlay);
  useEffect(() => {
    if (content && mode === 'listening') listen();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new card speaks once, not every new callback
  }, [content, mode]);
  if (!content) return null;
  // An empty typed answer is not an answer (the checkpoint's rule): it used to lock the card as wrong.
  const canCheck = String(typed || '').trim().length > 0;
  // A typed answer that was wrong is graded: „Knew it" beside it saved „wrong" all the same.
  const missed = mode === 'typed' && verdict === false;
  return (
    <Card className="mt-6 p-5 sm:p-6">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Chip tone="label">{t(`review.mode.${mode}`, lang)}</Chip>
        {content.lektionNr && (
          <span className="font-data text-[0.6875rem] uppercase tracking-[0.13em] text-graphite">
            {t('review.lesson', lang, { nr: content.lektionNr })}
          </span>
        )}
      </div>

      {mode === 'listening' ? (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" onClick={sound.state === 'playing' ? sound.stop : listen} disabled={sound.state === 'loading' || sound.locked} aria-busy={sound.state === 'loading'}>
              <SoundIcon state={sound.state} idle={Volume2} /> {t(sound.state === 'playing' ? 'audio.stop' : 'action.listenAgain', lang)}
            </Button>
            <AudioSourceBadge recorded={hasRecording && !sound.device} />
          </div>
          {revealed && <p className="mt-4 font-display text-xl text-ink" lang="de">{content.front}</p>}
        </>
      ) : mode === 'typed' ? (
        <>
          <p className="font-display text-xl text-ink">{content.back || content.front}</p>
          <form
            className="mt-4 flex flex-col gap-3 sm:flex-row"
            onSubmit={(event) => { event.preventDefault(); if (canCheck) onCheckTyped(); }}
          >
            <label className="sr-only" htmlFor="review-answer">{t('review.inGerman', lang)}</label>
            <input
              id="review-answer"
              value={typed}
              onChange={(event) => onTypedChange(event.target.value)}
              disabled={revealed}
              autoComplete="off"
              spellCheck={false}
              className="w-full rounded-clay border border-rule bg-white px-4 py-3 font-body text-base text-ink placeholder:text-graphite/60 disabled:bg-paper-sunk"
              placeholder={t('review.typePlaceholder', lang)}
            />
            {!revealed && <Button type="submit" disabled={!canCheck} className="sm:w-auto">{t('action.check', lang)}</Button>}
          </form>
          {revealed && (
            <p className={`mt-3 flex items-center gap-2 text-sm font-bold ${verdict ? 'text-accent-limette-ink' : 'text-accent-himbeer-ink'}`}>
              {verdict ? <Check className="h-4 w-4" aria-hidden="true" /> : <X className="h-4 w-4" aria-hidden="true" />}
              {verdict ? t('feedback.correct', lang) : t('review.correctIs', lang, { answer: content.front })}
            </p>
          )}
        </>
      ) : (
        <>
          <p className="font-display text-xl text-ink" lang="de">{content.front}</p>
          {content.detail && <p className="mt-1 text-sm text-graphite">{content.detail}</p>}
          {/* A rule card's back is the notice's text: its bold marks, and its English in English chrome. */}
          {revealed && content.back && (
            <p className="mt-3 text-[0.9375rem] text-ink" lang={lang !== 'de' && content.backEn ? 'en' : undefined}>
              {inline(lang !== 'de' && content.backEn ? content.backEn : content.back)}
            </p>
          )}
        </>
      )}

      <p className="sr-only" aria-live="polite">{sound.state === 'failed' ? t(`audio.failed.${sound.reason}`, lang) : ''}</p>
      {sound.state === 'failed' && (
        <div className="mt-3 rounded-clay border border-accent-aprikose bg-accent-aprikose-wash p-3 text-[0.875rem] text-accent-aprikose-ink">
          <p className="font-bold">{t(`audio.failed.${sound.reason}`, lang)}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" onClick={listen} className="min-h-11 rounded-pill border border-current bg-white/70 px-3 font-bold">
              {t('audio.retry', lang)}
            </button>
            {!revealed && (
              <button type="button" onClick={onReveal} className="min-h-11 rounded-pill border border-current bg-white/70 px-3 font-bold">
                {t('audio.showText', lang)}
              </button>
            )}
          </div>
          <FeedbackArabicHelp keys={[`audio.failed.${sound.reason}`]} />
        </div>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        {!revealed && mode !== 'typed' && (
          <Button onClick={() => { onReveal(); if (mode === 'say') listen(); }}>
            {t(mode === 'say' ? 'review.sayReveal' : 'review.reveal', lang)}
          </Button>
        )}
        {revealed && missed && <Button onClick={() => onGrade(false)}>{t('action.next', lang)}</Button>}
        {revealed && !missed && (
          <>
            <Button variant="secondary" onClick={() => onGrade(false)}>
              <X className="h-4 w-4" aria-hidden="true" /> {t('review.again', lang)}
            </Button>
            <Button onClick={() => onGrade(true)}>
              <Check className="h-4 w-4" aria-hidden="true" /> {t('review.knew', lang)}
            </Button>
          </>
        )}
      </div>
    </Card>
  );
}
