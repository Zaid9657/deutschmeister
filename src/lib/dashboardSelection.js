import { SELLABLE_LEVELS as COURSE_LEVELS } from '../data/pricing.js';
import { safeGetJSON, safeSetJSON } from '../utils/safeStorage.js';

// A device preference only. The caller still checks access on every read.
const key = (userId) => `dm_dashboard_level:${userId}`;

export function readDashboardLevel(userId) {
  const level = userId && safeGetJSON(key(userId), null);
  return COURSE_LEVELS.includes(level) ? level : null;
}

export function selectDashboardLevel(userId, level) {
  if (!userId || (level !== null && !COURSE_LEVELS.includes(level))) return;
  safeSetJSON(key(userId), level);
  window.dispatchEvent(new Event('dm-dashboard-level'));
}
