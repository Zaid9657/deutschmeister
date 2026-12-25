import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dashboardCourseLevel, dashboardPlan } from '../src/lib/dashboardPlan.js';
import { courseAccessReason, fullCourseReason } from '../src/lib/levelEntitlement.js';
import { curriculumFor, curriculumPath } from '../src/data/curricula/index.js';
import { deriveCurrent } from '../src/services/currentPosition.js';
import { EXAM_TRACKS } from '../src/data/examTracks.js';
import { writingTasksForExam } from '../src/data/writingTasks.js';
import { nextCourseLine, courseInside } from '../src/lib/nextCourse.js';
import { nextWritingTaskKey } from '../src/services/nextWritingTask.js';
import { sayIn } from '../src/lib/uiLanguage.js';

const path = (level) => curriculumPath(curriculumFor(level));
const done = (level, count) => new Set(path(level).slice(0, count).map((n) => n.id));
const bought = (product_key) => ({ product_key, created_at: '2026-12-02T10:00:00Z', status: 'active' });
function learner({ profile, purchases = [], ...options } = {}) {
  const account = { purchases, profile: { current_level: 'a1', created_at: '2026-12-01T10:00:00Z', ...profile } };
  const cur = deriveCurrent({}, account.profile.current_level);
  return {
    ...account, cur, walkLevel: cur.level, lessonActivity: false, examActivity: false, doneIds: new Set(),
    hasLevelAccess: (l) => Boolean(courseAccessReason(account, l)),
    hasFullCourse: (l) => Boolean(fullCourseReason(account, l)),
    ...options,
  };
}

test('a new buyer sees the actual purchased course before generic onboarding, exam or placement', () => {
  const args = learner({ purchases: [bought('course_a1_2')], startingPoint: 'some', profile: { exam_track: 'goethe_a1' } });
  assert.equal(dashboardCourseLevel(args), 'a1.2');
  const action = dashboardPlan(args);
  assert.equal(action.kind, 'course');
  assert.equal(action.href, '/course/a1.2/l/1');
  assert.equal(action.cta, 'Start A1.2 · Lesson 1');
  assert.equal(action.secondary.href, '/course/a1.2');
});

test('selected course is rechecked, discarded after a refund and never overrides the gate', () => {
  const purchases = [bought('course_a1_1'), bought('course_a1_2')];
  const args = learner({ purchases, selectedLevel: 'A1.2' });
  assert.equal(dashboardCourseLevel(args), 'a1.2');
  assert.equal(dashboardPlan(args).level, 'a1.2');
  const refunded = learner({ purchases: [purchases[0], { ...purchases[1], status: 'refunded' }], selectedLevel: 'A1.2' });
  assert.equal(dashboardCourseLevel(refunded), 'a1.1');
  assert.equal(dashboardPlan(refunded).href, '/course/a1.1/l/1');
});

test('trial learners can repeat the free lesson and see terms before a step that requires purchase', () => {
  const args = learner({ profile: { trial_end: '2026-12-08T00:00:00Z' }, lessonActivity: true, doneIds: done('a1.1', 1) });
  assert.equal(args.hasLevelAccess('a1.1'), true);
  assert.equal(args.hasFullCourse('a1.1'), false);
  const action = dashboardPlan(args);
  assert.equal(action.kind, 'offer');
  assert.equal(action.href, '/courses/a1-1/');
  assert.equal(action.fullLoad, true);
  assert.match(action.detail, /paid/);
  assert.deepEqual(action.secondary, { href: '/course/a1.1/l/1', fullLoad: false, cta: 'Repeat Lesson 1 for free' });
  for (const n of [3, 16]) assert.equal(dashboardPlan({ ...args, doneIds: done('a1.1', n) }).kind, 'offer');
});

test('purchased courses and grandfathered accounts continue through lessons, checkpoints and the real final test', () => {
  for (const args of [
    learner({ purchases: [bought('course_a1_1')] }),
    learner({ purchases: [bought('course_a1_2')] }),
    learner({ profile: { created_at: '2026-10-15T00:00:00Z' } }),
  ]) {
    const level = dashboardCourseLevel(args);
    const nodes = path(level);
    for (const [index, node] of nodes.entries()) {
      const action = dashboardPlan({ ...args, lessonActivity: true, doneIds: done(level, index) });
      assert.equal(action.kind, { lektion: 'course', checkpoint: 'checkpoint', leveltest: 'test' }[node.kind]);
      assert.equal(action.href, action.step.href);
      assert.equal(action.step.position, index);
      if (node.kind === 'lektion' && index) assert.equal(action.cta, `Continue to lesson ${node.nr}`);
    }
    const complete = dashboardPlan({ ...args, doneIds: done(level, nodes.length) });
    assert.equal(complete.kind, 'complete');
    assert.equal(complete.href, `/course/${level}/complete`);
    if (level === 'a1.1') assert.equal(complete.secondary.href, '/courses/a1-2/');
  }
});

test('a new learner can start immediately or choose placement, failed reads never invent a fresh start', () => {
  assert.equal(dashboardPlan(learner()).href, '/course/a1.1/l/1');
  const placed = dashboardPlan(learner({ startingPoint: 'some' }));
  assert.equal(placed.kind, 'placement');
  assert.equal(placed.href, '/level-test/');
  assert.equal(placed.secondary.href, '/course/a1.1/l/1');
  for (const overrides of [{ doneIds: null }, { lessonActivity: null }, { lessonActivity: true, doneIds: null, purchases: [bought('course_a1_2')] }]) {
    const args = learner(overrides);
    const action = dashboardPlan(args);
    assert.equal(action.kind, 'unknown');
    assert.equal(action.href, `/course/${dashboardCourseLevel(args)}`);
  }
});

test('advanced learners get the actual public grammar guide for their placement, including when exercises are locked', () => {
  for (const current_level of ['B1.1', 'B2.2', 'A2.1']) {
    const args = learner({ profile: { current_level } });
    assert.equal(dashboardCourseLevel(args), null);
    const action = dashboardPlan(args);
    assert.equal(action.kind, 'grammar');
    assert.equal(action.href, `/grammar/${current_level.toLowerCase()}/${args.cur.nextTopic.slug}/`);
    assert.equal(action.fullLoad, true);
  }
});

test('legacy B1 and B2 purchases start at the right grammar level and respect work already done', () => {
  for (const level of ['b1.1', 'b2.1']) {
    const purchases = [bought(`course_${level.slice(0, 2)}`)];
    const args = learner({ purchases });
    assert.equal(dashboardCourseLevel(args), null);
    const topic = deriveCurrent({}, level).nextTopic;
    assert.equal(dashboardPlan(args).href, `/grammar/${level}/${topic.slug}/`);
    const progress = { [level]: { grammarTopics: { [topic.id]: { completed: true } } } };
    const second = deriveCurrent(progress, level).nextTopic;
    assert.equal(dashboardPlan({ ...args, progress }).href, `/grammar/${level}/${second.slug}/`);
  }
});

test('exam-only buyers go to their programme and a trial alone cannot unlock a mock', () => {
  for (const [key, href] of [['a1_exam_pack', '/start-deutsch-1-kurs'], ['telc_b1_komplett', '/telc-b1-kurs']]) {
    const action = dashboardPlan(learner({ purchases: [bought(key)] }));
    assert.equal(action.href, href);
    assert.equal(action.kind, 'exam');
  }
  const profile = { exam_track: 'goethe_b1', current_level: 'B1.1' };
  const locked = dashboardPlan(learner({ profile }));
  assert.equal(locked.kind, 'exam');
  // 2026-12-25: the way on is a task that really opens. Goethe B1 and DTZ practise with
  // the B1 letters in telc style, and the line says that their exam is different.
  assert.equal(locked.href, '/schreiben/goethe-b1');
  assert.match(locked.detail, /telc style\. The format of your exam is different/);
  assert.deepEqual(locked.secondary, { href: '/pruefung/goethe-b1/', cta: 'Explore the exam', fullLoad: true });
  assert.doesNotMatch(JSON.stringify(locked), /modelltest/, 'a locked practice test is not offered anywhere');
  const open = learner({ profile: { ...profile, subscription_tier: 'premium' } });
  assert.equal(dashboardPlan(open).href, '/modelltest/goethe-b1');
  for (const examActivity of [true, null]) {
    const action = dashboardPlan({ ...open, examActivity });
    assert.equal(action.href, '/modelltest/goethe-b1');
    assert.equal(action.secondary.href, '/pruefung/goethe-b1/');
    assert.doesNotMatch(action.detail, /Try a short/, 'an unknown or a finished test is not called the first one');
  }
});

test('the exam learner gets the next writing task, on every exam that has one, and never a locked test', () => {
  for (const track of EXAM_TRACKS) {
    const profile = { exam_track: track.key, current_level: track.sublevels[0].toUpperCase() };
    for (const examActivity of [false, true, null]) {
      const locked = dashboardPlan(learner({ profile, examActivity, writingTask: 'task-7' }));
      assert.equal(locked.kind, 'exam', track.key);
      assert.doesNotMatch(locked.href, /^\/(pruefung|modelltest)\//, `${track.key}: neither the public exam page nor a locked test`);
      assert.equal(locked.secondary.href, `/pruefung/${track.slug}/`);
      assert.equal(locked.href, `/schreiben/${track.slug}?task=task-7`);
      assert.equal(locked.cta, 'Open your next writing task');
      assert.equal(/telc style/.test(locked.detail), !track.hasWriting, `${track.key}: borrowed letters are named, own ones are not`);
      const open = dashboardPlan(learner({ profile: { ...profile, subscription_tier: 'premium' }, examActivity, writingTask: null }));
      if (open.kind !== 'exam') continue;
      assert.equal(open.href, track.hasWriting ? `/schreiben/${track.slug}` : `/modelltest/${track.slug}`);
      assert.equal(open.secondary.href, track.hasWriting ? `/modelltest/${track.slug}` : `/pruefung/${track.slug}/`);
    }
  }
});

test('the day after the free lesson the due cards come first and the course second, with the real count', () => {
  const args = learner({ lessonActivity: true, doneIds: done('a1.1', 1) });
  const action = dashboardPlan({ ...args, reviewDue: 25 });
  assert.equal(action.kind, 'review');
  assert.equal(action.href, '/course/a1.1/review');
  assert.equal(action.cta, 'Review lesson 1 · 25 cards, about 4 min');
  assert.deepEqual(action.secondary, { href: '/courses/a1-1/', cta: 'See the full A1.1 course', fullLoad: true });
  assert.match(action.detail, /free/); assert.match(action.detail, /paid A1\.1 course/);
  assert.equal(dashboardPlan({ ...args, reviewDue: 1 }).cta, 'Review lesson 1 · 1 card, about 1 min');
  assert.equal(dashboardPlan({ ...args, reviewDue: 60 }).cta, 'Review lesson 1 · 60 cards, about 10 min');
  for (const reviewDue of [0, undefined]) assert.equal(dashboardPlan({ ...args, reviewDue }).kind, 'offer');
  assert.equal(dashboardPlan({ ...args, doneIds: done('a1.1', 5), reviewDue: 9 }).cta, 'Review your lessons · 9 cards, about 2 min',
    'more than one finished lesson is not called lesson 1');
});

test('due cards never take the next lesson from somebody who can open it', () => {
  for (const args of [learner({ lessonActivity: true, reviewDue: 25 }),
    learner({ purchases: [bought('course_a1_1')], lessonActivity: true, doneIds: done('a1.1', 1), reviewDue: 25 })]) {
    assert.equal(dashboardPlan(args).kind, 'course');
  }
});

test('the next course is named from lesson 10, to owners only, and only when it is on sale and not theirs', () => {
  const own = learner({ purchases: [bought('course_a1_1')] });
  const line = (args, nodes, level = 'a1.1') => nextCourseLine({ level, doneIds: nodes && done(level, nodes), hasFullCourse: args.hasFullCourse });
  const tenth = path('a1.1').findIndex((n) => n.kind === 'lektion' && n.nr === 10) + 1;
  assert.equal(line(own, tenth - 1), null);
  assert.deepEqual(line(own, tenth), { level: 'a1.2', code: 'A1.2', href: '/courses/a1-2/' });
  assert.equal(line(own, null), null, 'unread progress names nothing');
  assert.equal(line(learner(), tenth), null, 'somebody without the course sees the course itself');
  assert.equal(line(learner({ purchases: [bought('course_a1_1'), bought('course_a1_2')] }), tenth), null);
  assert.equal(line(learner({ purchases: [bought('course_a1_2')] }), tenth, 'a1.2').level, 'a2.1');
});

test('what the next course holds is counted from the course', () => {
  assert.equal(courseInside('a1.2'), '12 lessons, 4 checkpoints and a final test. The course stays yours. AI Practice is included for 90 days.');
  assert.equal(courseInside('a1.2', true), '12 Lektionen, 4 Zwischentests und ein Abschlusstest. Der Kurs bleibt Ihnen. AI Practice ist 90 Tage enthalten.');
  assert.equal(courseInside('b2.1'), null);
});

test('the next writing task is the first one not sent, else the one sent longest ago', () => {
  const tasks = ['a', 'b', 'c'].map((taskKey) => ({ taskKey }));
  const sent = (...rows) => rows.map(([task_key, day]) => ({ task_key, created_at: `2026-12-${day}T10:00:00Z` }));
  assert.equal(nextWritingTaskKey(tasks, []), 'a');
  assert.equal(nextWritingTaskKey(tasks, sent(['a', '10'])), 'b');
  assert.equal(nextWritingTaskKey(tasks, sent(['b', '10'], ['a', '11'])), 'c');
  assert.equal(nextWritingTaskKey(tasks, sent(['a', '10'], ['b', '11'], ['c', '12'], ['a', '13'])), 'b');
  assert.equal(nextWritingTaskKey([], []), null);
  for (const track of EXAM_TRACKS) assert.equal(writingTasksForExam(track.key).length > 0, track.hasWriting, track.key);
});

test('the language changes the words of the next step, never the step, its address or its second link', () => {
  const german = sayIn('de');
  const cases = {
    'new learner': [learner(), 'A1.1 starten · Lektion 1'],
    'knows some German': [learner({ startingPoint: 'some' }), 'Mein Niveau finden'],
    'after the free lesson': [learner({ lessonActivity: true, doneIds: done('a1.1', 1) }), 'Den ganzen Kurs A1.1 ansehen'],
    'one card due': [learner({ lessonActivity: true, doneIds: done('a1.1', 1), reviewDue: 1 }), null],
    buyer: [learner({ purchases: [bought('course_a1_2')] }), 'A1.2 starten · Lektion 1'],
    'progress not loaded': [learner({ purchases: [bought('course_a1_1')], doneIds: null }), 'Kurs öffnen'],
    exam: [learner({ profile: { current_level: 'B1.1', exam_track: 'telc_b1' } }), null],
  };
  for (const [name, [args, cta]] of Object.entries(cases)) {
    const english = dashboardPlan(args);
    assert.deepEqual(dashboardPlan({ ...args, say: sayIn('en') }), english, `${name}: English is the default`);
    const plan = dashboardPlan({ ...args, say: german });
    assert.notEqual(plan.cta, english.cta, name);
    if (cta) assert.equal(plan.cta, cta, name);
    const facts = ({ kind, href, level, fullLoad, secondary }) => ({ kind, href, level, fullLoad, second: secondary && [secondary.href, secondary.fullLoad] });
    assert.deepEqual(facts(plan), facts(english), name);
  }
});
