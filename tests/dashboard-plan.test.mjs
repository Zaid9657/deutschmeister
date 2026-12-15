import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dashboardCourseLevel, dashboardCourseLevels, dashboardPlan } from '../src/lib/dashboardPlan.js';
import { courseHomeFor } from '../src/lib/courseEntry.js';
import { courseAccessReason, fullCourseReason } from '../src/lib/levelEntitlement.js';
import { curriculumFor, curriculumPath } from '../src/data/curricula/index.js';
import { deriveCurrent } from '../src/services/currentPosition.js';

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
  assert.equal(locked.href, '/pruefung/goethe-b1/');
  assert.equal(locked.fullLoad, true);
  assert.equal(locked.secondary, null);
  const open = learner({ profile: { ...profile, subscription_tier: 'premium' } });
  assert.equal(dashboardPlan(open).href, '/modelltest/goethe-b1');
  for (const examActivity of [true, null]) {
    const action = dashboardPlan({ ...open, examActivity });
    assert.equal(action.href, '/pruefung/goethe-b1/');
    assert.equal(action.secondary.href, '/modelltest/goethe-b1');
  }
});

// DASH-002: a bundle covers several levels. The hero starts where the Kurs tab
// starts (courseHomeFor: the owned level at or above the placement) and moves
// on only when the progress reads show that level finished or later work begun.
const at = (level, kind, nr) => new Set(path(level).slice(0, path(level).findIndex((n) => n.kind === kind && n.nr === nr)).map((n) => n.id));
const levelOf = (href) => href.replace('/course/', '');

test('DASH-002: an all-access owner placed at A2.1 starts at A2.1, as the Kurs tab does', () => {
  for (const key of ['all_access', 'course_alle']) {
    const args = learner({ purchases: [bought(key)], profile: { current_level: 'A2.1' } });
    const entry = levelOf(courseHomeFor({ level: args.profile.current_level, hasLevelAccess: args.hasLevelAccess, purchases: args.purchases }));
    assert.equal(entry, 'a2.1');
    assert.equal(dashboardCourseLevels(args)[0], 'a2.1');
    assert.equal(dashboardCourseLevel(args), 'a2.1');
    const action = dashboardPlan({ ...args, doneByLevel: { 'a2.1': new Set(), 'a2.2': new Set() } });
    assert.equal(action.level, 'a2.1');
    assert.doesNotMatch(action.cta, /A1\.1/);
  }
});

test('DASH-002: a bundle owner who finished A1.1 continues A1.2 where they work', () => {
  const args = learner({ purchases: [bought('course_a1')] });
  assert.deepEqual(dashboardCourseLevels(args), ['a1.1', 'a1.2']);
  const finished = { 'a1.1': done('a1.1', path('a1.1').length), 'a1.2': at('a1.2', 'lektion', 6) };
  const action = dashboardPlan({ ...args, lessonActivity: true, doneByLevel: finished });
  assert.equal(dashboardCourseLevel({ ...args, doneByLevel: finished }), 'a1.2');
  assert.equal(action.kind, 'course');
  assert.equal(action.href, '/course/a1.2/l/6');
  // Skipped the A1.1 final test but works in A1.2: the work, not the test, decides.
  const skipped = { ...finished, 'a1.1': done('a1.1', path('a1.1').length - 1) };
  assert.equal(dashboardPlan({ ...args, lessonActivity: true, doneByLevel: skipped }).href, '/course/a1.2/l/6');
  // Finished A1.1, A1.2 not begun: the first unfinished owned level.
  const next = dashboardPlan({ ...args, lessonActivity: true, doneByLevel: { ...finished, 'a1.2': new Set() } });
  assert.equal(next.href, '/course/a1.2/l/1');
  // Still in A1.1: stays there.
  assert.equal(dashboardPlan({ ...args, lessonActivity: true, doneByLevel: { 'a1.1': done('a1.1', 3), 'a1.2': new Set() } }).level, 'a1.1');
  // A later level that could not be read never moves the learner: it stays at the entry.
  assert.equal(dashboardCourseLevel({ ...args, doneByLevel: { ...finished, 'a1.2': null } }), 'a1.1');
});

test('DASH-002: A1.1 bought after A1.2 and finished does not hold the hero on A1.1', () => {
  const args = learner({ purchases: [bought('course_a1_2'), { ...bought('course_a1_1'), created_at: '2026-12-05T10:00:00Z' }] });
  const doneByLevel = { 'a1.1': done('a1.1', path('a1.1').length), 'a1.2': new Set() };
  assert.equal(dashboardPlan({ ...args, lessonActivity: true, doneByLevel }).href, '/course/a1.2/l/1');
});

// DASH-007: the offer names where the learner really is. The free-lesson text
// stays for the learner who has just finished Lesson 1; price and target do not change.
test('DASH-007: the A1.1 offer text follows the learner’s real position', () => {
  const args = learner({ profile: { trial_end: '2026-12-08T00:00:00Z' }, lessonActivity: true });
  const first = dashboardPlan({ ...args, doneIds: done('a1.1', 1) });
  assert.equal(first.title, 'You introduced yourself');
  assert.match(first.detail, /Lesson 2 is part of the paid A1\.1 course/);
  const cases = [
    [at('a1.1', 'lektion', 6), /5 lessons/, /Lesson 6 is part of the paid A1\.1 course/],
    [done('a1.1', 3), /3 lessons/, /Checkpoint 1 is part of the paid A1\.1 course/],
    [done('a1.1', path('a1.1').length - 1), /12 lessons/, /final test is part of the paid A1\.1 course/],
  ];
  for (const [doneIds, title, detail] of cases) {
    const action = dashboardPlan({ ...args, doneIds });
    assert.equal(action.kind, 'offer');
    assert.match(action.title, title);
    assert.match(action.detail, detail);
    assert.doesNotMatch(`${action.title} ${action.detail}`, /introduced yourself|Lesson 2\b/);
    assert.equal(action.href, first.href, 'the same offer');
    assert.deepEqual(action.secondary, first.secondary);
  }
});

// Review round 2 (REVIEW-DASH2): the ladder starts at the LOWEST owned level at
// or above the placement, so work in a lower owned course is never skipped,
// whatever order the courses were bought in.
test('DASH-002 r2: a newer purchase of a higher level never skips unfinished work below it', () => {
  const singles = [bought('course_a1_1'), { ...bought('course_a1_2'), created_at: '2026-12-05T10:00:00Z' }];
  for (const profile of [{}, { current_level: 'A1.1' }]) {
    const args = learner({ purchases: singles, profile, lessonActivity: true });
    assert.deepEqual(dashboardCourseLevels(args), ['a1.1', 'a1.2']);
    const working = dashboardPlan({ ...args, doneByLevel: { 'a1.1': at('a1.1', 'lektion', 6), 'a1.2': new Set() } });
    assert.equal(working.href, '/course/a1.1/l/6', 'still in A1.1 Lesson 6');
    const fresh = dashboardPlan({ ...args, doneByLevel: { 'a1.1': new Set(), 'a1.2': new Set() } });
    assert.equal(fresh.href, '/course/a1.1/l/1', 'nothing begun: the lowest owned level');
  }
  const a2 = [bought('course_a1_1'), { ...bought('course_a2_1'), created_at: '2026-12-05T10:00:00Z' }];
  const args = learner({ purchases: a2, lessonActivity: true });
  assert.deepEqual(dashboardCourseLevels(args), ['a1.1', 'a2.1']);
  assert.equal(dashboardPlan({ ...args, doneByLevel: { 'a1.1': at('a1.1', 'lektion', 7), 'a2.1': new Set() } }).level, 'a1.1');
  // Placed above an owned level: that level is below the placement and stays out.
  const placed = learner({ purchases: [bought('course_a1')], profile: { current_level: 'A1.2' } });
  assert.deepEqual(dashboardCourseLevels(placed), ['a1.2']);
});

// Review round 2: a failed grammar read must not pick the course through the
// (unknown) grammar walk either.
test('DASH-005 r2: unread grammar progress never sends an unplaced learner to A1.1 Lesson 1', () => {
  const premium = { subscription_tier: 'premium', current_level: null };
  const unknown = learner({ profile: premium, progressUnknown: true, lessonActivity: true });
  assert.deepEqual(dashboardCourseLevels(unknown), ['a1.1'], 'A1.1 course work is still read');
  const action = dashboardPlan({ ...unknown, doneIds: new Set() });
  assert.equal(action.kind, 'unknown');
  assert.match(action.detail, /could not load your progress/);
  assert.notEqual(action.href, '/course/a1.1/l/1');
  // Real A1.1 course work is known: that course continues.
  assert.equal(dashboardPlan({ ...unknown, doneIds: done('a1.1', 3) }).href, '/course/a1.1/checkpoint/1');
  // Read OK, walk at B1.1: the B1.1 grammar guide, as before.
  const cur = deriveCurrent({}, 'B1.1');
  const known = dashboardPlan(learner({ profile: premium, cur, walkLevel: cur.level }));
  assert.equal(known.kind, 'grammar');
  assert.equal(known.href, `/grammar/b1.1/${cur.nextTopic.slug}/`);
});
