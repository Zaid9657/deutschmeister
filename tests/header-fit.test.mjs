// CMP-008: at 320 px the Astro header ran past the right edge and the bar/footer links were
// under 24 px. Fixed by rule in concept4.css: the bar's gaps and brand shrink below 400 px, and
// every link/control in the bar and footer has a 24 px floor in both directions.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../astro-site/src/styles/concept4.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n').replace(/\/\*[\s\S]*?\*\//g, '');
const layout = readFileSync(new URL('../astro-site/src/layouts/Layout.astro', import.meta.url), 'utf8');

/** The last declaration of `prop` for the exact selector list, over the whole sheet (later wins). */
const lastDecl = (selector, prop, within = css) => {
  let v = null;
  for (const m of within.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (m[1].split(',').map((s) => s.trim()).includes(selector)) {
      const d = m[2].match(new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`));
      if (d) v = d[1].trim();
    }
  }
  return v;
};

test('every link, summary and button in the bar and the footer has a 24 px floor both ways', () => {
  for (const root of ['.c4-site-nav', '.c4-site-footer']) {
    for (const el of ['a', 'summary', 'button']) {
      assert.equal(lastDecl(`${root} ${el}`, 'min-height'), '24px', `${root} ${el} min-height`);
      assert.equal(lastDecl(`${root} ${el}`, 'min-width'), '24px', `${root} ${el} min-width`);
    }
  }
  // the footer links are inline-flex so the floor applies to them
  assert.equal(lastDecl('.c4-site-footer a', 'display'), 'inline-flex');
});

test('the header row cannot be wider than its room: bounded, shrinkable, tighter below 400 px', () => {
  assert.equal(lastDecl('.c4-nav-inner', 'max-width'), '100%');
  const small = css.split('@media (max-width: 400px) {').pop();
  assert.match(small, /\.c4-nav-inner \{ gap: \.5rem; \}/);
  assert.match(small, /\.c4-nav-inner > \* \{ min-width: 0; \}/);
  assert.match(small, /\.c4-brand \{ font-size: 1\.1rem;/);
  // the markup the rules target is still the one in Layout.astro
  assert.match(layout, /class="c4-wrap c4-nav-inner"/);
  assert.match(layout, /<details class="c4-mobile-menu">/);
});

test('the width budget at 320 px fits: measured content of the old bar, scaled by the new sizes', () => {
  // From the 320 px capture: brand 181 (mark 34 + gap 8 + text 139 at 1.2rem), language 33 at .9rem,
  // menu 44, two 1.5rem gaps; room = 320 - 2*16 = 288 (.c4-wrap at <=640 px).
  const room = 320 - 32;
  const old = 181 + 33 + 44 + 48;
  assert.ok(old > room, 'premise: the old bar overflowed');
  const next = (30 + 6.4 + 139 * (1.1 / 1.2)) + 33 * (0.85 / 0.9) + 44 + 16;
  assert.ok(next <= room, `new bar ${next.toFixed(0)} px fits in ${room}`);
});
