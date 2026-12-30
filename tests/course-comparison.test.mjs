import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { SELLABLE_LEVELS } from '../src/data/pricing.js';

const read = (p) => readFileSync(new URL('../astro-site/src/' + p, import.meta.url), 'utf8');
const ladder = read('components/concept/Ladder.astro');

test('course prices are initially accessible without scripting, with an independent exam offer', () => {
  assert.match(ladder, /role="group" aria-label="Show course prices by level" hidden/);
  assert.match(ladder, /data-course-band=\{bandOf\(level\)\}>/);
  assert.match(ladder, /<CoursePrice level=\{level\} stacked pricing=\{pricing\} \/>/);
  assert.match(ladder, /<PurchaseDoor level=\{level\}/);
  assert.match(ladder, /<ProductDoor productKey=\{pack.key\}/);
  assert.doesNotMatch(ladder.split('<article class="exam')[1].split('</article>')[0], /data-course-band/);
  assert.match(read('pages/courses/index.astro'), /role="group" aria-label=\{band\}/);
});

test('each band shows its courses without replacing checkout elements, and All restores them', () => {
  const courses = SELLABLE_LEVELS.map(level => ({ dataset: { courseBand: level.split('.')[0].toUpperCase() } }));
  const buttons = ['A1', 'A2', 'B1', 'B2', ''].map(band => ({
    dataset: { band },
    setAttribute(name, value) { this[name] = value; },
    addEventListener(name, handler) { this[name] = handler; },
  }));
  const controls = { hidden: true };
  const root = {
    querySelector: selector => selector === '.filters' && controls,
    querySelectorAll: selector => ({ '[data-band]': buttons, '[data-course-band]': courses })[selector],
  };
  const script = ladder.split('<script>')[1].split('</script>')[0]
    .replace(/<HTML(?:Button)?Element>/g, '').replace(': HTMLButtonElement', '');
  vm.runInNewContext(script, { document: { querySelectorAll: () => [root] } });
  assert.equal(controls.hidden, false);
  assert.equal(buttons[0]['aria-pressed'], 'true');
  for (const button of buttons) {
    button.click();
    assert.deepEqual(buttons.filter(item => item['aria-pressed'] === 'true'), [button]);
    assert.deepEqual(courses.filter(course => !course.hidden),
      courses.filter(course => !button.dataset.band || course.dataset.courseBand === button.dataset.band));
  }
});
