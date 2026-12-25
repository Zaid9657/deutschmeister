// December 2026: an independent reader worked through the typed exercises of A1.1 and A1.2. A good answer counts, or the German task
// says what it wants. Accepted here is only what the course itself writes or what follows from a rule; everything else waits for a
// native reader. The test asks the marker the learner meets.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkAnswer, checkOptionsFor } from '../src/lib/lesson/check.js';

const ITEMS = ['a11', 'a12'].flatMap((l) => JSON.parse(readFileSync(new URL(`../src/data/lessonPools/${l}.json`, import.meta.url), 'utf8')).items);
const item = (id) => ITEMS.find((x) => x.id.startsWith(id));
const mark = (it, text) => checkAnswer(text, it.accepted, checkOptionsFor(it)).result;

test('good answers are right: letter names, „bitte“ in a request, the plural of a noun with one form', () => {
  const right = {
    'extra-a11-l01-04': ['Ha-A-El-El-O', 'Ha A El El O', 'H A L L O', 'HALLO'], 'extra-a11-l01-20': ['das Z', 'der Buchstabe Z'], 'extra-a11-l01-21': ['das Y', 'Y', 'y'], 'extra-a11-l01-22': ['das ß'],
    'extra-a12-l07-02': ['Welche Person'], 'extra-a12-l09-06': ['Ich muss den Müll mit nach Hause nehmen.'],
    'extra-a12-l08-08': ['Mach bitte den Fernseher aus!', 'Bitte mach den Fernseher aus', 'Mach den Fernseher bitte aus!', 'Mach den Fernseher aus, bitte!'],
    '52c72096': ['Mach bitte die Tür auf!', 'Bitte mach die Tür auf.'], '1eb27177': ['Iss bitte', 'Bitte iss'],
    'extra-a12-l03-assessment-1-1-3': ['Ich brauche die Kugelschreiber für das Formular.'], 'extra-a12-l04-assessment-2-1-4': ['Ich brauche keine Kissen.'], 'extra-a12-l10-assessment-4-2-1': ['Wir gehen ohne die Nachbarn.'],
  };
  for (const [id, answers] of Object.entries(right)) { assert.ok(item(id), id); for (const a of answers) assert.equal(mark(item(id), a), 'correct', `${id}: ${a}`); }
});

test('a number word still counts where the English line says “at 7 o’clock”: only a task about the clock wants one form', () => {
  // The whole English sentence („I get up at 7 o'clock.“) contains the word „clock“, which used to switch the number rule off.
  for (const [id, digits, words] of [['96b41b81', 'Ich stehe um 7 Uhr auf.', 'Ich stehe um sieben Uhr auf.'], ['51d74698', 'Er holt dich um 8 Uhr ab.', 'Er holt dich um acht Uhr ab.']]) {
    assert.match(item(id).questionEn, /o['’]clock/u); for (const a of [digits, words]) assert.equal(mark(item(id), a), 'correct', a);
  }
  assert.equal(mark(item('2e4e344c'), '14:30 Uhr'), 'wrong', 'the time in words is the task here');
  const clock = { questionDe: 'Ergänzen Sie: Der Kurs ist von zwei bis drei Uhr.', questionEn: 'Read the clock.', accepted: ['Der Kurs ist um drei Uhr'] };
  assert.equal(checkOptionsFor(clock).numerals, undefined); assert.equal(checkOptionsFor({ ...clock, questionEn: "The course is at three o'clock." }).numerals, true);
});

test('what the task now excludes in German stays wrong, and so does a near miss', () => {
  const wrong = {
    'extra-a11-l03-01': [/\(Personalpronomen\)/u, 'Mein Bruder'], 'extra-a11-l03-15': [/Personalpronomen für „das Kind“/u, 'Das'], '3286c2b6': [/sie = eine Frau/u, 'haben'], 'extra-a11-l08-01': [/am, im oder um/u, 'nächsten'],
    '0160ba9f': [/nicht „Wie viele“/u, 'Wie viele'], e48e93b0: [/\(Imperativ\)/u, 'Können Sie bitte Platz nehmen?'], 'extra-a12-l11-07': [/bestimmter Artikel/u, 'aus einer'], 'extra-a12-l12-11': [/im Perfekt/u, 'Wir wollen das Fleisch kaufen.'],
    'extra-a11-l01-04': [/Buchstabieren/u, 'Ha A El O'], 'extra-a11-l01-21': [/Buchstabe/u, 'das I'], 'extra-a12-l03-assessment-1-1-3': [/bestimmter Artikel/u, 'Ich brauche der Kugelschreiber für das Formular.'],
  };
  for (const [id, [cue, answer]] of Object.entries(wrong)) { const it = item(id); assert.match(it.questionDe, cue, id); assert.equal(mark(it, answer), 'wrong', `${id}: ${answer}`); }
});

test('the letter rules touch only a typed letter or a spelled word: a dictation, a printed choice and a word keep their own check', () => {
  assert.equal(checkAnswer('das Y', ['Y'], { choice: true, printedOptions: ['Y', 'das Y'] }).result, 'wrong');
  assert.equal(checkAnswer('das Y', ['Y'], { dictation: true }).result === 'correct', false);
  for (const key of ['er', 'es', 'en', 'de', 'we']) assert.equal(checkAnswer(key[0].toUpperCase() + key.slice(1), [key]).result, 'typo', key);
  assert.equal(checkAnswer('es', ['er']).result, 'wrong');
});

test('a plural answer comes after the Lektion stamp: no A1.1 exercise falls out of the lessons', () => {
  // „Jott“ (23520fbd) was outside the lessons before and stays outside.
  const a11 = JSON.parse(readFileSync(new URL('../src/data/lessonPools/a11.json', import.meta.url), 'utf8')).items;
  assert.deepEqual(a11.filter((x) => x.minLektion == null).map((x) => x.id.slice(0, 8)), ['23520fbd']);
  // The plural fits an object („Ich brauche die Schlüssel“), never the subject of a printed singular verb („Die Schlüssel ist gelb“).
  const same = ITEMS.filter((i) => i.type === 'fill_blank' && /___ (?:Kugelschreiber|Schlüssel|Computer|Kissen|Spiegel|Nachbarn)\b/u.test(i.questionDe));
  const subject = same.filter((x) => /(?:^|: )___|\bist ___/u.test(x.questionDe)); assert.ok(subject.length >= 3);
  for (const x of subject) assert.ok(!x.accepted.some((a) => /\b(?:die|keine|meine|eine)\b/iu.test(a)), x.questionDe);
  const object = same.filter((x) => /\(bestimmter Artikel\)|\(Verneinung\)/u.test(x.questionDe) && !subject.includes(x)); assert.ok(object.length >= 7);
  for (const x of object) assert.ok(x.accepted.some((a) => /\b(?:die|keine)\b/u.test(a)), x.questionDe);
});

test('the English line of an A1 exercise says what the sentence means and brings no part of the solution', () => {
  // Until December 2026 lines ended with notes such as „(nominative subject)“ or „(mein must be inflected to meinen)“.
  const words = (x) => String(x || '').toLowerCase().match(/[\p{Script=Latin}]+/gu) || [], english = new Set(['was', 'hat', 'hand', 'arm', 'warm', 'kind', 'man', 'land']);
  const all = ['a11', 'a12'].flatMap((level) => JSON.parse(readFileSync(new URL(`../src/data/lessonPools/${level}.json`, import.meta.url), 'utf8')).items).filter((x) => x.minLektion != null && !x.exchange && !x.options?.length);
  assert.ok(all.length > 850, `${all.length} exercises`);
  for (const x of all) {
    const at = `${x.questionDe} · ${x.questionEn}`, printed = new Set(words(x.questionDe)), en = x.questionEn || '';
    assert.doesNotMatch(en, /\((?:[^()]*\b(?:nominative|accusative|dative|inversion|inflect\w*|W-word|direct object|modal|possessive)\b|subject: (?:er|wir)\))/iu, at);
    assert.deepEqual(words(x.answer).filter((w) => w.length > 2 && !printed.has(w) && !english.has(w) && words(en).includes(w) && !/\(ein\/eine\)/u.test(en)), [], `${at} → ${x.answer}`);
    const list = /\[[^\]]+\]/u.exec(x.questionDe)?.[0]; if (list) assert.ok(!en.includes(list), at);
  }
});

test('no English line is an English copy with a gap: it says the whole sentence', () => {
  // „German ___ I every day.“ told a beginner nothing (52 lines until December 2026). A gap stays only where the gap is the task: a table row, a spelled word, a question to complete.
  const all = ['a11', 'a12'].flatMap((level) => JSON.parse(readFileSync(new URL(`../src/data/lessonPools/${level}.json`, import.meta.url), 'utf8')).items).filter((x) => x.minLektion != null && !x.assessment);
  const left = all.filter((x) => /_{2,}/u.test(x.questionEn || '') && !/^(?:Nominative: |Ask a friend )|which letter is missing\?$/u.test(x.questionEn));
  assert.deepEqual(left.map((x) => `${x.questionDe} · ${x.questionEn}`), []);
  for (const [id, line] of [['b6a51e96', 'I learn German every day.'], ['88087bc2', 'The car is old.']]) assert.equal(all.find((x) => x.id.startsWith(id)).questionEn, line);
});
