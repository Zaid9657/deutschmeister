// CMP-001: a signed-out visitor on a B-level practice test is told the true way in (a free
// account; the trial opens this test), never sold a course that cannot be bought.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TRIAL_DAYS } from '../src/data/marketing.js';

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

import { EXAM_TRACKS } from '../src/data/examTracks.js';
import { trialOpensMock, resolveModelltestGate } from '../src/data/modelltestGate.js';
import { courseForLevel } from '../src/data/pricing.js';

const COURSE_TEST_SLUGS = ['abschlusstest-a1-1', 'abschlusstest-a1-2', 'abschlusstest-a2-1', 'abschlusstest-a2-2'];
const everySlug = () => [...EXAM_TRACKS.filter((t) => t.hasMock).map((t) => t.slug), ...COURSE_TEST_SLUGS];

test('the trial card does not claim a trial is the only way in', async () => {
  const { examTrialLockCopy } = await import('../src/lib/examTrialLock.js');
  for (const lang of ['en', 'de']) {
    const c = examTrialLockCopy('x', lang);
    assert.match(c.note, lang === 'de' ? /Kauf/ : /purchase/);
  }
});

test('card kind: every test a trial opens shows the trial card', async () => {
  const { lockCardKind } = await import('../src/lib/examTrialLock.js');
  let n = 0;
  for (const slug of everySlug()) {
    if (trialOpensMock(slug, true)) { n += 1; assert.equal(lockCardKind({ slug }), 'trial', slug); }
  }
  assert.ok(n >= 4, 'the four B-level tracks');
});

test('card kind: no test of a coming-soon course is ever offered for sale', async () => {
  const { lockCardKind } = await import('../src/lib/examTrialLock.js');
  const seen = [];
  for (const slug of everySlug()) {
    const gate = resolveModelltestGate(slug);
    assert.ok(gate?.gateLevel, `${slug} resolves`);
    const course = courseForLevel(gate.gateLevel);
    const kind = lockCardKind({ slug });
    if (trialOpensMock(slug, true)) continue;
    if (course?.comingSoon) { seen.push(slug); assert.equal(kind, 'not-on-sale', slug); }
    else assert.equal(kind, 'offer', slug);
  }
  // the three the review measured must be in the class
  for (const s of ['goethe-a2', 'abschlusstest-a2-1', 'abschlusstest-a2-2']) assert.ok(seen.includes(s), s);
});

test('card kind: a course that is on sale keeps the offer', async () => {
  const { lockCardKind } = await import('../src/lib/examTrialLock.js');
  assert.equal(courseForLevel('a1.2').comingSoon, false);
  assert.equal(lockCardKind({ slug: 'abschlusstest-a1-2' }), 'offer');
  assert.equal(lockCardKind({ level: 'a1.2' }), 'offer');
  assert.equal(lockCardKind({ level: 'a2.1' }), 'not-on-sale');
  assert.equal(lockCardKind({}), 'offer');
});

test('the not-on-sale copy: no price, plain statement, Log in note, the free lesson', async () => {
  const { notOnSaleCopy } = await import('../src/lib/examTrialLock.js');
  assert.equal(notOnSaleCopy('A2.2', 'en').title, 'A2.2 course');
  assert.equal(notOnSaleCopy('A2.2', 'en').body, 'This course is not on sale yet, so this test cannot be opened with a new purchase today.');
  assert.equal(notOnSaleCopy('A2.2', 'en').note, 'Already have access? Log in.');
  assert.equal(notOnSaleCopy('A2.2', 'de').body, 'Dieser Kurs ist noch nicht im Verkauf. Dieser Test lässt sich deshalb heute nicht durch einen neuen Kauf öffnen.');
  assert.equal(notOnSaleCopy('A2.2', 'de').note, 'Sie haben bereits Zugang? Melden Sie sich an.');
  for (const lang of ['en', 'de']) for (const subject of ['test', 'course']) {
    const all = Object.values(notOnSaleCopy('A2.2', lang, subject)).join(' ');
    assert.doesNotMatch(all, /€|\$|\d+[.,]\d{2}|Coming next|Bald verfügbar/);
  }
});
