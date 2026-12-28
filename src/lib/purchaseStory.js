import { A1_LAUNCH_PRODUCTS, isLaunchActive, OFFER_PRODUCTS, LEVEL_COURSES, isProductOnSale, coursePriceLine, eur } from '../data/pricing.js';

// Navigation context only. Ownership and billing are checked at checkout.
export function purchaseStory(key, now = Date.now()) {
  if (key === 'a1_launch_pair' && isLaunchActive(now)) {
    const pair = A1_LAUNCH_PRODUCTS.a1_launch_pair;
    return { ...pair, priceLine: eur(pair.price) };
  }
  if (!isProductOnSale(key)) return null;
  const product = Object.prototype.hasOwnProperty.call(LEVEL_COURSES, key) ? LEVEL_COURSES[key] : Object.prototype.hasOwnProperty.call(OFFER_PRODUCTS, key) ? OFFER_PRODUCTS[key] : null;
  if (!product) return null;
  const level = LEVEL_COURSES[key]?.levels?.[0];
  return { ...product, priceLine: level ? globalThis.dmPartner?.priceLine(level, now, 'en') || coursePriceLine(level, now) : eur(product.price) };
}
