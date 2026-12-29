import test from 'node:test';
import assert from 'node:assert/strict';
import { startPage, STATES } from './helpers/startPage.mjs';
import { arabicTranslator } from './helpers/arabicUi.mjs';
import { outlines } from '../src/data/courseOutlines.js';

const skills = page => page.nodes(n => n.props?.['data-dashboard-skill']);
const destination = n => n.props.href || n.props.to;

test('member desk keeps a single next action and six skills in both reading directions', async () => {
  const translate = arabicTranslator('/dashboard');
  for (const lang of ['ar', 'en']) {
    const page = await startPage(STATES['buyer of A1.1, lesson 2'], lang);
    assert.deepEqual(page.nodes(n => n.type === 'h1').map(n => page.text(n)), ['Welcome back, Lina']);
    assert.deepEqual(page.nodes(n => n.props?.['data-dashboard-action']).map(destination), ['/course/a1.1/l/2']);
    const labels = skills(page).map(n => page.text(n));
    assert.deepEqual(labels, ['Grammar', 'Vocabulary', 'Listening', 'Reading', 'Speaking', 'Writing']);
    if (lang === 'ar') for (const label of labels) assert.match(translate(label), /\p{Script=Arabic}/u);
    assert.equal(skills(page)[0].props.href, '/grammar/a1.1/', 'grammar loads the static page');
  }
});

test('switching owned courses updates all level-specific shortcuts without opening another course', async () => {
  const page = await startPage(STATES['two courses'], 'en');
  const change = page.nodes(n => n.props?.['aria-controls'] === 'my-course')[0];
  assert.equal(change.props.value, 'b1.2');
  assert.equal(skills(page)[1].props.to, '/level/b1.2?tab=vocabulary');
  change.props.onChange({ target: { value: 'a1.1' } });
  for (let i = 0; i < 5; i++) await page.settle();
  assert.deepEqual(skills(page).map(destination), [
    '/grammar/a1.1/', '/level/a1.1?tab=vocabulary', '/listening/a1.1', '/reading/a1.1', '/speaking/?level=a1.1', '/schreiben/start-deutsch-1',
  ]);
  assert.deepEqual(skills(await startPage(STATES['account not checked'], 'en')), []);
});

test('the edition progress meter shows only the count returned for that course', async () => {
  const meters = page => page.nodes(n => n.props?.role === 'progressbar' && n.props['aria-labelledby'] === 'units-done');
  const page = await startPage(STATES['buyer of B1.2 with a place'], 'en');
  assert.deepEqual(meters(page).map(n => [n.props['aria-valuenow'], n.props['aria-valuemax']]), [[1, outlines['b1.2'].units]]);
  assert.deepEqual(meters(await startPage(STATES['buyer of B1.2, place not loaded'], 'en')), []);
});
