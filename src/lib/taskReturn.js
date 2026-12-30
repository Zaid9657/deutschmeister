// The exam or speaking task a visitor without an account asked for.
//
// The practice tests need an account: ProtectedRoute sent
// everybody to /login ("Welcome Back"), a dead end for somebody who has none,
// so components/TaskSignupDoor.jsx hands such a visitor to the sign-up page.
// A writing task opens without an account; its assessment needs one, and the
// panel under the text (components/WritingAccountAsk.jsx) remembers the task
// before it leads to the sign-up or the log-in page. Either way the task is
// kept here until the account is confirmed (lib/buyIntent.js postAuthPath
// reads it). SpeakingPage also remembers the level and mission before sign-in.
// The text itself is lib/writingDraft.js's and never in an address.
//
// The protection of lib/returnPath.js stays: only addresses rebuilt from the
// registries (examTracks.js, writingTasks.js) are stored or returned, never
// the visitor's own text, and a record is good for three days. The address in
// the confirmation e-mail is not touched; it still opens /login.
import { peekReturnPath } from './returnPath.js';
import { LEVEL_ORDER } from '../config/levels.js';
import { guestDraftWaits } from './writingDraft.js';
import { WRITING_PRACTICE_TRACKS, writingPractice, writingTaskPath } from './writingPractice.js';
import { safeGetJSON, safeSetJSON, safeRemove } from '../utils/safeStorage.js';
import { sayIn } from './uiLanguage.js';

const KEY = 'dm_task_return';
const COURSE_KEY = 'dm_return_to'; // lib/returnPath.js: the course step, for "which is newer"
const TTL_MS = 3 * 24 * 60 * 60 * 1000;

/** The `ref` of the panel's sign-up door, as it appears in acquisition_last_source and in signup_completed. */
export const LETTER_DOOR = 'save-letter';

/**
 * The task an address names, rebuilt from the registries, or null.
 * @param {{ pathname?: unknown, search?: unknown }|null|undefined} from  a router location
 * @returns {null | { kind: 'writing'|'tests'|'speaking', path: string, track?: object, task?: object }}
 */
export function taskDoor(from) {
  if (typeof from?.pathname !== 'string') return null;
  const path = from.pathname.replace(/\/$/, '');
  if (path === '/speaking') {
    // Rebuild the app's own handoff. Never carry arbitrary query values into storage or OAuth.
    const params = new URLSearchParams(typeof from.search === 'string' ? from.search : '');
    const level = params.getAll('level');
    const mission = params.getAll('mission');
    const query = new URLSearchParams();
    if (level.length === 1 && LEVEL_ORDER.includes(level[0].toUpperCase())) {
      query.set('level', level[0].toLowerCase());
      if (mission.length === 1 && /^[1-9]\d{0,2}$/.test(mission[0])) query.set('mission', mission[0]);
    }
    return { kind: 'speaking', path: query.size ? `/speaking/?${query}` : '/speaking/' };
  }
  if (path === '/modelltest') return { kind: 'tests', path: '/modelltest' };
  if (path === '/schreiben') return { kind: 'writing', path: '/schreiben' };
  const track = WRITING_PRACTICE_TRACKS.find((t) => path === writingTaskPath(t));
  if (!track) return null;
  const keys = new URLSearchParams(typeof from.search === 'string' ? from.search : '').getAll('task');
  const task = keys.length === 1 ? writingPractice(track.key).tasks.find((t) => t.taskKey === keys[0]) : null;
  return { kind: 'writing', path: writingTaskPath(track, task), track, ...(task ? { task } : {}) };
}

const toLocation = (path) => {
  const [pathname, query] = String(path || '').split('?');
  return { pathname, search: query ? `?${query}` : '' };
};

/** An address that is exactly one of the tasks above, else null. */
export const safeTaskPath = (path) => {
  if (typeof path !== 'string') return null;
  const door = taskDoor(toLocation(path));
  return door && door.path === path ? path : null;
};

/** Remember the task a guard sent to the sign-up page; returns it, or null when the visitor came from elsewhere. */
export function enterTaskDoor(from, now = Date.now()) {
  const door = taskDoor(from);
  if (door) safeSetJSON(KEY, { path: door.path, at: now });
  return door;
}

/** The remembered task, unless it is too old or a course step was remembered after it. */
export function peekTaskReturn(now = Date.now()) {
  const kept = safeGetJSON(KEY, null);
  const at = Number(kept?.at);
  if (!(at > 0) || now - at > TTL_MS || !safeTaskPath(kept.path)) return null;
  if (peekReturnPath(now) && Number(safeGetJSON(COURSE_KEY, null)?.at) > at) return null;
  return kept.path;
}

export const clearTaskReturn = () => safeRemove(KEY);

/**
 * The panel's sign-up door. A plain href, not a router link: public/attribution.js
 * reads `ref` on a page load only. It names the exam, never the text.
 */
export const letterSignupHref = (track) =>
  `/signup?${new URLSearchParams({ ref: LETTER_DOOR, utm_medium: 'onsite', utm_content: track.slug })}`;

/** What that page load loses, the router state: the task the visitor left, as a location, or null for any other door. */
export function letterDoorFrom(search) {
  if (new URLSearchParams(search || '').get('ref') !== LETTER_DOOR) return null;
  const path = peekTaskReturn();
  return path ? toLocation(path) : null;
}

/** The key that opens it, short enough for a phone. */
export function taskOpenLabel(path, lang = 'en') {
  const door = taskDoor(toLocation(path));
  if (!door) return null;
  const say = sayIn(lang);
  if (door.kind === 'speaking') return say('Open speaking practice', 'Sprechtraining öffnen', 'افتح تدريب المحادثة');
  if (door.kind === 'tests') return say('Open the practice tests', 'Übungstests öffnen', 'افتح الاختبارات التدريبية');
  if (guestDraftWaits(door.task)) return say('Back to your text', 'Zurück zu Ihrem Text', 'العودة إلى نصّك');
  return door.task
    ? say('Open the writing task', 'Schreibaufgabe öffnen', 'افتح مهمة الكتابة')
    : say('Open the writing tasks', 'Schreibaufgaben öffnen', 'افتح مهام الكتابة');
}
