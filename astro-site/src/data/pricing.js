// What the checkout actually charges — the commerce layer.
//
// DUPLICATED between the SPA and the Astro site (byte-identical, enforced by
// scripts/check-duplicates.mjs). A cross-package import is fragile with two
// separate node_modules trees, which is the same reason competitorComparisons.js
// is duplicated. Change one copy, run `npm run check:duplicates`.
//
// Companion file: ./marketing.js — what the copy CLAIMS. Keep the split:
//   pricing.js  = what the buyer is charged and what they get (must match the
//                 Lemon Squeezy dashboard)
//   marketing.js = what we say about it (must match this file and the servers)
//
// THE RULE THIS FILE EXISTS TO ENFORCE: derive, never retype. Before this file,
// "€0.33/day", "€0.22/day", "€6.67/month" and "Save 33%" were typed by hand in
// four files. All four happened to be arithmetically correct, but a single price
// change would have made every one of them false at once, silently — and a
// price claim that disagrees with the checkout is irreführende Werbung under
// UWG §5, not a typo. The helpers below recompute on every build instead.
//
// Provenance: prices verified against src/config/lemonsqueezy.js and the
// Lemon Squeezy store (309512) checkout, 2026-08-22.

/** Gross price in EUR, billed monthly. */
export const MONTHLY_PRICE_EUR = 9.99;

/** Gross price in EUR, billed once per year. */
export const YEARLY_PRICE_EUR = 79.99;

export const CURRENCY = 'EUR';

/**
 * Days used to derive the monthly plan's per-day rate. A month, not 30.44 —
 * the claim is "less than X a day" about a monthly subscription, and 30 is the
 * number a reader checks it against.
 */
const DAYS_PER_MONTH = 30;
const DAYS_PER_YEAR = 365;
const MONTHS_PER_YEAR = 12;

/** Round half-up to cents. Number.toFixed rounds half-to-even in some engines. */
const cents = (n) => Math.round(n * 100) / 100;

/** 9.99 -> "9.99". English/schema.org form: point decimal, no symbol. */
export const num = (n) => cents(n).toFixed(2);

/** 9.99 -> "9,99". German form: comma decimal, no symbol. */
export const deNum = (n) => num(n).replace('.', ',');

/** 9.99 -> "€9.99". English form: symbol first, no space. */
export const eur = (n) => `€${num(n)}`;

/**
 * The store charges tax-inclusive prices: the buyer pays the number on the page.
 * Provenance: Lemon Squeezy store 309512, "Enable tax-inclusive pricing" switched on by the
 * owner on 2026-11-11; the A1 Exam Pack checkout for Germany then showed €59.00 with
 * "VAT (19% included in total)". Remove these notes if that setting is ever switched off.
 */
export const PRICE_TAX_NOTE = 'Prices include VAT.';
export const PRICE_TAX_NOTE_DE = 'Alle Preise inkl. MwSt.';
export const PRICE_TAX_NOTE_AR = 'السعر يشمل ضريبة القيمة المضافة.';

/** 9.99 -> "9,99 €". German form: symbol last, regular space (not U+00A0). */
export const deEur = (n) => `${deNum(n)} €`;

/** What the yearly plan works out to per month — "€6.67/month" territory. */
export const YEARLY_AS_MONTHLY_EUR = cents(YEARLY_PRICE_EUR / MONTHS_PER_YEAR);

/** Per-day rate of the monthly plan. */
export const MONTHLY_PER_DAY_EUR = cents(MONTHLY_PRICE_EUR / DAYS_PER_MONTH);

/** Per-day rate of the yearly plan. */
export const YEARLY_PER_DAY_EUR = cents(YEARLY_PRICE_EUR / DAYS_PER_YEAR);

/**
 * Whole-percent saving of paying yearly instead of twelve monthly charges.
 * Floored, never rounded up: overstating a discount is the direction that
 * misleads.
 */
export const YEARLY_SAVING_PERCENT = Math.floor(
  ((MONTHLY_PRICE_EUR * MONTHS_PER_YEAR - YEARLY_PRICE_EUR) / (MONTHLY_PRICE_EUR * MONTHS_PER_YEAR)) * 100,
);

/**
 * One-time exam-prep courses. Same discipline as the subscription prices:
 * these are what the Lemon Squeezy checkout charges (store 309512), every
 * user-facing figure derives, and tests/claims.test.mjs bans the literals
 * from page sources. `proDays` mirrors the included AI Practice window the webhook
 * grants (netlify/functions/lemonsqueezy-webhook.mjs courseForVariant) —
 * change both together or the copy claims a window the server doesn't grant.
 */
export const COURSE_TELC_B1_PRICE_EUR = 89;
export const COURSE_PRO_DAYS = 90;

/** The included-AI Practice-window claim in months — "3 Monate AI Practice-Zugang inklusive". */
export const COURSE_PRO_MONTHS = Math.floor(COURSE_PRO_DAYS / DAYS_PER_MONTH);

export const COURSES = {
  telc_b1_komplett: {
    key: 'telc_b1_komplett',
    name: 'telc B1 Komplettvorbereitung',
    price: COURSE_TELC_B1_PRICE_EUR,
    proDays: COURSE_PRO_DAYS,
    proMonths: COURSE_PRO_MONTHS,
  },
};

/**
 * Level courses — the product, decided 2026-09-03 (docs/monetization-2026-09-03.md),
 * re-cut per SUB-LEVEL on 2026-09-08 (owner decision, see the addendum there):
 * Every sub-level is its own one-time, lifetime product
 * with its own price, plus the same included AI Practice window as the telc course.
 * B1 and B2 are listed but not yet buyable — they render as "Coming soon"
 * until the Course Factory has rebuilt them (Wave 7 B–D and Waves 8–10); a
 * coming-soon course has no checkout id and never opens one. The A1–B2 bundle
 * is parked for the same reason (half of it is coming soon); its legacy key
 * stays resolvable below so an existing purchase keeps its access.
 *
 * `levels` is what the entitlement unlocks (src/contexts/SubscriptionContext.jsx
 * hasLevelAccess) — lowercase URL form, same as FREE_LEVELS.
 */
export const ALL_LEVELS = ['a1.1', 'a1.2', 'a2.1', 'a2.2', 'b1.1', 'b1.2', 'b2.1', 'b2.2'];

/** Regular gross one-time price in EUR per sub-level, VAT included. */
export const SUBLEVEL_PRICES_EUR = {
  'a1.1': 100,
  'a1.2': 100,
  'a2.1': 110,
  'a2.2': 120,
  'b1.1': 130,
  'b1.2': 140,
  'b2.1': 150,
  'b2.2': 160,
};

/** Owner decision 2026-11-26. End is inclusive, in Europe/Berlin. */
export const LAUNCH_ENDS_AT = '2027-01-31T22:59:59Z';
export const LAUNCH_VALID_UNTIL = '2027-01-31';
export const LAUNCH_CODES = Object.freeze({ a11: 'LAUNCH80', a11Referral: 'A11REF80', other: 'LAUNCH50', higher: 'LEVEL50' });
const instant = (now) => now instanceof Date ? now.getTime() : typeof now === 'number' ? now : Date.parse(now);
// The final advertised second is included; regular prices start at midnight Berlin.
export const isLaunchActive = (now = Date.now()) => instant(now) < Date.parse(LAUNCH_ENDS_AT) + 1000;
export const regularPrice = (level) => SUBLEVEL_PRICES_EUR[String(level).toLowerCase()];
export const launchDiscountPercent = (level) => regularPrice(level) == null ? 0 : String(level).toLowerCase() === 'a1.1' ? 80 : 50;
export const launchPrice = (level) => cents(regularPrice(level) * (1 - launchDiscountPercent(level) / 100));
export const currentPrice = (level, now = Date.now()) => isLaunchActive(now) ? launchPrice(level) : regularPrice(level);
export const launchDiscountCode = (level, now = Date.now()) => !regularPrice(level) || !isLaunchActive(now)
  ? null : String(level).toLowerCase() === 'a1.1' ? LAUNCH_CODES.a11
    : String(level).toLowerCase() === 'a1.2' ? LAUNCH_CODES.other : LAUNCH_CODES.higher;
export const coursePriceLine = (level, now = Date.now(), language = 'en') => {
  if (language === 'ar') return coursePriceLineAr(level, now);
  const de = language === 'de';
  const money = de ? deEur : eur;
  if (!isLaunchActive(now)) return money(regularPrice(level));
  return de
    ? `${money(currentPrice(level, now))} · Einführungspreis bis 31. Januar 2027 · danach ${money(regularPrice(level))} ab 1. Februar 2027 (${launchDiscountPercent(level)} % gespart)`
    : `${money(currentPrice(level, now))} · launch price until 31 January 2027 · then ${money(regularPrice(level))} from 1 February 2027 (save ${launchDiscountPercent(level)}%)`;
};
/** Durable no-JS label: the regular price and when it starts, derived from the launch cutoff. */
export const coursePriceFallback = (level, language = 'en') => {
  const startsAt = Date.parse(LAUNCH_ENDS_AT) + 1000;
  if (language === 'ar') return coursePriceLine(level, startsAt, language);
  const de = language === 'de';
  const date = new Intl.DateTimeFormat(de ? 'de-DE' : 'en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Berlin',
  }).format(new Date(startsAt));
  return `${(de ? deEur : eur)(regularPrice(level))} · ${de ? 'ab' : 'from'} ${date}`;
};
/** Gregorian launch dates in Berlin, Western digits and isolated left-to-right prices. */
export const coursePriceLineAr = (level, now = Date.now()) => {
  const money = (price) => `\u2066${eur(price)}\u2069`;
  if (!isLaunchActive(now)) return 'السعر العادي: ' + money(regularPrice(level)) + '.';
  const deadline = new Intl.DateTimeFormat('ar-u-ca-gregory-nu-latn', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Berlin',
  }).format(new Date(LAUNCH_ENDS_AT));
  return `${money(currentPrice(level, now))} بسعر الإطلاق حتى ${deadline}، ثم ${money(regularPrice(level))}.`;
};
export const courseOffer = (level, now = Date.now()) => ({
  '@type': 'Offer', price: num(currentPrice(level, now)), priceCurrency: CURRENCY,
  ...(isLaunchActive(now) ? { priceValidUntil: LAUNCH_VALID_UNTIL } : {}),
});

/** Listed, priced, not yet buyable — rendered as "Coming soon" with no checkout. */
export const COMING_SOON_LEVELS = [];

/** Sub-levels a visitor can buy today (priced and not coming soon). */
export const SELLABLE_LEVELS = Object.keys(SUBLEVEL_PRICES_EUR).filter((l) => !COMING_SOON_LEVELS.includes(l));

/** The cheapest buyable course — the "from €…" figure on the pricing page. */
export const courseFromPrice = (now = Date.now()) => Math.min(...SELLABLE_LEVELS.map((l) => currentPrice(l, now)));
export const COURSE_FROM_PRICE_EUR = courseFromPrice();

/** Product key for a sub-level: 'a1.2' → 'course_a1_2' (env vars are COURSE_A1_2). */
export const productKeyForLevel = (level) => `course_${String(level).toLowerCase().replace('.', '_')}`;

// The store's "enabled" parameter limits a checkout to the exact advertised
// variant. Numeric IDs are public identifiers, separate from the checkout UUIDs.
// Lemon Squeezy commissions apply to entire products. The ordinary A1.1
// product also contains other levels. The hidden one-variant product below
// isolates approved A1.1 referrals while keeping the same course entitlement.
// Both identifiers are public checkout routing data.
export const A11_PARTNER_CHECKOUT = Object.freeze({
  variant: 2399561,
  checkoutId: 'cd4125f4-1423-430d-9fd3-0b43d2ca1040',
});

const CHECKOUT_VARIANTS = Object.freeze({
  'a1.1': 2390323,
  'a1.2': 2088893,
  'a2.1': 2397290,
  'a2.2': 2397294,
  'b1.1': 2397295,
  'b1.2': 2397296,
  'b2.1': 2397297,
  'b2.2': 2397298,
});

const sublevel = (level) => {
  const code = level.toUpperCase();
  return {
    key: productKeyForLevel(level),
    checkoutVariant: CHECKOUT_VARIANTS[level],
    code,
    name: `German ${code} Course`,
    nameDe: `Deutsch ${code} Kurs`,
    price: SUBLEVEL_PRICES_EUR[level],
    proDays: COURSE_PRO_DAYS,
    proMonths: COURSE_PRO_MONTHS,
    levels: [level],
    comingSoon: COMING_SOON_LEVELS.includes(level),
  };
};

/** The catalogue: one product per paid sub-level, in ladder order. */
export const LEVEL_COURSES = Object.fromEntries(
  Object.keys(SUBLEVEL_PRICES_EUR).map((level) => [productKeyForLevel(level), sublevel(level)]),
);

/**
 * Retired products (sold 2026-09-03 → 2026-09-08 as whole bands at €49 and the
 * A1–B2 bundle at €129). Not on sale and rendered nowhere as an offer; kept so
 * that levelsForProduct() still honours a purchases row carrying one of these
 * keys, and so the dashboard can still name what the buyer owns.
 */
const LEGACY_BAND_PRICE_EUR = 49;
const LEGACY_BUNDLE_PRICE_EUR = 129;
const legacyBand = (key, code, name, nameDe, levels, price = LEGACY_BAND_PRICE_EUR) => ({
  key, code, name, nameDe, price, proDays: COURSE_PRO_DAYS, proMonths: COURSE_PRO_MONTHS, levels, legacy: true,
});
export const LEGACY_LEVEL_COURSES = {
  course_a1: legacyBand('course_a1', 'A1', 'German A1 Course', 'Deutsch A1 Kurs', ['a1.1', 'a1.2']),
  course_a2: legacyBand('course_a2', 'A2', 'German A2 Course', 'Deutsch A2 Kurs', ['a2.1', 'a2.2']),
  course_b1: legacyBand('course_b1', 'B1', 'German B1 Course', 'Deutsch B1 Kurs', ['b1.1', 'b1.2']),
  course_b2: legacyBand('course_b2', 'B2', 'German B2 Course', 'Deutsch B2 Kurs', ['b2.1', 'b2.2']),
  course_alle: legacyBand('course_alle', 'A1–B2', 'German Complete Course (A1–B2)', 'Deutsch Komplettkurs (A1–B2)', ALL_LEVELS, LEGACY_BUNDLE_PRICE_EUR),
};

/** Owner-approved offer ladder (2026-11-09). AI windows match webhook fulfilment. */
export const OFFER_PRODUCTS = {
  a1_exam_pack: { key: 'a1_exam_pack', code: 'A1 Exam Pack', name: 'A1 Exam Pack', price: 59, proDays: 60, proMonths: 2, levels: [], exams: ['start-deutsch-1'], home: '/start-deutsch-1-kurs', slug: 'a1-exam-pack' },
  a1_complete: { key: 'a1_complete', code: 'A1 Complete', name: 'A1 Complete', price: 89, proDays: 180, proMonths: 6, levels: ['a1.2'], exams: ['start-deutsch-1'], home: '/course/a1.2', slug: 'a1-complete' },
  all_access: { key: 'all_access', code: 'All-Access Pass', name: 'All-Access Pass', price: 199, proDays: 365, proMonths: 12, levels: ALL_LEVELS, allExamPacks: true, home: '/course/a1.1', slug: 'all-access' },
};

// These order keys are delivered permanently, but may be sold only through
// the authenticated A1 checkout. No generic checkout link or coupon product.
// The earlier A1.1 row remains the source of that level and its AI window.
const pairPrice = 60;
export const A1_LAUNCH_PRODUCTS = Object.freeze({
  a1_launch_pair: {
    key: 'a1_launch_pair', code: 'A1.1 + A1.2', name: 'German A1.1 + A1.2', nameDe: 'Deutsch A1.1 + A1.2',
    price: pairPrice, levels: ['a1.1', 'a1.2'], proDays: COURSE_PRO_DAYS, home: '/course/a1.1',
  },
  a1_launch_upgrade: {
    key: 'a1_launch_upgrade', code: 'A1.2', name: 'German A1.2', nameDe: 'Deutsch A1.2',
    price: cents(pairPrice - launchPrice('a1.1')), levels: ['a1.2'], proDays: 0, home: '/course/a1.2',
  },
});

/** Retired keys remain resolvable for existing ownership; never checkout targets. */
export const RETIRED_PRODUCT_KEYS = ['monthly', 'yearly', 'a1_complete', 'all_access', 'telc_b1_komplett', ...Object.keys(LEGACY_LEVEL_COURSES)];
export const isProductOnSale = (key) => key === OFFER_PRODUCTS.a1_exam_pack.key
  || Boolean(LEVEL_COURSES[key] && !LEVEL_COURSES[key].comingSoon);

/** Expand this registry when an exam programme goes on sale; the Pass follows automatically. */
export const SELLABLE_EXAM_PROGRAMMES = ['start-deutsch-1'];
export const examsForProduct = (key) => OFFER_PRODUCTS[key]?.allExamPacks
  ? SELLABLE_EXAM_PROGRAMMES : OFFER_PRODUCTS[key]?.exams || [];
export const ownsExamProgramme = (purchases = [], slug) => purchases.some((p) =>
  (!p.status || p.status === 'active') && examsForProduct(p.product_key).includes(slug));

/** A course (current or legacy) by product key, or null — what a purchases row means. */
export const courseForProduct = (productKey) => A1_LAUNCH_PRODUCTS[productKey] || OFFER_PRODUCTS[productKey] || LEVEL_COURSES[productKey] || LEGACY_LEVEL_COURSES[productKey] || null;

/** Levels a product key unlocks — [] for unknown keys and for the telc course. */
export const levelsForProduct = (productKey) => courseForProduct(productKey)?.levels || [];

/**
 * A kept AI Practice-day grant: when a paid subscription takes the one subscriptions
 * row, the rest of an admin grant is stored as a purchases row with this
 * product (netlify/functions/_shared/subscriptionEntitlement.mjs
 * GRANT_WINDOW_PRODUCT). It is a time-limited AI Practice window, opened by its
 * access_until — never a bought course.
 */
export const GRANT_WINDOW_PRODUCT = 'pro_days';

/** Active purchases that are things the learner owns: every one except a kept grant window. */
export const ownedPurchases = (purchases = []) => (purchases || []).filter(
  (p) => (!p.status || p.status === 'active') && p.product_key !== GRANT_WINDOW_PRODUCT,
);

/** The buyable-or-coming course for a level (lowercase), or null for the free level. */
export const courseForLevel = (level) => LEVEL_COURSES[productKeyForLevel(level || '')] || null;

/** @deprecated name from the band era — now resolves to the sub-level course. */
export const bandCourseForLevel = courseForLevel;

/** Exam material stays open; AI sessions/feedback keep their server allowance. */
export const hasExamPracticeAccess = (purchases, level) =>
  String(level || '').toLowerCase().startsWith('a1.') && ownsExamProgramme(purchases, 'start-deutsch-1');

/** Permanent ownership, independent of included AI expiry. */
export const ownsProduct = (key, purchases = []) => {
  const active = purchases.filter((p) => !p.status || p.status === 'active');
  if (active.some((p) => p.product_key === key)) return true;
  if (key === 'all_access') return false;
  if (OFFER_PRODUCTS[key] && active.some((p) => p.product_key === 'all_access')) return true;
  const levels = levelsForProduct(key);
  const exams = examsForProduct(key);
  return levels.length + exams.length > 0
    && levels.every((level) => active.some((p) => levelsForProduct(p.product_key).includes(level)))
    && exams.every((slug) => ownsExamProgramme(active, slug));
};

export const PLANS = {
  monthly: {
    key: 'monthly',
    name: 'AI Practice Monthly',
    nameDe: 'AI Practice Monatlich',
    price: MONTHLY_PRICE_EUR,
    interval: 'month',
    intervalDe: 'Monat',
    perDay: MONTHLY_PER_DAY_EUR,
  },
  yearly: {
    key: 'yearly',
    name: 'AI Practice Yearly',
    nameDe: 'AI Practice Jährlich',
    price: YEARLY_PRICE_EUR,
    interval: 'year',
    intervalDe: 'Jahr',
    perDay: YEARLY_PER_DAY_EUR,
    asMonthly: YEARLY_AS_MONTHLY_EUR,
    savingPercent: YEARLY_SAVING_PERCENT,
  },
};

/** Function consumers use the byte-identical shared copy, too. */
export const productInfo = (key) => {
  const product = courseForProduct(key) || COURSES[key];
  return product ? { key, name: product.nameDe || product.name, levels: product.levels || [] } : null;
};
export function couponProduct(productKey, env = globalThis.process?.env || {}) {
  if (!LEVEL_COURSES[productKey] || !isProductOnSale(productKey)) return null;
  const product = courseForProduct(productKey);
  const variantId = String(env[`LEMONSQUEEZY_${productKey.toUpperCase()}_VARIANT_ID`] || '').trim();
  if (!/^[1-9]\d*$/.test(variantId)) return null;
  return { productKey, variantId, amountMinor: Math.round(product.price * 100) };
}
export const CATALOGUE_EURO_AMOUNTS = Object.freeze([
  MONTHLY_PRICE_EUR, YEARLY_PRICE_EUR, YEARLY_AS_MONTHLY_EUR, MONTHLY_PER_DAY_EUR,
  YEARLY_PER_DAY_EUR, COURSE_TELC_B1_PRICE_EUR, ...Object.values(SUBLEVEL_PRICES_EUR),
  ...ALL_LEVELS.map(launchPrice), ...Object.values(OFFER_PRODUCTS).map((p) => p.price),
  ...Object.values(A1_LAUNCH_PRODUCTS).map((p) => p.price),
]);
