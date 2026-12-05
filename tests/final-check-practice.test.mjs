import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CURRICULUM_A12 as curriculum } from '../src/data/curricula/a12.js';
import { checkTurns, courseLexicon, modelAnswer, spokenShown, typedResult, wrongReason } from '../src/lib/lesson/finalCheck.js';

const spec = { ...curriculum.lektionen[5].guided.check, lexicon: courseLexicon(curriculum) };
const rounds = [0, 1].map(run => checkTurns(spec, run));

const examples = [
  [0,1,"Ich habe Kopfweh.","Ich habe Halsweh."],
  [0,1,"Es tut am Kopf weh.","Es tut am Fuß weh."],
  [0,2,"Nein, habe ich nicht.","Doch, ich habe Fieber."],
  [0,2,"Nein, das habe ich nicht.","Nein, ich habe kein Halsweh."],
  [0,2,"Nein, ich habe es nicht.","Ja, ich habe es."],
  [0,3,"Ja.","Nein."],
  [0,3,"Ich habe die Karte dabei.","Ich habe die Fahrkarte dabei."],
  [1,3,"Das ist meine Versichertenkarte.","Das ist die Karte meines Bruders."],
  [0,4,"Wann haben Sie Zeit?","Haben Sie Zeit für meine Schwester?"],
  [0,4,"Gibt es einen freien Termin?","Gibt es ein freies Zimmer?"],
  [0,4,"Wann kann ich in die Praxis kommen?","Wann kann ich ins Kino kommen?"],
  [1,4,"Haben Sie morgen noch etwas frei?","Haben Sie heute noch etwas frei?"],
  [1,4,"Gibt es morgen einen Termin?","Gibt es heute einen Termin?"],
  [0,5,"Sie soll morgens und abends eine Tablette nehmen.","Sie soll morgens und mittags eine Tablette nehmen."],
  [0,5,"Am Morgen und am Abend nimmt Ana die Tablette.","Am Morgen und am Abend nimmt Tim die Tablette."],
  [0,3,"Ja, ich habe meine Versichertenkarte.","Ja, ich habe eine Bankkarte."],
  [1,3,"Hier ist meine Versichertenkarte.","Ich habe Ihre Karte dabei."],
  [1,4,"Kann ich morgen kommen?","Kann ich heute kommen?"],
  [1,4,"Kann ich einen Termin für morgen bekommen?","Kann ich einen Termin bekommen?"],
  [0,2,"Nein, Fieber habe ich nicht.","Nein, Fieber habe ich."],
  [0,2,"Zum Glück nicht.","Zum Glück habe ich kein Kopfweh."],
  [0,3,"Bitte sehr.","Nein, danke."],
  [0,4,"Haben Sie Zeit für einen Termin?","Haben Sie Zeit für meine Schwester?"],
  [0,4,"Können Sie mir bitte einen Termin geben?","Können Sie ihm bitte einen Termin geben?"],
  [0,4,"Kann ich morgen kommen?","Kann sie morgen kommen?"],
  [0,4,"Kann ich einen Termin bei Ihnen bekommen?","Kann ich eine Tablette bei Ihnen bekommen?"],
  [0,5,"Sie nimmt die Tablette morgens und abends.","Sie nehmen die Tablette morgens und abends."],
  [1,5,"Nur abends.","Nur morgens."],
  [0,1,"Mein Kopf tut weh.","Mein Kopf tun weh."],
  [0,1,"Mir tut der Kopf weh.","Ihm tut der Kopf weh."],
  [0,1,"Ich habe Kopfschmerzen.","Ich habe Bauchschmerzen."],
  [0,1,"Ich habe Schmerzen am Kopf.","Ich habe keine Schmerzen am Kopf."],
  [0,1,"Mein Kopf schmerzt.","Dein Kopf schmerzt."],
  [0,1,"Der Kopf tut mir ein bisschen weh.","Der Kopf tut mir nicht weh."],
  [0,2,"Nein, ich habe kein Fieber.","Nein, ich habe Fieber."],
  [0,2,"Kein Fieber.","Keinen Fieber."],
  [0,2,"Nein.","Doch."],
  [0,3,"Bitte, hier ist meine Versichertenkarte.","Bitte, hier ist meine Fahrkarte."],
  [0,3,"Hier, bitte.","Wo ist meine Versichertenkarte?"],
  [0,3,"Hier haben Sie meine Versichertenkarte.","Hier haben Sie die Versichertenkarte meiner Mutter."],
  [0,4,"Wann ist ein Termin frei?","Der Termin ist um zehn Uhr."],
  [0,4,"Kann ich bitte einen Termin bekommen?","Kann ich bitte eine Fahrkarte bekommen?"],
  [0,4,"Haben Sie für mich einen Termin?","Habe ich einen Termin?"],
  [0,4,"Ich hätte gern einen Termin.","Ich habe schon einen Termin."],
  [0,4,"Wann kann ich kommen?","Warum kann ich nicht kommen?"],
  [0,5,"Ana nimmt die Tablette jeden Morgen und jeden Abend.","Ana nimmt die Tablette jeden Morgen."],
  [0,5,"Abends und morgens.","Morgens oder abends."],
  [0,5,"Sie nimmt sie am Morgen und am Abend.","Er nimmt sie am Morgen und am Abend."],
  [0,5,"Die Tablette nimmt Ana morgens und abends.","Die Tablette nimmt Lena morgens und abends."],
  [0,6,"Mein Fuß tut weh.","Mein Rücken tut weh."],
  [0,6,"Mir tut der Fuß weh.","Mir tun der Fuß weh."],
  [0,6,"Ich habe Schmerzen im Fuß.","Ich habe Schmerzen im Hals."],
  [1,1,"Mein Hals tut weh.","Der Hals tut mir nicht weh."],
  [1,1,"Ich habe Halsschmerzen.","Ich habe Zahnschmerzen."],
  [1,1,"Mir tut der Hals sehr weh.","Mir tut die Hals sehr weh."],
  [1,2,"Nein, ich habe keine Erkältung.","Nein, ich habe eine Erkältung."],
  [1,2,"Ich bin nicht erkältet.","Ich bin erkältet."],
  [1,2,"Keine Erkältung.","Kein Erkältung."],
  [1,3,"Meine Versichertenkarte, bitte.","Meine Bankkarte, bitte."],
  [1,3,"Hier ist sie.","Ich habe sie nicht."],
  [1,3,"Hier ist die Karte.","Hier ist die Karte meines Bruders."],
  [1,4,"Wann ist morgen wieder ein Termin frei?","Heute habe ich einen Termin."],
  [1,4,"Ist morgen ein Termin frei?","Ist eine Tablette frei?"],
  [1,4,"Ich möchte gern einen Termin für morgen vereinbaren.","Ich möchte den Termin absagen."],
  [1,5,"Sie nimmt die Tablette am Abend.","Sie nimmt die Tablette am Morgen."],
  [1,5,"Abends.","Morgens und abends."],
  [1,5,"Ana nimmt die Tablette jeden Abend.","Ana nimmt die Tablette nicht am Abend."],
  [1,6,"Meine Hände tun weh.","Meine Hände tut weh."],
  [1,6,"Mir tun die Hände weh.","Mir tun die Füße weh."],
  [1,6,"Ich habe Schmerzen in den Händen.","Ich habe keine Schmerzen in den Händen."],
];

test('Lektion 6 distinguishes a correct answer in the story from a changed fact or form', () => {
  for (const [run, index, right, wrong] of examples) {
    const turn = rounds[run][index - 1];
    assert.equal(typedResult(turn, right), 'correct', right);
    assert.equal(typedResult(turn, wrong), 'wrong', wrong);
  }
});

test('Lektion 6 grades the displayed models through both typed and measured spoken checks', () => {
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

test('the practice checks the whole reply, the timing and the grammatical body-part form', () => {
  for (const [run,index,valid,invalid] of [
    [0,1,'Es tut hier am Kopf weh.','Kopfschmerzen.'],
    [0,3,'Ja, ich habe meine Karte.','Nein, ich habe meine Karte.'],
    [0,5,'Ana nimmt sie jeden Morgen und jeden Abend ein.','Ich nehme sie jeden Morgen und jeden Abend ein.'],
    [0,5,'Ana soll die Tablette am Morgen und am Abend nehmen.','Ana soll die Tablette heute Abend und morgen früh nehmen.'],
    [0,5,'Jeden Morgen und jeden Abend.','Jeden Morgen oder jeden Abend.'],
    [1,4,'Ist für morgen noch ein Termin frei?','Ist für nächste Woche noch ein Termin frei?'],
    [1,5,'Ana nimmt die Tablette immer abends.','Ana nimmt die Tablette nur morgens.'],
    [1,6,'Ich habe Schmerzen an beiden Händen.','Meine beiden Händen schmerzen.'],
  ]) {
    const turn = rounds[run][index-1];
    assert.equal(typedResult(turn,valid),'correct',valid);
    assert.equal(typedResult(turn,invalid),'wrong',invalid);
  }
});
test('the practice assigns the card, appointment and tablet to the right people', () => {
  for (const [run,index,valid,invalid] of [
    [0,3,'Ja, meine Karte ist bei mir.','Ja, die Karte ist bei meiner Schwester.'],
    [0,4,'Können Sie mir sagen, wann ich einen Termin bekommen kann?','Können Sie mir sagen, wann mein Bruder einen Termin bekommen kann?'],
    [0,5,'Ana soll ihre Tablette am Morgen und am Abend nehmen.','Ana soll seine Tablette am Morgen und am Abend nehmen.'],
    [0,5,'Sie muss die Tablette jeden Morgen und Abend nehmen.','Sie muss die Tablette jeden Mittag und Abend nehmen.'],
    [1,4,'Können Sie mir sagen, ob morgen ein Termin frei ist?','Können Sie mir sagen, ob heute ein Termin frei ist?'],
    [1,4,'Darf ich morgen bei Ihnen vorbeikommen?','Darf ich heute bei Ihnen vorbeikommen?'],
    [1,5,'Ihre Tablette nimmt Ana abends.','Meine Tablette nimmt Ana abends.'],
    [1,5,'Sie muss ihre Tablette jeden Abend nehmen.','Sie muss ihre Tablette jeden Morgen nehmen.'],
  ]) {
    const turn = rounds[run][index-1];
    assert.equal(typedResult(turn,valid),'correct',valid);
    assert.equal(typedResult(turn,invalid),'wrong',invalid);
  }
});
test('the practice recognizes present symptoms, pointing, and a short polite appointment request', () => {
  for (const [run,index,valid,invalid] of [
    [0,1,'Heute tut mein Kopf sehr weh.','Morgen tut mein Kopf sehr weh.'],
    [0,3,'Ja, die habe ich.','Nein, die habe ich.'],
    [0,4,'Einen Termin für mich, bitte?','Einen Termin für meinen Bruder, bitte?'],
    [0,4,'Einen Termin für mich, bitte?','Ein Termin für mich, bitte?'],
    [0,6,'Mein rechter Fuß tut heute weh.','Mein rechter Arm tut heute weh.'],
    [1,1,'Mein Hals tut seit gestern weh.','Mein Hals tut seit morgen weh.'],
    [1,4,'Geht es bitte morgen mit einem Termin?','Geht es bitte heute mit einem Termin?'],
    [1,4,'Und morgen, bitte?','Und heute, bitte?'],
    [1,5,'Die Tablette nimmt sie jeden Abend.','Die Tablette nimmt sie jeden Morgen.'],
    [1,6,'Meine Hände tun heute sehr weh.','Meine Füße tun heute sehr weh.'],
  ]) {
    const turn = rounds[run][index-1];
    assert.equal(typedResult(turn,valid),'correct',valid);
    assert.equal(typedResult(turn,invalid),'wrong',invalid);
  }
});
test('the practice keeps politeness and daily timing attached to the right fact', () => {
  for (const [run,index,valid,invalid] of [
    [0,2,'Ich habe heute kein Fieber.','Ich habe heute Fieber.'],
    [0,4,'Bitte geben Sie mir einen Termin.','Bitte geben Sie meinem Bruder einen Termin.'],
    [0,4,'Geben Sie mir bitte einen Termin.','Sie geben mir einen Termin.'],
    [0,5,'Ana soll die Tablette jeden Tag am Morgen und am Abend nehmen.','Ana nimmt die Tablette täglich nur morgens.'],
    [1,4,'Dann hätte ich gern morgen einen Termin.','Dann hätte ich gern heute einen Termin.'],
    [1,4,'Bitte geben Sie mir für morgen einen Termin.','Bitte geben Sie mir für heute einen Termin.'],
    [1,5,'Ana nimmt die Tablette abends, jeden Tag.','Ana nimmt die Tablette morgens, jeden Tag.'],
    [1,5,'Ana nimmt die Tablette jeden Tag abends.','Ana nimmt die Tablette jeden Tag mittags.'],
  ]) {
    const turn = rounds[run][index-1];
    assert.equal(typedResult(turn,valid),'correct',valid);
    assert.equal(typedResult(turn,invalid),'wrong',invalid);
  }
});
test('one spelling slip in the assigned symptom gets the existing retry', () => {
  const turn = rounds[0][0];
  assert.equal(typedResult(turn,'Mein Kofp tut weh.'),'typo');
  assert.equal(typedResult(turn,'Mein Kof tut weh.'),'typo');
  assert.equal(typedResult(turn,'Mein Kopf tut weh.'),'correct');
  assert.equal(typedResult(turn,'Mein Hals tut weh.'),'wrong');
});
test('the card and appointment context survive ordinary compound and two-sentence replies', () => {
  for (const [run,index,valid,invalid] of [
    [0,3,'Ich habe meine Karte mitgebracht.','Ich habe die Karte meiner Schwester mitgebracht.'],
    [0,3,'Ja, ich habe meine Versichertenkarte heute mitgebracht.','Nein, ich habe meine Versichertenkarte heute mitgebracht.'],
    [1,3,'Hier, ich habe sie mitgebracht.','Hier, ich habe meine Bankkarte mitgebracht.'],
    [1,4,'Dann bitte einen Termin für morgen.','Dann bitte einen Termin für heute.'],
    [1,4,'Ich möchte bitte morgen kommen. Haben Sie einen Termin?','Ich möchte bitte heute kommen. Haben Sie einen Termin?'],
    [1,4,'Ich hätte morgen bitte einen Termin.','Ich hätte morgen einen Termin.'],
  ]) {
    const turn = rounds[run][index-1];
    assert.equal(typedResult(turn,valid),'correct',valid);
    assert.equal(typedResult(turn,invalid),'wrong',invalid);
  }
});
test('the recap refers to the given tablet times in both check rounds', () => {
  assert.match(spec.passed.de, /angegebenen Zeiten für die Tablette/u);
  assert.match(spec.passed.en, /given times for the tablet/u);
  assert.match(spec.shown[3].de, /angegebenen Zeiten für die Tablette/u);
  assert.match(spec.shown[3].en, /given times for the tablet/u);
});
test('clinic context resolves a card carried by the learner and an unambiguous date question', () => {
  for (const [run,index,valid,invalid] of [
    [0,3,'Ich habe sie in meiner Tasche.','Ich habe sie in ihrer Tasche.'],
    [0,3,'Sie ist in meiner Tasche.','Ich habe sie nicht in meiner Tasche.'],
    [0,3,'Ich habe sie in der Hand.','Ich habe ihre Karte in meiner Tasche.'],
    [1,4,'Geht es morgen, bitte?','Geht es heute, bitte?'],
    [1,4,'Geht es für morgen?','Geht es für übermorgen?'],
    [1,4,'Geht das auch morgen?','Geht es auch heute?'],
    [1,4,'Geht es erst morgen?','Es geht morgen.'],
    [1,4,'Geht es morgen, bitte?','Wie geht es morgen?'],
  ]) {
    const turn = rounds[run][index-1];
    assert.equal(typedResult(turn,valid),'correct',valid);
    assert.equal(typedResult(turn,invalid),'wrong',invalid);
  }
  assert.equal(typedResult(rounds[0][3],'Geht es morgen, bitte?'),'wrong');
  assert.equal(typedResult(rounds[1][3],'Geht es morgen oder übermorgen?'),'beyond');
});

test('clinic appointment replies can omit the noun while preserving case and the requested day', () => {
  for (const [run,index,valid,invalid] of [
    [0,4,'Kann ich ihn bitte bekommen?','Kann ich sie bitte bekommen?'],
    [0,4,'Können Sie mir bitte einen geben?','Können Sie mir bitte eine geben?'],
    [0,4,'Haben Sie einen?','Ich habe ihn bekommen.'],
    [1,4,'Können Sie mir bitte einen für morgen geben?','Können Sie mir bitte einen für heute geben?'],
    [1,4,'Können Sie mir bitte einen für morgen geben?','Können Sie mir bitte einer für morgen geben?'],
    [1,4,'Können Sie mir bitte einen für morgen geben?','Können Sie ihm bitte einen für morgen geben?'],
    [1,4,'Ist morgen einer frei?','Ist er morgen frei?'],
    [1,4,'Einen für morgen, bitte.','Einen für heute, bitte.'],
  ]) {
    const turn = rounds[run][index-1];
    assert.equal(typedResult(turn,valid),'correct',valid);
    assert.equal(typedResult(turn,invalid),'wrong',invalid);
  }
});

test('clinic booking questions ask for a new appointment for the learner on the required day', () => {
  for (const [run,index,valid,invalid] of [
    [0,4,'Können wir einen Termin vereinbaren?','Müssen wir einen Termin vereinbaren?'],
    [0,4,'Könnten Sie mir einen Termin anbieten?','Könnten Sie meiner Schwester einen Termin anbieten?'],
    [0,4,'Bekomme ich einen Termin?','Habe ich einen Termin?'],
    [0,4,'Kann ich einen Termin ausmachen?','Soll ich einen Termin absagen?'],
    [0,4,'Darf ich einen Termin vereinbaren?','Müssen Sie einen Termin bekommen?'],
    [0,4,'Ich wünsche mir einen Termin.','Ich wünsche meiner Schwester einen Termin.'],
    [1,4,'Passt es Ihnen morgen?','Passt es Ihnen heute?'],
    [1,4,'Passt es morgen?','Passt es ihm morgen?'],
    [1,4,'Wie wäre es mit morgen?','Wie wäre es mit heute?'],
    [1,4,'Gibt es morgen noch etwas?','Gibt es heute noch etwas?'],
    [1,4,'Ist bei Ihnen morgen ein Termin frei?','Ist bei Ihnen heute ein Termin frei?'],
  ]) {
    const turn = rounds[run][index-1];
    assert.equal(typedResult(turn,valid),'correct',valid);
    assert.equal(typedResult(turn,invalid),'wrong',invalid);
  }
});

test('current symptoms and a daily schedule keep their time phrases together', () => {
  for (const [run,index,valid,invalid] of [
    [1,1,'Der Hals tut mir seit heute Morgen weh.','Der Hals tut mir seit morgen weh.'],
    [1,1,'Der Hals tut mir seit gestern Abend weh.','Der Hals tut mir morgen Abend weh.'],
    [1,1,'Mein Hals tut mir seit zwei Tagen weh.','Mein Rücken tut mir seit zwei Tagen weh.'],
    [1,1,'Mein Hals tut schon seit heute Morgen weh.','Mein Rücken tut schon seit heute Morgen weh.'],
    [0,2,'Ich habe überhaupt kein Fieber.','Ich habe überhaupt Fieber.'],
    [0,3,'Ich trage die Versichertenkarte bei mir.','Ich trage die Versichertenkarte bei ihr.'],
    [1,3,'Bitte nehmen Sie meine Karte.','Bitte nehmen Sie meine Bankkarte.'],
    [1,3,'Hier können Sie meine Karte sehen.','Warum nehmen Sie bitte meine Karte?'],
    [0,5,'Sie nimmt sie am Morgen und wieder am Abend.','Sie nimmt sie am Morgen und wieder am Mittag.'],
    [1,5,'Jeden Tag am Abend nimmt sie die Tablette ein.','Jeden Tag am Morgen nimmt sie die Tablette ein.'],
    [1,5,'Jeden Tag am Abend nimmt sie die Tablette ein.','Jeden Tag am Abend nimmt Lena die Tablette ein.'],
  ]) {
    const turn = rounds[run][index-1];
    assert.equal(typedResult(turn,valid),'correct',valid);
    assert.equal(typedResult(turn,invalid),'wrong',invalid);
  }
  assert.equal(typedResult(rounds[1][4],'Ana nimmt die Tablette jeden Abent.'),'typo');
  assert.equal(typedResult(rounds[1][4],'Lena nimmt die Tablette jeden Abent.'),'wrong');
  assert.equal(typedResult(rounds[1][4],'Ana nimmt die Tablette jeden Abent und Morgen.'),'wrong');
});

test('clinic schedule resolves a tablet pointer and verifies a transposed final pair before a retry', () => {
  const first = rounds[0][4];
  const retake = rounds[1][4];
  assert.equal(typedResult(first,'Die nimmt sie jeden Morgen und jeden Abend.'),'correct');
  assert.equal(typedResult(first,'Die nimmt Ana jeden Morgen und jeden Abend.'),'correct');
  assert.equal(typedResult(first,'Ana nimmt die morgens und abends.'),'correct');
  assert.equal(typedResult(first,'Die nimmt Lena jeden Morgen und jeden Abend.'),'wrong');
  assert.equal(typedResult(first,'Ana nimmt Sie morgens und abends.'),'wrong');
  assert.equal(typedResult(retake,'Die nimmt Ana jeden Morgen und jeden Abend.'),'wrong');
  assert.equal(typedResult(first,'Ana nimmt die Tablette jeden Morgne und jeden Abend.'),'typo');
  assert.equal(typedResult(first,'Ana nimmt die Tablette jeden Morgne.'),'wrong');
  assert.equal(typedResult(retake,'Ana nimmt der Tablette jeden Abend.'),'wrong');
  assert.equal(wrongReason(retake,'Ana nimmt der Tablette jeden Abend.'),'article');
});
