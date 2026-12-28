import { SELLABLE_LEVELS } from '../data/pricing.js';
import { safeGet, safeRemove, safeSetJSON } from '../utils/safeStorage.js';

// This bookmark never creates a purchase intent. Prices and availability must
// be checked again when it is displayed, even in the same browser session.
export const SAVED_COURSE_KEY = 'dm_saved_course_v1';
export const SAVED_COURSE_DAYS = 7;
export const SAVED_COURSE_TTL = SAVED_COURSE_DAYS * 24 * 60 * 60 * 1000;

export function forgetSavedCourse() {
  return safeRemove(SAVED_COURSE_KEY);
}

export function saveCourse(level, now = Date.now()) {
  if (!SELLABLE_LEVELS.includes(level) || !Number.isSafeInteger(now) || now < 0) return false;
  return safeSetJSON(SAVED_COURSE_KEY, { level, savedAt: now });
}

export function readSavedCourse(now = Date.now()) {
  const raw = safeGet(SAVED_COURSE_KEY);
  if (raw === null) return null;
  try {
    const item = JSON.parse(raw);
    if (SELLABLE_LEVELS.includes(item?.level) && Object.keys(item).length === 2 &&
        Number.isSafeInteger(item.savedAt) && item.savedAt >= 0 &&
        now >= item.savedAt && now - item.savedAt < SAVED_COURSE_TTL) return item;
  } catch {
    // Drop unreadable or stale entries without disrupting checkout.
  }
  forgetSavedCourse();
  return null;
}
