import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../src/pages/VideoDetailPage.jsx', import.meta.url), 'utf8');

async function readVideo(response, { cancel = false } = {}) {
  const sourceEffect = source.match(/useEffect\(\(\) => \{([\s\S]+?)\}, \[id, attempt\]\);/)?.[1];
  assert.ok(sourceEffect, 'the read is driven by the video and retry attempt');
  const results = [];
  const filters = [];
  const query = {
    select() { return this; },
    eq(key, value) { filters.push([key, value]); return this; },
    maybeSingle() { return response(); },
  };
  const cleanup = runInNewContext(`(() => {${sourceEffect}})()`, {
    id: 'video-test', supabase: { from: () => query },
    withTimeout: async pending => pending,
    setResult: result => results.push(result),
  });
  if (cancel) cleanup();
  await new Promise(resolve => setImmediate(resolve));
  return { status: results[0]?.status, filters };
}

test('video details distinguish a missing video from a temporary failure', async () => {
  assert.equal((await readVideo(() => ({ data: null }))).status, 'missing');
  assert.equal((await readVideo(() => ({ error: new Error('503') }))).status, 'error');
  assert.equal((await readVideo(() => Promise.reject(new Error('timeout')))).status, 'error');
  const ready = await readVideo(() => ({ data: { title: 'Synthetic video' } }));
  assert.equal(ready.status, 'ready');
  assert.deepEqual(ready.filters, [['id', 'video-test'], ['published', true]]);
});

test('leaving a video ignores a late read; retry starts a fresh attempt', async () => {
  assert.equal((await readVideo(() => Promise.resolve({ data: {} }), { cancel: true })).status, undefined);
  assert.match(source, /<VideoDetail key=\{id\} id=\{id\} \/>/);
  assert.match(source, /setResult\(\{ status: 'loading' \}\);\s*setAttempt\(n => n \+ 1\)/);
  assert.match(source, /failed && <Button onClick=\{retry\}>/);
});
