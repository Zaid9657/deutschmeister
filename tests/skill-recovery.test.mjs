import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

import { hasRecording } from '../src/lib/listeningRecording.js';

const read = path => readFileSync(new URL('../src/' + path, import.meta.url), 'utf8');

test('reading index requests only IDs and levels and rejects partial progress', async () => {
  const rows = [{ id: 'a', level: 'A1.1' }, { id: 'b', level: 'a1.2' }];
  const responses = [{ data: rows, count: 5 }, { data: rows.slice(0, 1) }, { data: rows, count: 2 }];
  const supabase = { from: () => ({ select(columns, options) {
    assert.equal(columns, 'id,level');
    assert.equal(options.count, 'exact');
    return responses.shift();
  } }) };
  const source = read('services/readingService.js').replace(/^import[^\n]+\n/gm, '').replace(/^export /gm, '');
  const load = runInNewContext(source + '\ngetReadingIndex', { supabase, withTimeout: result => result });
  const levels = ['a1.1', 'a1.2'];
  await assert.rejects(load(levels), /Incomplete/);
  await assert.rejects(load(levels), /Missing reading level/);
  const index = await load(levels);
  assert.equal(index['a1.1'][0].id, 'a');
  assert.equal(index['a1.2'][0].id, 'b');
});

test('listening picker offers only populated levels even when the progress lookup fails', async () => {
  const source = read('hooks/useListening.js').split('export function useListeningLevels()')[1]
    .split('export function useLevelExercises')[0];
  const states = [];
  let effect;
  // An exercise without a recording is not offered, so it is not counted either; a level that has only such exercises is empty.
  const catalogue = [{ level: 'a1.1', id: 'a', status: 'completed' }, { level: 'A1.1', id: 'b' }, { level: 'A1.1', id: 'c', status: 'pending' }, { level: 'A1.2', id: 'd', status: 'pending' }];
  const supabase = { from: () => ({
    select() { return this; }, order() { return this; },
    eq() { return { error: new Error('offline') }; },
    then(resolve) { resolve({ data: catalogue }); },
  }) };
  const render = runInNewContext('(() => ' + source + ')', {
    useState(value) {
      const index = states.push(value) - 1;
      return [value, next => { states[index] = next; }];
    },
    useEffect(fn) { effect = fn; },
    useCallback: fn => fn, useAuth: () => ({ user: { id: 'fixture' } }),
    withTimeout: promise => promise, LEVEL_ORDER: ['A1.1', 'A1.2'], supabase, isListeningDone: () => false, hasRecording,
  });
  render();
  effect();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(states[0].length, 1);
  assert.equal(states[0][0].totalExercises, 2);
  assert.equal(states[1], true);
  assert.match(read('pages/Listening/ListeningHome.jsx'), /!levels.length && \([\s\S]*?onClick=\{retry\}/);
});

test('failed podcast loads never advertise a zero and provide a bounded retry', () => {
  const page = read('pages/PodcastsPage.jsx');
  assert.match(page, /await withTimeout\([\s\S]*?from\('podcasts'\)/);
  // The line above the title no longer counts at all (it began the page with „Episodes available: 14", 2026-12-26).
  assert.match(page, /<Radio [^>]*\/>\s*Podcasts\s*</);
  assert.doesNotMatch(page, /Episodes available/);
  assert.match(page, /loadError \|\| !totalCount \? \([\s\S]*?onClick=\{retry\}/);
  assert.match(page, /setAttempt\(n => n \+ 1\)/);
});
