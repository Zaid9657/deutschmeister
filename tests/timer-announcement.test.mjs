import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { timerAnnouncement as a } from '../src/pages/Modelltest/timerAnnouncement.js';

test('announces the 5 min and 1 min marks and time-up once, nothing else', () => {
  const total = 1800;
  const heard = [];
  let prev = null;
  for (let s = total; s >= 0; s--) { const k = a(prev, s, total); if (k) heard.push(`${s}:${k}`); prev = s; }
  assert.deepEqual(heard, ['300:five', '60:one', '0:up']);
});

test('a skipped second still announces the mark; resume at zero says time-up; no repeat', () => {
  assert.equal(a(301, 299, 1800), 'five');
  assert.equal(a(null, 0, 1800), 'up');
  assert.equal(a(null, 120, 1800), null);
  assert.equal(a(0, 0, 1800), null);
});

test('a short section has no 5 min mark and a 60 s section has no 1 min mark', () => {
  assert.equal(a(301, 300, 300), null);
  assert.equal(a(61, 60, 600), 'one');
  assert.equal(a(61, 60, 60), null);
});

test('the per-second chip no longer carries aria-live', () => {
  const src = readFileSync(new URL('../src/pages/Modelltest/ModelltestRun.jsx', import.meta.url), 'utf8');
  assert.ok(!/aria-live=\{low/.test(src));
  assert.match(src, /role="status"/);
  assert.match(src, /role="alert"/);
});
