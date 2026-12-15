import { AUTH_CONTINUITY_ENABLED } from './authContinuityFlag.js';
import { isSafeReturnPath } from './returnPath.js';
import { trialOpensMock } from '../data/modelltestGate.js';
// The first-run decision (work order #6, docs/SCORECARD.md §3): what ONE thing
// a signed-in learner with no lesson activity is asked to do. Pure, so
// tests/first-run.test.mjs pins it without React; the dashboard's first-run
// card and the onboarding exit both read it.
//
// WHY. Measured 2026-09-27 on the September cohort: 147 signups, 95 confirmed,
// 84 finished onboarding, 15 ever touched a lesson (a user_grammar_progress or
// lesson_progress row). 44 confirmed accounts did nothing at all; 29 more used
// speaking or X-Ray but never a lesson. The onboarding's primary button
// was a 15–20 minute placement test (26 took it, 5 of those then did a lesson);
// its "first lesson" button sent an exam-B1 picker to a B1.1 grammar page; and
// the dashboard behind it offered four primary buttons and a dozen cards. The
// rebuilt A1.1 course — the free front door — was not on the path at all.
//
// THE RULE (one primary action, everything else secondary):
//   * any lesson activity, or activity unknown (a failed read) → null: the
//     ordinary dashboard. Never show "start here" to someone who has started.
//   * a known exam choice and no exam work yet (examActivity, read by
//     src/services/examActivity.js) → its first writing task, or its
//     Kurzversion when no writing bank exists and hasLevelAccess opens the
//     mock. The ordinary course/placement decision stays available as the
//     alternative, and takes over once the exam task is done.
//   * placed by the level test (profiles.current_level is a sub-level — the
//     column's 'a1' default is NOT a placement) above the free level → the
//     placed level's guided course when hasLevelAccess opens it (Lektion 1 of
//     a live rebuilt course, else the course home; CLAUDE.md: never sequence a
//     course by grammar slug), its first grammar lesson only for a level with
//     no course yet (B1, B2); without access the free course home
//     (CurriculumHomePage opens every Lektion for a learner placed above it).
//     Lektion 1 of the free course is the alternative: placements can be wrong.
//   * said "I already know some German" in onboarding and not yet placed → the
//     placement test; Lektion 1 is the alternative.
//   * everyone else → Lektion 1 of the free course; the placement test is the
//     alternative. hasLevelAccess decides — A1.1 is free today, and if it ever
//     stops being free the fallback is the (public) placement test, never a
//     lock.
import { FREE_COURSE_LEVEL, FREE_COURSE_HOME } from './courseEntry.js';
import { COURSE_LEVELS } from '../data/courses/levels.js';
import { LEVEL_ORDER } from '../config/levels.js';
import { getTopicsForLevel } from '../data/grammarTopics.js';
import { examTrackByKey } from '../data/examTracks.js';
import { writingTasksForExam } from '../data/writingTasks.js';
import { PLACEMENT_TEST_MINUTES } from '../data/marketing.js';

/** Lektion 1 of the free course — an SPA route, no trailing slash (CLAUDE.md case 3). */
export const FIRST_LESSON_HREF = `/course/${FREE_COURSE_LEVEL}/l/1`;
/** The placement test is a prerendered SPA route — trailing slash (case 2). */
export const PLACEMENT_HREF = '/level-test/';

/**
 * The onboarding answer "how much German do you know", kept in the auth
 * user's user_metadata under STARTING_POINT_KEY (no column, no migration; a UX
 * preference, never an entitlement). Only SOME is written: NEW is the default,
 * so saying nothing and saying "new" route the same way.
 */
export const STARTING_POINT_KEY = 'starting_point';
export const STARTING_POINTS = Object.freeze({ NEW: 'new', SOME: 'some' });

/**
 * profiles.current_level → the placed sub-level ('b1.1'), or null when the
 * learner was never placed. The DB writes 'B1.1' (UPPERCASE); the column
 * default is 'a1', which is a band, not a placement.
 */
export const placedSublevel = (currentLevel) => {
  const upper = String(currentLevel || '').trim().toUpperCase();
  return LEVEL_ORDER.includes(upper) ? upper.toLowerCase() : null;
};

/**
 * The levels whose rebuilt Lektion course is LIVE (src/data/curricula,
 * CURRICULA). Named here, not imported: this module rides in the entry chunk
 * with useOnboarding, and the curriculum modules are about 260 KB.
 * tests/first-run.test.mjs pins it to Object.keys(CURRICULA).
 */
export const LEKTION_COURSE_LEVELS = Object.freeze(['a1.1', 'a1.2']);

/**
 * Where a learner placed at `level` starts its guided course, as an SPA route
 * (no trailing slash): Lektion 1 of a live rebuilt course, else the course home
 * of a 28-day program, where enrolment starts. null for a level with no course
 * yet (B1, B2). The first-run card and the level-test results both start here.
 */
export const placedCourseHref = (level) => {
  const l = placedSublevel(level);
  if (!l) return null;
  if (l === FREE_COURSE_LEVEL) return FIRST_LESSON_HREF;
  if (LEKTION_COURSE_LEVELS.includes(l)) return `/course/${l}/l/1`;
  if (COURSE_LEVELS.includes(l)) return `/course/${l}`;
  return null;
};

const lesson = () => ({ kind: 'lesson', level: FREE_COURSE_LEVEL, href: FIRST_LESSON_HREF, fullLoad: false });
const placement = () => ({ kind: 'placement', href: PLACEMENT_HREF, fullLoad: false });

/**
 * @param {object} args
 * @param {boolean|null|undefined} args.hasLessonActivity  any user_grammar_progress / lesson_progress row;
 *                                                         null/undefined = unknown (not first-run)
 * @param {string|null|undefined} args.startingPoint       user_metadata.starting_point ('new' | 'some')
 * @param {string|null|undefined} args.currentLevel        profiles.current_level ('B1.1', 'a1', …)
 * @param {string|null|undefined} args.examTrack           profiles.exam_track
 * @param {boolean|null|undefined} [args.examActivity]     any writing submission or completed practice exam
 *                                                         (src/services/examActivity.js); null = unknown
 * @param {(level: string) => boolean} [args.hasLevelAccess] SubscriptionContext.hasLevelAccess
 * @returns {null | { kind: string, href: string, fullLoad: boolean, level?: string, topic?: object,
 *                    alternative: null | { kind: string, href: string, fullLoad: boolean } }}
 */
export function firstRunAction(args = {}) {
  const fallback = courseFirstRunAction(args);
  if (!fallback) return null;
  const { examTrack, hasLevelAccess, trialWindowOpen, examActivity } = args;
  const track = examTrackByKey(examTrack);
  if (!track) return fallback;
  // The exam task is a FIRST task. Once the learner has written a letter or
  // finished a practice exam, the card offers the course decision instead of
  // the same task on every visit (that work makes no lesson row).
  if (examActivity === true) return fallback;

  const task = writingTasksForExam(track.key)[0];
  // The writing editor renders for signed-in learners, but exam feedback
  // needs trial/paid access. Use the band's top sublevel for both task types,
  // matching ExamSubscriptionGuard and avoiding the always-free A1.1 gate.
  const gateLevel = track.sublevels[track.sublevels.length - 1];
  // A live trial also opens a B-level mock, the card's destination only when there is no writing task.
  const examOpen = (typeof hasLevelAccess === 'function' && hasLevelAccess(gateLevel))
    || (!task && trialOpensMock(track.slug, trialWindowOpen));
  if (!examOpen || (!task && !track.hasMock)) return fallback;

  const { alternative: _alternative, ...alternative } = fallback;
  return {
    kind: task ? 'writing' : 'mock',
    examName: track.nameDe,
    href: task ? `/schreiben/${track.slug}?task=${encodeURIComponent(task.taskKey)}` : `/modelltest/${track.slug}`,
    fullLoad: false,
    alternative,
  };
}

function courseFirstRunAction({ hasLessonActivity, startingPoint, currentLevel, hasLevelAccess }) {
  if (hasLessonActivity !== false) return null;
  const may = (level) => typeof hasLevelAccess !== 'function' || hasLevelAccess(level);
  const freeOpen = may(FREE_COURSE_LEVEL);
  const placed = placedSublevel(currentLevel);

  if (placed && placed !== FREE_COURSE_LEVEL) {
    // Guessing can still place a learner a step too high, and only a signed-in
    // retake lowers a placement — so Lektion 1 of the free course stays one tap away.
    const alternative = freeOpen ? lesson() : null;
    if (may(placed)) {
      // The placed level's guided course — the one the hero, the Kurs tab and
      // the navbar open (courseHomeFor) — not the grammar library.
      const course = placedCourseHref(placed);
      if (course) return { kind: 'placed', level: placed, href: course, fullLoad: false, alternative };
      // No course for this level yet (B1, B2): its first grammar lesson.
      // Grammar is Astro-served: a full-load link, trailing-slash class 1.
      const topic = getTopicsForLevel(placed)[0];
      if (topic) return { kind: 'placed', level: placed, topic, href: `/grammar/${placed}/${topic.slug}/`, fullLoad: true, alternative };
    }
    if (freeOpen) return { kind: 'course', level: FREE_COURSE_LEVEL, href: FREE_COURSE_HOME, fullLoad: false, alternative: null };
    return { ...placement(), alternative: null };
  }

  if (!placed && startingPoint === STARTING_POINTS.SOME) {
    return { ...placement(), alternative: freeOpen ? lesson() : null };
  }
  if (freeOpen) return { ...lesson(), alternative: placed ? null : placement() };
  return { ...placement(), alternative: null };
}

/** Explicit beginner and placement buttons keep their named destinations.
 * The goal button uses the local exam selection, including while its profile
 * write is pending or failed. Skipping still opens the dashboard.
 */
/**
 * The page a learner opened when the onboarding gate put the welcome cards in front of it:
 * path, query and hash. /dashboard is the normal sign-up landing and keeps the cards' own exits.
 */
export const requestedPathFor = (location) => {
  const pathname = location?.pathname || '';
  if (!pathname || pathname.replace(/\/+$/, '') === '/dashboard') return null;
  return `${pathname}${location.search || ''}${location.hash || ''}`;
};

export const onboardingExitPath = (exitPath, preferences = {}) => {
  if (exitPath === 'return-task' && AUTH_CONTINUITY_ENABLED && isSafeReturnPath(preferences.returnTo)) return preferences.returnTo;
  // The page the learner opened (the gate's own route), taken from the router, never from outside.
  if (exitPath === 'requested' && /^\/(?![/\\])/.test(preferences.returnTo || '')) return preferences.returnTo;
  if (exitPath === 'exam-task') return onboardingGoalAction(preferences)?.href || '/dashboard';
  if (exitPath === 'first-lesson') return FIRST_LESSON_HREF;
  if (exitPath === 'level-test') return PLACEMENT_HREF;
  return '/dashboard';
};

/** A named goal destination, never an entitlement. The destination's existing
 * guard still decides access; a locked exam must not become a beginner course.
 * telc B1 starts with the same Kurztest as unit 1 of its training route.
 */
export function onboardingGoalAction({ examTrack, currentLevel, startingPoint, hasLevelAccess, trialWindowOpen, language = 'de' } = {}) {
  const isGerman = String(language).startsWith('de');
  const track = examTrackByKey(examTrack);
  if (track) {
    const task = track.key === 'telc_b1' ? null : writingTasksForExam(track.key)[0];
    if (!task && !track.hasMock) return null;
    const gateLevel = track.sublevels[track.sublevels.length - 1];
    return {
      href: task ? `/schreiben/${track.slug}?task=${encodeURIComponent(task.taskKey)}` : `/modelltest/${track.slug}`,
      label: isGerman
        ? `${track.nameDe} – ${track.key === 'telc_b1' ? 'Einheit 1: Kurztest' : task ? 'erste Schreibaufgabe' : 'Kurztest'} öffnen`
        : `Open ${track.nameDe} — ${task ? 'first writing task' : 'short practice test'}`,
      locked: (typeof hasLevelAccess !== 'function' || !hasLevelAccess(gateLevel))
        && !(!task && trialOpensMock(track.slug, trialWindowOpen)),
    };
  }
  // An experienced learner without an exam choice is offered placement, never
  // silently sent to A1.1. Beginners retain the explicit Lektion 1 button.
  const placed = placedSublevel(currentLevel);
  if (startingPoint === STARTING_POINTS.SOME || (placed && placed !== FREE_COURSE_LEVEL)) {
    return { href: PLACEMENT_HREF, label: isGerman ? `Einstufungstest öffnen (etwa ${PLACEMENT_TEST_MINUTES} Minuten)` : `Take the placement test (about ${PLACEMENT_TEST_MINUTES} minutes)`, locked: false };
  }
  return null;
}
