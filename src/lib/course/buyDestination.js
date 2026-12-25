import { setBuyIntent } from '../buyIntent.js';
import { setReturnPath } from '../returnPath.js';
import { levelLockSignupHref, lessonEndOfferSignupHref, productLockSignupHref } from '../lockDoor.js';
import { levelToSlug } from '../../data/courseContents.js';

/** One destination contract for the course lock and the lesson-end offer. */
export function courseBuyDestination({ course, level, variantId, user, location, surface = 'lock' }) {
  if (!variantId || course.comingSoon) return { href: `/courses/${levelToSlug(course.levels[0])}/` };
  if (user) return { to: `/subscription?buy=${course.key}`, state: { from: location } };
  return {
    href: surface === 'lesson_end' ? lessonEndOfferSignupHref(level) : levelLockSignupHref(level),
    onClick: () => { setBuyIntent(course.key); setReturnPath(location.pathname); },
  };
}

/** The same contract for a product that is not a level course (the exam pack on an exam's lock). */
export function productBuyDestination({ product, variantId, user, location }) {
  if (!variantId) return { href: `/courses/${product.slug}/` };
  if (user) return { to: `/subscription?buy=${product.key}`, state: { from: location } };
  return {
    href: productLockSignupHref(product.slug),
    onClick: () => { setBuyIntent(product.key); setReturnPath(location.pathname); },
  };
}
