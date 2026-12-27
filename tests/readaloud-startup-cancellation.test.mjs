import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { alignTranscript, selfConfirmedResult } from '../src/lib/lesson/readaloud.js';
import { canRetryReadAloud, canSelfConfirmReadAloud, holdReadAloud, readAloudBusy, watchReadAloud } from '../src/lib/lesson/readAloudControls.js';

function deferred() {
  let resolve;
  const promise = new Promise((r) => { resolve = r; });
  return { promise, resolve };
}

// Run the component's actual hooks and callbacks without rendering its JSX.
function readAloud({ delayMic = false, delayBlob = false, failBlob = false, delayAuth = false, delayResponse = false, keepVoice = false } = {}) {
  const source = readFileSync(new URL('../src/components/lesson/ReadAloudLine.jsx', import.meta.url), 'utf8');
  const start = source.indexOf('\n  const { user }');
  const end = source.indexOf('\n  return (', start);
  assert.ok(start >= 0 && end > start);
  const mic = deferred();
  const blob = deferred();
  const auth = deferred();
  const response = deferred();
  const cleanups = [];
  const updates = [];
  const calls = [];
  const recorders = [];
  const timers = new Map();
  const results = [];
  const kept = [];
  const order = [];
  let stops = 0;
  let authCalls = 0;
  let timerId = 0;
  const stream = { getTracks: () => [{ stop: () => { stops++; } }] };
  const reply = { ok: true, status: 200, json: async () => ({ transcript: 'Guten Tag', pct: 1 }) };
  const context = {
    MAX_ATTEMPTS: 3, MAX_RECORD_MS: 8000,
    useAuth: () => ({ user: { id: 'learner' } }),
    useLessonLang: () => ['de'], checkSpeakingSupport: () => ({ supported: true }),
    useState: (value) => [typeof value === 'function' ? value() : value, (next) => updates.push(next)],
    useRef: (current) => ({ current }), useCallback: (callback) => callback,
    useEffect: (effect) => { cleanups.push(effect()); },
    stopSound: () => { order.push('voice silent'); },
    holdMicrophone: () => { order.push('play buttons locked'); return () => { order.push('and free again'); }; },
    navigator: { mediaDevices: { getUserMedia: async () => { order.push('microphone'); return delayMic ? mic.promise : stream; } } },
    MediaRecorder: class {
      constructor() { this.mimeType = 'audio/webm'; this.state = 'inactive'; recorders.push(this); }
      start() { this.state = 'recording'; }
      stop() { this.state = 'inactive'; this.onstop?.(); }
    },
    pickAudioMimeType: () => 'audio/webm', micErrorMessage: (err) => err.message,
    blobToBase64: async () => { if (failBlob) throw new Error('conversion failed'); return delayBlob ? blob.promise : 'audio'; },
    getAuthHeaders: async () => { authCalls++; return delayAuth ? auth.promise : { Authorization: 'Bearer jwt' }; },
    fetch: async (url, init) => { calls.push({ url, init }); return delayResponse ? response.promise : reply; },
    setTimeout: (callback) => { timers.set(++timerId, callback); return timerId; },
    clearTimeout: (id) => timers.delete(id),
    alignTranscript, selfConfirmedResult, holdReadAloud, canRetryReadAloud, canSelfConfirmReadAloud, Blob,
    keepTake: (...args) => { kept.push(args); return true; },
    console: { error() {} },
  };
  const component = vm.runInNewContext(`
    function ReadAloudLine({ lektionId, lineKey, text, onResult, keepVoice = false }) {
      ${source.slice(start, end)}
      return { startRecording, stopRecording, handleStopped };
    }
    ReadAloudLine;
  `, context)({ lektionId: 'lektion', lineKey: 'line', text: 'Guten Tag', keepVoice, onResult: (result) => results.push(result) });
  return {
    component, calls, recorders, timers, updates, results, kept, order,
    stops: () => stops, authCalls: () => authCalls,
    unmount: () => cleanups.forEach((cleanup) => cleanup?.()),
    grantMic: () => mic.resolve(stream),
    convertBlob: () => blob.resolve('audio'),
    authorize: () => auth.resolve({ Authorization: 'Bearer jwt' }),
    reply: () => response.resolve(reply),
    audioChunk: () => recorders[0].ondataavailable({ data: new Blob(['audio']) }),
  };
}

const flush = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };

test('read-aloud: the model voice is silent before the microphone opens, every time', async () => {
  const h = readAloud();
  await h.component.startRecording();
  assert.deepEqual(h.order, ['voice silent', 'microphone', 'play buttons locked'], 'otherwise the model voice is scored as the learner');
});

test('read-aloud: the play buttons are locked from the first recorded moment until the microphone is given back', async () => {
  const stopped = readAloud();
  await stopped.component.startRecording();
  stopped.component.stopRecording();
  await flush();
  assert.deepEqual(stopped.order.slice(2), ['play buttons locked', 'and free again'], 'the learner stops');

  const left = readAloud();
  await left.component.startRecording();
  left.unmount();
  assert.deepEqual(left.order.slice(2), ['play buttons locked', 'and free again'], 'the learner goes on');

  const asked = readAloud({ delayMic: true }); // the browser's question stays unanswered: nothing may be locked by it
  const running = asked.component.startRecording();
  await flush();
  assert.deepEqual(asked.order, ['voice silent', 'microphone']);
  asked.unmount(); asked.grantMic(); await running;
  assert.deepEqual(asked.order, ['voice silent', 'microphone']);
});

test('read-aloud: unmount during microphone permission stops the late stream without recording or uploading', async () => {
  const h = readAloud({ delayMic: true });
  const running = h.component.startRecording();
  h.unmount();
  const updatesBefore = h.updates.length;
  h.grantMic();
  await running;
  assert.equal(h.stops(), 1);
  assert.equal(h.recorders.length, 0);
  assert.equal(h.timers.size, 0);
  assert.equal(h.calls.length, 0);
  assert.equal(h.updates.length, updatesBefore);
});

test('read-aloud: unmount disconnects an active recorder and ignores a queued stop event', async () => {
  const h = readAloud();
  await h.component.startRecording();
  h.audioChunk();
  const stopped = h.recorders[0].onstop;
  h.unmount();
  const updatesBefore = h.updates.length;
  await stopped();
  await flush();
  assert.equal(h.stops(), 1);
  assert.equal(h.recorders[0].state, 'inactive');
  assert.equal(h.recorders[0].onstop, null);
  assert.equal(h.timers.size, 0);
  assert.equal(h.calls.length, 0);
  assert.equal(h.updates.length, updatesBefore);
});

test('read-aloud: unmount during blob conversion never authenticates or uploads the clip', async () => {
  const h = readAloud({ delayBlob: true });
  await h.component.startRecording();
  h.audioChunk();
  const stopped = h.component.handleStopped();
  h.unmount();
  const updatesBefore = h.updates.length;
  h.convertBlob();
  await stopped;
  await flush();
  assert.equal(h.authCalls(), 0);
  assert.equal(h.calls.length, 0);
  assert.equal(h.updates.length, updatesBefore);
});

test('read-aloud: unmount during authentication never uploads the clip', async () => {
  const h = readAloud({ delayAuth: true });
  await h.component.startRecording();
  h.audioChunk();
  const stopped = h.component.handleStopped();
  await flush();
  assert.equal(h.authCalls(), 1);
  h.unmount();
  const updatesBefore = h.updates.length;
  h.authorize();
  await stopped;
  assert.equal(h.calls.length, 0);
  assert.equal(h.updates.length, updatesBefore);
});

test('read-aloud: a scoring response after unmount cannot report a result', async () => {
  const h = readAloud({ delayResponse: true });
  await h.component.startRecording();
  h.audioChunk();
  const stopped = h.component.handleStopped();
  await flush();
  assert.equal(h.calls.length, 1);
  h.unmount();
  const updatesBefore = h.updates.length;
  assert.equal(readAloudBusy(), false);
  h.reply();
  await stopped;
  assert.equal(h.results.length, 0);
  assert.equal(h.updates.length, updatesBefore);
});

test('read-aloud: a mounted line records and scores once while duplicate microphone starts are ignored', async () => {
  const h = readAloud({ delayMic: true });
  const running = h.component.startRecording();
  const duplicate = h.component.startRecording();
  h.grantMic();
  await Promise.all([running, duplicate]);
  assert.equal(h.recorders.length, 1);
  assert.equal(h.recorders[0].state, 'recording');
  h.audioChunk();
  await h.component.handleStopped();
  await flush();
  assert.equal(h.stops(), 1);
  assert.equal(h.calls.length, 1);
  assert.equal(h.results[0].pct, 1);
  assert.equal(h.results[0].usedMic, true);
  assert.equal(h.kept.length, 0, 'a line without keepVoice keeps nothing on the device');
});

test('read-aloud: keepVoice keeps the take on the device only while the line is mounted', async () => {
  const h = readAloud({ keepVoice: true });
  await h.component.startRecording();
  h.audioChunk();
  await h.component.handleStopped();
  // JSON: the take object comes from the vm realm, so its prototype is not this realm's Object.
  assert.equal(JSON.stringify(h.kept), JSON.stringify([['lektion', 'learner', { text: 'Guten Tag', src: 'data:audio/webm;base64,audio' }]]));

  const late = readAloud({ keepVoice: true, delayBlob: true });
  await late.component.startRecording();
  late.audioChunk();
  const stopped = late.component.handleStopped();
  late.unmount();
  late.convertBlob();
  await stopped;
  assert.equal(late.kept.length, 0, 'a take that finishes after the learner left is not kept');
});

test('navigation remains locked from microphone release through conversion and scoring, even across concurrent lines', async () => {
  const changes = [];
  const stop = watchReadAloud(() => changes.push(readAloudBusy()));
  const h = readAloud({ delayBlob:true, delayResponse:true });
  await h.component.startRecording();
  h.audioChunk();
  const stopped = h.component.handleStopped();
  assert.equal(h.stops(), 1);
  assert.equal(readAloudBusy(), true);
  h.convertBlob();
  await flush();
  assert.equal(readAloudBusy(), true);
  const other = holdReadAloud();
  h.reply();
  await stopped;
  assert.equal(h.results.length, 1);
  assert.equal(readAloudBusy(), true);
  other();
  other();
  stop();
  assert.deepEqual(changes, [true,false]);
});

test('conversion failure frees navigation and offers an unscored fallback', async () => {
  const h = readAloud({ failBlob:true });
  await h.component.startRecording();
  h.audioChunk();
  await h.component.handleStopped();
  assert.equal(readAloudBusy(), false);
  assert.equal(h.calls.length, 0);
  assert.deepEqual(h.updates.slice(-2), ['server','idle']);
});
