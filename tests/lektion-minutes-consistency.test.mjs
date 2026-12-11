// The course home showed Lektion 1 as "≈30–65 min" while the welcome panel said
// "about 30–70 min each". Both come from lektionMinutesEstimate (a11.meta.js): the
// path shows one Lektion's range, the welcome panel the range ACROSS Lektionen.
// The panel must say so instead of "each", so the two can never read as a contradiction.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { lektionMinutesEstimate, courseMinutesEstimate } from '../src/data/curricula/meta.js';
import { CURRICULA } from '../src/data/curricula/index.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');

test('every Lektion range sits inside the course-wide range the welcome panel states', () => {
  const curriculum = CURRICULA['a1.1'];
  const course = courseMinutesEstimate(curriculum);
  for (const l of curriculum.lektionen) {
    const e = lektionMinutesEstimate(l);
    assert.ok(e.lo >= course.lo && e.hi <= course.hi, `${l.id}: ${e.lo}–${e.hi} inside ${course.lo}–${course.hi}`);
  }
  const ranges = curriculum.lektionen.map(lektionMinutesEstimate);
  assert.equal(course.lo, Math.min(...ranges.map((r) => r.lo)));
  assert.equal(course.hi, Math.max(...ranges.map((r) => r.hi)));
});

test('the welcome panel words the course-wide range as depending on the Lektion, never "each"', () => {
  const src = read('src/components/course/CourseWelcome.jsx');
  assert.ok(!/min each/.test(src) && !/pro Lektion \(geschätzt\)/.test(src) && !/minutes per Lektion/.test(src), 'no wording that gives every Lektion the whole range');
  assert.match(src, /depending on the Lektion/);
  assert.match(src, /je nach Lektion/i);
  assert.match(src, /how\.minutesEstimate\.lo/, 'the numbers are derived, not typed');
});
