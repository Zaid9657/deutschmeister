// Referral capture is separate from acquisition labels. Only the provider's
// sharing code can be forwarded. No affiliate JS, third-party cookie or
// network call is needed here. LS resolves ?aff when its checkout is opened.
// https://docs.lemonsqueezy.com/help/affiliates-for-merchants/getting-referrals
import {
  currentPrice, regularPrice, productKeyForLevel, isProductOnSale, launchDiscountCode,
  A11_PARTNER_CHECKOUT, LAUNCH_CODES, coursePriceLine, eur, deEur,
} from '../data/pricing.js';

const LEVEL = 'a1.1';
const PRODUCT = productKeyForLevel(LEVEL);
const OFF = 10;
const CONSENT = 'dm_cookie_consent';
const REFERRAL_CONSENT = 'dm_partner_consent_v1';
const KEY = 'dm_ls_a11_partner_v1';
const TTL = 30 * 24 * 60 * 60 * 1000;
const VALID = /^[a-zA-Z0-9_-]{1,64}$/;

export function approvedProgram(affiliates, discount) {
  if (typeof affiliates !== 'string' || typeof discount !== 'string') return null;
  const ids = affiliates.split(',').map(s => s.trim());
  if (!ids.every(id => VALID.test(id)) || !VALID.test(discount) ||
      Object.values(LAUNCH_CODES).includes(discount.toUpperCase())) return null;
  const approved = new Set(ids);
  return { accepts: id => approved.has(id), discount };
}

// Compare one offer at a time in cents. A manual code is considered only
// after the launch window, for this product and with the validated final
// total supplied by coupon-validate. Provider codes never enter our ledger.
export function partnerOffer(program, affiliate, level, now, coupon) {
  if (level !== LEVEL || !isProductOnSale(PRODUCT) || !program?.accepts(affiliate)) return null;
  const normal = Math.round(regularPrice(level) * 100);
  const partner = Math.round(normal * (100 - OFF) / 100);
  const launch = launchDiscountCode(level, now);
  const amount = currentPrice(level, now);
  if (launch && Math.round(amount * 100) <= partner) {
    return { affiliate, checkout: A11_PARTNER_CHECKOUT, source: 'launch', code: LAUNCH_CODES.a11Referral, amount };
  }
  if (!launch && coupon?.productKey === PRODUCT && typeof coupon.code === 'string' &&
    coupon.code.trim() && !Object.values(LAUNCH_CODES).includes(coupon.code.trim().toUpperCase()) &&
    coupon.code.trim().toUpperCase() !== program.discount.toUpperCase() &&
    Number.isSafeInteger(coupon.final) && coupon.final >= 0 && coupon.final < partner) {
    // Merchant coupons remain bound to the regular checkout. The affiliate
    // product cannot redeem one of these codes or earn a commission on it.
    return { affiliate, source: 'manual', code: coupon.code, amount: coupon.final / 100 };
  }
  return { affiliate, checkout: A11_PARTNER_CHECKOUT, source: 'partner', code: program.discount, amount: partner / 100 };
}

export function installPartnerReferral(browser, affiliates, discount) {
  const program = approvedProgram(affiliates, discount);
  let incoming = browser.dmPartnerEntry;
  delete browser.dmPartnerEntry;
  const clear = () => {
    try { browser.localStorage.removeItem(KEY); } catch { /* restricted storage */ }
  };
  if (!program) { clear(); return; }
  let timer;
  let previous;
  const choice = (key) => {
    try { return browser.localStorage.getItem(key); }
    catch { return 'declined'; }
  };
  // An earlier analytics decision cannot authorize sharing a referral.
  const consented = () => choice(CONSENT) === 'accepted' && choice(REFERRAL_CONSENT) === 'accepted';
  const needsConsent = () => program.accepts(incoming) && choice(CONSENT) === 'accepted'
    && choice(REFERRAL_CONSENT) === null;
  const read = () => {
    if (!consented()) return null;
    try {
      const entry = JSON.parse(browser.localStorage.getItem(KEY));
      if (!entry) return null;
      const age = Date.now() - entry.at;
      if (program.accepts(entry.aff) && Number.isSafeInteger(entry.at) && age >= 0 && age < TTL) return entry;
    } catch { /* unreadable or corrupt record */ }
    clear();
    return null;
  };
  const refresh = () => {
    browser.clearTimeout(timer);
    if (!consented()) clear();
    const entry = read();
    if (entry) {
      // setTimeout is bounded to a signed 32-bit delay.
      timer = browser.setTimeout(refresh, Math.min(2147483647, Math.max(1, entry.at + TTL - Date.now())));
    }
    const next = entry?.aff || null;
    if (previous !== next) {
      previous = next;
      browser.dispatchEvent(new Event('dm-partner-change'));
    }
  };
  const capture = () => {
    if (consented()) {
      if (program.accepts(incoming) && read()?.aff !== incoming) {
        try {
          browser.localStorage.setItem(KEY, JSON.stringify({ aff: incoming, at: Date.now() }));
        } catch { clear(); }
      }
      incoming = null;
    } else if (choice(CONSENT) === 'declined' || choice(REFERRAL_CONSENT) === 'declined') incoming = null;
    refresh();
  };
  const quote = (level, now = Date.now(), coupon) => level === LEVEL
    ? partnerOffer(program, read()?.aff, level, now, coupon) : null;
  const hint = (level, now, lang, coupon) => {
    const offer = quote(level, now, coupon);
    if (!offer) return '';
    if (offer.source === 'manual') {
      if (lang === 'ar') return 'قسيمتك أوفر من خصم الشريك، لذلك نطبّقها وحدها.';
      if (lang === 'de') return 'Ihr Gutschein ist günstiger als der Partnerrabatt. Nur der Gutschein gilt.';
      return 'Your coupon gives a better price than the partner discount. Only the coupon applies.';
    }
    if (offer.source === 'launch') {
      if (lang === 'ar') return `سعر الإطلاق أوفر من خصم الشريك البالغ ${OFF}٪. نطبّق السعر الأقل فقط.`;
      if (lang === 'de') return `Der Einführungspreis ist günstiger als der Partnerrabatt von ${OFF} %. Nur der günstigere Preis gilt.`;
      return `The launch price beats the ${OFF}% partner discount. Only the lower price applies.`;
    }
    if (lang === 'ar') return `السعر يشمل خصم الشريك ${OFF}٪. لا يُجمع مع خصم آخر.`;
    if (lang === 'de') return `${OFF} % Partnerrabatt inklusive. Nicht mit anderen Rabatten kombinierbar.`;
    return `${OFF}% partner discount included. Discounts cannot be combined.`;
  };
  const priceLine = (level, now, lang = 'en', coupon) => {
    const offer = quote(level, now, coupon);
    if (!offer) return '';
    const price = (lang === 'de' ? deEur : eur)(offer.amount);
    const line = offer.source === 'launch' ? coursePriceLine(level, now, lang)
      : lang === 'ar' ? `\u2066${price}\u2069` : price;
    return line + ' · ' + hint(level, now, lang, coupon);
  };
  const preferredOverCoupon = (coupon, lang, now = Date.now()) => {
    if (coupon?.productKey !== PRODUCT) return '';
    const offer = quote(LEVEL, now, coupon);
    return offer && offer.source !== 'manual' ? priceLine(LEVEL, now, lang) : '';
  };
  browser.dmPartner = Object.freeze({ quote, priceLine, hint, preferredOverCoupon, needsConsent });
  browser.addEventListener('dm-consent-accepted', capture);
  browser.addEventListener('dm-referral-choice', capture);
  browser.addEventListener('dm-consent-declined', () => {
    // consent.js also fires this event while the first question is still open.
    if (choice(CONSENT) === 'declined') incoming = null;
    clear();
    refresh();
  });
  browser.addEventListener('storage', e => {
    if (e.key === CONSENT || e.key === REFERRAL_CONSENT || e.key === null) capture();
    else if (e.key === KEY) refresh();
  });
  browser.addEventListener('pageshow', refresh);
  browser.addEventListener('focus', refresh);
  capture();
  if (needsConsent()) browser.dmCookieConsent?.refreshReferral?.();
}
