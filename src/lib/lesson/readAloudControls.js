/** A capture failure allows an unassessed confirmation while recording can still be retried. */
export function canSelfConfirmReadAloud({ scoringPossible, phase, canRetry, micError }) {
  if (phase === 'recording' || phase === 'scoring') return false;
  return !!micError || !scoringPossible || (phase === 'scored' && !canRetry);
}

export function canRetryReadAloud({ phase, attempts, maxAttempts, micError }) {
  return attempts < maxAttempts && (phase === 'scored' || (phase === 'idle' && !!micError));
}

// The microphone can close before the answer reaches its lesson. A separate
// lock keeps activity navigation from unmounting any line that is still being
// scored, without preventing playback. Concurrent lines release independently.
const scoring = new Set();
const listeners = new Set();
export const readAloudBusy = () => scoring.size > 0;
export function watchReadAloud(tell) {
  listeners.add(tell);
  return () => listeners.delete(tell);
}
export function holdReadAloud() {
  const release = () => {
    if (scoring.delete(release) && !scoring.size) listeners.forEach(tell => tell());
  };
  scoring.add(release);
  if (scoring.size === 1) listeners.forEach(tell => tell());
  return release;
}
