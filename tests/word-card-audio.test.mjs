// The speakers on a vocabulary card and on a sentence card (X-083, and 2026-12).
//
// words.audio_url is a recording of the HEADWORD (scripts/generate-example-audio.mjs:
// words.german + article). WordCard's one speak handler played that recording
// whenever a word had one and ignored the text it was given, so the speaker next
// to the example sentence played the single word — 230 of the 263 A1.1 Wortfeld
// words have a recording, so that was most cards. The headword button may play the
// recording; the example is spoken by its own words: a recording of the course that says
// exactly them, else the synthesiser.
//
// Both cards made their own player and their own voice: two cards spoke at once, and a
// silent device looked like one that spoke. They use the one sound control now.

import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { stubSpeech, stubPlayer, freshSpeech, settle, hooks, playbackOn } from './helpers/sound.mjs';

const find = (tree, match) => (Array.isArray(tree) ? tree.flatMap((t) => find(t, match))
  : tree && typeof tree === 'object' ? [...(match(tree) ? [tree] : []), ...find(tree.props?.children, match)] : []);

async function mount(name, props, { load, voices = [{ lang: 'de-DE', name: 'Anna' }] } = {}) {
  const spoken = stubSpeech({ voices }); const { log, made } = stubPlayer(load);
  const speech = await freshSpeech(); const state = hooks();
  const { default: Card } = await loadJsxModule(`src/components/${name}.jsx`, {
    react: state.react, 'react-i18next': { useTranslation: () => ({ t: (key) => key }) }, 'framer-motion': { motion: { div: 'div' }, AnimatePresence: 'AnimatePresence' },
    'lucide-react': { Volume2: 'Volume2', Check: 'Check', BookOpen: 'BookOpen', Eye: 'Eye', EyeOff: 'EyeOff' }, '../contexts/ProgressContext': { useProgress: () => ({ isItemLearned: () => false }) },
    '../hooks/useUiText.js': { default: () => ({ say: en => en }) },
    './ui/Button.jsx': { default: 'Button' }, './ui/Card.jsx': { default: 'Card' }, './ui/Chip.jsx': { default: 'Chip' },
    './lesson/PlayButton.jsx': { AudioFailureNotice: 'AudioFailureNotice', SoundIcon: 'SoundIcon' }, '../utils/wordDisplay': await import('../src/utils/wordDisplay.js'),
    '../lib/lesson/speech.js': speech, '../lib/lesson/usePlayback.js': await playbackOn(state, speech),
  });
  const view = () => state.render(Card, { level: 'a1.1', ...props });
  const example = () => find(view(), (n) => n.type === 'Button' && find(n, (x) => x.type === 'BookOpen').length)[0];
  const speakers = () => find(view(), (n) => n.type === 'button' && find(n, (x) => x.type === 'SoundIcon').length);
  const press = async (n) => { mock.timers.enable({ apis: ['setTimeout'] }); speakers()[n].props.onClick(); await settle(); mock.timers.tick(1600); await settle(); mock.timers.tick(1); await settle(); mock.timers.reset(); };
  view(); example()?.props.onClick();
  return { view, spoken: () => spoken.map((u) => u.text), recordings: () => log.filter((row) => row.startsWith('play ')).map((row) => row.split(' ')[1]), made, press, signs: () => speakers().map((b) => find(b, (x) => x.type === 'SoundIcon')[0].props.state), notes: () => find(view(), (n) => n.type === 'AudioFailureNotice').map((n) => n.props.reason).filter(Boolean) };
}
const TISCH = { id: 'w1', word: 'Tisch', example: 'Der Tisch ist neu.', audioUrl: 'https://cdn.example/audio/words/tisch.mp3' };

test('the example speaker speaks the sentence, even for a word with a recording', async () => {
  const card = await mount('WordCard', { word: TISCH });
  await card.press(1);
  assert.deepEqual(card.recordings(), [], 'the headword recording is not played for the example');
  assert.deepEqual(card.spoken(), ['Der Tisch ist neu.']);
  assert.deepEqual(card.signs(), ['idle', 'playing']);
});

test('the headword speaker still prefers the recording, and synthesises the word without one', async () => {
  const recorded = await mount('WordCard', { word: TISCH });
  await recorded.press(0);
  assert.deepEqual([recorded.recordings(), recorded.spoken(), recorded.signs()], [[TISCH.audioUrl], [], ['playing', 'idle']]);
  recorded.made[0].finish(); await settle();
  assert.deepEqual(recorded.signs(), ['idle', 'idle']);
  const synthetic = await mount('WordCard', { word: { id: 'w2', word: 'Stuhl', example: 'Der Stuhl ist alt.', audioUrl: '' } });
  await synthetic.press(0);
  assert.deepEqual([synthetic.recordings(), synthetic.spoken()], [[], ['Stuhl']]);
});

test('a card says what it shows: the article too, and the course\u2019s recording where it says exactly these words', async () => {
  const bare = await mount('WordCard', { word: { id: 'w3', article: 'der', word: 'Ziegelstein', example: 'Kochst du gern?', audioUrl: '' } });
  await bare.press(0);
  assert.deepEqual([bare.recordings(), bare.spoken()], [[], ['der Ziegelstein']]);
  await bare.press(1);
  const speech = await freshSpeech();
  assert.deepEqual([bare.recordings(), bare.spoken().length], [[speech.recordingOf('Kochst du gern?').url], 1]);
  for (const word of [{ article: 'der', word: 'Termin' }, { article: 'der', word: 'der Termin' }]) {
    const card = await mount('WordCard', { word: { id: 'w4', example: 'x', audioUrl: 'https://cdn.example/audio/words/termin.mp3', ...word } });
    await card.press(0);
    assert.deepEqual([card.recordings(), card.spoken()], [[speech.recordingOf('der Termin').url], []]);
  }
  const sentence = await mount('SentenceCard', { sentence: { id: 's2', german: 'Kochst du gern?', english: 'Do you like cooking?' } });
  await sentence.press(0);
  assert.deepEqual([sentence.recordings(), sentence.spoken()], [[speech.recordingOf('Kochst du gern?').url], []]);
});

test('a word or sentence card that stays silent says why', async () => {
  const voices = [{ lang: 'en-US' }];
  const word = await mount('WordCard', { word: TISCH }, { load: () => 'broken', voices });
  await word.press(0);
  assert.deepEqual(word.notes(), ['no-german-voice']);
  const sentence = await mount('SentenceCard', { sentence: { id: 's1', german: 'Ich wohne in Köln.', english: 'I live in Cologne.' } }, { voices });
  await sentence.press(0);
  assert.deepEqual(sentence.notes(), ['no-german-voice']);
  const speaks = await mount('SentenceCard', { sentence: { id: 's1', german: 'Ich wohne in Köln.', english: 'I live in Cologne.' } });
  await speaks.press(0);
  assert.deepEqual([speaks.spoken(), speaks.signs(), speaks.notes()], [['Ich wohne in Köln.'], ['playing'], []]);
});

test('the card hides the meaning until revealed and lets the learner hide it again', async () => {
  const { view } = await mount('WordCard', { word: { ...TISCH, translation: 'table' } });
  const toggle = () => find(view(), n => n.type === 'button' && n.props['aria-expanded'] != null)[0];
  const meaning = () => find(view(), n => n.props?.children?.includes('table'));
  assert.equal(meaning().length, 0);
  assert.equal(toggle().props['aria-expanded'], false);
  toggle().props.onClick();
  assert.equal(meaning().length, 1);
  assert.equal(toggle().props['aria-expanded'], true);
  toggle().props.onClick();
  assert.equal(meaning().length, 0);
});
