// The desktop pricing hero photo is absolutely positioned beside a grid text column.
// It must never reach into that column: at width 43% it covered the start of the
// headline "Pay once for your next course." on every desktop width (found 2026-12-11).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../astro-site/src/styles/concept4.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const rule = (selector) => {
  const at = css.indexOf(`\n${selector} {`);
  assert.notEqual(at, -1, `rule not found: ${selector}`);
  return css.slice(at, css.indexOf('}', at));
};
const REM = 16;
// "calc(29% + 3rem)" | "43%" | "-4rem" -> px for a given container width
const px = (value, container) => {
  const v = value.trim();
  const calc = /^calc\(([\d.]+)% ([+-]) ([\d.]+)rem\)$/.exec(v);
  if (calc) return (Number(calc[1]) / 100) * container + (calc[2] === '+' ? 1 : -1) * Number(calc[3]) * REM;
  if (/^-?[\d.]+%$/.test(v)) return (parseFloat(v) / 100) * container;
  if (/^-?[\d.]+rem$/.test(v)) return parseFloat(v) * REM;
  throw new Error(`unsupported length: ${v}`);
};
const prop = (block, name) => new RegExp(`[{;]\\s*${name}:\\s*([^;]+);`).exec(block)?.[1];

test('pricing hero: the photo ends before the text column begins, at every desktop width', () => {
  const hero = rule('.c4-pricing-hero');
  const img = rule('.c4-pricing-hero > img');
  const firstColumn = /grid-template-columns:\s*([\d.]+%)/.exec(hero)?.[1];
  assert.ok(firstColumn, 'the hero grid states its first column as a percentage');
  for (const container of [700, 944, 1200, 1280]) {
    const textStarts = px(firstColumn, container);
    const photoEnds = px(prop(img, 'left'), container) + px(prop(img, 'width'), container);
    assert.ok(photoEnds <= textStarts, `container ${container}px: photo ends at ${photoEnds}px, text starts at ${textStarts}px`);
  }
});
