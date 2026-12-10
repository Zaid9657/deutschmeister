import { beyondFreeLektionen } from '../config/freeTier.js';
import { levelToSlug } from '../data/courseContents.js';
import { courseFor } from '../data/courses/index.js';
import { curriculumFor, curriculumPath } from '../data/curricula/index.js';
import { examTrackByKey } from '../data/examTracks.js';
import { resolveModelltestGate, trialOpensMock } from '../data/modelltestGate.js';
import { courseForProduct, COURSES, levelsForProduct, ownedPurchases, ownsExamProgramme } from '../data/pricing.js';
import { deriveCurrent } from '../services/currentPosition.js';
import { courseLevelFor, courseNextStep } from './courseNext.js';
import { COURSE_LEVELS } from '../data/courses/levels.js';
import { FREE_COURSE_LEVEL, courseHomeFor, ownedCourseLevels } from './courseEntry.js';
import { FIRST_LESSON_HREF, PLACEMENT_HREF, STARTING_POINTS, placedSublevel } from './firstRun.js';

const rank = (level) => COURSE_LEVELS.indexOf(level);

// Where on an owned ladder the learner works: the highest level with work
// begun and not finished, else the first unfinished one. Every rung must have
// been read; a missing or failed read keeps the entry (never guess forward).
// ponytail: no timestamps, so "highest begun" stands in for "most recent".
function workingLevel(ladder, doneByLevel) {
  if (ladder.length < 2 || !doneByLevel) return ladder[0];
  const steps = ladder.map((l) => doneByLevel[l] ? courseNextStep(l, doneByLevel[l]) : null);
  if (steps.some((s) => !s)) return ladder[0];
  const begun = ladder.filter((l, i) => steps[i].kind === 'step' && steps[i].started);
  return begun.at(-1) || ladder.find((l, i) => steps[i].kind !== 'complete') || ladder.at(-1);
}

// The progress read and the recommendation must agree on the course. A saved
// choice is only a preference. Recheck it after refunds and account changes.
function courseChoice({ purchases, profile, selectedLevel, walkLevel, cur, hasLevelAccess, doneByLevel, progressUnknown }) {
  const selected = placedSublevel(selectedLevel);
  if (selected && courseFor(selected) && hasLevelAccess(selected)) {
    return { level: selected, explicit: true };
  }
  const products = ownedPurchases(purchases);
  const owned = courseLevelFor({ purchases: products, hasLevelAccess });
  if (owned) {
    // Several owned levels (DASH-002): the ladder is every owned level at or
    // above the placement, lowest first, whatever order they were bought in,
    // so unfinished work in a lower course is never skipped. The hero then
    // follows the learner's own work up that ladder. Every owned level below
    // the placement: courseHomeFor's answer, as the Kurs tab.
    const placedRaw = String(profile?.current_level || '').toLowerCase();
    const placed = COURSE_LEVELS.includes(placedRaw) && hasLevelAccess(placedRaw) ? placedRaw : null;
    const mine = ownedCourseLevels(products, hasLevelAccess);
    const owned = COURSE_LEVELS.filter((l) => mine.includes(l) && (!placed || rank(l) >= rank(placed)));
    const ladder = owned.length ? owned
      : [courseHomeFor({ level: profile?.current_level, hasLevelAccess, purchases: products }).replace('/course/', '')];
    return { level: workingLevel(ladder, doneByLevel), explicit: true, ladder };
  }
  // Legacy B1/B2 purchases cover library levels with no guided course.
  // A buyer without a placement must not get the default A1.1 walk.
  const grammarFloor = products
    .sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')))
    .flatMap((p) => levelsForProduct(p.product_key))
    .find((l) => hasLevelAccess(l));
  if (grammarFloor) return { level: null, explicit: true, grammarFloor };
  const currentLevel = profile?.current_level;
  // No placement and unread grammar progress: the walk is unknown, so it
  // cannot choose the course (DASH-005). A1.1 is still read: real course work
  // there may continue; anything else is "unknown" in dashboardPlan.
  if (progressUnknown && !placedSublevel(currentLevel)) {
    return { level: courseLevelFor({ hasLevelAccess, walkLevel: FREE_COURSE_LEVEL }), explicit: false, walkUnknown: true };
  }
  const level = courseLevelFor({
    currentLevel, hasLevelAccess,
    walkLevel: walkLevel || cur?.level || placedSublevel(currentLevel) || FREE_COURSE_LEVEL,
  });
  return { level, explicit: false };
}

export const dashboardCourseLevel = (args) => courseChoice(args).level;
/** The course levels whose progress the dashboard reads: the owned ladder, or the one level. */
export const dashboardCourseLevels = (args) => {
  const { level, ladder } = courseChoice({ ...args, doneByLevel: null });
  return ladder || (level ? [level] : []);
};

const link = (href, cta, fullLoad = false) => ({ href, cta, fullLoad });
const plan = (kind, level, target, title, detail, secondary = null, step = null) =>
  ({ kind, level, ...target, title, detail, secondary, step });
const grammarUnknown = (level) => plan('unknown', level || null, link('/grammar/', 'Browse grammar', true),
  'Your grammar path', 'We could not load your progress. Try again or browse the grammar library.');

function examPlan({ purchases, profile, hasFullCourse, hasAccess, trialWindowOpen, examActivity }) {
  const products = ownedPurchases(purchases);
  const pack = products.map((p) => courseForProduct(p.product_key))
    .find((product) => product?.home && !product.levels.length && product.exams?.length);
  if (pack) return plan('exam', null, link(pack.home, 'Open my exam plan'), pack.name,
    'Follow your plan and practise with a short test.');
  if (products.some((p) => p.product_key === COURSES.telc_b1_komplett.key)) {
    return plan('exam', null, link('/telc-b1-kurs', 'Open my exam plan'),
      'Prepare for telc B1', 'Follow your four-week exam plan.');
  }
  const track = examTrackByKey(profile?.exam_track);
  if (!track) return null;
  const gate = resolveModelltestGate(track.slug);
  const open = gate && ((gate.gateLevel ? hasFullCourse(gate.gateLevel) : hasAccess) || ownsExamProgramme(products, track.slug)
    || trialOpensMock(track.slug, trialWindowOpen));
  const guide = link(`/pruefung/${track.slug}/`, 'Explore the exam', true);
  const mock = link(`/modelltest/${track.slug}`, 'Open practice test');
  if (open && examActivity === false) {
    return plan('exam', null, mock, track.nameDe, 'Try a short practice test in the exam format.', guide);
  }
  return plan('exam', null, guide, track.nameDe, 'See how the exam works and what to practise.', open ? mock : null);
}

function grammarPlan(cur) {
  if (!cur?.nextTopic) return plan(cur?.allDone ? 'complete' : 'unknown', cur?.level || null,
    link('/grammar/', 'Browse grammar', true), cur?.allDone ? 'Grammar path complete' : 'Grammar library',
    'Choose a topic to review.');
  return plan('grammar', cur.level,
    link(`/grammar/${cur.level}/${cur.nextTopic.slug}/`, 'Read the grammar guide', true),
    cur.nextTopic.titleEn, cur.nextTopic.titleDe);
}

/** doneByLevel maps each of dashboardCourseLevels(args) to its done ids (or
 * doneIds is the result for dashboardCourseLevel(args)). A failed read is
 * null. Only a successful read may establish that no steps are complete. */
export function dashboardPlan(args) {
  const { hasFullCourse, profile, startingPoint, lessonActivity, cur } = args;
  const { level, explicit, grammarFloor, walkUnknown } = courseChoice(args);
  const doneIds = args.doneByLevel ? args.doneByLevel[level] ?? null : args.doneIds;
  const step = level && doneIds ? courseNextStep(level, doneIds) : null;
  if (walkUnknown && !step?.started && step?.kind !== 'complete') return examPlan(args) || grammarUnknown(null);
  if (!explicit && !step?.started && step?.kind !== 'complete') {
    const exam = examPlan(args);
    if (exam) return exam;
    if (lessonActivity === false && startingPoint === STARTING_POINTS.SOME &&
      !placedSublevel(profile?.current_level) && step) {
      return plan('placement', null, link(PLACEMENT_HREF, 'Find my level'), 'Where should you start?',
        'Take the placement test to find a starting point.', link(FIRST_LESSON_HREF, 'Start with A1.1 instead'));
    }
  }
  if (!level) {
    const floor = grammarFloor || placedSublevel(profile?.current_level);
    // Unread grammar progress is unknown, never topic 1 (DASH-005).
    if (args.progressUnknown) return grammarUnknown(floor);
    return grammarPlan(!cur || (floor && cur.level < floor) ? deriveCurrent(args.progress, floor) : cur);
  }
  const code = level.toUpperCase();
  const home = link(`/course/${level}`, 'Open my course');
  if (!step || (lessonActivity == null && !step.started && step.kind !== 'complete' && !explicit)) {
    return plan('unknown', level, home, `Your ${code} course`, 'We could not load your progress. Try again or open the course overview.');
  }
  const curriculum = curriculumFor(level);
  if (step.kind === 'complete') {
    const result = curriculum ? link(`/course/${level}/complete`, 'See my result') : home;
    const next = step.next && courseFor(step.next) ? step.next : null;
    const onward = next && (hasFullCourse(next)
      ? link(`/course/${next}`, `Open ${next.toUpperCase()}`)
      : link(`/courses/${levelToSlug(next)}/`, `Explore ${next.toUpperCase()}`, true));
    return plan('complete', level, result, `${code} complete`, 'You’ve finished every step in this course.', onward, step);
  }
  const node = curriculum && curriculumPath(curriculum)[step.position];
  // A free level can include paid lessons. Final tests have their own URL
  // outside /course, but the same whole-course rule as checkpoints.
  if ((beyondFreeLektionen(step.href) || node?.kind === 'leveltest') && !hasFullCourse(level)) {
    // The text names the learner's real position (DASH-007); the free-lesson
    // text stays for the learner who has just finished Lesson 1.
    const lessons = curriculum ? curriculumPath(curriculum).filter((n) => n.kind === 'lektion' && doneIds.has(n.id)).length : 0;
    const justFirst = level === 'a1.1' && node?.kind === 'lektion' && node.nr === 2 && lessons === 1;
    const next = node?.kind === 'lektion' ? `Lesson ${node.nr}` : node?.kind === 'checkpoint' ? `Checkpoint ${node.nr}` : 'The final test';
    return plan('offer', level, link(`/courses/${levelToSlug(level)}/`, `See the full ${code} course`, true),
      justFirst ? 'You introduced yourself' : lessons ? `You’ve finished ${lessons} ${lessons === 1 ? 'lesson' : 'lessons'}` : `Your ${code} course`,
      justFirst ? 'Next, learn to say where you come from and what you do. Lesson 2 is part of the paid A1.1 course.'
        : `${next} is part of the paid ${code} course.`,
      link(FIRST_LESSON_HREF, 'Repeat Lesson 1 for free'), step);
  }
  if (node?.kind === 'checkpoint') return plan('checkpoint', level,
    link(step.href, `Open checkpoint ${node.nr}`), step.title, 'Check what you can do with the German you’ve learned.', home, step);
  if (node?.kind === 'leveltest') return plan('test', level,
    link(step.href, `Open the ${code} final test`), step.title, 'Put your course skills together in the final test.', home, step);
  const cta = node
    ? step.started ? `Continue to lesson ${node.nr}` : `${lessonActivity === false ? 'Start' : 'Open'} ${code} · Lesson ${node.nr}`
    : step.started ? 'Continue the course' : `Open ${code}`;
  const alternative = !explicit && lessonActivity === false && !placedSublevel(profile?.current_level)
    && !step.started ? link(PLACEMENT_HREF, 'Already know some German? Find your level') : home;
  return plan('course', level, link(step.href, cta), step.title,
    `${code} · Step ${step.position + 1} of ${step.total}`, alternative, step);
}
