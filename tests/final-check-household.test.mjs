import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CURRICULUM_A12 as curriculum } from '../src/data/curricula/a12.js';
import { checkTurns, courseLexicon, modelAnswer, spokenShown, typedResult, wrongReason } from '../src/lib/lesson/finalCheck.js';

const spec = { ...curriculum.lektionen[7].guided.check, lexicon: courseLexicon(curriculum) };
const rounds = [0, 1].map(run => checkTurns(spec, run));

test('the household availability claim matches the assessed turns in both rounds', () => {
  for (const turns of rounds) {
    assert.deepEqual(turns.filter(turn => turn.canDo === 3).map(turn => turn.meaning.act), ['available', 'appointment']);
  }
  assert.match(spec.shown[3].de, /jetzt Zeit habe.*Uhrzeit nennen/u);
  assert.match(spec.passed.de, /ob Sie Zeit haben.*Uhrzeit genannt/u);
});

const examples = [
  [0,1,"Können Sie mir bitte helfen? In der Küche.","Können Sie mir bitte helfen? In der Garage."],
  [0,1,"Ihre Hilfe in der Küche, bitte.","Seine Hilfe in der Küche, bitte."],
  [0,1,"Ich bitte Sie um Hilfe in der Küche.","Ich bitte meine Mutter um Hilfe in der Küche."],
  [0,1,"Bitte, können Sie mir heute in der Küche helfen?","Bitte, können Sie mir heute in der Garage helfen?"],
  [0,2,"Das ist die Waschmaschine.","Das ist der Kühlschrank."],
  [0,2,"Hier ist die neue Waschmaschine.","Hier ist die alte Waschmaschine."],
  [0,2,"Wir haben eine Waschmaschine.","Wir haben eine alte Waschmaschine."],
  [0,3,"Draußen auf der Terrasse liegt der Teppich.","Drinnen auf der Terrasse liegt der Teppich."],
  [0,3,"Sie finden den Teppich auf der Terrasse.","Sie finden den Teppich in der Garage."],
  [0,3,"Man kann den Teppich auf der Terrasse finden.","Man kann den Teppich nicht auf der Terrasse finden."],
  [0,4,"Den Teppich, bitte.","Das Bett, bitte."],
  [0,4,"Den Teppich bitte.","Der Teppich bitte."],
  [0,4,"Bitte den Teppich.","Bitte den Teppich und das Bett."],
  [0,4,"Den Teppich bitte holen.","Der Teppich bitte holen."],
  [0,4,"Holen Sie ihn bitte, den Teppich.","Holen Sie ihn bitte, der Teppich."],
  [1,4,"Das Bett holen, bitte.","Das Bett bitte nicht holen."],
  [1,4,"Bitte holen Sie das Bett.","Bitte Sie holen das Bett?"],
  [1,4,"Bitte das Bett holen.","Bitte das Bett und den Teppich holen."],
  [0,4,"Würden Sie mir bitte den Teppich holen?","Würden Sie mir bitte das Bett holen?"],
  [0,5,"Leider nicht.","Ja, gern."],
  [0,5,"Leider nein.","Ja, jetzt passt es gut."],
  [0,5,"Nein, leider.","Nein, ich kann jetzt helfen."],
  [0,5,"Leider keine Zeit.","Leider Zeit."],
  [0,5,"Tut mir leid, keine Zeit.","Tut mir leid, morgen keine Zeit."],
  [0,5,"Ich habe gerade keine Zeit.","Heute Abend habe ich keine Zeit."],
  [0,6,"Wir treffen uns morgen um zehn Uhr.","Wir treffen uns heute um zehn Uhr."],
  [0,6,"Können Sie morgen um zehn?","Können Sie morgen um elf?"],
  [0,6,"Kommen Sie bitte morgen um zehn.","Kommen Sie bitte morgen um elf."],
  [0,6,"Bitte kommen Sie morgen um zehn.","Warum kommen Sie morgen um zehn?"],
  [0,6,"Haben Sie morgen um zehn Zeit?","Haben Sie heute um zehn Zeit?"],
  [1,2,"Der Kühlschrank ist frisch gekauft.","Die Waschmaschine ist frisch gekauft."],
  [1,2,"Hier steht der neue Kühlschrank.","Hier steht die neue Waschmaschine."],
  [1,2,"Wir haben einen neuen Kühlschrank gekauft.","Wir haben einen kaputten Kühlschrank gekauft."],
  [1,5,"Ja, natürlich.","Heute Abend habe ich Zeit."],
  [1,5,"Ja, jetzt passt es gut, danke.","Ja, morgen passt es gut."],
  [1,5,"Natürlich habe ich jetzt Zeit.","Natürlich habe ich jetzt keine Zeit."],
  [1,3,"Das Bett steht hinten in der Garage.","Das Bett steht hinten auf der Terrasse."],
  [1,3,"Sie finden das Bett in der Garage.","Sie findet das Bett in der Garage."],
  [1,6,"Elf Uhr passt mir auch.","Etwa elf Uhr."],
  [1,6,"Kommen Sie bitte um elf.","Komm bitte um elf."],
  [1,6,"Bitte kommen Sie um elf.","Bitte kommen Sie um zehn."],
  [1,6,"Wir können um elf Uhr anfangen.","Wir können um zwölf Uhr anfangen."],
  [1,6,"Können wir um elf anfangen?","Wann können wir um elf anfangen?"],
  [1,6,"Ich bin um elf frei.","Ich bin um elf beschäftigt."],
  [1,6,"Elf Uhr ist für mich in Ordnung.","Zehn Uhr ist für mich in Ordnung."],
  [0,1,"Helfen Sie mir bitte in der Küche.","Hilf mir bitte in der Küche."],
  [0,1,"Können Sie mir bitte in der Küche helfen?","Können Sie mir bitte in der Garage helfen?"],
  [0,1,"Ich brauche bitte Hilfe in der Küche.","Meine Nachbarin braucht Hilfe in der Küche."],
  [0,2,"Die Waschmaschine ist neu.","Der Kühlschrank ist neu."],
  [0,2,"Die Waschmaschine.","Der Waschmaschine."],
  [0,2,"Wir haben eine neue Waschmaschine.","Wir haben eine alte Waschmaschine."],
  [0,3,"Der Teppich ist auf der Terrasse.","Der Teppich ist in der Garage."],
  [0,3,"Auf der Terrasse liegt der Teppich.","Auf die Terrasse liegt der Teppich."],
  [0,3,"Er liegt auf der Terrasse.","Auf der Terrasse."],
  [0,4,"Holen Sie bitte den Teppich.","Holen du bitte den Teppich."],
  [0,4,"Können Sie ihn bitte holen?","Können Sie sie bitte holen?"],
  [0,4,"Bringen Sie mir bitte den Teppich.","Bringen Sie mir bitte das Bett."],
  [0,5,"Leider habe ich jetzt keine Zeit.","Jetzt habe ich Zeit."],
  [0,5,"Nein, leider nicht.","Ja, gern."],
  [0,5,"Jetzt kann ich leider nicht helfen.","Ich helfe Ihnen jetzt gern."],
  [0,6,"Um zehn Uhr.","Um elf Uhr."],
  [0,6,"Morgen um zehn Uhr passt mir.","Morgen um zehn Uhr passt mir nicht."],
  [0,6,"Ich habe morgen um zehn Uhr Zeit.","Heute habe ich um zehn Uhr Zeit."],
  [1,1,"Helfen Sie mir bitte in der Garage.","Helfen Sie mir bitte auf der Terrasse."],
  [1,1,"Kann ich bitte Ihre Hilfe in der Garage haben?","Kann ich bitte ihre Hilfe in der Garage haben?"],
  [1,1,"Haben Sie bitte etwas Zeit für mich in der Garage? Ich brauche Hilfe.","Haben Sie bitte etwas Zeit für mich in der Küche? Ich brauche Hilfe."],
  [1,1,"Könnten Sie mir in der Garage helfen?","Könnten Sie ihm in der Garage helfen?"],
  [1,2,"Der Kühlschrank ist neu.","Die Waschmaschine ist neu."],
  [1,2,"Der Kühlschrank.","Der Fernseher."],
  [1,3,"Das Bett steht in der Garage.","Das Bett steht im Kinderzimmer."],
  [1,3,"Es ist in der Garage.","Es ist auf der Terrasse."],
  [1,4,"Können Sie bitte das Bett holen?","Können Sie bitte das Bett in der Garage lassen?"],
  [1,4,"Holen Sie es, bitte.","Holen Sie ihn, bitte."],
  [1,5,"Ja, ich habe jetzt Zeit.","Nein, ich habe jetzt keine Zeit."],
  [1,5,"Ja, gern.","Leider kann ich nicht."],
  [1,6,"Um elf Uhr.","Kurz nach elf Uhr."],
  [1,6,"Elf Uhr passt gut.","Elf Uhr passt gar nicht."],
];

test('Lektion 8 distinguishes a correct answer in the story from a changed fact or form', () => {
  for (const [run, index, right, wrong] of examples) {
    const turn = rounds[run][index - 1];
    assert.equal(typedResult(turn, right), 'correct', right);
    assert.equal(typedResult(turn, wrong), 'wrong', wrong);
  }
});

test('Lektion 8 grades the displayed models through both typed and measured spoken checks', () => {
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

test('household replies distinguish requesting, fetching and proposing a time', () => {
  for (const [run,index,valid,invalid] of [
    [0,1,'Können Sie mir beim Kochen in der Küche helfen?','Sie helfen mir in der Küche.'],
    [0,1,'Hilfe in der Küche, bitte.','Hilfe in der Garage, bitte.'],
    [0,4,'Den Teppich, bitte.','Der Teppich, bitte.'],
    [0,4,'Könnten Sie ihn bitte von der Terrasse holen?','Könnten Sie ihn bitte aus der Garage holen?'],
    [0,5,'Nein, ich muss jetzt arbeiten.','Nein, aber ich habe Zeit.'],
    [0,6,'Zehn Uhr morgens passt.','Es ist zehn Uhr.'],
    [1,5,'Ja, ich kann sofort kommen.','Ich kann erst morgen kommen.'],
    [1,6,'Passt Ihnen elf Uhr?','Passt Ihnen zwölf Uhr?'],
    [1,6,'Elf Uhr wäre gut.','Elf Uhr wäre schlecht.'],
  ]) {
    const turn = rounds[run][index-1];
    assert.equal(typedResult(turn,valid),'correct',valid);
    assert.equal(typedResult(turn,invalid),'wrong',invalid);
  }
});

test('household replies keep the beneficiary, immediate availability and the agreed time', () => {
  for (const [run, index, valid, invalid] of [
    [0, 4, 'Bitte holen Sie den Teppich für mich.', 'Bitte holen Sie das Bett für mich.'],
    [0, 5, 'Jetzt geht es leider nicht.', 'Ich möchte nicht helfen.'],
    [0, 5, 'Nein, ich kann gerade nicht helfen.', 'Ich will nicht helfen.'],
    [1, 5, 'Ja, jetzt geht es.', 'Ich muss helfen.'],
    [1, 5, 'Ich kann Ihnen gern jetzt helfen.', 'Ich möchte helfen.'],
    [1, 5, 'Ja, gerne.', 'Ich will helfen.'],
    [0, 6, 'Morgen um zehn Uhr geht es.', 'Die Uhr geht morgen um zehn Uhr.'],
    [0, 6, 'Der Termin passt mir morgen um zehn Uhr.', 'Morgen um zehn Uhr ist es zu früh.'],
  ]) {
    const turn = rounds[run][index - 1];
    assert.equal(typedResult(turn, valid), 'correct', valid);
    assert.equal(typedResult(turn, invalid), 'wrong', invalid);
  }
});

test('household answers verify the whole object and description against the requested fact', () => {
  for (const [run, index, valid, invalid] of [
    [0, 2, 'Eine neue Waschmaschine.', 'Die Waschmaschine und der Fernseher.'],
    [0, 2, 'Die Waschmaschine ist neu und schön.', 'Die Waschmaschine ist neu und nicht neu.'],
    [0, 2, 'Wir haben eine neue Waschmaschine.', 'Wir haben eine Waschmaschine und ein Radio.'],
    [0, 3, 'Der Teppich liegt auf der Terrasse.', 'Der Teppich und der Schrank liegen auf der Terrasse.'],
    [0, 4, 'Holen Sie den Teppich bitte für das Kind.', 'Holen Sie den Teppich und das Bett.'],
    [0, 4, 'Den Teppich, bitte.', 'Den Teppich oder den Schrank, bitte.'],
    [0, 6, 'Morgen um zehn Uhr ist es gut.', 'Morgen um zehn Uhr ist es gut und nicht gut.'],
    [1, 2, 'Der Kühlschrank.', 'Der Kühlschrank oder der Herd.'],
    [1, 3, 'Das Bett ist in der Garage.', 'Das Bett und der Schrank sind in der Garage.'],
    [1, 4, 'Das Bett, bitte.', 'Das Bett und die Waschmaschine, bitte.'],
  ]) {
    const turn = rounds[run][index - 1];
    assert.equal(typedResult(turn, valid), 'correct', valid);
    assert.notEqual(typedResult(turn, invalid), 'correct', invalid);
    assert.equal(spokenShown({ pct: 95, transcript: invalid }, turn), false, invalid);
  }
});

test('household replies allow natural politeness and distinguish later from now', () => {
  for (const [run, index, valid, invalid] of [
    [0, 4, 'Bitte können Sie mir den Teppich holen?', 'Bitte können Sie mir das Bett holen?'],
    [0, 5, 'Nein, ich kann erst später helfen.', 'Nein, ich kann jetzt helfen.'],
    [0, 5, 'Nein, leider erst später.', 'Ich habe jetzt Zeit.'],
    [0, 5, 'Erst später.', 'Nein, nicht erst später.'],
    [0, 5, 'Nein, im Moment nicht.', 'Ich habe leider erst morgen Zeit und kann Ihnen jetzt helfen.'],
    [0, 5, 'Ich helfe Ihnen später.', 'Ich möchte Ihnen jetzt nicht helfen.'],
    [0, 5, 'Ich helfe Ihnen später.', 'Ich helfe ihnen später.'],
    [0, 5, 'Ja, nein. Ich habe jetzt keine Zeit.', 'Nein, doch.'],
    [0, 6, 'Ich kann Ihnen morgen um zehn Uhr helfen.', 'Ich kann Ihnen morgen um elf Uhr helfen.'],
    [1, 5, 'Ja, das geht jetzt.', 'Ja, das geht erst später.'],
    [1, 5, 'Ich kann Ihnen jetzt helfen.', 'Ich kann ihnen jetzt helfen.'],
    [1, 5, 'Nein, doch! Ich kann jetzt helfen.', 'Ja, nein.'],
  ]) {
    const turn = rounds[run][index - 1];
    assert.equal(typedResult(turn, valid), 'correct', valid);
    assert.notEqual(typedResult(turn, invalid), 'correct', invalid);
  }
});

test('a location inside the subject does not replace the predicate of the sentence', () => {
  for (const [run, invalid, valid, inverted] of [
    [0, 'Der Teppich auf der Terrasse ist.', 'Der Teppich ist auf der Terrasse.', 'Auf der Terrasse ist der Teppich.'],
    [1, 'Das Bett in der Garage steht.', 'Das Bett steht in der Garage.', 'In der Garage steht das Bett.'],
  ]) {
    const turn = rounds[run][2];
    assert.equal(typedResult(turn, invalid), 'wrong');
    assert.equal(wrongReason(turn, invalid), 'order');
    assert.equal(typedResult(turn, valid), 'correct');
    assert.equal(typedResult(turn, inverted), 'correct');
  }
  assert.equal(typedResult(rounds[0][2], 'Der Teppich auf der Terrasse liegt draußen.'), 'correct');
});

test('politeness does not change request word order and a misspelled room gets one retry', () => {
  const misplaced = 'Bitte Sie holen das Bett?';
  assert.equal(typedResult(rounds[1][3], misplaced), 'wrong');
  assert.equal(wrongReason(rounds[1][3], misplaced), 'order');
  assert.equal(typedResult(rounds[0][0], 'Helfen Sie mir bitte in der Küceh.'), 'typo');
  assert.equal(typedResult(rounds[0][0], 'Helfen Sie mir bitte in die Küche.'), 'wrong');
});
