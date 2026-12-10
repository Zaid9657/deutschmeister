// WALK-001: the trial sentence must wrap on phones, never be clipped with an ellipsis.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('the trial banner message is not truncated', () => {
  const src = read('src/components/TrialBanner.jsx');
  assert.doesNotMatch(src, /className="[^"]*\btruncate\b[^"]*">\{message\}/);
  assert.match(src, /<span[^>]*>\{message\}<\/span>/);
});
