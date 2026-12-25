#!/usr/bin/env node
// Recorded course audio (plan P1, docs/course-standard-2026-09-12.md §3).
//
// Renders every spoken line of a course curriculum with Azure AI Speech
// (Neural TTS), uploads the MP3s to Supabase Storage (public `audio` bucket)
// and writes a COMMITTED manifest the SPA reads at build time:
//
//   dialog.lines[i].de   → audio/course/<level>/<lektionId>/line-<i>.mp3
//   pretest.model        → audio/course/<level>/<lektionId>/pretest.mp3
//   phonetik.items[i]    → audio/course/<level>/<lektionId>/phonetik-<i>.mp3
//   wortfeld (wordId null) → audio/course/<level>/words/<slug>.mp3
//                            + public.words.audio_url on the seeded row
//
//   manifest: src/data/curricula/<level>.audio.js
//             { level, generatedAt, voices, lektionen: { [id]: { [key]: {url, sha1, voice} } } }
//
// A checkpoint with a listening bank (A1.1: src/data/curricula/a11.hoeren.js) speaks new sentences: its
// dictations, heard texts and read-aloud models are planned under the checkpoint's own id, found by their
// words (`a1.1-cp1` / `t-<hash>`, planCheckpoint below). A checkpoint without one dictates dialogue lines,
// which the `line-<i>` keys cover.
//
// ONE VOICE PER CHARACTER (SPEAKER_VOICES), so every dialogue is audibly two
// people. It used to be two voices — every woman Katja, every man Conrad — and
// four of the twelve dialogues (L1, L3, L8, L12: two women each) would have been
// one voice talking to itself (2026-10-15, before the first run). Rate -10 % like
// scripts/generate-example-audio.mjs — a touch slower than default for A1 ears.
// The live speaking teacher keeps OpenAI TTS; that split is accepted
// (see the header of generate-example-audio.mjs).
//
// IDEMPOTENT. Every manifest entry carries the sha1 of the text that was
// rendered: a re-run skips a line whose sha1 is unchanged and re-renders only
// what the curriculum changed. Seeded words are skipped once their row has an
// audio_url. So this can be interrupted and re-run at any time.
//
// Usage (needs network + secrets — the owner runs it locally, see
// docs/owner-prompts.md, "Run the A1.1 course audio"):
//
//   node scripts/generate-course-audio.mjs a1.1 --dry     # plan + counts + cost, no calls
//   AZURE_SPEECH_KEY=... AZURE_SPEECH_REGION=westeurope \
//   SUPABASE_URL=https://<project>.supabase.co \
//   SUPABASE_SERVICE_ROLE_KEY=... \
//   node scripts/generate-course-audio.mjs a1.1
//
// Afterwards commit src/data/curricula/a11.audio.js and run
// `node scripts/sync-curricula.mjs` so the Astro twin matches (check:duplicates).
//
// This module is importable WITHOUT any env var: everything that reads
// process.env lives inside main(), so tests/course-audio.test.mjs can import
// planRenders() and the pure helpers.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
// The lesson-engine agent owns PhonetikStage.jsx's runtime play button, which
// needs this same normalisation (`speech.js`'s `playChecked(lektionId,
// 'phonetik-<i>', speechText)`). Moved there so both call sites share one
// implementation; re-exported here so this script (and its `--dry` planner)
// and tests/course-audio.test.mjs, which imports it FROM this module, keep
// working unchanged.
import { phonetikSpeechText, textKey } from '../src/lib/lesson/speech.js';
// The guided Lektion's own builders, so the plan says exactly what the player will ask for.
import { buildSoundItems, nounsOf } from '../src/lib/lesson/guidedSound.js';
import { CURRICULUM_A11 } from '../src/data/curricula/a11.js';
import { seriesText } from '../src/lib/lesson/guidedRead.js';
import { checkTurns, modelAnswer, ownAnswer } from '../src/lib/lesson/finalCheck.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// ── constants ───────────────────────────────────────────────────────────────

// Voice names as Microsoft lists them for de-DE (learn.microsoft.com, Speech language support,
// checked 2026-10-15); tests/course-audio.test.mjs holds that list and fails on any other name.
export const VOICE_FEMALE = 'de-DE-KatjaNeural';
export const VOICE_MALE = 'de-DE-ConradNeural';
/** Narration voice for anything that is not a dialogue turn (pretest, Phonetik): Ana's. */
export const VOICE_DEFAULT = VOICE_FEMALE;
export const RATE = '-10%';
export const OUTPUT_FORMAT = 'audio-24khz-96kbitrate-mono-mp3';
export const BUCKET = 'audio';
/** Azure Neural TTS list price, US$ per 1M characters (2026-09) — cost estimate only. */
export const USD_PER_MILLION_CHARS = 16;

/**
 * Every speaker name used in src/data/curricula/a11.js, each with a voice of its own: Ana, Lena and
 * the two Frauen female, Tim, Paul and the two Herren male. Ana and Tim keep Katja and Conrad (they
 * speak the most lines). An unknown name falls back to VOICE_DEFAULT rather than failing the run —
 * a wrong-gendered line is a content bug, a crashed run is a blocked owner.
 */
export const SPEAKER_VOICES = {
  'Ana': VOICE_FEMALE,
  'Lena': 'de-DE-LouisaNeural',
  'Frau Kaya': 'de-DE-TanjaNeural',
  'Frau Wolf': 'de-DE-ElkeNeural',
  'Tim': VOICE_MALE,
  'Paul': 'de-DE-KillianNeural',
  'Herr Weber': 'de-DE-KlausNeural',
  'Herr Schmidt': 'de-DE-RalfNeural',
};

// ── pure helpers (unit-tested) ──────────────────────────────────────────────

export const sha1 = (text) => createHash('sha1').update(String(text), 'utf8').digest('hex');

export function voiceForSpeaker(speaker) {
  const name = String(speaker || '').trim();
  return SPEAKER_VOICES[name] || VOICE_DEFAULT;
}

export { phonetikSpeechText };

/**
 * What to say for a Wortfeld entry. `de` already carries the article
 * ("der Buchstabe"), which is exactly what a learner must hear. The only
 * rewrite is the two collective entries whose dash would be read as a dash:
 * "die Zahlen 0–10" → "die Zahlen 0 bis 10".
 */
export const wordSpeechText = (entry) =>
  String((entry && entry.de) || (entry && entry.word) || '')
    .replace(/(\d)\s*[–—-]\s*(\d)/g, '$1 bis $2')
    .trim();

/** Storage-safe slug for a word file name: ä→ae, ß→ss, everything else → '-'. */
export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * planRenders(curriculum) → [{ kind, lektionId, lektionNr, key, text, display,
 *                              voice, path, german }]
 *
 * The complete, deterministic list of everything this level needs rendered —
 * the single source both the run and tests/course-audio.test.mjs read, so the
 * test cannot drift from what the owner's run will actually do.
 *
 * kinds: 'line' (dialogue turn, covers the checkpoint dictation too),
 * 'pretest' (the model answer), 'phonetik' (one drill item), 'word' (a Wortfeld
 * entry the `words` table does not carry yet — wordId null), and for a guided
 * Lektion 'say' and 'alias' (planGuided below).
 */
export function planRenders(curriculum) {
  const level = String((curriculum && curriculum.level) || '').toLowerCase();
  const out = [];
  const seenWords = new Set();

  for (const lektion of (curriculum && curriculum.lektionen) || []) {
    const lektionId = lektion.id;
    const base = `course/${level}/${lektionId}`;

    (lektion.dialog?.lines || []).forEach((line, i) => {
      if (!line?.de) return;
      out.push({
        kind: 'line',
        lektionId,
        lektionNr: lektion.nr,
        key: `line-${i}`,
        text: line.de,
        display: line.de,
        voice: voiceForSpeaker(line.speaker),
        path: `${base}/line-${i}.mp3`,
      });
    });

    if (lektion.pretest?.model) {
      out.push({
        kind: 'pretest',
        lektionId,
        lektionNr: lektion.nr,
        key: 'pretest',
        text: lektion.pretest.model,
        display: lektion.pretest.model,
        voice: VOICE_DEFAULT,
        path: `${base}/pretest.mp3`,
      });
    }

    (lektion.phonetik?.items || []).forEach((item, i) => {
      const text = phonetikSpeechText(item);
      if (!text) return;
      out.push({
        kind: 'phonetik',
        lektionId,
        lektionNr: lektion.nr,
        key: `phonetik-${i}`,
        text,
        display: item,
        voice: VOICE_DEFAULT,
        path: `${base}/phonetik-${i}.mp3`,
      });
    });

    out.push(...planGuided(curriculum, lektion, out.filter((e) => e.lektionId === lektionId), base));

    for (const entry of lektion.wortfeld || []) {
      if (entry.wordId) continue; // the row exists and generate-example-audio.mjs owns its audio
      const german = (entry.word || entry.de || '').trim();
      const slug = slugify(german);
      if (!slug || seenWords.has(slug)) continue;
      seenWords.add(slug);
      out.push({
        kind: 'word',
        lektionId: null,
        lektionNr: lektion.nr,
        key: `word-${slug}`,
        text: wordSpeechText(entry),
        display: entry.de || german,
        german,
        voice: VOICE_DEFAULT,
        path: `course/${level}/words/${slug}.mp3`,
      });
    }
  }

  for (const checkpoint of (curriculum && curriculum.checkpoints) || []) out.push(...planCheckpoint(level, checkpoint));
  return out;
}

/** What a checkpoint's own papers say (authoredHoeren, authoredSprechen): a heard text in its speaker's voice. */
export function planCheckpoint(level, checkpoint) {
  const spoken = (checkpoint.hoeren?.papers || []).flatMap((paper) => [
    ...paper.say.map((u) => [u.de, VOICE_DEFAULT]),
    ...paper.hear.map((u) => [u.text, u.voice === 'm' ? VOICE_MALE : VOICE_FEMALE]),
    ...paper.read.map((u) => [u.de, VOICE_DEFAULT]),
  ]);
  return spoken.map(([text, voice]) => ({
    kind: 'say', lektionId: checkpoint.id, lektionNr: checkpoint.afterLektion, key: textKey(text), text, display: text, voice,
    path: `course/${level}/${checkpoint.id}/${textKey(text)}.mp3`,
  }));
}

/** Slower than RATE: a number or a time the learner writes down, and a name spelled letter by letter. */
export const RATE_LISTEN = '-20%';
export const RATE_SPELL = '-30%';

/**
 * What a guided Lektion speaks beyond its dialogue lines: the sound step's models, and the final
 * check's cues, heard numbers and times, spelled names and model answers, for EVERY sitting (a retake
 * takes each turn's next variant). These lines have no fixed place, so the player finds them by the
 * words they say (speech.js `textKey`); the manifest key is `t-<hash>`.
 *
 *   'say'    a text nothing above renders: one clip, at `<base>/t-<hash>.mp3`.
 *   'alias'  a text an earlier clip of this Lektion already says (the scene's and the fluency round's
 *            "say it" line IS a dialogue line): no render, the manifest entry repeats that clip.
 *
 * A line with the learner's own name in it is never recorded: its text is not known here.
 */
export function planGuided(curriculum, lektion, planned, base) {
  const guided = lektion.guided;
  if (lektion.flow !== 'guided' || !guided) return [];
  const out = [];
  const byText = new Map(planned.map((e) => [e.text, e]));
  const keys = new Set();
  const say = (text, voice, rate) => {
    const spoken = String(text || '').trim();
    const key = textKey(spoken);
    if (!spoken || spoken.includes('…') || keys.has(key)) return;
    keys.add(key);
    const source = byText.get(spoken);
    const common = { lektionId: lektion.id, lektionNr: lektion.nr, key, text: spoken, display: spoken };
    if (source) out.push({ ...common, kind: 'alias', aliasOf: source.key, voice: source.voice, path: source.path });
    else {
      const entry = { ...common, kind: 'say', voice, path: `${base}/${key}.mp3`, ...(rate ? { rate } : {}) };
      out.push(entry);
      byText.set(spoken, entry);
    }
  };

  for (const chunk of guided.chunks || []) say(lektion.dialog?.lines?.[chunk.say?.line]?.de, VOICE_DEFAULT);
  // The nouns buildGuided.js reads, A1.1 included: with fewer, „den Kuchen“ was planned as „den kuchen“ and never found.
  for (const item of buildSoundItems(lektion, nounsOf([...CURRICULUM_A11.lektionen, ...(curriculum.lektionen || [lektion])]))) say(item.text, VOICE_DEFAULT);
  if (guided.read?.series) say(seriesText(guided.read.series), VOICE_DEFAULT);

  const check = guided.check;
  if (check) {
    const partner = voiceForSpeaker(check.partner);
    const sittings = Math.max(1, ...(check.turns || []).map((t) => Math.max(t.variants?.length || 1, t.spell?.length || 1)));
    for (let retake = 0; retake < sittings; retake += 1) {
      for (const turn of checkTurns(check, retake)) {
        if (turn.cue?.de) say(turn.cue.de, partner);
        if (turn.listen) say(turn.spoken, partner, RATE_LISTEN);
        if (turn.spell) say(turn.spoken, VOICE_DEFAULT, RATE_SPELL);
        // CheckStage plays the model answer after a miss under exactly this condition.
        if ((turn.example || !ownAnswer(turn)) && !turn.listen) say(modelAnswer(turn), VOICE_DEFAULT);
      }
    }
  }
  return out;
}

/** US cents the whole plan would cost at Azure's neural list price (an alias is no render). */
export const estimateCents = (entries) =>
  Math.round(entries.filter((e) => e.kind !== 'alias').reduce((n, e) => n + e.text.length, 0) * (USD_PER_MILLION_CHARS / 1e6) * 100 * 100) / 100;

/**
 * After the renders, make the manifest say what the plan says and nothing else. Mutates `lektionen`.
 *
 * - A key that repeats a clip ('alias') gets that clip's entry, when the clip is there and was rendered
 *   from these words; else the key stays out (the render failed: the player uses the computer voice).
 * - A key the plan no longer names is a clip no screen can ask for: a `t-` key of a sentence that was
 *   rewritten, a `line-` key past the end of a shortened dialogue. It leaves the manifest (the file
 *   stays in storage), so the manifest never claims a recording of words the course no longer says.
 *
 * → the number of keys dropped.
 */
export function settleManifest(lektionen, entries) {
  for (const entry of entries.filter((e) => e.kind === 'alias')) {
    const clips = lektionen[entry.lektionId];
    const source = clips?.[entry.aliasOf];
    if (source && source.sha1 === sha1(entry.text)) clips[entry.key] = { ...source };
    else if (clips) delete clips[entry.key];
  }
  const planned = new Set(entries.filter((e) => e.lektionId).map((e) => `${e.lektionId}|${e.key}`));
  let dropped = 0;
  for (const [lektionId, clips] of Object.entries(lektionen)) {
    for (const key of Object.keys(clips)) if (!planned.has(`${lektionId}|${key}`)) { delete clips[key]; dropped += 1; }
    if (!Object.keys(clips).length) delete lektionen[lektionId];
  }
  return dropped;
}

/** Serialise the manifest module exactly as it is committed. */
export function renderManifest({ level, generatedAt, voices, lektionen }) {
  const ids = Object.keys(lektionen).sort();
  const body = ids.map((id) => {
    const keys = Object.keys(lektionen[id]).sort();
    const inner = keys
      .map((k) => `      ${JSON.stringify(k)}: ${JSON.stringify(lektionen[id][k])},`)
      .join('\n');
    return `    ${JSON.stringify(id)}: {\n${inner}\n    },`;
  }).join('\n');

  return `// GENERATED by scripts/generate-course-audio.mjs — do not hand-edit.
// Recorded course audio for ${level.toUpperCase()}: public URLs in Supabase Storage (bucket
// \`audio\`, course/${level}/<lektion>/<key>.mp3) keyed by lektion id and key
// (\`line-<i>\`, \`pretest\`, \`phonetik-<i>\`, checkpoint \`cp<n>-<key>\`), with the
// sha1 of the text that was rendered so a re-run only re-renders changed lines.
export default {
  level: ${JSON.stringify(level)},
  generatedAt: ${generatedAt ? JSON.stringify(generatedAt) : 'null'},
  voices: ${JSON.stringify(voices)},
  lektionen: {${body ? `\n${body}\n  ` : ''}},
};
`;
}

/** Where the manifest for a level lives: a1.1 → src/data/curricula/a11.audio.js */
/** This script only continues its own work: a list with another service's voices (Google Chirp 3 HD, 2026-12) is finished. */
export const mayRender = (manifest) =>
  Object.values(manifest?.lektionen || {}).every((clips) => Object.values(clips).every(({ voice }) => /Neural$/.test(voice)));

export const manifestPathFor = (level) =>
  join(ROOT, 'src/data/curricula', `${String(level).replace(/\./g, '')}.audio.js`);

/** Which curriculum module a level maps to (same flattening as the manifest). */
export const curriculumModuleFor = (level) =>
  join(ROOT, 'src/data/curricula', `${String(level).replace(/\./g, '')}.js`);

// ── the run ─────────────────────────────────────────────────────────────────

const escapeXml = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

export const ssml = (text, voice, rate = RATE) =>
  `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="de-DE">` +
  `<voice name="${voice}"><prosody rate="${rate}">${escapeXml(text)}</prosody></voice></speak>`;

async function main() {
  const args = process.argv.slice(2);
  const dry = args.includes('--dry') || args.includes('--dry-run');
  const level = (args.find((a) => !a.startsWith('--')) || 'a1.1').toLowerCase();

  const { CURRICULA, curriculumFor } = await import(pathToFileURL(join(ROOT, 'src/data/curricula/index.js')).href);
  const curriculum = curriculumFor(level);
  if (!curriculum) {
    console.error(`Unknown level "${level}". Known: ${Object.keys(CURRICULA || {}).join(', ')}`);
    process.exit(1);
  }

  const entries = planRenders(curriculum);
  const lines = entries.filter((e) => e.kind === 'line').length;
  const pretests = entries.filter((e) => e.kind === 'pretest').length;
  const phonetik = entries.filter((e) => e.kind === 'phonetik').length;
  const words = entries.filter((e) => e.kind === 'word').length;
  const says = entries.filter((e) => e.kind === 'say').length;
  const aliases = entries.filter((e) => e.kind === 'alias').length;
  const chars = entries.filter((e) => e.kind !== 'alias').reduce((n, e) => n + e.text.length, 0);
  const cents = estimateCents(entries);

  console.log(`${level}: ${entries.length - aliases} clips — ${lines} dialogue lines, ${pretests} pretest models, ${phonetik} Phonetik items, ${words} Wortfeld words, ${says} guided and checkpoint lines (sound models, final-check cues and answers, the checkpoints' own texts); ${aliases} more keys reuse a clip`);
  console.log(`${level}: ${chars} characters ≈ ${cents} US cents at $${USD_PER_MILLION_CHARS}/1M`);

  // The previous manifest is the skip ledger: same sha1 → the MP3 is already up.
  const manifestPath = manifestPathFor(level);
  let previous = { lektionen: {} };
  try {
    previous = (await import(`${pathToFileURL(manifestPath).href}?t=${Date.now()}`)).default || previous;
  } catch {
    /* first run — no manifest yet */
  }

  if (dry) {
    for (const e of entries.slice(0, 8)) {
      console.log(`  ${e.path}  [${e.voice.replace('de-DE-', '').replace('Neural', '')}]  ${JSON.stringify(e.text).slice(0, 70)}`);
    }
    if (entries.length > 8) console.log(`  … ${entries.length - 8} more`);
    const already = entries.filter((e) => e.kind !== 'alias' && e.lektionId && previous.lektionen?.[e.lektionId]?.[e.key]?.sha1 === sha1(e.text)).length;
    console.log(`Dry run: nothing called, nothing written. ${already} clip(s) already in the manifest with an unchanged text.`);
    console.log(`Summary (dry): rendered 0 / skipped ${already} / failed 0 / ≈ ${cents} cents if all ${entries.length - aliases} are rendered.`);
    return;
  }

  if (!mayRender(previous)) {
    console.error(`${level} already has its recordings, made with another speech service and connected by scripts/connect-course-audio.mjs.`);
    console.error('This run would mix Azure voices into them and drop the recorded words. Nothing was called, nothing was written.');
    process.exit(1);
  }

  const azureKey = process.env.AZURE_SPEECH_KEY;
  const azureRegion = process.env.AZURE_SPEECH_REGION;
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!azureKey || !azureRegion || !supabaseUrl || !serviceKey) {
    console.error('Required env: AZURE_SPEECH_KEY, AZURE_SPEECH_REGION, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY');
    console.error('(--dry needs none of them.)');
    process.exit(1);
  }

  const { createClient } = await import('@supabase/supabase-js');
  const supabase = createClient(supabaseUrl, serviceKey);
  const TTS_URL = `https://${azureRegion}.tts.speech.microsoft.com/cognitiveservices/v1`;

  const synthesize = async (text, voice, rate) => {
    const res = await fetch(TTS_URL, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': azureKey,
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': OUTPUT_FORMAT,
        'User-Agent': 'deutsch-meister-course-audio',
      },
      body: ssml(text, voice, rate),
    });
    if (!res.ok) throw new Error(`TTS ${res.status}: ${(await res.text()).slice(0, 200)}`);
    return Buffer.from(await res.arrayBuffer());
  };

  const lektionen = JSON.parse(JSON.stringify(previous.lektionen || {}));
  const voices = {};
  let rendered = 0;
  let skipped = 0;
  let failed = 0;
  let renderedChars = 0;

  for (const entry of entries) {
    const hash = sha1(entry.text);
    if (entry.kind === 'alias') continue; // no render: settleManifest gives the key its clip
    voices[entry.voice] = (voices[entry.voice] || 0) + 1;

    if (entry.lektionId) {
      const known = lektionen[entry.lektionId]?.[entry.key];
      if (known && known.sha1 === hash && known.url) { skipped += 1; continue; }
    }

    try {
      if (entry.kind === 'word') {
        // Words carry their audio on the row, not in the manifest: skip when the
        // seeded row (migrations/2026-09-13-a1-1-course-words.sql) already has one.
        const { data: row, error: selErr } = await supabase
          .from('words')
          .select('id, audio_url')
          .eq('german', entry.german)
          .eq('level', level)
          .limit(1)
          .maybeSingle();
        if (selErr) throw selErr;
        if (!row) throw new Error(`no words row for "${entry.german}" at ${level} — apply migrations/2026-09-13-a1-1-course-words.sql first`);
        if (row.audio_url) { skipped += 1; continue; }

        const mp3 = await synthesize(entry.text, entry.voice);
        const { error: upErr } = await supabase.storage.from(BUCKET).upload(entry.path, mp3, { contentType: 'audio/mpeg', upsert: true });
        if (upErr) throw upErr;
        const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(entry.path);
        const { error: dbErr } = await supabase.from('words').update({ audio_url: pub.publicUrl }).eq('id', row.id);
        if (dbErr) throw dbErr;
      } else {
        const mp3 = await synthesize(entry.text, entry.voice, entry.rate);
        const { error: upErr } = await supabase.storage.from(BUCKET).upload(entry.path, mp3, { contentType: 'audio/mpeg', upsert: true });
        if (upErr) throw upErr;
        const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(entry.path);
        lektionen[entry.lektionId] = lektionen[entry.lektionId] || {};
        lektionen[entry.lektionId][entry.key] = { url: pub.publicUrl, sha1: hash, voice: entry.voice };
      }
      rendered += 1;
      renderedChars += entry.text.length;
      if (rendered % 25 === 0) console.log(`  ${rendered} rendered …`);
      await new Promise((r) => setTimeout(r, 150)); // stay far below the 20 req/s free-tier ceiling
    } catch (err) {
      failed += 1;
      console.error(`FAILED ${entry.path}: ${err.message}`);
      if (failed > 10) { console.error('Too many failures — stopping. Re-run to resume.'); break; }
    }
  }

  const dropped = settleManifest(lektionen, entries);
  if (dropped) console.log(`Dropped ${dropped} manifest key(s) the course no longer asks for.`);

  writeFileSync(
    manifestPath,
    renderManifest({ level, generatedAt: new Date().toISOString(), voices, lektionen }),
    'utf8',
  );
  console.log(`Wrote ${manifestPath.replace(`${ROOT}/`, '')}`);

  const spentCents = Math.round(renderedChars * (USD_PER_MILLION_CHARS / 1e6) * 100 * 100) / 100;
  console.log(`Summary: rendered ${rendered} / skipped ${skipped} / failed ${failed} / ≈ ${spentCents} cents (${renderedChars} characters this run).`);
  process.exit(failed > 0 ? 1 : 0);
}

/** Read the committed manifest module as text — used by the test suite. */
export const readManifestSource = (level) => readFileSync(manifestPathFor(level), 'utf8');

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
