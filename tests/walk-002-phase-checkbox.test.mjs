// WALK-002: every 28-day plan checkbox is named by its task title and at least 24 px.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

for (const f of ['A11', 'A12', 'A21', 'A22']) {
  test(`${f} phase checkbox is named and >= 24 px`, () => {
    const src = read(`src/pages/${f}PhasePage.jsx`);
    const input = src.match(/<input[^>]*type="checkbox"[\s\S]*?\/>/)[0];
    assert.match(input, /aria-labelledby=\{`item-title-\$\{item\.id\}`\}/);
    assert.match(input, /className="w-6 h-6 /);
    assert.doesNotMatch(input, /w-5 h-5/);
    // both title variants (external <a>, internal <Link>) carry the id the box points at
    assert.equal((src.match(/id=\{`item-title-\$\{item\.id\}`\}/g) || []).length, 2);
  });
}
