import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CURRICULA } from '../src/data/curricula/index.js';
import { checkTurns, courseLexicon, typedResult, wrongReason, modelAnswer, spokenShown, BEYOND, uncheckedWords } from '../src/lib/lesson/finalCheck.js';

const routeTurns = Object.values(CURRICULA).flatMap(c => c.lektionen.filter(l => l.flow === 'guided').flatMap(l => [0, 1, 2].flatMap(round =>
  checkTurns({ ...l.guided.check, lexicon: courseLexicon(c) }, round).filter(t => t.meaning?.domain === 'route'))));

test('route rules verify all built models and contraction expansions in typing and recognised speech', () => {
  assert.ok(routeTurns.length >= 24);
  for (const t of routeTurns) {
    const model = modelAnswer(t);
    for (const a of [model, model.replace(/zum/g, 'zu dem').replace(/zur/g, 'zu der').replace(/am /g, 'an dem ')]) {
      assert.equal(typedResult(t, a), 'correct', t.taskEn + ': ' + a);
      assert.equal(spokenShown({ pct: 0.1, transcript: a }, t), true, 'meaning, not a word-overlap score');
      assert.equal(spokenShown({ pct: 1, transcript: a, selfConfirmed: true }, t), false);
      assert.deepEqual(uncheckedWords(t, a), []);
    }
  }
});

test('route meanings compose over destination, location, sequence and register rather than a sentence list', () => {
  const sample = routeTurns.find(t => t.meaning.act === 'askWay');
  for (const [target, article, contraction] of [['Rathaus', 'das', 'zum'], ['Kirche', 'die', 'zur'], ['Bahnhof', 'der', 'zum'], ['Apotheke', 'die', 'zur']]) {
    const t = { ...sample, meaning: { ...sample.meaning, target } };
    for (const a of ['Entschuldigung, wo ist ' + article + ' ' + target + '?', 'Wie komme ich bitte ' + contraction + ' ' + target + '?',
      'Können Sie mir bitte den Weg ' + contraction + ' ' + target + ' sagen?']) assert.equal(typedResult(t, a), 'correct', a);
    const wrong = 'Wie komme ich ' + (contraction === 'zur' ? 'zum' : 'zur') + ' ' + target + '?';
    assert.equal(typedResult(t, wrong), 'wrong', wrong);
    assert.ok(wrongReason(t, wrong));
  }
  const route = routeTurns.find(t => t.meaning.act === 'route');
  assert.equal(typedResult(route, 'Zuerst gehen Sie geradeaus und dann nach links.'), 'correct');
  assert.equal(typedResult(route, 'Sie gehen erst geradeaus und dann links.'), 'correct');
  assert.equal(typedResult(route, 'Gehen Sie zuerst links und dann geradeaus.'), 'wrong');
  assert.equal(typedResult(route, 'Gehen du zuerst geradeaus und dann links.'), 'wrong');
  assert.equal(wrongReason(route, 'Gehen du zuerst geradeaus und dann links.'), 'address');
  assert.equal(typedResult(route, 'Zuerst Sie gehen geradeaus und dann links.'), 'wrong');
});

test('unsupported route German stays unverified, and extra or contradictory information is never praised', () => {
  const t = routeTurns.find(t => t.meaning.act === 'askWay');
  assert.equal(typedResult(t, 'Würden Sie mir freundlicherweise die Route zum Rathaus erläutern?'), BEYOND);
  for (const a of ['Wie komme ich nicht zum Rathaus?', 'Wie komme ich zum Rathaus und dann nach Hamburg?',
    'Wie komme ich zum Rathaus? Die Haltestelle ist am Mond.', 'Wo ist der Rathaus?', 'Wie kommen ich zum Rathaus?']) {
    assert.notEqual(typedResult(t, a), 'correct', a);
  }
  const stop = routeTurns.find(t => t.meaning.act === 'stop');
  assert.equal(typedResult(stop, 'Die Straßenbahnhaltestelle liegt am Platz.'), 'correct');
  assert.equal(typedResult(stop, 'Sie ist an dem Platz.'), 'correct');
  assert.notEqual(typedResult(stop, 'Die Haltestelle ist am Platz und an der Ecke.'), 'correct');
  assert.equal(typedResult(stop, 'Die Haltestelle ist an die Platz.'), 'wrong');
});

test('route capitalisation gets one TYPO retry; speech verifies the same wording', () => {
  const t = routeTurns.find(t => t.meaning.act === 'askWay');
  assert.equal(typedResult(t, 'wie komme ich zum rathaus?'), 'typo');
  assert.equal(spokenShown({ pct: 1, transcript: 'wie komme ich zum rathaus?' }, t), true);
  const stop = routeTurns.find(t => t.meaning.act === 'stop');
  assert.equal(typedResult(stop, 'die haltestelle ist am platz.'), 'typo');
  for (const turn of routeTurns) assert.ok(!turn.taskDe.includes(modelAnswer(turn)), 'task must not print its complete German model: ' + turn.taskDe);
});

test('an unregistered later meaning stays unverified even when its model matches', () => {
  const t = { ...routeTurns[0], meaning: { domain: 'clothing', act: 'fit' }, accepted: ['Die Jacke passt mir.'] };
  assert.equal(typedResult(t, 'Mir passt die Jacke.'), BEYOND);
  assert.equal(typedResult(t, 'Die Jacke passt mir.'), BEYOND);
  assert.equal(wrongReason(t, 'Mir passt die Jacke.'), null);
});

test('a question about the location is not a statement of it, and unsupported qualifiers are unverified', () => {
  const stop = routeTurns.find(t => t.meaning.act === 'stop');
  assert.equal(typedResult(stop, 'Die Haltestelle ist am Platz?'), 'wrong');
  const ask = routeTurns.find(t => t.meaning.act === 'askWay');
  assert.equal(typedResult(ask, 'Wo ist das Rathaus in Hamburg?'), BEYOND);
  const heard = routeTurns.find(t => t.meaning.act === 'direction');
  assert.equal(typedResult(heard, 'Zuerst geradeaus und dann links.'), 'correct');
  assert.equal(typedResult(heard, 'Ich muss zuerst geradeaus gehen.'), 'correct');
});

test('heard directions preserve first/next facts, not just the direction word', () => {
  for (const t of routeTurns.filter(t => t.meaning.act === 'direction' && t.meaning.heardSteps.length > 1)) {
    const first = t.meaning.focus === 0;
    const correct = (first ? 'Zuerst ' : 'Dann ') + t.meaning.steps[0] + '.';
    const wrong = (first ? 'Dann ' : 'Zuerst ') + t.meaning.steps[0] + '.';
    assert.equal(typedResult(t, correct), 'correct', correct);
    assert.equal(typedResult(t, wrong), 'wrong', wrong);
    assert.equal(wrongReason(t, wrong), 'word');
  }
  const t = { ...routeTurns[0], meaning: { domain: 'route', act: 'direction' } };
  assert.equal(typedResult(t, 'Geradeaus.'), BEYOND);
});

test('an unsupported grammatical paraphrase is not repaired into a false fault', () => {
  const ask = routeTurns.find(t => t.meaning.act === 'askWay');
  assert.equal(typedResult(ask, 'Wo liegt das Rathaus?'), 'correct');
  assert.equal(typedResult(ask, 'Wo finde ich das Rathaus?'), 'correct');
  assert.equal(typedResult(ask, 'Wie kann ich zum Rathaus kommen?'), 'correct');
  const tram = routeTurns.find(t => t.meaning.act === 'transport');
  assert.equal(typedResult(tram, 'Nehmen Sie schnell die Straßenbahn zum Rathaus.'), BEYOND);
  assert.equal(wrongReason(tram, 'Nehmen Sie schnell die Straßenbahn zum Rathaus.'), null);
});

test('transport instructions compose with mit plus dative and keep unsupported time or modifiers unverified', () => {
  const tram = routeTurns.find(t => t.meaning.act === 'transport');
  for (const a of ['Fahren Sie mit der Straßenbahn zum Rathaus.', 'Bitte fahren Sie mit der Straßenbahn zum Rathaus.']) assert.equal(typedResult(tram, a), 'correct', a);
  assert.equal(typedResult(tram, 'Fahren Sie mit dem Bus zum Rathaus.'), 'wrong');
  assert.equal(wrongReason(tram, 'Fahren Sie mit dem Bus zum Rathaus.'), 'word');
  assert.equal(typedResult(tram, 'Die Straßenbahn fährt zum Rathaus.'), BEYOND);
  const stop = routeTurns.find(t => t.meaning.act === 'stop');
  for (const a of ['Die Haltestelle war am Platz.', 'Die alte Haltestelle ist am Platz.']) {
    assert.equal(typedResult(stop, a), BEYOND, a);
    assert.equal(wrongReason(stop, a), null, a);
  }
});
