import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dashboardCourseLevel, dashboardPlan } from '../src/lib/dashboardPlan.js';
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
