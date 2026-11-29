import { setBuyIntent } from '../buyIntent.js';
import { setReturnPath } from '../returnPath.js';
import { levelLockSignupHref, lessonEndOfferSignupHref } from '../lockDoor.js';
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
