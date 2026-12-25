// The voice of the learner's own device, for a text without a recording: which one is chosen (germanVoice.js), and
// what is played outside the lessons (playWord in speech.js).
//
// The Mac list is what Chrome on macOS 27 answered in December 2026 (one novelty voice moved to the front). The lists of iPhone, Android and Windows are written down
// from general knowledge of those systems; they were not read from a device.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { germanVoices } from '../src/lib/lesson/germanVoice.js';
import { textKey } from '../src/lib/lesson/speech.js';
import a11 from '../src/data/curricula/a11.audio.js';
import a12 from '../src/data/curricula/a12.audio.js';
import { stubSpeech, stubPlayer, freshSpeech, settle } from './helpers/sound.mjs';

const voice = (name, lang = 'de-DE', more = {}) => ({ name, lang, localService: true, voiceURI: name, ...more });
const NOVELTIES = ['Eddy', 'Flo', 'Grandma', 'Grandpa', 'Reed', 'Rocko', 'Sandy', 'Shelley'];
const names = (list) => germanVoices(list).map((v) => v.name);

const MAC_CHROME = [voice('Samantha', 'en-US'), ...NOVELTIES.slice(0, 1).map((n) => voice(`${n} (German (Germany))`)), voice('Anna'),
  ...NOVELTIES.slice(1).map((n) => voice(`${n} (German (Germany))`))];
const apple = (name, kind, id = name) => voice(name, 'de-DE', { voiceURI: `com.apple.${kind}.de-DE.${id}` });
const IPHONE = [apple('Eddy (Deutsch (Deutschland))', 'eloquence', 'Eddy'), apple('Oma (Deutsch (Deutschland))', 'eloquence', 'Grandma'),
  apple('Anna', 'voice.compact'), voice('Martin', 'de-DE', { voiceURI: 'com.apple.ttsbundle.siri_Martin_de-DE_compact' }), voice('Samantha', 'en-US')];
const ANDROID = [voice('English United States', 'en_US'), voice('German Germany', 'de_DE'), voice('French France', 'fr_FR')];
const WINDOWS = ['Hedda', 'Katja', 'Stefan'].map((n) => voice(`Microsoft ${n} - German (Germany)`));
const server = (name, lang) => voice(name, lang, { localService: false });
const WINDOWS_CHROME = [...WINDOWS, server('Google Deutsch'), server('Google US English', 'en-US')];
const EDGE = [...WINDOWS, server('Microsoft Ingrid Online (Natural) - German (Austria)', 'de-AT'),
  server('Microsoft Seraphina Multilingual Online (Natural) - German (Germany)'), server('Microsoft Katja Online (Natural) - German (Germany)'),
  server('Microsoft Leni Online (Natural) - German (Switzerland)', 'de-CH'), server('Microsoft Conrad Online (Natural) - German (Germany)')];

test('each kind of device: the best German voice of its list', () => {
  assert.equal(names(MAC_CHROME)[0], 'Anna');
  assert.equal(names([...MAC_CHROME, server('Google Deutsch')])[0], 'Google Deutsch');
  assert.equal(names(IPHONE)[0], 'Martin');
  assert.equal(names(ANDROID)[0], 'German Germany');
  assert.equal(names(WINDOWS_CHROME)[0], 'Google Deutsch');
  assert.equal(names(EDGE)[0], 'Microsoft Katja Online (Natural) - German (Germany)');
  assert.equal(names(WINDOWS)[0], 'Microsoft Hedda - German (Germany)', 'equal voices keep the order of the device');
});

test('a voice the learner has downloaded comes first, whatever the language of the device calls it', () => {
  const downloaded = [apple('Petra (Premium)', 'voice.premium', 'Petra'), apple('Anna (Erweitert)', 'voice.enhanced', 'Anna'), apple('آنا (محسّن)', 'voice.enhanced', 'Anna')];
  for (const better of downloaded) assert.equal(names([...IPHONE, better])[0], better.name);
  assert.deepEqual(names([...IPHONE, ...downloaded]).slice(0, 2), ['Petra (Premium)', 'Anna (Erweitert)']);
});

test('a novelty voice speaks only where the device has no other German one', () => {
  for (const list of [MAC_CHROME, IPHONE]) assert.ok(germanVoices(list).slice(0, list === IPHONE ? 2 : 1).every((v) => !/\(\w+ \(/.test(v.name)));
  const translated = apple('جدّة', 'eloquence', 'Grandma');
  assert.equal(names([translated, voice('Anna')])[0], 'Anna', 'known by its address');
  assert.equal(names([voice('Rocko'), voice('Oma (Deutsch (Deutschland))'), voice('Austria', 'de-AT')])[0], 'Austria', 'even an Austrian voice comes before it');
  assert.deepEqual(names([voice('Rocko (German (Germany))')]), ['Rocko (German (Germany))'], 'better than silence');
});

test('the German of Germany comes before that of Austria and Switzerland, and no other language is taken for German', () => {
  const natural = server('Microsoft Ingrid Online (Natural) - German (Austria)', 'de-AT');
  assert.deepEqual(names([voice('Lux', 'de-LU'), natural, voice('CH', 'de-CH'), voice('Plain', 'de')]), ['Plain', natural.name, 'CH', 'Lux']);
  assert.deepEqual(names([voice('Delaware', 'den-US'), voice('English', 'en-US'), { name: 'no language' }]), []);
  assert.deepEqual([germanVoices(undefined), germanVoices([])], [[], []]);
});

test('one place chooses the voice and one place makes it speak', () => {
  const files = (dir) => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : [p]; });
  const all = files('src').filter((f) => /\.(?:jsx?|mjs)$/.test(f)).map((f) => [f.replaceAll('\\', '/'), readFileSync(f, 'utf8')]);
  const using = (words) => all.filter(([, code]) => words.test(code)).map(([f]) => f);
  assert.deepEqual(using(/new SpeechSynthesisUtterance|speechSynthesis\.speak\(/), ['src/lib/lesson/speech.js']);
  assert.deepEqual(using(/\.getVoices\(/), ['src/lib/lesson/speech.js']);
  assert.deepEqual(using(/germanVoices\(/), ['src/lib/lesson/germanVoice.js', 'src/lib/lesson/speech.js']);
});

const speakWith = async (voices, speaks, run) => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const spoken = stubSpeech({ voices });
    globalThis.window.speechSynthesis.speak = (u) => { spoken.push(u); const how = speaks(u.voice); if (how) setTimeout(() => (how === 'fails' ? u.onerror?.({ error: 'network' }) : u.onstart?.({})), 0); };
    const speech = await freshSpeech();
    const say = async (text) => { const pending = speech.speakGermanChecked(text); for (const ms of [1, 3100, 1, 3100]) { await settle(); mock.timers.tick(ms); } return pending; };
    return await run({ speech, say, by: () => spoken.map((u) => u.voice.name) });
  } finally { mock.timers.reset(); }
};

test('a voice from a server that does not come gives way to the one on the device, and is not waited for again', async () => {
  for (const how of ['fails', null]) {
    await speakWith(WINDOWS_CHROME, (v) => (v.localService ? 'starts' : how), async ({ say, by }) => {
      assert.deepEqual(await say('eins'), { ok: true, source: 'tts' });
      assert.deepEqual(by(), ['Google Deutsch', 'Microsoft Hedda - German (Germany)']);
      assert.deepEqual(await say('zwei'), { ok: true, source: 'tts' });
      assert.deepEqual(by().slice(2), ['Microsoft Hedda - German (Germany)']);
    });
  }
  await speakWith(WINDOWS_CHROME, () => 'fails', async ({ say, by }) => {
    assert.deepEqual(await say('eins'), { ok: false, reason: 'error' });
    assert.equal(by().length, 2, 'no voice speaks: said once, after both were asked');
  });
  await speakWith([server('Google Deutsch')], () => 'fails', async ({ say, by }) => {
    assert.deepEqual([await say('eins'), by()], [{ ok: false, reason: 'error' }, ['Google Deutsch']]);
  });
});

test('another sound taken in the meantime is not talked over by the second voice', async () => {
  await speakWith(WINDOWS_CHROME, (v) => (v.localService ? 'starts' : null), async ({ speech, by }) => {
    stubPlayer();
    const first = speech.speakGermanChecked('eins'); await settle();
    assert.deepEqual(await speech.playRecordingChecked('https://x/b.m4a', 'zwei'), { ok: true, source: 'recording' });
    mock.timers.tick(3100); await settle(); mock.timers.tick(3100); await settle();
    assert.deepEqual([await first, by()], [{ ok: false, reason: 'cancelled' }, ['Google Deutsch']]);
  });
});

// ── outside the lessons ─────────────────────────────────────────────────

const all = [a11, a12].flatMap(({ lektionen }) => Object.values(lektionen)).flatMap((clips) => Object.entries(clips));
const clipOf = (text) => all.find(([key]) => key === textKey(text))?.[1];

test('a word card, the trainer and the dashboard play the recording of exactly the words they show', async () => {
  const spoken = stubSpeech({ voices: [voice('Anna')] }); const { log } = stubPlayer(); const speech = await freshSpeech();
  assert.ok(clipOf('der Termin') && clipOf('Hallo'));
  for (const [url, text] of [['https://x/old.mp3', 'der Termin'], [null, 'Hallo'], ['', '  der   Termin ']]) {
    assert.deepEqual(await speech.playWord(url, text), { ok: true, source: 'recording' });
    assert.equal(log.at(-1), `play ${clipOf(text).url} ×${clipOf(text).rate || 1}`);
  }
  assert.equal(spoken.length, 0);
  for (const other of ['Der Termin', 'Termin', 'der Termin.', 'die Termin', '', null]) assert.equal(speech.recordingOf(other), null, `${other}: other words`);
  assert.deepEqual(await speech.playWord('https://x/old.mp3', 'der Ziegelstein'), { ok: true, source: 'recording' });
  assert.equal(log.at(-1), 'play https://x/old.mp3 ×1', 'a word the course does not say keeps its own recording');
  assert.deepEqual(await speech.playWord(null, 'der Ziegelstein', { rate: 0.85 }), { ok: true, source: 'tts' });
  assert.deepEqual(spoken.map((u) => [u.text, u.rate]), [['der Ziegelstein', 0.85]]);
});

test('a course recording that is not there gives way to the older one of the word, then to the device; a blocked press to neither', async () => {
  const course = clipOf('der Termin').url;
  const run = async (load, url) => { const spoken = stubSpeech({ voices: [voice('Anna')] }); const { log } = stubPlayer(load); const speech = await freshSpeech(); return [await speech.playWord(url, 'der Termin'), log.filter((l) => l.startsWith('play ')), spoken.length]; };
  assert.deepEqual(await run((src) => (src === course ? 'broken' : 'plays'), 'https://x/old.mp3'), [{ ok: true, source: 'recording' }, ['play https://x/old.mp3 ×1'], 0]);
  assert.deepEqual(await run(() => 'broken', 'https://x/old.mp3'), [{ ok: true, source: 'tts' }, [], 1]);
  assert.deepEqual(await run(() => 'broken', null), [{ ok: true, source: 'tts' }, [], 1]);
  for (const url of ['https://x/old.mp3', null]) assert.deepEqual(await run(() => 'needs-tap', url), [{ ok: false, reason: 'did-not-start' }, [], 0]);
});
