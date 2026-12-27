import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { hooks } from './helpers/sound.mjs';
import { sayIn } from '../src/lib/uiLanguage.js';
import * as scheduler from '../src/services/srsScheduler.js';

function find(tree, type) {
  if (Array.isArray(tree)) return tree.flatMap(child => find(child, type));
  if (!tree?.props) return [];
  return [...(tree.type === type ? [tree] : []), ...find(tree.props.children, type)];
}

for (const [lang, reveal, choices] of [
  ['en', 'Show meaning', [['Again', '10 min'], ['Hard', '1 day'], ['Good', '3 days'], ['Easy', '1 week']]],
  ['ar', 'إظهار المعنى', [['مجدّدًا', '١٠ دقائق'], ['صعب', 'يوم'], ['جيّد', '٣ أيام'], ['سهل', 'أسبوع']]],
]) test(`trainer presents the four intervals after reveal in ${lang}`, async () => {
  const state = hooks();
  // Keep reload's callback identity across renders just as React does.
  const react = { ...state.react, useCallback: fn => state.react.useRef(fn).current };
  const reviews = [];
  let dueAgain = false;
  const { default: Trainer } = await loadJsxModule('src/components/vocab/SrsTrainer.jsx', {
    react, 'lucide-react': {},
    '../../hooks/useUiText.js': { default: () => ({ say: sayIn(lang) }) },
    '../../contexts/AuthContext': { useAuth: () => ({ user: { id: 'fixture' } }) },
    '../../contexts/SubscriptionContext': { useSubscription: () => ({}) },
    '../../config/freeTier': { FREE_LEVELS: ['a1.1'] },
    '../../services/srsService': {
      fetchDeckCounts: async () => ({ total: 1, due: reviews.length && !dueAgain ? 0 : 1, ok: true }),
      fetchDueCards: async () => reviews.length && !dueAgain ? [] : [{ word_id: '1', words: { german: 'Tisch', english: 'table' } }],
      recordReview: async (id, card, grade, schedule) => {
        reviews.push([id, grade, schedule]);
        return scheduler.review(card, grade, new Date(), schedule);
      },
    },
    '../../services/srsScheduler': scheduler,
    '../../services/vocabularyService': {}, '../../utils/wordDisplay': { displayGerman: (_, word) => word },
    '../../lib/lesson/speech.js': {}, '../../lib/lesson/usePlayback.js': {}, '../lesson/PlayButton.jsx': {},
    '../CompletionMoment': { default: 'CompletionMoment' },
    ...Object.fromEntries(['Button', 'Card', 'Chip', 'Stat'].map(key => [`../ui/${key}.jsx`, { default: key }])),
  });
  const render = () => state.render(Trainer);
  render();
  await new Promise(resolve => setImmediate(resolve));
  const front = render();
  assert.equal(find(front, 'Card')[2].props['aria-hidden'], true);
  const [show] = find(front, 'Button');
  assert.equal(show.props.children[0], reveal);
  show.props.onClick();
  const back = render();
  assert.equal(find(back, 'Card')[2].props['aria-hidden'], false);
  const ratings = find(back, 'Chip').filter(chip => chip.props.onClick);
  assert.deepEqual(ratings.map(chip => {
    const [outer, inner] = find(chip, 'span');
    return [outer.props.children[0], inner.props.children[0]];
  }), choices);
  await ratings[0].props.onClick();
  assert.deepEqual(reviews, [['fixture', 0, 'fixed']]);
  const end = render();
  assert.equal(find(end, 'CompletionMoment').length, 1);
  const [refresh] = find(end, 'Button');
  assert.equal(refresh.props.children[1], lang === 'ar' ? 'تحقّق من البطاقات المستحقّة' : 'Check for due cards');
  await refresh.props.onClick();
  assert.equal(find(render(), 'CompletionMoment')[0].props.celebrate, false);
  dueAgain = true;
  await refresh.props.onClick();
  assert.equal(find(render(), 'Button')[0].props.children[0], reveal);
  assert.equal(reviews.length, 1);
});

test('the vocabulary trainer remounts at the account boundary', () => {
  const source = readFileSync(new URL('../src/pages/VocabularySectionPage.jsx', import.meta.url), 'utf8');
  assert.match(source, /<SrsTrainer key=\{user\.id\} \/>/);
});
