import test from 'node:test';
import assert from 'node:assert/strict';
import { hooks } from './helpers/sound.mjs';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { sayIn } from '../src/lib/uiLanguage.js';
import { displayGerman } from '../src/utils/wordDisplay.js';
import * as scheduler from '../src/services/srsScheduler.js';

function find(tree, type) {
  if (Array.isArray(tree)) return tree.flatMap(child => find(child, type));
  if (!tree?.props) return [];
  return [...(tree.type === type ? [tree] : []), ...find(tree.props.children, type)];
}

const first = { word_id: '01', reps: 0, words: {
  article: 'der', german: 'Tisch', english: 'table', example_sentence: 'Der Tisch ist rund.', audio_url: '/word.mp3',
} };
const second = { word_id: '02', reps: 0, words: { german: 'rund', english: 'round' } };

async function setup(lang) {
  const state = hooks();
  const played = [];
  const { default: Trainer, WordSound, WordExample } = await loadJsxModule('src/components/vocab/SrsTrainer.jsx', {
    react: { ...state.react, useCallback: fn => state.react.useRef(fn).current },
    'lucide-react': {},
    '../../hooks/useUiText.js': { default: () => ({ say: sayIn(lang) }) },
    '../../contexts/AuthContext': { useAuth: () => ({ user: { id: 'fixture' } }) },
    '../../contexts/SubscriptionContext': { useSubscription: () => ({}) },
    '../../config/freeTier': { FREE_LEVELS: ['a1.1'] },
    '../../services/srsService': {
      fetchDeckCounts: async () => ({ total: 2, due: 2, ok: true }),
      fetchDueCards: async () => [first, second],
      recordReview: async (_id, card, grade, schedule) => scheduler.review(card, grade, new Date(), schedule),
    },
    '../../services/srsScheduler': scheduler,
    '../../services/vocabularyService': {}, '../../utils/wordDisplay': { displayGerman },
    '../../lib/lesson/speech.js': { playWord: (url, text) => played.push([url, text]), recordingOf: () => null },
    '../../lib/lesson/usePlayback.js': { usePlayback: () => ({ state: 'idle', play: start => start() }) },
    '../lesson/PlayButton.jsx': {}, '../CompletionMoment': {},
    ...Object.fromEntries(['Button', 'Card', 'Chip', 'Stat'].map(key => [`../ui/${key}.jsx`, { default: key }])),
  });
  return { state, Trainer, WordExample, WordSound, played };
}

test('the trainer offers both controls before and after a flip and conceals the meaning again', async () => {
  const { state, Trainer, WordSound, WordExample } = await setup('en');
  const render = () => state.render(Trainer);
  render();
  await new Promise(resolve => setImmediate(resolve));
  const firstKey = find(render(), 'div').find(node => node.props.key)?.props.key;
  assert.ok(firstKey);
  for (const revealed of [false, true, false]) {
    const view = render();
    assert.equal(find(view, 'p').some(node => node.props.children.includes('table')), revealed);
    assert.equal(find(view, 'Chip').filter(node => node.props.onClick).length, revealed ? 4 : 0);
    assert.equal(find(view, WordSound)[0].props.url, '/word.mp3');
    assert.equal(find(view, WordSound)[0].props.text, 'der Tisch');
    assert.equal(find(view, WordExample)[0].props.text, first.words.example_sentence);
    const flip = find(view, 'Button')[0];
    assert.equal(flip.props['aria-expanded'], revealed);
    flip.props.onClick();
  }
  await find(render(), 'Chip').find(node => node.props.onClick).props.onClick();
  const next = render();
  const newKey = find(next, 'div').find(node => node.props.key)?.props.key;
  assert.ok(newKey && newKey !== firstKey, 'React remounts the example and playback for the next card');
  assert.equal(find(next, WordSound)[0].props.text, 'rund');
  assert.equal(find(next, 'p').some(node => node.props.children.includes('round')), false);
});

for (const [lang, show, hide, listen] of [
  ['ar', 'إظهار المثال', 'إخفاء المثال', 'استمع للمثال'],
  ['en', 'Show example', 'Hide example', 'Listen to example'],
  ['de', 'Beispiel anzeigen', 'Beispiel ausblenden', 'Beispiel anhören'],
]) test(`the optional sentence has its own German audio and labelled controls in ${lang}`, async () => {
  const { state, WordExample, WordSound, played } = await setup(lang);
  const render = text => state.render(WordExample, { text });
  for (const empty of [null, undefined, ' ', 'null']) assert.equal(render(empty), null);
  const sentence = first.words.example_sentence;
  const closed = render(sentence);
  assert.equal(find(closed, 'Button')[0].props.children[0], show);
  assert.equal(find(closed, WordSound).length, 0);
  find(closed, 'Button')[0].props.onClick();
  const open = render(sentence);
  assert.equal(find(open, 'p')[0].props.lang, 'de');
  const play = props => find(WordSound(props), 'button')[0];
  play({ text: 'der Tisch', url: '/word.mp3' }).props.onClick();
  const audio = play(find(open, WordSound)[0].props);
  assert.equal(audio.props['aria-label'], listen);
  audio.props.onClick();
  assert.deepEqual(played, [['/word.mp3', 'der Tisch'], [null, sentence]]);
  const toggle = find(open, 'Button')[0];
  assert.equal(toggle.props.children[0], hide);
  toggle.props.onClick();
  assert.equal(find(render(sentence), 'p').length, 0);
});
