// CMP-017 (check): the course home says "everything here is open" only to a learner who has the
// whole course. An expired-trial learner whose account is newer than the Lektion gate does not
// (the trial never opens the course), so payNotice is true and the sentence is not shown; an
// account older than the gate keeps A1.1 whole, so for it the sentence is true.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fullCourseReason } from '../src/lib/levelEntitlement.js';
import { LEKTION_GATE_FROM } from '../src/config/freeTier.js';

const DAY = 86400000;
const gate = Date.parse(LEKTION_GATE_FROM);
const expired = (createdMs) => ({
  profile: { created_at: new Date(createdMs).toISOString(), trial_started_at: new Date(Date.now() - 10 * DAY).toISOString(), trial_ends_at: new Date(Date.now() - 3 * DAY).toISOString() },
});

test('post-gate expired trial: no full course (the notice shows, the open sentence does not)', () => {
  assert.ok(!fullCourseReason(expired(gate + DAY), 'a1.1'));
});

test('pre-gate account keeps the whole A1.1, so "everything here is open" is true for it', () => {
  assert.equal(fullCourseReason(expired(gate - DAY), 'a1.1'), 'free');
});

test('both open-sentences are behind !payNotice, and payNotice is "free Lektion gate and no full course"', () => {
  const src = readFileSync(new URL('../src/pages/CurriculumHomePage.jsx', import.meta.url), 'utf8');
  assert.match(src, /const payNotice = freeNr > 0 && Boolean\(hasFullCourse\) && !hasFullCourse\(level\);/);
  assert.match(src, /\$\{payNotice \? '\.' : ' — everything here is open; start where you like\.'\}/);
  assert.match(src, /\$\{payNotice \? '' : ' Alle Schritte sind offen\. Wählen Sie Ihren Einstieg\.'\}/);
  assert.match(src, /\$\{payNotice \? 'Your progress saves' : 'Every Lektion is open for you and saves'\}/);
});
