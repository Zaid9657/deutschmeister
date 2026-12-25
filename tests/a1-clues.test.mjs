import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { a1Clue } from '../src/lib/lesson/a1Clues.js';
import { choiceClues } from '../src/lib/lesson/a1ChoiceClues.js';
import { guidedFeedback, hintContainsAnswer, ownClue } from '../src/lib/lesson/guidedFeedback.js';
import { CURRICULA } from '../src/data/curricula/index.js';

// The first reply after a wrong typed answer in A1.1 and A1.2. Until 24 December 2026 it was a general line in most exercises
// („Lesen Sie den Satz vor und nach der Lücke.“); the curriculum asks for a clue that fits the exercise and keeps the answer.
const TYPED = new Set(['fill_blank', 'sentence_building', 'error_correction']);
const pool = (level) => JSON.parse(readFileSync(new URL(`../src/data/lessonPools/${level}.json`, import.meta.url), 'utf8')).items;
const items = ['a11', 'a12'].flatMap(pool);
const own = (x) => TYPED.has(x.type) && !x.options?.length && !x.exchange && !x.assessment; // the items of the graded papers get no clue
const typed = items.filter(own);
const clue = (item) => ownClue(item);
const byQuestion = (start) => { const found = typed.filter((x) => x.questionDe.startsWith(start)); assert.equal(found.length, 1, `${start}: ${found.length} exercises`); return found[0]; };
const quoted = (s, open, close) => [...s.matchAll(new RegExp(`${open}([^${close}]+)${close}`, 'gu'))].map((m) => m[1]);

test('every typed exercise of both A1 pools has its own clue', () => {
  assert.ok(typed.length > 650, `${typed.length} typed exercises`);
  assert.deepEqual(typed.filter((x) => !clue(x)).map((x) => x.questionDe), []);
});

test('a clue never holds the answer, stays short and is not one of the general lines', () => {
  const general = (x) => guidedFeedback(x, { result: 'WRONG', expected: x.answer, hint: null }, false, 'de', 'Xx')?.hint;
  for (const x of typed) {
    const c = clue(x);
    for (const lang of ['de', 'en', 'ar']) assert.ok(!hintContainsAnswer(c[lang], x), `${x.questionDe} ${lang}: ${c[lang]}`);
    assert.ok(c.de.split(/\s+/u).length <= 27, `${c.de.split(/\s+/u).length} words: ${c.de}`);
    assert.doesNotMatch(c.de, /^(?:Lesen Sie (?:den Satz|noch einmal)|Prüfen Sie die Reihenfolge der Wörter|Was passt)/u, `${x.questionDe} (${general(x)})`);
  }
});

test('the three languages say the same: finished sentences, the same German words in them, each in its own quotation marks', () => {
  for (const c of new Map(typed.map((x) => { const v = clue(x); return [v.de, v]; })).values()) {
    const count = (s) => (s.replace(/\d+\.(?=\s+[\p{Ll}\p{Script=Arabic}])/gu, '').match(/[.?!؟](?=\s|$)/gu) || []).length;
    assert.match(c.de, /[.?!]$/u); assert.match(c.en, /[.?!]$/u); assert.match(c.ar, /[.?!؟]$/u);
    assert.equal(count(c.en), count(c.de), `${c.de} / ${c.en}`); assert.equal(count(c.ar), count(c.de), `${c.de} / ${c.ar}`);
    assert.match(c.ar, /\p{Script=Arabic}/u); assert.doesNotMatch(c.ar, /[„“”]/u, c.ar); assert.doesNotMatch(c.en, /[„«»]/u, c.en); assert.doesNotMatch(c.de, /[”«»]/u, c.de);
    const [de, en, ar] = [quoted(c.de, '„', '“'), quoted(c.en, '“', '”'), quoted(c.ar, '«', '»')].map((list) => list.map((w) => w.toLowerCase())); // „Ist“ opens a sentence
    assert.deepEqual(de.filter((w) => !en.includes(w)), [], `${c.de} / ${c.en}`); assert.deepEqual(de.filter((w) => !ar.includes(w)), [], `${c.de} / ${c.ar}`);
  }
});

test('A1.1 does without the terms that only A1.2 teaches', () => {
  for (const x of pool('a11').filter(own)) assert.doesNotMatch(a1Clue(x)?.de || '', /Akkusativ|Dativ\b|Partizip|Subjekt|Präteritum|Infinitiv/u, x.questionDe);
});

test('a clue speaks to the learner with „Sie“: „du“ and „dein“ stand only as quoted words of the exercise', () => {
  for (const x of typed) assert.doesNotMatch(clue(x).de.replace(/„[^“]*“/gu, ''), /\b(?:du|dein|dich|dir)\b/iu, clue(x).de);
});

test('the clue names the right person or thing', () => {
  const named = [['Herr Weber: Und was ___ Sie von Beruf?', '„Sie“'], ['Wo ___ das Buch und das Heft?', '„das Buch und das Heft“ (Plural)'], ['Hier ___ ein Computer und ein Telefon', '„ein Computer und ein Telefon“ (Plural)'],
    ['Am Telefon: „Guten Tag, hier ___ Ana Chakiri.“', '„Ana Chakiri“ (wie'], ['Herr Weber, wann ___ Sie im Büro?', '„Sie“'], ['Tim und ich ___ Studenten.', '„Tim und ich“ (Plural)']];
  for (const [start, name] of named) assert.ok(clue(byQuestion(start)).de.includes(name), `${start}: ${clue(byQuestion(start)).de}`);
  for (const x of typed) {
    const m = /Das Verb gehört zu „([^“]+)“( \(Plural\)| \(wie „er, sie, es“\))?/u.exec(clue(x).de);
    if (!m) continue;
    assert.ok(x.questionDe.toLowerCase().includes(m[1].toLowerCase()), `${x.questionDe}: ${m[1]}`);
    assert.doesNotMatch(m[1], /^(?:wann|wo|wie|was|hier|heute|gestern|morgen|am|im|um)\b/iu, x.questionDe);
    if (/ und /u.test(m[1])) assert.match(m[0], /\(Plural\)/u, x.questionDe);
  }
});

test('an article clue points to a noun with the same article', () => {
  const words = ['a1.1', 'a1.2'].flatMap((l) => CURRICULA[l].lektionen.flatMap((k) => k.wortfeld)).filter((w) => w.article).map((w) => [`${w.article} ${w.word}`, 1]);
  const nouns = new Map([...words, ...items.flatMap((x) => [...`${x.questionDe} ${x.answer} ${x.explanationDe || ''}`.matchAll(/\b(der|die|das) (\p{Lu}[\p{L}-]+)/giu)].map((m) => [`${m[1].toLowerCase()} ${m[2]}`, 1]))]);
  const seen = new Set();
  for (const x of typed) {
    const m = /„([^“]+)“ hat denselben Artikel wie „([^“]+)“/u.exec(clue(x).de);
    if (!m || seen.has(m[0])) continue;
    seen.add(m[0]); assert.notEqual(m[1], m[2]);
    const article = ['der', 'die', 'das'].find((a) => ({ der: ['Tisch', 'Stuhl'], die: ['Lampe', 'Uhr'], das: ['Regal', 'Formular'] })[a].includes(m[2]));
    assert.ok(nouns.has(`${article} ${m[1]}`), `${article} ${m[1]} is nowhere in the course`);
  }
  assert.ok(seen.size > 30, `${seen.size} pairs`);
});

test('the clue asks for what the task asks for', () => {
  const says = [['Wie viel kostet die Uhr? Sie kostet siebenundachtzig Euro. In Zahlen', /In Zahlen stehen sie am Ende/u], ['Die Wohnung ist im 3. Stockwerk', /Ordnungszahl/u], ['Was hast du gestern gemacht? — Ich habe ___', /vorn ge-/u],
    ['Lena und Tim, sprecht ___ Englisch?', /mehreren Freunden/u], ['Er ___ bis zehn Uhr. (schlafen, er)', /Vokal ändert sich/u], ['Schreiben Sie die Bitte: [ihr / pünktlich', /mehreren Personen/u], ['Korrigieren Sie das Pronomen', /einen Mann/u]];
  for (const [start, rule] of says) { const x = typed.find((i) => i.questionDe.startsWith(start)); assert.ok(x, start); assert.match(clue(x).de, rule, x.questionDe); }
  for (const x of typed) if (/ist trennbar/u.test(clue(x).de)) assert.match(`${x.questionDe} ${x.answer}`, /(?:an|auf|ab|mit|ein|aus|zu|vor|fern|weg|zurück|los|um)\p{Ll}{3}/u, x.questionDe);
});

test('conversations, choices, graded tasks and the higher levels keep their own replies', () => {
  for (const x of items.filter((i) => i.exchange)) assert.equal(a1Clue(x), null, x.questionDe);
  // A choice exercise has the clue written for it (a1-choice-clues.test.mjs); only a gap with printed forms may use the rule of the typed gaps.
  for (const x of items.filter((i) => !i.exchange && i.options?.length)) {
    const written = choiceClues[x.id.slice(0, 8)];
    if (written) assert.equal(a1Clue(x), written, x.questionDe); else if (x.type !== 'fill_blank') assert.equal(a1Clue(x), null, x.questionDe);
  }
  const gap = typed.find((x) => x.type === 'fill_blank');
  assert.equal(ownClue({ ...gap, assessment: true }), null);
  const { minLektion: _, ...elsewhere } = gap; assert.equal(a1Clue(elsewhere), null);
});
