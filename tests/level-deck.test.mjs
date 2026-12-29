import test from 'node:test';
import assert from 'node:assert/strict';
import { levelQueue } from '../src/lib/levelDeck.js';
import * as scheduler from '../src/services/srsScheduler.js';
import { loadJsxModule } from './helpers/renderJsx.mjs';

const now = Date.parse('2026-12-28T08:00:00Z');
const words = ['new','future','old','older'].map(id => ({ id }));

test('level flashcards respect due dates when switching topics and revisiting a word', () => {
  const cards = new Map([['future',10], ['old',-1], ['older',-10]].map(([id, minutes]) =>
    [id, { reps: 1, due_at: new Date(now + 60_000 * minutes).toISOString() }]));
  const ready = levelQueue(words, cards, now);
  assert.deepEqual(ready.queue.map(w => w.id), ['older','old','new']);
  assert.equal(ready.next, now + 600000);
  assert.equal(levelQueue([words[1]], cards, ready.next - 1).queue.length, 0);
  assert.equal(levelQueue([words[1]], cards, ready.next).queue.length, 1);
});

test('guests retain the schedule only in this tab and preserve cards from other topics', async () => {
  const store = new Map();
  const sessionStorage = { setItem: (k,v) => store.set(k,v), getItem: k => store.get(k) };
  const { keepGuestSchedule, guestSchedule } = await loadJsxModule('src/lib/levelDeck.js', {}, { sessionStorage });
  for (const id of ['tea','coffee']) assert.ok(keepGuestSchedule('level', [[id,{ reps: 1 }]]));
  assert.deepEqual([...guestSchedule('level').keys()], ['tea','coffee']);
  assert.equal(guestSchedule('different').size, 0);
  sessionStorage.setItem = () => { throw new Error('blocked'); };
  assert.equal(keepGuestSchedule('level', []), false);
});

const wordId = '00000000-0000-4000-8000-000000000001';
async function service(refuse = false) {
  let row = null;
  const writes = [];
  const supabase = { from(name) {
    assert.equal(name, 'vocab_srs_cards');
    const filters = {};
    let update;
    return {
      upsert(rows, options) {
        assert.equal(options.ignoreDuplicates, true);
        assert.equal(rows[0].user_id,'test');
        row ||= { ...rows[0], reps: 0 };
        return {};
      },
      eq(k,v) { filters[k] = v; return this; },
      select() { return this; },
      update(v) { update = v; return this; },
      in(k, ids) {
        assert.equal(filters.user_id, 'test');
        return refuse ? {error: {}} : { data: ids.includes(row?.[k]) ? [row] : [] };
      },
      maybeSingle() {
        if (refuse || !Object.entries(filters).every(([k,v]) => row[k] === v)) return {data:null};
        row = { ...row, ...update };
        writes.push(row);
        return {data:{ word_id: row.word_id }};
      },
    };
  }};
  const api = await loadJsxModule('src/services/srsService.js', { '../utils/supabase.js': { supabase }, './srsScheduler.js': scheduler });
  return { ...api, writes };
}

for (const [grade,minutes] of [10,1440,4320,10080].entries()) {
  test('signed-in grade ' + grade + ' schedules the labelled interval and protects against stale taps', async () => {
    const api = await service();
    const start = Date.now();
    const result = await api.gradeLevelWord('test',wordId,null,grade);
    const at = Date.parse(result.due_at) - minutes * 60_000;
    assert.ok(at >= start && at <= Date.now());
    const loaded = await api.levelSchedule('test',[{id:wordId}]);
    assert.equal(loaded.get(wordId).reps, 1);
    assert.equal(loaded.get(wordId).due_at, result.due_at);
    assert.equal(await api.gradeLevelWord('test',wordId,null,grade),null);
    assert.equal(api.writes.length,1);
    assert.equal((await api.gradeLevelWord('test',wordId,loaded.get(wordId),2)).reps,2);
  });
}

test('failed reads and unconfirmed writes cannot silently start or advance a session', async () => {
  const api = await service(true);
  await assert.rejects(api.levelSchedule('test',[{id:wordId}]));
  assert.equal(await api.gradeLevelWord('test',wordId,null,1), null);
  assert.equal(api.writes.length,0);
});

test('a level card keeps examples and sound available, hides the answer and guards a failed double tap', async () => {
  const { hooks } = await import('./helpers/sound.mjs');
  const { sayIn } = await import('../src/lib/uiLanguage.js');
  const { displayGerman } = await import('../src/utils/wordDisplay.js');
  const deck = hooks();
  const card = hooks();
  let current = deck;
  const react = Object.fromEntries(Object.keys(deck.react).map(name =>
    [name, (...args) => current.react[name](...args)]));
  let calls = 0;
  const { default: LevelDeck } = await loadJsxModule('src/components/vocab/LevelDeck.jsx', {
    react, 'lucide-react': { RotateCcw: 'rotate' },
    '../../hooks/useUiText.js': { default: () => ({ say: sayIn('ar'), lang: 'ar' }) },
    '../../utils/wordDisplay.js': { displayGerman },
    '../../utils/withTimeout.js': { withTimeout: p => p },
    '../../lib/levelDeck.js': { levelQueue },
    '../../services/srsScheduler.js': scheduler,
    '../../services/srsService.js': {
      levelSchedule: async () => new Map(),
      gradeLevelWord: async () => { calls++; return null; },
    },
    './SrsTrainer.jsx': {
      WordSound: 'sound', WordExample: 'example',
      GRADE_BUTTONS: [0,1,2,3].map(grade => ({grade, time:['10'], label:['grade']})),
    },
    ...Object.fromEntries(['Button','Card','Chip'].map(type => ['../ui/' + type + '.jsx', { default: type }])),
  });
  const props = { userId:'test', level:'a1.1', words:[{ id:wordId, article:'der', word:'Tisch', translation:'table', example:'Das ist ein Tisch.' }] };
  function nodes(t) {
    if (Array.isArray(t)) return t.flatMap(nodes);
    return t?.props ? [t, ...nodes(t.props.children)] : [];
  }
  const render = () => { current = deck; return deck.render(LevelDeck, props); };
  const prompt = () => nodes(render()).find(n => typeof n.type === 'function');
  render();
  await new Promise(resolve => setImmediate(resolve));
  const active = prompt();
  const view = () => { current = card; return nodes(card.render(active.type,active.props)); };
  for (const expected of [false,true,false]) {
    const tree = view();
    assert.equal(tree.some(n => n.props.children.includes('table')),expected);
    assert.equal(tree.filter(n => n.type === 'Chip').length,expected ? 4 : 0);
    assert.equal(tree.find(n => n.type === 'sound').props.text,'der Tisch');
    assert.equal(tree.find(n => n.type === 'example').props.text,props.words[0].example);
    tree.find(n => n.type === 'button').props.onClick();
  }
  await Promise.all([active.props.onGrade(0),active.props.onGrade(3)]);
  assert.equal(calls,1);
  assert.equal(prompt().props.error,true);
  assert.equal(prompt().props.word.id,wordId);
  deck.unmount();
});
