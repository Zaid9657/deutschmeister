import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, rmdir, unlink } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { benchmarkVoices } from '../scripts/real-life/voices.mjs';

const env = {
  GOOGLE_TTS_ACCESS_TOKEN: 'mock-google-token',
  GOOGLE_CLOUD_PROJECT: 'mock-project',
  OPENAI_API_KEY: 'mock-openai-token',
};
const mockClip = Buffer.concat([Buffer.from('ID3'), Buffer.alloc(240)]);

test('voice benchmark needs explicit live mode and both providers before the first call', async () => {
  let calls = 0;
  const request = async () => { calls++; };
  const dry = await benchmarkVoices([], env, request);
  assert.equal(dry.mode, 'offline');
  assert.deepEqual(dry.missing, []);
  assert.equal(dry.requestsPerProvider, 3);
  for (const key of Object.keys(env)) {
    const incomplete = { ...env, [key]: ' ' };
    await assert.rejects(benchmarkVoices(['--live'], incomplete, request), new RegExp(key));
  }
  await assert.rejects(benchmarkVoices(['--live', 'private input'], env, request), /Usage/);
  assert.equal(calls, 0);
});

test('both providers receive the same fixed German text and blind clips stay in scratch storage', async t => {
  const calls = [];
  const result = await benchmarkVoices(['--live'], env, async (url, options) => {
    calls.push({ url, options, body: JSON.parse(options.body) });
    return url.startsWith('https://texttospeech.googleapis.com/')
      ? Response.json({ audioContent: mockClip.toString('base64') })
      : new Response(mockClip);
  });
  const root = fileURLToPath(new URL('../.cache/real-life/', import.meta.url));
  assert.ok(result.directory.startsWith(root));
  const read = name => readFile(resolve(result.directory, name));
  const names = ['manifest.json', 'reveal.json', '1-A.mp3', '1-B.mp3', '2-A.mp3', '2-B.mp3', '3-A.mp3', '3-B.mp3'];
  t.after(async () => {
    for (const name of names) await unlink(resolve(result.directory, name));
    await rmdir(result.directory);
  });
  const manifest = JSON.parse(await read('manifest.json'));
  const { reveal } = JSON.parse(await read('reveal.json'));
  assert.doesNotMatch(JSON.stringify(manifest), /google|openai|neural2|coral/i);
  assert.doesNotMatch(JSON.stringify({ result, reveal, manifest }), /mock-/);
  assert.equal(calls.length, 6);
  assert.equal(manifest.pairs.length, 3);
  for (const [i, pair] of manifest.pairs.entries()) {
    const group = calls.slice(2 * i, 2 * i + 2);
    const google = group.find(c => c.url === 'https://texttospeech.googleapis.com/v1/text:synthesize');
    const openai = group.find(c => c.url === 'https://api.openai.com/v1/audio/speech');
    assert.equal(google.body.input.text, pair.text);
    assert.equal(google.body.voice.name, 'de-DE-Neural2-G');
    assert.equal(google.options.headers.Authorization, 'Bearer ' + env.GOOGLE_TTS_ACCESS_TOKEN);
    assert.equal(google.options.headers['x-goog-user-project'], env.GOOGLE_CLOUD_PROJECT);
    assert.equal(openai.body.input, pair.text);
    assert.equal(openai.body.voice, 'coral');
    assert.equal(openai.body.model, 'gpt-4o-mini-tts');
    assert.equal(openai.options.headers.Authorization, 'Bearer ' + env.OPENAI_API_KEY);
    assert.equal(openai.options.headers['x-goog-user-project'], undefined);
    for (const [j, name] of pair.files.entries()) {
      const entry = reveal.find(item => item.file === name);
      assert.equal(entry.provider, group[j] === google ? 'google' : 'openai');
      assert.ok(entry.ms >= 0);
      assert.deepEqual(await read(name), mockClip);
    }
  }
});

test('voice benchmark stops on invalid, oversized or failed audio without exposing provider errors', async () => {
  for (const respond of [
    () => new Response('mock-google-token', { status: 403 }),
    () => { throw new Error('mock-openai-token'); },
    () => new Response(Buffer.alloc(2 * 1024 * 1024)),
    () => Response.json({ audioContent: '****' }),
    () => new Response('invalid mp3'),
  ]) {
    let calls = 0;
    await assert.rejects(benchmarkVoices(['--live'], env, async () => {
      calls++;
      return respond();
    }), /^(?:Error: )?(?:google|openai) speech failed(?: \(HTTP \d+\))?$/);
    assert.equal(calls, 1);
  }
});
