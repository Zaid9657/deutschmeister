import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { courseLibrary, courseDestination, focusedPlace } from '../src/lib/courseLibrary.js';
import { ALL_LEVELS, productKeyForLevel } from '../src/data/pricing.js';
import { courseGuide } from '../src/data/courseGuide.js';
import { fullCourseReason } from '../src/lib/levelEntitlement.js';
import { readDashboardLevel, selectDashboardLevel } from '../src/lib/dashboardSelection.js';

const profile = { current_level: 'A1.1', created_at: '2026-12-19T00:00:00Z' };
const order = (level, status = 'active') => ({
  product_key: productKeyForLevel(level), created_at: '2026-12-20T00:00:00Z', status,
});
const library = (purchases = [], selected, courseSeat = false) => courseLibrary({
  purchases, selected, courseSeat, profile,
  hasFullCourse: level => courseSeat || Boolean(fullCourseReason({ purchases, profile }, level)),
});

test('each public scene has a distinct image, phrase and translation', () => {
  assert.deepEqual(Object.keys(courseGuide), ALL_LEVELS);
  const items = Object.values(courseGuide);
  assert.equal(new Set(items.map(item => item.scene)).size, ALL_LEVELS.length);
  for (const { scene, alt, say, en } of items) {
    assert.ok(alt && say && en && say !== en);
    assert.ok(existsSync(new URL('../public/art/scenes/' + scene + '-800.webp', import.meta.url)));
  }
});

test('each individual course opens its own player, with no free first lesson mistaken for ownership', () => {
  assert.deepEqual(library().levels, []);
  for (const level of ALL_LEVELS) {
    const current = library([order(level)], 'b2.2');
    assert.equal(current.level, level);
    assert.deepEqual(current.levels, [level]);
    assert.equal(current.edition, !level.startsWith('a1.'));
    assert.equal(courseDestination(level), current.edition ? '/course/edition?level=' + level : '/course/' + level);
    assert.equal(library([order(level, 'refunded')], level).level, null);
  }
  assert.equal(courseDestination('a1.1?admin'), '/courses/');
});

test('a verified seat can select all levels without creating an order or using the single-purchase session', () => {
  for (const level of ALL_LEVELS) {
    const view = library([], level, true);
    assert.deepEqual(view.levels, ALL_LEVELS);
    assert.equal(view.level, level);
    assert.equal(view.edition, true);
    assert.equal(courseDestination(level, true), '/course/edition?focus=' + level);
    const root = '/learn/' + level.replace('.', '') + '/';
    assert.equal(focusedPlace(level, root + '03/intro'), root + '03/intro');
    assert.equal(focusedPlace(level, root + '01/../bad'), root + '00/plan');
    assert.equal(focusedPlace(level, null), root + '00/plan');
  }
  assert.equal(focusedPlace('b2.2', '/learn/a11/02/intro'), '/learn/b22/00/plan');
  assert.equal(focusedPlace('invalid', '/learn/a11/02/intro'), null);
});

test('selection follows the account and can never reopen a refunded course', () => {
  const values = new Map();
  const storage = { getItem: k => values.get(k) ?? null, setItem: (k,v) => values.set(k,v) };
  globalThis.window = { localStorage: storage, dispatchEvent() {} };
  globalThis.localStorage = storage;
  try {
    selectDashboardLevel('one', 'b2.1');
    assert.equal(readDashboardLevel('one'), 'b2.1');
    assert.equal(readDashboardLevel('two'), null);
    const orders = [order('a1.2'), order('b2.1')];
    assert.equal(library(orders, readDashboardLevel('one')).level, 'b2.1');
    orders[1].status = 'refunded';
    assert.equal(library(orders, readDashboardLevel('one')).level, 'a1.2');
    assert.equal(library([order('a1.2'), { ...order('b1.2'), created_at: '2026-12-21' }]).level, 'b1.2');
  } finally { delete globalThis.window; delete globalThis.localStorage; }
});
