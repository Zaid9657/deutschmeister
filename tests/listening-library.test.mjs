import test from 'node:test';
import assert from 'node:assert/strict';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { elements, pageHooks, words } from './helpers/screenText.mjs';
import { answerLine, listeningPrompts, dialogueNote } from '../src/components/listening/dialoguePractice.js';
import { isQuestionCorrect, calculateScore } from '../src/utils/listeningHelpers.js';
import { sayIn } from '../src/lib/uiLanguage.js';
import { normalizeAnswer } from '../src/utils/answerMatch.js';

const dictation = (key, accepts = []) => ({ id: 'key', question_type: 'dictation', correct_answer: key, acceptable_answers: accepts });
const price = dictation('3,98', ['3,98', '3.98 €', 'drei Euro achtundneunzig']);

test('Arabic and Persian keyboards preserve price, time and telephone meaning', () => {
  for (const typed of ['٣٫٩٨', '۳٫۹۸', '٣,٩٨', '٣.٩٨ €', '3,98']) {
    assert.ok(isQuestionCorrect(price, typed), typed);
    assert.equal(calculateScore([price], { key: typed }), 100);
  }
  for (const typed of ['398', '٣٩٨', '٣٩٫٨', '3٫89', '3:89']) assert.ok(!isQuestionCorrect(price, typed));
  assert.ok(isQuestionCorrect(dictation('19:30'), '١٩:٣٠'));
  assert.ok(!isQuestionCorrect(dictation('19:30'), '١٩:٠٣'));
  assert.ok(isQuestionCorrect(dictation('0176 1234567'), '٠١٧٦ ١٢٣ ٤٥٦٧'));
  assert.ok(!isQuestionCorrect(dictation('0176 1234567'), '١٧٦ ١٢٣ ٤٥٦٧'));
});

const original = [
  { id: 'price', dialogue_number: 1, question_type: 'multiple_choice', question_number: 1,
    question_text: 'Was kostet das Brot?', correct_answer: 'b', options: ['a) 2,15 €', 'b) 2,50 €', 'c) 3,50 €'] },
  { id: 'item', dialogue_number: 1, question_type: 'multiple_choice', question_number: 11,
    question_text: 'Wonach fragt der Kunde im Supermarkt zuerst?', correct_answer: 'c', options: ['a) Nach der Milch', 'b) Nach dem Käse', 'c) Nach dem Brot'] },
];
const dialogue = { dialogue_number: 1, transcript: [
  { text: 'Entschuldigung, was kostet das Brot?' }, { text: 'Das Brot kostet zwei Euro fünfzig.' }, { text: 'Danke schön.' },
] };

test('supermarket asks for item and a typed price without hinting at the product. Test keys stay unchanged', () => {
  const practice = listeningPrompts(original, 'a1.1', 1, true);
  assert.deepEqual(practice.map(x => x.id), ['item','price']);
  assert.ok(!practice.some(q => q.question_text.includes('Brot')));
  assert.equal(practice[1].options, null);
  assert.ok(isQuestionCorrect(practice[1], '٢٫٥٠'));
  assert.ok(!isQuestionCorrect(practice[1], '٢٫١٥'));
  const all = listeningPrompts(original, 'a1.1', 1, false);
  assert.deepEqual(all.map(x => x.id), ['price', 'item']);
  assert.equal(calculateScore(all, { item: original[1].options[2], price: original[0].options[1] }), 100);
  assert.doesNotMatch(all[0].question_text, /Brot/);
  assert.equal(original[0].question_text, 'Was kostet das Brot?');
  assert.equal(listeningPrompts(original, 'a1.2', 1, true), original);
});

test('evidence follows the dialogue and question, falling back when missing or ambiguous', () => {
  assert.equal(answerLine(1, original[0], dialogue), 1);
  assert.equal(answerLine(1, original[1], dialogue), 0);
  assert.equal(answerLine(1, original[0], { ...dialogue, dialogue_number: 2 }), -1);
  assert.equal(answerLine(1, original[0], { ...dialogue, transcript: [...dialogue.transcript, dialogue.transcript[1]] }), -1);
  assert.equal(answerLine(1, original[0], null), -1);
  assert.equal(answerLine(3, { dialogue_number: 6, question_number: 22 },
    { dialogue_number: 6, transcript: [{ text: 'nicht von Gleis drei, sondern von Gleis acht.' }] }), 0);
  for (let ex = 1; ex <= 6; ex++) for (let n = 1; n <= 10; n++) assert.match(dialogueNote(ex, n), /[ء-ي]/u);
});

test('clip starts, speed changes, overlaps and completion stay separate from the full test player', async () => {
  const h = pageHooks();
  const sounds = [];
  let starts = 0, fullPauses = 0;
  class MockAudio {
    constructor(url) { this.src = url; sounds.push(this); }
    play() { this.paused = false; return Promise.resolve(); }
    pause() { this.paused = true; }
  }
  const lines = [{ start: 5, end: 6 }, { start: 6, end: 7 }, { start: 7, end: 8 }];
  const { default: useClips } = await loadJsxModule('src/components/listening/useDialogueAudio.js', {
    react: h.react, '../../data/libraryListenCues.js': { libraryCues: () => ({ start: 5, end: 8, lines }) },
  }, { Audio: MockAudio });
  const render = (row = dialogue) => h.render(() => useClips('a.mp3', 'a1.1', 1, [row], () => { starts++; }));
  assert.equal(render({ ...dialogue, transcript: [] }).available(1), false, 'mismatched cues must not play');
  assert.equal(sounds.length, 0, 'does not autoplay');
  const controls = render();
  controls.full.current = { querySelector: () => ({ pause() { fullPauses++; } }) };
  controls.play(1);
  await Promise.resolve();
  const audio = sounds[0];
  assert.equal(audio.currentTime, 5);
  assert.equal(fullPauses, 1);
  assert.equal(starts, 1);
  audio.currentTime = 6.05;
  audio.ontimeupdate();
  assert.equal(render().active.current, 1);
  render().toggleSlow();
  assert.equal(audio.playbackRate, 0.75);
  render().play(1, 2);
  await Promise.resolve();
  assert.equal(audio.currentTime, 7);
  assert.equal(sounds.length, 1);
  assert.ok(render().playing(1, 2));
  audio.currentTime = 8;
  audio.ontimeupdate();
  assert.ok(audio.paused);
  assert.equal(render().active, null);
  audio.play = () => Promise.reject(new Error('unavailable'));
  render().play(1, 0);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(render().failed, 1);
  assert.equal(render().active, null);
  assert.equal(starts, 2);
});

for (const [exercise, reply, lesson] of [[1, 'Wie viel kostet die Milch?', 4],
  [2, 'Einen Tee ohne Zucker, bitte.', 9], [3, 'Wann fährt der Zug ab? Von welchem Gleis?', 10]]) {
  test('a fresh production task precedes the matched course plan for recording ' + exercise, async () => {
    const h = pageHooks();
    let access = false;
    const { default: Transfer } = await loadJsxModule('src/components/listening/ListeningTransfer.jsx', {
      react: h.react, '../../contexts/SubscriptionContext': { useSubscription: () => ({ hasFullCourse: () => access }) },
      '../../hooks/useUiText.js': { default: () => ({ lang: 'ar', say: sayIn('ar') }) },
      '../../utils/answerMatch.js': { normalizeAnswer }, '../ui/Button.jsx': { default: 'action' },
    });
    const render = () => h.render(Transfer, { exercise });
    const nodes = () => elements(render());
    const links = () => nodes().filter(n => n.props['data-resource-course'] === 'listening').map(n => n.props.href || n.props.to);
    const enter = value => {
      nodes().find(el => el.type === 'input').props.onChange({ target: { value } });
      nodes().find(el => el.type === 'form').props.onSubmit({ preventDefault() {} });
    };
    assert.deepEqual(links(), []);
    enter('Versuch');
    assert.deepEqual(links(), []);
    enter(reply);
    assert.match(words(render()), /تلميح/);
    assert.deepEqual(links(), ['/ar/courses/a1-1/', '/course/a1.1/l/1']);
    access = true;
    assert.deepEqual(links(), ['/course/a1.1/l/' + lesson]);
  });
}
