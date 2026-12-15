// WALK-003: the speaking minutes select and the writing textarea have accessible names.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('speaking minutes select is tied to its Duration label', () => {
  const src = read('src/pages/SpeakingPage.jsx');
  assert.match(src, /<label htmlFor="speaking-minutes"[^>]*>Duration<\/label>/);
  assert.match(src, /<select[^>]*\bid="speaking-minutes"/);
});

test('writing textarea has an aria-label', () => {
  const src = read('src/pages/SchreibenPage.jsx');
  assert.match(src, /<textarea[^>]*\baria-label="[^"]+"/);
});
