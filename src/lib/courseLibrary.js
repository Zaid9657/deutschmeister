import { SELLABLE_LEVELS, levelsForProduct, ownedPurchases } from '../data/pricing.js';

// Choose only among full courses verified for this account, even after a refund.
// A free first lesson remains on the original guided dashboard.
export function courseLibrary({ purchases, profile, hasFullCourse, selected, courseSeat }) {
  const levels = SELLABLE_LEVELS.filter(level => hasFullCourse(level));
  const owned = [...ownedPurchases(purchases || [])]
    .sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')))
    .flatMap(p => levelsForProduct(p.product_key));
  const preferred = [selected, ...owned, String(profile?.current_level || '').toLowerCase()];
  const level = preferred.find(l => levels.includes(l)) || levels[0] || null;
  return { levels, level, edition: Boolean(level && (courseSeat || !level.startsWith('a1.'))) };
}

// These are navigation destinations only. The server independently checks access.
// The combined player has its own saved places, separate from individual purchases.
export function courseDestination(level, courseSeat = false) {
  if (!SELLABLE_LEVELS.includes(level)) return '/courses/';
  if (courseSeat) return '/course/edition?focus=' + level;
  return level.startsWith('a1.') ? '/course/' + level : '/course/edition?level=' + level;
}

// The course of a level as the props of a link: the course where this account opens it, else the page
// that says what is in it and what it costs. `href` = a full page load (static page or the player).
export function courseLink(level, { hasFullCourse, courseSeat = false } = {}) {
  if (!courseSeat && level.startsWith('a1.')) return { to: courseDestination(level) };
  return { href: courseSeat || hasFullCourse?.(level) ? courseDestination(level, courseSeat) : `/courses/${level.replace('.', '-')}/` };
}

export function focusedPlace(level, recent) {
  if (!SELLABLE_LEVELS.includes(level)) return null;
  const root = '/learn/' + level.replace('.', '') + '/';
  return typeof recent === 'string' && recent.startsWith(root) && /^(?:0[1-9]|1[0-2])\/[a-z0-9-]+$/.test(recent.slice(root.length))
    ? recent : root + '00/plan';
}
