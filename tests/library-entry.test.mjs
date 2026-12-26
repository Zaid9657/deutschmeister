import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { matchesGrammarTopic } from '../astro-site/src/lib/grammarSearch.js';
import { hasRecording } from '../src/lib/listeningRecording.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('free listening and the public library precede the course offer on the generated home', () => {
  const home = read('astro-site/src/pages/index.astro');
  assert.match(home, /href="\/listening\/a1\.1"[^>]*data-anon-only/);
  assert.match(home, /href="#free-library"[\s\S]*<FreeLibrary \/>[\s\S]*<HomeDoors \/>/);
  const ar = JSON.parse(read('translations/learning-entry.json'));
  for (const key of ['Learn German through', 'everyday situations.', 'Try listening', 'Browse free practice']) {
    assert.match(ar[key], /\p{Script=Arabic}/u);
  }
});

test('Arabic search tolerates vowel signs, elongation and optional hamza without ignoring level selection', () => {
  const label = 'الأفعال الشاذة';
  assert.ok(matchesGrammarTopic(label, 'a1.1', 'الافْعــال'));
  assert.ok(!matchesGrammarTopic(label, 'a1.1', 'الافْعــال', 'a1.2'));
});

test('a stalled progress lookup preserves playable exercises and changing level or learner discards stale results', async () => {
  let user = { id: 'synthetic' }, index, effect;
  const state = [];
  let fail = true;
  const supabase = {
    from: () => ({
      select() { return this; },
      ilike() { return this; },
      eq() { return this; },
      order(column) {
        if (column === 'level') return this;
        return { data: [{ id: 1, level: 'a1.1' }, { id: 2, status: 'pending' }] };
      },
      then(resolve) { resolve({ data: [{ exercise_id: 1, completed_at: '2026-12-26' }] }); },
      in() { return fail ? 'timeout' : { data: [{ exercise_id: 1, completed_at: '2026-12-26' }] }; },
    }),
  };
  const { useLevelExercises: runHook, useListeningLevels: runIndex } = await loadJsxModule('src/hooks/useListening.js', {
    react: {
      useState(initial) {
        const n = index++;
        if (!(n in state)) state[n] = initial;
        return [state[n], value => { state[n] = typeof value === 'function' ? value(state[n]) : value; }];
      },
      useEffect(fn) { effect = fn; },
      useCallback: fn => fn,
    },
    '../utils/supabase': { supabase },
    '../contexts/AuthContext': { useAuth: () => ({ user }) },
    '../utils/withTimeout': { withTimeout: async x => {
      if (x === 'timeout') throw new Error('timeout');
      return x;
    } },
    '../config/levels': { LEVEL_ORDER: ['A1.1'] },
    '../lib/listeningProgress.js': { isListeningDone: row => Boolean(row?.completed_at) },
    '../lib/listeningRecording.js': { hasRecording },
  });
  function render(level = 'a1.1') { index = 0; return runHook(level); }
  assert.ok(render().loading);
  effect();
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(render().progressUnavailable);
  assert.equal(render().exercises.length, 1);
  assert.equal(render().exercises[0].progress, null);
  fail = false;
  render().retry();
  assert.ok(render().loading);
  effect();
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(render().exercises[0].progress.completed_at);
  assert.ok(render('a1.2').loading);
  user = null;
  assert.equal(render().exercises.length, 0);

  state.length = 0;
  user = { id: 'first' };
  index = 0;
  assert.ok(runIndex().loading);
  effect();
  await new Promise(resolve => setImmediate(resolve));
  index = 0;
  assert.equal(runIndex().levels[0].completedExercises, 1);
  user = { id: 'second' };
  index = 0;
  assert.equal(runIndex().levels.length, 0);
});
