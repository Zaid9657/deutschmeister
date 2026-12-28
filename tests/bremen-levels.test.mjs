import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { ALL_LEVELS, coursePriceLine, currentPrice, LAUNCH_ENDS_AT, regularPrice, PRICE_TAX_NOTE } from '../src/data/pricing.js';
import { courseGuide } from '../src/data/courseGuide.js';
import { levelToSlug } from '../astro-site/src/data/courseContents.js';
import { renderCoursePrice } from '../astro-site/src/lib/coursePriceDisplay.js';

const source = readFileSync(new URL('../astro-site/src/components/bremen/Levels.astro', import.meta.url), 'utf8');
const setup = source.split('---')[1].replace(/^import .*;$/gm, '');
const bands = vm.runInNewContext(`${setup}\nbands`, { ALL_LEVELS });

test('the homepage groups every canonical course once, with a price, its terms and a real course link', () => {
  const grouped = Array.from(bands, band => Array.from(band.levels));
  assert.deepEqual(grouped.flat(), ALL_LEVELS);
  for (const { code, levels } of bands) {
    assert.equal(levels.length, 2);
    for (const level of levels) {
      assert.equal(level.split('.')[0], code);
      assert.equal(courseGuide[level].band, courseGuide[levels[0]].band);
      assert.ok(courseGuide[level].say && courseGuide[level].name);
      const href = source.match(/href=\{(`[^`]+`)\}/)[1];
      assert.equal(vm.runInNewContext(href, { level, levelToSlug }), `/courses/${level.replace('.', '-')}/`);
    }
  }
  assert.match(source, /<article data-course-cost>[\s\S]*<CoursePrice level=\{level\} compact \/>[\s\S]*data-price-until>[\s\S]*<\/article>/);
  assert.match(source, /\{PRICE_TAX_NOTE\}/);
  assert.doesNotMatch(source, /€|\b20\d\d\b/);
  assert.match(source, /<p lang="de" dir="ltr">\{courseGuide\[level\]\.say\}/);
  assert.match(source, /role="tablist"[^>]+hidden/);
  assert.doesNotMatch(source, /class="level-list"[^>]+hidden/);
});

test('Arabic course names, bands and launch terms match the shared data even across expiry', () => {
  const arabic = JSON.parse(readFileSync(new URL('../translations/courses.json', import.meta.url), 'utf8'));
  const deadline = Date.parse(LAUNCH_ENDS_AT);
  assert.match(arabic[PRICE_TAX_NOTE], /[ء-ي]/);
  const oldDocument = globalThis.document;
  try {
    globalThis.document = { createElement: () => ({}) };
    for (const level of ALL_LEVELS) {
      const { name, band } = courseGuide[level];
      for (const key of [name, band]) assert.match(arabic[key], /[ء-ي]/);
      const until = {};
      const node = {
        dataset: { priceLayout: 'compact' },
        closest: () => ({ querySelector: () => until }),
        replaceChildren(amount) { this.amount = amount.textContent; },
      };
      // build-arabic.mjs maps the launch line to the complete Arabic terms.
      renderCoursePrice(node, arabic[coursePriceLine(level, deadline)]);
      assert.equal(node.amount, '€' + currentPrice(level, deadline));
      assert.ok(until.textContent.includes('€' + regularPrice(level)));
      assert.match(until.textContent, /حتى/);
      renderCoursePrice(node, coursePriceLine(level, deadline + 1000, 'ar'));
      assert.ok(node.amount.includes('€' + regularPrice(level)));
      assert.equal(until.textContent, '');
    }
  } finally {
    if (oldDocument === undefined) delete globalThis.document;
    else globalThis.document = oldDocument;
  }
});

test('click and keyboard actions select one pair and keep focus on the active tab', () => {
  let focused;
  const panels = {};
  const tabs = Array.from(bands, ({ code }) => {
    panels['levels-' + code] = { setAttribute(key, value) { this[key] = value; } };
    return {
      id: 'tab-' + code,
      getAttribute: name => name === 'aria-controls' && 'levels-' + code,
      setAttribute(key, value) { this[key] = value; },
      addEventListener(key, handler) { this[key] = handler; },
      focus() { focused = this; },
    };
  });
  const controls = { hidden: true, querySelectorAll: () => tabs };
  const document = { querySelector: () => controls, getElementById: id => panels[id] };
  vm.runInNewContext(source.match(/<script>([\s\S]*?)<\/script>/)[1], { document });
  assert.equal(controls.hidden, false);
  const active = index => {
    assert.deepEqual(tabs.filter(tab => tab.tabIndex === 0), [tabs[index]]);
    assert.deepEqual(tabs.filter(tab => tab['aria-selected'] === 'true'), [tabs[index]]);
    const visible = Object.values(panels).filter(panel => !panel.hidden);
    assert.equal(visible.length, 1);
    assert.equal(visible[0]['aria-labelledby'], tabs[index].id);
  };
  active(0);
  tabs[1].click();
  active(1);
  for (const [from, key, to] of [[1,'End',3],[3,'ArrowRight',0],[0,'ArrowLeft',3],[3,'Home',0]]) {
    let caught = false;
    tabs[from].keydown({ key, preventDefault() { caught = true; } });
    assert.ok(caught);
    assert.equal(focused, tabs[to]);
    active(to);
  }
  tabs[0].keydown({ key:'Tab', preventDefault() { assert.fail('Tab must exit the switcher'); } });
});
