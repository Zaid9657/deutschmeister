import { courseFor } from '../data/courses/index.js';
import { curriculumFor, curriculumPath } from '../data/curricula/index.js';
import { courseLesson, flattenCourse } from './courseFlow.js';
import { curriculumNodeHref } from './courseNext.js';
import { freeLektionen } from '../config/freeTier.js';

// Keep the same ordering as the course player, including checkpoints. A missing
// completion read must never look like zero progress. The current lesson and
// completed lessons are links, future steps are previews. A step of the paid
// rest keeps `locked` and no `href`; `lockedHref` is its own page, which says
// what opens it (LevelSubscriptionGuard decides there, as for any address).
export function dashboardPath(level, doneIds, fullCourse) {
  const course = courseFor(level);
  if (!course || !doneIds) return null;
  const curriculum = curriculumFor(level);
  const nodes = curriculum ? curriculumPath(curriculum) : flattenCourse(course);
  const first = nodes.findIndex((node) => !doneIds.has(node.id));
  const current = first < 0 ? nodes.length : first;
  const start = Math.max(0, Math.min(current - 1, nodes.length - 3));
  const free = freeLektionen(level);
  const steps = nodes.map((node, index) => {
    const done = doneIds.has(node.id);
    const locked = !fullCourse && free > 0 && (node.kind !== 'lektion' || node.nr > free);
    const open = !locked && (index === current || done);
    const page = curriculum ? curriculumNodeHref(level, node) : courseLesson(level, node.id);
    return {
      ...node, done, locked, current: current === index, number: node.nr || index + 1,
      href: open ? page : null, lockedHref: locked ? page : null,
    };
  });
  const lessons = curriculum ? steps.filter((node) => node.kind === 'lektion') : steps;
  return {
    active: steps[current],
    visible: steps.slice(start, start + 3),
    completed: lessons.filter((node) => node.done).length,
    total: lessons.length,
    guided: !!curriculum,
    review: curriculum ? lessons.filter((node) => node.done && node.href).at(-1) : null,
  };
}
