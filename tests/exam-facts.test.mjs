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
import { EXAM_HUBS } from '../astro-site/src/data/exams/index.js';
import fs from 'node:fs';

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
  assert.match(blob, /zwölf Monaten nach dem Datum (des|deines) Ergebnisbogens/, 'telc retake rule (twelve months from the Ergebnisbogen, Prüfungsregularien 2025 § 7.3) missing');
  assert.doesNotMatch(blob, /Kalenderjahr/, 'telc retake rule is the pre-2025 calendar-year rule again');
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
      // A criterion that names the du-Form is a task requirement (the letter to a friend), not an address: excluded by field.
      p.instructions, p.task, ...(p.criteria || []).filter((c) => !/du-Form/.test(c)),
      ...(p.items || []).map((i) => i.prompt),
      ...(p.texts || []).map((t) => t.text),
    ]),
  ]),
].filter(Boolean);

const DU_FORMS = 'du|dir|dich|dein|deine[mnrs]?|kannst|musst|hast|willst|machst|hörst|schreibst|wählst|ordnest|findest|brauchst|bestehst|trainierst|liegst|freust|suchst|kommst|gehst|bist|'
  + 'Lies|Schreib|Hör|Wähl|Nutze|nutze|Übe|übe|Sieh|Nenne|Erzähl|Beschreib|Entscheide|entscheide|Vergiss|Sprich|Halte|halte|Lade|lade|wähle|Bring|'
  + 'Denk|behandle|Achte|Kreuze|Beantworte|Ergänze|Markiere|Ordne|möchtest|antwortest';
const DU_RE = new RegExp(`(?<![\\p{L}-])(?:${DU_FORMS})(?![\\p{L}-])`, 'iu');

// The class, not only the list: a du verb form (-st / -est) within three words after an address-"Sie" ("Sie ... antwortest").
// Lower-case words only (a capitalised -st word is a noun: Frist, Test); the few lower-case -st words that are not verbs are listed.
const NOT_DU_ST = /^(?:ist|erst|selbst|zuerst|meist|zuletzt|höchst|nächst\p{L}*|best|mindest|längst|kürzest)$/u;
const duStAfterSie = (field) => {
  const hits = [];
  for (const m of field.matchAll(/(?<![\p{L}])Sie(?![\p{L}])([^.!?:;\n]*)/gu)) {
    for (const w of m[1].trim().split(/\s+/).slice(0, 3).map((x) => x.replace(/[^\p{L}-]/gu, ''))) {
      if (/^\p{Ll}\p{L}*st$/u.test(w) && !NOT_DU_ST.test(w)) hits.push(w);
    }
  }
  return hits;
};
// A sentence-initial instruction verb followed by a lower-case "sie" ("Lesen sie den Text") writes the address wrongly.
const LOWER_SIE = /(?<![\p{L}])(?:Lesen|Schreiben|Wählen|Hören|Kreuzen|Ordnen|Ergänzen|Beantworten|Denken|Behandeln)\s+sie(?![\p{L}])/u;
const addressProblems = (field) => [
  ...(DU_RE.test(field) ? ['du-form from the list'] : []),
  ...duStAfterSie(field).map((w) => `du verb form "${w}" after Sie`),
  ...(LOWER_SIE.test(field) ? ['lower-case "sie" after an instruction verb'] : []),
];

test('the address checks catch the forms the review listed (and leave correct Sie sentences alone)', () => {
  for (const bad of ['Ihr Ergebnis hängt davon ab, wie sicher Sie auf B1 antwortest.', 'Denk an Betreff und Anrede.', 'Behandle alle Punkte.', 'Achte auf die Anrede.',
    'Kreuze an, was richtig ist.', 'Beantworte die Fragen.', 'Ergänze die Lücken.', 'Markiere die Antwort.', 'Was möchtest du?', 'Lesen sie den Text.', 'Schreiben sie eine E-Mail.',
    'Wählen sie a, b oder c.', 'Hören sie den Text.', 'Kreuzen sie an.', 'Ordnen sie zu.', 'Ergänzen sie die Sätze.', 'Beantworten sie die Fragen.', 'Denken sie an den Betreff.', 'Behandeln sie alle Punkte.']) {
    assert.ok(addressProblems(bad).length > 0, `not caught: ${bad}`);
  }
  for (const good of ['Lesen Sie den Text und wählen Sie a, b oder c.', 'Sie kommen um 15 Uhr mit Ihrer Tochter. Ihre Tochter ist fünf Jahre alt.', 'Formulieren Sie eine konkrete Forderung mit Frist.', 'Sie lesen zuerst den Text und antworten dann.']) {
    assert.deepEqual(addressProblems(good), [], `false alarm: ${good}`);
  }
});

test('every practice test speaks to the candidate with Sie, as the official model papers do (candidate fields only)', () => {
  for (const [key, mock] of ALL_MOCKS) {
    for (const field of candidateFields(mock)) {
      assert.deepEqual(addressProblems(field), [], `${key}: wrong address towards the candidate in: ${field}`);
    }
  }
});

// The /pruefung/ hub pages: every hub that speaks Sie (all but a hub that is neutral throughout) gets the same check on
// intro, focus, answer and the preparation-path steps. M1 (2026-12-11, "wie sicher Sie auf B1 antwortest") survived because nothing looked here.
test('the /pruefung/ hubs that use Sie use it throughout (intro, focus, answer, path steps)', () => {
  let checkedHubs = 0;
  for (const hub of EXAM_HUBS) {
    const fields = [hub.intro, hub.focus, hub.answer, ...hub.path.flatMap((s) => [s.title, s.body])].filter(Boolean).map((s) => s.replace(/<[^>]+>/g, ''));
    if (!fields.some((f) => /(?<![\p{L}])(?:Sie|Ihr\p{L}*)(?![\p{L}])/u.test(f))) continue;
    checkedHubs += 1;
    for (const field of fields) assert.deepEqual(addressProblems(field), [], `hub ${hub.slug}: wrong address in: ${field}`);
  }
  assert.ok(checkedHubs >= 5, 'the hub check should cover the Sie hubs');
});

// Confirmed official part of each Lesen/Schreiben part of the practice tests: [module word, term, number].
// A part with no entry here may carry no „(in der Prüfung: … Teil N)" at all. Paper behind each entry (read 2026-12-11,
// links in evidence/EXAM-ADDRESS-PARTS-report.md and -review.md §2):
//   goethe_b1 .. Goethe B1 Modellsatz Erwachsene (Vs_11_070115), Lesen Teil 2/3, Schreiben headed "Aufgabe 1"
//   dtz .. g.a.s.t. DTZ Übungssatz 1 Erwachsene (Oktober 2026), Lesen Teil 2 (Situationen 26-30, Anzeigen a-h); the letter has no number
//   telc_b1, telc_b1_form2 .. telc Deutsch B1 Übungstest 1 (5061-b00-010301), Leseverstehen Teil 1 and 2
//   telc_b2 .. telc Deutsch B2 Übungstest 1 (5023-b00-010201, edition 2021), Leseverstehen Teil 1 and 2
//   goethe_a1 .. Goethe Start Deutsch 1 Modellsatz (sd_1_modellsatz.pdf), Lesen Teil 1-3, Schreiben Teil 1-2
//   goethe_a2 .. Goethe A2 Modellsatz Erwachsene (Vs5.1_050525), Lesen Teil 1-4, Schreiben Teil 1-2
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
      // A claimed official part on a part the table does not confirm (e.g. the DTZ letter) is a claim nobody checked.
      if (m && !confirmed) assert.fail(`${key}/${part.key}: label names an official part the confirmed table does not have: ${part.label}`);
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

test('the test page counts sections, not parts: "Abschnitt N von M", never "Teil N von M"', () => {
  const src = fs.readFileSync(new URL('../src/pages/Modelltest/ModelltestRun.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /Teil \$\{n\} von/, 'the running counter reads like an official part number');
  assert.match(src, /Abschnitt \$\{n\} von \$\{of\}/);
  assert.match(src, /Section \$\{n\} of \$\{of\}/, 'the English twin must not say "Part N of M" either');
});

test('the Goethe A2 Hören instructions say Teil 2 and Teil 3 are heard once, Teil 1 and Teil 4 twice (Modellsatz Vs5.1_050525)', () => {
  const mock = MOCK_EXAMS.goethe_a2;
  for (const [name, field] of [['intro', mock.intro], ['Hören instructions', mock.sections.find((s) => s.key === 'hoeren').instructions]]) {
    assert.match(field, /Teil 1 und Teil 4 zweimal/, `${name}: Teil 1 and Teil 4 are heard twice`);
    assert.match(field, /Teil 2 und Teil 3 hören Sie dort nur einmal/, `${name}: Teil 2 and Teil 3 are heard once`);
    assert.doesNotMatch(field, /Teile 1, 3 und 4/, `${name}: the old claim that Teil 3 is heard twice is back`);
  }
  assert.doesNotMatch(text(getGuide('goethe-a2')), /Teilen 1, 3 und 4|Teile 1, 3 und 4/, 'the guide repeats the old Hören claim');
});

test('the telc B2 writing task is a halbformelle E-Mail of at least 150 words with three of four points (T-B2 Übungstest, 2021)', () => {
  const ins = writingInstructions(MOCK_EXAMS.telc_b2);
  assert.match(ins, /halbformelle E-Mail/);
  assert.match(ins, /mindestens 150 Wörter/);
  assert.match(ins, /drei der vier Punkte oder zwei Punkte und einen weiteren Aspekt/);
  assert.doesNotMatch(text(MOCK_EXAMS.telc_b2.sections.find((s) => s.key === 'schreiben')), /150\s?[–-]\s?180|alle vier Leitpunkte|formellen Brief/i, 'the old letter / all-four / 150-180 wording is back');
  assert.match(text(MOCK_EXAMS.telc_b2.sections.find((s) => s.key === 'schreiben')), /Mindestens 150 Wörter/);
  // Seen in the browser: the task was still titled „Formelle Beschwerde“ above the semi-formal instruction.
  for (const part of MOCK_EXAMS.telc_b2.sections.find((s) => s.key === 'schreiben').parts) assert.doesNotMatch(part.label, /^Formell/i, 'the writing task label contradicts the halbformelle E-Mail');
});
