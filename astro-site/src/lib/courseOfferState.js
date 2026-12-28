// The checkout script temporarily disables the real doors while it checks
// access, then removes both the button and buyer-only price for an owner.
export function readyOffer(offer) {
  const button = offer.querySelector('button[data-course-variant][data-course-key]')
  const price = offer.querySelector('[data-course-price-display]')
  if (!button?.dataset.courseVariant || !price || price.querySelector('[data-price-fallback]')) return false
  if (button.disabled || button.closest('[hidden],[inert],[aria-hidden="true"],[aria-busy="true"],[aria-disabled="true"]')) return false
  return Boolean(button.getClientRects().length && price.getClientRects().length &&
    getComputedStyle(button).visibility === 'visible' && getComputedStyle(price).visibility === 'visible')
}

export function wantsReturn({seen, passed, last, peak}, scroll, top, height) {
  return seen && passed && scroll < last && peak - scroll > 260 && top > 64 && top < height * .68
}

export function offerBetween(start, close, height) {
  return start.bottom <= 64 && close.top >= height
}
