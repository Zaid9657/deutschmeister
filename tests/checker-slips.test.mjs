// Three slip classes of the shared checker (src/lib/lesson/check.js), found by the Lektion 2–3 rollout's
// blind corpus and closed 2026-11-19: Arabic-Indic and Persian digits, two neighbouring letters swapped,
// and a slip in a short content word. A TYPO counts as correct in the lesson, the checkpoint and the
// review (it only adds the offer to type it again), so each rule is also pinned on what must stay WRONG.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkAnswer, checkOptionsFor, RESULT, westernDigits } from '../src/lib/lesson/check.js';
import { CURRICULA } from '../src/data/curricula/index.js';
import { scoreWriting, formularText } from '../src/lib/lesson/writing.js';
import { buildCheckpoint, paperSeed } from '../src/lib/checkpoint/buildCheckpoint.js';

const pool = (lv) => JSON.parse(readFileSync(new URL(`../src/data/lessonPools/${lv}.json`, import.meta.url), 'utf8')).items.filter((i) => i.minLektion != null);
const items = [...pool('a11'), ...pool('a12')];
const keysOf = (it) => (it.accepted?.length ? it.accepted : [it.answer]);
const grade = (it, answer) => checkAnswer(answer, keysOf(it), checkOptionsFor(it)).result;
const dictations = Object.values(CURRICULA).flatMap((c) => c.lektionen.flatMap((l) => (l.hoeren?.kind === 'dictation' ? l.hoeren.lines : [])
  .map((i) => l.dialog.lines[i]?.de).filter(Boolean).map((de) => ({ id: `${l.id}-d`, topic: 'hoeren', kind: 'dictation', stage: 'dictation', type: 'dictation', answer: de, accepted: [de] }))));
const ARABIC = (s) => s.replace(/\d/g, (d) => String.fromCharCode(0x0660 + Number(d)));
const PERSIAN = (s) => s.replace(/\d/g, (d) => String.fromCharCode(0x06F0 + Number(d)));

test('writing and checkpoint forms fold both digit keyboards before checking, enabling submit and serialising values', () => {
  const curriculum = CURRICULA['a1.1'];
  const tasks = curriculum.lektionen.map((l) => l.schreiben);
  const poolData = JSON.parse(readFileSync(new URL('../src/data/lessonPools/a11.json', import.meta.url), 'utf8'));
  for (const checkpoint of curriculum.checkpoints) {
    tasks.push(...buildCheckpoint({ curriculum, checkpoint, pool: poolData, seed: paperSeed(checkpoint, 0) }).filter((i) => i.task).map((i) => i.task));
  }
  const source = readFileSync(new URL('../src/components/lesson/GradedWriting.jsx', import.meta.url), 'utf8');
  const canSubmit = new Function('isFormular', 'check', 'text', `return ${source.match(/const canSubmit = (.*);/)[1]};`);
  let digitFields = 0;
  for (const task of tasks.filter((t) => t.kind === 'formular')) {
    const values = Object.fromEntries(task.fields.map((field) => [field, /telefon/i.test(field) ? '0176 224488' : /uhr|von|bis/i.test(field) ? '15 Uhr' : /personen|zimmer/i.test(field) ? '4' : /tag|am$/i.test(field) ? 'Montag' : 'Ana']));
    const base = scoreWriting(task, values);
    for (const convert of [ARABIC, PERSIAN]) {
      const input = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, convert(v)]));
      digitFields += Object.values(values).filter((v) => /\d/.test(v)).length;
      assert.deepEqual(scoreWriting(task, input), base, task.taskKey);
      assert.equal(canSubmit(true, scoreWriting(task, input), ''), true, task.taskKey);
      assert.equal(formularText(task.fields, input), formularText(task.fields, values));
      const empty = { ...input, [task.fields[0]]: '---' };
      assert.equal(canSubmit(true, scoreWriting(task, empty), ''), false);
    }
  }
  assert.ok(digitFields >= 12, 'room, clock, people and phone fields in lessons and checkpoints');
  const message = { kind: 'mitteilung', minWords: 1, maxWords: 100, leitpunkte: ['Tag und Uhrzeit', 'Ihre Telefonnummer', 'Ihr Name und Ihr Geburtsdatum'] };
  const text = 'Hallo Lena! Ich komme am 3.5.1998 um 15 Uhr. Meine Telefonnummer ist 0176 224488. Viele Grüße, Ana';
  for (const convert of [ARABIC, PERSIAN]) assert.deepEqual(scoreWriting(message, convert(text)), scoreWriting(message, text));
});

test('Arabic-Indic and Persian digits are the same digits, for every item kind that takes digits', () => {
  assert.equal(westernDigits('٠١٧٦ ۲۳۴'), '0176 234');
  let seen = 0;
  for (const it of [...items, ...dictations]) {
    for (const key of keysOf(it).filter((k) => /\d/.test(k))) {
      const right = grade(it, key);
      if (right === RESULT.WRONG) continue;
      seen += 1;
      assert.equal(grade(it, ARABIC(key)), right, `${it.id}: ${ARABIC(key)}`);
      assert.equal(grade(it, PERSIAN(key)), right, `${it.id}: ${PERSIAN(key)}`);
      // Another number in Arabic-Indic digits is still another number.
      const other = key.replace(/\d/, (d) => String((Number(d) + 1) % 10));
      if (!keysOf(it).some((k) => westernDigits(k) === other)) assert.equal(grade(it, ARABIC(other)), RESULT.WRONG, `${it.id}: ${ARABIC(other)}`);
    }
  }
  assert.ok(seen >= 5, `items with digits: ${seen}`);
  // The dictated phone number of A1.1 Lektion 6, typed on an Arabic keyboard.
  const phone = dictations.find((d) => /Null vier zwei/.test(d.answer));
  assert.notEqual(grade(phone, '٠٤٢١ ٣٠٨٠٠٠١'), RESULT.WRONG);
});

/** Every swap of two neighbouring letters inside a word of five letters or more, not two vowels, not the last letter. */
function interiorSwaps(sentence) {
  const out = [];
  const words = sentence.split(' ');
  words.forEach((w, wi) => {
    const letters = w.replace(/[^\p{L}]/gu, '');
    // A negation is never a typo at any slip (Codex score review, 2026-10-08): „nciht“ stays wrong.
    if (letters.length < 5 || letters !== w.replace(/[.,!?;:]$/u, '') || /^(nicht|keine[nmrs]?)$/i.test(letters)) return;
    for (let i = 1; i < letters.length - 2; i += 1) {
      const [a, b] = [letters[i], letters[i + 1]];
      if (a === b || (/[aeiouyäöü]/i.test(a) && /[aeiouyäöü]/i.test(b))) continue;
      const swapped = letters.slice(0, i) + b + a + letters.slice(i + 2);
      out.push(words.map((x, j) => (j === wi ? x.replace(letters, swapped) : x)).join(' '));
    }
  });
  return out;
}

test('two neighbouring letters swapped inside a word is a typo, on every served sentence', () => {
  let seen = 0;
  for (const it of items) {
    const key = keysOf(it)[0];
    if (!key.includes(' ') || grade(it, key) !== RESULT.CORRECT) continue;
    const opts = checkOptionsFor(it);
    if (opts.choice || opts.spelling || opts.wordOrder) continue;
    for (const slip of interiorSwaps(key)) {
      const r = grade(it, slip);
      if (r === RESULT.CORRECT) continue; // the slip happens to be another accepted form
      seen += 1;
      assert.equal(r, RESULT.TYPO, `${it.id}: «${slip}» for «${key}»`);
    }
  }
  assert.ok(seen > 500, `swaps checked: ${seen}`);
});

test('a swap stays wrong where the letters are the answer: two vowels, an ending, a short grammar word, a spelled word', () => {
  const sentence = (answer, extra = {}) => ({ id: 'x', type: 'sentence_building', topic: 'verbs', answer, accepted: [answer], ...extra });
  assert.equal(grade(sentence('Ich spiele Fußball.'), 'Ich speile Fußball.'), RESULT.WRONG, 'ie/ei');
  assert.equal(grade(sentence('Wir schreiben heute.'), 'Wir schrieben heute.'), RESULT.WRONG, 'another tense');
  assert.equal(grade(sentence('Er lernte Deutsch.'), 'Er lernet Deutsch.'), RESULT.WRONG, 'another ending');
  assert.equal(grade(sentence('Wir spielen heute.'), 'Wir spielne heute.'), RESULT.WRONG, 'a verb’s last letters');
  assert.equal(grade(sentence('Sie kommt heute.'), 'Sei kommt heute.'), RESULT.WRONG, 'sie/sei');
  assert.equal(grade(sentence('Er holt dich ab.'), 'Er holt dcih ab.'), RESULT.WRONG, 'a short pronoun');
  assert.equal(grade(sentence('Ich kann heute nicht arbeiten.'), 'Ich kann heute nciht arbeiten.'), RESULT.WRONG, 'a negation');
  assert.equal(grade({ id: 's', type: 'fill_blank', answer: 'H-A-L-L-O', accepted: ['H-A-L-L-O'] }, 'H-A-L-O-L'), RESULT.WRONG, 'spelled');
  // A noun’s last two letters swapped inside a sentence are a slip: a swap changes no letter.
  assert.equal(grade(sentence('Der Rucksack ist gut.'), 'Der Rucksakc ist gut.'), RESULT.TYPO);
  assert.equal(grade(sentence('Die Tasche ist teuer.'), 'Die Tasceh ist teuer.'), RESULT.TYPO);
  // The rollout corpus’s own examples.
  assert.equal(grade(sentence('Meine Eltern wohnen in Bremen.'), 'Meine Eltren wohnen in Bremen.'), RESULT.TYPO);
  assert.equal(grade(sentence('Mein Bruder ist hier.'), 'Mein Brduer ist hier.'), RESULT.TYPO);
  assert.equal(grade(sentence('Ich bin in Bremen geboren.'), 'Ich bin in Bremen gebroen.'), RESULT.TYPO);
  // On a case task the capital is a letter of its own.
  const polite = { ...sentence('Wie geht es Ihnen heute?'), caseSensitive: true };
  assert.equal(grade(polite, 'Wie geht es Ihnen hetue?'), RESULT.TYPO);
  assert.equal(grade(polite, 'Wie geht es ihnen hetue?'), RESULT.WRONG);
});

test('a short content word takes two slip shapes; grammar words, nouns, vowels and last letters never', () => {
  const s = (answer) => ({ id: 'x', type: 'sentence_building', topic: 'adjectives', answer, accepted: [answer] });
  const gap = (answer) => ({ id: 'g', type: 'fill_blank', topic: 'verbs', questionDe: 'Tim, ___ jetzt!', answer, accepted: [answer] });
  assert.equal(grade(s('Ich bin alt.'), 'Ich bin at.'), RESULT.TYPO, 'a consonant dropped inside');
  assert.equal(grade(s('Er geht nach Hause.'), 'Er get nach Hause.'), RESULT.TYPO);
  assert.equal(grade(s('Er ist jung.'), 'Er ist jnug.'), RESULT.TYPO, 'two letters inside swapped');
  assert.equal(grade(gap('komm'), 'kom'), RESULT.TYPO);
  assert.equal(grade(s('Das Kind ist klein.'), 'Das Kid ist klein.'), RESULT.WRONG, 'a noun');
  assert.equal(grade(s('Es ist acht Uhr.'), 'Es ist acht Ur.'), RESULT.WRONG, 'a noun');
  assert.equal(grade(s('Der Mann ist hier.'), 'Der man ist hier.'), RESULT.WRONG);
  assert.equal(grade(s('Der Bus kommt.'), 'Der Bs kommt.'), RESULT.WRONG, 'a vowel');
  assert.equal(grade(s('Das ist gut.'), 'Das ist gu.'), RESULT.WRONG, 'the last letter');
  assert.equal(grade(s('Er ist arm.'), 'Er ist am.'), RESULT.WRONG, 'arm → am');
  assert.equal(grade(s('Ihr habt Zeit.'), 'Ihr hat Zeit.'), RESULT.WRONG, 'habt → hat');
  for (const [right, slip] of [['Das ist die Tasche.', 'Das ist di Tasche.'], ['Er ist hier.', 'Er is hier.'], ['Ich bin hier.', 'Ich bi hier.'], ['Wir sind hier.', 'Wr sind hier.'], ['Er kommt um acht.', 'Er kommt un acht.'], ['Er isst Brot.', 'Er ist Brot.']]) {
    assert.equal(grade(s(right), slip), RESULT.WRONG, `${slip} — a grammar word`);
  }
  assert.equal(grade({ id: 'z', type: 'fill_blank', answer: 'Zett', accepted: ['Zett'] }, 'Zet'), RESULT.WRONG, 'a letter name is a noun');
});

test('no short-word slip the checker forgives is itself a grammar word or another word the course shows', () => {
  const wordsOf = (t) => String(t).normalize('NFC').toLowerCase().split(/[^\p{L}]+/u).filter(Boolean);
  const lexicon = new Set([
    ...items.flatMap((i) => [i.questionDe, i.answer, ...(i.accepted || []), i.explanationDe].flatMap(wordsOf)),
    ...Object.values(CURRICULA).flatMap((c) => c.lektionen.flatMap((l) => [...l.dialog.lines.map((x) => x.de), ...l.wortfeld.map((w) => `${w.de} ${w.exampleDe || ''}`)].flatMap(wordsOf))),
  ]);
  const vowel = /[aeiouyäöüß]/;
  let forgiven = 0;
  for (const it of items) {
    for (const word of keysOf(it)[0].split(' ').map((w) => w.replace(/[.,!?;:„“"]/gu, ''))) {
      if (!/^\p{Ll}{3,4}$/u.test(word)) continue;
      const slips = [];
      for (let i = 1; i < word.length - 1; i += 1) if (!vowel.test(word[i])) slips.push(word.slice(0, i) + word.slice(i + 1));
      for (let i = 1; i < word.length - 2; i += 1) slips.push(word.slice(0, i) + word[i + 1] + word[i] + word.slice(i + 2));
      for (const slip of slips) {
        if (slip === word) continue;
        const r = checkAnswer(`Das ist ${slip} heute.`, [`Das ist ${word} heute.`], {}).result;
        if (r !== RESULT.TYPO) continue;
        forgiven += 1;
        assert.ok(!lexicon.has(slip), `«${slip}» for «${word}» is a word the course shows`);
      }
    }
  }
  assert.ok(forgiven > 0, 'the rule forgives some short slips');
});

test('Phase 2b: required openings fold accents while the full answer retains its typo verdict', () => {
  for (const opening of ['Das Café', 'Das Café hat']) {
    const options = { sentence: { opening } };
    assert.equal(checkAnswer('Das Cafe hat auch Kuchen.', 'Das Café hat auch Kuchen.', options).result, RESULT.TYPO);
    assert.equal(checkAnswer('Das Café hat auch Kuchen.', 'Das Café hat auch Kuchen.', options).result, RESULT.CORRECT);
    assert.equal(checkAnswer('Heute hat das Café auch Kuchen.', 'Das Café hat auch Kuchen.', options).reason, 'task');
  }
  const item = items.find((i) => i.answer === 'Das Café hat auch Kuchen.');
  assert.ok(item);
  assert.equal(grade(item, 'Das Cafe hat auch Kuchen.'), RESULT.TYPO);
});

test('taught number formations are errors, while a slip elsewhere in a number sentence stays a slip', () => {
  // The former TYPO expectation credited precisely the number formation the item teaches.
  for (const [bad, good] of [
    ['einsundzwanzig', 'einundzwanzig'], ['einsunddreißig', 'einunddreißig'],
    ['sechszehn', 'sechzehn'], ['sechszig', 'sechzig'],
    ['siebenzehn', 'siebzehn'], ['siebenzig', 'siebzig'],
    ['dreisig', 'dreißig'], ['dreizig', 'dreißig'], ['dreiszig', 'dreißig'],
    ['hundertsechszehn', 'hundertsechzehn'],
  ]) {
    for (const [answer, key] of [[bad, good], [`Das Haus hat ${bad} Fenster.`, `Das Haus hat ${good} Fenster.`]]) {
      const result = checkAnswer(answer, [key]);
      assert.equal(result.result, RESULT.WRONG, answer);
      assert.equal(result.reason, 'number-form', answer);
      assert.ok(result.numberForm.expected, 'the correction names the repaired form');
      assert.equal(checkAnswer(key, [key]).result, RESULT.CORRECT, key);
    }
  }
  assert.equal(checkAnswer('Das Hauss hat einundzwanzig Fenster.', ['Das Haus hat einundzwanzig Fenster.']).result, RESULT.TYPO);
  assert.equal(checkAnswer('dreissig', ['dreißig']).result, RESULT.CORRECT, 'ss/ß remains equivalent');
  assert.equal(checkAnswer('zwo', ['zwei']).result, RESULT.CORRECT, 'zwo is a valid number word for two');
  assert.equal(checkAnswer('zwei', ['zwo']).result, RESULT.CORRECT);
  assert.equal(checkAnswer('Das Haus hat zwo Fenster.', ['Das Haus hat zwei Fenster.']).result, RESULT.CORRECT);
  assert.equal(checkAnswer('zwo', ['zwei'], { spelling: true }).result, RESULT.WRONG, 'spelled letters remain the task');
  for (const key of ['zwei', 'zwo', 'sechzehn', 'sechzig', 'siebzehn', 'siebzig', 'sechsundzwanzig', 'siebenunddreißig']) {
    assert.equal(checkAnswer(key, [key]).result, RESULT.CORRECT, key);
  }
});

test('a taught number error keeps its specific correction in hint-first practice', async () => {
  const { guidedFeedback } = await import('../src/lib/lesson/guidedFeedback.js');
  const { t } = await import('../src/lib/lesson/strings.js');
  const item = { type: 'fill_blank', questionDe: 'Schreiben Sie 21 in Worten.', answer: 'einundzwanzig' };
  const checked = checkAnswer('einsundzwanzig', [item.answer]);
  for (const lang of ['en', 'de']) {
    const result = guidedFeedback(item, { ...checked, hint: t('practice.numberFormHint', lang) }, false, lang);
    assert.equal(result.result, RESULT.WRONG);
    assert.match(result.hint, /einund/);
  }
});
