import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CURRICULUM_A12 as curriculum } from '../src/data/curricula/a12.js';
import { checkTurns, courseLexicon, modelAnswer, spokenShown, typedResult, wrongReason } from '../src/lib/lesson/finalCheck.js';

const spec = { ...curriculum.lektionen[6].guided.check, lexicon: courseLexicon(curriculum) };
const rounds = [0, 1].map(run => checkTurns(spec, run));

const examples = [
  [0,2,"Auf dem Foto ist meine Tante.","Der Mann ist meine Tante."],
  [0,3,"Die Frau ist klein.","Der Mann ist klein."],
  [0,4,"Die Frau ist sehr glücklich.","Die Frau ist sehr traurig."],
  [0,6,"Auf dem Foto sind meine Oma und mein Opa.","Auf dem Foto sind meine Oma und mein Onkel."],
  [0,6,"Meine Oma ist da. Mein Opa ist auch da.","Meine Oma ist da. Mein Onkel ist auch da."],
  [0,6,"Meine Oma ist auch auf dem Foto, und mein Opa auch.","Das ist meine Oma und mein Opa."],
  [1,2,"Das ist mein Bruder.","Die Frau ist mein Bruder."],
  [1,4,"Der Mann ist traurig.","Die Frau ist traurig."],
  [1,6,"Meine Eltern sind auch auf dem Bild.","Meine Großeltern sind auch auf dem Bild."],
  [0,1,"Wer ist die Frau da?","Wo ist die Frau?"],
  [0,1,"Wer ist das?","Was ist das?"],
  [0,1,"Wer ist sie?","Wer ist er?"],
  [0,1,"Wer ist die Frau auf dem Foto?","Wer ist der Mann auf dem Foto?"],
  [0,2,"Das ist meine Tante.","Das ist deine Tante."],
  [0,2,"Meine Tante.","Mein Tante."],
  [0,2,"Die Frau ist meine Tante.","Meine Tante ist die Frau nicht."],
  [0,3,"Meine Tante ist klein.","Mein Onkel ist klein."],
  [0,3,"Sie ist sehr klein.","Sie ist sehr groß."],
  [0,3,"Klein ist sie.","Klein."],
  [0,4,"Sie ist glücklich.","Sie ist traurig."],
  [0,4,"Meine Tante ist sehr froh.","Meine Tante ist nicht froh."],
  [0,4,"Glücklich ist meine Tante.","Glücklich sind meine Tante."],
  [0,5,"Ihr Haar ist lang.","Sein Haar ist lang."],
  [0,5,"Sie hat lange Haare.","Sie hat kurze Haare."],
  [0,5,"Die Haare meiner Tante sind lang.","Die Haare meines Onkels sind lang."],
  [0,6,"Das sind meine Oma und mein Opa.","Das ist meine Oma und mein Opa."],
  [0,6,"Meine Großeltern.","Meine Eltern."],
  [0,6,"Mein Opa und meine Oma.","Mein Opa und meine Tante."],
  [1,1,"Wer ist der Mann da?","Woher kommt der Mann?"],
  [1,1,"Wer ist er?","Wer ist sie?"],
  [1,1,"Wer ist auf dem Foto?","Wie ist der Mann?"],
  [1,2,"Das ist mein Bruder.","Das ist meinen Bruder."],
  [1,2,"Mein Bruder.","Mein Vater."],
  [1,2,"Der Mann ist mein Bruder.","Der Mann ist ihr Bruder."],
  [1,3,"Mein Bruder ist groß.","Mein Bruder ist klein."],
  [1,3,"Er ist sehr groß.","Sie ist sehr groß."],
  [1,3,"Groß ist mein Bruder.","Groß ist meine Schwester."],
  [1,4,"Er ist traurig.","Er ist glücklich."],
  [1,4,"Mein Bruder ist sehr traurig.","Mein Bruder ist nicht traurig."],
  [1,4,"Traurig ist er.","Traurig sind er."],
  [1,5,"Sein Haar ist kurz.","Ihr Haar ist kurz."],
  [1,5,"Er hat kurze Haare.","Er hat lange Haare."],
  [1,5,"Seine Haare sind kurz.","Seine Haare ist kurz."],
  [1,6,"Das sind meine Mutter und mein Vater.","Das ist meine Mutter und mein Vater."],
  [1,6,"Meine Eltern.","Meine Großeltern."],
  [1,6,"Mein Vater und meine Mutter.","Mein Vater und meine Cousine."],
];

test('Lektion 7 distinguishes a correct answer in the story from a changed fact or form', () => {
  for (const [run, index, right, wrong] of examples) {
    const turn = rounds[run][index - 1];
    assert.equal(typedResult(turn, right), 'correct', right);
    assert.equal(typedResult(turn, wrong), 'wrong', wrong);
  }
});

test('Lektion 7 grades the displayed models through both typed and measured spoken checks', () => {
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

test('the photo keeps each person and the form of a one-person question clear', () => {
  for (const [run,index,valid,invalid] of [
    [0,1,'Wer ist sie?','Wer sind sie?'],
    [1,1,'Wer ist der da?','Wer ist die da?'],
    [1,2,'Hier ist mein Bruder.','Hier ist sein Bruder.'],
    [0,3,'Meine Tante ist eher klein.','Meine Tante ist eher groß.'],
    [0,4,'Auf dem Bild ist sie glücklich.','Auf dem Bild bin ich glücklich.'],
    [0,5,'Sie hat langes Haar.','Ich habe langes Haar.'],
    [1,5,'Die Haare von meinem Bruder sind kurz.','Die Haare von seinem Bruder sind kurz.'],
    [1,6,'Das ist meine Mutter. Rechts ist mein Vater.','Das ist meine Mutter. Rechts ist mein Bruder.'],
  ]) {
    const turn = rounds[run][index-1];
    assert.equal(typedResult(turn,valid),'correct',valid);
    assert.equal(typedResult(turn,invalid),'wrong',invalid);
  }
});
test('photo descriptions allow natural pointers and family names while keeping the pictured people fixed', () => {
  for (const [run,index,valid,invalid] of [
    [0,1,'Wer ist diese Person?','Wer sind diese Personen?'],
    [0,1,'Wer ist da?','Wer sind da?'],
    [0,1,'Wer ist denn diese Dame?','Wer ist der Mann auf dem Familienfoto?'],
    [0,2,'Die da ist meine Tante.','Der da ist meine Tante.'],
    [1,2,'Der da ist mein Bruder.','Die da ist mein Bruder.'],
    [1,3,'Der da ist groß.','Die da ist groß.'],
    [0,3,'Auf dem Foto sieht meine Tante klein aus.','Auf dem Foto sieht mein Onkel klein aus.'],
    [0,4,'Meine Tante freut sich.','Meine Tante freut sich nicht.'],
    [1,4,'Mein Bruder ist gerade traurig.','Mein Bruder ist gerade glücklich.'],
    [0,5,'Sie trägt ihr Haar lang.','Sie trägt mein Haar lang.'],
    [1,5,'Mein Bruder trägt seine Haare kurz.','Mein Bruder trägt seine Haare lang.'],
    [1,6,'Da sind Mama und Papa.','Hier sind Mama und Opa.'],
    [1,6,'Ich sehe meine Eltern auf dem Bild.','Ich sehe meine Großeltern auf dem Bild.'],
    [1,6,'Meine Eltern sind auf dem Familienfoto.','Da sind Oma und Opa.'],
  ]) {
    const turn = rounds[run][index-1];
    assert.equal(typedResult(turn,valid),'correct',valid);
    assert.equal(typedResult(turn,invalid),'wrong',invalid);
  }
});

test('photo follow-ups distinguish one aunt from plural sie and accept an exact family apposition', () => {
  for (const [run, index, valid, invalid] of [
    [0, 3, 'Sie ist klein.', 'Sie sind klein.'],
    [0, 4, 'Sie ist glücklich.', 'Sie sind glücklich.'],
    [0, 4, 'Heute ist sie glücklich.', 'Heute sind sie glücklich.'],
    [0, 5, 'Sie hat lange Haare.', 'Sie haben lange Haare.'],
    [0, 5, 'Ihre Haare sind lang.', 'Ihre Haare ist lang.'],
    [0, 6, 'Meine Großeltern, also meine Oma und mein Opa.', 'Meine Großeltern, meine Oma und mein Onkel.'],
    [0, 6, 'Das sind meine Großeltern, meine Oma und mein Opa.', 'Das sind meine Großeltern, meine Oma und meine Oma.'],
    [1, 4, 'Leider ist er traurig.', 'Leider ist er glücklich.'],
    [1, 5, 'Die sind kurz.', 'Die sind lang.'],
    [1, 6, 'Auf dem Foto sieht man meine Mutter und meinen Vater.', 'Auf dem Foto sieht man deine Mutter und deinen Vater.'],
  ]) {
    const turn = rounds[run][index - 1];
    assert.equal(typedResult(turn, valid), 'correct', valid);
    assert.equal(typedResult(turn, invalid), 'wrong', invalid);
  }
});

test('all coordinated predicates matter, and a matching correction may deny the opposite', () => {
  for (const [run, index, valid, invalid] of [
    [0, 3, 'Meine Tante ist nicht groß, sie ist klein.', 'Sie ist klein und groß.'],
    [0, 3, 'Sie ist klein, aber nicht groß.', 'Sie ist klein, aber sie ist auch groß.'],
    [1, 3, 'Er ist nicht klein, er ist groß.', 'Er ist groß und klein.'],
    [0, 4, 'Meine Tante ist nicht traurig, sie ist glücklich.', 'Sie ist glücklich und traurig.'],
    [1, 4, 'Mein Bruder ist nicht glücklich, er ist traurig.', 'Er ist traurig oder glücklich.'],
    [0, 5, 'Ihr Haar ist lang und schön.', 'Ihr Haar ist lang und nicht lang.'],
    [0, 5, 'Sie hat lange und schöne Haare.', 'Sie hat lange und kurze Haare.'],
    [0, 5, 'Ihr Haar ist nicht kurz, sondern lang.', 'Ihr Haar ist lang und kurz.'],
    [1, 5, 'Sein Haar ist kurz, aber nicht lang.', 'Sein Haar ist kurz und lang.'],
    [0, 6, 'Hier sehen Sie meine Oma und meinen Opa.', 'Hier sehen Sie meine Oma und meinen Onkel.'],
    [1, 6, 'Hier sehen Sie meine Mutter und meinen Vater.', 'Hier sehen Sie seine Mutter und seinen Vater.'],
  ]) {
    const turn = rounds[run][index - 1];
    assert.equal(typedResult(turn, valid), 'correct', valid);
    assert.equal(typedResult(turn, invalid), 'wrong', invalid);
    assert.equal(spokenShown({ pct: 95, transcript: invalid }, turn), false, invalid);
  }
});

test('the family identity hint names a possessive ending with an otherwise correct copula', () => {
  for (const [run, valid, invalid] of [
    [0, 'Sie ist meine Tante.', 'Sie ist mein Tante.'],
    [1, 'Er ist mein Bruder.', 'Er ist meine Bruder.'],
    [1, 'Er ist mein Bruder.', 'Er ist meinen Bruder.'],
  ]) {
    const turn = rounds[run][1];
    assert.equal(typedResult(turn, valid), 'correct', valid);
    assert.equal(typedResult(turn, invalid), 'wrong', invalid);
    assert.equal(wrongReason(turn, invalid), 'article', invalid);
  }
  assert.equal(wrongReason(rounds[1][1], 'Er sind mein Bruder.'), 'agreement');
});

test('family photos keep the full noun group and the case its role requires', () => {
  for (const [run, index, valid, invalid] of [
    [0, 1, 'Wer ist die Frau?', 'Wer ist die Frau oder der Mann?'],
    [0, 2, 'Die Frau ist meine Tante.', 'Die Frau ist meine Tante und meine Mutter.'],
    [1, 2, 'Mein Bruder.', 'Mein Bruder und mein Vater.'],
    [0, 5, 'Ihre Haare sind lang.', 'Ihr Haar und sein Haar sind lang.'],
    [1, 5, 'Seine Haare sind kurz.', 'Sein Haar und mein Haar sind kurz.'],
    [0, 6, 'Meine Oma und mein Opa.', 'Meine Oma und meinen Opa.'],
    [1, 6, 'Meine Mutter und mein Vater.', 'Meine Mutter und meinen Vater.'],
    [1, 6, 'Das sind meine Mutter und mein Vater.', 'Das sind meine Mutter und meinen Vater.'],
    [1, 6, 'Ich sehe meine Mutter und meinen Vater.', 'Ich sehe meine Mutter und mein Vater.'],
  ]) {
    const turn = rounds[run][index - 1];
    assert.equal(typedResult(turn, valid), 'correct', valid);
    assert.notEqual(typedResult(turn, invalid), 'correct', invalid);
    assert.equal(spokenShown({ pct: 95, transcript: invalid }, turn), false, invalid);
  }
  assert.equal(wrongReason(rounds[1][5], 'Meine Mutter und meinen Vater.'), 'article');
  assert.equal(wrongReason(rounds[1][1], 'Meinen Bruder.'), 'article');
});

test('the article hint follows an intact repair of the whole named family pair', () => {
  const turn = rounds[0][5];
  for (const [invalid, valid] of [
    ['Das sind meinen Opa und meine Oma.', 'Das sind mein Opa und meine Oma.'],
    ['Das sind meine Oma und meinen Opa.', 'Das sind meine Oma und mein Opa.'],
    ['Ich sehe meine Oma und mein Opa.', 'Ich sehe meine Oma und meinen Opa.'],
  ]) {
    assert.equal(typedResult(turn, invalid), 'wrong', invalid);
    assert.equal(wrongReason(turn, invalid), 'article', invalid);
    assert.equal(typedResult(turn, valid), 'correct', valid);
  }
  assert.equal(wrongReason(turn, 'Das ist mein Opa und meine Oma.'), 'agreement');
  assert.equal(typedResult(turn, 'Ich sehe meine Oma und meinen Opa.'), 'correct');
  assert.equal(wrongReason(rounds[1][5], 'Ich sehe meine Mutter und mein Vater.'), 'article');
  assert.notEqual(typedResult(rounds[1][5], 'Meine als Mutter und meinen Vater.'), 'correct');
});
