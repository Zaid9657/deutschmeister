// The recording of a listening part in the tests (2026-12). A play counts once sound started, and a part that was played
// is assessed. So a play that breaks off (the connection, a phone call, a headset taken off) must not count: it used to
// spend one of the two plays and to assess a part of which the learner had heard ten seconds.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { hooks, settle } from './helpers/sound.mjs';

const find = (tree, match) => (Array.isArray(tree) ? tree.flatMap((t) => find(t, match))
  : tree && typeof tree === 'object' ? [...(match(tree) ? [tree] : []), ...find(tree.props?.children, match)] : []);
const text = (tree) => (Array.isArray(tree) ? tree.map(text).join(' ') : tree && typeof tree === 'object' ? text(tree.props?.children) : typeof tree === 'string' || typeof tree === 'number' ? String(tree) : '');

/** The browser's player as the part sees it; `net` says whether the file comes. */
function player(on) {
  return {
    currentTime: 0, ended: false, error: null, net: 'fine', loads: 0,
    load() { this.loads += 1; this.error = null; this.currentTime = 0; },
    play() {
      queueMicrotask(() => on().onPlay());
      if (this.net === 'gone') { this.error = { code: 2 }; return Promise.reject(new Error('NotSupportedError')); }
      if (this.net === 'dead') return new Promise((_, reject) => { this.reject = reject; });
      this.running = true; this.ended = false;
      return Promise.resolve();
    },
    pause() { this.reject?.(new Error('AbortError')); this.reject = null; if (!this.running) return; this.running = false; queueMicrotask(() => on().onPause()); },
    finish() { this.running = false; this.ended = true; on().onPause(); on().onEnded(); },
  };
}

async function mount(part = {}) {
  const state = hooks(); let answers = { q0: 'a' };
  const stubs = {};
  for (const spec of ['react-router-dom', '../../contexts/AuthContext', '../../data/examTracks', '../../data/modelltest', '../../data/mockExams/forms.js', '../../services/examService', '../../services/examScoring', '../../lib/lesson/lessonLang.js', '../../components/SEO', './examAutosave.js']) stubs[spec] = {};
  const { MockListeningPart } = await loadJsxModule('src/pages/Modelltest/ModelltestRun.jsx', {
    ...stubs, react: state.react, 'lucide-react': new Proxy({}, { get: (_, icon) => String(icon) }),
    '../../hooks/useListening': { useExerciseDetails: () => ({ exercise: { id: 'x' }, questions: [{ id: 'q1', question_text: 'Was?', options: ['a) Eins', 'b) Zwei'], correct_answer: 'a' }], loading: false, error: null }) },
    '../../data/courseTests/listeningQuestions.js': { selectListeningQuestions: (all) => all },
    '../../utils/listeningHelpers': { getAudioUrl: () => 'https://x/exercise1.mp3' },
    '../../components/ui/Button.jsx': { default: 'Button' }, '../../components/ui/Card.jsx': { default: 'Card' }, '../../components/ui/Chip.jsx': { default: 'Chip' },
  });
  const view = () => state.render(MockListeningPart, { part: { key: 'h1', level: 'A1.1', exerciseNumber: 1, ...part }, answers, onAnswer: (key, value) => { answers = { ...answers, [key]: value }; }, registerKey() {}, requirePlayback: true });
  const element = () => find(view(), (n) => n.type === 'audio')[0].props;
  const audio = player(element);
  element().ref.current = audio;
  const button = () => find(view(), (n) => n.type === 'Button')[0];
  return {
    audio, state, view, element, button,
    press: async () => { button().props.onClick(); await settle(); },
    is: () => [text(button()).trim(), !!button().props.disabled, answers._plays?.h1 ?? 0],
    note: () => find(view(), (n) => n.props?.role === 'alert').map(text).join(' '),
    answer: (key, value) => { answers = { ...answers, [key]: value }; }, answers: () => answers,
  };
}

test('a play counts when it starts, the button says that it plays, and the end keeps the count', async () => {
  const p = await mount();
  assert.deepEqual(p.is(), ['Abspielen', false, 0]);
  await p.press();
  assert.deepEqual(p.is(), ['Wird abgespielt …', true, 1], 'a second press cannot spend the second play');
  p.audio.finish();
  assert.deepEqual([p.is(), p.note()], [['Abspielen', false, 1], '']);
  await p.press(); p.audio.finish();
  assert.deepEqual(p.is(), ['Abspielen', true, 2]);
});

test('a play that breaks off is given back, and the learner goes on where it stopped', async () => {
  const p = await mount({ playsAllowed: 1 }); // the A2.1 test plays its recording once
  await p.press();
  p.audio.currentTime = 42; p.answer('listening:h1:q1', 'b');
  p.audio.pause(); await settle();
  assert.deepEqual(p.is(), ['Weiterhören', false, 0], 'a phone call does not spend the only play, and nothing is assessed unheard');
  assert.match(p.note(), /abgebrochen/);
  assert.equal(p.answers()['listening:h1:q1'], 'b', 'the answers given meanwhile stay');
  await p.press();
  assert.deepEqual([p.audio.loads, p.audio.currentTime, p.is(), p.note()], [1, 40, ['Wird abgespielt …', true, 1], '']);
  p.audio.finish();
  assert.deepEqual(p.is(), ['Abspielen', true, 1]);
});

test('a connection that dies is no endless „playing“: after ten seconds the learner is told', async () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const p = await mount();
    await p.press();
    p.element().onWaiting(); p.view();
    mock.timers.tick(9000); p.element().onPlaying(); p.view(); mock.timers.tick(5000); await settle();
    assert.deepEqual(p.is(), ['Wird abgespielt …', true, 1], 'a short wait is no break');
    p.element().onWaiting(); p.view(); mock.timers.tick(10000); await settle();
    assert.deepEqual(p.is(), ['Weiterhören', false, 0]);

    const dead = await mount();
    dead.audio.net = 'dead'; await dead.press(); dead.view();
    mock.timers.tick(10000); await settle();
    assert.deepEqual([dead.is(), dead.note() !== ''], [['Abspielen', false, 0], true], 'nothing came at all');
  } finally {
    mock.timers.reset();
  }
});

test('a file that does not come costs nothing and is asked for again', async () => {
  const p = await mount();
  p.audio.net = 'gone'; await p.press();
  assert.deepEqual(p.is(), ['Abspielen', false, 0]);
  assert.match(p.note(), /nicht gestartet/);
  p.audio.net = 'fine'; await p.press();
  assert.deepEqual([p.audio.loads, p.is(), p.note()], [1, ['Wird abgespielt …', true, 1], '']);
});

test('leaving the part is no break, and a headset gives no uncounted play', async () => {
  const left = await mount();
  await left.press();
  const { onPause } = left.element();
  left.state.unmount(); onPause();
  assert.equal(left.answers()._plays.h1, 1, 'the browser pauses a player that leaves the page');
  const p = await mount();
  await p.press(); p.audio.finish(); p.view();
  await p.audio.play(); await settle();
  assert.deepEqual([p.audio.running, p.is()[2]], [false, 1]);
});
