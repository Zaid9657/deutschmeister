import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STATES, startPage } from './helpers/startPage.mjs';
import { arabicTranslator } from './helpers/arabicUi.mjs';
import { ALL_LEVELS } from '../src/data/pricing.js';

const destination = n => n.props.to || n.props.href;
const ar = arabicTranslator('/dashboard');
const by = (page, attr) => page.nodes(node => node.props?.[attr]);

test('each purchased course distinguishes the course guide, the map and the primary action in both languages', async () => {
  for (const level of ALL_LEVELS) {
    const name = level === 'a1.1' ? 'buyer of A1.1, lesson 2'
      : level === 'a1.2' ? 'buyer of A1.2, lesson 7' : 'buyer of ' + level.toUpperCase();
    for (const lang of ['en','ar']) {
      const page = await startPage(STATES[name], lang);
      const arabic = lang === 'ar';
      const guide = by(page, 'data-course-guide');
      const map = by(page, 'data-course-map');
      assert.equal(guide.length, 1, name);
      assert.equal(map.length, 1, name);
      const base = level.startsWith('a1.') ? '/course/' + level + '?' : '/course/edition?level=' + level + '&';
      assert.equal(destination(by(page, 'data-course-room')[0]), base + 'tab=lessons' + (arabic ? '&ui=ar' : ''));
      const expected = level.startsWith('a1.') ? '/course/' + level + '?tab=map' + (arabic ? '&ui=ar' : '')
        : '/course/edition?level=' + level + (arabic ? '&ui=ar' : '') + '#/learn/' + level.replace('.', '') + '/00/plan';
      assert.equal(destination(map[0]), expected);
      assert.equal(guide[0].props.href, (arabic ? '/ar' : '') + '/courses/' + level.replace('.', '-') + '/');
      assert.equal(ar(page.text(guide[0])), 'تفاصيل الدورة');
      assert.equal(ar(page.text(map[0])), 'خريطة الدورة');
      const primary = by(page, 'data-dashboard-action')[0];
      assert.ok(primary);
      assert.notEqual(destination(primary), expected);
      assert.notEqual(destination(primary), destination(guide[0]));
    }
  }
});

test('the free first lesson and a saved unit keep priority over browsing; no invented course before checks', async () => {
  const first = await startPage(STATES['new learner in the trial'], 'ar');
  assert.equal(destination(by(first,'data-dashboard-action')[0]), '/course/a1.1/l/1');
  assert.equal(destination(by(first,'data-course-room')[0]), '/course/a1.1?tab=lessons&ui=ar');
  assert.equal(destination(by(first,'data-course-map')[0]), '/course/a1.1?tab=map&ui=ar');
  assert.equal(destination(by(first,'data-course-guide')[0]), '/ar/courses/a1-1/');
  const saved = await startPage(STATES['buyer of B1.2 with a place'], 'en');
  const open = by(saved, 'data-dashboard-action')[0];
  assert.equal(destination(open), '/course/edition?level=b1.2');
  assert.match(saved.text(open), /02B/);
  for (const key of ['account not checked', 'new learner with some German', 'progress not loaded']) {
    const pending = await startPage(STATES[key], 'en');
    assert.equal(by(pending,'data-course-map').length, 0, key);
    assert.equal(by(pending,'data-course-guide').length, 0, key);
  }
});
