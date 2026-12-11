// CMP-009: white on the sampled coral is 3.23:1: AA only for large text (24 px, or 18.66 px bold).
// The coral button is 19.2 px / weight 800 by default (large), but any context that shrinks it
// (the mobile menu panel set it to 16 px / 700) must switch to the ink pair, which is AA at any
// size. Ratios come from the token file; no colour is added.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { color } from '../src/data/design-tokens.js';

const css = readFileSync(new URL('../astro-site/src/styles/concept4.css', import.meta.url), 'utf8')
  .replace(/\r\n/g, '\n').replace(/\/\*[\s\S]*?\*\//g, '');
const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('contrast from the tokens: white on coral is large-text only; ink on coral and white on coral-accessible are AA', () => {
  assert.ok(ratio(color.white, color.coral) >= 3 && ratio(color.white, color.coral) < 4.5, ratio(color.white, color.coral).toFixed(2));
  assert.ok(ratio(color.ink, color.coral) >= 4.5, `ink on coral ${ratio(color.ink, color.coral).toFixed(2)}`);
  assert.ok(ratio(color.white, color.coralAccessible) >= 4.5);
});

test('the base coral button is large text (>= 18.66 px at weight >= 700), so white stays AA-large there', () => {
  const size = css.match(/\.c4-button-coral \{[^}]*font-size: ([\d.]+)rem/)[1] * 16;
  const weight = Number(css.match(/\.c4-button \{[^}]*font-weight: (\d+)/)[1]);
  assert.ok(size >= 18.66 && weight >= 700, `${size}px / ${weight}`);
});

test('every place a coral button is set below large text carries the ink pair', () => {
  const rule = css.match(/([^{}]+)\{\s*color: theme\('colors\.ink'\);\s*\}/g).find((r) => r.includes('.c4-button-coral'));
  const inked = rule.split('{')[0].split(',').map((s) => s.trim());
  // Where the CSS shrinks a button below 18.66 px AND the markup puts a coral button there:
  //  - the mobile menu panel (Layout.astro; `.c4-mobile-panel > a` is 16 px / 700),
  //  - the course cards, offers and the level close (compact controls).
  for (const container of ['.c4-mobile-panel', '.c4-course-card-body', '.c4-offer', '.c4-level-close']) {
    assert.ok(inked.some((s) => s.startsWith(container) && s.endsWith('.c4-button-coral')), `${container} .c4-button-coral is not inked`);
  }
  const layout = readFileSync(new URL('../astro-site/src/layouts/Layout.astro', import.meta.url), 'utf8');
  assert.match(layout, /<div class="c4-mobile-panel">[\s\S]*?<a [^>]*class="c4-button c4-button-coral"/, 'premise: the panel holds a coral button');
  assert.match(css, /\.c4-mobile-panel > a[^{]*\{[^}]*font-size: 1rem/, 'premise: the panel sets links to 16 px');
  // The header's own account buttons are small and must never be coral.
  assert.doesNotMatch(layout.match(/<div class="c4-nav-account">[\s\S]*?<\/div>/)[0], /c4-button-coral/);
  // Everywhere else a coral button keeps its own 19.2 px size: no rule shrinks .c4-button-coral itself.
  assert.doesNotMatch(css, /\.c4-button-coral\s*\{[^}]*font-size: (0|1(\.0\d*)?rem|\.\d)/, 'a base size below large text');
});
