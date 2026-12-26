// What the screens do with the recordings (2026-12). The code that plays (speech.js) and the control on the screen
// (usePlayback.js) are the real ones; only the browser's player is a stand-in. So these tests say what a learner is told
// when a recording plays, ends, breaks off, or does not come.
import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { stubSpeech, stubPlayer, freshSpeech, settle, hooks, playbackOn } from './helpers/sound.mjs';
import manifest from '../src/data/curricula/a11.audio.js';
import { CURRICULUM_A11 } from '../src/data/curricula/a11.js';
import { textKey as manifestKey } from '../src/lib/lesson/speech.js';

const find = (tree, match) => (Array.isArray(tree) ? tree.flatMap((t) => find(t, match))
  : tree && typeof tree === 'object' ? [...(match(tree) ? [tree] : []), ...find(tree.props?.children, match)] : []);
const text = (tree) => (Array.isArray(tree) ? tree.map(text).join('') : tree && typeof tree === 'object' ? text(tree.props?.children) : typeof tree === 'string' || typeof tree === 'number' ? String(tree) : '');
const icons = new Proxy({}, { get: (_, name) => String(name) });
const strings = (lang = 'en') => ({ t: (key) => key, useLessonLang: () => [lang] });
const GERMAN = [{ lang: 'de-DE', name: 'Anna' }];

/** One component on the real sound code. `load` as in stubPlayer; `wait(ms)` lets time pass (a double press is one press). */
async function mount(path, given, { load, voices = GERMAN, stubs = {} } = {}) {
  const spoken = stubSpeech({ voices }); const player = stubPlayer(load);
  const speech = await freshSpeech(); const state = hooks();
  const props = typeof given === 'function' ? given(speech) : given;
  const { default: Component } = await loadJsxModule(path, {
    react: state.react, 'lucide-react': icons, './DialogStage.jsx': { AudioSourceBadge: 'AudioSourceBadge' }, './ArabicHelp.jsx': { FeedbackArabicHelp: 'FeedbackArabicHelp' },
    './PlayButton.jsx': { default: 'PlayButton', AudioFailureNotice: 'AudioFailureNotice', SoundIcon: 'SoundIcon' },
    '../../lib/lesson/speech.js': speech, '../../lib/lesson/usePlayback.js': await playbackOn(state, speech), '../../lib/lesson/strings.js': strings(), ...stubs,
  });
  let at = 1e6; mock.method(Date, 'now', () => at);
  const view = () => state.render(Component, props);
  const buttons = () => find(view(), (n) => n.type === 'button' || n.type === 'Button');
  view(); await settle();
  return {
    ...player, spoken, speech, state, props, view, buttons,
    wait: (ms) => { at += ms; },
    press: async (n = 0) => { buttons()[n].props.onClick(); await settle(); },
    sound: async (event = 'finish') => { player.made[0][event](); await settle(); },
  };
}
test.afterEach(() => mock.restoreAll());

// ── the conversation as a whole ─────────────────────────────────────────────

const LINES = CURRICULUM_A11.lektionen[0].dialog.lines.map((line, index) => ({ index, de: line.de })).slice(0, 3);
const conversation = (props = {}, options) => { const now = []; return mount('src/components/lesson/PlayLines.jsx', { lektionId: 'a1.1-l01', lines: LINES, onLine: (i) => now.push(i), ...props }, options).then((p) => ({ ...p, now })); };

test('the whole conversation is offered only when every line has its recording, and only when there is one', async () => {
  assert.equal((await conversation({ lines: [...LINES, { index: 99, de: 'Diese Zeile gibt es nicht.' }] })).view(), null, 'one computer voice for two people is no conversation');
  assert.equal((await conversation({ lines: LINES.slice(0, 1) })).view(), null);
  assert.equal(text((await conversation()).view()).trim(), 'scene.playAll');
});

test('the conversation runs to its end and the screen points at the line that is heard', async () => {
  const p = await conversation();
  await p.press();
  assert.equal(text(p.view()).trim(), 'audio.stop');
  await p.sound(); await p.sound();
  assert.deepEqual(p.now, [0, 1, 2]);
  await p.sound();
  assert.deepEqual(p.now, [0, 1, 2, null]);
  assert.equal(text(p.view()).trim(), 'scene.playAll');
});

test('Stop, another sound and the way out each end the conversation; it never goes on by itself', async () => {
  const played = (p) => p.log.filter((row) => row.startsWith('play ')).length;
  const stop = await conversation();
  await stop.press(); stop.wait(2000); await stop.press();
  assert.deepEqual([played(stop), stop.now, text(stop.view()).trim()], [1, [0, null], 'scene.playAll']);

  const other = await conversation();
  await other.press();
  await other.speech.playRecordingChecked('https://x/word.m4a', 'ein Wort'); await settle();
  assert.deepEqual([played(other), other.now, text(other.view()).trim()], [2, [0, null], 'scene.playAll'], 'only the word follows');
  assert.equal(find(other.view(), (n) => n.type === 'AudioFailureNotice')[0].props.reason, null, 'making way is no failure');

  const left = await conversation();
  await left.press();
  left.state.unmount(); await settle();
  assert.deepEqual([left.log.at(-1).slice(0, 5), left.now], ['pause', [0, null]], 'the next screen is silent and points at nothing');
});

test('a line that does not come or breaks off ends the conversation, and the screen says so', async () => {
  const reason = (p) => find(p.view(), (n) => n.type === 'AudioFailureNotice')[0].props.reason;
  const none = await conversation({}, { load: () => 'broken' });
  await none.press();
  assert.deepEqual([reason(none), none.spoken.length, none.now], ['error', 0, [0, null]], 'and no single computer voice takes both parts');
  const half = await conversation();
  await half.press(); await half.sound('pausedFromOutside');
  assert.deepEqual([reason(half), half.now], ['broken', [0, null]]);
});

// ── the play button ─────────────────────────────────────────────────────────

const LINE = { lektionId: 'a1.1-l01', audioKey: 'line-0', text: LINES[0].de };
const playButton = async (props = {}, options) => {
  const heard = [];
  const p = await mount('src/components/lesson/PlayButton.jsx', { ...LINE, onHeard: (...args) => heard.push(args), ...props }, options);
  return { ...p, heard, badge: () => find(p.view(), (n) => n.type === 'AudioSourceBadge')[0].props.recorded, labels: () => p.buttons().map((b) => text(b).trim()) };
};

test('the play button turns into Stop while it plays, is quiet after the end or a stop, and has a way on after a break', async () => {
  const p = await playButton({ onFallback() {} });
  await p.press();
  assert.deepEqual(p.labels(), ['audio.stop', 'audio.slower']);
  await p.sound();
  assert.deepEqual(p.labels(), ['action.play', 'audio.slower'], 'after the end');
  await p.press(); p.wait(2000); await p.press();
  assert.deepEqual([p.labels(), p.log.at(-1).slice(0, 5)], [['action.play', 'audio.slower'], 'pause'], 'after a stop');
  await p.press(1); await p.sound('pausedFromOutside');
  assert.deepEqual(p.labels(), ['action.play', 'audio.slower', 'audio.retry', 'audio.showText']);
  assert.ok(text(p.view()).includes('audio.failed.broken'));
  assert.deepEqual(find(p.view(), (n) => n.type === 'FeedbackArabicHelp').map((n) => n.props.keys.join()), ['audio.failed.broken'], 'with the same sentence in Arabic');
  await p.press(2);
  assert.deepEqual(p.labels(), ['audio.stop', 'audio.slower'], '„Try again“ plays it again');
  const [first, again, slower, retry] = p.log.filter((row) => row.startsWith('play ')).map((row) => Number(row.split('×')[1]));
  assert.ok(slower < first && again === first && retry === first, `${first} ${again} ${slower} ${retry}`);
});

test('the second press of a double press does not stop the sound that has just begun', async () => {
  const p = await playButton();
  await p.press(); p.wait(200); await p.press();
  assert.deepEqual([p.labels()[0], p.log.length], ['audio.stop', 2]);
  p.wait(400); await p.press();
  assert.equal(p.labels()[0], 'action.play');
});

test('a line counts as heard once it sounds, and no longer when it broke off before it was ever complete', async () => {
  const p = await playButton();
  await p.press();
  assert.deepEqual(p.heard, [[true, 'recording']]);
  await p.sound('pausedFromOutside');
  assert.deepEqual(p.heard.at(-1), [false, 'recording'], 'half a line is no listening evidence');
  await p.press(); await p.sound(); await p.press(); await p.sound('pausedFromOutside');
  assert.deepEqual(p.heard.slice(2), [[true, 'recording'], [true, 'recording']], 'once heard to the end it stays heard');

  const stopped = await playButton();
  await stopped.press(); stopped.wait(2000); await stopped.press();
  assert.deepEqual(stopped.heard, [[true, 'recording']], 'the learner had heard enough');

  const silent = await playButton({}, { load: () => 'broken', voices: [{ lang: 'en-US' }] });
  mock.timers.enable({ apis: ['setTimeout'] });
  await silent.press(); mock.timers.runAll(); await settle(); mock.timers.reset();
  assert.deepEqual(silent.heard, [], 'no sound, no evidence');
  assert.ok(text(silent.view()).includes('audio.failed.no-german-voice'));
});

test('another line begins anew: its sound does not run on, and nothing about the old one is kept', async () => {
  const p = await playButton();
  await p.press(); await p.sound(); await p.press();
  Object.assign(p.props, { audioKey: 'line-1', text: LINES[1].de });
  p.view(); await settle();
  assert.equal(p.log.at(-1).slice(0, 5), 'pause');
  assert.equal(p.labels()[0], 'action.play');
  await p.press(); await p.sound('pausedFromOutside');
  assert.deepEqual(p.heard.at(-1), [false, 'recording'], 'the old line was complete, this one was not');
});

test('a button that leaves the screen ends its own sound and no other', async () => {
  const p = await playButton();
  await p.press(); p.state.unmount(); await settle();
  assert.equal(p.log.at(-1).slice(0, 5), 'pause');
  const done = await playButton();
  await done.press(); await done.sound();
  await done.speech.playRecordingChecked('https://x/next.m4a', 'das Nächste');
  done.state.unmount(); await settle();
  assert.equal(done.log.at(-1), 'play https://x/next.m4a ×1');
});

test('while the microphone records, every play button on the screen is locked', async () => {
  const p = await playButton();
  const release = p.speech.holdMicrophone();
  assert.deepEqual(p.buttons().map((b) => !!b.props.disabled), [true, true]);
  release();
  assert.deepEqual(p.buttons().map((b) => !!b.props.disabled), [false, false]);
});

test('when the recording does not come, the label says that the computer voice spoke', async () => {
  let broken = true;
  const p = await playButton({}, { load: () => (broken ? 'broken' : 'plays') });
  assert.equal(p.badge(), true);
  mock.timers.enable({ apis: ['setTimeout'] });
  await p.press(); mock.timers.tick(1); await settle();
  assert.deepEqual([p.badge(), p.heard], [false, [[true, 'tts']]], 'the device spoke');
  p.spoken[0].onend({}); await settle(); mock.timers.reset();
  assert.equal(p.badge(), false, 'and the label stays with what was heard');
  broken = false;
  await p.press();
  assert.equal(p.badge(), true, 'the recording is back');
});

// ── the word cards and the review card, which have controls of their own ────

test('the word cards: the pressed card shows its sound and its own message, and a second press stops it', async () => {
  const words = CURRICULUM_A11.lektionen[0].wortfeld.slice(0, 8);
  const byWord = Object.fromEntries(words.map((w) => [manifest.lektionen['a1.1-l01'][manifestKey(w.de || w.word)].url, w]));
  const broken = new Set();
  const p = await mount('src/components/lesson/WortfeldStage.jsx', { stage: { words, lines: [] }, lektionId: 'a1.1-l01', group: 0, onGroup() {}, onBack() {}, onDone() {} }, {
    load: (src) => (broken.has(src) ? 'broken' : 'plays'), voices: [{ lang: 'en-US' }],
    stubs: { '../../lib/uiLanguage.js': await import('../src/lib/uiLanguage.js'),
      '../ui/Card.jsx': { default: 'Card' }, '../ui/Chip.jsx': { default: 'Chip' }, './StageShell.jsx': { default: 'StageShell' },
      '../illustrations/SituationScene.jsx': { default: 'SituationScene' }, '../illustrations/GuideOtter.jsx': { default: 'GuideOtter' },
      '../../data/curricula/meta.js': { WORTFELD_ICONS: {}, WORTFELD_ICON_FALLBACK: 'x' }, '../../data/curricula/index.js': { CURRICULA: {} },
      './wortfeldIcons.js': { WORTFELD_ICON_COMPONENTS: { x: 'Icon' } }, '../../lib/lesson/wortfeldPacing.js': await import('../src/lib/lesson/wortfeldPacing.js'),
    },
  });
  const cards = () => find(p.view(), (n) => typeof n.type === 'function' && n.type.name === 'WordCard');
  const signs = () => cards().map((card) => card.props.sound).join(' ');
  const shown = cards().length;
  cards()[1].props.onListen(); await settle();
  assert.equal(signs(), ['idle', 'playing', ...Array(shown - 2).fill('idle')].join(' '));
  assert.equal(byWord[p.log.at(-1).split(' ')[1]], words[1], 'the recording of exactly this word');
  p.wait(2000); cards()[1].props.onListen(); await settle();
  assert.equal(p.log.at(-1).slice(0, 5), 'pause');
  assert.ok(!signs().includes('playing'));
  broken.add(manifest.lektionen['a1.1-l01'][manifestKey(words[2].de || words[2].word)].url);
  cards()[2].props.onListen(); await settle();
  const item = find(p.view(), (n) => n.type === 'li').findIndex((li) => find(li, (n) => n.type === 'AudioFailureNotice').length);
  assert.equal(item, 2, 'the message stands at the word that stayed silent');
});

const REVIEW = { mode: 'listening', lang: 'en', revealed: false, typed: '', verdict: null, hasRecording: true, onTypedChange() {}, onCheckTyped() {}, onGrade() {}, content: { kind: 'sentence', front: LINES[0].de, back: 'Hello' } };
test('a listening card speaks by itself, can be stopped, and says when it stayed silent', async () => {
  const start = async (props = {}, load = undefined) => {
    let revealed = 0;
    const p = await mount('src/components/lesson/ReviewCard.jsx', (speech) => ({ ...REVIEW, onReveal: () => { revealed += 1; }, onPlay: () => speech.playChecked('a1.1-l01', 'line-0', LINES[0].de), ...props }), {
      load, stubs: { '../ui/Button.jsx': { default: 'Button' }, '../ui/Card.jsx': { default: 'Card' }, '../ui/Chip.jsx': { default: 'Chip' }, './NoticeStage.jsx': { inline: (x) => x } },
    });
    return { ...p, revealed: () => revealed };
  };
  const card = await start();
  assert.deepEqual([card.log.length, text(card.buttons()[0]).trim()], [2, 'audio.stop'], 'it plays once, and what starts by itself can be stopped');
  card.view(); card.view(); await settle();
  assert.equal(card.log.length, 2, 'a new render is no new sound');
  card.wait(2000); await card.press(0);
  assert.equal(text(card.buttons()[0]).trim(), 'action.listenAgain');
  card.props.content = { ...REVIEW.content, front: 'Die nächste Karte.' }; card.view(); await settle();
  assert.equal(card.log.filter((row) => row.startsWith('play ')).length, 2, 'the next card speaks too');

  const silent = await start({}, () => 'needs-tap');
  assert.ok(text(silent.view()).includes('audio.failed.did-not-start'), 'a browser that waits for a tap: the card says so');
  assert.deepEqual(find(silent.view(), (n) => n.type === 'FeedbackArabicHelp').map((n) => n.props.keys.join()), ['audio.failed.did-not-start']);
  const way = silent.buttons().map((b) => text(b).trim());
  assert.deepEqual(way.slice(1, 3), ['audio.retry', 'audio.showText']);
  await silent.press(2);
  assert.equal(silent.revealed(), 1);

  const say = await start({ mode: 'say' }, () => 'needs-tap');
  assert.equal(say.log.length, 0, 'a card to say aloud keeps the answer to itself');
  await say.press(0);
  assert.deepEqual([say.revealed(), text(say.view()).includes('audio.failed.did-not-start')], [1, true], 'and says when its model did not come');
});

async function soundStage(recorded, lang, spoke) {
  const state = hooks();
  const { default: SoundStage } = await loadJsxModule('src/components/lesson/SoundStage.jsx', {
    react: state.react, './StageShell.jsx': { default: 'StageShell' }, './PlayButton.jsx': { default: 'PlayButton' },
    './ReadAloudLine.jsx': { default: 'ReadAloudLine' }, './CheckedChoice.jsx': { default: 'CheckedChoice' }, './ArabicHelp.jsx': { FeedbackArabicHelp: 'FeedbackArabicHelp' },
    '../ui/Button.jsx': { default: 'Button' }, '../ui/Card.jsx': { default: 'Card' },
    '../../lib/lesson/speech.js': { audioFor: (id, key) => (recorded && key === 'sound-0' ? 'https://x/s.m4a' : null) },
    '../../lib/lesson/strings.js': { t: (key) => key, useLessonLang: () => [lang] },
  });
  const item = { text: 'die Adresse', type: 'word-stress', modelDe: 'die Adresse. Vorlage.', modelEn: 'die Adresse. Model.', noteDe: 'Die Computerstimme kann anders betonen.', noteEn: 'The computer voice may stress it differently.', options: [] };
  const props = { stage: { items: [item] }, lektionId: 'a1.1-l01', itemIndex: 0, results: { 0: { correct: true } }, onResult() {}, onItemChange() {}, onDone() {} };
  if (spoke) find(state.render(SoundStage, props), (n) => n.type === 'PlayButton')[0].props.onHeard(true, spoke);
  // The marking holds the answer: with the recording it waits for the answer; the device's voice may stress a word
  // differently, so there it stands first, as before (2026-12-26).
  const before = text(state.render(SoundStage, props));
  assert.equal(before.includes(lang === 'de' ? item.modelDe : item.modelEn), !recorded || spoke === 'tts', `${lang}: „${before}“`);
  find(state.render(SoundStage, props), (n) => n.type === 'CheckedChoice')[0].props.onNext();
  return text(state.render(SoundStage, props));
}

test('the sound step warns about the computer voice only when that voice speaks', async () => {
  for (const [lang, model, note] of [['en', 'die Adresse. Model.', 'The computer voice may stress it differently.'], ['de', 'die Adresse. Vorlage.', 'Die Computerstimme kann anders betonen.']]) {
    const recording = await soundStage(true, lang); const computer = await soundStage(false, lang);
    assert.ok(recording.includes(model) && !recording.includes(note), `${lang}: a recording needs no excuse — „${recording}“`);
    assert.ok(computer.includes(`${model} ${note}`), `${lang}: „${computer}“`);
    assert.ok(!(await soundStage(true, lang, 'recording')).includes(note), lang);
    assert.ok((await soundStage(true, lang, 'tts')).includes(`${model} ${note}`), `${lang}: the recording did not come, the computer voice spoke`);
  }
});
