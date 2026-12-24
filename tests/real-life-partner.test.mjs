import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PLAN, SENTENCES, testPartner } from '../scripts/real-life/partner.mjs';

const real = { fetch: globalThis.fetch, error: console.error };
const mp3 = Buffer.from(`ID3${'x'.repeat(300)}`);
const env = () => ({ GOOGLE_TTS_API_KEY: 'google-secret', OPENAI_API_KEY: 'sk-openai-secret', DM_OUT: mkdtempSync(join(tmpdir(), 'partner-')) });
const microsoft = { AZURE_SPEECH_KEY: 'azure-secret', AZURE_SPEECH_REGION: 'westeurope' };

test('the owner\'s test of the real voice sends nothing without --live and says what it would cost', async () => {
  globalThis.fetch = async () => { throw new Error('no request may leave'); };
  try {
    assert.deepEqual((await testPartner([], {})).ready, { google: false, microsoft: false, openai: false });
    assert.equal((await testPartner([], env())).mode, 'offline: nothing was sent');
    await assert.rejects(testPartner(['--live'], { OPENAI_API_KEY: 'x' }), /No voice is set up/);
    await assert.rejects(testPartner(['--other'], env()), /Usage/);
  } finally { globalThis.fetch = real.fetch; }
  assert.ok(PLAN.characters < 1000 && PLAN.googleAtMostUSD <= 0.03, JSON.stringify(PLAN));
  assert.equal(new Set(SENTENCES.map(([level]) => level)).size, 9, 'every level and the spoken level check');
});

test('it judges each service on its own answers and never shows or saves a key', async () => {
  const asked = [];
  console.error = () => {};
  globalThis.fetch = async (url, init) => {
    asked.push(String(url));
    if (String(url).includes('texttospeech')) return Response.json({ audioContent: mp3.toString('base64') });
    if (String(url).includes('microsoft')) return new Response(mp3);
    // The old model answers, the new one is refused and repeats the key.
    return init.body.get('model') === 'gpt-transcribe' ? Response.json({ error: { message: 'no access for sk-openai-secret' } }, { status: 403 }) : Response.json({ text: 'Guten Tag! Was möchten Sie trinken?' });
  };
  try {
    const given = { ...env(), ...microsoft }; const said = [];
    const { summary, directory } = await testPartner(['--live'], given, (line) => said.push(line));
    assert.deepEqual([summary.voices.Google.spoken, summary.voices.Microsoft.spoken], ['10 of 10', '10 of 10']);
    assert.deepEqual(['texttospeech', 'tts.speech.microsoft'].map((host) => asked.filter((u) => u.includes(host)).length), [10, 10], 'neither speaks for the other');
    assert.equal(summary.ears['gpt-4o-mini-transcribe'].answered, '20 of 20');
    assert.equal(summary.ears['gpt-transcribe'].answered, '0 of 20', 'the old model does not answer for the new one');
    assert.equal(asked.filter((u) => u.includes('/audio/speech')).length, 0, 'and OpenAI does not speak for them');
    const files = readdirSync(directory);
    assert.equal(files.filter((f) => f.endsWith('.mp3')).length, 20);
    const everything = said.join('\n') + ['Result.html', 'result.json'].map((f) => readFileSync(join(directory, f), 'utf8')).join('\n');
    assert.doesNotMatch(everything, /openai-secret|google-secret|azure-secret/);
    for (const clip of everything.match(/src="[^"]+"/g)) assert.ok(files.includes(clip.slice(5, -1)), clip);
    assert.equal(JSON.parse(readFileSync(join(directory, 'result.json'), 'utf8')).rows[0].ears['gpt-4o-mini-transcribe'].right, 100, 'in percent');
    assert.equal(statSync(join(directory, 'result.json')).mode & 0o077, 0, 'readable by the owner only');
  } finally { globalThis.fetch = real.fetch; console.error = real.error; }
});

test('a wrong setting stops that voice after its first sentence and says what the service said', async () => {
  let calls = 0;
  console.error = () => {};
  globalThis.fetch = async (url) => {
    if (String(url).includes('microsoft')) return new Response(mp3);
    calls += 1; return Response.json({ error: { message: 'Cloud Text-to-Speech API has not been used in this project' } }, { status: 403 });
  };
  try {
    const said = [];
    const { summary } = await testPartner(['--live'], { ...env(), ...microsoft, OPENAI_API_KEY: '' }, (line) => said.push(line));
    assert.equal(calls, 1);
    assert.deepEqual([summary.voices.Google.spoken, summary.voices.Microsoft.spoken], ['0 of 10', '10 of 10']);
    assert.match(said[0], /FAILED: .*403.*has not been used/);
  } finally { globalThis.fetch = real.fetch; console.error = real.error; }
});

test('a key file that is none says so without a word from the file', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'partner-'));
  const file = (name, words) => { const path = join(folder, name); writeFileSync(path, words); return path; };
  for (const path of [file('only-the-key', 'AIzaSECRETSECRET'), file('other.json', '{"private_key":"SECRET"}'), file('null.json', 'null'), join(folder, 'missing')]) {
    await assert.rejects(testPartner([], { GOOGLE_TTS_KEY_FILE: path }), (error) => /not the key file of a Google service account/.test(error.message) && !/SECRET|AIza/.test(`${error.message}${error.cause || ''}`), path);
  }
  assert.equal((await testPartner([], { GOOGLE_TTS_KEY_FILE: file('account.json', '{"client_email":"a@example.com","private_key":"k"}') })).ready.google, true);
});
