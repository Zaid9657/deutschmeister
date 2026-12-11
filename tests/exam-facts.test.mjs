// Guard suite for the exam facts in the Leitfäden and the B1/DTZ practice tests.
//
// 2026-12-11: a document check (telc Übungstest, Goethe Modellsatz and
// Durchführungsbestimmungen, g.a.s.t. DTZ pages) found wrong statements in six
// guides and three mocks. Each test below fails if its class of error returns.

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { GUIDES, getGuide } from '../astro-site/src/data/guides/index.js';
import { telcB1Mock } from '../src/data/mockExams/telcB1.js';
import { telcB1Form2Mock } from '../src/data/mockExams/telcB1Form2.js';
import { dtzMock } from '../src/data/mockExams/dtz.js';
import { MOCK_EXAMS } from '../src/data/mockExams/index.js';

const text = (x) => JSON.stringify(x);
const writingInstructions = (mock) => mock.sections.find((s) => s.key === 'schreiben' || /Schreiben|Ausdruck/.test(s.title)).instructions;

test('a guide checked on or after 2026-12-01 lists only document URLs, never a bare homepage', () => {
  const checked = GUIDES.filter((g) => g.factsCheckedOn >= '2026-12-01');
  assert.ok(checked.length >= 6, 'the six exam guides should carry the new check date');
  for (const g of checked) {
    for (const s of g.sources) {
      const { pathname } = new URL(s.url);
      assert.ok(pathname.replace(/\/$/, '').length > 0, `${g.slug}: source "${s.label}" points at a bare domain`);
    }
  }
});

test('no guide gives 80-120 words as an exam norm', () => {
  for (const g of GUIDES) {
    assert.doesNotMatch(text(g), /80\s?(?:bis|–|-)\s?120\s?Wörter/, `${g.slug}: "80 bis 120 Wörter" is not an exam rule`);
  }
});

test('the DTZ guide and mock say: below A2 means no certificate', () => {
  for (const [name, blob] of [['guide', text(getGuide('dtz'))], ['mock', text(dtzMock)]]) {
    assert.match(blob, /unter A2/, `dtz ${name}: "unter A2" missing`);
    assert.match(blob, /kein Zertifikat/, `dtz ${name}: "kein Zertifikat" missing`);
  }
});

// The DTZ has no pass/fail, but it does have a floor: below A2 is no certificate.
// The ban runs over every guide and every mock, because a guide that links to the
// DTZ guide (modelltest-deutsch-b1) repeated the old claim.
const NO_PASS_OR_FAIL = /Bestehen oder Durchfallen|kein einfaches Bestehen|kein „?durchgefallen|kein Durchfallen|Pass-or-fail|statt bestanden oder nicht bestanden|pro Prüfungsteil aus, ob du A2- oder B1/i;
test('no guide and no mock exam claims the DTZ has no pass or fail', () => {
  for (const g of GUIDES) assert.doesNotMatch(text(g), NO_PASS_OR_FAIL, `guide ${g.slug}: still claims there is no pass or fail`);
  for (const [key, mock] of [...Object.entries(MOCK_EXAMS), ['telc_b1_form2', telcB1Form2Mock]]) {
    assert.doesNotMatch(text(mock), NO_PASS_OR_FAIL, `mock ${key}: still claims there is no pass or fail`);
  }
});

test('a DTZ oral time is never given with one figure only (g.a.s.t. 16, BAMF 15)', () => {
  for (const g of GUIDES) {
    const blob = text(g);
    if (/16 Min/.test(blob)) assert.match(blob, /15 Min/, `${g.slug}: gives 16 Min. without the BAMF's 15`);
  }
});

test('the telc B1 guide states the retake rule, not a deferral to the centre', () => {
  const blob = text(getGuide('telc-b1'));
  assert.match(blob, /Kalenderjahr/, 'telc retake rule (same or following calendar year) missing');
  assert.doesNotMatch(blob, /legt dein Prüfungszentrum fest/, 'telc retake rule is deferred to the centre again');
});

test('the Goethe B1 guide lists the three writing tasks with the 40-word one and promises no lifetime validity', () => {
  const blob = text(getGuide('goethe-b1'));
  assert.match(blob, /ca\. 40 Wörter/, 'the 40-word third writing task is missing from the table');
  assert.doesNotMatch(blob, /Kurze Mitteilungen und einen längeren Text/, 'old two-kind description of the writing tasks is back');
  for (const g of GUIDES) assert.doesNotMatch(text(g), /unbegrenzt gültig/, `${g.slug}: "unbegrenzt gültig" — the Prüfungsordnung names no validity period, say so instead`);
});

test('no guide tells the learner to follow the order of the task (the Leitpunkte order is free)', () => {
  for (const g of GUIDES) assert.doesNotMatch(text(g), /in der Reihenfolge der Aufgabe/i, `${g.slug}: the order of the Leitpunkte is free`);
});

test('the telc B1 and DTZ guides give no numeric word range as a norm (the exams state none)', () => {
  for (const slug of ['telc-b1', 'dtz']) {
    assert.doesNotMatch(text(getGuide(slug)), /\d+\s?(?:bis|–|-)\s?\d+\s?Wörter/, `${slug}: a numeric word range reads as an exam norm`);
  }
});

test('the telc guide names four Leitpunkte and the 20 minutes of preparation', () => {
  const blob = text(getGuide('telc-b1'));
  assert.match(blob, /(?:vier|4) Leitpunkte/);
  assert.match(blob, /20 Min(?:\.|uten) Vorbereitung|20 Minuten Vorbereitungszeit/);
  assert.doesNotMatch(blob, /15–20 Min/, 'the oral exam is about 15 minutes, not 15-20');
});

test('the telc and DTZ practice tests say what the real exam asks and that the word count is a practice target', () => {
  for (const [name, mock] of [['telcB1', telcB1Mock], ['telcB1Form2', telcB1Form2Mock], ['dtz', dtzMock]]) {
    const ins = writingInstructions(mock);
    assert.match(ins, /(?:vier|4) Leitpunkte/, `${name}: real-exam Leitpunkte sentence missing`);
    assert.match(ins, /Wortzahl/, `${name}: "no word count in the exam" missing`);
    assert.match(ins, /Übungsziel/, `${name}: word figure is not marked as a practice target`);
  }
});
