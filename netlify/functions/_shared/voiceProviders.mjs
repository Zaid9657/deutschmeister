// The speaking partner's voice (text → MP3) and ears (recording → text).
//
// OpenAI switches its speech models off on 2027-01-06 and today's transcription
// models on 2027-02-26 (developers.openai.com/api/docs/deprecations, read
// 2026-12-23). Both directions are therefore short lists, tried in order:
//
//   voice  Google Chirp 3 HD, the voice family of the course recordings
//          → Microsoft's Katja, the voice of the site's example sentences
//          → OpenAI gpt-4o-mini-tts until its last day
//          (Google and Microsoft are each used once their settings are there)
//   ears   gpt-4o-mini-transcribe until its last day → gpt-transcribe
//          (OPENAI_TRANSCRIBE_MODEL=gpt-transcribe puts the new one first)
//
// A model that is gone is not asked again, so nothing has to be switched over
// by hand on the day. When no voice is left the caller keeps the conversation
// and sends the text alone: the learner's own device reads it out
// (src/components/speaking/SpeakingSession.jsx).
//
// Every call has a time limit. Together with the teacher's (speakingAI.mjs)
// they stay inside the 45 s the page waits for one answer (Netlify allows 60).
import { createSign } from 'node:crypto';
import { AIError } from './aiError.mjs';

export const OPENAI_SPEECH_ENDS = Date.UTC(2027, 0, 6);
export const OPENAI_TRANSCRIBE_ENDS = Date.UTC(2027, 1, 26);
// 6 January ends 32 hours later in California than it begins here, and a voice
// that is gone refuses at once: while nothing follows it, it is worth asking.
const LAST_VOICE_GRACE_MS = 2 * 24 * 3600_000;

// All attempts of one direction together. Whoever is asked last may use what is
// left; the ones before leave something for the next. A start that somebody pays
// for is refused without a voice, so there each of the three has its full turn.
const VOICE_BUDGET_MS = 9_000;
const PAID_VOICE_BUDGET_MS = 15_000;
const VOICE_ATTEMPT_MS = 5_000;
const BREATH_MS = 2_000;
const EARS_BUDGET_MS = 15_000;
const EARS_ATTEMPT_MS = 12_000;
const SHORTEST_ATTEMPT_MS = 1_500;

/** A key as it was meant: none contains a space or a line break, and Node repeats a header it refuses, key and all, in its error. */
const keyOf = (env, name) => String(env[name] || '').replace(/\s+/g, '');

const SECRETS = ['OPENAI_API_KEY', 'GOOGLE_TTS_API_KEY', 'GOOGLE_TTS_PRIVATE_KEY', 'AZURE_SPEECH_KEY'];
/** A provider's own words, without any of our keys. */
const hide = (text, env) => SECRETS.flatMap((name) => [env[name], keyOf(env, name)]).filter(Boolean)
  .reduce((clean, secret) => clean.replaceAll(secret, '…'), String(text)).replace(/\bsk-[\w*-]+/g, '…');

/**
 * What went wrong, for our logs and the owner's test, never for the learner.
 * Our own errors say it; of any other only the kind is kept, not its text.
 */
const reasonOf = (error) => (error instanceof AIError
  ? [error.message, error.detail].filter(Boolean).join(': ')
  : [error?.name, error?.code || error?.cause?.code].filter(Boolean).join(' '));

async function refusal(stage, who, res, env) {
  const detail = hide(await res.text().catch(() => ''), env).slice(0, 600);
  return Object.assign(new AIError(stage, `${who} ${res.status}`, 502, detail), { providerStatus: res.status });
}

// ---------------------------------------------------------------------------
// The voice
// ---------------------------------------------------------------------------

/** OpenAI's warm, teacher-suited voice: today's teacher. */
export const TEACHER_VOICE = 'coral';
/** Google's "warm" voice: the teacher from 2027 on. */
export const GOOGLE_TEACHER_VOICE = 'de-DE-Chirp3-HD-Sulafat';
/** Microsoft's clear standard German, as in scripts/generate-example-audio.mjs. */
export const AZURE_TEACHER_VOICE = 'de-DE-KatjaNeural';
const TTS_MODEL = 'gpt-4o-mini-tts';

// Beginners hear about 140 words a minute instead of about 160
// (measured on this voice in the course library).
const SPEED = { 'A1.1': 0.85, 'A1.2': 0.9, 'A2.1': 0.95, placement: 0.95 };
export const speedFor = (level) => SPEED[level] || 1;

/** What is read out: the reply without markdown and emoji. */
export const speakable = (text) => String(text || '')
  .replace(/[*_#`~]+/g, '')
  .replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\u{FE0F}\u{20E3}\u{200D}]/gu, '')
  .replace(/\s+/g, ' ')
  .trim();

const GOOGLE_API = 'https://eu-texttospeech.googleapis.com/v1';
const GOOGLE_TOKEN = 'https://oauth2.googleapis.com/token';

export const googleReady = (env = process.env) => Boolean(env.GOOGLE_TTS_API_KEY || (env.GOOGLE_TTS_CLIENT_EMAIL && env.GOOGLE_TTS_PRIVATE_KEY));

// "West Europe", as the portal shows it, is meant as westeurope. Anything that is no region's name is no address either.
const azureRegion = (env) => keyOf(env, 'AZURE_SPEECH_REGION').toLowerCase();
export const azureReady = (env = process.env) => Boolean(env.AZURE_SPEECH_KEY && /^[a-z0-9]+$/.test(azureRegion(env)));

/** A service-account key as Google writes it (with \n), or only its base64 body. */
function pem(value) {
  const key = String(value).replace(/\\n/g, '\n').trim();
  if (key.includes('BEGIN')) return key;
  return `-----BEGIN PRIVATE KEY-----\n${key.replace(/\s+/g, '').match(/.{1,64}/g).join('\n')}\n-----END PRIVATE KEY-----\n`;
}

let token = null; // { for, value, until }: one per warm instance

// https://developers.google.com/identity/protocols/oauth2/service-account (HTTP/REST)
async function googleAccess(env, request, signal) {
  if (env.GOOGLE_TTS_API_KEY) return { 'x-goog-api-key': keyOf(env, 'GOOGLE_TTS_API_KEY') };
  const account = keyOf(env, 'GOOGLE_TTS_CLIENT_EMAIL');
  if (token?.for !== account || token.until <= Date.now()) {
    const part = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
    const issued = Math.floor(Date.now() / 1000);
    const claim = `${part({ alg: 'RS256', typ: 'JWT' })}.${part({
      iss: account, scope: 'https://www.googleapis.com/auth/cloud-platform', aud: GOOGLE_TOKEN, iat: issued, exp: issued + 3600,
    })}`;
    const signature = createSign('RSA-SHA256').update(claim).sign(pem(env.GOOGLE_TTS_PRIVATE_KEY), 'base64url');
    const res = await request(GOOGLE_TOKEN, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${claim}.${signature}` }),
      signal,
    });
    if (!res.ok) throw await refusal('tts', 'Google sign-in', res, env);
    const answer = await res.json();
    if (!answer.access_token) throw new AIError('tts', 'Google sign-in: no token');
    token = { for: account, value: answer.access_token, until: Date.now() + (Number(answer.expires_in || 3600) - 300) * 1000 };
  }
  return { Authorization: `Bearer ${token.value}` };
}

const VOICES = {
  google: {
    voice: GOOGLE_TEACHER_VOICE,
    ready: (env) => googleReady(env),
    async say({ text, level, env, signal }) {
      const res = await fetch(`${GOOGLE_API}/text:synthesize`, {
        method: 'POST',
        headers: { ...(await googleAccess(env, fetch, signal)), 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input: { text },
          voice: { languageCode: 'de-DE', name: GOOGLE_TEACHER_VOICE },
          audioConfig: { audioEncoding: 'MP3', speakingRate: speedFor(level) },
        }),
        signal,
      });
      if (res.status === 401) token = null;
      if (!res.ok) throw await refusal('tts', 'Google', res, env);
      return (await res.json()).audioContent;
    },
  },
  // https://learn.microsoft.com/azure/ai-services/speech-service/rest-text-to-speech
  // The free tier (F0) allows 20 requests a minute for the whole website; more are refused (429).
  azure: {
    voice: AZURE_TEACHER_VOICE,
    ready: (env) => azureReady(env),
    async say({ text, level, env, signal }) {
      const slower = Math.round((speedFor(level) - 1) * 100);
      const words = text.replace(/\p{Cc}/gu, '').replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`);
      const res = await fetch(`https://${azureRegion(env)}.tts.speech.microsoft.com/cognitiveservices/v1`, {
        method: 'POST',
        headers: {
          'Ocp-Apim-Subscription-Key': keyOf(env, 'AZURE_SPEECH_KEY'),
          'Content-Type': 'application/ssml+xml',
          'X-Microsoft-OutputFormat': 'audio-24khz-96kbitrate-mono-mp3',
          'User-Agent': 'deutsch-meister-speaking',
        },
        body: '<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="de-DE">'
          + `<voice name="${AZURE_TEACHER_VOICE}"><prosody rate="${slower < 0 ? '' : '+'}${slower}%">${words}</prosody></voice></speak>`,
        signal,
      });
      if (!res.ok) throw await refusal('tts', 'Microsoft', res, env);
      return Buffer.from(await res.arrayBuffer()).toString('base64');
    },
  },
  openai: {
    voice: TEACHER_VOICE,
    ready: (env, now) => Boolean(env.OPENAI_API_KEY) && now < OPENAI_SPEECH_ENDS + (googleReady(env) || azureReady(env) ? 0 : LAST_VOICE_GRACE_MS),
    async say({ text, env, signal }) {
      const res = await fetch('https://api.openai.com/v1/audio/speech', {
        method: 'POST',
        headers: { Authorization: `Bearer ${keyOf(env, 'OPENAI_API_KEY')}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: TTS_MODEL, voice: TEACHER_VOICE, input: text, response_format: 'mp3' }),
        signal,
      });
      if (!res.ok) throw await refusal('tts', 'OpenAI', res, env);
      return Buffer.from(await res.arrayBuffer()).toString('base64');
    },
  },
};

/** The voice the teacher has when nothing fails (the memo key of fixed opening lines). */
export const teacherVoice = (env = process.env) => (Object.values(VOICES).find((provider) => provider.ready(env, 0)) || VOICES.openai).voice;

/** Is there any teacher's voice to ask? Without one a conversation that costs money is not offered. */
export const voiceSetUp = (now = Date.now(), env = process.env) => Object.values(VOICES).some((provider) => provider.ready(env, now));

// A voice that lets us wait in vain is left alone for a while, so a learner does
// not wait for it on every turn: half a minute, longer when it happens again,
// never more than two minutes. A voice that refuses costs hardly any time and is
// asked again for the next sentence.
const REST_MS = 30_000;
const LONGEST_REST = 4; // × REST_MS
const resting = new Map(); // name → { until, times }

/**
 * Speak one reply: { audio: base64 MP3, voice }. Throws AIError('tts') when no voice is left.
 * `must` (somebody pays): a resting voice is asked as well, after all the others.
 */
export async function speak({ text, level, must = false, now = Date.now(), env = process.env }) {
  const input = speakable(text);
  if (!input) throw new AIError('tts', 'nothing to say', 422);
  const started = Date.now();
  const budget = must ? PAID_VOICE_BUDGET_MS : VOICE_BUDGET_MS;
  const ready = Object.entries(VOICES).filter(([, provider]) => provider.ready(env, now));
  const rests = ([name]) => resting.get(name)?.until > now;
  const awake = ready.filter((voice) => !rests(voice));
  const asleep = must ? ready.filter(rests) : [];
  // The first voice a second time: a short refusal is often over two seconds later.
  const turns = [...awake, ...awake.slice(0, 1), ...asleep];
  const lastTurn = asleep.length ? turns.length - 1 : awake.length - 1;
  const said = new Set(); // refused this very request: asking again changes nothing
  let again = 0;
  let last = null;
  for (const [i, [name, provider]] of turns.entries()) {
    if (said.has(name)) continue;
    const pause = i === awake.length ? again - Date.now() : 0;
    if (pause > 0) await new Promise((resolve) => { setTimeout(resolve, pause); });
    const left = budget - (Date.now() - started);
    if (left < SHORTEST_ATTEMPT_MS) continue;
    const limit = i < lastTurn ? Math.min(left, VOICE_ATTEMPT_MS) : left;
    try {
      const audio = await provider.say({ text: input, level, env, signal: AbortSignal.timeout(limit) });
      if (typeof audio !== 'string' || audio.length < 100) throw new AIError('tts', 'empty audio');
      resting.delete(name);
      return { audio, voice: provider.voice };
    } catch (error) {
      last = error;
      if (!i && error.providerStatus !== 401) again = Date.now() + BREATH_MS; // (401: a sign-in that ran out, renewed at once)
      if ([400, 403, 404].includes(error.providerStatus)) said.add(name);
      // Whoever had less than a whole attempt has not shown that it hangs.
      if (error.name === 'TimeoutError' && limit >= VOICE_ATTEMPT_MS) {
        const times = Math.min((resting.get(name)?.times || 0.5) * 2, LONGEST_REST);
        resting.set(name, { times, until: now + (Date.now() - started) + REST_MS * times });
        said.add(name);
      }
      console.error(`TTS error (${name}):`, reasonOf(error));
    }
  }
  throw new AIError('tts', 'Die Sprachausgabe ist fehlgeschlagen.', 502, last ? reasonOf(last) : 'no voice is set up, or each one is resting after it kept us waiting');
}

// ---------------------------------------------------------------------------
// The ears
// ---------------------------------------------------------------------------

const EARS = {
  'gpt-4o-mini-transcribe': { language: ['language', 'de'], ends: OPENAI_TRANSCRIBE_ENDS },
  // Takes a list of possible languages INSTEAD of `language`; sending both is refused.
  'gpt-transcribe': { language: ['languages[]', 'de'], ends: Infinity },
};

/** The transcription models to ask, best first. */
export function transcriptionModels(now = Date.now(), env = process.env) {
  const alive = Object.keys(EARS).filter((model) => now < EARS[model].ends);
  return alive.sort((a, b) => (b === env.OPENAI_TRANSCRIBE_MODEL) - (a === env.OPENAI_TRANSCRIBE_MODEL));
}

function mimeToExt(mimeType) {
  const m = (mimeType || '').toLowerCase();
  if (m.includes('webm')) return 'webm';
  if (m.includes('mp4') || m.includes('m4a')) return 'mp4';
  if (m.includes('mpeg') || m.includes('mp3')) return 'mp3';
  if (m.includes('wav')) return 'wav';
  if (m.includes('ogg')) return 'ogg';
  return 'webm';
}

/**
 * Transcribe the learner's recording as German. Throws AIError('stt') on failure.
 * No model is ever told what the learner was supposed to say: a hint would make
 * it hear the right words and turn read-aloud scores into praise for nothing.
 */
export async function transcribeAudio({ audioBase64, mimeType, now = Date.now(), env = process.env, models = transcriptionModels(now, env) }) {
  const apiKey = keyOf(env, 'OPENAI_API_KEY');
  if (!apiKey) throw new AIError('stt', 'OPENAI_API_KEY is not set', 500);
  if (!audioBase64) throw new AIError('stt', 'no audio provided', 400);
  const recording = new Blob([Buffer.from(audioBase64, 'base64')], { type: mimeType || 'audio/webm' });
  const started = Date.now();
  let last = null;
  for (const [i, model] of models.entries()) {
    const left = EARS_BUDGET_MS - (Date.now() - started);
    if (left < SHORTEST_ATTEMPT_MS) break;
    const form = new FormData();
    form.append('file', recording, `audio.${mimeToExt(mimeType)}`);
    form.append('model', model);
    form.append(...EARS[model].language);
    try {
      const res = await fetch('https://api.openai.com/v1/audio/transcriptions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}` },
        body: form,
        signal: AbortSignal.timeout(i < models.length - 1 ? Math.min(left, EARS_ATTEMPT_MS) : left),
      });
      if (!res.ok) throw await refusal('stt', model, res, env);
      const answer = await res.json();
      if (typeof answer.text !== 'string') throw new AIError('stt', `${model}: no text in the answer`);
      return answer.text.trim();
    } catch (error) {
      last = error;
      console.error('STT error:', reasonOf(error));
      // The recording itself was refused: another model would refuse it too.
      if (error.providerStatus === 400 && !/model/i.test(error.detail)) break;
    }
  }
  const reached = last?.providerStatus;
  throw new AIError('stt', reached ? 'Deine Aufnahme konnte nicht verarbeitet werden.' : 'Spracherkennung nicht erreichbar', 502, last ? reasonOf(last) : '');
}

// ---------------------------------------------------------------------------
// The hourly look (sentinel.mjs). A conversation that goes on in writing is
// kind to the learner and silent to the owner, so somebody has to ask. The
// questions are free: they list voices and models and produce nothing. So they
// notice a service, a voice or a model that is gone and a key that is refused,
// but not a service that still lists its voice and refuses to speak (a quota).
// ---------------------------------------------------------------------------

/** OpenAI's answer to a key that may speak and listen but not list models. */
const MAY_NOT_ASK = /missing scopes|insufficient permissions/i;

/**
 * { voice, ears }, each { ok, standIn, wrong }: ok = the first choice answers
 * (null: this key may not ask); standIn = the next one that would step in;
 * wrong = what each refused one said, also a stand-in nobody needs yet.
 * null when speaking is not set up at all.
 */
export async function partnerHealth({ env = process.env, request = fetch, now = Date.now(), timeoutMs = 8_000 } = {}) {
  if (!googleReady(env) && !azureReady(env) && !env.OPENAI_API_KEY) return null;
  const signal = AbortSignal.timeout(timeoutMs); // one limit for all: the watchdog itself has half a minute
  // null = fine, undefined = cannot tell, otherwise what is wrong
  const ask = async (url, headers, offered, method = 'GET') => {
    try {
      const res = await request(url, { method, headers: await headers(), signal });
      if (!res.ok) return MAY_NOT_ASK.test(await res.text().catch(() => '')) ? undefined : `HTTP ${res.status}`;
      return await offered(res) ? null : 'not offered any more';
    } catch (error) {
      return error.name === 'TimeoutError' ? 'no answer' : reasonOf(error);
    }
  };
  const openai = (model) => ask(`https://api.openai.com/v1/models/${model}`, () => ({ Authorization: `Bearer ${keyOf(env, 'OPENAI_API_KEY')}` }), async (res) => (await res.json()).id === model);
  const google = () => ask(`${GOOGLE_API}/voices?languageCode=de-DE`, () => googleAccess(env, request, signal), async (res) => ((await res.json()).voices || []).some((v) => v.name === GOOGLE_TEACHER_VOICE));
  // Microsoft's regional address offers no documented list of voices: a sign-in shows that the key, the region and the service are in order.
  const azure = () => ask(`https://${azureRegion(env)}.api.cognitive.microsoft.com/sts/v1.0/issueToken`, () => ({ 'Ocp-Apim-Subscription-Key': keyOf(env, 'AZURE_SPEECH_KEY') }), async (res) => Boolean(await res.text()), 'POST');
  const look = async (asked) => {
    const problems = await Promise.all(asked.map(([name, check]) => check(name)));
    const wrong = asked.map(([name], i) => `${name}: ${problems[i]}`).filter((_, i) => problems[i]);
    if (!asked.length) return { ok: false, standIn: null, wrong: ['nothing is set up'] };
    if (!problems[0]) return { ok: problems[0] === null || null, standIn: null, wrong };
    return { ok: false, standIn: asked.find((_, i) => !problems[i])?.[0] || null, wrong };
  };
  const voices = [['google', GOOGLE_TEACHER_VOICE, google], ['azure', AZURE_TEACHER_VOICE, azure], ['openai', TTS_MODEL, openai]];
  const [voice, ears] = await Promise.all([
    look(voices.filter(([name]) => VOICES[name].ready(env, now)).map(([, ...asked]) => asked)),
    look((env.OPENAI_API_KEY ? transcriptionModels(now, env) : []).map((model) => [model, openai])),
  ]);
  return { voice, ears };
}
