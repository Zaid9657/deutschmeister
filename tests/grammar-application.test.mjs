import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { sameAnswer } from '../astro-site/src/data/sameAnswer.js';
import { outlines } from '../astro-site/src/data/courseOutlines.js';
import { curriculumFor } from '../astro-site/src/data/curricula/index.js';
import { prepareGrammarExercise } from '../astro-site/src/lib/grammarInstruction.js';
import { grammarApplications } from '../astro-site/src/lib/grammarApplications.js';
import { grammarCues } from '../astro-site/src/lib/grammarCues.js';
import { applyGrammarReview } from '../astro-site/src/lib/reviewedGrammar.js';

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const ar = JSON.parse(read('translations/grammar-application.json'));
const { topics, exercises, examples } = JSON.parse(read('grammar-content-cache.json'));
const reviewed = applyGrammarReview(exercises);
const bank = (slug) => reviewed.filter(ex => ex.topic_id === topics.find(t => t.slug === slug).id);
const player = read('astro-site/src/components/ExercisePlayer.jsx');
const rendering = read('astro-site/src/components/GrammarTask.astro');
const topicSource = read('astro-site/src/pages/grammar/[level]/[slug].astro');

test('each published topic has an application, a bilingual explanation and a real course situation', () => {
  for (const { id, sub_level, slug } of topics.filter(t => t.is_published)) {
    const level = sub_level.toLowerCase();
    const item = grammarApplications[slug];
    assert.ok(item, slug);
    assert.ok(examples.some(e => e.topic_id === id), slug + ' has no section to show the task');
    assert.match(ar[item.hint], /\p{Script=Arabic}/u, slug);
    if (level === 'b1.2' || level.startsWith('b2.')) {
      assert.match(ar[item.task], /\p{Script=Arabic}/u, slug);
      assert.equal(new Set(item.models).size, 2, slug);
      assert.ok(item.models.every(model => model && model !== item.prompt), slug);
      assert.equal(item.correct, undefined, slug + ' must not grade free text');
    } else {
      assert.ok(item.correct && item.other && item.correct !== item.other, slug);
      assert.equal(item.prompt.split('___').length, 2, slug);
    }
    const lesson = curriculumFor(level)?.lektionen.find(l => l.grammarSlugs?.includes(slug));
    assert.ok(lesson || outlines[level]?.lessons?.[item.chapter - 1], slug + ' course situation');
  }
  assert.match(rendering, /Tom, du bist sehr freundlich/);
  assert.match(rendering, /Wo\? Ich laufe im Park/);
  const park = grammarApplications['two-way-prepositions'];
  assert.equal(park.prompt.replace('___', park.correct), 'Wohin? Ich laufe in den Park.');
  assert.ok(grammarApplications['register-style'].models.every(m => /Sie/.test(m) && /Freitag/.test(m) && /Sitzung/.test(m)));
});

test('instructions stay independent from hidden glosses and the original exercise bank', () => {
  for (const { slug } of topics) {
    const rows = bank(slug);
    for (const prompt of Object.keys(grammarCues[slug] || {})) {
      assert.ok(rows.some(x => x.question_de === prompt), slug + ' stale cue ' + prompt);
    }
    for (const row of rows) {
      const exercise = prepareGrammarExercise(Object.freeze(row), slug);
      if (exercise.cue) assert.match(ar[exercise.cue], /\p{Script=Arabic}/u, exercise.cue);
      assert.equal(exercise.question_en, row.question_en);
      assert.equal(exercise.question_de, row.question_de);
      assert.equal(exercise.correct_answer, row.correct_answer);
      assert.deepEqual(exercise.acceptable_answers, row.acceptable_answers);
    }
  }
  const football = bank('personal-pronouns').find(x => x.question_de.includes('Fußball'));
  const { cue } = prepareGrammarExercise(football, 'personal-pronouns');
  assert.match(cue, /first person plural/i);
  assert.match(ar[cue], /نحن/);
  assert.doesNotMatch(ar[cue], /Wir spielen/);
  const door = bank('imperative-mood').filter(x => x.question_de === '___ bitte die Tür!');
  assert.equal(new Set(door.map(x => prepareGrammarExercise(x, 'imperative-mood').cue)).size, 2);
  assert.match(player, /arabic && answered && exercise\.question_de && exercise\.question_en/);
  assert.match(topicSource, /href="#question-preview"/);
  assert.match(topicSource, /href="#quick-practice"/);
});

test('only explicit polite address requires the capital, with one ungraded retry', () => {
  const graders = player.slice(player.indexOf('function normalizeAnswer'), player.indexOf('function FillBlank'));
  const submit = player.match(/function FillBlank[\s\S]*?const submit = \(\) => \{([\s\S]*?)\n {2}\};/)[1];
  const { acceptsAnswer, attempt } = vm.runInNewContext(graders +
    '\n({ acceptsAnswer, attempt(value, exercise, retry, onAnswer, setRetry, setSubmitted) {' +
    'const submitted = false, answered = false;' + submit + '} })', { sameAnswer });
  const pronouns = bank('personal-pronouns').map(e => prepareGrammarExercise(e, 'personal-pronouns'));
  const formal = pronouns.find(e => e.question_de.startsWith('Frau Müller'));
  const mother = pronouns.find(e => e.question_de.includes('meine Mutter'));
  assert.equal(acceptsAnswer('sie', mother), true);
  assert.equal(acceptsAnswer('sie', formal), false);
  assert.equal(acceptsAnswer('Sie', formal), true);
  const compound = prepareGrammarExercise({ correct_answer: 'Kommen Sie morgen?' }, 'yes-no-questions');
  assert.equal(acceptsAnswer('kommen Sie morgen?', compound), true);
  assert.equal(acceptsAnswer('Kommen sie morgen?', compound), false);
  for (const second of ['sie', 'Sie']) {
    let retry = false;
    let locked = false;
    const marks = [];
    const submitValue = value => attempt(value, formal, retry, mark => marks.push(mark),
      flag => { retry = flag; }, flag => { locked = flag; });
    submitValue('sie');
    assert.equal(retry, true);
    assert.equal(locked, false);
    assert.deepEqual(marks, []);
    submitValue(second);
    assert.deepEqual(marks, [second === 'Sie']);
    assert.equal(locked, true);
  }
});
