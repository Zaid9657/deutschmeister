import { OFFER_PRODUCTS, LEVEL_COURSES, isProductOnSale, coursePriceLine, eur } from '../data/pricing.js';

// Navigation context only. Ownership and billing are checked at checkout.
export function purchaseStory(key, now = Date.now()) {
  if (!isProductOnSale(key)) return null;
  const product = Object.prototype.hasOwnProperty.call(LEVEL_COURSES, key) ? LEVEL_COURSES[key] : Object.prototype.hasOwnProperty.call(OFFER_PRODUCTS, key) ? OFFER_PRODUCTS[key] : null;
  if (!product) return null;
  const level = LEVEL_COURSES[key]?.levels?.[0];
  return { ...product, priceLine: level ? coursePriceLine(level, now) : eur(product.price) };
}
