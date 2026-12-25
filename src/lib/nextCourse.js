// The course after this one, named on the start page to people who own the
// current course (site check 2026-12-25, buyer report, change 2). Quiet: only
// once the current course is nearly done, only a course that is on sale, and
// never one they already have.
import { levelToSlug } from '../data/courseContents.js';
import { curriculumFor } from '../data/curricula/index.js';
import { ALL_LEVELS, SELLABLE_LEVELS, COURSE_PRO_DAYS } from '../data/pricing.js';

export const NEXT_COURSE_FROM_LESSON = 10;

const entry = (level) => ({ level, code: level.toUpperCase(), href: `/courses/${levelToSlug(level)}/` });

/** The level course after `level`, when it is on sale and not theirs. Else null. */
export const nextCourseAfter = (level, hasFullCourse) => {
  const at = ALL_LEVELS.indexOf(String(level || '').toLowerCase());
  const next = at < 0 ? null : ALL_LEVELS[at + 1];
  return next && SELLABLE_LEVELS.includes(next) && !hasFullCourse(next) ? entry(next) : null;
};

/** The start page's line: from lesson 10 of a course the learner owns. */
export function nextCourseLine({ level, doneIds, hasFullCourse }) {
  const lesson = curriculumFor(level)?.lektionen.find((l) => l.nr === NEXT_COURSE_FROM_LESSON);
  return lesson && doneIds?.has(lesson.id) && hasFullCourse(level) ? nextCourseAfter(level, hasFullCourse) : null;
}

/** What a guided course holds, counted from the course itself. Null where only a day plan exists. */
export function courseInside(level, de = false) {
  const course = curriculumFor(level);
  if (!course) return null;
  const lessons = course.lektionen.length; const checks = course.checkpoints.length;
  return de
    ? `${lessons} Lektionen, ${checks} Zwischentests und ein Abschlusstest. Der Kurs bleibt Ihnen. AI Practice ist ${COURSE_PRO_DAYS} Tage enthalten.`
    : `${lessons} lessons, ${checks} checkpoints and a final test. The course stays yours. AI Practice is included for ${COURSE_PRO_DAYS} days.`;
}
