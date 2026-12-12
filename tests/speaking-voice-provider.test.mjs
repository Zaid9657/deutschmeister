// The speaking models OpenAI retires (2027-01-06 TTS, 2027-02-26 STT): what each request sends.
// Every provider call is mocked; nothing here reaches OpenAI or Azure.
import test from 'node:test';
import assert from 'node:assert/strict';
import { transcribeAudio, synthesizeSpeech, synthesizeFixedLine, teacherVoice, TEACHER_VOICE } from '../netlify/functions/_shared/speakingAI.mjs';

const KEYS = ['OPENAI_API_KEY', 'AZURE_SPEECH_KEY', 'AZURE_SPEECH_REGION'];
const saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
const realFetch = globalThis.fetch;
test.after(() => {
  globalThis.fetch = realFetch;
  for (const k of KEYS) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; }
});
const setEnv = (env) => { for (const k of KEYS) { if (env[k] === undefined) delete process.env[k]; else process.env[k] = env[k]; } };
const record = (status = 200, body = 'mp3-bytes') => {
  const calls = [];
  globalThis.fetch = async (url, init) => { calls.push({ url, init }); return new Response(body, { status }); };
  return calls;
};
const fails = async (fn) => { try { await fn(); } catch (e) { return e; } throw new Error('expected failure'); };

test('STT uses gpt-transcribe and the `languages` list, never the old `language` field', async () => {
  setEnv({ OPENAI_API_KEY: 'test-openai' });
  const calls = record(200, JSON.stringify({ text: ' Ich wohne in Köln. ', languages: [{ code: 'de' }] }));
  const text = await transcribeAudio({ audioBase64: Buffer.from('abc').toString('base64'), mimeType: 'audio/webm' });
  assert.equal(text, 'Ich wohne in Köln.');
  assert.equal(calls[0].url, 'https://api.openai.com/v1/audio/transcriptions');
  const form = calls[0].init.body;
  assert.equal(form.get('model'), 'gpt-transcribe');
  assert.deepEqual(form.getAll('languages[]'), ['de']);
  assert.equal(form.get('language'), null);
});

test('with Azure set, the teacher speaks through Azure Neural TTS as MP3, the text XML-escaped', async () => {
  setEnv({ OPENAI_API_KEY: 'test-openai', AZURE_SPEECH_KEY: 'test-azure', AZURE_SPEECH_REGION: 'westeurope' });
  assert.equal(teacherVoice(), 'de-DE-KatjaNeural');
  const calls = record();
  const audio = await synthesizeSpeech({ text: 'Tom & <Jerry> sagen "Hallo"' });
  assert.equal(audio, Buffer.from('mp3-bytes').toString('base64'));
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://westeurope.tts.speech.microsoft.com/cognitiveservices/v1');
  const h = calls[0].init.headers;
  assert.equal(h['Ocp-Apim-Subscription-Key'], 'test-azure');
  assert.equal(h['Content-Type'], 'application/ssml+xml');
  assert.match(h['X-Microsoft-OutputFormat'], /mp3$/);
  assert.equal(h.Authorization, undefined, 'the OpenAI key never goes to Azure');
  const ssml = calls[0].init.body;
  assert.match(ssml, /xml:lang="de-DE"/);
  assert.match(ssml, /<voice name="de-DE-KatjaNeural">Tom &amp; &lt;Jerry&gt; sagen &quot;Hallo&quot;<\/voice>/);
  assert.ok(calls[0].init.signal, 'the Azure call carries the TTS deadline');
});

test('Azure failures keep the provider-vs-input split the player relies on', async () => {
  setEnv({ AZURE_SPEECH_KEY: 'test-azure', AZURE_SPEECH_REGION: 'westeurope' });
  for (const status of [401, 403, 429, 503]) {
    record(status, '');
    const e = await fails(() => synthesizeSpeech({ text: 'Hallo' }));
    assert.equal(e.stage, 'tts');
    assert.equal(e.providerUnavailable, true, `azure ${status}`);
  }
  record(400, '');
  assert.equal((await fails(() => synthesizeSpeech({ text: 'Hallo' }))).providerUnavailable, false);
});

test('without Azure, the OpenAI voice runs unchanged (until 2027-01-06)', async () => {
  setEnv({ OPENAI_API_KEY: 'test-openai' });
  assert.equal(teacherVoice(), TEACHER_VOICE);
  const calls = record();
  await synthesizeSpeech({ text: 'Hallo' });
  assert.equal(calls[0].url, 'https://api.openai.com/v1/audio/speech');
  assert.deepEqual(JSON.parse(calls[0].init.body), { model: 'gpt-4o-mini-tts', voice: 'coral', input: 'Hallo', response_format: 'mp3' });
});

test('a cached opening line is per voice, so switching provider never replays the old voice', async () => {
  const voices = [];
  const synthesize = async ({ voice }) => { voices.push(voice); return `audio-${voice}`; };
  const text = `Guten Tag! ${Date.now()}`;
  setEnv({ OPENAI_API_KEY: 'test-openai' });
  assert.equal(await synthesizeFixedLine({ text, synthesize }), 'audio-coral');
  setEnv({ AZURE_SPEECH_KEY: 'test-azure', AZURE_SPEECH_REGION: 'westeurope' });
  assert.equal(await synthesizeFixedLine({ text, synthesize }), 'audio-de-DE-KatjaNeural');
  assert.equal(await synthesizeFixedLine({ text, synthesize }), 'audio-de-DE-KatjaNeural');
  assert.deepEqual(voices, ['coral', 'de-DE-KatjaNeural']);
});
