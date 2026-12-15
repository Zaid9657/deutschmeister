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

test('TTS and LLM: 401/402/429 are flagged unavailable, other (input) errors are not', async () => {
  for (const status of [401, 402, 429]) {
    globalThis.fetch = respond(status);
    assert.equal((await fails(() => synthesizeSpeech({ text: 'Hallo' }))).providerUnavailable, true);
    assert.equal((await fails(() => teacherReply({ system: 's' }))).providerUnavailable, true);
  }
  globalThis.fetch = respond(400);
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
  // One turn runs stt -> llm -> tts in sequence; the client gives up at 45 s
  // (src/lib/speakingRequest.js), so the worst case must leave room for auth + DB.
  const worstTurn = PROVIDER_TIMEOUT_MS.stt + PROVIDER_TIMEOUT_MS.llm + PROVIDER_TIMEOUT_MS.tts;
  assert.ok(worstTurn <= 40000, `worst turn ${worstTurn} ms`);
});

test('a plain network failure is not reported as the provider being down', async () => {
  globalThis.fetch = async () => { throw new TypeError('fetch failed'); };
  assert.equal((await fails(() => synthesizeSpeech({ text: 'x' }))).providerUnavailable, false);
});

// ---- stalled body, 403/5xx, logging ------------------------------------------
const realTimeout = AbortSignal.timeout;
// AbortSignal.timeout is unref'ed. Our fake body has no socket to keep Node
// alive, so bound the wait with a referenced timer that fails if abort is lost.
const stalledBody = ({ signal }) => new Response(new ReadableStream({
  start(controller) {
    const guard = setTimeout(() => controller.error(new Error('Expected the provider signal to abort')), 2000);
    signal.addEventListener('abort', () => {
      clearTimeout(guard);
      controller.error(signal.reason);
    }, { once: true });
  },
}));

test('a stalled response BODY becomes provider_unavailable for STT, LLM and TTS (never "", never a raw TimeoutError)', async () => {
  AbortSignal.timeout = () => realTimeout.call(AbortSignal, 30);
  try {
    globalThis.fetch = async (url, init) => stalledBody(init);
    for (const [name, call] of [
      ['stt', () => transcribeAudio(audio)],
      ['llm', () => teacherReply({ system: 's' })],
      ['tts', () => synthesizeSpeech({ text: 'x' })],
    ]) {
      const e = await fails(async () => { const r = await call(); throw new Error(`${name} returned ${JSON.stringify(r)}`); });
      assert.ok(e instanceof AIError, `${name}: ${e.name}: ${e.message}`);
      assert.equal(e.providerUnavailable, true, name);
      assert.equal(e.stage, name);
    }
  } finally { AbortSignal.timeout = realTimeout; }
});

test('unreadable STT JSON is an error, not "no speech"', async () => {
  globalThis.fetch = respond(200, 'not json');
  const e = await fails(() => transcribeAudio(audio));
  assert.ok(e instanceof AIError);
});

test('403 and 5xx are the provider; STT 5xx never blames the recording; 4xx input errors keep their wording', async () => {
  for (const status of [403, 500, 502, 503, 529]) {
    globalThis.fetch = respond(status);
    const stt = await fails(() => transcribeAudio(audio));
    assert.equal(stt.providerUnavailable, true, `stt ${status}`);
    assert.doesNotMatch(stt.message, /Deine Aufnahme konnte nicht/);
    assert.equal((await fails(() => teacherReply({ system: 's' }))).providerUnavailable, true, `llm ${status}`);
    assert.equal((await fails(() => synthesizeSpeech({ text: 'x' }))).providerUnavailable, true, `tts ${status}`);
  }
  for (const status of [400, 413, 415, 422]) {
    globalThis.fetch = respond(status);
    const e = await fails(() => transcribeAudio(audio));
    assert.equal(e.providerUnavailable, false, `stt ${status}`);
    assert.equal(e.message, 'Deine Aufnahme konnte nicht verarbeitet werden.');
  }
});

test('provider response bodies are not logged', async () => {
  const logged = [];
  const realError = console.error;
  console.error = (...a) => logged.push(a.join(' '));
  try {
    globalThis.fetch = respond(401, '{"error":{"message":"Incorrect API key provided: sk-proj-****abcd","code":"invalid_api_key"}}');
    await fails(() => transcribeAudio(audio));
    await fails(() => synthesizeSpeech({ text: 'x' }));
    await fails(() => teacherReply({ system: 's' }));
  } finally { console.error = realError; }
  assert.equal(logged.length, 3);
  for (const line of logged) {
    assert.doesNotMatch(line, /sk-proj|Incorrect API key/);
    assert.match(line, /401/);
    assert.match(line, /invalid_api_key/);
  }
});

test('the placement screen handles provider_unavailable in English with role="alert" and a neutral heading', () => {
  const src = read('src/components/LevelTest/LevelTestSpeaking.jsx');
  assert.match(src, /Speaking is unavailable right now/);
  assert.match(src, /setErrorKind\('unavailable'\)/);
  assert.match(src, /errorKind === 'unavailable' \? 'Speaking is unavailable right now' : 'Connection Error'/);
  assert.match(src, /data\.code === 'provider_unavailable'/);
  assert.match(src, /role="alert"/);
  assert.match(src, /not available right now/);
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

// ---- speaking-turn handler, real helpers, stalled provider --------------------
function loadTurn() {
  const settled = [];
  const rows = [];
  const query = (table) => {
    const q = {
      select: () => q, eq: () => q, order: () => q, limit: () => q, maybeSingle: () => q,
      insert: async (r) => { rows.push(...r); return { error: null }; },
      then: (ok, bad) => Promise.resolve(table === 'speaking_sessions'
        ? { data: { level: 'A1.1', mode: 'free', status: 'active', started_at: new Date().toISOString(), planned_minutes: 5 }, error: null }
        : { data: [], error: null }).then(ok, bad),
    };
    return q;
  };
  const mocks = {
    randomUUID, supabaseKey: 'configured', supabase: { from: query }, HISTORY_MESSAGES: 12,
    getAuthenticatedUserId: async () => 'u1', unauthorizedResponse: () => ({ statusCode: 401 }), AIError,
    buildTeacherSystemPrompt: () => 'system', taskFromSession: () => null, SESSION_GRACE_MINUTES: 2,
    reserveTurn: async () => ({ ok: true }), settleTurn: async (...a) => { settled.push(a[4]); },
    transcribeAudio, teacherReply, synthesizeSpeech,
  };
  const source = stripImports(read('netlify/functions/speaking-turn.mjs')).replace('export const handler', 'const handler');
  return { handler: new Function(...Object.keys(mocks), `${source}; return handler;`)(...Object.values(mocks)), settled, rows };
}
const turnEvent = { httpMethod: 'POST', headers: { authorization: 'Bearer v' }, body: JSON.stringify({ sessionToken: 'sp_x', audioBase64: 'YWJj' }) };
const okJson = (body) => new Response(JSON.stringify(body), { status: 200 });

test('turn: a stalled TTS keeps the turn and delivers the text reply', async () => {
  AbortSignal.timeout = () => realTimeout.call(AbortSignal, 30);
  try {
    globalThis.fetch = async (url, init) => {
      if (String(url).includes('transcriptions')) return okJson({ text: 'Ich wohne in Köln.' });
      if (String(url).includes('anthropic')) return okJson({ content: [{ text: 'Schön! Seit wann?' }] });
      return stalledBody(init); // TTS
    };
    const { handler, settled, rows } = loadTurn();
    const res = await handler(turnEvent);
    const body = JSON.parse(res.body);
    assert.equal(res.statusCode, 200, res.body);
    assert.equal(body.replyText, 'Schön! Seit wann?');
    assert.equal(body.replyAudioBase64, null);
    assert.equal(body.warning, 'tts_unavailable');
    assert.deepEqual(settled, [true]);
    assert.equal(rows.length, 2);
  } finally { AbortSignal.timeout = realTimeout; }
});

test('turn: a stalled STT does not count the turn and is not "no speech"', async () => {
  AbortSignal.timeout = () => realTimeout.call(AbortSignal, 30);
  try {
    globalThis.fetch = async (url, init) => stalledBody(init);
    const { handler, settled, rows } = loadTurn();
    const res = await handler(turnEvent);
    const body = JSON.parse(res.body);
    assert.equal(res.statusCode, 503);
    assert.equal(body.stage, 'stt');
    assert.equal(body.noSpeech, undefined);
    assert.doesNotMatch(body.error, /Aufnahme konnte nicht/);
    assert.deepEqual(settled, [false]);
    assert.equal(rows.length, 0);
  } finally { AbortSignal.timeout = realTimeout; }
});
