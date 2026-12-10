import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { AIError, transcribeAudio, synthesizeSpeech, teacherReply, PROVIDER_TIMEOUT_MS } from '../netlify/functions/_shared/speakingAI.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const realFetch = globalThis.fetch;
const realKeys = { o: process.env.OPENAI_API_KEY, a: process.env.ANTHROPIC_API_KEY };
process.env.OPENAI_API_KEY = 'test-key';
process.env.ANTHROPIC_API_KEY = 'test-key';
test.after(() => {
  globalThis.fetch = realFetch;
  process.env.OPENAI_API_KEY = realKeys.o; process.env.ANTHROPIC_API_KEY = realKeys.a;
});

const respond = (status, body = 'provider body with secret-ish detail') => async () => new Response(body, { status });
const audio = { audioBase64: Buffer.from('abc').toString('base64'), mimeType: 'audio/webm' };
const fails = async (fn) => { try { await fn(); } catch (e) { return e; } throw new Error('expected failure'); };

test('STT: a provider refusal is not blamed on the recording; bad audio keeps its wording', async () => {
  for (const status of [401, 402, 429]) {
    globalThis.fetch = respond(status);
    const e = await fails(() => transcribeAudio(audio));
    assert.ok(e instanceof AIError);
    assert.equal(e.providerUnavailable, true);
    assert.equal(e.status, 503);
    assert.doesNotMatch(e.message, /Deine Aufnahme konnte nicht/);
    assert.match(e.message, /nicht an deiner Aufnahme/);
  }
  globalThis.fetch = respond(400);
  const bad = await fails(() => transcribeAudio(audio));
  assert.equal(bad.providerUnavailable, false);
  assert.equal(bad.message, 'Deine Aufnahme konnte nicht verarbeitet werden.');
});

test('TTS and LLM: 401/402/429 are flagged unavailable, other errors are not', async () => {
  for (const status of [401, 402, 429]) {
    globalThis.fetch = respond(status);
    assert.equal((await fails(() => synthesizeSpeech({ text: 'Hallo' }))).providerUnavailable, true);
    assert.equal((await fails(() => teacherReply({ system: 's' }))).providerUnavailable, true);
  }
  globalThis.fetch = respond(500);
  assert.equal((await fails(() => synthesizeSpeech({ text: 'Hallo' }))).providerUnavailable, false);
});

test('every provider call carries a timeout, and a timeout is "unavailable"', async () => {
  const seen = [];
  globalThis.fetch = async (url, init) => {
    seen.push(init.signal);
    throw Object.assign(new Error('The operation timed out'), { name: 'TimeoutError' });
  };
  for (const call of [() => transcribeAudio(audio), () => synthesizeSpeech({ text: 'x' }), () => teacherReply({ system: 's' })]) {
    const e = await fails(call);
    assert.equal(e.providerUnavailable, true);
    assert.equal(e.detail, 'The operation timed out');
  }
  assert.equal(seen.length, 3);
  assert.ok(seen.every((s) => s instanceof AbortSignal));
  // Each ceiling stays under Netlify's default 10 s synchronous limit.
  assert.ok(Object.values(PROVIDER_TIMEOUT_MS).every((ms) => ms > 0 && ms < 10000));
});

test('a plain network failure is not reported as the provider being down', async () => {
  globalThis.fetch = async () => { throw new TypeError('fetch failed'); };
  assert.equal((await fails(() => synthesizeSpeech({ text: 'x' }))).providerUnavailable, false);
});

// ---- speaking-session handler ------------------------------------------------
const stripImports = (source) => source.replace(/^import[\s\S]*?from ['"][^'"]+['"];\s*/gm, '');
function loadSession({ closeResult, error }) {
  const mocks = {
    randomUUID, supabase: { from() { return { insert: async () => ({}) }; } }, supabaseKey: 'configured',
    checkUsage: async () => ({ allowed: true, tier: 'free_trial' }),
    reserveSession: async () => ({ ok: true }),
    CLOSEOUT_COLUMNS: '', closeOutSession: async () => closeResult,
    closeOutStaleSessions: async () => ({}), getAuthenticatedUserId: async () => 'u1',
    unauthorizedResponse: () => ({ statusCode: 401 }), AIError, SPEAKING_LEVELS: ['A1.1'], buildTeacherSystemPrompt: () => 'system',
    courseTaskColumns: () => ({}), parseCourseTask: () => null,
    teacherReply: async () => { throw error; },
    synthesizeSpeech: async () => 'audio', synthesizeFixedLine: async () => 'audio',
  };
  const source = stripImports(read('netlify/functions/speaking-session.mjs')).replace('export const handler', 'const handler');
  return new Function(...Object.keys(mocks), `${source}; return handler;`)(...Object.values(mocks));
}
const start = { httpMethod: 'POST', headers: { authorization: 'Bearer v' }, body: JSON.stringify({ action: 'start', level: 'A1.1', minutes: 5 }) };
const refused = () => Object.assign(new AIError('llm', 'internal', 502, 'SECRET provider body'), { providerUnavailable: true });

test('start with a refusing provider: 503 provider_unavailable, no provider detail, "not counted" only if released', async () => {
  const released = await loadSession({ closeResult: { closed: true }, error: refused() })(start);
  const body = JSON.parse(released.body);
  assert.equal(released.statusCode, 503);
  assert.equal(body.code, 'provider_unavailable');
  assert.equal(body.allowance_released, true);
  assert.match(body.error, /nicht auf dein Kontingent angerechnet/);
  assert.doesNotMatch(released.body, /SECRET|internal/);

  const notSettled = JSON.parse((await loadSession({ closeResult: { closed: false, error: 'settlement_failed' }, error: refused() })(start)).body);
  assert.equal(notSettled.code, 'provider_unavailable');
  assert.equal(notSettled.allowance_released, false);
  assert.doesNotMatch(notSettled.error, /angerechnet/);
});

test('a non-provider AI error keeps the old response', async () => {
  const res = await loadSession({ closeResult: { closed: true }, error: new AIError('llm', 'Der Sprachpartner konnte nicht antworten.', 502) })(start);
  assert.equal(res.statusCode, 502);
  assert.equal(JSON.parse(res.body).code, undefined);
});

test('the page shows the unavailable state with a next step that needs no AI', () => {
  const page = read('src/pages/SpeakingPage.jsx');
  assert.match(page, /data\.code === 'provider_unavailable'/);
  assert.match(page, /type: 'unavailable', released: data\.allowance_released === true/);
  assert.match(page, /startError\.released \? ' This attempt did not use one of your sessions\.'/);
  assert.match(page, /<Link to="\/listening\/"/);
});
