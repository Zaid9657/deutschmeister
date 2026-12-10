// Course work this device holds and the server may not have yet (DASH-003): a guest's finished
// Lektion (course/localProgress.js) and a signed-in run waiting in the sync outbox
// (course/syncOutbox.js). The course home merges and flushes before it reads; the dashboard does
// the same through the course programme's own exports, and counts what is still waiting, so it
// never offers a Lektion the learner finished on this device.
import { hasLocalProgress, localDoneIds, mergeLocalProgress } from './course/localProgress.js';
import { flushOutbox, pendingRuns } from './course/syncOutbox.js';

/** Send the guest store and the outbox the way the course home does. Never rejects. */
export const sendDeviceWork = (userId, levels) => (userId
  ? (levels.some(hasLocalProgress) ? mergeLocalProgress(userId) : Promise.resolve())
    .then(() => flushOutbox(userId))
    .catch(() => null)
  : Promise.resolve(null));

/** A server read plus this device's unsent completions. A failed read (null) stays unknown. */
export const withDeviceWork = (done, level, userId) => done && new Set([
  ...done,
  ...localDoneIds(level),
  ...pendingRuns(userId).filter((run) => run.level === level).map((run) => run.lektionId),
]);
