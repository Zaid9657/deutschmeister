import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CURRICULUM_A12 as curriculum } from '../src/data/curricula/a12.js';
import { checkTurns, courseLexicon, modelAnswer, spokenShown, typedResult } from '../src/lib/lesson/finalCheck.js';
import { taskArabic } from '../src/lib/lesson/arabicHelp.js';

const spec = { ...curriculum.lektionen[8].guided.check, lexicon: courseLexicon(curriculum) };
const rounds = [0, 1].map(run => checkTurns(spec, run));

const examples = [
  [0,1,"Ist Radfahren hier erlaubt?","Ist Parken hier erlaubt?"],
  [0,2,"Hier darf niemand Rad fahren.","Hier darf man Rad fahren."],
  [0,3,"Am Platz muss ich langsam zu Fuß gehen.","Am Bahnhof muss ich langsam zu Fuß gehen."],
  [0,4,"An welcher Haltestelle muss ich einsteigen?","An welcher Haltestelle muss ich aussteigen?"],
  [0,4,"Wo steigt man ein?","Wo steigt man aus?"],
  [0,5,"Den Müll muss man mit nach Hause nehmen.","Den Müll muss man am Bahnhof lassen."],
  [0,6,"Der Bus fährt zwischen sieben und zehn Uhr.","Der Bus fährt zwischen sieben und elf Uhr."],
  [0,6,"Sieben bis zehn Uhr.","Sieben bis elf Uhr."],
  [1,1,"Ist es erlaubt, hier langsam zu laufen?","Ist es erlaubt, hier schnell zu laufen?"],
  [1,2,"Hier ist es verboten, schnell zu laufen.","Hier ist es erlaubt, schnell zu laufen."],
  [1,2,"Hier darf man nur langsam laufen.","Am Bahnhof darf man nur langsam laufen."],
  [1,3,"Ich soll am Bahnhof aussteigen.","Ich soll am Bahnhof einsteigen."],
  [1,5,"Der Müll kommt mit.","Der Müll bleibt hier."],
  [1,6,"Ab acht kann ich in den Bus einsteigen.","Ab acht kann ich in den Zug einsteigen."],
  [0,1,"Darf ich hier mit dem Fahrrad fahren?","Darf ich hier mit dem Taxi fahren?"],
  [0,1,"Ist Fahrradfahren hier erlaubt?","Ist Parken hier erlaubt?"],
  [0,1,"Kann ich hier Rad fahren?","Muss ich hier Rad fahren?"],
  [0,2,"Hier darf man nicht mit dem Fahrrad fahren.","Hier darf man mit dem Fahrrad fahren."],
  [0,2,"Fahrradfahren ist hier verboten.","Taxifahren ist hier verboten."],
  [0,2,"Ich darf hier nicht Rad fahren.","Ich darf hier Rad fahren."],
  [0,3,"Ich muss langsam laufen.","Ich muss schnell laufen."],
  [0,3,"Ich muss dort langsam gehen.","Ich darf dort langsam gehen."],
  [0,3,"Am Platz muss ich langsam laufen.","Am Platz muss er langsam laufen."],
  [0,4,"Wo soll ich einsteigen?","Wo soll ich aussteigen?"],
  [0,4,"Wo kann ich in den Bus einsteigen?","Wann kann ich in den Bus einsteigen?"],
  [0,4,"Wo steige ich ein?","Wie steige ich ein?"],
  [0,5,"Ich muss den Müll nach Hause nehmen.","Ich muss den Müll in die Garage nehmen."],
  [0,5,"Den Müll nehme ich nach Hause.","Den Koffer nehme ich nach Hause."],
  [0,5,"Nach Hause.","Zu Hause."],
  [0,6,"Der Bus fährt von sieben bis zehn Uhr.","Der Bus fährt von sieben bis neun Uhr."],
  [0,6,"Von sieben bis zehn Uhr.","Von sechs bis zehn Uhr."],
  [0,6,"Der Bus fährt von 07:00 bis 10:00.","Der Bus fährt um sieben Uhr."],
  [1,1,"Darf ich hier langsam laufen?","Darf ich hier schnell laufen?"],
  [1,1,"Darf ich hier langsam gehen?","Soll ich hier langsam gehen?"],
  [1,2,"Hier darf man nicht schnell laufen.","Hier darf man nicht langsam laufen."],
  [1,2,"Ich darf hier nicht schnell laufen.","Ich darf hier schnell laufen."],
  [1,3,"Ich muss am Bahnhof aussteigen.","Ich muss am Flughafen aussteigen."],
  [1,3,"Am Bahnhof muss ich aussteigen.","Am Bahnhof muss ich einsteigen."],
  [1,4,"Wo soll ich aussteigen?","Wann soll ich aussteigen?"],
  [1,4,"Wo steige ich aus?","Wo steigen Sie aus?"],
  [1,5,"Ich muss den Müll mitnehmen.","Ich muss den Müll liegen lassen."],
  [1,5,"Ich nehme ihn mit.","Ich nehme das Fahrrad mit."],
  [1,6,"Ich kann ab acht Uhr einsteigen.","Ich kann um acht Uhr aussteigen."],
  [1,6,"Ab acht Uhr.","Bis acht Uhr."],
  [1,6,"Ab 08:00 Uhr kann ich einsteigen.","Ab 09:00 Uhr kann ich einsteigen."],
];

test('Lektion 9 distinguishes a correct answer in the story from a changed fact or form', () => {
  for (const [run, index, right, wrong] of examples) {
    const turn = rounds[run][index - 1];
    assert.equal(typedResult(turn, right), 'correct', right);
    assert.equal(typedResult(turn, wrong), 'wrong', wrong);
  }
});

test('Lektion 9 grades the displayed models through both typed and measured spoken checks', () => {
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

test('the street replies keep the rule, station and timetable facts', () => {
  for (const [run,index,valid,invalid] of [
    [0,1,'Darf man auf dem Platz mit dem Fahrrad fahren?','Darf man am Bahnhof mit dem Fahrrad fahren?'],
    [0,4,'Können Sie mir sagen, wo ich einsteigen soll?','Können Sie mir sagen, wann ich einsteigen soll?'],
    [1,4,'Könnten Sie mir sagen, an welcher Station ich aussteigen muss?','Könnten Sie mir sagen, an welcher Station ich einsteigen muss?'],
    [1,6,'Erst ab acht Uhr.','Schon ab sieben Uhr.'],
    [1,6,'Ab acht Uhr darf ich einsteigen.','Ab acht Uhr will ich einsteigen.'],
    [1,6,'Ab acht morgens kann ich einsteigen.','Ab acht abends kann ich einsteigen.'],
  ]) {
    const turn = rounds[run][index-1];
    assert.equal(typedResult(turn,valid),'correct',valid);
    assert.equal(typedResult(turn,invalid),'wrong',invalid);
  }
});

test('only the requested facts earn credit when the learner joins properties or names', () => {
  for (const [run, index, valid, invalid] of [
    [1,3,"Ich muss am Bahnhof aussteigen.","Ich muss am Bahnhof aussteigen und einsteigen."],
    [0,3,"Ich muss langsam laufen.","Ich muss langsam und schnell laufen."],
  ]) {
    const turn = rounds[run][index - 1];
    assert.equal(typedResult(turn, valid), 'correct', valid);
    assert.notEqual(typedResult(turn, invalid), 'correct', invalid);
  }
});

test('street checks accept other sentence forms only when they keep each required fact', () => {
  for (const [run, index, valid, invalid] of [
    [0,1,'Hier mit dem Fahrrad fahren, ist das erlaubt?','Hier mit dem Taxi fahren, ist das erlaubt?'],
    [0,3,'Langsam laufen.','Schnell laufen.'],
    [0,5,'Den Müll nehme ich mit nach Hause.','Den Koffer nehme ich mit nach Hause.'],
    [0,5,'Ich nehme meinen Müll mit nach Hause.','Ich nehme meinen Müll mit zur Garage.'],
    [0,5,'Der Müll muss mit nach Hause.','Der Müll muss zum Bahnhof.'],
    [0,5,'Der Müll muss nach Hause.','Der Müll muss nicht nach Hause.'],
    [0,4,'Wo einsteigen?','Wo aussteigen?'],
    [0,2,'Ich darf hier heute nicht mit dem Fahrrad fahren.','Ich darf hier heute mit dem Fahrrad fahren.'],
    [1,1,'Langsam laufen, darf ich das hier?','Schnell laufen, darf ich das hier?'],
    [1,2,'Schnelles Laufen ist hier nicht erlaubt.','Langsames Laufen ist hier nicht erlaubt.'],
    [1,2,'Schnell laufen ist hier verboten.','Langsam laufen ist hier verboten.'],
    [1,2,'Ich darf hier also nicht schnell laufen.','Ich darf hier also schnell laufen.'],
    [1,3,'Am Bahnhof muss ich aus dem Bus steigen.','Am Bahnhof muss ich aus dem Zug steigen.'],
    [1,3,'Am Bahnhof aussteigen.','Am Flughafen aussteigen.'],
    [0,3,'Ich laufe dort langsam.','Ich laufe dort schnell.'],
    [0,3,'Dort gehe ich langsam.','Ich möchte dort langsam gehen.'],
    [1,3,'Ich steige am Bahnhof aus.','Ich steige am Flughafen aus.'],
    [1,3,'Am Bahnhof steige ich aus.','Am Bahnhof steige ich ein.'],
    [1,3,'Ich steige am Bahnhof aus dem Bus aus.','Ich steige am Bahnhof aus dem Zug aus.'],
    [1,5,'Den Müll mitnehmen.','Den Koffer mitnehmen.'],
    [1,5,'Der Müll muss mit.','Der Koffer muss mit.'],
    [1,5,'Mitnehmen.','Hier lassen.'],
    [1,4,'Wo aussteigen?','Wo einsteigen?'],
    [1,5,'Ich muss den Müll mit nach Hause nehmen.','Ich muss den Müll nicht mit nach Hause nehmen.'],
    [1,6,'Einsteigen kann ich ab acht Uhr.','Einsteigen will ich ab acht Uhr.'],
    [1,6,'Ab acht Uhr ist das Einsteigen möglich.','Ab neun Uhr ist das Einsteigen möglich.'],
  ]) {
    const turn = rounds[run][index - 1];
    assert.equal(typedResult(turn, valid), 'correct', valid);
    assert.notEqual(typedResult(turn, invalid), 'correct', invalid);
  }
});

test('the street modal notice distinguishes statements and yes-no questions in its three versions', () => {
  const { notice } = curriculum.lektionen[8];
  assert.match(notice.bodyDe, /In Aussagen.*In Ja\/Nein-Fragen.*Darf ich hier fahren\?/u);
  assert.match(notice.bodyEn, /In statements.*In yes-no questions.*Darf ich hier fahren\?/u);
  assert.match(notice.bodyAr, /الجملة الخبرية.*سؤال نعم أو لا.*Darf ich hier fahren\?/u);
  assert.equal(taskArabic(notice.bodyEn), notice.bodyAr);
});
