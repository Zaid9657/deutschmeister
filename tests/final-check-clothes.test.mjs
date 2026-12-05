import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CURRICULUM_A12 as curriculum } from '../src/data/curricula/a12.js';
import { checkTurns, courseLexicon, modelAnswer, spokenShown, typedResult, wrongReason } from '../src/lib/lesson/finalCheck.js';

const spec = { ...curriculum.lektionen[9].guided.check, lexicon: courseLexicon(curriculum) };
const rounds = [0, 1].map(run => checkTurns(spec, run));

const examples = [
  [0,1,"Wissen Sie, welche Größe die Jacke hat?","Wissen Sie, welche Größe der Mantel hat?"],
  [0,1,"Welche Größe hat sie?","Welche Größe hat er?"],
  [0,2,"Für meinen Bruder, bitte.","Für meinen Bruder und für meinen Vater."],
  [0,3,"Sie passt mir nicht, weil sie zu groß ist.","Sie passt mir nicht, weil sie zu klein ist."],
  [0,4,"Billiger als der Schal ist die Mütze.","Billiger als die Mütze ist der Schal."],
  [0,5,"Nur den Mantel, bitte, ohne Schal.","Nur den Mantel, bitte, ohne Schuhe."],
  [0,6,"Ja, sie sitzt gut.","Nein, sie sitzt gut."],
  [0,6,"Ja, sehr gut.","Ja, aber sie ist zu groß."],
  [1,1,"Können Sie mir sagen, welche Größe der Mantel hat?","Können Sie mir sagen, welche Größe sie hat?"],
  [1,3,"Der Pullover ist für mich zu klein.","Der Pullover ist für sie zu klein."],
  [1,4,"Der Schal ist deutlich billiger als der Mantel.","Der Mantel ist deutlich billiger als der Schal."],
  [1,5,"Ohne Socken, bitte.","Ohne Schuhe, bitte."],
  [0,1,"Welche Größe hat die Jacke?","Welche Größe hat der Mantel?"],
  [0,1,"In welcher Größe gibt es die Jacke?","In welcher Farbe gibt es die Jacke?"],
  [0,1,"Welche Größe ist das?","Was kostet die Jacke?"],
  [0,2,"Der Mantel ist für meinen Bruder.","Der Mantel ist für meiner Bruder."],
  [0,2,"Ich nehme ihn für meinen Bruder.","Ich nehme ihn für meinen Vater."],
  [0,2,"Für meinen Bruder.","Für mich."],
  [0,3,"Die Jacke ist zu groß.","Die Jacke ist zu klein."],
  [0,3,"Sie ist mir zu groß.","Sie ist mir zu klein."],
  [0,3,"Nein, die Jacke ist viel zu groß.","Zu groß."],
  [0,4,"Die Mütze ist billiger als der Schal.","Der Schal ist billiger als die Mütze."],
  [0,4,"Die Mütze ist viel billiger als der Schal.","Die Mütze ist billiger wie der Schal."],
  [0,5,"Ich nehme den Mantel ohne den Schal.","Ich nehme den Mantel mit dem Schal."],
  [0,5,"Den Mantel, bitte, ohne Schal.","Den Schal, bitte, ohne Mantel."],
  [0,5,"Ich kaufe den Mantel ohne Schal.","Ich kaufe den Mantel ohne die Schuhe."],
  [0,6,"Die Jacke passt mir gut.","Die Jacke passt mir nicht."],
  [0,6,"Ja, sie passt sehr gut.","Nein, sie ist zu klein."],
  [1,1,"Welche Größe hat der Mantel?","Welche Größe hat die Jacke?"],
  [1,1,"Welche Größe ist das?","Wie groß ist die Jacke?"],
  [1,2,"Der Schal ist für meine Oma.","Der Schal ist für meiner Oma."],
  [1,2,"Ich kaufe den Schal für meine Oma.","Ich kaufe den Schal für meine Mutter."],
  [1,3,"Der Pullover ist zu klein.","Der Pullover ist zu groß."],
  [1,3,"Er ist mir zu klein.","Er ist mir zu groß."],
  [1,4,"Der Schal ist billiger als der Mantel.","Der Mantel ist billiger als der Schal."],
  [1,4,"Der Schal ist viel billiger als der Mantel.","Der Schal ist billiger als den Mantel."],
  [1,5,"Ich nehme die Schuhe ohne Socken.","Ich nehme die Socken ohne Schuhe."],
  [1,5,"Die Schuhe ohne Socken, bitte.","Die Schuhe mit den Socken, bitte."],
  [1,6,"Der Pullover passt mir gut.","Der Pullover passt ihm gut."],
  [1,6,"Ja, er passt.","Ja, sie passen."],
];

test('Lektion 10 distinguishes a correct answer in the story from a changed fact or form', () => {
  for (const [run, index, right, wrong] of examples) {
    const turn = rounds[run][index - 1];
    assert.equal(typedResult(turn, right), 'correct', right);
    assert.equal(typedResult(turn, wrong), 'wrong', wrong);
  }
});

test('Lektion 10 grades the displayed models through both typed and measured spoken checks', () => {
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

test('the fitting-room context keeps the named garment and its new size clear', () => {
  for (const [run,index,valid,invalid] of [
    [0,1,'Welche Größe ist das bei der Jacke?','Welche Größe ist das beim Mantel?'],
    [1,6,'Die neue Größe passt mir gut.','Jetzt passt der Mantel sehr gut.'],
    [1,6,'Er sitzt sehr gut.','Er sitzt schlecht.'],
  ]) {
    const turn = rounds[run][index-1];
    assert.equal(typedResult(turn,valid),'correct',valid);
    assert.equal(typedResult(turn,invalid),'wrong',invalid);
  }
});

test('only the requested facts earn credit when the learner joins properties or names', () => {
  for (const [run, index, valid, invalid] of [
    [0,3,"Die Jacke ist zu groß und teuer.","Die Jacke ist zu groß und zu klein."],
    [0,3,"Sie ist zu groß.","Sie ist zu groß und nicht zu groß."],
    [0,4,"Die Mütze ist billiger als der Schal.","Die Mütze ist billiger als der Schal und der Mantel."],
    [0,5,"Ich nehme den Mantel ohne den Schal.","Ich nehme den Mantel und die Mütze ohne den Schal."],
    [1,3,"Der Pullover ist zu klein.","Der Pullover ist zu klein und zu groß."],
    [1,6,"Der Pullover passt gut.","Der Pullover passt gut und schlecht."],
  ]) {
    const turn = rounds[run][index - 1];
    assert.equal(typedResult(turn, valid), 'correct', valid);
    assert.notEqual(typedResult(turn, invalid), 'correct', invalid);
  }
});

test('clothing replies accept contextual questions and pronouns while checking the named fact', () => {
  for (const [run, index, valid, invalid] of [
    [0,1,'Entschuldigung, was hat die Jacke für eine Größe?','Was hat der Mantel für eine Größe?'],
    [0,1,'Die Jacke, welche Größe hat sie?','Der Mantel, welche Größe hat er?'],
    [0,1,'Haben Sie die Jacke in welcher Größe?','Haben Sie die Jacke in welcher Farbe?'],
    [0,2,'Den Mantel kaufe ich meinem Bruder.','Den Mantel kaufe ich deinem Bruder.'],
    [0,2,'Er ist ein Geschenk für meinen Bruder.','Er ist ein Geschenk für seinen Bruder.'],
    [0,3,'Für mich ist die Jacke eine Nummer zu groß.','Für mich ist die Jacke eine Nummer zu klein.'],
    [0,4,'Die Mütze ist billiger als der Schal.','Die Mütze ist billiger und teurer als der Schal.'],
    [0,5,'Ich kaufe ihn ohne den Schal.','Ich kaufe ihn ohne die Mütze.'],
    [0,6,'Ja, die passt gut.','Die Jacke soll jetzt gut passen.'],
    [0,6,'Jetzt ist die Jacke genau richtig für mich.','Jetzt ist die Jacke genau richtig für meinen Bruder.'],
    [1,1,'In welchen Größen gibt es den Mantel?','In welchen Größen gibt es den Pullover?'],
    [1,1,'Könnten Sie mir bitte die Größe des Mantels sagen?','Könnten Sie mir bitte die Größe der Mantels sagen?'],
    [1,1,'Der Mantel ist in welcher Größe da?','Die Mantel ist in welcher Größe da?'],
    [1,2,'Meiner Oma möchte ich den Schal schenken.','Deiner Oma möchte ich den Schal schenken.'],
    [1,3,'Der Pullover ist eine Größe zu klein.','Der Pullover ist eine Größe zu groß.'],
    [1,5,'Ich nehme sie ohne Socken.','Ich nehme ihn ohne Socken.'],
    [1,6,'Der passt mir jetzt prima.','Der passt ihr jetzt prima.'],
    [1,6,'Der Pullover passt in dieser Größe sehr gut.','Der Pullover könnte gut passen.'],
  ]) {
    const turn = rounds[run][index - 1];
    assert.equal(typedResult(turn, valid), 'correct', valid);
    assert.notEqual(typedResult(turn, invalid), 'correct', invalid);
  }
});

test('clothing checks recognize size proposals, recipients and comparisons in their grammatical roles', () => {
  for (const [run, index, valid, invalid] of [
    [0,1,'Ist die Jacke in Größe M?','Ist der Mantel in Größe M?'],
    [0,2,'Den bekommt mein Bruder.','Den bekommt meine Schwester.'],
    [0,2,'Mein Bruder bekommt den Mantel.','Mein Bruder bekommt die Mütze.'],
    [0,4,'Ich finde die Mütze billiger als den Schal.','Ich finde den Schal billiger als die Mütze.'],
    [1,1,'Können Sie mir die Größe vom Mantel sagen?','Können Sie mir die Größe vom Pullover sagen?'],
    [1,1,'Der Mantel, ist das Größe L?','Der Pullover, ist das Größe L?'],
    [1,1,'Wie groß ist der Mantel?','Wie groß ist der Pullover?'],
    [1,1,'Was ist das für eine Größe beim Mantel?','Was ist das für eine Größe beim Pullover?'],
    [1,2,'Meine Oma bekommt ihn.','Deine Oma bekommt ihn.'],
    [1,4,'Ich finde den Schal billiger als den Mantel.','Ich finde den Schal billiger als dem Mantel.'],
  ]) {
    const turn = rounds[run][index - 1];
    assert.equal(typedResult(turn, valid), 'correct', valid);
    assert.notEqual(typedResult(turn, invalid), 'correct', invalid);
  }
});

test('a single misspelling in the fit adjective gets one spelling retry', () => {
  const turn = rounds[0][2];
  assert.equal(typedResult(turn, 'Die Jacke ist zu grß.'), 'typo');
  assert.equal(typedResult(turn, 'Die Jacke ist zu groß.'), 'correct');
  assert.equal(typedResult(turn, 'Die Jacke ist zu klein.'), 'wrong');
  assert.notEqual(typedResult(turn, 'Die Jacke ist nicht zu grß.'), 'typo');
});

test('fit requires agreement with the single named garment in every description', () => {
  for (const [run, index, reply] of [
    [0,6,'Sie passen jetzt gut.'],
    [1,3,'Der Pullover sind zu klein.'],
    [1,6,'Der Pullover passen jetzt gut.'],
    [1,3,'Der Pullover passen nicht, er ist zu klein.'],
  ]) {
    const turn = rounds[run][index - 1];
    assert.equal(typedResult(turn, reply), 'wrong', reply);
    assert.equal(wrongReason(turn, reply), 'agreement', reply);
    assert.equal(spokenShown({ pct: 95, transcript: reply }, turn), false, reply);
  }
  assert.equal(typedResult(rounds[0][5], 'Sie passt jetzt gut.'), 'correct');
  assert.equal(typedResult(rounds[1][5], 'Der Pullover passt jetzt gut.'), 'correct');
  assert.equal(typedResult(rounds[1][5], 'Die Pullover passen jetzt gut.'), 'wrong');
});

test('compound sizes and conversational price comparisons keep the named garments', () => {
  for (const [run, index, valid, invalid] of [
    [0,1,'Welche Jackengröße ist das?','Welche Mantelgröße ist das?'],
    [1,1,'Welche Mantelgröße ist das bitte?','Welche Jackengröße ist das bitte?'],
    [0,4,'Heute ist die Mütze billiger als der Schal.','Heute ist der Schal billiger als die Mütze.'],
    [1,4,'Ich finde, der Schal ist billiger als der Mantel.','Ich finde, der Mantel ist billiger als der Schal.'],
  ]) {
    const turn = rounds[run][index - 1];
    assert.equal(typedResult(turn, valid), 'correct', valid);
    assert.notEqual(typedResult(turn, invalid), 'correct', invalid);
  }
});

test('fit can describe an opinion about the garment or confirm the replacement size', () => {
  for (const [run, index, valid, invalid] of [
    [0,3,'Ich finde die Jacke zu groß.','Ich finde die Jacke zu klein.'],
    [1,3,'Ich finde den Pullover zu klein.','Ich finde die Pullover zu klein.'],
    [1,3,'Den Pullover finde ich zu klein.','Den Mantel finde ich zu klein.'],
    [0,6,'Die Größe ist jetzt genau richtig.','Die Größe ist jetzt genau richtig für meinen Bruder.'],
    [1,6,'Ja, die Größe ist jetzt genau richtig.','Ja, die Größe ist jetzt genau falsch.'],
  ]) {
    const turn = rounds[run][index - 1];
    assert.equal(typedResult(turn, valid), 'correct', valid);
    assert.notEqual(typedResult(turn, invalid), 'correct', invalid);
  }
});
