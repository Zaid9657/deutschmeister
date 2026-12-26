// Every sound of the course. A1 has a recording for each text the lessons speak (Google Chirp 3 HD, made
// once: scripts/connect-course-audio.mjs); the browser's own voice is the emergency exit for a recording
// that does not load. Sound is NEVER the only channel: every caller shows the text as well.

export const speechAvailable = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

// ---------------------------------------------------------------------------
// ONE VOICE AT A TIME (2026-12). Every sound takes a turn, and a new turn ends the sound before it, whether
// that is a recording or the browser's voice: two recordings used to talk over each other, because each
// press made its own player. A sound that lost its turn while it was still loading stays silent and says
// { ok: false, reason: 'cancelled' }, which no screen shows as a failure.
let turn = 0;
let endCurrent = null;

function takeTurn() {
  turn += 1;
  const end = endCurrent;
  endCurrent = null;
  if (end) end();
  if (speechAvailable()) window.speechSynthesis.cancel();
  return turn;
}

/** Silence: for a screen that is left, and before a microphone opens. */
export function stopSound() {
  takeTurn();
}

// ---------------------------------------------------------------------------
// WHILE THE MICROPHONE RECORDS, NOTHING PLAYS (2026-12). The voice of a play button elsewhere on the screen would be
// heard, and scored, as the learner's. The recorder holds this lock; every play control reads it (usePlayback.js),
// and a sound that asks all the same is told 'cancelled'.
let recorders = 0;
const watchers = new Set();
const tellWatchers = () => watchers.forEach((tell) => tell());

export const microphoneOpen = () => recorders > 0;
export function watchMicrophone(tell) {
  watchers.add(tell);
  return () => watchers.delete(tell);
}

/** Silence now, and until the returned function is called. */
export function holdMicrophone() {
  let held = true;
  recorders += 1;
  stopSound();
  tellWatchers();
  return () => {
    if (!held) return;
    held = false;
    recorders -= 1;
    tellWatchers();
  };
}

// ---------------------------------------------------------------------------
// The recordings of the course. One generated list per level, src/data/curricula/<level>.audio.js:
// Lektion → key → { url, sha1 of the text, voice, rate? }. Callers ask `audioFor(lektionId, key, text)` and
// fall back to the browser's voice when it is null. Keys: `line-<i>` (dialog.lines index), `pretest`,
// `phonetik-<i>`, and `t-<hash>` for everything found by its words, the vocabulary included. A line of a
// final check can stand there twice: `t-<hash>` by the model reader and `p-<hash>` by the partner of the check.
import a11Audio from '../../data/curricula/a11.audio.js';
import a12Audio from '../../data/curricula/a12.audio.js';
import { germanVoices } from './germanVoice.js';

const MANIFESTS = { 'a1.1': a11Audio, 'a1.2': a12Audio };

/**
 * The manifest key of a clip that is found by the words it says (`t-<hash>`), not by a place in the
 * Lektion. The guided stages speak lines whose place moves: a final-check turn has another cue on a
 * retake, and the scene's "now you say it" line is a dialogue line under another key. A key by place
 * would play the recording of another sentence; a key by text plays this sentence or nothing.
 * Synchronous on purpose (cyrb53): the play button needs it while it renders.
 */
export function textKey(text) {
  const s = String(text || '').trim().replace(/\s+/g, ' ');
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i += 1) {
    const ch = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `t-${(4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36)}`;
}

const clipsOf = (lektionId) => MANIFESTS[String(lektionId || '').split('-')[0]]?.lektionen?.[lektionId];
/** The same words as `textKey`, said by the partner of a final check instead of the model reader. */
export const partnerKey = (text) => `p-${textKey(text).slice(2)}`;
const CHECK_LINE = /^check-(?:cue|listen)-\d+$/; // the partner speaks; the model answers are `check-model-<n>`
const entryFor = (clips, key, text) => clips?.[key]
  || (text ? (CHECK_LINE.test(key || '') && clips?.[partnerKey(text)]) || clips?.[textKey(text)] : null) || null;

/** The recording under this key, else (when the caller says what is spoken) the recording of exactly these words. */
export function audioFor(lektionId, key, text) {
  return clipFor(clipsOf(lektionId), key, text);
}

/** One Lektion's clips → the URL under `key`, else the URL of exactly these words, else null. */
export function clipFor(clips, key, text) {
  return entryFor(clips, key, text)?.url || null;
}

/**
 * How fast a recording is played. A line that is quick for its level carries its own pace (`rate`, the study
 * pace of the course edition); „Slower“ is always audibly slower than that.
 */
export function paceFor(lektionId, key, text, slow = false) {
  const pace = entryFor(clipsOf(lektionId), key, text)?.rate || 1;
  return slow ? Math.max(0.6, Math.min(0.75, Math.round(pace * 80) / 100)) : pace;
}

/** True when the level has at least one recorded line (drives the "Aufnahme" badge). */
export const hasRecordings = (level) => Object.keys(MANIFESTS[String(level || '').toLowerCase()]?.lektionen || {}).length > 0;

/**
 * The Phonetik items are written for the EYE — syllable hyphens and a
 * capitalised stressed syllable ("HAL-lo", "Te-le-FON"), plus the melody arrows
 * of the question items ("Hast du ZEIT?↗"). Spoken back literally, a TTS engine
 * says "H-A-L dash lo". So the display text stays exactly as authored and only
 * the SPEECH text is normalised: arrows dropped, syllable hyphens closed up,
 * the shouted syllable returned to ordinary case.
 *
 * Shared by scripts/generate-course-audio.mjs and PhonetikStage.jsx's play button.
 *
 * German TTS is effectively case-insensitive for pronunciation, so the
 * capitalisation this produces ("Der Bruder", "Ich bin") is cosmetic — what
 * matters is that no hyphen and no arrow survives into the SSML / utterance.
 */
export function phonetikSpeechText(display) {
  const cleaned = String(display || '')
    .replace(/[↗↘➚➘]/g, ' ')
    .replace(/(\p{L})-(\p{L})/gu, '$1$2') // HAL-lo → HALlo, Te-le-FON → TeleFON
    .replace(/\s+/g, ' ')
    .trim();
  const words = cleaned.split(' ').map((w) => {
    if (!w) return w;
    if (w === w.toUpperCase() && w !== w.toLowerCase()) return w.toLowerCase(); // BIN → bin
    return w[0] + w.slice(1).toLowerCase(); // HALlo → Hallo, TeleFON → Telefon
  });
  const out = words.join(' ');
  return out ? out[0].toUpperCase() + out.slice(1) : out;
}

// ---------------------------------------------------------------------------
// PLAYBACK THAT KNOWS WHETHER ANYTHING WAS HEARD (2026-10 review).
//
// A browser without a German voice, a muted engine or a 404 clip used to look exactly like success, and the learner
// pressed Play on silence. These resolve only once sound has actually STARTED (the audio element's `playing` event,
// the utterance's `start` event) and otherwise report why not:
//
//   { ok: true,  source: 'recording' | 'tts' }
//   { ok: false, reason: 'no-speech' }        — no speechSynthesis in this browser
//   { ok: false, reason: 'no-german-voice' }  — speechSynthesis, but no de* voice installed
//   { ok: false, reason: 'did-not-start' }    — the engine accepted the line and never spoke
//   { ok: false, reason: 'error' }
//   { ok: false, reason: 'cancelled' }        — another sound took its turn before this one started, or the microphone is open
//
// A sound that started also carries `ended`, a promise for its end: true when it was played to the end,
// false when it was stopped, 'broken' when it broke off (the connection or the loudspeaker went away, the phone
// paused it, the device's voice fell silent).
//
// A browser that speaks German through an unnamed default voice is NOT accepted: the existence
// of speechSynthesis is no proof that German comes out of it.

const VOICE_WAIT_MS = 1500;
const START_TIMEOUT_MS = 3000;

/** The voice list, waiting once for `voiceschanged` — the first call often sees an empty list. */
function voicesReady() {
  const synth = window.speechSynthesis;
  const now = synth.getVoices() || [];
  if (now.length) return Promise.resolve(now);
  return new Promise((resolve) => {
    const done = () => { synth.removeEventListener?.('voiceschanged', done); resolve(synth.getVoices() || []); };
    synth.addEventListener?.('voiceschanged', done);
    setTimeout(done, VOICE_WAIT_MS);
  });
}

const CANCELLED = { ok: false, reason: 'cancelled' };
// How long the device's voice may take for a line. Some engines never say that they are done, or fall silent halfway.
const speakingLimit = (text, rate) => 4000 + (200 * String(text).length) / rate;
/** What went wrong with a sound, as soon as that is known: why it did not start, 'broken' when it broke off, otherwise null. */
export const failureOf = async (result) => (result.ok ? (await result.ended === 'broken' ? 'broken' : null) : result.reason);
const started = (source, ended) => Object.defineProperty({ ok: true, source }, 'ended', { value: ended });

/** Speak German and resolve when speech has started (or why it has not). */
export function speakGermanChecked(text, options) {
  return microphoneOpen() ? Promise.resolve(CANCELLED) : speakAs(takeTurn(), text, options);
}

// A voice that is made on a server ("Google Deutsch", the natural ones of Edge) stays silent without a connection, or where
// that server is blocked. The device's own voice reads the line then, and from then on.
let serverVoiceSilent = false;

async function speakAs(mine, text, { rate = 0.92, signal } = {}) {
  if (!speechAvailable()) return { ok: false, reason: 'no-speech' };
  if (!text) return { ok: false, reason: 'error' };
  const german = germanVoices(await voicesReady());
  if (signal?.aborted || mine !== turn) return CANCELLED;
  if (!german.length) return { ok: false, reason: 'no-german-voice' };
  const onDevice = german.find((voice) => voice.localService !== false);
  const best = (serverVoiceSilent && onDevice) || german[0];
  const result = await sayWith(best, mine, text, rate, signal);
  if (result.ok || best.localService !== false || !onDevice || signal?.aborted || mine !== turn) return result;
  const second = await sayWith(onDevice, mine, text, rate, signal);
  serverVoiceSilent = second.ok;
  return second;
}

function sayWith(voice, mine, text, rate, signal) {
  return new Promise((resolve) => {
    let settled = false;
    let over;
    let limit;
    const ended = new Promise((done) => { over = done; });
    const settle = (result) => { if (!settled) { settled = true; resolve(result); } };
    const end = (how) => { clearTimeout(limit); over(how); };
    endCurrent = () => { settle(CANCELLED); end(false); };
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text));
      u.lang = voice.lang || 'de-DE';
      u.voice = voice;
      u.rate = rate;
      u.onstart = () => {
        settle(started('tts', ended));
        limit = setTimeout(() => { end('broken'); if (mine === turn) window.speechSynthesis.cancel(); }, speakingLimit(text, rate));
      };
      u.onend = () => end(true);
      // Our own stop has already said so (endCurrent); any other end before the last word is a sound that broke off.
      u.onerror = () => { settle({ ok: false, reason: 'error' }); end('broken'); };
      window.speechSynthesis.speak(u);
      setTimeout(() => {
        if (settled) return;
        if (signal?.aborted) return settle(CANCELLED);
        window.speechSynthesis.cancel();
        settle({ ok: false, reason: 'did-not-start' });
      }, START_TIMEOUT_MS);
    } catch {
      settle({ ok: false, reason: 'error' });
    }
  });
}

// One player for all recordings: a phone lets the player a tap has started go on to the next line by itself.
let player = null;

/**
 * Play a recording and resolve on `playing`. One that does not load is spoken by the browser's voice instead, unless
 * the caller wants the recording or nothing (`deviceVoice: false`).
 */
export function playRecordingChecked(url, text, { rate = 1, speechRate = rate < 1 ? 0.75 : 0.92, deviceVoice = true, onTime } = {}) {
  if (microphoneOpen()) return Promise.resolve(CANCELLED);
  const mine = takeTurn();
  return new Promise((resolve) => {
    let settled = false;
    let over;
    const ended = new Promise((done) => { over = done; });
    const settle = (result) => { if (!settled) { settled = true; resolve(result); } };
    let stuck;
    let gone = false;
    const end = (how) => { if (mine === turn && player) player.ontimeupdate = null; gone = true; clearTimeout(stuck); over(how); };
    const fallback = () => {
      if (settled) return;
      if (mine !== turn) { settle(CANCELLED); return; }
      if (!deviceVoice) { settle({ ok: false, reason: 'error' }); return; }
      settled = true;
      speakAs(mine, text, { rate: speechRate }).then(resolve);
    };
    try {
      const audio = player || (player = new Audio());
      endCurrent = () => { audio.pause(); settle(CANCELLED); end(false); };
      audio.onplaying = () => { clearTimeout(stuck); settle(started('recording', ended)); };
      audio.onended = () => end(true);
      audio.onerror = () => { end('broken'); fallback(); };
      // Paused by the phone, a headset or a media key, not by the course: for the learner the sound broke off, and it
      // does not go on by itself after the screen has said so.
      audio.onpause = () => { if (settled && mine === turn && !audio.ended) end('broken'); };
      audio.onplay = () => { if (gone) audio.pause(); };
      // Waiting for the rest of the file: after a while the sound has broken off, and the learner is told.
      audio.onwaiting = () => {
        clearTimeout(stuck);
        stuck = setTimeout(() => { if (settled && mine === turn) { end('broken'); audio.pause(); } }, START_TIMEOUT_MS + 2000);
      };
      audio.ontimeupdate = onTime ? () => {
        if (!gone && mine === turn) onTime(audio.currentTime, audio.duration);
      } : null;
      audio.src = url;
      // Loading a file resets the speed to the default one, so both are set.
      audio.defaultPlaybackRate = rate;
      audio.playbackRate = rate;
      if ('preservesPitch' in audio) audio.preservesPitch = true;
      // A browser that waits for a tap is not a broken recording: the learner presses Play and hears it.
      audio.play().catch((error) => (error?.name === 'NotAllowedError' ? settle({ ok: false, reason: 'did-not-start' }) : fallback()));
      setTimeout(() => { if (!settled && mine === turn) { audio.pause(); fallback(); } }, START_TIMEOUT_MS + 2000);
    } catch {
      fallback();
    }
  });
}

/**
 * Play a lesson clip — the recording when the manifest has one, else the synthesiser — and
 * resolve once sound has started (or why not). `slow` plays at a beginner pace.
 */
export function playChecked(lektionId, key, text, { rate = 0.92, slow = false, deviceVoice = true, onTime } = {}) {
  const speechRate = slow ? 0.75 : rate;
  const url = audioFor(lektionId, key, text);
  if (url) return playRecordingChecked(url, text, { rate: paceFor(lektionId, key, text, slow), speechRate, deviceVoice, onTime });
  return speakGermanChecked(text, { rate: speechRate });
}

/**
 * The lines of a conversation as one sound: it starts with the first line and ends with the last. `onLine(index)` names
 * the line that is heard, and null when it is over. Recordings only: one device voice for two people is no conversation.
 */
export async function playLinesChecked(lektionId, lines, onLine, { slow = false, onTime } = {}) {
  const say = (line) => {
    onLine?.(line.index);
    return playChecked(lektionId, `line-${line.index}`, line.de, { deviceVoice: false, slow, onTime });
  };
  const first = await say(lines[0]);
  const rest = async () => {
    let result = first;
    for (const line of lines.slice(1)) {
      const how = await result.ended;
      if (how !== true) return how;
      result = await say(line);
      if (!result.ok) return result.reason === 'cancelled' ? false : 'broken';
    }
    return result.ended;
  };
  if (!first.ok) { onLine?.(null); return first; }
  return started('recording', rest().finally(() => onLine?.(null)));
}

// ---------------------------------------------------------------------------
// OUTSIDE THE LESSONS (word cards, the trainer, sentence cards, the dashboard's situations) nobody knows a Lektion, only
// the words on the screen. When a Lektion of A1 has a recording of exactly these words, it is played there too.
let byWords = null;
export function recordingOf(text) {
  if (!text) return null;
  if (!byWords) {
    byWords = new Map();
    for (const { lektionen } of Object.values(MANIFESTS)) {
      for (const clips of Object.values(lektionen)) {
        for (const [key, clip] of Object.entries(clips)) if (key.startsWith('t-') && !byWords.has(key)) byWords.set(key, clip);
      }
    }
  }
  return byWords.get(textKey(text)) || null;
}

/** A text outside the lessons: the course's recording of these words, else its own (`url`), else the browser's voice. */
export async function playWord(url, text, options) {
  const clip = recordingOf(text);
  if (clip) {
    const result = await playRecordingChecked(clip.url, text, { rate: clip.rate, deviceVoice: !url });
    if (!url || result.ok || result.reason !== 'error') return result;
  }
  return url ? playRecordingChecked(url, text) : speakGermanChecked(text, options);
}
