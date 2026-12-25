// The place of a learner in the free first part of A2.1 to B2.2 (src/data/firstParts.js).
//
// There is no account, so the place lives on the device, under a key of its own. Only what bookmark() lets
// through is kept: the step, and which steps are done. No answers, no notes, no recordings.
// Whoever buys the course goes on there: carryFirstPart() hands the place to the account, once, and only
// when the account has no place in that course yet.
import { safeGetJSON, safeRemove, safeSetJSON } from '../../utils/safeStorage.js';
import { firstPartOf } from '../../data/firstParts.js';
import { bookmark } from './edition.js';

export const FIRST_PART_PREFIX = 'dm_first_part:';
const storeKey = (level) => FIRST_PART_PREFIX + level;
const runKey = (level) => `dm_lesson_run:dm-journey-v1-${level}:${level}-l01-ua`;
const RUN_VERSION = 1;

/** { places, done } of this device: only values the course itself may save. */
export function readFirstPart(level) {
  const raw = firstPartOf(level) ? safeGetJSON(storeKey(level), null) : null;
  const places = {};
  for (const [key, value] of Object.entries(raw?.places && typeof raw.places === 'object' ? raw.places : {})) {
    const kept = typeof value === 'string' ? bookmark(key, value) : undefined;
    if (typeof kept === 'string') places[key] = kept;
  }
  return { places, done: raw?.done === true };
}

const write = (level, state) => safeSetJSON(storeKey(level), state);

/** One change from the lesson. True = it is a place and it is kept on this device. */
export function keepFirstPart(level, key, raw) {
  const value = bookmark(key, raw);
  if (value === undefined || !firstPartOf(level)) return false;
  const state = readFirstPart(level);
  if (value === null) delete state.places[key]; else state.places[key] = value;
  return write(level, state);
}

export const finishFirstPart = (level) => write(level, { ...readFirstPart(level), done: true });
export const clearFirstPart = (level) => safeRemove(storeKey(level));

/**
 * What the full course takes over from this device when it opens: {} or the values to save in the account.
 * @param saved what the account already holds for this course
 */
export function carryFirstPart(level, saved, now = Date.now()) {
  const part = firstPartOf(level);
  if (!part) return {};
  if (Object.entries(saved || {}).some(([key, value]) => typeof bookmark(key, value) === 'string')) {
    clearFirstPart(level); // the account has a place of its own: this one has been handed over, or is older
    return {};
  }
  const { places, done } = readFirstPart(level);
  let run = null;
  try { run = JSON.parse(places[runKey(level)] ?? 'null'); } catch { /* no place */ }
  if (!done && !run) return {};
  const at = done ? { ...part.next, itemIndex: 0 } : {};
  const value = bookmark(runKey(level), JSON.stringify({ flow: 'legacy', attempt: 1, ...run, ...at, v: RUN_VERSION, savedAt: now }));
  if (typeof value !== 'string') return {};
  return { ...places, [runKey(level)]: value, recent: `/learn/${level.replace('.', '')}/01/a` };
}
