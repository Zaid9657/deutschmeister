// Run with Node. Only --live can spend credits. The input is always this fixed corpus.
import { randomInt } from 'node:crypto';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TEACHER_VOICE } from '../../netlify/functions/_shared/speakingAI.mjs';

const phrases = [
  'Guten Tag. Ich möchte bitte einen Termin vereinbaren.',
  'Wäre die Wohnung ab dem fünfzehnten März frei?',
  'Könnten Sie mir erklären, welche Unterlagen ich zur Einschreibung mitbringen muss?',
];
const characters = phrases.reduce((n, text) => n + [...text].length, 0);
const required = ['OPENAI_API_KEY', 'GOOGLE_TTS_ACCESS_TOKEN', 'GOOGLE_CLOUD_PROJECT'];
const cache = fileURLToPath(new URL('../../.cache/real-life/', import.meta.url));
const maxClip = 1024 * 1024;
const models = { google: 'de-DE-Neural2-G', openai: 'gpt-4o-mini-tts' };

// Bound the stream even when the server omits Content-Length or uses compression.
async function readAudio(response, google) {
  const limit = google ? 1.5 * maxClip : maxClip;
  if (!response.ok || Number(response.headers.get('content-length')) > limit) {
    await response.body?.cancel();
    throw new Error('Unusable response');
  }
  const chunks = [];
  let bytes = 0;
  for await (const chunk of response.body) {
    bytes += chunk.byteLength;
    if (bytes > limit) throw new Error('Response too large');
    chunks.push(chunk);
  }
  let audio = Buffer.concat(chunks);
  if (google) {
    const { audioContent } = JSON.parse(audio.toString('utf8'));
    if (typeof audioContent !== 'string') throw new Error('Missing audio');
    audio = Buffer.from(audioContent, 'base64');
    if (audio.toString('base64') !== audioContent) throw new Error('Malformed audio');
  }
  const mp3 = audio.toString('ascii', 0, 3) === 'ID3' || (audio[0] === 255 && (audio[1] & 224) === 224);
  if (!mp3 || audio.length < 128 || audio.length > maxClip) throw new Error('Invalid MP3');
  return audio;
}

async function synthesize(provider, text, env, request) {
  const google = provider === 'google';
  const url = google ? 'https://texttospeech.googleapis.com/v1/text:synthesize' : 'https://api.openai.com/v1/audio/speech';
  const headers = {
    'Content-Type': 'application/json',
    Authorization: 'Bearer ' + (google ? env.GOOGLE_TTS_ACCESS_TOKEN : env.OPENAI_API_KEY),
  };
  if (google) headers['x-goog-user-project'] = env.GOOGLE_CLOUD_PROJECT;
  const body = google
    ? { input: { text }, voice: { languageCode: 'de-DE', name: models.google }, audioConfig: { audioEncoding: 'MP3' } }
    : { model: models.openai, voice: TEACHER_VOICE, input: text, response_format: 'mp3' };
  const start = performance.now();
  let status;
  try {
    const response = await request(url, {
      method: 'POST', headers, body: JSON.stringify(body), redirect: 'error', signal: AbortSignal.timeout(30_000),
    });
    status = response.status;
    const audio = await readAudio(response, google);
    return { audio, ms: Math.round(performance.now() - start) };
  } catch {
    // Provider errors and transport exceptions may include request credentials.
    throw new Error(provider + ' speech failed' + (Number.isInteger(status) ? ' (HTTP ' + status + ')' : ''));
  }
}

export async function benchmarkVoices(args = [], env = process.env, request = fetch) {
  if (args.length && (args.length !== 1 || args[0] !== '--live')) throw new Error('Usage: node scripts/real-life/voices.mjs [--live]');
  const missing = required.filter(name => !env[name]?.trim());
  const plan = {
    requestsPerProvider: phrases.length,
    inputCharactersPerProvider: characters,
    // https://cloud.google.com/text-to-speech/pricing — excludes the free allowance.
    googleListPriceUSD: Number((characters * 16 / 1_000_000).toFixed(6)),
    openaiUsage: 'Check billed speech usage at https://developers.openai.com/api/docs/pricing',
  };
  if (!args.length) return { mode: 'offline', missing, ...plan };
  if (missing.length) throw new Error('Missing ' + missing.join(', '));

  const clips = [];
  const pairs = [];
  const reveal = [];
  for (const [index, text] of phrases.entries()) {
    const order = randomInt(2) ? ['openai', 'google'] : ['google', 'openai'];
    const files = [];
    for (const [position, provider] of order.entries()) {
      const file = (index + 1) + '-' + (position ? 'B' : 'A') + '.mp3';
      const { audio, ms } = await synthesize(provider, text, env, request);
      clips.push({ file, audio });
      files.push(file);
      reveal.push({ file, provider, ms, bytes: audio.length });
    }
    pairs.push({ text, files });
  }

  await mkdir(cache, { recursive: true });
  const directory = await mkdtemp(resolve(cache, 'voices-'));
  const save = (file, data) => writeFile(resolve(directory, file), data, { flag: 'wx', mode: 0o600 });
  for (const { file, audio } of clips) await save(file, audio);
  await save('reveal.json', JSON.stringify({ models, openaiVoice: TEACHER_VOICE, reveal, ...plan }, null, 2));
  await save('manifest.json', JSON.stringify({
    instructions: 'Both voices are synthetic. Rate German pronunciation, natural rhythm and clarity for learners from 1–5 before opening reveal.json.',
    pairs,
  }, null, 2));
  return { mode: 'live', directory, ...plan };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    console.log(JSON.stringify(await benchmarkVoices(process.argv.slice(2)), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
