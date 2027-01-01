// Shared by the static home page and the guest player. No account lookup or
// curriculum import in the marketing bundle. The active player owns the run.
import { RUN_MAX_AGE_MS, runKey, unpackRun } from './runState.js';
import { canChoose } from './activityOrder.js';
import { safeGetJSON } from '../../utils/safeStorage.js';

const LEVEL = 'a1.1';
const FIRST = 'a1.1-l01';
export const isFirstLesson = (level, id) => level === LEVEL && id === FIRST;

export function homeLessonEntry({ level, lektion, owner, preview, resumed, search }) {
  return !owner && !preview && !resumed && isFirstLesson(level, lektion.id)
    && !!lektion.pretest?.modelFirst && ['conversation', 'hero', 'course-video'].includes(new URLSearchParams(search).get('from'));
}

export function guestFirstRun(now = Date.now()) {
  const raw = safeGetJSON(runKey(LEVEL, FIRST));
  if (!raw || typeof raw.savedAt !== 'number' || !Number.isSafeInteger(raw.itemIndex) || raw.itemIndex < 0
    || !Number.isSafeInteger(raw.stageIndex) || raw.stageIndex < 0
    || typeof raw.runId !== 'string' || !/^[a-zA-Z0-9_-]{1,40}$/.test(raw.runId)
    || (raw.flow !== 'guided' && raw.flow !== 'legacy' && raw.flow !== undefined)
    || !Array.isArray(raw.dueCards) || raw.dueCards.length
    || ['attempts', 'misses', 'requeued'].some(k => !Array.isArray(raw[k]) || raw[k].some(x => x == null))) return null;
  const run = unpackRun(raw, now, 'guided');
  if (!run || run.stageKey === 'warmup'
    || (!canChoose({ key: run.stageKey }) && !['check', 'requeue'].includes(run.stageKey))) return null;
  if (run.flow === 'guided' && ['dialog', 'phonetik'].includes(run.stageKey)) return null;
  if (run.stageCounts) {
    if (!Object.prototype.hasOwnProperty.call(run.stageCounts, run.stageKey)) return null;
    const count = run.stageCounts[run.stageKey];
    if (run.stageKey !== 'requeue' && (!count || run.itemIndex >= count + Number(run.stageKey === 'read'))) return null;
  }
  // Recap normally removes the run. A failed removal must not revive it.
  // A later repeat of a completed lesson is a new, resumable run.
  const history = safeGetJSON('dm_course_local');
  const done = history?.level === LEVEL && history.lektionen?.[FIRST];
  if (done?.status && Date.parse(done.completedAt) >= run.savedAt) return null;
  return run;
}

export function guestResumeUntil(now = Date.now()) {
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      if (/^sb-.*-auth-token$/.test(window.localStorage.key(i))) return 0;
    }
    const run = guestFirstRun(now);
    // Let the player migrate old versions without promising a specific place.
    return run && !run.flowChanged ? run.savedAt + RUN_MAX_AGE_MS : 0;
  } catch { return 0; }
}
