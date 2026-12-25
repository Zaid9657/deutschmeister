import { Play, Square } from 'lucide-react';
import { audioFor, playLinesChecked } from '../../lib/lesson/speech.js';
import { usePlayback } from '../../lib/lesson/usePlayback.js';
import { AudioFailureNotice } from './PlayButton.jsx';
import { t, useLessonLang } from '../../lib/lesson/strings.js';

/**
 * Plays the lines of a scene one after the other, as the conversation they are. Only offered when every line has its
 * recording: one computer voice for two people is no conversation. `onLine(index)` names the line that is heard now
 * (null when it is over), so the screen can point at it. Any other play button ends it — one voice at a time.
 */
export default function PlayLines({ lektionId, lines, onLine }) {
  const [lang] = useLessonLang();
  const { state, reason, locked, play, stop } = usePlayback();
  if (lines.length < 2 || !lines.every((line) => audioFor(lektionId, `line-${line.index}`))) return null;

  const on = state === 'loading' || state === 'playing';
  return (
    <div className="mb-3">
      <button
        type="button"
        onClick={on ? stop : () => play(() => playLinesChecked(lektionId, lines, onLine))}
        disabled={locked}
        aria-busy={state === 'loading'}
        className="inline-flex min-h-11 items-center gap-2 rounded-clay border border-rule bg-white px-4 py-2.5 text-sm font-bold text-ink shadow-raise [touch-action:manipulation] active:translate-y-1 active:shadow-none disabled:opacity-60"
      >
        {on ? <Square className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
        {t(on ? 'audio.stop' : 'scene.playAll', lang)}
      </button>
      <AudioFailureNotice reason={reason} />
    </div>
  );
}
