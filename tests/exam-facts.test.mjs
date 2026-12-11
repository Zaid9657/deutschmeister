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

test('the DTZ guide and mock say: below A2 means no certificate, and never "no pass or fail"', () => {
  const guide = text(getGuide('dtz'));
  const mock = text(dtzMock);
  for (const [name, blob] of [['guide', guide], ['mock', mock]]) {
    assert.match(blob, /unter A2/, `dtz ${name}: "unter A2" missing`);
    assert.match(blob, /kein Zertifikat/, `dtz ${name}: "kein Zertifikat" missing`);
    assert.doesNotMatch(blob, /Bestehen oder Durchfallen|kein einfaches Bestehen|kein „?durchgefallen|kein Durchfallen|Pass-or-fail/i, `dtz ${name}: still claims there is no pass or fail`);
  }
});

test('the telc guide names four Leitpunkte and the 20 minutes of preparation', () => {
  const blob = text(getGuide('telc-b1'));
  assert.match(blob, /vier Leitpunkte/);
  assert.match(blob, /20 Min(?:\.|uten) Vorbereitung|20 Minuten Vorbereitungszeit/);
  assert.doesNotMatch(blob, /15–20 Min/, 'the oral exam is about 15 minutes, not 15-20');
});

test('the telc and DTZ practice tests say what the real exam asks and that the word count is a practice target', () => {
  for (const [name, mock] of [['telcB1', telcB1Mock], ['telcB1Form2', telcB1Form2Mock], ['dtz', dtzMock]]) {
    const ins = writingInstructions(mock);
    assert.match(ins, /vier Leitpunkte/, `${name}: real-exam Leitpunkte sentence missing`);
    assert.match(ins, /Wortzahl nennt/, `${name}: "no word count in the exam" missing`);
    assert.match(ins, /Übungsziel/, `${name}: word figure is not marked as a practice target`);
  }
});
