import { courseDestination } from './courseLibrary.js';
import { freeLektionen } from '../config/freeTier.js';
import { firstPartOf, firstPartHref } from '../data/firstParts.js';

// Route to a full lesson only on existing evidence of access. This helper
// grants nothing. The normal route guards and edition server still decide.
export function relatedLesson({ level, nr, quiet }, lang, { hasFullCourse, courseSeat }) {
  if (!level || quiet) return null;
  const a1 = level.startsWith('a1.');
  const urlFor = path => {
    const url = new URL(path, 'https://deutsch-meister.de');
    if (lang === 'ar') url.searchParams.set('ui', 'ar');
    else url.searchParams.set('lang', lang === 'de' ? 'de' : 'en');
    return url.pathname + url.search + url.hash;
  };
  if (hasFullCourse(level) || nr <= freeLektionen(level)) {
    const edition = !a1 || (courseSeat && hasFullCourse(level));
    const path = edition ? courseDestination(level, courseSeat) + '#/learn/' +
      level.replace('.', '') + '/' + String(nr).padStart(2, '0') + '/a' : '/course/' + level + '/l/' + nr;
    return { kind: 'course', href: urlFor(path) };
  }
  if (nr === 1 && firstPartOf(level)) return { kind: 'intro', href: urlFor(firstPartHref(level)) };
  return { kind: 'locked', href: (lang === 'ar' ? '/ar' : '') + '/courses/' + level.replace('.', '-') + '/' };
}

export function finishedUnit(unit, places) {
  if (!unit) return false;
  const suffix = unit.unit === 'a' ? '' : unit.unit;
  return places['pilot-recap-' + unit.level.replace('.', '') + '-' + unit.chapter + suffix] === '1';
}
