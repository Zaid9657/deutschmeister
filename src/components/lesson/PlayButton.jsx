import { Play, RotateCcw, Loader2, Square } from 'lucide-react';
import { playChecked, audioFor } from '../../lib/lesson/speech.js';
import { usePlayback } from '../../lib/lesson/usePlayback.js';
import { AudioSourceBadge } from './DialogStage.jsx';
import { FeedbackArabicHelp } from './ArabicHelp.jsx';
import { t, useLessonLang } from '../../lib/lesson/strings.js';

/**
 * The one play control of the lesson (2026-10 review, "Make audio dependable").
 *
 * - It reports what actually happened: the button turns into „Stop“ only once sound has started
 *   (speech.js `playChecked`), and a failure is said in words with the way out — try again, or
 *   (where the caller allows it) read the line instead. A sound that breaks off halfway is a failure too.
 *   A play action that produced silence used to look exactly like one that worked.
 * - "Slower" replays at a beginner pace (playbackRate 0.75 for a recording, rate 0.75 for the
 *   synthesiser) — a choice the learner makes, not a fixed rate.
 * - The badge says whose voice it is: a recording or the computer voice. Synthetic speech is
 *   never labelled a recording.
 *
 * `onFallback` (optional) is offered after a failure: "Show the text instead". Listening items
 * pass it and record the answer as READ, not heard (skillStatus.listeningSummary).
 *
 * `onHeard` (optional) says whether the line counts as heard (usePlayback.js): true once sound has started, false again
 * when it broke off. While the microphone records, the button is locked: the model would be recorded as the learner.
 */
/** The one-line failure notice for stages that keep their own play controls (dialogue, phonetics). */
export function AudioFailureNotice({ reason }) {
  const [lang] = useLessonLang();
  if (!reason || reason === 'cancelled') return null; // another sound took over: not a failure
  return (
    <>
      <p role="alert" className="mt-3 rounded-clay border border-accent-aprikose bg-accent-aprikose-wash p-3 text-[0.875rem] font-bold text-accent-aprikose-ink">
        {t(`audio.failed.${reason}`, lang)}
      </p>
      <FeedbackArabicHelp keys={[`audio.failed.${reason}`]} />
    </>
  );
}

/** The sign on a play control: loading, playing (a press stops it), or its own sign. */
export function SoundIcon({ state, idle: Idle = Play, className = 'h-4 w-4' }) {
  if (state === 'loading') return <Loader2 className={`${className} motion-safe:animate-spin`} aria-hidden="true" />;
  const Sign = state === 'playing' ? Square : Idle;
  return <Sign className={className} aria-hidden="true" />;
}

export default function PlayButton({ lektionId, audioKey, text, rate = 0.92, label, onFallback, fallbackLabel, onHeard, onSelect }) {
  const [lang] = useLessonLang();
  const recorded = !!audioFor(lektionId, audioKey, text);
  const { state, reason, device, locked, play: start, stop } = usePlayback({ item: `${lektionId} ${audioKey} ${text}`, onHeard });
  const play = (slow) => {
    onSelect?.();
    return start(() => playChecked(lektionId, audioKey, text, { rate: slow ? 0.75 : rate, slow }));
  };

  const loading = state === 'loading';
  const playing = state === 'playing';
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={playing ? stop : () => play(false)}
          disabled={loading || locked}
          aria-busy={loading}
          className="inline-flex min-h-11 items-center gap-2 rounded-clay border border-rule bg-white px-4 py-2.5 text-sm font-bold text-ink shadow-raise [touch-action:manipulation] active:translate-y-1 active:shadow-none disabled:cursor-wait disabled:opacity-60"
        >
          <SoundIcon state={state} />
          {playing ? t('audio.stop', lang) : label || t('action.play', lang)}
        </button>
        <button
          type="button"
          onClick={() => play(true)}
          disabled={loading || locked}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-pill border border-rule bg-white px-3 py-2 text-[0.8125rem] font-bold text-graphite [touch-action:manipulation] hover:border-siegel disabled:cursor-wait disabled:opacity-60"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" /> {t('audio.slower', lang)}
        </button>
        <AudioSourceBadge recorded={recorded && !device} />
      </div>
      <p aria-live="polite" className={state === 'failed' ? 'rounded-clay border border-accent-aprikose bg-accent-aprikose-wash p-3 text-sm font-bold text-accent-aprikose-ink' : 'sr-only'}>{state === 'failed' ? t(`audio.failed.${reason || 'error'}`, lang) : ''}</p>
      {state === 'failed' && (
        // The persistent visible live region above owns the single failure message.
        <div className="rounded-clay border border-accent-aprikose bg-accent-aprikose-wash p-3 text-[0.875rem] text-accent-aprikose-ink">
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" onClick={() => play(false)} className="min-h-11 rounded-pill border border-current bg-white/70 px-3 font-bold">
              {t('audio.retry', lang)}
            </button>
            {onFallback && (
              <button type="button" onClick={onFallback} className="min-h-11 rounded-pill border border-current bg-white/70 px-3 font-bold">
                {fallbackLabel || t('audio.showText', lang)}
              </button>
            )}
          </div>
          <FeedbackArabicHelp keys={[`audio.failed.${reason}`]} />
        </div>
      )}
    </div>
  );
}
