import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CURRICULUM_A12 as curriculum } from '../src/data/curricula/a12.js';
import { checkTurns, faultHintKey, courseLexicon, modelAnswer, spokenShown, typedResult, wrongReason } from '../src/lib/lesson/finalCheck.js';

const spec = { ...curriculum.lektionen[11].guided.check, lexicon: courseLexicon(curriculum) };
const rounds = [0, 1].map(run => checkTurns(spec, run));

test('places of purchase preserve the Perfekt, buyer and exact items in both rounds', () => {
  for (const [run, items] of [[0, 'Obst und Kartoffeln'], [1, 'Eier und Milch']]) {
    const turn = rounds[run][4];
    for (const answer of [
      `${items} habe ich im Supermarkt gekauft.`,
      `Auf dem Markt habe ich ${items} gekauft.`,
      `Ich habe ${items} im Laden gekauft.`,
    ]) assert.equal(typedResult(turn, answer), 'correct', answer);
    for (const answer of [
      `Ich habe ${items} in den Supermarkt gekauft.`,
      `Ich habe ${items} im Supermarkt nicht gekauft.`,
      `Ich habe ${items} im Supermarkt im Laden gekauft.`,
      `Lena hat ${items} im Supermarkt gekauft.`,
      `Ich kaufe ${items} im Supermarkt.`,
      'Ich habe Obst und Reis auf dem Markt gekauft.',
    ]) assert.notEqual(typedResult(turn, answer), 'correct', answer);
  }
});

test('a retry points to the mistaken fact without giving the answer', () => {
  for (const [run, index, answer, hint] of [
    [0, 2, 'Lena hat den Fisch gekocht.', 'actor'],
    [1, 2, 'Tim hat den Reis gekocht.', 'actor'],
    [0, 5, 'Lena ist früh gegangen.', 'actor'],
    [0, 2, 'Tim hat das Gemüse gekocht.', 'food'],
    [0, 1, 'Ich habe Saft getrunken.', 'food'],
    [0, 4, 'Ich habe Obst im Supermarkt gekauft.', 'bothFoods'],
    [1, 0, 'Ich habe Nudeln gegessen.', 'bothFoods'],
  ]) {
    const turn = rounds[run][index];
    assert.equal(typedResult(turn, answer), 'wrong', answer);
    assert.equal(faultHintKey(turn, answer), 'check.fault.' + hint, answer);
  }
});

const examples = [
  [0,1,"Auf dem Fest habe ich Kuchen und Schokolade gegessen.","Auf dem Fest habe ich Kuchen und Fisch gegessen."],
  [0,1,"Ich habe Kuchen gegessen und Schokolade auch.","Ich habe Kuchen gegessen und Schokolade getrunken."],
  [0,1,"Ich habe Kuchen gegessen. Ich habe auch Schokolade gegessen.","Ich habe Kuchen gegessen. Tim hat Schokolade gegessen."],
  [0,2,"Ich habe Milch auf dem Fest getrunken.","Ich habe Saft auf dem Fest getrunken."],
  [0,4,"Der Käse hat mir geschmeckt.","Der Käse hat mir nicht geschmeckt."],
  [0,4,"Das war lecker.","Das war nicht lecker."],
  [0,5,"Zum Fest habe ich Obst und Kartoffeln gekauft.","Zum Fest habe ich Obst und Reis gekauft."],
  [0,6,"Tim ist früh nach Hause gegangen.","Tim ist früh zum Fest gegangen."],
  [0,6,"Tim hat das Fest früh verlassen.","Tim hat das Fest spät verlassen."],
  [1,4,"Nicht so gut.","Sehr gut!"],
  [1,5,"Für die Party habe ich Eier und Milch gekauft.","Für die Party habe ich Eier und Saft gekauft."],
  [1,6,"Ana ist vom Fest gegangen.","Ana ist zum Fest gekommen."],
  [0,1,"Ich habe Kuchen und Schokolade gegessen.","Ich habe Kuchen und Käse gegessen."],
  [0,1,"Kuchen und Schokolade habe ich gegessen.","Kuchen und Schokolade esse ich."],
  [0,1,"Ich habe Schokolade und Kuchen gegessen.","Ich habe Schokolade gegessen."],
  [0,2,"Ich habe Milch getrunken.","Ich habe Saft getrunken."],
  [0,2,"Milch habe ich getrunken.","Milch habe ich nicht getrunken."],
  [0,2,"Ich habe ein Glas Milch getrunken.","Ich bin Milch getrunken."],
  [0,3,"Tim hat den Fisch gekocht.","Lena hat den Fisch gekocht."],
  [0,3,"Den Fisch hat Tim gekocht.","Tim hat den Fisch gekauft."],
  [0,3,"Tim hat ihn gekocht.","Tim kocht ihn."],
  [0,4,"Der Käse war lecker.","Der Käse war nicht lecker."],
  [0,4,"Er hat gut geschmeckt.","Er hat nicht gut geschmeckt."],
  [0,4,"Er war sehr lecker.","Die Wurst war sehr lecker."],
  [0,5,"Ich habe Obst und Kartoffeln gekauft.","Ich habe Obst und Nudeln gekauft."],
  [0,5,"Obst und Kartoffeln habe ich gekauft.","Obst und Kartoffeln hat Tim gekauft."],
  [0,6,"Tim ist früh gegangen.","Tim hat früh gegangen."],
  [0,6,"Früh ist Tim gegangen.","Früh ist Ana gegangen."],
  [1,1,"Ich habe Nudeln und Gemüse gegessen.","Ich habe Nudeln und Käse gegessen."],
  [1,1,"Gemüse und Nudeln habe ich gegessen.","Gemüse und Nudeln esse ich."],
  [1,2,"Ich habe Saft getrunken.","Ich habe Milch getrunken."],
  [1,2,"Saft habe ich getrunken.","Ich habe den Saft gegessen."],
  [1,3,"Lena hat den Reis gekocht.","Lena hat den Fisch gekocht."],
  [1,3,"Den Reis hat Lena gekocht.","Den Reis hat Ana gekocht."],
  [1,4,"Die Wurst war nicht lecker.","Die Wurst war lecker."],
  [1,4,"Sie hat mir nicht geschmeckt.","Sie hat mir gut geschmeckt."],
  [1,5,"Ich habe Eier und Milch gekauft.","Ich habe Eier und Saft gekauft."],
  [1,5,"Milch und Eier habe ich gekauft.","Milch habe ich gekauft."],
  [1,6,"Ana ist früh gegangen.","Ana ist spät gegangen."],
  [1,6,"Früh ist Ana gegangen.","Ana hat früh gegangen."],
];

test('Lektion 12 distinguishes a correct answer in the story from a changed fact or form', () => {
  for (const [run, index, right, wrong] of examples) {
    const turn = rounds[run][index - 1];
    assert.equal(typedResult(turn, right), 'correct', right);
    assert.equal(typedResult(turn, wrong), 'wrong', wrong);
  }
});

test('Lektion 12 grades the displayed models through both typed and measured spoken checks', () => {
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

test('a different Perfekt action is a word error while a misspelled participle gets an uncredited retry', () => {
  const [turn] = rounds[1];
  const respond = participle => `Ich habe Nudeln und Gemüse ${participle}.`;
  assert.equal(typedResult(turn, respond('gesessen')), 'wrong');
  assert.equal(wrongReason(turn, respond('gesessen')), 'word');
  assert.equal(typedResult(turn, respond('geessen')), 'typo');
  assert.equal(typedResult(turn, respond('gegessen')), 'correct');
});

test('the party keeps the speaker, their opinion and the Perfekt facts', () => {
  for (const [run,index,valid,invalid] of [
    [0,1,'Wir haben Kuchen und Schokolade gegessen.','Sie haben Kuchen und Schokolade gegessen.'],
    [0,4,'Der Käse hat köstlich geschmeckt.','Der Käse hat ihnen köstlich geschmeckt.'],
    [1,2,'Wir haben Saft getrunken.','Wir haben Milch getrunken.'],
    [1,4,'Die Wurst hat mir nicht geschmeckt.','Die Wurst war nicht schlecht.'],
  ]) {
    const turn = rounds[run][index-1];
    assert.equal(typedResult(turn,valid),'correct',valid);
    assert.equal(typedResult(turn,invalid),'wrong',invalid);
  }
});

test('only the requested facts earn credit when the learner joins properties or names', () => {
  for (const [run, index, valid, invalid] of [
    [0,4,"Der Käse war lecker und frisch.","Der Käse war lecker und nicht lecker."],
    [0,4,"Der Käse war lecker.","Der Käse war lecker oder schlecht."],
    [0,6,"Tim ist früh gegangen.","Tim und Lena sind früh gegangen."],
    [1,4,"Die Wurst war nicht lecker und kalt.","Die Wurst war nicht lecker und lecker."],
  ]) {
    const turn = rounds[run][index - 1];
    assert.equal(typedResult(turn, valid), 'correct', valid);
    assert.notEqual(typedResult(turn, invalid), 'correct', invalid);
  }
});

test('party replies keep the Perfekt, the actor and the specific facts across equivalent forms', () => {
  for (const [run, index, valid, invalid] of [
    [0,3,'Tim hat gekocht.','Lena hat gekocht.'],
    [0,3,'Tim hat den Fisch gemacht.','Tim hat die Suppe gemacht.'],
    [0,4,'Der war lecker.','Der war nicht lecker.'],
    [1,4,'Sie war nicht lecker.','Sie waren nicht lecker.'],
    [1,4,'Sie hat nicht gut geschmeckt.','Sie haben nicht gut geschmeckt.'],
    [0,6,'Früh gegangen ist Tim.','Früh gegangen sind Tim und Lena.'],
    [0,6,'Tim ist gleich am Anfang gegangen.','Tim ist spät gegangen.'],
    [1,1,'Ich habe Nudeln gegessen und dazu Gemüse.','Ich habe Nudeln gegessen und dazu Fleisch.'],
    [1,2,'Ich habe Orangensaft getrunken.','Ich habe Orangenlimonade getrunken.'],
  ]) {
    const turn = rounds[run][index - 1];
    assert.equal(typedResult(turn, valid), 'correct', valid);
    assert.notEqual(typedResult(turn, invalid), 'correct', invalid);
  }
});

test('party questions keep their named food across clear local pronouns and a reported taste', () => {
  for (const [run, index, valid, invalid] of [
    [0,3,'Den hat Tim gekocht.','Den hat Ana gekocht.'],
    [0,3,'Das hat Tim gekocht.','Das hat Tim gegessen.'],
    [0,3,'Den Fisch hat Tim für uns gekocht.','Den Reis hat Tim für uns gekocht.'],
    [1,3,'Den hat Lena gekocht.','Den hat Tim gekocht.'],
    [0,4,'Ich fand den Käse lecker.','Ich fand die Wurst lecker.'],
    [0,4,'Ich habe den Käse lecker gefunden.','Ich habe den Käse nicht lecker gefunden.'],
    [1,4,'Ich fand die Wurst nicht lecker.','Ich fand die Wurst lecker.'],
    [1,4,'Die Wurst hat überhaupt nicht gut geschmeckt.','Die Wurst hat überhaupt nicht schlecht geschmeckt.'],
    [1,4,'Die Wurst hat mir gar nicht geschmeckt.','Die Würste haben mir gar nicht geschmeckt.'],
  ]) {
    const turn = rounds[run][index - 1];
    assert.equal(typedResult(turn, valid), 'correct', valid);
    assert.notEqual(typedResult(turn, invalid), 'correct', invalid);
  }
});

test('party context keeps the named cook through an unambiguous pronoun and a related description', () => {
  for (const [run, valid, invalid] of [
    [0, 'Das hat Tim gemacht. Er hat den Fisch gekocht.', 'Das hat Lena gemacht. Er hat den Fisch gekocht.'],
    [0, 'Tim hat das gemacht. Er hat den Fisch gekocht.', 'Tim hat das gemacht. Sie hat den Fisch gekocht.'],
    [0, 'Tim hat den Fisch gekocht. Das war lecker.', 'Lena hat den Fisch gekocht. Das war lecker.'],
    [1, 'Das hat Lena gemacht. Sie hat den Reis gekocht.', 'Das hat Lena gemacht. Sie haben den Reis gekocht.'],
    [1, 'Lena hat den Reis gekocht. Er war lecker.', 'Lena hat den Fisch gekocht. Er war lecker.'],
  ]) {
    const turn = rounds[run][2];
    assert.equal(typedResult(turn, valid), 'correct', valid);
    assert.equal(typedResult(turn, invalid), 'wrong', invalid);
  }
  assert.equal(typedResult(rounds[0][2], 'Er hat den Fisch gekocht.'), 'wrong');
  assert.equal(typedResult(rounds[1][2], 'Lena hat den Reis gekocht. Der Fisch war lecker.'), 'beyond');
});

test('party replies can add a meal, a separate purchase or an introduction without changing the assessed fact', () => {
  for (const [run, index, valid, invalid] of [
    [1, 2, 'Ich habe zum Essen Saft getrunken.', 'Ich habe zum Essen Milch getrunken.'],
    [1, 2, 'Zum Essen habe ich Saft getrunken.', 'Zum Essen habe ich Milch getrunken.'],
    [1, 2, 'Ich habe beim Essen Saft getrunken.', 'Ich habe beim Essen keinen Saft getrunken.'],
    [0, 5, 'Ich habe Obst gekauft. Dazu habe ich Kartoffeln gekauft.', 'Ich habe Obst gekauft. Dazu hat Tim Kartoffeln gekauft.'],
    [0, 4, 'Ich finde, der Käse war lecker.', 'Ich finde, der Käse war nicht lecker.'],
    [1, 4, 'Ich finde, die Wurst war gar nicht lecker.', 'Ich finde, die Wurst war lecker.'],
  ]) {
    const turn = rounds[run][index - 1];
    assert.equal(typedResult(turn, valid), 'correct', valid);
    assert.equal(typedResult(turn, invalid), 'wrong', invalid);
  }
  const drinks = rounds[1][1];
  assert.equal(typedResult(drinks, 'Ich habe zum essen Saft getrunken.'), 'typo');
  assert.equal(typedResult(drinks, 'Ich habe zu das Essen Saft getrunken.'), 'wrong');
});

test('party answers can name the actor before a Perfekt action without accepting an unanchored pronoun', () => {
  for (const [run, index, valid, invalid] of [
    [0, 3, 'Das war Tim. Er hat den Fisch gekocht.', 'Das war Lena. Er hat den Fisch gekocht.'],
    [1, 3, 'Das war Lena. Sie hat den Reis gekocht.', 'Das war Lena. Sie haben den Reis gekocht.'],
    [1, 3, 'Lena war das. Lena hat den Reis gekocht.', 'Das war Lena. Sie hat den Fisch gekocht.'],
    [0, 6, 'Das war Tim. Er ist früh gegangen.', 'Das war Tim. Er ist spät gegangen.'],
    [1, 6, 'Das war Ana. Sie ist früh gegangen.', 'Das war Lena. Sie ist früh gegangen.'],
  ]) {
    const turn = rounds[run][index - 1];
    assert.equal(typedResult(turn, valid), 'correct', valid);
    assert.equal(typedResult(turn, invalid), 'wrong', invalid);
  }
  assert.equal(typedResult(rounds[1][2], 'Das war Lena.'), 'wrong');
  assert.equal(typedResult(rounds[1][2], 'Sie hat den Reis gekocht.'), 'wrong');
});

test('party replies keep exact foods and times with natural quantities, sides or timing clarification', () => {
  for (const [run, index, valid, invalid] of [
    [0, 1, 'Ich habe dort viel Kuchen und wenig Schokolade gegessen.', 'Ich habe dort viel Kuchen und wenig Fisch gegessen.'],
    [1, 1, 'Ich habe Nudeln mit Gemüse gegessen.', 'Ich habe Kartoffeln mit Gemüse gegessen.'],
    [1, 2, 'Ich habe sehr viel Saft getrunken.', 'Ich habe sehr viel Milch getrunken.'],
    [1, 6, 'Ana ist gegangen, und zwar früh.', 'Ana ist früh gegangen, und zwar spät.'],
    [1, 6, 'Ana ist schon um acht Uhr gegangen, also früh.', 'Ana ist schon um acht Uhr gegangen, also spät.'],
  ]) {
    const turn = rounds[run][index - 1];
    assert.equal(typedResult(turn, valid), 'correct', valid);
    assert.equal(typedResult(turn, invalid), 'wrong', invalid);
  }
});

test('the singular food requires singular agreement in a taste reply', () => {
  for (const [run, answer] of [[0, 'Der Käse waren lecker.'], [1, 'Die Wurst waren nicht lecker.']]) {
    const turn = rounds[run][3];
    assert.equal(typedResult(turn, answer), 'wrong', answer);
    assert.equal(wrongReason(turn, answer), 'agreement', answer);
  }
});
