// CMP-001: a signed-out visitor on a B-level practice test is told the true way in (a free
// account; the trial opens this test), never sold a course that cannot be bought.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TRIAL_DAYS } from '../src/data/marketing.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('the exam trial lock copy names the test, derives the trial days, shows no price', async () => {
  const { examTrialLockCopy } = await import('../src/lib/examTrialLock.js');
  for (const lang of ['en', 'de']) {
    const c = examTrialLockCopy('telc Deutsch B1', lang);
    const all = Object.values(c).join(' ');
    assert.equal(c.title, 'telc Deutsch B1');
    assert.ok(all.includes(String(TRIAL_DAYS)), `${lang}: trial days derived`);
    assert.doesNotMatch(all, /€|\$|\d+[.,]\d{2}/, `${lang}: no price`);
    assert.doesNotMatch(all, /Coming next|Bald verfügbar|B1\.2/);
  }
  assert.match(examTrialLockCopy('x', 'de').body, /Legen Sie|bestätigen Sie/);
  assert.doesNotMatch(examTrialLockCopy('x', 'de').body, /\bdu\b|\bdein/i);
});

test('the guard shows that card only where a trial opens the test, otherwise today\'s card', () => {
  const guard = read('src/components/ExamSubscriptionGuard.jsx');
  assert.match(guard, /if \(!user\) \{[\s\S]*?trialOpensMock\(examSlug, true\)[\s\S]*?examTrack=/);
  assert.match(guard, /<LockedContentOverlay level=\{resolved\?\.gateLevel\} \/>/);
});

test('the overlay with an exam track renders the trial card and no course price', () => {
  const src = read('src/components/LockedContentOverlay.jsx');
  assert.match(src, /examTrack/);
  assert.match(src, /examTrialLockCopy/);
  const branch = src.match(/if \(examTrack\) \{[\s\S]*?\r?\n {2}\}\r?\n/)?.[0] ?? '';
  assert.ok(branch.length > 0, 'an examTrack branch exists');
  assert.doesNotMatch(branch, /CoursePrice|CourseBuyAction/);
});
