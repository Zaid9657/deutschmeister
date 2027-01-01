import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { turns } from '../astro-site/src/components/bremen/conversation-turns.js';
import { initConversation } from '../astro-site/src/components/bremen/conversation.js';
import { arabicHref } from '../astro-site/arabic-links.mjs';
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
  const href = FIRST_LESSON_HREF + '?from=conversation';
  const guestActions = view.match(/<a [^>]+data-anon-only[^>]+>/g);
  assert.equal(guestActions.length, 2);
  for (const action of guestActions) {
    assert.ok(action.includes(`href="${href}"`));
    assert.match(action, /data-track="course_selected" data-track-level="a1\.1"/);
  }
  assert.equal(arabicHref(href, new Set()), href + '&ui=ar');
  assert.match(guestActions[0], /data-personal-lesson.*data-track-surface="demo_name"/);
  assert.match(guestActions[1], /data-track-surface="demo_done"/);
  assert.match(view, /data-track-surface="demo_done">\s*Write your own introduction/);
  assert.equal(JSON.parse(read('translations/bremen.json'))['Write your own introduction'], 'عرّف بنفسك بالألمانية');
  assert.match(view, /i === 0 && \(\s*<a [^>]+data-personal-lesson[^>]*>\s*Try it with your name/);
  assert.equal(JSON.parse(read('translations/bremen-campaign.json'))['Try it with your name'], 'جرّبها باسمك');
  assert.match(view, /class="your-turn" data-anon-only>Like Ana, introduce yourself in German\./);
  assert.match(JSON.parse(read('translations/bremen.json'))['Like Ana, introduce yourself in German.'], /مثل آنا، عرّف بنفسك بالألمانية/);
  assert.match(view, /data-personal-lesson\] \{[^}]*min-height: 60px/);
  assert.match(view, /\.sentence button:enabled::after \{ content: '×'/);
  assert.match(view, /data-next>Next question/);
  assert.match(view, /data-restart>Start again/);
  assert.match(view, /data-auth-only data-continue-course/);
  assert.match(view, /<details data-help>[^]*?<summary>Show the answer<\/summary>[^]*?data-model>\{turn.answer\}/);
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
    getBoundingClientRect: () => ({ top: 0, bottom: 40 }),
    focus() { document.activeElement = this; },
    click() { if (!this.disabled) return this.listeners.click({ detail: 0 }); },
  });
  const panels = turns.map(t => ({
    '[data-word]': t.words.map(word => el(word)),
    '[data-answer]': t.words.map(() => el()),
    '[data-puzzle]': el(), '[data-success]': el('', { p: el() }),
    '[data-check]': el(), '[data-next]': el(), '[data-restart]': el(),
    '[data-model]': el(t.answer), '[data-help]': el(), '[data-feedback]': { ...el(), id: 'feedback-' + t.id }, h2: el(),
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
  globalThis.document = { documentElement: { lang: 'ar' }, getElementById: () => null };
  globalThis.window = {
    innerHeight: 844, addEventListener() {}, location: { pathname: '/ar/' },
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
  assert.match(first['[data-feedback]'].textContent, /Ana ×.*السطر السفلي.*Ich heiße.*النهاية/);
  assert.equal(first['[data-answer]'][0]['data-coach'], 'remove');
  assert.equal(first['[data-answer]'][0]['aria-label'], 'أزل Ana');
  assert.equal(first['[data-help]'].hidden, false);
  first['[data-answer]'][0].click();
  assert.deepEqual(first['[data-answer]'].map(b => b.textContent), ['Ich', 'heiße', '']);
  assert.match(first['[data-feedback]'].textContent, /اختر.*Ana.*العلوي/);
  assert.equal(tiles[0]['data-coach'], 'add');
  assert.equal(tiles[0].disabled, false);
  tiles[0].click();
  assert.equal(first['[data-check]']['data-coach'], 'check');
  assert.match(first['[data-feedback]'].textContent, /تحقّق/);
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

test('checking keeps the editable answer, hint and next actions above an undecided consent bar', async t => {
  t.after(() => { delete globalThis.window; delete globalThis.document; });
  for (const [height, barTop, lang] of [[844, 741, 'ar'], [568, 434, 'en'], [900, null, 'ar']]) {
    const bar = barTop && { getBoundingClientRect: () => ({ top: barTop }) };
    const limit = barTop ?? height;
    let offset = 0;
    globalThis.document = {
      documentElement: { lang },
      getElementById(id) { assert.equal(id, 'dm-cookie-banner'); return bar; },
    };
    globalThis.window = {
      innerHeight: height, addEventListener() {},
      scrollBy({ top, behavior }) {
        assert.equal(behavior, 'instant');
        assert.ok(top > 0);
        offset += top;
      },
      gtag() { assert.fail('No tracking before consent'); },
    };
    const { panels: [first] } = practice();
    const check = first['[data-check]'];
    const help = first['[data-help]'];
    const success = first['[data-success]'];
    const answer = first['[data-answer]'][0];
    const tiles = first['[data-word]'];
    check.getBoundingClientRect = answer.getBoundingClientRect = () => ({ top: 699 - offset, bottom: 744 - offset });
    help.getBoundingClientRect = () => ({ bottom: (help.open ? 865 : 820) - offset });
    success.getBoundingClientRect = () => ({ top: 590 - offset, bottom: 845 - offset });
    for (const tile of tiles) tile.click();
    assert.ok(check.getBoundingClientRect().bottom <= limit);
    await check.click();
    assert.ok(first['[data-feedback]'].textContent);
    assert.ok(help.getBoundingClientRect().bottom <= limit);
    assert.ok(answer.getBoundingClientRect().top > 0);
    assert.equal(answer.disabled, false);
    if (lang === 'en') {
      help.open = true;
      help.listeners.toggle();
      assert.ok(help.getBoundingClientRect().bottom <= limit);
      assert.ok(answer.getBoundingClientRect().top > 0);
    }
    answer.click();
    tiles[0].click();
    await check.click();
    assert.equal(success.hidden, false);
    assert.ok(success.getBoundingClientRect().bottom <= limit);
    assert.ok(success.getBoundingClientRect().top > 0);
    if (!bar) assert.equal(offset, 0, 'No page shift if everything already fits');
  }
});

for (const lang of ['en', 'ar']) {
  test(lang + ' guides all 51 incorrect orders one edit at a time, keeping the learner in control', async t => {
    globalThis.document = { documentElement: { lang }, getElementById: () => null };
    globalThis.window = { innerHeight: 844, addEventListener() {} };
    t.after(() => { delete globalThis.window; delete globalThis.document; });
    let cases = 0;
    for (const [index, turn] of turns.entries()) {
      const expected = turn.answer.slice(0, -1).split(' ');
      for (const order of orders(turn.words)) {
        if (order.join(' ') + '.' === turn.answer) continue;
        cases++;
        const { panels } = practice();
        const choose = (panel, word) => panel['[data-word]'].find(tile => tile.textContent === word).click();
        for (let i = 0; i < index; i++) {
          const earlier = panels[i];
          for (const word of turns[i].answer.slice(0, -1).split(' ')) choose(earlier, word);
          await earlier['[data-check]'].click();
          earlier['[data-next]'].click();
        }
        const panel = panels[index];
        const check = panel['[data-check]'];
        const feedback = panel['[data-feedback]'];
        const slots = panel['[data-answer]'];
        const tiles = panel['[data-word]'];
        const controls = [...slots, ...tiles, check];
        const chosen = () => slots.map(slot => slot.textContent).filter(Boolean);
        for (const word of order) choose(panel, word);
        await check.click();
        assert.deepEqual(chosen(), order, 'An incorrect submission never solves the puzzle');
        let edits = 0;
        while (true) {
          const active = controls.filter(button => button['data-coach']);
          assert.equal(active.length, 1);
          const [next] = active;
          assert.equal(document.activeElement, next);
          assert.equal(next['aria-describedby'], feedback.id);
          assert.equal(next.disabled, false);
          assert.ok(feedback.textContent);
          assert.notEqual(panel['[data-puzzle]'].hidden, true);
          if (next === check) break;
          const before = chosen();
          const word = next.textContent;
          assert.ok(feedback.textContent.includes(word));
          next.click();
          if (slots.includes(next)) {
            assert.deepEqual(chosen(), before.filter(w => w !== word));
          } else {
            assert.deepEqual(chosen(), [...before, word]);
          }
          assert.ok(++edits <= 2 * (order.length - 1), 'Never force a full restart');
        }
        assert.deepEqual(chosen(), expected);
        await check.click();
        assert.equal(panel['[data-success]'].hidden, false);
        assert.equal(feedback.textContent, '');
        assert.ok(controls.every(button => !button['data-coach']));
      }
    }
    assert.equal(cases, 51);
  });
}
