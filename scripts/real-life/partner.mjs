// The speaking partner's REAL voice and ears, once, with the very code the website uses
// (netlify/functions/_shared/voiceProviders.mjs). Run with Node; only --live sends anything
// or can cost money. The sentences are always this fixed list, never a learner's words.
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AZURE_TEACHER_VOICE, GOOGLE_TEACHER_VOICE, azureReady, googleReady, speak, transcribeAudio } from '../../netlify/functions/_shared/voiceProviders.mjs';
import { alignTranscript } from '../../netlify/functions/_shared/readaloud.mjs';

export const SENTENCES = [
  ['A1.1', 'Guten Tag! Was möchten Sie trinken?'],
  ['A1.1', 'Das macht drei Euro fünfzig. Möchten Sie eine Tüte?'],
  ['A1.2', 'Um wie viel Uhr stehen Sie am Sonntag auf?'],
  ['A2.1', 'Oh, das tut mir leid. Seit wann ist die Heizung denn kaputt?'],
  ['A2.2', 'Sie können den Antrag bis zum 15. März abgeben. Haben Sie schon alle Unterlagen?'],
  ['B1.1', 'Interessant! Und warum haben Sie sich für diesen Beruf entschieden?'],
  ['B1.2', 'Das verstehe ich gut. Was würden Sie an meiner Stelle tun?'],
  ['B2.1', 'Da bin ich anderer Meinung. Könnten Sie das an einem Beispiel erklären?'],
  ['B2.2', 'Einigen wir uns darauf: Sie übernehmen die Präsentation, und ich kümmere mich um die Zahlen.'],
  ['placement', 'Erzählen Sie mir bitte: Was haben Sie letztes Wochenende gemacht?'],
];
const EARS = ['gpt-4o-mini-transcribe', 'gpt-transcribe'];
/** Who can speak, and how to ask only them: no stand-in may answer for the voice under test. */
const VOICES = {
  Google: { voice: GOOGLE_TEACHER_VOICE, ready: googleReady, without: { AZURE_SPEECH_KEY: '', OPENAI_API_KEY: '' } },
  Microsoft: { voice: AZURE_TEACHER_VOICE, ready: azureReady, without: { GOOGLE_TTS_API_KEY: '', GOOGLE_TTS_PRIVATE_KEY: '', OPENAI_API_KEY: '' } },
};
const characters = SENTENCES.reduce((n, [, text]) => n + text.length, 0);
/** Google's list price without its free monthly million; OpenAI's for one minute of listening per model and voice. Microsoft's free tier (F0) charges nothing. */
export const PLAN = { sentences: SENTENCES.length, characters, googleAtMostUSD: Number((characters * 30 / 1_000_000).toFixed(3)), openaiAtMostUSD: 0.02 };

const middle = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
const escape = (text) => String(text).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

export async function testPartner(args = [], given = process.env, log = () => {}) {
  if (args.length && (args.length !== 1 || args[0] !== '--live')) throw new Error('Usage: node scripts/real-life/partner.mjs [--live]');
  const env = { ...given };
  if (env.GOOGLE_TTS_KEY_FILE) {
    let account = null; // (Node repeats the beginning of a file it cannot read as JSON, and that may be a key.)
    try { account = JSON.parse(readFileSync(env.GOOGLE_TTS_KEY_FILE, 'utf8')); } catch { /* said below */ }
    if (!account?.client_email || !account.private_key) throw new Error('GOOGLE_TTS_KEY_FILE is not the key file of a Google service account (a JSON file with client_email and private_key).');
    Object.assign(env, { GOOGLE_TTS_CLIENT_EMAIL: account.client_email, GOOGLE_TTS_PRIVATE_KEY: account.private_key });
  }
  const ready = { google: googleReady(env), microsoft: azureReady(env), openai: !!env.OPENAI_API_KEY };
  if (!args.length) return { mode: 'offline: nothing was sent', ready, ...PLAN };
  const speakers = Object.entries(VOICES).filter(([, v]) => v.ready(env));
  if (!speakers.length) throw new Error('No voice is set up. Google: GOOGLE_TTS_KEY_FILE, or GOOGLE_TTS_CLIENT_EMAIL and GOOGLE_TTS_PRIVATE_KEY, or GOOGLE_TTS_API_KEY. Microsoft: AZURE_SPEECH_KEY and AZURE_SPEECH_REGION.');

  // Whatever a provider answers, no key ends up on the screen or in the report.
  const secrets = [env.GOOGLE_TTS_API_KEY, env.GOOGLE_TTS_PRIVATE_KEY, env.AZURE_SPEECH_KEY, env.OPENAI_API_KEY].filter(Boolean);
  const clean = (text) => secrets.reduce((t, s) => t.replaceAll(s, '…'), String(text)).replace(/sk-[\w*-]+/g, '…').slice(0, 300);
  const took = async (work) => { const from = performance.now(); try { return { value: await work(), ms: Math.round(performance.now() - from) }; } catch (error) { return { error: clean(error.detail || error.message), ms: Math.round(performance.now() - from) }; } };

  const base = resolve(env.DM_OUT || fileURLToPath(new URL('../../.cache/real-life/', import.meta.url)));
  await mkdir(base, { recursive: true });
  const directory = await mkdtemp(resolve(base, 'partner-'));
  const save = (file, data) => writeFile(resolve(directory, file), data, { flag: 'wx', mode: 0o600 });

  const rows = [];
  for (const [who, { without }] of speakers) {
    for (const [i, [level, text]] of SENTENCES.entries()) {
      // (`now`: after a failure the module leaves a voice alone for half a minute.)
      const voice = await took(() => speak({ text, level, now: Date.now() + i * 60_000, env: { ...env, ...without } }));
      log(`${who.padEnd(10)}${level.padEnd(9)} voice ${voice.error ? `FAILED: ${voice.error}` : `${voice.ms} ms`}`);
      const row = { who, level, text, voice, ears: {}, clip: voice.error ? null : `${who.toLowerCase()}-${i + 1}.mp3` };
      rows.push(row);
      if (voice.error) { if (!i) break; continue; } // the first sentence already fails: a setting is wrong
      await save(row.clip, Buffer.from(voice.value.audio, 'base64'));
      if (!ready.openai) continue;
      for (const model of EARS) {
        // One model per call: the other one may not answer for it either.
        const heard = await took(() => transcribeAudio({ audioBase64: voice.value.audio, mimeType: 'audio/mpeg', env, models: [model] }));
        row.ears[model] = { ...heard, right: heard.error ? 0 : Math.round(alignTranscript(text, heard.value).pct * 100) };
        log(`${''.padEnd(19)} ${model}: ${heard.error ? `FAILED: ${heard.error}` : `${row.ears[model].right} % of the words, ${heard.ms} ms`}`);
      }
    }
  }

  const spoken = rows.filter((r) => !r.voice.error);
  const times = (list) => ({ middleMs: list.length ? middle(list) : null, slowestMs: list.length ? Math.max(...list) : null });
  const summary = {
    voices: Object.fromEntries(speakers.map(([who, { voice }]) => { const own = spoken.filter((r) => r.who === who); return [who, { name: voice, spoken: `${own.length} of ${SENTENCES.length}`, ...times(own.map((r) => r.voice.ms)) }]; })),
    ears: !ready.openai ? 'not tested' : Object.fromEntries(EARS.map((model) => { const heard = spoken.map((r) => r.ears[model]); const good = heard.filter((h) => !h.error); return [model, { answered: `${good.length} of ${heard.length}`, wordsRight: good.length ? Math.round(good.reduce((n, h) => n + h.right, 0) / good.length) : 0, middleMs: times(good.map((h) => h.ms)).middleMs }]; })),
  };
  await save('result.json', JSON.stringify({ made: new Date().toISOString(), summary, rows: rows.map(({ voice, ...r }) => ({ ...r, voice: { ms: voice.ms, error: voice.error } })) }, null, 2));
  await save('Result.html', `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>AI partner: real provider test</title>
<style>body{font:16px/1.5 system-ui;max-width:46rem;margin:2rem auto;padding:0 1rem;color:#17312e}article{border-top:1px solid #cfdcd9;padding:1rem 0}audio{width:100%}small{color:#4c625f}</style>
<h1>AI partner: real provider test</h1><p>Real answers from ${speakers.map(([who]) => who).join(' and ')}${ready.openai ? ' and OpenAI' : ''}, made with the website's own code. The transcription heard these computer-spoken sentences, not learners.</p><pre>${escape(JSON.stringify(summary, null, 2))}</pre>
${SENTENCES.map(([level, text]) => `<article><b lang="de">${escape(text)}</b> <small>${level}</small>${rows.filter((r) => r.text === text).map((r) => (r.voice.error ? `<p>${r.who}: no sound, ${escape(r.voice.error)}</p>` : `<p>${r.who}</p><audio controls src="${r.clip}"></audio><small>voice ${r.voice.ms} ms${Object.entries(r.ears).map(([m, h]) => `<br>${m}: ${h.error ? escape(h.error) : `„${escape(h.value)}“, ${h.right} %, ${h.ms} ms`}`).join('')}</small>`)).join('')}</article>`).join('\n')}</html>`);
  return { mode: 'live: real providers', directory, summary };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    console.log(JSON.stringify(await testPartner(process.argv.slice(2), process.env, console.log), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
