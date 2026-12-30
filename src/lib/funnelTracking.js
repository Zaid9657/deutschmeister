import { track } from './analytics';
import { getAttribution } from './attribution';
import { safeGetJSON, safeSetJSON, safeRemove } from '../utils/safeStorage';
import { checkoutPrice, checkoutProductKey } from './checkoutAccess.js';
import { CURRENCY, LEVEL_COURSES, currentPrice } from '../data/pricing.js';
import { LETTER_DOOR } from './taskReturn.js';

// Checkout completion is observed from two independent places — the Lemon
// Squeezy overlay's Checkout.Success event, and the subscription poller seeing
// access flip to active after a same-tab checkout. A sessionStorage flag set at
// checkout start is consumed exactly once, so whichever observer fires first
// wins and an ordinary page load never reports a phantom purchase.
const CHECKOUT_FLAG = 'dm_checkout_pending';

export const trackSignupStarted = () => {
  track('signup_started');
  track('signup_start');
};
// The panel under an exam letter is the one door that names itself here: its
// account is the third step of "text started, panel shown, account created".
export const trackSignupCompleted = () => {
  const door = getAttribution()?.last;
  const fromLetter = door?.source === LETTER_DOOR && door.medium === 'onsite';
  return fromLetter ? track('signup_completed', { surface: LETTER_DOOR }) : track('signup_completed');
};

// Exam writing without an account: the task key only, never a word of the text.
export const trackLetterStarted = (taskKey) => track('letter_started', { surface: LETTER_DOOR, topic: taskKey, signed_in: false });
export const trackLetterAskShown = (taskKey) => track('letter_ask_shown', { surface: LETTER_DOOR, topic: taskKey, signed_in: false });

export const trackOnboardingStarted = () => track('onboarding_started');
export const trackOnboardingSlideViewed = (slideNumber) => track('onboarding_slide_viewed', { slide: slideNumber });
export const trackOnboardingCompleted = (exitPath) => track('onboarding_completed', { exit_path: exitPath });
export const trackOnboardingSkipped = () => track('onboarding_skipped');

export const trackLessonStarted = (level, topic, runId) => {
  track('lesson_started', { level, topic, run_id: runId });
  if (level === 'a1.1' && topic === 'a1.1-l01') track('lesson1_start', { level, run_id: runId });
};
export const trackLessonCompleted = (level, topic, runId, skills = {}) => track('lesson_completed', { level, topic, run_id: runId, ...skills });
export const trackFirstSentence = (topic, hit) => track('lesson_first_sentence', { topic, hit });
export const trackLessonResumed = (level, topic, runId) => track('lesson_resumed', { level, topic, run_id: runId });
export const trackLessonStageViewed = (level, topic, runId, step) => track('lesson_stage_viewed', { level, topic, run_id: runId, step });
export const trackLessonSyncFailed = (level, topic, step) => track('lesson_sync_failed', { level, topic, step });

export const trackPricingViewed = () => track('pricing_viewed');
// What the shop charges now for a product key; null for a key pricing.js does not know.
const chargedPrice = (key) => {
  const level = Object.prototype.hasOwnProperty.call(LEVEL_COURSES, key) ? LEVEL_COURSES[key].levels[0] : null;
  return level ? globalThis.dmPartner?.quote(level)?.amount ?? currentPrice(level) : checkoutPrice(key);
};
// Which course, and the price on the button at that moment (the launch price
// while it runs). Both are looked up in pricing.js by product key; a key it does
// not know sends the event without them, never the text it was called with.
export const trackCheckoutStarted = (plan) => {
  const product = checkoutProductKey(plan);
  if (!product) return track('checkout_started');
  return track('checkout_started', { plan: product, amount: chargedPrice(product) });
};
// value/currency make GA4's purchase twin count revenue. The value is the price
// the shop charges now for the bought key: the launch price while it runs, the
// list price after it (never the stored flag's number); a coupon can make the
// paid amount lower. No transaction_id: the browser never
// learns the Lemon Squeezy order id. The webhook's purchases row stays the ledger.
export const trackCheckoutCompleted = (plan, amount) => {
  const value = chargedPrice(plan);
  track('checkout_completed', value === null ? { plan, amount } : { plan, amount, value, currency: CURRENCY });
};

// A payment page that was closed: did the way back help? The product key only.
export const trackCheckoutReopened = (plan) => track('checkout_reopened', { plan: checkoutProductKey(plan) || undefined });
export const trackOpenPurchaseContinued = (plan) => track('open_purchase_continued', { plan: checkoutProductKey(plan) || undefined });

/** Call when a checkout is opened: tracks the start and arms the completion flag. */
export const markCheckoutStarted = (plan, amount) => {
  trackCheckoutStarted(plan);
  safeSetJSON(CHECKOUT_FLAG, { plan, amount }, { session: true });
};

/** Call from any observer of a successful purchase; consumes the flag once. */
export const consumeCheckoutSuccess = () => {
  const pending = safeGetJSON(CHECKOUT_FLAG, null, { session: true });
  if (!pending) return false;
  safeRemove(CHECKOUT_FLAG, { session: true });
  trackCheckoutCompleted(pending.plan, pending.amount);
  return true;
};

// The free first part of A2.1 to B2.2 (/course/first): begun and finished, by level. No answers.
export const trackFirstPart = (step, level) => track(step === 'finished' ? 'first_part_finished' : 'first_part_opened', { level });

export const trackPaywallShown = (feature, props = {}) => track('paywall_shown', { ...props, feature });

export const trackFAQViewed = () => track('faq_viewed');

export const trackAboutViewed = () => track('about_viewed');

export const trackSocialClicked = (channel, surface) => track('social_clicked', { channel, surface });

export const trackVerificationPageViewed = () => track('verification_page_viewed');
export const trackVerificationEmailResent = () => track('verification_email_resent');
export const trackEmailVerified = () => track('email_verified');
