import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { turns } from '../astro-site/src/components/bremen/conversation-turns.js';
import { initConversation } from '../astro-site/src/components/bremen/conversation.js';
import { checkAnswer, checkOptionsFor } from '../src/lib/lesson/check.js';
import { FIRST_LESSON_HREF } from '../src/lib/firstRun.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url));

function orders(words) {
  if (!words.length) return [[]];
  return words.flatMap(word => orders(words.filter(w => w !== word)).map(rest => [word, ...rest]));
}

test('each set of tiles permits only the spoken response under the shared word-order checker', () => {
  assert.deepEqual(turns.map(t => [t.question, t.answer]), [
    ['Wie heißen Sie?', 'Ich heiße Ana.'],
    ['Woher kommen Sie?', 'Ich komme aus Marokko.'],
    ['Und wo wohnen Sie?', 'Ich wohne in Bremen.'],
  ]);
  for (const { id, words, answer } of turns) {
    const options = checkOptionsFor({ type: 'word_order', answer });
    assert.equal(options.wordOrder, true);
    const accepted = orders(words).map(list => list.join(' ') + '.')
      .filter(s => checkAnswer(s, [answer], options).result === 'correct');
    assert.deepEqual(accepted, [answer]);
    assert.notEqual(words.join(' ') + '.', answer);
    for (const role of ['question', 'answer']) {
      const file = read(`public/bremen/audio/${id}-${role}.mp3`);
      assert.ok(file.length > 1000 && file.length < 64000);
      assert.equal(file.subarray(0, 3).toString(), 'ID3');
    }
  }
});

test('with scripting off the answers are disclosed, with scripting on the real guest and resume links are preserved', () => {
  const view = read('astro-site/src/components/bremen/Conversation.astro').toString();
  assert.ok(view.includes(`href="${FIRST_LESSON_HREF}"`));
  assert.match(view, /data-auth-only data-continue-course/);
  assert.match(view, /<details data-help>[^]*?<summary>Show the answer<\/summary>[^]*?data-model>\{turn.answer\}/);
  assert.match(view, /data-track-surface="demo_done"/);
  assert.doesNotMatch(view, /\/art\/a11\//);
});

// Exercise the actual browser listeners, including the shared checker import,
// without a browser dependency or access to a learner's account.
function practice() {
  const el = (textContent = '', parts = {}) => ({
    textContent, dataset: {}, listeners: {},
    querySelector: name => parts[name],
    querySelectorAll: name => parts[name] ?? [],
    setAttribute(name, value) { this[name] = value; },
    removeAttribute(name) { delete this[name]; },
    addEventListener(name, fn) { this.listeners[name] = fn; },
    focus() {},
    click() { if (!this.disabled) return this.listeners.click({ detail: 0 }); },
  });
  const panels = turns.map(t => ({
    '[data-word]': t.words.map(word => el(word)),
    '[data-answer]': t.words.map(() => el()),
    '[data-puzzle]': el(), '[data-success]': el('', { p: el() }),
    '[data-check]': el(), '[data-next]': el(), '[data-restart]': el(),
    '[data-model]': el(t.answer), '[data-help]': el(), '[data-feedback]': el(), h2: el(),
  }));
  const steps = panels.map(parts => el('', parts));
  const speakers = [el(), el()];
  const status = el();
  const root = el('', {
    '[data-turn]': steps, '[data-question]': turns.map(() => el()),
    '[data-audio-status]': status, '[data-say]': speakers,
  });
  initConversation(root);
  return { panels, steps, speakers, status };
}

test('audio is opt-in, stops on a second tap and exposes a translated retry on failure', async t => {
  const clips = [];
  globalThis.document = { documentElement: { lang: 'ar' } };
  globalThis.window = { addEventListener() {} };
  globalThis.Audio = class {
    constructor() { clips.push(this); }
    play() { return Promise.resolve(); }
    pause() { this.paused = true; }
  };
  t.after(() => { delete globalThis.window; delete globalThis.document; delete globalThis.Audio; });
  const { speakers: [question, answer], status } = practice();
  assert.equal(clips.length, 0);
  await question.click();
  assert.equal(question['aria-pressed'], 'true');
  await question.click();
  assert.equal(clips[0].paused, true);
  assert.equal(question['aria-pressed'], 'false');
  await answer.click();
  clips[1].onerror();
  assert.equal(answer['aria-pressed'], 'false');
  assert.equal(status.hidden, false);
  assert.match(status.textContent, /الصوت/);
  await answer.click();
  assert.equal(status.hidden, true);
  clips[2].onended();
  assert.equal(answer['aria-pressed'], 'false');
});

test('a guest can correct a word, complete all turns, and start again without credit for the first error', async t => {
  const events = [];
  globalThis.document = { documentElement: { lang: 'ar' } };
  globalThis.window = {
    addEventListener() {}, location: { pathname: '/ar/' },
    localStorage: { getItem: key => key === 'dm_cookie_consent' ? 'accepted' : null },
    gtag: (_, event, data) => events.push([event, data.result]),
  };
  t.after(() => { delete globalThis.window; delete globalThis.document; });
  const { panels, steps } = practice();
  const first = panels[0];
  const tiles = first['[data-word]'];
  tiles[0].click();
  assert.ok(first['[data-check]'].disabled);
  tiles[1].click();
  tiles[2].click();
  await first['[data-check]'].click();
  assert.match(first['[data-feedback]'].textContent, /ابدأ/);
  assert.equal(first['[data-help]'].hidden, false);
  first['[data-answer]'][0].click();
  assert.equal(tiles[0].disabled, false);
  tiles[0].click();
  for (const [i, panel] of panels.entries()) {
    assert.equal(steps[i].hidden, false);
    if (i > 0) {
      for (const word of turns[i].answer.slice(0, -1).split(' ')) {
        panel['[data-word]'].find(tile => tile.textContent === word).click();
      }
    }
    await panel['[data-check]'].click();
    assert.equal(panel['[data-success]'].hidden, false);
    if (i + 1 < panels.length) panel['[data-next]'].click();
  }
  assert.deepEqual(events, [['demo_started', undefined], ['demo_completed', 'wrong']]);
  panels.at(-1)['[data-restart]'].click();
  assert.equal(steps[0].hidden, false);
  assert.ok(first['[data-check]'].disabled);
  assert.equal(tiles.every(button => !button.disabled), true);
});
