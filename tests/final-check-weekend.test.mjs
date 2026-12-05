import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CURRICULUM_A12 as curriculum } from '../src/data/curricula/a12.js';
import { capitalsOnly, checkTurns, courseLexicon, modelAnswer, spokenShown, typedResult, wrongReason } from '../src/lib/lesson/finalCheck.js';
import { checkAnswer, checkOptionsFor } from '../src/lib/lesson/check.js';
import { readFileSync } from 'node:fs';
import buildLesson from '../src/lib/lesson/buildLesson.js';

const spec = { ...curriculum.lektionen[4].guided.check, lexicon: courseLexicon(curriculum) };
const rounds = [0, 1].map(run => checkTurns(spec, run));

const conversationPairs = [
  [0,1,"Wann fährt der Zug nach Köln?","Wann kommt der Zug in Köln an?"],
  [0,1,"Um wie viel Uhr fährt der Zug nach Köln ab?","Der Zug fährt um zehn nach Köln."],
  [0,1,"Wann fährt er ab?","Wann fahren sie nach Köln?"],
  [0,1,"Wann geht der Zug nach Köln?","Wie oft fährt der Zug nach Köln?"],
  [0,1,"Wann ist die Abfahrt nach Köln?","Wann ist die Abfahrt nach Bremen?"],
  [0,1,"Wann fährt der Zug ab?","Wohin fährt der Zug?"],
  [0,2,"Der Zug fährt um acht Uhr ab.","Der Zug kommt um acht Uhr an."],
  [0,2,"Um 08:00 fährt der Zug.","Um 20:00 fährt der Zug."],
  [0,2,"Der Zug nach Köln fährt um acht.","Der Zug nach Bremen fährt um acht."],
  [0,2,"Er fährt um acht Uhr.","Um acht Uhr."],
  [0,2,"Die Abfahrt ist um acht Uhr.","Die Fahrt dauert acht Stunden."],
  [0,2,"Der Zug fährt um acht Uhr morgens.","Der Zug fährt um acht Uhr abends."],
  [0,3,"Wann fährt der Bus zum Bahnhof?","Wie lange fährt der Bus zum Bahnhof?"],
  [0,3,"Um wie viel Uhr fährt der Bus ab?","Fährt der Bus um halb acht?"],
  [0,3,"Wann fährt er zum Bahnhof?","Wann fährt er zur Apotheke?"],
  [0,3,"Wann geht der Bus?","Wann kommt der Bus am Bahnhof an?"],
  [0,4,"Der Bus fährt um halb acht.","Der Bus fährt um halb neun."],
  [0,4,"Um sieben Uhr dreißig fährt der Bus.","Um acht Uhr dreißig fährt der Bus."],
  [0,4,"Der Bus fährt um 7:30 ab.","Der Bus fährt um 19:30 ab."],
  [0,4,"Er fährt um halb acht ab.","Der Zug fährt um halb acht ab."],
  [0,4,"Die Abfahrt ist um halb acht.","Halb acht."],
  [0,5,"Ich fahre oft mit dem Zug.","Ich fahre nie mit dem Zug."],
  [0,5,"Oft.","Nicht oft."],
  [0,5,"Ich nehme oft den Zug.","Ich nehme oft den Bus."],
  [0,5,"Oft fahre ich mit der Bahn.","Oft fährt sie mit der Bahn."],
  [0,5,"Mit dem Zug fahre ich sehr oft.","Mit den Zug fahre ich sehr oft."],
  [0,6,"Gehen wir am Samstag zusammen zum Konzert?","Gehen wir am Sonntag zusammen zum Konzert?"],
  [0,6,"Wollen wir am Samstag zum Konzert gehen?","Wollen wir am Samstag ins Kino gehen?"],
  [0,6,"Möchten Sie am Samstag mit mir zum Konzert gehen?","Möchten du am Samstag mit mir zum Konzert gehen?"],
  [0,6,"Können wir am Samstag zusammen ins Konzert gehen?","Können wir am Samstag zusammen nicht ins Konzert gehen?"],
  [1,1,"Um wie viel Uhr fährt der Zug nach Bremen?","Um wie viel Uhr fährt der Zug nach Köln?"],
  [1,1,"Wann fährt der Zug ab?","Wann fährt Bus ab?"],
  [1,2,"Der Zug fährt um zehn Uhr.","Der Zug fährt um elf Uhr."],
  [1,2,"Um 10:00 fährt er ab.","Um zehn Uhr kommt er an."],
  [1,3,"Wann fährt der Bus zum Museum?","Wann fährt der Zug zum Museum?"],
  [1,3,"Um wie viel Uhr fährt der Bus ab?","Wo fährt der Bus ab?"],
  [1,4,"Der Bus fährt um elf Uhr.","Der Bus fährt nicht um elf Uhr."],
  [1,4,"Die Abfahrt ist um elf Uhr.","Die Fahrt dauert elf Minuten."],
  [1,5,"Ich nehme manchmal den Bus.","Ich nehme immer den Bus."],
  [1,5,"Manchmal fahre ich mit dem Bus.","Manchmal fahre ich mit dem Zug."],
  [1,6,"Wollen wir am Sonntag einen Ausflug machen?","Wollen wir am Samstag einen Ausflug machen?"],
  [1,6,"Möchten Sie am Sonntag einen Ausflug mit mir machen?","Möchten Sie am Sonntag einen Film mit mir sehen?"],
  [1,6,"Können wir am Sonntag einen Ausflug machen?","Können wir am Sonntag Ausflug machen?"],
];

test('learner wording earns credit only when it expresses the timetable or plan in its own run', () => {
  for (const [run, turn, right, wrong] of conversationPairs) {
    assert.equal(typedResult(rounds[run][turn - 1], right), 'correct', right);
    assert.equal(typedResult(rounds[run][turn - 1], wrong), 'wrong', wrong);
  }
});

test('both conversations accept their displayed models through typing and measured speech', () => {
  for (const turns of rounds) {
    assert.equal(turns.length, 6);
    for (const turn of turns) {
      const transcript = modelAnswer(turn);
      assert.equal(typedResult(turn, transcript), 'correct', transcript);
      assert.equal(spokenShown({ pct: 95, transcript }, turn), true, transcript);
      assert.equal(spokenShown({ pct: 95 }, turn), false);
      assert.equal(spokenShown({ pct: 100, transcript, selfConfirmed: true }, turn), false);
    }
  }
});

test('clock relations and sentence requirements stay separate from the stated time', () => {
  const turn = rounds[0][1];
  for (const answer of ['Der Zug fährt gegen acht Uhr.', 'Nach acht Uhr fährt der Zug.', 'Der Zug fährt um ungefähr acht Uhr ab.']) {
    assert.equal(typedResult(turn, answer), 'wrong', answer);
    assert.equal(wrongReason(turn, answer), 'word', answer);
  }
  assert.equal(wrongReason(turn, 'Um acht Uhr.'), 'missing');
  assert.equal(typedResult(turn, 'Morgens um acht Uhr fährt der Zug ab.'), 'correct');
});

test('the timetable gives distinct hints for a cap, spelling, a determiner and verb form', () => {
  const turn = rounds[0][0];
  assert.equal(typedResult(turn, 'Wann fährt der zug ab?'), 'typo');
  assert.equal(capitalsOnly(turn, 'Wann fährt der zug ab?'), true);
  assert.equal(typedResult(turn, 'Wann fährt der Zugg ab?'), 'typo');
  assert.equal(capitalsOnly(turn, 'Wann fährt der Zugg ab?'), false);
  assert.equal(typedResult(turn, 'Wann fährt der Zgu nach Köln?'), 'typo');
  assert.equal(capitalsOnly(turn, 'Wann fährt der Zgu nach Köln?'), false);
  assert.equal(wrongReason(turn, 'Wann fährt die Zug ab?'), 'article');
  assert.equal(wrongReason(turn, 'Wann fahren der Zug ab?'), 'agreement');
  assert.equal(wrongReason(turn, 'Wann der Zug fährt ab?'), 'order');
});

test('the travelers can ask for or give the departure using the journey already introduced', () => {
  for (const [run, index, right, wrong] of [
    [0, 0, 'Wann fahren wir mit dem Zug nach Köln?', 'Wann fahren wir mit dem Bus nach Köln?'],
    [0, 1, 'Wir fahren um acht Uhr mit dem Zug nach Köln.', 'Wir fahren um zehn Uhr mit dem Zug nach Köln.'],
    [0, 2, 'Wann ist die Abfahrt vom Bus?', 'Wann ist die Abfahrt vom Zug?'],
    [1, 0, 'Um wie viel Uhr fahren wir nach Bremen?', 'Um wie viel Uhr fahren wir nach Köln?'],
    [1, 3, 'Wir fahren um elf Uhr mit dem Bus zum Museum.', 'Wir fahren um elf Uhr mit dem Zug zum Museum.'],
    [1, 4, 'Ich fahre nur manchmal mit dem Bus.', 'Ich fahre sehr oft mit dem Bus.'],
    [1, 4, 'Mit dem Bus? Ja, manchmal.', 'Mit dem Auto? Ja, manchmal.'],
    [1, 5, 'Kommen Sie mit? Wir machen am Sonntag einen Ausflug.', 'Kommen Sie mit? Wir machen am Samstag einen Ausflug.'],
  ]) {
    const turn = rounds[run][index];
    assert.equal(typedResult(turn, right), 'correct', right);
    assert.equal(typedResult(turn, wrong), 'wrong', wrong);
  }
  assert.equal(wrongReason(rounds[1][3], 'Elf Uhr, zum Museum.'), 'missing');
});

test('a practice question explicitly asking for frequency distinguishes frequency from a point in time', () => {
  const pool = JSON.parse(readFileSync(new URL('../src/data/lessonPools/a12.json', import.meta.url), 'utf8'));
  const tasks = pool.items.filter(i => i.topic === 'question-words' && i.questionEn === 'Ask about frequency.');
  assert.ok(tasks.length > 0);
  for (const task of tasks) {
    assert.match(task.questionDe, /^Häufigkeit\./u);
    assert.ok(task.minLektion <= 5, 'the practice must be available in the lesson that teaches it');
    const options = checkOptionsFor(task);
    assert.equal(checkAnswer('Wie oft', task.accepted, options).result, 'correct');
    assert.equal(checkAnswer('Wie häufig', task.accepted, options).result, 'correct');
    assert.equal(checkAnswer('Wann', task.accepted, options).result, 'wrong');
  }
  const lesson = curriculum.lektionen[4];
  const ids = new Set(tasks.map(t => t.id));
  assert.ok([1, 2, 3].some(attempt => buildLesson({ curriculum, lektion: lesson, pool, attempt })
    .stages.find(s => s.kind === 'practice').items.some(i => ids.has(i.id))));
});

test('ordinary bare vehicle expressions and direct invitations still preserve the chosen vehicle and joint plan', () => {
  for (const [run, index, right, wrong] of [
    [0, 4, 'Ich fahre sehr oft Zug.', 'Ich fahre sehr oft Bus.'],
    [0, 4, 'Oft fahre ich Bahn.', 'Oft fahre ich mit Bahn.'],
    [1, 4, 'Manchmal fahre ich Bus.', 'Manchmal fahre ich den Bus.'],
    [1, 5, 'Am Sonntag machen wir beide einen Ausflug.', 'Am Samstag machen wir beide einen Ausflug.'],
    [1, 5, 'Haben Sie Lust, am Sonntag einen Ausflug zu machen?', 'Haben Sie Lust, am Samstag einen Ausflug zu machen?'],
  ]) {
    const turn = rounds[run][index];
    assert.equal(typedResult(turn, right), 'correct', right);
    assert.equal(typedResult(turn, wrong), 'wrong', wrong);
  }
});

test('ordinary replies keep the route, time and shared plan when they omit context or change phrasing', () => {
  const [ask, clock, , bus, habit, plan] = rounds[0];
  for (const [turn, right, wrong] of [
    [ask, 'Wann ist die Abfahrt des Zuges nach Köln?', 'Wann ist die Abfahrt des Busses nach Köln?'],
    [ask, 'Zu welcher Zeit fährt der Zug ab?', 'Zu welchem Bahnhof fährt der Zug?'],
    [ask, 'Wann, bitte?', 'Wann fährt der Zug von Köln ab?'],
    [clock, 'Die Uhrzeit ist acht Uhr.', 'Die Uhrzeit ist achtzehn Uhr.'],
    [bus, 'Die Abfahrt ist 07:30 Uhr.', 'Die Abfahrt ist 08:30 Uhr.'],
    [habit, 'Ich bin oft mit der Bahn unterwegs.', 'Ich bin oft mit dem Bus unterwegs.'],
    [plan, 'Konzert am Samstag?', 'Konzert am Sonntag?'],
    [plan, 'Am Samstag ins Konzert?', 'Am Sonntag ins Konzert?'],
    [plan, 'Wie wäre es mit einem Konzert am Samstag?', 'Wie wäre es mit einem Film am Samstag?'],
    [plan, 'Haben Sie Lust, am Samstag mit mir zum Konzert zu gehen?', 'Haben Sie Lust, am Sonntag mit mir zum Konzert zu gehen?'],
    [plan, 'Wir können am Samstag um sieben ins Konzert gehen.', 'Wir können am Sonntag um sieben ins Konzert gehen.'],
  ]) {
    assert.equal(typedResult(turn, right), 'correct', right);
    assert.equal(typedResult(turn, wrong), 'wrong', wrong);
  }
});

test('implicit departures and formal invitations use the facts established by the partner', () => {
  for (const [run, index, right, wrong] of [
    [1, 0, 'Wann geht es los?', 'Wann geht der Bus los?'],
    [1, 2, 'Wann ist die Busabfahrt?', 'Wann ist die Zugabfahrt?'],
    [0, 4, 'Oft mit dem Zug.', 'Oft mit dem Bus.'],
    [1, 4, 'Manchmal mit dem Bus.', 'Oft mit dem Bus.'],
    [0, 5, 'Möchten Sie am Samstag ins Konzert gehen?', 'Möchten Sie am Sonntag ins Konzert gehen?'],
    [0, 5, 'Wollen Sie am Samstag ins Konzert gehen?', 'Wollen Sie am Samstag ins Kino gehen?'],
    [0, 5, 'Kommen Sie am Samstag mit ins Konzert?', 'Kommen Sie am Samstag mit zum Bahnhof?'],
    [1, 5, 'Möchten Sie am Sonntag einen Ausflug machen?', 'Möchten Sie am Samstag einen Ausflug machen?'],
    [1, 5, 'Kommen Sie am Sonntag mit auf einen Ausflug?', 'Kommen Sie am Sonntag mit auf ein Konzert?'],
  ]) {
    const turn = rounds[run][index];
    assert.equal(typedResult(turn, right), 'correct', right);
    assert.equal(typedResult(turn, wrong), 'wrong', wrong);
  }
  assert.notEqual(typedResult(rounds[1][5], 'Möchten Sie am Sonntag allein einen Ausflug machen?'), 'correct');
});


test('travel with mit requires a dative article while the bare passenger expression stays correct', () => {
  for (const [run, bare, missing, correct] of [
    [0, 'Ich fahre ziemlich oft Zug.', 'Ich fahre ziemlich oft mit Zug.', 'Ich fahre ziemlich oft mit dem Zug.'],
    [1, 'Ich fahre manchmal gern Bus.', 'Ich fahre manchmal gern mit Bus.', 'Ich fahre manchmal gern mit dem Bus.'],
  ]) {
    const turn = rounds[run][4];
    assert.equal(wrongReason(turn, missing), 'article', missing);
    assert.equal(typedResult(turn, missing), 'wrong', missing);
    assert.equal(typedResult(turn, bare), 'correct', bare);
    assert.equal(typedResult(turn, correct), 'correct', correct);
  }
});

test('departures can attach the vehicle and destination to the event while keeping the exact clock', () => {
  for (const [run, index, right, wrong] of [
    [0, 2, 'Wann geht es mit dem Bus los?', 'Wann geht es mit dem Zug los?'],
    [0, 2, 'Wann geht es mit dem Bus zum Bahnhof los?', 'Wann geht es mit dem Bus zum Museum los?'],
    [0, 3, 'Unser Bus fährt schon um halb acht los.', 'Unser Bus fährt schon um acht Uhr los.'],
    [1, 0, 'Wann fahren wir los nach Bremen?', 'Wann fahren wir los nach Köln?'],
    [1, 1, 'Unser Zug fährt erst um zehn Uhr.', 'Unser Zug fährt erst um elf Uhr.'],
    [1, 2, 'Wann ist denn die Abfahrt mit dem Bus?', 'Wann ist denn die Abfahrt mit dem Zug?'],
    [1, 2, 'Wann geht es los zum Museum?', 'Wann geht es los zum Bahnhof?'],
  ]) {
    const turn = rounds[run][index];
    assert.equal(typedResult(turn, right), 'correct', right);
    assert.equal(typedResult(turn, wrong), 'wrong', wrong);
  }
});

test('a frequency confirmation and a choice of outing phrasing leave the intended fact intact', () => {
  for (const [run, index, right, wrong] of [
    [0, 5, 'Haben Sie Lust auf ein Konzert am Samstag?', 'Haben Sie Lust auf einen Film am Samstag?'],
    [1, 4, 'Manchmal mit dem Bus, ja.', 'Immer mit dem Bus, ja.'],
    [1, 5, 'Haben Sie am Sonntag Lust auf einen Ausflug?', 'Haben Sie am Samstag Lust auf einen Ausflug?'],
    [1, 5, 'Kommen Sie am Sonntag zu einem kleinen Ausflug mit?', 'Kommen Sie am Sonntag zu einem Konzert mit?'],
  ]) {
    const turn = rounds[run][index];
    assert.equal(typedResult(turn, right), 'correct', right);
    assert.equal(typedResult(turn, wrong), 'wrong', wrong);
  }
});

test('boarding context and polite attendance keep the vehicle and outing roles separate', () => {
  for (const [run, index, right, wrong] of [
    [0, 0, 'Wann geht es im Zug nach Köln los?', 'Wann geht es im Bus nach Köln los?'],
    [0, 0, 'Wann geht es im Zug los?', 'Wann geht es im Taxi los?'],
    [0, 0, 'Wann fahren wir im Zug nach Köln los?', 'Wann fahren wir im Zug nach Bremen los?'],
    [0, 2, 'Wann geht es im Bus zum Bahnhof los?', 'Wann geht es im Zug zum Bahnhof los?'],
    [0, 5, 'Möchten Sie am Samstag zum Konzert kommen?', 'Möchten Sie am Sonntag zum Konzert kommen?'],
    [1, 5, 'Haben Sie am Sonntag Lust auf einen gemeinsamen Ausflug?', 'Haben Sie am Samstag Lust auf einen gemeinsamen Ausflug?'],
  ]) {
    const turn = rounds[run][index];
    assert.equal(typedResult(turn, right), 'correct', right);
    assert.equal(typedResult(turn, wrong), 'wrong', wrong);
  }
});

test('a contradicted habit is not credited and a clear correction still describes the right habit', () => {
  const frequent = rounds[0][4];
  const occasional = rounds[1][4];
  assert.equal(typedResult(frequent, 'Nein, ich fahre oft mit dem Zug.'), 'wrong');
  assert.equal(typedResult(frequent, 'Nein, oft mit dem Zug.'), 'wrong');
  assert.equal(wrongReason(frequent, 'Nein, oft mit dem Zug.'), 'task');
  assert.equal(typedResult(frequent, 'Zug fahre ich oft, auch am Wochenende.'), 'correct');
  assert.equal(typedResult(occasional, 'Nein, nicht oft. Manchmal mit dem Bus.'), 'correct');
  assert.equal(typedResult(occasional, 'Nein, nicht oft. Immer mit dem Bus.'), 'wrong');
});

test('indirect departure questions and named services retain the right destination, vehicle and exact time', () => {
  for (const [run, index, right, wrong] of [
    [0, 0, 'Wissen Sie, wann der Zug nach Köln abfährt?', 'Wissen Sie, wann der Zug nach Bremen abfährt?'],
    [0, 1, 'Wir nehmen um acht Uhr den Zug nach Köln.', 'Wir nehmen um neun Uhr den Zug nach Köln.'],
    [0, 2, 'Kann ich fragen, wann der Bus abfährt?', 'Kann ich fragen, wann der Zug abfährt?'],
    [0, 2, 'Wann fährt der Bus eigentlich los?', 'Wann fährt der Zug eigentlich los?'],
    [1, 3, 'Elf Uhr ist die Abfahrtszeit für den Bus.', 'Elf Uhr ist die Abfahrtszeit für den Zug.'],
  ]) {
    const turn = rounds[run][index];
    assert.equal(typedResult(turn, right), 'correct', right);
    assert.equal(typedResult(turn, wrong), 'wrong', wrong);
  }
});

test('an outing can be proposed as an idea or include a mode of transport', () => {
  for (const [run, right, wrong] of [
    [0, 'Wollen Sie am Samstag mit dem Bus ins Konzert fahren?', 'Wollen Sie am Sonntag mit dem Bus ins Konzert fahren?'],
    [0, 'Am Samstag wäre ein Konzert schön.', 'Am Samstag wäre ein Film schön.'],
    [1, 'Ein Ausflug am Sonntag wäre schön.', 'Ein Ausflug am Samstag wäre schön.'],
    [1, 'Was halten Sie von einem Ausflug am Sonntag?', 'Was halten Sie von einem Konzert am Sonntag?'],
  ]) {
    const turn = rounds[run][5];
    assert.equal(typedResult(turn, right), 'correct', right);
    assert.equal(typedResult(turn, wrong), 'wrong', wrong);
  }
});


test('a shared timetable question and a short spoken clock keep the journey facts', () => {
  for (const [run, index, right, wrong] of [
    [1, 0, 'Wann können wir mit dem Zug nach Bremen fahren?', 'Wann können wir mit dem Bus nach Bremen fahren?'],
    [1, 0, 'Wann können wir nach Bremen fahren?', 'Wann wollen wir nach Bremen fahren?'],
    [0, 0, 'Können Sie uns sagen, wann der Zug nach Köln losfährt?', 'Können Sie uns sagen, wann der Zug nach Bremen losfährt?'],
    [0, 3, 'Der Bus zum Bahnhof fährt um sieben dreißig.', 'Der Bus zum Bahnhof fährt um sieben vierzig.'],
    [0, 4, 'Ich fahre auch oft Zug.', 'Ich fahre auch oft Bus.'],
    [1, 4, 'Ich fahre auch manchmal Bus.', 'Ich fahre auch immer Bus.'],
  ]) {
    const turn = rounds[run][index];
    assert.equal(typedResult(turn, right), 'correct', right);
    assert.equal(typedResult(turn, wrong), 'wrong', wrong);
  }
  assert.equal(spokenShown({ pct: 95, transcript: 'Der Bus fährt um sieben dreißig.' }, rounds[0][3]), true);
});

test('a direct invitation and an explicit frequency correction still name the right facts', () => {
  for (const [run,index,valid,invalid] of [
    [0,5,'Kommen Sie am Samstag bitte zum Konzert?','Kommen Sie am Sonntag bitte zum Konzert?'],
    [1,5,'Kommen Sie am Sonntag zu einem Ausflug?','Kommen Sie am Sonntag zu einem Konzert?'],
    [1,5,'Haben Sie am Sonntag Lust auf einen Ausflug mit mir?','Haben Sie am Sonntag Lust auf einen Ausflug mit ihm?'],
    [1,4,'Ich fahre nicht oft, sondern manchmal mit dem Bus.','Ich fahre nicht manchmal, sondern oft mit dem Bus.'],
    [1,4,'Ich fahre mit dem Bus nicht oft, sondern manchmal.','Ich fahre mit dem Zug nicht oft, sondern manchmal.'],
    [1,4,'Nein, ich fahre nicht oft, sondern manchmal Bus.','Nein, ich fahre oft mit dem Bus.'],
  ]) {
    const turn = rounds[run][index];
    assert.equal(typedResult(turn,valid),'correct',valid);
    assert.equal(typedResult(turn,invalid),'wrong',invalid);
  }
});
test('directional outing proposals keep the same activity, day and affirmative habit', () => {
  for (const [run,index,valid,invalid] of [
    [1,5,'Gehen wir am Sonntag zusammen auf einen Ausflug?','Gehen wir am Samstag zusammen auf einen Ausflug?'],
    [1,5,'Wollen wir am Sonntag auf einen Ausflug gehen?','Wollen wir am Sonntag in einen Ausflug gehen?'],
    [1,5,'Wie finden Sie einen Ausflug am Sonntag?','Wie finden Sie einen Ausflug am Samstag?'],
    [0,5,'Gehen wir am Samstag gemeinsam zum Konzert?','Gehen wir am Samstag gemeinsam zum Museum?'],
    [1,4,'Ich fahre nicht oft, aber manchmal mit dem Bus.','Ich fahre nicht manchmal, aber oft mit dem Bus.'],
    [0,4,'Ich bin oft im Zug.','Ich bin oft im Auto.'],
    [0,0,'Wann kann man mit dem Zug nach Köln fahren?','Wann kann man mit dem Bus nach Köln fahren?'],
    [0,1,'Man kann um acht Uhr mit dem Zug nach Köln fahren.','Man kann um neun Uhr mit dem Zug nach Köln fahren.'],
  ]) {
    const turn = rounds[run][index];
    assert.equal(typedResult(turn,valid),'correct',valid);
    assert.equal(typedResult(turn,invalid),'wrong',invalid);
  }
});