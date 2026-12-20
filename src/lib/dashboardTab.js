import { SELLABLE_LEVELS as COURSE_LEVELS } from '../data/pricing.js';
import { courseForProduct, COURSES, levelsForProduct, ownedPurchases } from '../data/pricing.js';
import { courseHomeFor } from './courseEntry.js';

// Keep the mobile tab aligned with the dashboard without importing the whole
// lesson catalogue into the app shell. A saved, accessible choice comes first
// in BottomNav. The caller falls back to the usual placement rule on null.
export function dashboardTabTarget({ purchases, profile, hasLevelAccess }) {
  const owned = ownedPurchases(purchases);
  const levels = owned.flatMap((p) => levelsForProduct(p.product_key));
  if (levels.some((level) => COURSE_LEVELS.includes(level) && hasLevelAccess(level))) {
    return courseHomeFor({ purchases: owned, hasLevelAccess });
  }
  if (levels.some((level) => hasLevelAccess(level))) return '#learning-path';
  const pack = owned.map((p) => courseForProduct(p.product_key))
    .find((product) => product?.home && !product.levels.length && product.exams?.length);
  if (pack) return pack.home;
  if (owned.some((p) => p.product_key === COURSES.telc_b1_komplett.key)) return '/telc-b1-kurs';
  if (/^b[12](?:\.[12])?$/i.test(profile?.current_level) ||
      (profile?.exam_track && profile.exam_track !== 'none')) return '#learning-path';
  return null;
}
