import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CURRICULA } from '../src/data/curricula/index.js';
import { checkTurns, courseLexicon, typedResult, wrongReason, modelAnswer, spokenShown, BEYOND, uncheckedWords } from '../src/lib/lesson/finalCheck.js';

const routeTurns = Object.values(CURRICULA).flatMap(c => c.lektionen.filter(l => l.flow === 'guided').flatMap(l => [0, 1, 2].flatMap(round =>
  checkTurns({ ...l.guided.check, lexicon: courseLexicon(c) }, round).filter(t => t.meaning?.domain === 'route'))));

const fault = (turn, text, reason) => {
  assert.equal(typedResult(turn, text), 'wrong', text);
  assert.equal(wrongReason(turn, text), reason, text);
};

test('heard instruction places compose with directions in every variant, but unsupplied places stay unverified', () => {
  const turns = routeTurns.filter(t => t.meaning.act === 'direction' && t.meaning.at);
  assert.equal(turns.length, 3);
  for (const t of turns) {
    assert.deepEqual(t.meaning.at, { prep: 'an', noun: 'Ecke' });
    const d = t.meaning.steps[0];
    for (const a of [`Ich gehe an der Ecke ${d}.`, `An der Ecke gehe ich ${d}.`, `An der Ecke ${d}.`]) {
      assert.equal(typedResult(t, a), 'correct', a);
    }
    fault(t, `An der Ecke ${d === 'links' ? 'rechts' : 'links'}.`, 'word');
    assert.equal(typedResult(t, `Ich gehe am Platz ${d}.`), BEYOND);
  }
  const t = routeTurns.find(t => t.meaning.act === 'direction' && !t.meaning.at);
  assert.equal(typedResult(t, `Ich gehe an der Ecke ${t.meaning.steps[0]}.`), BEYOND);
});

test('ich suchen plus the accusative target asks the way, with only möchten or müssen as modals', () => {
  const base = routeTurns.find(t => t.meaning.act === 'askWay');
  for (const [target, article] of [['Rathaus', 'das'], ['Kirche', 'die'], ['Bahnhof', 'den'], ['Apotheke', 'die']]) {
    const t = { ...base, meaning: { ...base.meaning, target } };
    for (const verb of ['suche', 'möchte', 'muss']) {
      const a = `Entschuldigung, ich ${verb} ${article} ${target}${verb === 'suche' ? '' : ' suchen'}.`;
      assert.equal(typedResult(t, a), 'correct', a);
    }
    fault(t, `Ich suche ${target === 'Rathaus' ? 'die Kirche' : 'das Rathaus'}.`, 'word');
  }
  for (const a of ['Ich kann das Rathaus suchen.', 'Sie sucht das Rathaus.', 'Können Sie mir sagen, wie ich zum Rathaus komme?']) {
    assert.equal(typedResult(base, a), BEYOND, a);
  }
});

test('transport requires the vehicle and checks a destination only when supplied', () => {
  for (const t of routeTurns.filter(t => t.meaning.act === 'transport')) {
    for (const a of ['Nehmen Sie die Straßenbahn.', 'Fahren Sie mit der Straßenbahn.']) assert.equal(typedResult(t, a), 'correct', a);
    fault(t, 'Nehmen Sie den Bus.', 'word');
    fault(t, 'Fahren Sie mit dem Bus.', 'word');
    const other = t.meaning.target === 'Rathaus' ? 'zur Kirche' : 'zum Rathaus';
    for (const verb of ['Nehmen Sie die Straßenbahn', 'Fahren Sie mit der Straßenbahn']) fault(t, `${verb} ${other}.`, 'word');
    assert.notEqual(typedResult(t, 'Fahren Sie zum Rathaus.'), 'correct');
    assert.equal(typedResult(t, 'Nehmen Sie die Straßenbahn am Platz.'), BEYOND);
  }
});

test('stop locations distinguish another relation from another noun and preserve named case faults', () => {
  const square = routeTurns.find(t => t.meaning.act === 'stop' && t.meaning.place.noun === 'Platz');
  for (const a of ['Die Haltestelle ist auf dem Platz.', 'Die Haltestelle ist im Platz.']) {
    assert.equal(typedResult(square, a), BEYOND, a);
    assert.equal(wrongReason(square, a), null, a);
  }
  fault(square, 'Die Haltestelle ist an der Ecke.', 'word');
  const corner = routeTurns.find(t => t.meaning.act === 'stop' && t.meaning.place.noun === 'Ecke');
  fault(corner, 'Die Haltestelle ist an die Ecke.', 'article');
  fault(corner, 'Die Haltestelle ist am Ecke.', 'article');
  fault(corner, 'An die Ecke.', 'article');
  fault(corner, 'Am Ecke.', 'article');
});

test('parsed du imperatives without a pronoun name the address fault', () => {
  const route = routeTurns.find(t => t.meaning.act === 'route');
  fault(route, 'Geh zuerst geradeaus und dann links.', 'address');
  fault(route, 'Gehe zuerst geradeaus und dann links.', 'address');
  const tram = routeTurns.find(t => t.meaning.act === 'transport');
  fault(tram, 'Nimm die Straßenbahn zum Rathaus.', 'address');
  fault(tram, 'Fahr mit der Straßenbahn zum Rathaus.', 'address');
  assert.equal(typedResult(route, 'Gehen Sie zuerst geradeaus und dann links.'), 'correct');
});

test('sentence tasks name missing only for correct fragments; wrong fragments retain their own fault', () => {
  for (const t of routeTurns.filter(t => ['stop', 'place'].includes(t.meaning.act))) {
    assert.equal(t.meaning.oneSentence, true);
    const square = t.meaning.place.noun === 'Platz';
    fault(t, square ? 'Am Platz.' : 'An der Ecke.', 'missing');
    fault(t, square ? 'An der Ecke.' : 'Am Platz.', 'word');
    const optional = { ...t, meaning: { ...t.meaning, oneSentence: false } };
    assert.equal(typedResult(optional, square ? 'Am Platz.' : 'An der Ecke.'), 'correct');
  }
  for (const t of routeTurns.filter(t => t.meaning.act === 'route')) {
    const [first, next] = t.meaning.steps;
    fault(t, `Zuerst ${first}, dann ${next}.`, 'missing');
    fault(t, `Zuerst ${next}, dann ${first}.`, 'word');
  }
});

test('place answers use the meaning subject across retakes and substitutions; stop answers still allow halten', () => {
  const places = routeTurns.filter(t => t.meaning.act === 'place');
  assert.equal(places.length, 3);
  for (const t of places) {
    assert.equal(t.meaning.subject, 'Apotheke');
    const where = t.meaning.place.noun === 'Ecke' ? 'an der Ecke' : 'am Platz';
    for (const a of [`Die Apotheke ist ${where}.`, `${where[0].toUpperCase() + where.slice(1)} liegt die Apotheke.`]) {
      assert.equal(typedResult(t, a), 'correct', a);
    }
    assert.equal(typedResult(t, `Die Haltestelle ist ${where}.`), BEYOND);
    assert.equal(typedResult(t, `Die Straßenbahn hält ${where}.`), BEYOND);
    for (const [subject, article] of [['Bank', 'die'], ['Kirche', 'die'], ['Brücke', 'die'], ['Rathaus', 'das']]) {
      const other = { ...t, meaning: { ...t.meaning, subject } };
      assert.equal(typedResult(other, `${article[0].toUpperCase() + article.slice(1)} ${subject} ist ${where}.`), 'correct');
      assert.equal(typedResult(other, `Die Apotheke ist ${where}.`), BEYOND);
    }
    assert.equal(typedResult({ ...t, meaning: { ...t.meaning, subject: undefined } }, t.example), BEYOND);
  }
  for (const t of routeTurns.filter(t => t.meaning.act === 'stop')) {
    const where = t.meaning.place.noun === 'Ecke' ? 'an der Ecke' : 'am Platz';
    assert.equal(typedResult(t, `Die Straßenbahn hält ${where}.`), 'correct');
    fault(t, `Die Straßenbahn hält ${where === 'am Platz' ? 'an der Ecke' : 'am Platz'}.`, 'word');
  }
});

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

test('place pronouns agree with the known subject gender and preserve location faults and stop answers', () => {
  const places = routeTurns.filter(t => t.meaning.act === 'place');
  for (const t of places) {
    const where = t.meaning.place.noun === 'Ecke' ? 'an der Ecke' : 'am Platz';
    assert.equal(typedResult(t, `Sie ist ${where}.`), 'correct');
    for (const pronoun of ['Er', 'Es']) assert.notEqual(typedResult(t, `${pronoun} ist ${where}.`), 'correct');
    assert.notEqual(typedResult(t, `Sie sind ${where}.`), 'correct');
    for (const [subject, pronoun, gender] of [['Platz', 'Er', 'der'], ['Rathaus', 'Es', 'das']]) {
      assert.deepEqual(t.lexicon.genders.get(subject.toLowerCase()), [gender]);
      const other = { ...t, meaning: { ...t.meaning, subject } };
      assert.equal(typedResult(other, `${pronoun} ist ${where}.`), 'correct');
      assert.notEqual(typedResult(other, `Sie ist ${where}.`), 'correct');
    }
    for (const genders of [undefined, ['die', 'das'], ['pl']]) {
      const lexicon = Object.assign(new Set(t.lexicon), t.lexicon, { genders: new Map(t.lexicon.genders) });
      if (genders) lexicon.genders.set('apotheke', genders);
      else lexicon.genders.delete('apotheke');
      assert.equal(typedResult({ ...t, lexicon }, `Sie ist ${where}.`), BEYOND);
    }
  }
  const corner = places.find(t => t.meaning.place.noun === 'Ecke');
  fault(corner, 'Sie ist am Platz.', 'word');
  for (const t of routeTurns.filter(t => t.meaning.act === 'stop')) {
    const where = t.meaning.place.noun === 'Ecke' ? 'an der Ecke' : 'am Platz';
    assert.equal(typedResult(t, `Sie ist ${where}.`), 'correct');
    for (const pronoun of ['Er', 'Es']) assert.notEqual(typedResult(t, `${pronoun} ist ${where}.`), 'correct');
  }
});
