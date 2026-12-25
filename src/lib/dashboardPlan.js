import { beyondFreeLektionen } from '../config/freeTier.js';
import { levelToSlug } from '../data/courseContents.js';
import { courseFor } from '../data/courses/index.js';
import { curriculumFor, curriculumPath } from '../data/curricula/index.js';
import { examTrackByKey } from '../data/examTracks.js';
import { writingBankKey } from './writingStandIn.js';
import { resolveModelltestGate } from '../data/modelltestGate.js';
import { courseForProduct, COURSES, levelsForProduct, ownedPurchases, ownsExamProgramme, SELLABLE_LEVELS } from '../data/pricing.js';
import { deriveCurrent } from '../services/currentPosition.js';
import { courseLevelFor, courseNextStep } from './courseNext.js';
import { reviewLoad } from './reviewLoad.js';
import { FREE_COURSE_LEVEL } from './courseEntry.js';
import { FIRST_LESSON_HREF, PLACEMENT_HREF, STARTING_POINTS, placedSublevel } from './firstRun.js';

// The progress read and the recommendation must agree on the course. A saved
// choice is only a preference. Recheck it after refunds and account changes.
function courseChoice({ purchases, profile, selectedLevel, walkLevel, cur, hasLevelAccess }) {
  const selected = placedSublevel(selectedLevel);
  if (selected && courseFor(selected) && hasLevelAccess(selected)) {
    return { level: selected, explicit: true };
  }
  const products = ownedPurchases(purchases);
  const owned = courseLevelFor({ purchases: products, hasLevelAccess });
  if (owned) return { level: owned, explicit: true };
  // Legacy B1/B2 purchases cover library levels with no guided course.
  // A buyer without a placement must not get the default A1.1 walk.
  const grammarFloor = products
    .sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')))
    .flatMap((p) => levelsForProduct(p.product_key))
    .find((l) => hasLevelAccess(l));
  if (grammarFloor) return { level: null, explicit: true, grammarFloor };
  const currentLevel = profile?.current_level;
  const level = courseLevelFor({
    currentLevel, hasLevelAccess,
    walkLevel: walkLevel || cur?.level || placedSublevel(currentLevel) || FREE_COURSE_LEVEL,
  });
  return { level, explicit: false };
}

export const dashboardCourseLevel = (args) => courseChoice(args).level;

const link = (href, cta, fullLoad = false) => ({ href, cta, fullLoad });
const plan = (kind, level, target, title, detail, secondary = null, step = null) =>
  ({ kind, level, ...target, title, detail, secondary, step });
// Every sentence goes through `say(english, german)` (hooks/useUiText.js). Without it the plan speaks English.
const english = (en) => en;

// The next task that really opens for this person: a writing task, which every
// account may open. The page about the exam is the second link, never the way on
// (site check 2026-12-25, exam report, change 3).
function examPlan({ purchases, profile, hasFullCourse, hasAccess, examActivity, writingTask }, say) {
  const products = ownedPurchases(purchases);
  const pack = products.map((p) => courseForProduct(p.product_key))
    .find((product) => product?.home && !product.levels.length && product.exams?.length);
  if (pack) return plan('exam', null, link(pack.home, say('Open my exam plan', 'Prüfungsplan öffnen')), say(pack.name, pack.nameDe),
    say('Follow your plan and practise with a short test.', 'Folgen Sie Ihrem Plan und üben Sie mit einem kurzen Übungstest.'));
  if (products.some((p) => p.product_key === COURSES.telc_b1_komplett.key)) {
    return plan('exam', null, link('/telc-b1-kurs', say('Open my exam plan', 'Prüfungsplan öffnen')),
      say('Prepare for telc B1', 'Vorbereitung auf telc B1'), say('Follow your four-week exam plan.', 'Folgen Sie Ihrem vierwöchigen Prüfungsplan.'));
  }
  const track = examTrackByKey(profile?.exam_track);
  if (!track) return null;
  const gate = resolveModelltestGate(track.slug);
  const open = gate && ((gate.gateLevel ? hasFullCourse(gate.gateLevel) : hasAccess) || ownsExamProgramme(products, track.slug));
  const guide = link(`/pruefung/${track.slug}/`, say('Explore the exam', 'Prüfung kennenlernen'), true);
  const mock = link(`/modelltest/${track.slug}`, say('Open practice test', 'Übungstest öffnen'));
  // Goethe B1 and DTZ have no letters of their own yet: they practise with the B1
  // letters in telc style (lib/writingStandIn.js), and the line says so. Their own
  // practice test, when it is open, is closer to their exam and comes first.
  const standIn = writingBankKey(track) !== track.key;
  // Only a verified read says „try“: an unknown or a finished test is not called the first one.
  if (standIn && open && examActivity === false) return plan('exam', null, mock, track.nameDe,
    say('Try a short practice test in the exam format.', 'Probieren Sie einen kurzen Übungstest im Format der Prüfung aus.'), guide);
  if (standIn && open) return plan('exam', null, mock, track.nameDe,
    say('Practise with a short test in the exam format.', 'Üben Sie mit einem kurzen Test im Format der Prüfung.'), guide);
  const task = writingTask ? `?task=${encodeURIComponent(writingTask)}` : '';
  return plan('exam', null, link(`/schreiben/${track.slug}${task}`, say('Open your next writing task', 'Nächste Schreibaufgabe öffnen')), track.nameDe,
    standIn ? say('Practise with a B1 letter in telc style. The format of your exam is different.', 'Üben Sie mit einem B1-Brief im Stil von telc. Das Format Ihrer Prüfung ist anders.')
      : say('Write one short text in the style of the exam.', 'Schreiben Sie einen kurzen Text im Stil der Prüfung.'),
    open ? mock : guide);
}

function grammarPlan(cur, say) {
  if (!cur?.nextTopic) return plan(cur?.allDone ? 'complete' : 'unknown', cur?.level || null,
    link('/grammar/', say('Browse grammar', 'Grammatik ansehen'), true),
    cur?.allDone ? say('Grammar path complete', 'Alle Grammatikthemen abgeschlossen') : say('Grammar library', 'Alle Grammatikthemen'),
    say('Choose a topic to review.', 'Wählen Sie ein Thema zum Wiederholen.'));
  // In German the topic's own name is the title, so the line under it says what it is.
  return plan('grammar', cur.level,
    link(`/grammar/${cur.level}/${cur.nextTopic.slug}/`, say('Read the grammar guide', 'Erklärung lesen'), true),
    say(cur.nextTopic.titleEn, cur.nextTopic.titleDe), say(cur.nextTopic.titleDe, `Ihr nächstes Grammatikthema auf dem Niveau ${cur.level.toUpperCase()}.`));
}

function reviewPlan(level, code, due, curriculum, doneIds, step, say) {
  const finished = (curriculum?.lektionen || []).filter((l) => doneIds.has(l.id));
  const lesson = finished.length === 1 ? finished[0].nr : null;
  return plan('review', level,
    link(`/course/${level}/review`, say(`Review ${lesson ? `lesson ${lesson}` : 'your lessons'} · ${reviewLoad(due)}`,
      `${lesson ? `Lektion ${lesson}` : 'Ihre Lektionen'} wiederholen · ${reviewLoad(due, true)}`)),
    lesson ? say(`Your words from lesson ${lesson} are ready`, `Ihre Wörter aus Lektion ${lesson} sind bereit`) : say('Your words are ready', 'Ihre Wörter sind bereit'),
    say(`The review is free. The next lesson is part of the paid ${code} course.`, `Die Wiederholung ist kostenlos. Die nächste Lektion gehört zum kostenpflichtigen Kurs ${code}.`),
    link(`/courses/${levelToSlug(level)}/`, say(`See the full ${code} course`, `Den ganzen Kurs ${code} ansehen`), true), step);
}

/** doneIds is the result for dashboardCourseLevel(args). A failed read is
 * null. Only a successful read may establish that no steps are complete.
 * `say` chooses the language of the words and nothing else. */
export function dashboardPlan(args) {
  const { doneIds, hasFullCourse, profile, startingPoint, lessonActivity, cur, reviewDue = 0, say = english } = args;
  const { level, explicit, grammarFloor } = courseChoice(args);
  const step = level && doneIds ? courseNextStep(level, doneIds) : null;
  if (!explicit && !step?.started && step?.kind !== 'complete') {
    const exam = examPlan(args, say);
    if (exam) return exam;
    if (lessonActivity === false && startingPoint === STARTING_POINTS.SOME &&
      !placedSublevel(profile?.current_level) && step) {
      return plan('placement', null, link(PLACEMENT_HREF, say('Find my level', 'Mein Niveau finden')), say('Where should you start?', 'Wo fangen Sie am besten an?'),
        say('Take the placement test to find a starting point.', 'Der Einstufungstest zeigt Ihnen einen passenden Einstieg.'),
        link(FIRST_LESSON_HREF, say('Start with A1.1 instead', 'Lieber mit A1.1 anfangen')));
    }
  }
  if (!level) {
    const floor = grammarFloor || placedSublevel(profile?.current_level);
    return grammarPlan(!cur || (floor && cur.level < floor) ? deriveCurrent(args.progress, floor) : cur, say);
  }
  const code = level.toUpperCase();
  const home = link(`/course/${level}`, say('Open my course', 'Kurs öffnen'));
  if (!step || (lessonActivity == null && !step.started && step.kind !== 'complete' && !explicit)) {
    return plan('unknown', level, home, say(`Your ${code} course`, `Ihr Kurs ${code}`),
      say('We could not load your progress. Try again or open the course overview.', 'Wir konnten Ihren Fortschritt nicht laden. Versuchen Sie es noch einmal oder öffnen Sie die Kursübersicht.'));
  }
  const curriculum = curriculumFor(level);
  if (step.kind === 'complete') {
    const result = curriculum ? link(`/course/${level}/complete`, say('See my result', 'Ergebnis ansehen')) : home;
    const next = step.next && (courseFor(step.next) || SELLABLE_LEVELS.includes(step.next)) ? step.next : null;
    const onward = next && (hasFullCourse(next)
      ? link(`/course/${next}`, say(`Open ${next.toUpperCase()}`, `${next.toUpperCase()} öffnen`))
      : link(`/courses/${levelToSlug(next)}/`, say(`Explore ${next.toUpperCase()}`, `${next.toUpperCase()} ansehen`), true));
    return plan('complete', level, result, say(`${code} complete`, `${code} abgeschlossen`),
      say('You’ve finished every step in this course.', 'Sie sind mit allen Schritten in diesem Kurs fertig.'), onward, step);
  }
  const node = curriculum && curriculumPath(curriculum)[step.position];
  // A free level can include paid lessons. Final tests have their own URL
  // outside /course, but the same whole-course rule as checkpoints.
  if ((beyondFreeLektionen(step.href) || node?.kind === 'leveltest') && !hasFullCourse(level)) {
    // The words of the free lesson come back the day after, and nothing used to
    // say so. While cards are due they are the free next step; the course is second.
    if (reviewDue > 0) return reviewPlan(level, code, reviewDue, curriculum, doneIds, step, say);
    return plan('offer', level, link(`/courses/${levelToSlug(level)}/`, say(`See the full ${code} course`, `Den ganzen Kurs ${code} ansehen`), true),
      say('You introduced yourself', 'Sie haben sich vorgestellt'),
      say('Next, learn to say where you come from and what you do. Lesson 2 is part of the paid A1.1 course.',
        'Als Nächstes lernen Sie zu sagen, woher Sie kommen und was Sie beruflich machen. Lektion 2 gehört zum kostenpflichtigen Kurs A1.1.'),
      link(FIRST_LESSON_HREF, say('Repeat Lesson 1 for free', 'Lektion 1 kostenlos wiederholen')), step);
  }
  if (node?.kind === 'checkpoint') return plan('checkpoint', level,
    link(step.href, say(`Open checkpoint ${node.nr}`, `Checkpoint ${node.nr} öffnen`)), step.title,
    say('Check what you can do with the German you’ve learned.', 'Prüfen Sie, was Sie mit Ihrem Deutsch schon können.'), home, step);
  if (node?.kind === 'leveltest') return plan('test', level,
    link(step.href, say(`Open the ${code} final test`, `Abschlusstest ${code} öffnen`)), step.title,
    say('Put your course skills together in the final test.', 'Zeigen Sie im Abschlusstest, was Sie im Kurs gelernt haben.'), home, step);
  const cta = node
    ? step.started ? say(`Continue to lesson ${node.nr}`, `Weiter zu Lektion ${node.nr}`)
      : say(`${lessonActivity === false ? 'Start' : 'Open'} ${code} · Lesson ${node.nr}`, `${code} ${lessonActivity === false ? 'starten' : 'öffnen'} · Lektion ${node.nr}`)
    : step.started ? say('Continue the course', 'Kurs fortsetzen') : say(`Open ${code}`, `${code} öffnen`);
  const alternative = !explicit && lessonActivity === false && !placedSublevel(profile?.current_level)
    && !step.started ? link(PLACEMENT_HREF, say('Already know some German? Find your level', 'Sie können schon etwas Deutsch? Finden Sie Ihr Niveau')) : home;
  return plan('course', level, link(step.href, cta), step.title,
    say(`${code} · Step ${step.position + 1} of ${step.total}`, `${code} · Schritt ${step.position + 1} von ${step.total}`), alternative, step);
}
