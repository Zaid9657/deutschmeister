// The speaking partner's voice and ears after OpenAI's shutdown dates
// (voiceProviders.mjs). Every provider here is SIMULATED: these tests prove what
// we send, whom we ask and what the learner gets when nobody answers. They say
// nothing about how a real voice sounds or how fast it is.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createVerify, generateKeyPairSync, randomUUID } from 'node:crypto';
import vm from 'node:vm';
import {
  speakable, speedFor, teacherVoice, transcribeAudio, transcriptionModels, partnerHealth, voiceSetUp,
  AZURE_TEACHER_VOICE, GOOGLE_TEACHER_VOICE, TEACHER_VOICE, OPENAI_SPEECH_ENDS, OPENAI_TRANSCRIBE_ENDS,
} from '../netlify/functions/_shared/voiceProviders.mjs';
import { SPEAKING_LEVELS, synthesizeFixedLine, synthesizeSpeech, teacherReply } from '../netlify/functions/_shared/speakingAI.mjs';
import { checkSpeakingPartner, planRecording, OWNER_AGENTS, SEVERITIES } from '../netlify/functions/_shared/sentinelLib.mjs';
import { speakable as speakableHere } from '../src/lib/speakable.js';
import { startFailure } from '../src/lib/speakingRequest.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } });
const MP3 = Buffer.from(`ID3${'x'.repeat(300)}`).toString('base64');
const DAY = 24 * 3600_000;
const BEFORE = OPENAI_SPEECH_ENDS - 10 * DAY;
const AFTER = OPENAI_SPEECH_ENDS + 3 * DAY;
const real = { fetch: globalThis.fetch, error: console.error, warn: console.warn, env: { ...process.env } };
let asked;
let logged;
/** speak() of a fresh warm instance: a voice that kept one test waiting is not resting in the next. */
let speak;
let instance = 0;
const freshInstance = async () => { ({ speak } = await import(`../netlify/functions/_shared/voiceProviders.mjs?instance=${instance += 1}`)); };
/** What each simulated provider does: a function of the request, or a status. */
let world;
const kind = (url) => (url.includes('anthropic') ? 'teacher' : url.includes('.microsoft.com') ? 'microsoft' : url.includes('oauth2') ? 'token' : url.includes('texttospeech') ? 'google' : url.includes('/audio/speech') ? 'openai' : url.includes('transcriptions') ? 'ears' : 'other');
const answer = (value) => (typeof value === 'number'
  ? { ok: false, status: value, text: async () => `refused ${value}`, json: async () => ({}) }
  : { ok: true, status: 200, text: async () => '', json: async () => value, arrayBuffer: async () => Buffer.from(MP3, 'base64') });

beforeEach(async () => {
  asked = [];
  logged = [];
  await freshInstance();
  world = { token: { access_token: 'short-lived', expires_in: 3600 }, google: { audioContent: MP3 }, microsoft: {}, openai: {}, ears: { text: ' Guten Tag. ' } };
  console.error = (...words) => logged.push(words.join(' ')); console.warn = console.error;
  globalThis.fetch = async (url, init = {}) => {
    new Headers(init.headers); // a header with a line break is refused before anything is sent, as in Node
    const name = kind(String(url));
    asked.push({ name, url: String(url), ...init });
    const does = await (typeof world[name] === 'function' ? world[name](init) : world[name]);
    if (does instanceof Error) throw does;
    return typeof does.arrayBuffer === 'function' ? does : answer(does);
  };
});
afterEach(() => { globalThis.fetch = real.fetch; console.error = real.error; console.warn = real.warn; });

const MICROSOFT = { AZURE_SPEECH_KEY: 'azure-secret', AZURE_SPEECH_REGION: 'germanywestcentral' };
const KEY = { GOOGLE_TTS_CLIENT_EMAIL: 'partner@example.iam.gserviceaccount.com', GOOGLE_TTS_PRIVATE_KEY: privateKey.replace(/\n/g, '\\n') };
const names = () => asked.map((a) => a.name);

/** A service that needs this long (on the fast clock). */
const after = (ms, value) => (init) => new Promise((resolve, reject) => {
  const timer = setTimeout(() => resolve(value), ms);
  init.signal.addEventListener('abort', () => { clearTimeout(timer); reject(init.signal.reason); });
});
/** A service that really hangs: it answers only when its caller gives up. */
const hangs = (init) => new Promise((_, reject) => { init.signal?.addEventListener('abort', () => reject(init.signal.reason)); });
/** The clock runs a hundred times faster, so a test can wait as long as the learner would. */
async function fast(work) {
  const slow = { timeout: AbortSignal.timeout, now: Date.now, wait: globalThis.setTimeout };
  const from = performance.now(); const base = slow.now();
  const awake = setInterval(() => {}, 1000); // the timers of AbortSignal.timeout keep nobody awake
  Date.now = () => base + (performance.now() - from) * 100;
  AbortSignal.timeout = (ms) => slow.timeout.call(AbortSignal, Math.ceil(ms / 100));
  globalThis.setTimeout = (work, ms, ...more) => slow.wait(work, Math.ceil(ms / 100), ...more); // a timer cuts off fractions: 19.98 would be 19
  try {
    const begun = Date.now();
    const patience = new Promise((_, reject) => { slow.wait(() => reject(new assert.AssertionError({ message: 'nobody ended this wait' })), 6000).unref(); });
    const result = await Promise.race([work(), patience]).catch((error) => { if (error instanceof assert.AssertionError) throw error; return error; });
    return { result, waited: Date.now() - begun };
  } finally { Date.now = slow.now; AbortSignal.timeout = slow.timeout; globalThis.setTimeout = slow.wait; clearInterval(awake); }
}

test('the dates are the ones OpenAI published', () => {
  assert.equal(new Date(OPENAI_SPEECH_ENDS).toISOString(), '2027-01-06T00:00:00.000Z');
  assert.equal(new Date(OPENAI_TRANSCRIBE_ENDS).toISOString(), '2027-02-26T00:00:00.000Z');
});

test('Google is asked in the EU, in the teacher\'s voice, at the learner\'s speed, with a signed service account', async () => {
  const env = { ...KEY, GOOGLE_TTS_CLIENT_EMAIL: `${randomUUID()}@example.iam.gserviceaccount.com`, OPENAI_API_KEY: 'sk' };
  const now = BEFORE;
  assert.deepEqual(await speak({ text: 'Guten Tag! *Wie* geht es Ihnen? 🙂', level: 'A1.1', env, now }), { audio: MP3, voice: GOOGLE_TEACHER_VOICE });
  assert.deepEqual(names(), ['token', 'google']);

  const [token, google] = asked;
  assert.equal(token.url, 'https://oauth2.googleapis.com/token');
  assert.equal(token.body.get('grant_type'), 'urn:ietf:params:oauth:grant-type:jwt-bearer');
  const [head, claims, signature] = token.body.get('assertion').split('.');
  const parse = (part) => JSON.parse(Buffer.from(part, 'base64url'));
  assert.deepEqual(parse(head), { alg: 'RS256', typ: 'JWT' });
  const said = parse(claims);
  assert.equal(said.iss, env.GOOGLE_TTS_CLIENT_EMAIL);
  assert.equal(said.aud, token.url);
  assert.equal(said.scope, 'https://www.googleapis.com/auth/cloud-platform');
  assert.equal(said.exp - said.iat, 3600);
  assert.ok(createVerify('RSA-SHA256').update(`${head}.${claims}`).verify(publicKey, signature, 'base64url'), 'signed with the account\'s own key');

  assert.equal(google.url, 'https://eu-texttospeech.googleapis.com/v1/text:synthesize');
  assert.equal(google.headers.Authorization, 'Bearer short-lived');
  assert.deepEqual(JSON.parse(google.body), {
    input: { text: 'Guten Tag! Wie geht es Ihnen?' },
    voice: { languageCode: 'de-DE', name: GOOGLE_TEACHER_VOICE },
    audioConfig: { audioEncoding: 'MP3', speakingRate: 0.85 },
  });

  await speak({ text: 'Und Ihnen?', level: 'B1.1', env, now });
  assert.deepEqual(names(), ['token', 'google', 'google'], 'one sign-in serves the whole hour');
  assert.equal(JSON.parse(asked[2].body).audioConfig.speakingRate, 1);
});

test('the key may be only its base64 body, and an API key needs no sign-in', async () => {
  const body = privateKey.replace(/-----[^-]+-----|\s/g, '');
  const env = { GOOGLE_TTS_CLIENT_EMAIL: `${randomUUID()}@example.iam.gserviceaccount.com`, GOOGLE_TTS_PRIVATE_KEY: body };
  assert.equal((await speak({ text: 'Hallo', env, now: AFTER })).voice, GOOGLE_TEACHER_VOICE);
  assert.deepEqual(names(), ['token', 'google']);
  asked = [];
  await speak({ text: 'Hallo', env: { GOOGLE_TTS_API_KEY: 'short-key' }, now: AFTER });
  assert.deepEqual(names(), ['google']);
  assert.equal(asked[0].headers['x-goog-api-key'], 'short-key');
  assert.ok(!asked[0].url.includes('short-key'), 'never in the address');
});

test('the old voice is asked until its last day; without Google two days longer, because a voice that is gone refuses at once', async () => {
  const both = { GOOGLE_TTS_API_KEY: 'k', OPENAI_API_KEY: 'sk' };
  world.google = 503;
  assert.equal((await speak({ text: 'Hallo', env: both, now: OPENAI_SPEECH_ENDS - 1 })).voice, TEACHER_VOICE);
  asked = [];
  await assert.rejects(speak({ text: 'Hallo', env: both, now: OPENAI_SPEECH_ENDS }), { name: 'AIError', stage: 'tts' });
  assert.ok(!names().includes('openai'), 'from the first second of its last day');

  const env = { OPENAI_API_KEY: 'sk' };
  assert.equal((await speak({ text: 'Hallo', env, now: OPENAI_SPEECH_ENDS + 2 * DAY - 1 })).voice, TEACHER_VOICE);
  asked = [];
  await assert.rejects(speak({ text: 'Hallo', env, now: OPENAI_SPEECH_ENDS + 2 * DAY }), { name: 'AIError', stage: 'tts' });
  assert.deepEqual(asked, [], 'no useless request');
  assert.deepEqual([voiceSetUp(OPENAI_SPEECH_ENDS, env), voiceSetUp(AFTER, env), voiceSetUp(AFTER, both), voiceSetUp(BEFORE, {})], [true, false, true, false]);
});

test('Microsoft is asked in the chosen region, in its own voice, at the learner\'s speed, and hears only words', async () => {
  assert.deepEqual(await speak({ text: 'Tee & Kuchen <heute>?\u0007 *Gern!* 🙂', level: 'A1.1', env: MICROSOFT, now: AFTER }), { audio: MP3, voice: AZURE_TEACHER_VOICE });
  assert.equal(asked.length, 1);
  const [{ url, method, headers, body }] = asked;
  assert.equal(url, 'https://germanywestcentral.tts.speech.microsoft.com/cognitiveservices/v1');
  assert.equal(method, 'POST');
  assert.deepEqual(headers, { 'Ocp-Apim-Subscription-Key': 'azure-secret', 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'audio-24khz-96kbitrate-mono-mp3', 'User-Agent': 'deutsch-meister-speaking' });
  assert.equal(body, '<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="de-DE"><voice name="de-DE-KatjaNeural"><prosody rate="-15%">Tee &#38; Kuchen &#60;heute&#62;? Gern!</prosody></voice></speak>');
  await speak({ text: 'Hallo', level: 'B2.1', env: { ...MICROSOFT, AZURE_SPEECH_REGION: ' West Europe\n' }, now: AFTER });
  assert.equal(asked[1].url, 'https://westeurope.tts.speech.microsoft.com/cognitiveservices/v1', 'the region as the portal writes it');
  assert.match(asked[1].body, /rate="\+0%"/);

  // Half a setting, or a region that would lead somewhere else, is no setting.
  asked = [];
  for (const wrong of [{ AZURE_SPEECH_REGION: '' }, { AZURE_SPEECH_KEY: '' }, { AZURE_SPEECH_REGION: 'example.com/x?' }, { AZURE_SPEECH_REGION: 'https://westeurope.api.cognitive.microsoft.com/' }]) {
    const env = { ...MICROSOFT, ...wrong };
    assert.equal(voiceSetUp(AFTER, env), false, JSON.stringify(wrong));
    await assert.rejects(speak({ text: 'Hallo', env, now: AFTER }), { stage: 'tts' });
  }
  assert.deepEqual(asked, []);
});

test('with several voices the best one speaks, the next one steps in, and one that ended is not asked', async () => {
  const all = { GOOGLE_TTS_API_KEY: 'k', ...MICROSOFT, OPENAI_API_KEY: 'sk' };
  assert.equal((await speak({ text: 'Hallo', env: all, now: BEFORE })).voice, GOOGLE_TEACHER_VOICE);
  world.google = 503;
  assert.equal((await speak({ text: 'Hallo', env: all, now: AFTER })).voice, AZURE_TEACHER_VOICE);
  world.microsoft = 429; // the free tier's requests of this minute are used up
  asked = [];
  assert.equal((await speak({ text: 'Hallo', env: all, now: BEFORE })).voice, TEACHER_VOICE);
  assert.deepEqual(names(), ['google', 'microsoft', 'openai']);
  asked = [];
  // Whatever a refusal says, and however much, it is never played as the teacher's words.
  world.microsoft = () => ({ ...answer(403), arrayBuffer: async () => Buffer.from('<html>refused</html>'.repeat(40)) });
  await assert.rejects(speak({ text: 'Hallo', env: MICROSOFT, now: AFTER }), { stage: 'tts' });
  assert.deepEqual(names(), ['microsoft'], 'a refused key is not tried twice');
  world.microsoft = 429;
  asked = [];
  const full = await fast(() => speak({ text: 'Hallo', env: { ...MICROSOFT, OPENAI_API_KEY: 'sk' }, now: OPENAI_SPEECH_ENDS }));
  assert.equal(full.result.stage, 'tts');
  assert.deepEqual(names(), ['microsoft', 'microsoft'], 'OpenAI gets no extra days when another voice is set up');
  assert.deepEqual([teacherVoice(all), teacherVoice(MICROSOFT), teacherVoice({ ...MICROSOFT, OPENAI_API_KEY: 'sk' }), teacherVoice({ OPENAI_API_KEY: 'sk' }), teacherVoice({})], [GOOGLE_TEACHER_VOICE, AZURE_TEACHER_VOICE, AZURE_TEACHER_VOICE, TEACHER_VOICE, TEACHER_VOICE]);
});

test('a short refusal costs one sentence at most, and nobody waits because of it later', async () => {
  const both = { GOOGLE_TTS_API_KEY: 'k', OPENAI_API_KEY: 'sk' };
  world.google = 503;
  assert.equal((await speak({ text: 'Hallo', env: both, now: BEFORE })).voice, TEACHER_VOICE, 'the stand-in speaks this one');
  world.google = { audioContent: MP3 };
  assert.equal((await speak({ text: 'Hallo', env: both, now: BEFORE + 1000 })).voice, GOOGLE_TEACHER_VOICE, 'and the teacher the next one');

  // Alone, it is asked once more, two seconds later: Microsoft's free tier counts requests by the minute.
  const once = [429, { audioContent: MP3 }];
  world.google = () => { asked.at(-1).at = Date.now(); return once.shift(); };
  asked = [];
  const retried = await fast(() => speak({ text: 'Hallo', env: { GOOGLE_TTS_API_KEY: 'k' }, now: AFTER }));
  assert.equal(retried.result.voice, GOOGLE_TEACHER_VOICE);
  assert.deepEqual(names(), ['google', 'google']);
  assert.ok(asked[1].at - asked[0].at >= 1900, `${Math.round(asked[1].at - asked[0].at)} ms between the two`);

  // What was refused for good is not asked twice, and there is no third time.
  for (const [status, times] of [[400, 1], [403, 1], [404, 1], [429, 2], [500, 2]]) {
    asked = []; world.google = status;
    const refused = await fast(() => speak({ text: 'Hallo', env: { GOOGLE_TTS_API_KEY: 'k' }, now: AFTER }));
    assert.equal(refused.result.stage, 'tts');
    assert.equal(asked.length, times, String(status));
    if (times === 1) assert.ok(refused.waited < 1500, 'and nobody waits for a second time that never comes');
  }
});

test('a voice that keeps the learner waiting is left alone, longer each time, and whoever pays has it asked anyway', async () => {
  const env = { GOOGLE_TTS_API_KEY: 'k' };
  world.google = hangs;
  const say = async (now, more = {}) => { asked = []; await speak({ text: 'Hallo', env, now, ...more }).catch(() => {}); return asked.length; };
  await fast(async () => {
    const wait = 9000; // the attempt itself, counted from the moment the sentence was due
    let now = AFTER;
    for (const rest of [30_000, 60_000, 120_000, 120_000]) {
      assert.equal(await say(now), 1);
      assert.equal(await say(now + wait + rest - 2000), 0, `still resting just before ${rest} ms`);
      now += wait + rest + 4000;
    }
    assert.equal(await say(now), 1);
    assert.equal(await say(now + 10_000, { must: true }), 1, 'a paid start asks a resting voice too');
    world.google = { audioContent: MP3 };
    assert.equal(await say(now + 11_000, { must: true }), 1);
    assert.equal(await say(now + 12_000), 1, 'it answered: everybody has it back');
    world.google = hangs;
    await say(now + 13_000);
    assert.equal(await say(now + 13_000 + wait + 34_000), 1, 'and the next silence starts with half a minute again');
  });
});

test('the last voice may use all the time that is left, and is not blamed for a short attempt', async () => {
  world.google = after(7500, { audioContent: MP3 });
  const alone = await fast(() => speak({ text: 'Hallo', env: { GOOGLE_TTS_API_KEY: 'k' }, now: AFTER }));
  assert.equal(alone.result.voice, GOOGLE_TEACHER_VOICE, '7.5 of the 9 seconds are not too long');

  await freshInstance();
  const env = { GOOGLE_TTS_API_KEY: 'k', OPENAI_API_KEY: 'sk' };
  world.google = hangs; world.openai = after(4000, {});
  await fast(() => speak({ text: 'Hallo', env, now: BEFORE }));
  asked = [];
  const next = await fast(() => speak({ text: 'Hallo', env, now: BEFORE + 12_000 }));
  assert.equal(next.result.voice, TEACHER_VOICE, 'the stand-in had four seconds the first time and has nine now');
  assert.deepEqual(names(), ['openai']);
});

test('whoever pays is not refused because of a voice that hangs while another one works', async () => {
  const all = { GOOGLE_TTS_API_KEY: 'k', ...MICROSOFT, OPENAI_API_KEY: 'sk' };
  // Google hangs, the next one needs a while: every start gets its voice, the first one too.
  for (const [env, now, voice, name] of [
    [{ ...all, AZURE_SPEECH_KEY: '' }, BEFORE, TEACHER_VOICE, 'openai'], [{ ...all, OPENAI_API_KEY: '' }, AFTER, AZURE_TEACHER_VOICE, 'microsoft'],
  ]) {
    await freshInstance();
    world.google = hangs; world[name] = after(4600, {});
    for (const [start, order] of [['google', name], [name], [name]].entries()) {
      asked = [];
      const { result, waited } = await fast(() => speak({ text: 'Hallo', env, now: now + start * 12_000, must: true }));
      assert.equal(result.voice, voice, `start ${start + 1}: ${result.message}`);
      assert.deepEqual(names(), order, 'a resting voice is not waited for first');
      assert.ok(waited < 15_500, `${Math.round(waited)} ms`);
    }
  }
  // Two that hang still leave the third one its turn, and only somebody who pays waits that long.
  for (const must of [true, false]) {
    await freshInstance();
    asked = [];
    world.google = hangs; world.microsoft = hangs; world.openai = after(3000, {});
    const { result, waited } = await fast(() => speak({ text: 'Hallo', env: all, now: BEFORE, must }));
    assert.equal(result.voice, must ? TEACHER_VOICE : undefined);
    assert.deepEqual(names(), must ? ['google', 'microsoft', 'openai'] : ['google', 'microsoft']);
    assert.ok(waited < (must ? 15_500 : 9_500), `${Math.round(waited)} ms`);
  }
  // Everybody awake refuses: the one that was resting is asked after all, and it answers again.
  await freshInstance();
  world.google = hangs; world.openai = {};
  const env = { ...all, AZURE_SPEECH_KEY: '' };
  await fast(() => speak({ text: 'Hallo', env, now: BEFORE }));
  asked = []; world.google = { audioContent: MP3 }; world.openai = 503;
  const last = await fast(() => speak({ text: 'Hallo', env, now: BEFORE + 10_000, must: true }));
  assert.equal(last.result.voice, GOOGLE_TEACHER_VOICE);
  assert.deepEqual(names(), ['openai', 'openai', 'google']);
});

test('an answer without sound counts as a failure', async () => {
  for (const nothing of [{}, { audioContent: '' }, { audioContent: 5 }]) {
    await freshInstance();
    asked = [];
    world.google = nothing;
    await assert.rejects(speak({ text: 'Hallo', env: { GOOGLE_TTS_API_KEY: 'k' }, now: AFTER }), { stage: 'tts', detail: 'empty audio' });
    assert.ok(asked.length, 'it was asked');
  }
  asked = [];
  await assert.rejects(speak({ text: ' 🙂 * ', env: { GOOGLE_TTS_API_KEY: 'k' }, now: AFTER }), { stage: 'tts' });
  assert.deepEqual(asked, [], 'nothing to say, nothing asked');
});

test('a sign-in that ran out is renewed within the same sentence', async () => {
  const env = { ...KEY, GOOGLE_TTS_CLIENT_EMAIL: `${randomUUID()}@example.iam.gserviceaccount.com` };
  let signedIn = 0;
  world.token = () => ({ access_token: `pass-${signedIn += 1}`, expires_in: 3600 });
  world.google = (init) => (init.headers.Authorization === 'Bearer pass-1' && signedIn === 1 && asked.length > 2 ? 401 : { audioContent: MP3 });
  await speak({ text: 'Hallo', env, now: AFTER });
  const renewed = await fast(() => speak({ text: 'Hallo', env, now: AFTER }));
  assert.equal(renewed.result.voice, GOOGLE_TEACHER_VOICE);
  assert.deepEqual(names(), ['token', 'google', 'google', 'token', 'google']);
  assert.ok(renewed.waited < 1900, `${Math.round(renewed.waited)} ms: at once`);

  asked = [];
  world.token = 400;
  await assert.rejects(speak({ text: 'Hallo', env: { ...env, GOOGLE_TTS_CLIENT_EMAIL: 'other@example.com' }, now: AFTER }), { stage: 'tts' });
  assert.deepEqual(names(), ['token'], 'a wrong key is not tried twice');

  // Five minutes before its end a sign-in is not used any more.
  for (const [seconds, signIns] of [[300, 2], [3600, 1]]) {
    asked = [];
    world.token = { access_token: 'pass', expires_in: seconds };
    world.google = { audioContent: MP3 };
    const account = { ...env, GOOGLE_TTS_CLIENT_EMAIL: `${seconds}@example.com` };
    await speak({ text: 'Hallo', env: account, now: AFTER });
    await speak({ text: 'Hallo', env: account, now: AFTER });
    assert.equal(names().filter((n) => n === 'token').length, signIns, `${seconds} s`);
  }
});

test('no key of ours reaches a log, an error or the learner, whatever a provider repeats', async () => {
  const keys = { GOOGLE_TTS_API_KEY: 'google-secret', ...MICROSOFT, OPENAI_API_KEY: 'sk-openai-secret' };
  const failed = async () => {
    const errors = [];
    await speak({ text: 'Hallo', env: keys, now: BEFORE }).catch((e) => errors.push(e));
    await transcribeAudio({ audioBase64: 'YWJj', env: keys, now: BEFORE }).catch((e) => errors.push(e));
    return errors;
  };
  const real2 = globalThis.fetch;
  // Each key once in the middle of the provider's words and once where our log cuts them off.
  const words = [(key) => `no access for ${key}, sorry`, (key) => `${'x'.repeat(590)} ${key} and more`];
  const refused = [];
  for (const say of words) {
    await freshInstance();
    globalThis.fetch = async (url, init) => { await real2(url, init); return { ok: false, status: 403, text: async () => say(url.includes('openai') ? 'sk-openai-secret' : url.includes('microsoft') ? 'azure-secret' : 'google-secret') }; };
    refused.push(...await failed());
  }
  globalThis.fetch = async () => { throw Object.assign(new TypeError('"Bearer sk-openai-secret, google-secret, azure-secret" is an invalid header value'), { cause: { code: 'ERR_INVALID' } }); };
  const thrown = await failed();
  for (const text of [...logged, ...[...refused, ...thrown].flatMap((e) => [e.message, e.detail])]) assert.doesNotMatch(text, /secret|google-s|openai-s|azure-s/, text);
  assert.ok(logged.length >= 8 && logged.some((l) => /403/.test(l)) && logged.some((l) => /TypeError ERR_INVALID/.test(l)), 'the owner still learns what happened');
  for (const e of [...refused, ...thrown]) assert.match(e.message, /^(Die Sprachausgabe ist fehlgeschlagen|Deine Aufnahme konnte nicht verarbeitet werden|Spracherkennung nicht erreichbar)\.?$/, 'the learner reads a general sentence');

  // A key that was pasted with a line break in it works.
  globalThis.fetch = real2;
  asked = [];
  const broken = { GOOGLE_TTS_API_KEY: ' google-\n secret\n', OPENAI_API_KEY: 'sk-openai-\nsecret ' };
  await speak({ text: 'Hallo', env: broken, now: BEFORE });
  await transcribeAudio({ audioBase64: 'YWJj', env: broken, now: BEFORE });
  assert.deepEqual([asked[0].headers['x-goog-api-key'], asked[1].headers.Authorization], ['google-secret', 'Bearer sk-openai-secret']);
  asked = [];
  await speak({ text: 'Hallo', env: { ...MICROSOFT, AZURE_SPEECH_KEY: ' azure-\nsecret ' }, now: AFTER });
  assert.equal(asked[0].headers['Ocp-Apim-Subscription-Key'], 'azure-secret');
});

test('when every service hangs, the learner still gets an answer before the page gives up', async () => {
  const env = { GOOGLE_TTS_API_KEY: 'k', ...MICROSOFT, OPENAI_API_KEY: 'sk' };
  const saved = { ...process.env };
  process.env.ANTHROPIC_API_KEY = 'k';
  Object.assign(world, { google: hangs, microsoft: hangs, openai: hangs, ears: hangs, token: hangs, teacher: hangs });
  let together = 0;
  try {
    for (const [what, atMost, work] of [
      ['ears', 15_000, () => transcribeAudio({ audioBase64: 'YWJj', env, now: BEFORE })],
      ['new ears alone', 15_000, () => transcribeAudio({ audioBase64: 'YWJj', env, now: OPENAI_TRANSCRIBE_ENDS })],
      ['teacher', 15_000, () => teacherReply({ system: 's', userText: 'Hallo' })],
      ['voice', 9_000, () => speak({ text: 'Hallo', env, now: BEFORE })],
      ['Microsoft alone', 9_000, () => speak({ text: 'Hallo', env: MICROSOFT, now: AFTER })],
      ['Google alone, signing in', 9_000, () => speak({ text: 'Hallo', env: { ...KEY, GOOGLE_TTS_CLIENT_EMAIL: 'slow@example.com' }, now: AFTER })],
    ]) {
      await freshInstance();
      const { result, waited } = await fast(work);
      assert.equal(result.name, 'AIError', what);
      assert.ok(waited >= atMost - 1600 && waited < atMost + 1500, `${what}: ${Math.round(waited)} ms`);
      if (['ears', 'teacher', 'voice'].includes(what)) together += atMost;
    }
  } finally { process.env = saved; }
  assert.ok(asked.every((a) => a.signal), 'no request without a limit');
  const page = Number(read('src/lib/speakingRequest.js').match(/timeoutMs = (\d+)/)[1]);
  assert.ok(together <= page - 5000, `${together} ms of providers against ${page} ms of patience`);
});

test('an answer of the teacher that stops half-way is a failure, not a request to repeat', async () => {
  const saved = { ...process.env };
  process.env.ANTHROPIC_API_KEY = 'k';
  try {
    const fetched = globalThis.fetch;
    globalThis.fetch = async (url, init) => ({ ...(await fetched(url, init)), json: () => hangs(init) });
    world.teacher = {};
    const { result } = await fast(() => teacherReply({ system: 's', userText: 'Hallo' }));
    assert.deepEqual([result.name, result.stage], ['AIError', 'llm']);
    globalThis.fetch = fetched;
    world.teacher = { content: [{ text: ' Schön! ' }] };
    assert.equal(await teacherReply({ system: 's', userText: 'Hallo' }), 'Schön!');
  } finally { process.env = saved; }
});

test('what is read out loses markdown and emoji, and nothing else', () => {
  assert.equal(speakable('**Super!** 👍🏽 Und _wann_ kommen Sie?\n\nUm 9:30 Uhr? 🇩🇪 👩‍🏫 1️⃣'), 'Super! Und wann kommen Sie? Um 9:30 Uhr? 1');
  for (const plain of ['„Guten Tag“, sagte sie – z. B. um 9:30 Uhr.', 'Das kostet 3,50 €. Möchten Sie noch etwas?', 'Straße, Übung, Ärztin: alles klar?']) assert.equal(speakable(plain), plain);
  // The learner's device reads the same words: one rule, written in two places.
  assert.equal(String(speakableHere), String(speakable));
});

test('beginners hear the teacher slower, never faster than normal, and never in slow motion', () => {
  const speeds = SPEAKING_LEVELS.filter((l) => l !== 'placement').map(speedFor);
  assert.deepEqual(speeds, [...speeds].sort((a, b) => a - b), 'the higher the level, the closer to normal');
  assert.ok(speeds.every((s) => s >= 0.8 && s <= 1));
  assert.ok(speeds[0] < 1 && speeds.at(-1) === 1);
  assert.equal(speedFor('placement'), 0.95);
});

test('a mission\'s fixed opening is remembered in the teacher\'s own voice only', async () => {
  const saved = { ...process.env };
  try {
    Object.assign(process.env, { GOOGLE_TTS_API_KEY: 'k', OPENAI_API_KEY: '' });
    assert.equal(teacherVoice(), GOOGLE_TEACHER_VOICE);
    const text = `Guten Tag! ${randomUUID()}`;
    await synthesizeFixedLine({ text, level: 'A1.1' });
    await synthesizeFixedLine({ text, level: 'A1.1' });
    assert.deepEqual(names(), ['google'], 'made once');
    await synthesizeFixedLine({ text, level: 'B2.1' });
    assert.deepEqual(names(), ['google', 'google'], 'another speed is another recording');
    // Whoever pays needs a voice that speaks now, not one that spoke yesterday.
    await synthesizeFixedLine({ text, level: 'A1.1', must: true });
    assert.deepEqual(names(), ['google', 'google', 'google'], 'a paid start asks the voice itself');
    world.google = 400;
    await assert.rejects(synthesizeFixedLine({ text, level: 'A1.1', must: true }), { stage: 'tts' });
    world.google = { audioContent: MP3 };
    await synthesizeFixedLine({ text, level: 'A1.1' });
    assert.equal(asked.length, 4, 'an included start still uses the one that was made');
    // The stand-in's audio is used, never kept.
    process.env.OPENAI_API_KEY = 'sk';
    world.google = 400;
    const other = `Guten Morgen! ${randomUUID()}`;
    asked = [];
    const standIn = Date.now() < OPENAI_SPEECH_ENDS ? ['google', 'openai'] : ['google'];
    for (let start = 0; start < 2; start += 1) await synthesizeFixedLine({ text: other, level: 'A1.1' }).catch(() => {});
    assert.deepEqual(names(), [...standIn, ...standIn], 'the next start asks for the teacher\'s own voice again');
  } finally { process.env = saved; }
});

test('the old ears get `language`, the new ones `languages[]`, and neither is told what to hear', async () => {
  const env = { OPENAI_API_KEY: 'sk' };
  const audio = { audioBase64: Buffer.from('recording').toString('base64'), mimeType: 'audio/mp4' };
  assert.equal(await transcribeAudio({ ...audio, env, now: BEFORE }), 'Guten Tag.');
  assert.equal(await transcribeAudio({ ...audio, env, now: OPENAI_TRANSCRIBE_ENDS + 1 }), 'Guten Tag.');
  const fields = asked.map((a) => Object.fromEntries([...a.body.keys()].map((k) => [k, k === 'file' ? a.body.get(k).name : a.body.get(k)])));
  assert.deepEqual(fields, [
    { file: 'audio.mp4', model: 'gpt-4o-mini-transcribe', language: 'de' },
    { file: 'audio.mp4', model: 'gpt-transcribe', 'languages[]': 'de' },
  ]);
  // Read-aloud compares what was heard with the sentence: the sentence itself must never reach the model.
  assert.match(read('netlify/functions/score-readaloud.mjs'), /transcribeAudio\(\{ audioBase64, mimeType \}\)/);
});

test('the change of ears needs nobody on the day: a model that is gone hands over at once', async () => {
  const env = { OPENAI_API_KEY: 'sk' };
  assert.deepEqual(transcriptionModels(BEFORE, env), ['gpt-4o-mini-transcribe', 'gpt-transcribe']);
  assert.deepEqual(transcriptionModels(OPENAI_TRANSCRIBE_ENDS, env), ['gpt-transcribe']);
  assert.deepEqual(transcriptionModels(BEFORE, { ...env, OPENAI_TRANSCRIBE_MODEL: 'gpt-transcribe' }), ['gpt-transcribe', 'gpt-4o-mini-transcribe']);
  assert.deepEqual(transcriptionModels(BEFORE, { ...env, OPENAI_TRANSCRIBE_MODEL: 'something-else' }), ['gpt-4o-mini-transcribe', 'gpt-transcribe'], 'an unknown name changes nothing');

  const models = () => asked.map((a) => a.body.get('model'));
  world.ears = (init) => (init.body.get('model') === 'gpt-transcribe' ? { text: 'Hallo' } : 404);
  assert.equal(await transcribeAudio({ audioBase64: 'YWJj', env, now: BEFORE }), 'Hallo');
  assert.deepEqual(models(), ['gpt-4o-mini-transcribe', 'gpt-transcribe']);
  asked = [];
  world.ears = 400;
  await assert.rejects(transcribeAudio({ audioBase64: 'YWJj', env, now: BEFORE }), { stage: 'stt', message: 'Deine Aufnahme konnte nicht verarbeitet werden.' });
  assert.equal(models().length, 1, 'a refused recording is not sent twice');
  asked = [];
  const fetched = globalThis.fetch;
  globalThis.fetch = async (url, init) => { const res = await fetched(url, init); return init.body.get('model') === 'gpt-transcribe' ? answer({ text: 'Hallo' }) : { ...res, text: async () => '{"error":{"message":"invalid model ID"}}' }; };
  assert.equal(await transcribeAudio({ audioBase64: 'YWJj', env, now: BEFORE }), 'Hallo', 'a refused model is not a refused recording');
  globalThis.fetch = fetched;
  world.ears = new Error('network down');
  await assert.rejects(transcribeAudio({ audioBase64: 'YWJj', env, now: BEFORE }), { stage: 'stt', message: 'Spracherkennung nicht erreichbar' });
  await assert.rejects(transcribeAudio({ audioBase64: 'YWJj', env: {}, now: BEFORE }), { stage: 'stt', status: 500 }, 'no key, no guess');
});

// ---------------------------------------------------------------------------
// What the learner gets
// ---------------------------------------------------------------------------

/** speaking-session.mjs with the real voice module behind simulated providers. */
function start({ cost = 0, minutes = 5, voice, mission = null, closed = { closed: true, refundCents: cost }, level = 'A1.1' }) {
  const done = [];
  const db = { from: (table) => ({
    insert: async (row) => { done.push([table, row.role, row.content]); return { error: null }; },
    select: () => ({ eq: () => ({ single: async () => ({ data: mission, error: null }) }) }),
  }) };
  class AIError extends Error { constructor() { super('Die Sprachausgabe ist fehlgeschlagen.'); this.stage = 'tts'; this.status = 502; this.detail = 'what the provider said'; } }
  const say = async (wish) => { done.push(['voice', wish.level, wish.must]); if (voice === 'down') throw new AIError(); if (voice === 'bug') throw new TypeError('bug'); return MP3; };
  const mocks = {
    randomUUID, supabase: db, supabaseKey: 'configured', CLOSEOUT_COLUMNS: '', AIError, SPEAKING_LEVELS,
    checkUsage: async () => ({ allowed: cost === 0, tier: 'pro' }),
    reserveSession: async (_c, session) => { done.push(['reserved', session.cost_cents]); return { ok: true }; },
    closeOutSession: async () => { done.push(['returned']); return closed; }, closeOutStaleSessions: async () => ({}),
    getAuthenticatedUserId: async () => 'learner', unauthorizedResponse: () => ({ statusCode: 401 }),
    buildTeacherSystemPrompt: () => 'system', courseTaskColumns: () => ({}), parseCourseTask: () => null,
    teacherReply: async () => { done.push(['teacher']); return 'Hallo! Wie heißen Sie?'; }, synthesizeSpeech: say, synthesizeFixedLine: say, voiceSetUp: () => voice !== 'none',
  };
  const source = read('netlify/functions/speaking-session.mjs').replace(/^import[\s\S]*?from ['"][^'"]+['"];\s*/gm, '').replace('export const handler', 'const handler');
  const handler = new Function(...Object.keys(mocks), `${source}; return handler;`)(...Object.values(mocks));
  return handler({ httpMethod: 'POST', headers: {}, body: JSON.stringify({ action: 'start', level, minutes, ...(mission ? { missionId: 'm1' } : {}) }) })
    .then((res) => ({ status: res.statusCode, ...JSON.parse(res.body), done }));
}

test('without a voice an included conversation starts in writing and stays open', async () => {
  for (const mission of [null, { level: 'A1.1', ai_opening_line: 'Guten Tag! Was darf es sein?' }]) {
    const res = await start({ voice: 'down', mission });
    assert.equal(res.status, 200);
    assert.equal(res.replyText, mission?.ai_opening_line || 'Hallo! Wie heißen Sie?');
    assert.equal(res.replyAudioBase64, null);
    assert.equal(res.warning, 'tts_unavailable');
    assert.ok(res.session_token);
    assert.deepEqual(res.done.map((d) => d[0]).filter((d) => d !== 'teacher'), ['reserved', 'voice', 'speaking_messages'], 'not closed, and the opening line is on record for the grading');
  }
  const spoken = await start({ level: 'A2.1' });
  assert.equal(spoken.replyAudioBase64, MP3);
  assert.equal(spoken.warning, undefined);
  assert.deepEqual(spoken.done.find((d) => d[0] === 'voice'), ['voice', 'A2.1', false], 'spoken at the learner\'s level');
  assert.equal((await start({ voice: 'none' })).status, 200, 'and without any voice set up it still starts');
});

test('nobody pays for a conversation without the teacher\'s voice, and the page promises only what is true', async () => {
  const mission = { level: 'A1.1', ai_opening_line: 'Guten Tag! Was darf es sein?' };
  const res = await start({ voice: 'down', cost: 200, minutes: 10, mission });
  assert.equal(res.status, 502);
  assert.deepEqual([res.stage, res.refunded], ['tts', true]);
  assert.deepEqual(res.done, [['reserved', 200], ['voice', 'A1.1', true], ['returned']]);
  assert.ok(!JSON.stringify({ ...res, done: null }).includes('provider said'));
  assert.match(startFailure(res.status, res), /you haven't been charged/);

  // The money did not come back at once: the hourly sweep still has to return it.
  for (const closed of [{ closed: false, error: 'settlement_failed' }, { closed: true, refundCents: 0 }, undefined]) {
    const late = await start({ voice: 'down', cost: 200, minutes: 10, mission, closed: closed || null });
    assert.equal(late.refunded, false);
    assert.doesNotMatch(startFailure(late.status, late), /haven't been charged/);
    assert.match(startFailure(late.status, late), /comes back by itself/);
    assert.match(startFailure(502, { stage: 'llm', refunded: late.refunded }), /comes back by itself/, 'also when the teacher\'s words are missing, not the voice');
  }

  // No voice set up at all: known before anything is charged or asked.
  const none = await start({ voice: 'none', cost: 200, minutes: 10 });
  assert.deepEqual([none.status, none.stage, none.refunded, none.done], [503, 'tts', true, []]);
  assert.match(read('netlify/functions/check-speaking-usage.mjs'), /\{ \.\.\.result, teacherVoice: voiceSetUp\(\) \}/);
  const page = read('src/pages/SpeakingPage.jsx');
  assert.match(page, /const unavailable = \(m\) => usage\?\.teacherVoice === false && costFor\(m\) > 0;/, 'and such a length cannot be chosen');
  assert.match(page, /disabled=\{unavailable\(m\)\}/);
  assert.match(page, /startDisabled = [^;]*unavailable\(selectedMinutes\)/);

  const bug = await start({ voice: 'bug' });
  assert.equal(bug.status, 500, 'a mistake in our own code is not mistaken for a silent provider');
  assert.deepEqual(bug.done.at(-1), ['returned']);
});

/** The player functions of the conversation screen, run as written. */
function screen({ device = { ok: true, source: 'tts' }, plays = true } = {}) {
  const source = read('src/components/speaking/SpeakingSession.jsx');
  const body = source.slice(source.indexOf('  const stopAudio = useCallback('), source.indexOf('  // ---- teardown ----'));
  const log = [];
  const state = { playing: false, warning: null, clip: null };
  const synth = { speaking: true, cancel: () => log.push('device stopped') };
  class Audio {
    constructor(src) { this.src = src; this.preservesPitch = false; state.clip = this; }
    play() { log.push(`clip at ${this.playbackRate}`); return plays ? Promise.resolve() : Promise.reject(new Error('NotAllowedError')); }
    pause() { log.push('clip stopped'); }
  }
  const ticks = [];
  const context = {
    useCallback: (fn) => fn, audioRef: { current: null }, deviceRef: { current: null }, Audio, AbortController, speakable,
    window: { speechSynthesis: synth }, setIsPlaying: (v) => { state.playing = v; }, setTtsWarning: (v) => { state.warning = v; },
    speakGermanChecked: async (text, { rate, signal }) => { await null; if (signal.aborted) return { ok: false, reason: 'cancelled' }; log.push(`device reads "${text}" at ${rate}`); return device; },
    setInterval: (fn) => ticks.push(fn), clearInterval() {},
  };
  const player = vm.runInNewContext(`${body}\n({ stopAudio, playAudio });`, context);
  return { ...player, log, state, synth, tick: () => ticks.splice(0).forEach((fn) => fn()), settle: () => new Promise((r) => { setImmediate(r); }) };
}

test('the learner\'s device reads the reply when the teacher\'s voice is missing or will not play', async () => {
  const s = screen();
  s.playAudio(null, 'Guten Tag!');
  await s.settle();
  assert.deepEqual(s.log, ['device reads "Guten Tag!" at 0.88']);
  assert.deepEqual([s.state.playing, s.state.warning], [true, 'device'], 'and the screen says so');
  s.synth.speaking = false; s.tick();
  assert.equal(s.state.playing, false);

  s.playAudio('broken', '**Noch** einmal. 🙂', true);
  s.state.clip.onerror();
  await s.settle();
  assert.deepEqual(s.log.slice(1), ['clip at 0.75', 'clip stopped', 'device reads "Noch einmal." at 0.65'], 'slower stays slower');

  // A clip that was stopped may still report an error: it must not start a second voice.
  const old = s.state.clip;
  s.playAudio('next', 'Weiter.');
  const before = s.log.length;
  old.onerror();
  await s.settle();
  assert.equal(s.log.length, before, 'a late error of an old clip starts nothing');
  // And a clip that starts while the device is still reading silences the device first.
  s.playAudio(null, 'Lang.'); await s.settle();
  s.playAudio('clip', 'Neu.');
  assert.deepEqual(s.log.slice(-2), ['device stopped', 'clip at 1']);

  const mute = screen({ device: { ok: false, reason: 'no-german-voice' } });
  mute.playAudio(null, 'Guten Tag!');
  await mute.settle();
  assert.deepEqual([mute.state.playing, mute.state.warning], [false, 'text'], 'no German voice: "read the reply above"');
});

test('a tap to record silences the device before the microphone opens, even while it is still looking for a voice', async () => {
  const s = screen();
  s.playAudio(null, 'Guten Tag!');
  s.stopAudio();
  await s.settle();
  assert.deepEqual(s.log, ['device stopped'], 'never started');
  assert.equal(s.state.warning, null);
  const source = read('src/components/speaking/SpeakingSession.jsx');
  assert.match(source, /const startRecording = useCallback\(async \(\) => \{\s*setTurnError\(null\);\s*stopAudio\(\);/);
  // Leaving, finishing and a reply that arrives during the scoring: no sound goes on or begins.
  const body = (from, to) => source.slice(source.indexOf(from), source.indexOf(to));
  assert.match(body('const cleanup = useCallback(', '}, [stopAudio]);\n\n  // ---- end'), /\n {4}stopAudio\(\);/);
  assert.match(body('const endSession = useCallback(', 'await turnInFlightRef.current'), /\n {4}stopAudio\(\);/);
  assert.match(source, /if \(aliveRef\.current && !endingRef\.current\) playAudio\(/);
  assert.equal(source.match(/playAudio\(/g).length, 4, 'opening, reply, "Play again", "Slower"');
});

test('"Play again" and "Slower" stay on screen for a reply without a clip, and a blocked start is not replaced', async () => {
  const source = read('src/components/speaking/SpeakingSession.jsx');
  assert.match(source, /onClick=\{\(\) => playAudio\(lastReplyAudioRef\.current, lastReply\)\}/);
  assert.match(source, /onClick=\{\(\) => playAudio\(lastReplyAudioRef\.current, lastReply, true\)\}/);
  const s = screen({ plays: false });
  s.playAudio('clip', 'Hallo');
  await s.settle();
  assert.deepEqual(s.log, ['clip at 1'], 'autoplay was refused: the button starts it, no second voice');
  assert.equal(s.state.playing, false);
});

// ---------------------------------------------------------------------------
// The owner hears about it
// ---------------------------------------------------------------------------

test('the hourly look asks free questions only and names what is wrong', async () => {
  const env = { GOOGLE_TTS_API_KEY: 'k', OPENAI_API_KEY: 'sk' };
  const offers = { google: true, 'gpt-4o-mini-tts': true, 'gpt-4o-mini-transcribe': true, 'gpt-transcribe': true };
  const request = async (url, init) => {
    asked.push({ url, method: init.method || 'GET' });
    if (url.includes('/voices?')) return answer({ voices: [{ name: offers.google ? GOOGLE_TEACHER_VOICE : 'de-DE-Other' }] });
    const model = url.split('/').pop();
    return answer(offers[model] ? { id: model } : 404);
  };
  const look = async (now = BEFORE) => { const health = await partnerHealth({ env, request, now }); return { health, ...checkSpeakingPartner(health, new Date(now)) }; };

  const fine = await look();
  assert.deepEqual(fine.incidents, []);
  assert.deepEqual(fine.passing, ['flow:speaking-voice-reserve', 'flow:speaking-voice', 'flow:speaking-ears-reserve', 'flow:speaking-ears']);
  assert.ok(asked.every((a) => a.method === 'GET'), 'nothing is spoken or transcribed');

  offers.google = false; offers['gpt-4o-mini-transcribe'] = false;
  const standIn = await look();
  assert.deepEqual(standIn.incidents.map((i) => [i.check_id, i.severity, i.detail.stand_in]), [['flow:speaking-voice', 'medium', 'gpt-4o-mini-tts'], ['flow:speaking-ears', 'medium', 'gpt-transcribe']]);

  offers['gpt-transcribe'] = false;
  const gone = await look(AFTER);
  assert.deepEqual(gone.incidents.map((i) => [i.check_id, i.severity]), [['flow:speaking-voice', 'high'], ['flow:speaking-ears', 'critical']]);
  // The same day: a stand-in speaks at 10, nobody at 11. The second mail must not wait until tomorrow.
  const worse = await look();
  const [first] = standIn.incidents; const [second] = checkSpeakingPartner({ ...worse.health, voice: { ok: false, standIn: null, wrong: ['all'] } }, new Date(BEFORE)).incidents;
  const open = { id: 1, check_id: first.check_id, key: first.key, detail: {} };
  assert.deepEqual(planRecording([second], [], [open]).rekey.map((r) => r.incident.severity), ['high'], 'mailed again');
  assert.deepEqual(planRecording([first], [open], [open]).rekey, [], 'and the same state is not');
  for (const i of [...standIn.incidents, ...gone.incidents]) {
    assert.ok(OWNER_AGENTS.includes(i.owner_agent) && SEVERITIES.includes(i.severity));
    assert.ok(!JSON.stringify(i).includes('sk"'), 'no key in a mail');
  }
  assert.equal(await partnerHealth({ env: {}, request }), null);

  // Microsoft: a sign-in, nothing spoken. It steps in for Google, and Google for nobody.
  asked = [];
  let signIn = 'token';
  const withMicrosoft = async (url, init) => {
    if (!url.includes('microsoft')) return request(url, init);
    asked.push({ url, method: init.method, key: init.headers['Ocp-Apim-Subscription-Key'] });
    return { ...answer({}), ok: signIn !== 401, status: signIn === 401 ? 401 : 200, text: async () => String(signIn) };
  };
  const both = await partnerHealth({ env: { ...env, ...MICROSOFT }, request: withMicrosoft, now: AFTER });
  assert.deepEqual([both.voice.ok, both.voice.standIn], [false, AZURE_TEACHER_VOICE], 'Google\'s voice is still missing here');
  assert.deepEqual(asked.filter((a) => a.key), [{ url: 'https://germanywestcentral.api.cognitive.microsoft.com/sts/v1.0/issueToken', method: 'POST', key: 'azure-secret' }]);
  assert.equal((await partnerHealth({ env: MICROSOFT, request: withMicrosoft, now: AFTER })).voice.ok, true);
  signIn = 401;
  // Google speaks and Microsoft, who should step in for it, cannot: said quietly, before it is needed.
  Object.assign(offers, { google: true, 'gpt-4o-mini-transcribe': true, 'gpt-transcribe': true });
  const reserve = checkSpeakingPartner(await partnerHealth({ env: { ...env, ...MICROSOFT }, request: withMicrosoft, now: AFTER }), new Date(AFTER));
  assert.deepEqual(reserve.incidents.map((i) => [i.check_id, i.severity, i.detail.wrong]), [['flow:speaking-voice-reserve', 'low', [`${AZURE_TEACHER_VOICE}: HTTP 401`]]]);
  assert.ok(reserve.passing.includes('flow:speaking-voice') && !reserve.passing.includes('flow:speaking-voice-reserve'));
  Object.assign(offers, { google: false, 'gpt-4o-mini-transcribe': false, 'gpt-transcribe': false });
  assert.deepEqual((await partnerHealth({ env: MICROSOFT, request: withMicrosoft, now: AFTER })).voice, { ok: false, standIn: null, wrong: [`${AZURE_TEACHER_VOICE}: HTTP 401`] });
  assert.deepEqual(checkSpeakingPartner(null, new Date()), { incidents: [], passing: [], skipped: [] }, 'not set up here: nothing to judge');

  // A key that may speak and listen but not list says nothing about the service.
  const mayNotList = async (url, init) => (url.includes('openai') ? { ...answer(403), text: async () => 'You have insufficient permissions for this operation. Missing scopes: api.model.read.' } : request(url, init));
  offers.google = true;
  const limited = checkSpeakingPartner(await partnerHealth({ env, request: mayNotList, now: BEFORE }), new Date(BEFORE));
  assert.deepEqual([limited.incidents, limited.passing.filter((x) => !x.endsWith('-reserve')), limited.skipped.map((x) => x.check)], [[], ['flow:speaking-voice'], ['flow:speaking-ears']]);
  const refusedKey = checkSpeakingPartner(await partnerHealth({ env, request: async () => answer(401), now: BEFORE }), new Date(BEFORE));
  assert.equal(refusedKey.incidents.length, 2, 'a refused key is a fault');

  // All services hang: the watchdog, which has half a minute for everything, still gets its answer.
  const silent = await fast(() => partnerHealth({ env: { ...env, ...KEY }, request: async (_url, init) => hangs(init), now: BEFORE }));
  assert.ok(silent.waited < 10_000, `${Math.round(silent.waited)} ms`);
  assert.deepEqual([silent.result.voice.ok, silent.result.ears.ok], [false, false]);
  assert.match(read('netlify/functions/sentinel.mjs'), /checkSpeakingPartner\(await partnerHealth\(/);
});

test('the functions keep their one entrance: speakingAI.mjs', async () => {
  const saved = { ...process.env };
  try {
    Object.assign(process.env, { GOOGLE_TTS_API_KEY: 'k' });
    assert.equal(await synthesizeSpeech({ text: 'Hallo', level: 'A1.2' }), MP3);
    assert.equal(JSON.parse(asked[0].body).audioConfig.speakingRate, 0.9);
  } finally { process.env = saved; }
  for (const file of ['speaking-session.mjs', 'speaking-turn.mjs', 'score-readaloud.mjs']) {
    const source = read(`netlify/functions/${file}`);
    assert.doesNotMatch(source, /voiceProviders|api\.openai\.com|googleapis/, file);
  }
  assert.match(read('netlify/functions/speaking-turn.mjs'), /synthesizeSpeech\(\{ text: replyText, level \}\)/);
});

test('the conversation speaks the page\'s language when something fails, not the server\'s', () => {
  const screens = ['SpeakingSession.jsx', 'MicrophoneCheck.jsx'].map((f) => read(`src/components/speaking/${f}`));
  for (const source of screens) {
    const said = [...source.matchAll(/(?:setError\(|message: )(?:err\.name[^?]*\? )?(['"`])((?:(?!\1).)+)\1/g)].map((m) => m[2]);
    assert.ok(said.length >= 3, 'the messages are found');
    for (const words of said) assert.doesNotMatch(words, /[äöüß]|\b(Sie|nicht|bitte|Aufnahme)\b/i, words);
    assert.doesNotMatch(source, /data\.error/, 'the server answers in German');
  }
  // Before the conversation: the reason comes from startFailure, in English too.
  for (const file of ['src/pages/SpeakingPage.jsx', 'src/components/LevelTest/LevelTestSpeaking.jsx']) {
    assert.match(read(file), /startFailure\(res\.status, data\)/, file);
    assert.doesNotMatch(read(file), /set\w*Error\(data\.error|new Error\(data\.error/, file);
    assert.doesNotMatch(read(file), /result\??\.message/, `${file}: nor for a feedback that cannot be made`);
  }
  const reasons = [[401], [502, { stage: 'tts', refunded: true }], [502, { stage: 'tts', refunded: false }], [502, { stage: 'llm' }], [409, { error: 'Das Freikontingent' }], [500, { error: 'Internal error' }]].map(([status, data]) => startFailure(status, data));
  assert.equal(new Set(reasons).size, reasons.length, 'each case has its own words');
  for (const words of reasons) assert.doesNotMatch(words, /[äöüß]|\b(Sie|nicht|bitte|Freikontingent)\b/i, words);
  assert.match(screens[0], /res\.status === 401 \? 'Your sign-in has expired\. Please sign in again in another tab, then send your recording again\.'/);
  // The one round button has no words on it: a screen reader needs its name in every state.
  assert.match(screens[0], /aria-label=\{isProcessing \? 'Please wait' : isRecording \? 'Stop and send your answer' : 'Record your answer'\}/);
});

test('every new screen opens at its top, also when Start was pressed at the end of a long page', () => {
  // In the browser: release checks, situations with "is in view". Here only: the line is still there.
  // ('instant': 'auto' would follow the page's smooth scrolling and glide past the learner.)
  assert.match(read('src/pages/SpeakingPage.jsx'), /if \(shownPhase\.current === phase\) return;\n\s*shownPhase\.current = phase;\n\s*window\.scrollTo\(\{ top: 0, behavior: 'instant' \}\);\n\s*\}, \[phase\]\)/);
  assert.match(read('src/components/LevelTest/LevelTestSpeaking.jsx'), /if \(stage !== 'intro'\) window\.scrollTo\(\{ top: 0, behavior: 'instant' \}\); \}, \[stage\]\)/);
  assert.match(read('src/components/speaking/SpeakingSession.jsx'), /if \(evaluating\) window\.scrollTo\(\{ top: 0, behavior: 'instant' \}\); \}, \[evaluating\]\)/);
});

test('nobody can take the partner for a person: every line of the conversation is signed as an AI, and so is the start', () => {
  const session = read('src/components/speaking/SpeakingSession.jsx');
  assert.match(session, /const assistantLabel = isPlacement \? 'Frau Schmidt \(AI\)' : 'AI teacher';/);
  assert.match(session, /\{msg\.role === 'user' \? 'You' : assistantLabel\}/);
  assert.match(read('src/pages/SpeakingPage.jsx'), /with an AI conversation partner/);
  assert.match(read('src/components/LevelTest/LevelTestSpeaking.jsx'), /Frau Schmidt, an AI German teacher/);
});
