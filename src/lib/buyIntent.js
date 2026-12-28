// Checkout intent that survives signup.
//
// A signed-out visitor who clicks "Buy A1" on /pricing/ is sent to /signup,
// then /verify-email, then /dashboard — and the checkout they asked for never
// opens. This remembers what they clicked (localStorage, so it survives the
// email round-trip in a fresh tab) and hands every post-auth redirect the
// destination that resumes it: /subscription?buy=<key>, which opens the
// checkout once and clears the intent. Only known product keys are honoured.
import { isProductOnSale, isLaunchActive } from '../data/pricing.js';
import { safeGet, safeSet, safeRemove } from '../utils/safeStorage.js';
import { confirmationReturnFromSearch } from './confirmationContinuity.js';
import { peekReturnPath } from './returnPath.js';
import { peekTaskReturn } from './taskReturn.js';

const KEY = 'dm_buy_intent';
// Sub-level keys carry a second underscore (course_a1_2). The pattern used to
// be `course_[a-z0-9]+`, written in the band era (course_a1, course_alle). From
// the 2026-09-08 sub-level re-cut until 2026-09-28 it refused every course on
// sale, so a signed-out Buy click on /pricing/ or /courses/ landed on
// /dashboard after signup with no checkout. tests/speaking-offer.test.mjs runs
// every product key through this exact pattern.
const VALID = /^(monthly|yearly|telc_b1_komplett|a1_exam_pack|a1_complete|all_access|course_[a-z0-9]+(?:_[0-9])?)$/;

// The pair is a request to review an authenticated quote. The regular
// checkout remains closed to both launch variants, including upgrades.
const canResume = key => key === 'a1_launch_pair' ? isLaunchActive() : VALID.test(key || '') && isProductOnSale(key);

export const setBuyIntent = (productKey) => {
  if (canResume(productKey)) safeSet(KEY, productKey);
};

export const buyIntentFromSearch = (search = '') => {
  const values = new URLSearchParams(search).getAll('buy');
  const key = values.length === 1 ? values[0] : null;
  return key && canResume(key) ? key : null;
};

export const peekBuyIntent = (search = typeof window !== 'undefined' ? window.location?.search || '' : '') => {
  const requested = search ? buyIntentFromSearch(search) : null;
  if (requested) {
    setBuyIntent(requested);
    return requested;
  }
  const v = safeGet(KEY);
  return v && canResume(v) ? v : null;
};

export const clearBuyIntent = () => safeRemove(KEY);

// Each of these free links is a full page load. Cancel the previous checkout
// once on entry, before rendering the form, not on every read: another tab
// might choose a new course later. Bare /signup is the *purchase* hand-off
// from CourseCheckout. Neither it nor a lesson's return path should be lost.
// Every door that offers a free account in place of a purchase: the save asks, the quiet line beside a price, the AI
// steps of a lesson, the level-test result. Written out, because this file runs before the app's own modules.
const FREE_ACCOUNT_REFS = [
  'save-progress-first', 'save-progress-recap', 'save-progress-home', 'save-progress-lock', 'save-letter',
  'lesson-ai-explain', 'lesson-ai-writing', 'lesson-ai-speaking', 'lesson-ai-readaloud', 'level-test',
];

export function clearSupersededBuyIntent({ pathname, search }) {
  if (pathname !== '/signup' || !search) return;
  const params = new URLSearchParams(search);
  if (params.has('buy') || params.has('continue')) return;
  const unique = (key) => params.getAll(key).length === 1 ? params.get(key) : null;
  // Untagged menu and podcast links opt in explicitly. A bare /signup
  // still carries the product selected on a checkout page.
  if (params.has('entry')) {
    if (unique('entry') === 'free' && params.size === 1) clearBuyIntent();
    return;
  }
  if (unique('utm_medium') !== 'onsite') return;
  const ref = unique('ref');
  const content = unique('utm_content');
  if ((ref === 'home' && ['hero', 'nav'].includes(content))
    || (ref === 'ar-home' && ['steps', 'nav'].includes(content))
    || (['grammar', 'leitfaden'].includes(ref) && Boolean(content))
    || FREE_ACCOUNT_REFS.includes(ref)) {
    clearBuyIntent();
  }
}

/** Where to send a user once they are authenticated: the pending checkout, else the exam task or the course step they left (the newer one), else the dashboard. */
export const postAuthPath = () => {
  const key = peekBuyIntent();
  if (key) return `/subscription?buy=${encodeURIComponent(key)}`;
  const carried = typeof window !== 'undefined' ? confirmationReturnFromSearch(window.location?.search || '') : null;
  if (carried) return carried;
  const task = peekTaskReturn();
  if (task) return task;
  return peekReturnPath() || '/dashboard';
};
