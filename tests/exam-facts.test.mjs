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

// ── Form of address and part numbers in the practice tests (CMP-014, CMP-015) ──
// Official model papers read 2026-12-11 (Goethe A1, A2, B1 Modellsätze; telc B1 and B2 Übungstest 1;
// g.a.s.t. DTZ Übungssatz 1): every one addresses the candidate with Sie, and numbers its parts as below.
// Evidence and links: website-control/evidence/EXAM-ADDRESS-PARTS-report.md.
const ALL_MOCKS = [...Object.entries(MOCK_EXAMS), ['telc_b1_form2', telcB1Form2Mock]];
const partsOf = (mock) => mock.sections.flatMap((s) => s.parts.map((p) => ({ section: s, part: p })));

// The fields that speak to the candidate: intro, the verdict copy, section and part instructions, the writing
// task and its self-check criteria, item prompts and the Situationen of a matching part. NOT checked: a reading
// text, an advertisement, a cloze letter or an answer option (letters between friends keep their du).
const candidateFields = (mock) => [
  mock.intro,
  ...Object.values(mock.verdictCopyDe || {}).flatMap((v) => [v.title, v.body]),
  ...mock.sections.flatMap((s) => [
    s.instructions,
    ...s.parts.flatMap((p) => [
      p.instructions, p.task, ...(p.criteria || []),
      ...(p.items || []).map((i) => i.prompt),
      ...(p.texts || []).map((t) => t.text),
    ]),
  ]),
].filter(Boolean);

const DU_FORMS = 'du|dir|dich|dein|deine[mnrs]?|kannst|musst|hast|willst|machst|hörst|schreibst|wählst|ordnest|findest|brauchst|bestehst|trainierst|liegst|freust|suchst|kommst|gehst|bist|'
  + 'Lies|Schreib|Hör|Wähl|Nutze|nutze|Übe|übe|Sieh|Nenne|Erzähl|Beschreib|Entscheide|entscheide|Vergiss|Sprich|Halte|halte|Lade|lade|wähle|Bring';
const DU_RE = new RegExp(`(?<![\\p{L}-])(?:${DU_FORMS})(?![\\p{L}-])`, 'iu');

test('every practice test speaks to the candidate with Sie, as the official model papers do (candidate fields only)', () => {
  for (const [key, mock] of ALL_MOCKS) {
    for (const field of candidateFields(mock)) {
      // „Sie benutzen die du-Form" names the form a task needs; it is not addressed to the candidate in du.
      assert.doesNotMatch(field.replace(/du-Form/g, ''), DU_RE, `${key}: du-form towards the candidate in: ${field}`);
    }
  }
});

// Confirmed official part of each Lesen/Schreiben part of the practice tests: [module word, term, number].
const OFFICIAL_PART = {
  goethe_b1: { 'lesen-1': ['Lesen', 'Teil', 3], 'lesen-2': ['Lesen', 'Teil', 2], 'schreiben-1': ['Schreiben', 'Aufgabe', 1] },
  dtz: { 'lesen-1': ['Lesen', 'Teil', 2] },
  telc_b1: { 'lesen-1': ['Leseverstehen', 'Teil', 1], 'lesen-2': ['Leseverstehen', 'Teil', 2] },
  telc_b1_form2: { 'f2-lesen-1': ['Leseverstehen', 'Teil', 1], 'f2-lesen-2': ['Leseverstehen', 'Teil', 2] },
  telc_b2: { 'lesen-1': ['Leseverstehen', 'Teil', 1], 'lesen-2': ['Leseverstehen', 'Teil', 2] },
  goethe_a1: {
    'lesen-1a': ['Lesen', 'Teil', 1], 'lesen-1b': ['Lesen', 'Teil', 1], 'lesen-2': ['Lesen', 'Teil', 2], 'lesen-3': ['Lesen', 'Teil', 3],
    'schreiben-1': ['Schreiben', 'Teil', 1], 'schreiben-2': ['Schreiben', 'Teil', 2],
  },
  goethe_a2: {
    'lesen-1': ['Lesen', 'Teil', 1], 'lesen-2': ['Lesen', 'Teil', 2], 'lesen-3': ['Lesen', 'Teil', 3], 'lesen-4': ['Lesen', 'Teil', 4],
    'schreiben-1': ['Schreiben', 'Teil', 1], 'schreiben-2': ['Schreiben', 'Teil', 2],
  },
};
const OFFICIAL_LABEL = /\(in der Prüfung: (Lesen|Leseverstehen|Schreiben) (Teil|Aufgabe) (\d)\)$/;

test('no practice-test part states a part number that differs from the official exam', () => {
  for (const [key, mock] of ALL_MOCKS) {
    for (const { part } of partsOf(mock)) {
      const m = part.label.match(OFFICIAL_LABEL);
      const confirmed = (OFFICIAL_PART[key] || {})[part.key];
      if (confirmed) {
        assert.ok(m, `${key}/${part.key}: label must carry „(in der Prüfung: ${confirmed[0]} ${confirmed[1]} ${confirmed[2]})": ${part.label}`);
        assert.deepEqual([m[1], m[2], Number(m[3])], confirmed, `${key}/${part.key}: wrong official part in: ${part.label}`);
      }
      // A "Teil N" or "Aufgabe N" anywhere else in a label would be a running number that can be mistaken for the exam's.
      assert.doesNotMatch(part.label.replace(OFFICIAL_LABEL, ''), /\b(?:Teil|Aufgabe)\s*\d/, `${key}/${part.key}: unconfirmed part number in label: ${part.label}`);
    }
  }
});

test('the Goethe B1 and DTZ Lesen instructions no longer number the parts the labels used to number wrongly', () => {
  for (const mock of [MOCK_EXAMS.goethe_b1, MOCK_EXAMS.dtz]) {
    const lesen = mock.sections.find((s) => s.key === 'lesen');
    assert.doesNotMatch(lesen.instructions, /\bTeil\s*\d/, `${mock.examKey}: Lesen instructions still number the parts`);
  }
});
