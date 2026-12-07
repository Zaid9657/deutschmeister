import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = path => readFileSync(new URL('../src/' + path, import.meta.url), 'utf8');

// Exercise the actual Supabase adapters with resolved error responses, like
// supabase-js returns on blocked requests. No production data or credentials.
function service(file, fn, responses) {
  const source = read('services/' + file + '.js')
    .replace(/^import[^\n]+\n/gm, '').replace(/^export /gm, '');
  const supabase = {
    from(table) {
      return {
        select() { return this; },
        eq() { return table === 'words' ? responses.shift() : this; },
        order() { return responses.shift(); },
      };
    },
  };
  return vm.runInNewContext(source + '\n' + fn, { supabase });
}

test('reading list errors and malformed results are retriable, only a confirmed empty list is empty', async () => {
  const load = service('readingService', 'getReadingLessonsByLevel', [
    { error: new Error('offline'), data: null }, { data: null }, { data: [] },
    { data: [{ id: 'intro', level: 'a1.1' }] },
  ]);
  const request = () => load('a1.1', { throwOnError: true });
  await assert.rejects(request(), /offline/);
  await assert.rejects(request(), /Missing reading lessons/);
  assert.equal((await request()).length, 0);
  assert.equal((await request())[0].id, 'intro');

  const page = read('pages/ReadingLessonsPage.jsx');
  assert.match(page, /getReadingLessonsByLevel\(level, \{ throwOnError: true \}\)/);
  assert.match(page, /hasLessons &&[\s\S]*?\{completedCount\}\/\{lessons.length\}/);
  assert.match(page, /<DataState loading=\{loading\} error=\{error\} onRetry=[\s\S]*?<EmptyState[\s\S]*?<\/DataState>/);
});

test('a failed word count never becomes zero, and the next successful read can report zero or a positive count', async () => {
  const load = service('vocabularyService', 'countWordsForLevel', [
    { error: new Error('offline'), count: 0 }, { count: null }, { count: 0 }, { count: 3 },
  ]);
  await assert.rejects(load('a1.1'), /offline/);
  await assert.rejects(load('a1.1'), /Missing word count/);
  assert.equal(await load('a1.1'), 0);
  assert.equal(await load('a1.1'), 3);
});

test('word count failures preserve other levels, omit the partial total and retry only failed levels', async () => {
  const page = read('pages/VocabularySectionPage.jsx');
  const loader = page.slice(page.indexOf('const loadCounts ='), page.indexOf('    loadCounts();'));
  const retry = page.slice(page.indexOf('const failedLevels ='), page.indexOf('  // Calculate completed words'));
  let counts = {};
  let requested = ['a1.1', 'a1.2'];
  const calls = [];
  const scope = {
    levels: requested, cancelled: false, withTimeout: p => p,
    countWordsForLevel: async level => {
      calls.push(level);
      if (level === 'a1.2' && calls.length === 2) throw new Error('offline');
      return level === 'a1.1' ? 3 : 4;
    },
    setWordCounts: next => { counts = typeof next === 'function' ? next(counts) : next; },
    setRequestedLevels: levels => { requested = levels; },
  };
  const load = () => vm.runInNewContext(loader + '\nloadCounts()', { ...scope, requestedLevels: requested });
  const state = () => vm.runInNewContext(retry + '\n({ countsLoading, failedLevels, retryCounts, totalWords })', { ...scope, wordCounts: counts });
  assert.equal(state().countsLoading, true);
  await load();
  assert.deepEqual({ ...counts }, { 'a1.1': 3, 'a1.2': null });
  assert.equal(state().failedLevels.length, 1);
  state().retryCounts();
  assert.equal(state().countsLoading, true);
  assert.equal(counts['a1.1'], 3);
  await load();
  assert.deepEqual(calls, ['a1.1', 'a1.2', 'a1.2']);
  assert.equal(state().totalWords, 7);
  assert.equal(state().failedLevels.length, 0);
  assert.match(page, /wordCount === 0 \? 'No words yet'/);
  assert.match(page, /countsLoading \? [^\n]+ : failedLevels.length > 0/);
  assert.match(page, /onClick=\{retryCounts\}/);
});
