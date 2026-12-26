import { curriculumFor } from '../../data/curricula/index.js';
import { freeLektionen } from '../../config/freeTier.js';
import { courseDestination } from '../courseLibrary.js';
import { curriculumNodeHref } from '../courseNext.js';
import { runKey, unpackRun, RUN_MAX_AGE_MS } from '../lesson/runState.js';
import { safeGetJSON } from '../../utils/safeStorage.js';

// Only this account's own unfinished attempts may choose where a login goes.
// The player's explicit guest hand-off (readRun) is separate. Do not let a
// completed lesson, another learner, or a stored URL decide access.
export function guidedResume({ owner, level, doneIds, fullCourse, evidence, now = Date.now() }) {
  const curriculum = curriculumFor(level);
  if (!owner || !curriculum || !doneIds) return null;
  const { cursor, rows } = evidence || {};
  const free = freeLektionen(level);
  let latest = null;
  for (const lesson of curriculum.lektionen) {
    if (!fullCourse && lesson.nr > free) continue;
    const row = rows?.find(r => r.lektion_id === lesson.id);
    if (doneIds.has(lesson.id) || (row && row.status !== 'started')) continue;
    const own = unpackRun(safeGetJSON(runKey(level, lesson.id, owner)), now, lesson.flow || 'legacy');
    const account = cursor?.level === level && cursor.nr === lesson.nr ? cursor.savedAt : null;
    const recent = Number.isSafeInteger(account) && account >= now - RUN_MAX_AGE_MS && account <= now + 60000;
    const started = Date.parse(row?.updated_at);
    const savedAt = Math.max(own?.savedAt || 0, recent ? account : 0,
      started > 0 && started <= now + 60000 ? started : 0);
    if (savedAt && (!latest || latest.savedAt < savedAt)) {
      latest = { lesson, savedAt, href: curriculumNodeHref(level, { kind: 'lektion', nr: lesson.nr }),
        exact: !!own || recent };
    }
  }
  return latest;
}

// Each individually purchased edition has its own place. The combined
// edition holds one for all levels, including A1. Never trust a server URL.
export function editionResume(saved, library, courseSeat) {
  const match = typeof saved?.recent === 'string' && /^\/learn\/([ab][12])([12])\/(0[1-9]|1[0-2])\/([a-z])$/.exec(saved.recent);
  if (!match || !library.edition) return null;
  const level = match[1] + '.' + match[2];
  if (!library.levels.includes(level) || (!courseSeat && level !== library.level)) return null;
  return { level, href: courseDestination(level, courseSeat), place: match[3] + match[4].toUpperCase() };
}
