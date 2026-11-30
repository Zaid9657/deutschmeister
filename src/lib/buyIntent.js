// Checkout intent that survives signup.
//
// A signed-out visitor who clicks "Buy A1" on /pricing/ is sent to /signup,
// then /verify-email, then /dashboard — and the checkout they asked for never
// opens. This remembers what they clicked (localStorage, so it survives the
// email round-trip in a fresh tab) and hands every post-auth redirect the
// destination that resumes it: /subscription?buy=<key>, which opens the
// checkout once and clears the intent. Only known product keys are honoured.
import { isProductOnSale } from '../data/pricing.js';
import { safeGet, safeSet, safeRemove } from '../utils/safeStorage.js';
import { confirmationReturnFromSearch } from './confirmationContinuity.js';
import { peekReturnPath } from './returnPath.js';

const KEY = 'dm_buy_intent';
// Sub-level keys carry a second underscore (course_a1_2). The pattern used to
// be `course_[a-z0-9]+`, written in the band era (course_a1, course_alle). From
// the 2026-09-08 sub-level re-cut until 2026-09-28 it refused every course on
// sale, so a signed-out Buy click on /pricing/ or /courses/ landed on
// /dashboard after signup with no checkout. tests/speaking-offer.test.mjs runs
// every product key through this exact pattern.
const VALID = /^(monthly|yearly|telc_b1_komplett|a1_exam_pack|a1_complete|all_access|course_[a-z0-9]+(?:_[0-9])?)$/;

export const setBuyIntent = (productKey) => {
  if (VALID.test(productKey || '') && isProductOnSale(productKey)) safeSet(KEY, productKey);
};

export const buyIntentFromSearch = (search = '') => {
  const values = new URLSearchParams(search).getAll('buy');
  const key = values.length === 1 ? values[0] : null;
  return key && VALID.test(key) && isProductOnSale(key) ? key : null;
};

export const peekBuyIntent = (search = typeof window !== 'undefined' ? window.location?.search || '' : '') => {
  const requested = search ? buyIntentFromSearch(search) : null;
  if (requested) {
    setBuyIntent(requested);
    return requested;
  }
  const v = safeGet(KEY);
  return v && VALID.test(v) && isProductOnSale(v) ? v : null;
};

export const clearBuyIntent = () => safeRemove(KEY);

/** Where to send a user once they are authenticated: the pending checkout, else the course step they left, else the dashboard. */
export const postAuthPath = () => {
  const key = peekBuyIntent();
  if (key) return `/subscription?buy=${encodeURIComponent(key)}`;
  const carried = typeof window !== 'undefined' ? confirmationReturnFromSearch(window.location?.search || '') : null;
  if (carried) return carried;
  return peekReturnPath() || '/dashboard';
};
