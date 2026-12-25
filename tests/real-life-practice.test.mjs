import test from 'node:test';
import assert from 'node:assert/strict';
import { REAL_LIFE_LESSONS } from '../src/data/realLifeLessons.js';
import { parseLesson } from '../src/lib/realLifeLesson.js';
import { LEVEL_ORDER } from '../src/config/levels.js';
import {
  SITUATIONS, findSituations, practiceLevel, bandFor, realLifeTask, wordBank, readWordKeys, storeWordKeys,
  practiceScreenOnOpen, rememberSpeakingReturn, readSpeakingReturn, clearSpeakingReturn,
} from '../src/lib/realLifePractice.js';
import { parseCourseTask } from '../netlify/functions/_shared/speakingAI.mjs';
import { speakGermanChecked } from '../src/lib/lesson/speech.js';

test('Choose a situation opens the list even after closing Saved, while Resume keeps the lesson', () => {
  assert.equal(practiceScreenOnOpen('saved'), 'choose');
  assert.equal(practiceScreenOnOpen('choose'), 'choose');
  assert.equal(practiceScreenOnOpen('lesson'), 'lesson');
});

test('Back from Speaking restores the exact exercise and solved check only for the original dashboard entry', () => {
  for (const { id } of SITUATIONS) {
    for (const level of LEVEL_ORDER) {
      rememberSpeakingReturn('a', 'original', id, level);
      assert.equal(readSpeakingReturn('b', 'original'), null);
      assert.equal(readSpeakingReturn('a', 'new'), null);
      const expected = { topic: id, level, step: 3, choice: REAL_LIFE_LESSONS[id][bandFor(level)].question.correct };
      assert.deepEqual(readSpeakingReturn('a', 'original'), expected);
      // React can render twice before committing the return.
      assert.deepEqual(readSpeakingReturn('a', 'original'), expected);
      clearSpeakingReturn();
      assert.equal(readSpeakingReturn('a', 'original'), null);
    }
  }
  rememberSpeakingReturn('a', 'original', 'arbitrary text', 'B1.1');
  assert.equal(readSpeakingReturn('a', 'original'), null);
  rememberSpeakingReturn('a', 'original', 'doctor', 'bad level');
  assert.equal(readSpeakingReturn('a', 'original'), null);
});

test('leaving practice during voice startup cannot play a stale phrase', async () => {
  const previous = globalThis.window;
  let spoken = false;
  try {
    globalThis.window = { speechSynthesis: {
      getVoices: () => [{ lang: 'de-DE' }], speak: () => { spoken = true; }, cancel() {},
    } };
    const controller = new AbortController();
    const pending = speakGermanChecked('Guten Tag', { signal: controller.signal });
    controller.abort();
    assert.deepEqual(await pending, { ok: false, reason: 'cancelled' });
    assert.equal(spoken, false);
  } finally {
    if (previous === undefined) delete globalThis.window;
    else globalThis.window = previous;
  }
});

test('every situation has two valid self-contained lessons and an exact speaking handoff', () => {
  assert.equal(SITUATIONS.length, 5);
  for (const { id } of SITUATIONS) {
    for (const level of LEVEL_ORDER) {
      const lesson = REAL_LIFE_LESSONS[id][bandFor(level)];
      assert.deepEqual(parseLesson(lesson), lesson);
      assert.equal(lesson.dialogue.length % 2, 0);
      const task = realLifeTask(id, level);
      const payload = { taskPrompt: task.promptDe, taskTeil: task.teil, taskHintWords: task.hintWords, taskAnrede: task.anrede };
      const parsed = parseCourseTask(payload);
      assert.equal(parsed.prompt, lesson.speaking.task);
      assert.deepEqual(parsed.hintWords, lesson.speaking.hints);
      assert.equal(parsed.anrede, 'Sie');
      assert.equal(parseCourseTask({ ...payload, missionId: 'explicit-mission' }), null);
    }
  }
});

test('only known scenarios are allowed and coarse levels are normalised', () => {
  for (const input of ['__proto__', 'constructor', '', 'job?name=me', { task: 'injected' }]) {
    assert.equal(realLifeTask(input, 'B1.1'), null);
  }
  assert.equal(realLifeTask('job', 'C2.1'), null);
  assert.equal(practiceLevel('b1'), 'B1.1');
  assert.equal(practiceLevel('a2.2'), 'A2.2');
  assert.equal(practiceLevel(null), 'A1.1');
  assert.equal(bandFor('b2.2'), 'stretch');
  for (const [input, expected] of [['A job interview tomorrow', 'job'], ['Doctor’s appointment', 'doctor'],
    ['Wohnung', 'flat'], ['residence permit', 'office'], ['University', 'university']]) {
    assert.deepEqual(findSituations(input).map(item => item.id), [expected]);
  }
  assert.equal(findSituations('transport to Berlin').length, 0);
});

test('invalid drafts fail closed without leaking provider text', () => {
  const sample = REAL_LIFE_LESSONS.job.easy;
  for (const mutate of [
    d => { d.phrases.length = 2; }, d => { d.words[0].de = ' '; }, d => { d.question.correct = 3; },
    d => { d.question.options[0] = d.question.options[1]; }, d => { d.title = '<script>secret</script>'; },
    d => { d.speaking.register = 'formal'; }, d => { d.speaking.hints[0] = 'a'.repeat(31); },
    d => { d.extra = 'secret'; }, d => { d.dialogue = null; }, d => { delete d.grammar; },
  ]) {
    const draft = structuredClone(sample);
    mutate(draft);
    assert.throws(() => parseLesson(draft), e => e instanceof TypeError && !e.message.includes('secret'));
  }
});

test('saved words are catalog references, isolated by account and safe with restricted storage', () => {
  const previous = globalThis.window;
  const data = new Map();
  const bank = wordBank(REAL_LIFE_LESSONS);
  try {
    globalThis.window = { localStorage: { getItem: key => data.get(key), setItem: (k, v) => data.set(k, v) } };
    assert.equal(storeWordKeys('a', [bank[0].key, 'obsolete', bank[0].key]), true);
    assert.deepEqual(readWordKeys('a', bank), [bank[0].key]);
    assert.deepEqual(readWordKeys('b', bank), []);
    globalThis.window = { get localStorage() { throw new Error('blocked'); } };
    assert.equal(storeWordKeys('a', []), false);
    assert.deepEqual(readWordKeys('a', bank), []);
  } finally {
    if (previous === undefined) delete globalThis.window;
    else globalThis.window = previous;
  }
});
