import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CURRICULUM_A12 as curriculum } from '../src/data/curricula/a12.js';
import { checkTurns, courseLexicon, modelAnswer, spokenShown, typedResult } from '../src/lib/lesson/finalCheck.js';

import buildLesson from '../src/lib/lesson/buildLesson.js';
import { checkAnswer, checkOptionsFor } from '../src/lib/lesson/check.js';

const spec = { ...curriculum.lektionen[10].guided.check, lexicon: courseLexicon(curriculum) };
const rounds = [0, 1].map(run => checkTurns(spec, run));

const examples = [
  [0,1,"Wir haben heute viel Sonne.","Morgen scheint die Sonne."],
  [0,2,"Plus zwanzig Grad.","Minus zwanzig Grad."],
  [0,2,"Zwanzig.","Dreiundzwanzig."],
  [0,2,"Bei uns sind es zwanzig Grad.","Bei uns sind es zwölf Grad."],
  [0,2,"Die Temperatur liegt bei zwanzig Grad.","Die Temperatur liegt bei ungefähr zwanzig Grad."],
  [0,2,"Wir haben heute 20 Grad Celsius.","Wir haben heute 20 Grad Fahrenheit."],
  [0,3,"Im Sommer haben wir warmes Wetter.","Im Winter haben wir warmes Wetter."],
  [0,4,"Es schneit bei uns im Winter oft.","Es schneit bei uns im Winter nie."],
  [0,5,"Seit Montag haben wir Regen.","Seit Dienstag haben wir Regen."],
  [0,6,"Wir gehen nach dem Regen an die Brücke.","Wir gehen vor dem Regen an die Brücke."],
  [1,1,"Heute weht ein starker Wind.","Heute weht kein Wind."],
  [1,4,"Bei uns ist der Winter kalt.","Bei uns ist der Sommer kalt."],
  [1,5,"Der Regen dauert seit einer Woche an.","Der Regen dauert seit zwei Wochen an."],
  [1,5,"Es regnet seit sieben Tagen.","Es regnet seit sechs Tagen."],
  [1,6,"Ich gehe danach zum Bahnhof.","Ich gehe danach zur Brücke."],
  [0,1,"Heute ist es sonnig.","Heute ist es windig."],
  [0,1,"Es ist heute sehr sonnig.","Sonnig."],
  [0,1,"Die Sonne scheint heute.","Die Sonne scheint heute nicht."],
  [0,2,"Es sind zwanzig Grad.","Es sind dreißig Grad."],
  [0,2,"20 Grad.","Minus 20 Grad."],
  [0,2,"Wir haben zwanzig Grad.","Wir haben zwanzig Prozent."],
  [0,3,"Im Sommer ist es warm.","Im Sommer ist es kalt."],
  [0,3,"Es ist warm im Sommer.","Im Winter ist es warm."],
  [0,4,"Im Winter schneit es.","Im Sommer schneit es."],
  [0,4,"Bei uns schneit es im Winter.","Bei uns schneit es im Winter nie."],
  [0,5,"Es regnet seit Montag.","Es regnet seit Dienstag."],
  [0,5,"Seit Montag.","Am Montag."],
  [0,5,"Seit Montag regnet es bei uns.","Vor Montag hat es geregnet."],
  [0,6,"Nach dem Regen gehe ich zur Brücke.","Nach dem Regen gehe ich zum Bahnhof."],
  [0,6,"Ich gehe nach dem Regen zur Brücke.","Ich gehe vor dem Regen zur Brücke."],
  [0,6,"Zur Brücke.","Zur Kirche."],
  [1,1,"Heute ist es windig.","Heute ist es sonnig."],
  [1,1,"Der Wind ist heute stark.","Der Wind ist heute still."],
  [1,2,"Es sind zehn Grad.","Es sind zwanzig Grad."],
  [1,2,"10 Grad.","-10 Grad."],
  [1,3,"Im Sommer regnet es.","Im Winter regnet es."],
  [1,3,"Es regnet bei uns im Sommer.","Im Sommer schneit es."],
  [1,4,"Im Winter ist es kalt.","Im Winter ist es warm."],
  [1,4,"Bei uns ist es im Winter sehr kalt.","Im Sommer ist es bei uns sehr kalt."],
  [1,5,"Seit einer Woche regnet es.","Seit zwei Wochen regnet es."],
  [1,5,"Es regnet seit einer Woche.","Vor einer Woche hat es geregnet."],
  [1,5,"Seit einer Woche.","Seit eine Woche."],
  [1,6,"Nach dem Regen gehe ich zum Bahnhof.","Nach dem Regen gehe ich zur Brücke."],
  [1,6,"Ich gehe nach dem Regen zum Bahnhof.","Vor dem Regen gehe ich zum Bahnhof."],
];

test('Lektion 11 distinguishes a correct answer in the story from a changed fact or form', () => {
  for (const [run, index, right, wrong] of examples) {
    const turn = rounds[run][index - 1];
    assert.equal(typedResult(turn, right), 'correct', right);
    assert.equal(typedResult(turn, wrong), 'wrong', wrong);
  }
});

test('Lektion 11 grades the displayed models through both typed and measured spoken checks', () => {
  for (const turns of rounds) {
    assert.equal(turns.length, 6);
    for (const turn of turns) {
      const transcript = modelAnswer(turn);
      assert.equal(typedResult(turn, transcript), 'correct', transcript);
      assert.equal(spokenShown({ pct: 95, transcript }, turn), true);
      assert.equal(spokenShown({ pct: 95 }, turn), false);
    }
  }
});

test('the forecast keeps temperature units, season and the rain boundary', () => {
  for (const [run,index,valid,invalid] of [
    [0,2,'Es hat hier 20 Grad.','Es hat hier minus 20 Grad.'],
    [0,2,'Es sind genau 20 °C.','Es sind genau 20 °F.'],
    [0,4,'Im Winter gibt es Schnee.','Im Winter gibt es Regen.'],
    [0,6,'Wenn der Regen aufhört, gehe ich zur Brücke.','Wenn der Regen beginnt, gehe ich zur Brücke.'],
    [1,2,'Wir haben heute zehn Grad.','Die Jacke ist zehn Grad.'],
    [1,2,'Die Temperatur liegt bei zehn Grad.','Die Temperatur liegt bei zehn Grad unter null.'],
    [1,3,'Im Sommer haben wir viel Regen.','Im Sommer haben wir viel Sonne.'],
    [1,6,'Zum Bahnhof geht es nach dem Regen.','Zum Flughafen geht es nach dem Regen.'],
  ]) {
    const turn = rounds[run][index-1];
    assert.equal(typedResult(turn,valid),'correct',valid);
    assert.equal(typedResult(turn,invalid),'wrong',invalid);
  }
});

test('only the requested facts earn credit when the learner joins properties or names', () => {
  for (const [run, index, valid, invalid] of [
    [0,1,"Heute ist es sonnig und warm.","Es ist sonnig und nicht sonnig."],
    [0,3,"Im Sommer ist es warm und sonnig.","Im Sommer ist es warm und kalt."],
    [0,3,"Im Sommer ist es warm.","Im Sommer ist es warm oder kalt."],
    [0,5,"Es regnet seit Montag.","Es regnet seit Montag und seit Dienstag."],
    [1,4,"Im Winter ist es kalt.","Im Winter ist es kalt und nicht kalt."],
    [1,4,"Im Winter ist es kalt.","Im Winter ist es kalt und warm."],
  ]) {
    const turn = rounds[run][index - 1];
    assert.equal(typedResult(turn, valid), 'correct', valid);
    assert.notEqual(typedResult(turn, invalid), 'correct', invalid);
  }
});

test('weather accepts local descriptions and correctly scoped shorter replies', () => {
  for (const [run, index, valid, invalid] of [
    [0,2,'Draußen sind 20 Grad.','Draußen sind es nur 10 Grad.'],
    [1,2,'Bei mir sind zehn Grad.','Bei mir sind zwölf Grad.'],
    [0,2,'Es hat draußen 20 Grad.','Es hat draußen 20 Grad Fahrenheit.'],
    [0,4,'Im Winter fällt bei uns Schnee.','Im Winter fällt bei uns Regen.'],
    [1,1,'Heute weht der Wind stark.','Heute weht der Wind nicht.'],
    [1,3,'Bei uns fällt im Sommer viel Regen.','Bei uns fällt im Winter viel Regen.'],
    [1,5,'Seit 1 Woche regnet es.','Seit 2 Wochen regnet es.'],
    [1,6,'Zum Bahnhof, nach dem Regen.','Zum Bahnhof, vor dem Regen.'],
  ]) {
    const turn = rounds[run][index - 1];
    assert.equal(typedResult(turn, valid), 'correct', valid);
    assert.notEqual(typedResult(turn, invalid), 'correct', invalid);
  }
});

test('weather states the measured degrees with the correct agreement and retains the exact place', () => {
  for (const [run, index, valid, invalid] of [
    [0,2,'Hier sind es genau 20 Grad.','Es ist 20 Grad.'],
    [0,2,'Es ist 20 Grad warm.','Es ist 20 Grad Fahrenheit.'],
    [1,2,'Hier sind es heute 10 Grad.','Es ist zehn Grad.'],
    [1,2,'Bei uns: 10 Grad.','Bei uns: minus 10 Grad.'],
    [1,4,'Hier haben wir kalte Winter.','Hier haben wir warme Winter.'],
    [0,6,'Danach gehe ich auf die Brücke.','Danach gehe ich auf den Platz.'],
    [1,6,'Danach gehe ich in den Bahnhof.','Danach gehe ich in den Flughafen.'],
    [0,6,'Auf die Brücke.','Auf den Platz.'],
    [1,6,'In den Bahnhof.','In die Schule.'],
    [1,3,'Im Sommer ist das Wetter regnerisch.','Im Winter ist das Wetter regnerisch.'],
    [1,1,'Guten Tag! Es ist heute windig und kühl.','Es ist heute windig oder kühl.'],
  ]) {
    const turn = rounds[run][index - 1];
    assert.equal(typedResult(turn, valid), 'correct', valid);
    assert.notEqual(typedResult(turn, invalid), 'correct', invalid);
  }
});

test('the built weather lesson teaches the second syllable of Gewitter and explains the time contrast in Arabic', () => {
  const lektion = curriculum.lektionen[10];
  const pool = JSON.parse(readFileSync(new URL('../src/data/lessonPools/a12.json', import.meta.url), 'utf8'));
  for (const attempt of [1, 2]) {
    const { stages } = buildLesson({ curriculum, lektion, pool, attempt });
    const sound = stages.find(stage => stage.kind === 'sound').items.find(item => item.text === 'das Gewitter');
    assert.equal(sound.answer, 'das Ge-WIT-ter');
    assert.match(sound.modelDe, /das Ge-WIT-ter/u);
    assert.match(sound.explanationDe, /das Ge-WIT-ter/u);
    assert.equal(checkAnswer('das Ge-WIT-ter', sound.accepted, checkOptionsFor(sound)).result, 'correct');
    assert.equal(checkAnswer('das GE-wit-ter', sound.accepted, checkOptionsFor(sound)).result, 'wrong');
    const { notice } = stages.find(stage => stage.kind === 'notice');
    assert.match(notice.bodyAr, /حتى الآن.*seit einer Woche.*منذ أسبوع.*vor einer Woche.*قبل أسبوع/u);
  }
});
