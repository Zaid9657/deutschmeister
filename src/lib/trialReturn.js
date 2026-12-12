import { courseForLevel } from '../data/pricing.js';
import { FREE_COURSE_HREF } from '../data/offers.js';
import { hasRecurringBilling } from './checkoutAccess.js';
import { safeGet, safeSet, safeRemove } from '../utils/safeStorage.js';

export const RETURN_DISMISS_MS = 7 * 24 * 60 * 60 * 1000;
const dismissKey = (userId) => `dm_trial_return_dismissed:${userId}`;
export function returnDismissed(userId, now = Date.now()) {
  const at = Number(safeGet(dismissKey(userId)));
  return at > 0 && at <= now && now - at < RETURN_DISMISS_MS;
}
export const dismissReturn = (userId, now = Date.now()) => {
  const kept = safeSet(dismissKey(userId), String(now));
  forgetReturnSlot(userId);
  return kept;
};

// The card can only appear once the billing read has answered, so it used to drop into the top of a page that
// was already painted and push everything down: a layout shift of 0.43 on the A1.1 course home at 390 px
// (finding LEARN-012, 2026-12-12). The banner's last height is kept per learner; the next load reserves that space
// from the first paint and the card fills it. Presentation only: who sees the card is still showTrialReturn.
// The sign-in check itself answers just after the first paint, so the space must be drawn before anyone is known:
// a device pointer names the last learner who saw the card here, and follows whoever turns out to be signed in.
export const RETURN_SLOT_MIN = 120;
export const RETURN_SLOT_MAX = 900;
const slotKey = (userId) => `dm_trial_return_slot:${userId}`;
const LAST_KEY = 'dm_trial_return_slot_last';
export function reservedReturnSlot(userId, now = Date.now()) {
  if (!userId || returnDismissed(userId, now)) return 0;
  const h = Math.round(Number(safeGet(slotKey(userId))));
  return h >= RETURN_SLOT_MIN && h <= RETURN_SLOT_MAX ? h : 0;
}
/** The learner whose space to keep while the sign-in check is still running, or null. */
export function lastReturnSlotUser(now = Date.now()) {
  const id = safeGet(LAST_KEY);
  return id && reservedReturnSlot(id, now) ? id : null;
}
export function rememberReturnSlot(userId, height) {
  const h = Math.round(Number(height));
  if (userId && h >= RETURN_SLOT_MIN && h <= RETURN_SLOT_MAX) { safeSet(slotKey(userId), String(h)); safeSet(LAST_KEY, userId); }
}
export function forgetReturnSlot(userId) {
  if (!userId) return;
  safeRemove(slotKey(userId));
  if (safeGet(LAST_KEY) === userId) safeRemove(LAST_KEY);
}
/** After the sign-in check: the pointer names the signed-in learner if they have a kept space, otherwise nobody. */
export function syncLastReturnSlot(userId, now = Date.now()) {
  if (userId && reservedReturnSlot(userId, now)) safeSet(LAST_KEY, userId);
  else safeRemove(LAST_KEY);
}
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

// `lang` is the interface language of the rest of the page (i18n.language): the card
// speaks it, German or English. Anything but 'de' reads English, like Footer and BottomNav.
export function returnOffer(level, levelCourses = {}, lang = 'de') {
  const de = lang === 'de';
  const course = courseForLevel(level);
  if (course && !course.comingSoon && levelCourses[course.key]?.variantId) {
    return { label: de ? `${course.nameDe} · einmalig kaufen` : `${course.name} · one-time purchase`, href: '/subscription#return-offers' };
  }
  return { label: de ? 'Kurse ansehen' : 'View courses', href: '/courses/' };
}

export const freeReturnOption = { href: FREE_COURSE_HREF, label: 'Kostenlos weiterlernen', labelEn: 'Keep learning for free' };

/** The fixed words of the expired-trial card, in the page's interface language. */
export function returnCopy(lang = 'de') {
  return lang === 'de' ? {
    lang: 'de',
    dismiss: 'Für sieben Tage ausblenden',
    title: 'Willkommen zurück',
    body: 'Ihre Testphase ist beendet. Sie können kostenlos weiterlernen oder ein passendes Angebot ansehen.',
    open: 'Gespeicherte Arbeit öffnen',
    loading: 'Ihr gespeicherter Lernstand wird geladen.',
    error: 'Ihr gespeicherter Lernstand konnte gerade nicht geladen werden.',
    empty: 'Hier ist noch kein gespeicherter Kurs-, Grammatik- oder Schreibstand verfügbar. Beginnen Sie mit der kostenlosen ersten Lektion.',
    free: freeReturnOption.label,
  } : {
    lang: 'en',
    dismiss: 'Hide for seven days',
    title: 'Welcome back',
    body: 'Your trial has ended. You can keep learning for free or look at an offer that fits.',
    open: 'Open your saved work',
    loading: 'Loading your saved progress.',
    error: 'Your saved progress could not be loaded right now.',
    empty: 'There is no saved course, grammar or writing progress here yet. Start with the free first lesson.',
    free: freeReturnOption.labelEn,
  };
}
