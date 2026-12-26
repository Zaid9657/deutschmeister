import { test } from 'node:test';
import assert from 'node:assert/strict';
import { livePage } from './helpers/liveHooks.mjs';

async function desk(values = {}) {
  const selected = [];
  const props = {
    lang: 'ar', level: 'b1.2', hash: '#/learn/b12/00/plan', places: {}, userId: 'demo', back: '/dashboard?level=b1.2&ui=ar',
    ...values,
  };
  const page = await livePage('src/components/course/EditionDesk.jsx', {
    '../../lib/dashboardSelection.js': { selectDashboardLevel: (...args) => selected.push(args) },
  }, { props });
  page.render();
  const links = () => page.nodes(n => n.type === 'a').map(n => n.props.href);
  return { selected, page, links, props };
}

test('edition plan returns to the account bookmark and offers only finished units for review', async () => {
  const { selected, page, links } = await desk({
    places: { recent: '/learn/b12/03/b', 'pilot-recap-b12-01': '1', 'pilot-recap-b12-02b': '1',
      'pilot-recap-b12-08': '0', 'pilot-recap-a21-02': '1', 'pilot-recap-b12-99': '1' },
    saveLabel: 'جارٍ الحفظ…',
  });
  assert.deepEqual(links(), [
    '/dashboard?level=b1.2&ui=ar', '#/learn/b12/03/b', '#/learn/b12/00/plan', '/ar/#free-library',
    '#/learn/b12/01/a', '#/learn/b12/02/b',
  ]);
  assert.equal(page.nodes(n => n.props?.['data-course-frame'] === '')[0].props.dir, 'rtl');
  assert.match(page.text(), /مراجعة.*2 \/ 37/);
  assert.match(page.text(), /جارٍ الحفظ/);
  assert.deepEqual(selected, []);
});

test('combined player tracks a level change with no invented completion or cross-course resume', async () => {
  const { selected, page, links, props } = await desk({ lang: 'en', level: '', hash: '', places: { recent: '/learn/b12/01/a' } });
  assert.deepEqual(selected, [['demo', 'b1.2']]);
  assert.match(page.text(), /Das sehe ich anders/);
  assert.ok(links().includes('/#free-library'));
  assert.equal(page.nodes(n => n.type === 'details').length, 0);
  props.hash = '#/learn/b22/00/plan';
  page.render();
  assert.ok(links().includes('#/learn/b22/00/plan'));
  assert.ok(!links().includes('#/learn/b12/01/a'));
  assert.equal(selected.length, 1, 'browsing another plan does not move the saved place');
  props.hash = '#/learn/b22/01/a';
  page.render();
  assert.deepEqual(selected[1], ['demo', 'b2.2']);
});

test('unknown and mismatched places do not create a link or a progress claim', async () => {
  for (const recent of ['https://example.invalid', '/learn/b12/00/plan', '/learn/a21/01/a', '/learn/b12/20/a']) {
    const { links, page } = await desk({ places: { recent }, lang: 'en' });
    assert.equal(links().length, 3);
    assert.doesNotMatch(page.text(), /Resume|Review/);
  }
});
