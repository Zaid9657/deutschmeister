import { courseForLevel } from '../data/pricing.js';
import { FREE_COURSE_HREF } from '../data/offers.js';
import { hasRecurringBilling } from './checkoutAccess.js';
import { safeGet, safeSet } from '../utils/safeStorage.js';

export const RETURN_DISMISS_MS = 7 * 24 * 60 * 60 * 1000;
const dismissKey = (userId) => `dm_trial_return_dismissed:${userId}`;
export function returnDismissed(userId, now = Date.now()) {
  const at = Number(safeGet(dismissKey(userId)));
  return at > 0 && at <= now && now - at < RETURN_DISMISS_MS;
}
export const dismissReturn = (userId, now = Date.now()) => safeSet(dismissKey(userId), String(now));
export const hideReturnBanner = (path) => /^\/(subscription|pricing)(\/|$)/.test(path);

// Presentation only. An unread billing state is never evidence of no purchase.
export function showTrialReturn({ userId, profile, purchases, subscription, loading, billingVerified, subscribed }, now = Date.now()) {
  const end = Date.parse(profile?.trial_ends_at);
  return Boolean(userId && !loading && billingVerified === true && profile &&
    Number.isFinite(end) && end <= now && !subscribed && !profile.is_subscribed &&
    (!profile.subscription_tier || profile.subscription_tier === 'free') &&
    Array.isArray(purchases) && purchases.length === 0 && !hasRecurringBilling(subscription));
}

// Load curriculum metadata only for an eligible returning learner.
export async function loadSavedWork(client, userId) {
  const { loadSavedWork: load } = await import('./trialSavedWork.js');
  return load(client, userId);
}

// `say` = useUiText's say(english, german, arabic).
export function returnOffer(level, levelCourses = {}, say = (en) => en) {
  const course = courseForLevel(level);
  if (course && !course.comingSoon && levelCourses[course.key]?.variantId) {
    return { label: say(`See the ${course.code} course`, `Kurs ${course.code} ansehen`, `اطّلع على دورة ${course.code}`), href: '/subscription#return-offers' };
  }
  return { label: say('See the courses', 'Kurse ansehen', 'اطّلع على الدورات'), href: '/courses/' };
}

export const freeReturnOption = { href: FREE_COURSE_HREF, label: ['Keep learning for free', 'Kostenlos weiterlernen', 'واصل التعلّم مجانًا'] };
