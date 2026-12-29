import test from 'node:test';
import assert from 'node:assert/strict';
import { activityHref, dateKey, editionItems, localDay, monthGrid, moveDay, nextStudyDate, roomHref, roomNavigation, studyDay, validPlans } from '../src/lib/course/room.js';
import { curriculumFor } from '../src/data/curricula/index.js';
import { outlines } from '../src/data/courseOutlines.js';
import { ALL_LEVELS } from '../src/data/pricing.js';

test('calendar uses local calendar dates, validates plans against the current course and crosses months', () => {
  for (const date of ['2026-03-29', '2026-10-25','2028-02-29','2026-12-31']) {
    assert.equal(dateKey(localDay(date)), date);
    assert.equal(moveDay(moveDay(date, 1), -1), date);
    const grid = monthGrid(date);
    assert.equal(grid.length % 7, 0);
    assert.equal(localDay(grid[0]).getDay(), 1);
    assert.equal(localDay(grid.at(-1)).getDay(), 0);
    assert.equal(grid.filter(d => d === date).length, 1);
  }
  for (const invalid of ['9999-12-31', '1000-01-01', '2025-02-29', '2026-02-30', null]) assert.equal(studyDay(invalid), false);
  assert.ok(studyDay('2028-02-29'));
  assert.equal(moveDay('2028-01-31', 0, 1), '2028-02-29');
  assert.equal(moveDay('2026-12-31', 1), '2027-01-01');
  assert.deepEqual(validPlans({ '2026-02-29': 'x', '2026-02-28': 'x', bad: 2, '2026-03-01': '/other' }, [{ id: 'x' }]), { '2026-02-28': 'x' });
});

test('the tab and its day survive a player roundtrip without accepting arbitrary destinations', () => {
  let query = new URLSearchParams('focus=a1.2&ui=ar&from=placement');
  const nav = () => roomNavigation(query, next => { query = next; });
  assert.equal(nav().tab, 'lessons');
  nav().change({ tab: 'calendar' });
  nav().change({ day: '2027-01-03' });
  assert.equal(query.get('from'), 'placement');
  const target = activityHref('/course/edition?focus=a1.2&ui=ar#/learn/a12/04/a', nav().tab, nav().day);
  assert.equal(target, '/course/edition?focus=a1.2&ui=ar&via=calendar&day=2027-01-03#/learn/a12/04/a');
  assert.equal(roomHref('a1.2', 'combined', 'calendar', 'ar', new URL(target,'https://example.invalid').searchParams),
    '/course/edition?focus=a1.2&tab=calendar&ui=ar&day=2027-01-03');
  assert.equal(roomHref('b2.2', 'edition', 'map', 'en', new URLSearchParams('stop=04B')), '/course/edition?level=b2.2&tab=map&stop=04B');
  assert.equal(roomHref('a1.1', 'guided', '/other', 'ar', new URLSearchParams('stop=//x&day=2024-02-31')), '/course/a1.1?tab=lessons&ui=ar');
});

test('only actual recap marks count, all eight edition inventories have one route per unit', () => {
  const links = new Set();
  for (const level of ALL_LEVELS) {
    const titles = outlines[level]?.lessons ?? curriculumFor(level).lektionen.map(l => l.title);
    const slug = level.replace('.', '');
    const mark = 'pilot-recap-' + slug + '-';
    const saved = { [mark + '01']: '1', [mark + '02']: 1, [mark + '01z']: '1', recent: '/learn/' + slug + '/05/a' };
    const items = editionItems(level, titles, saved, '/course/edition?focus=' + level);
    assert.equal(items.length, outlines[level]?.units ?? 12);
    assert.deepEqual(items.filter(x => x.done).map(x => x.id), ['01A']);
    assert.equal(items.find(x => x.state === 'current').id, '05A');
    assert.ok(items.every(x => x.href.endsWith('/' + slug + '/' + x.chapter + '/' + x.id.at(-1).toLowerCase())));
    for (const item of items) links.add(item.href);
    const complete = Object.fromEntries(items.map(x => [mark + x.chapter + (x.id.endsWith('A') ? '' : x.id.at(-1).toLowerCase()), '1']));
    assert.ok(editionItems(level, titles, complete, '').every(x => x.state === 'done'));
    assert.equal(editionItems(level, titles, { ...saved, recent: '/learn/' + slug + '/05/z' }, '').some(x => x.resume), false);
  }
  assert.equal(links.size, 219);
});

test('the summary uses actual study dates, handles empty plans, and never promotes yesterday', () => {
  const today = '2027-01-02';
  const plans = { '2027-01-07': '03', '2027-01-04': '02', '2026-12-31': '01' };
  assert.equal(nextStudyDate(plans, null, today), '2027-01-04');
  assert.equal(nextStudyDate(plans, '2027-01-03', today), '2027-01-03');
  assert.equal(nextStudyDate({ ...plans, [today]: '01' }, today, today), today);
  assert.equal(nextStudyDate({}, null, today), null);
  assert.equal(nextStudyDate({}, '2026-12-31', today), null);
  assert.equal(nextStudyDate(plans, '2027-02-29', '2027-02-01'), null);
});
