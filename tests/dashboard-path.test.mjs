import test from 'node:test';
import assert from 'node:assert/strict';
import { dashboardPath } from '../src/lib/dashboardPath.js';
import { curriculumFor, curriculumPath } from '../src/data/curricula/index.js';
import { readDashboardLevel, selectDashboardLevel } from '../src/lib/dashboardSelection.js';
import { EVENTS, sanitizeProps } from '../src/data/events.js';

for (const level of ['a1.1', 'a1.2']) {
  test(`${level} timeline counts only lessons and keeps every checkpoint in sequence`, () => {
    const nodes = curriculumPath(curriculumFor(level));
    const done = new Set();
    for (const node of nodes) {
      const path = dashboardPath(level, done, true);
      assert.equal(path.active.id, node.id);
      assert.equal(path.total, 12);
      assert.equal(path.completed, nodes.filter((n) => n.kind === 'lektion' && done.has(n.id)).length);
      assert.equal(path.visible.length, 3);
      assert.ok(path.visible.some((row) => row.current && row.href === path.active.href));
      assert.ok(path.visible.every((row) => !row.href || row.done || row.current));
      if (path.review) assert.ok(done.has(path.review.id) && path.review.kind === 'lektion');
      done.add(node.id);
    }
    const finished = dashboardPath(level, done, true);
    assert.equal(finished.completed, 12);
    assert.equal(finished.active, undefined);
    assert.equal(finished.review.nr, 12);
  });
}

test('free preview has one open lesson and no misleading links beyond it', () => {
  const empty = dashboardPath('a1.1', new Set(), false);
  assert.equal(empty.active.href, '/course/a1.1/l/1');
  const after = dashboardPath('a1.1', new Set([empty.active.id]), false);
  assert.equal(after.completed, 1);
  assert.equal(after.review.href, empty.active.href);
  assert.ok(after.active.locked);
  assert.equal(after.active.href, null);
  assert.deepEqual(after.visible.filter((row) => row.href).map((row) => row.number), [1]);
  assert.equal(dashboardPath('a1.1', null, true), null);
  assert.equal(dashboardPath('b1.1', new Set(), true), null);
  assert.match(dashboardPath('a2.1', new Set(), true).active.href, /^\/course\/a2\.1\//);
});

test('saved course choice is scoped to the learner and ignores invalid levels and blocked storage', () => {
  const data = new Map();
  const original = globalThis.window;
  try {
    globalThis.window = { localStorage: { setItem: (key, val) => data.set(key, val), getItem: (key) => data.get(key) }, dispatchEvent() {} };
    selectDashboardLevel('one', 'a1.2');
    assert.equal(readDashboardLevel('one'), 'a1.2');
    assert.equal(readDashboardLevel('two'), null);
    selectDashboardLevel('one', '/invalid');
    assert.equal(readDashboardLevel('one'), 'a1.2');
    selectDashboardLevel('one', null);
    assert.equal(readDashboardLevel('one'), null);
    Object.defineProperty(window, 'localStorage', { get: () => { throw new Error('disabled'); } });
    assert.doesNotThrow(() => selectDashboardLevel('one', 'a1.1'));
    assert.equal(readDashboardLevel('one'), null);
  } finally {
    if (original === undefined) delete globalThis.window;
    else globalThis.window = original;
  }
});

test('dashboard measurements use the shared funnel without learner text or identity', () => {
  assert.ok(EVENTS.dashboard_viewed.once);
  assert.equal(EVENTS.dashboard_action.once, false);
  assert.deepEqual(sanitizeProps({ surface: 'dashboard', choice: 'primary', level: 'a1.2', answer: 'Lina', user_id: 'private' }),
    { surface: 'dashboard', choice: 'primary', level: 'a1.2' });
});
