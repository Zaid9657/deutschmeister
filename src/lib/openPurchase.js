// A payment page that was opened and not finished, remembered on this device only.
//
// A learner who closes the payment page used to be left with nothing: the pay
// button stayed off for about a minute, the buy intent was already cleared, and
// the start page never mentioned the course again (site check 2026-12-25). This
// keeps the product key for 30 days, so the start page can offer one quiet line,
// "You were about to buy the A1.1 course. Continue · Remove".
//
// It never opens a payment page and never says a payment happened. What a person
// owns is always read from their purchases. The entry goes when the course has
// arrived, when the learner presses "Remove", or after the 30 days. No price, no
// address and no checkout link is stored, and nothing is sent anywhere.
import { courseForProduct, isProductOnSale, ownsProduct } from '../data/pricing.js';
import { safeGetJSON, safeRemove, safeSetJSON } from '../utils/safeStorage.js';

const KEY = 'dm_open_purchase';
export const OPEN_PURCHASE_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Call when a payment page is opened. The account id keeps a shared device from showing it to somebody else. */
export const rememberOpenPurchase = (userId, key, now = Date.now()) => {
  if (userId && isProductOnSale(key)) safeSetJSON(KEY, { user: userId, key, at: now });
};

export const forgetOpenPurchase = () => safeRemove(KEY);

/** The product key this account left at the payment page in the last 30 days, or null. */
export const readOpenPurchase = (userId, now = Date.now()) => {
  const entry = safeGetJSON(KEY);
  const age = now - Number(entry?.at);
  return userId && entry?.user === userId && isProductOnSale(entry.key) && age >= 0 && age < OPEN_PURCHASE_DAYS * DAY_MS
    ? entry.key : null;
};

/**
 * What the start page may offer: { key, code, isCourse, href }, or null when
 * nothing was left open or the product is already theirs (a free course seat
 * covers every level course).
 */
export const openPurchaseOffer = ({ key, purchases = [], courseSeat = false }) => {
  const product = key && isProductOnSale(key) ? courseForProduct(key) : null;
  if (!product || ownsProduct(key, purchases)) return null;
  const isCourse = product.levels.length > 0;
  if (isCourse && courseSeat) return null;
  return { key, code: product.code, isCourse, href: `/subscription?buy=${encodeURIComponent(key)}` };
};
