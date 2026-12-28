#!/usr/bin/env node
// Connects the finished A1 recordings (Google voices, made once, kept outside this repository) to the lessons.
// Gemini TTS since December 2026, Chirp 3 HD before; a voice keeps the label of the first recordings
// (de-DE-Chirp3-HD-<name>), which names the speaker, not the engine.
// Generates no speech, calls no service and uploads nothing: it matches each text the lessons speak with the
// recording of exactly these words, writes src/data/curricula/<level>.audio.js, and lays the sound files out in a
// folder that can be uploaded as it is.
//
//   node scripts/connect-course-audio.mjs --library <DeutschMeister-Audio> --bank <improved files> \
//     --dialogues <Dialogues/index.json> --repairs <repairs.json> --finals <finals.json> --out <upload folder>
//
// `finals` names the one track per level that the listening part of its final test plays (src/data/courseTests/finalAudio.js).
//
// A file is named after its own content (course/a1/<hash>.m4a). An upload can therefore never replace a file that is
// already in the storage, a changed recording gets a new address, and browsers may keep a file for good.
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { planRenders, settleManifest, sha1, wordSpeechText } from './generate-course-audio.mjs';
import { partnerKey, textKey } from '../src/lib/lesson/speech.js';
import { checkTurns } from '../src/lib/lesson/finalCheck.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const STORAGE = 'https://omqyueddktqeyrrqvnyq.supabase.co/storage/v1/object/public/audio/';
export const LEVELS = { 'a1.1': 'A1.1', 'a1.2': 'A1.2' };
/** The beginner pace of the dialogues, for every sentence: words per minute, never slower than 0.75. */
export const PACE = { 'a1.1': 135, 'a1.2': 145 };

const same = (text) => String(text).normalize('NFC').replace(/\s+/g, ' ').trim();
const loose = (text) => same(text).toLocaleLowerCase('de');

/**
 * What planRenders leaves out: every word of the Wortfeld ("der Buchstabe") and the example a rule's review card
 * says. Both are found by their words, like every text without a fixed place.
 */
export function planMore(curriculum) {
  return curriculum.lektionen.flatMap((lektion) => {
    const at = { lektionId: lektion.id, lektionNr: lektion.nr };
    const example = lektion.notice?.examples?.[0];
    return [
      ...(lektion.wortfeld || []).map((entry) => ({ ...at, kind: 'word', key: textKey(entry.de || entry.word || ''), text: wordSpeechText(entry) })),
      ...(example ? [{ ...at, kind: 'say', key: textKey(example), text: example }] : []),
    ];
  });
}

/**
 * The partner's lines in every final check, for every sitting. The model reader says them too, under `t-<hash>`; a
 * recording in the voice of the person beside the button stands in the library under `p-<hash>` and is used where it exists.
 */
export function planPartners(curriculum) {
  return curriculum.lektionen.flatMap((lektion) => {
    const check = lektion.guided?.check; const lines = new Map();
    const sittings = Math.max(0, ...(check?.turns || []).map((t) => Math.max(t.variants?.length || 1, t.spell?.length || 1)));
    for (let retake = 0; retake < sittings; retake += 1) for (const turn of checkTurns(check, retake)) for (const text of [turn.cue?.de, turn.listen && turn.spoken]) {
      if (text && !text.includes('…')) lines.set(partnerKey(text), { lektionId: lektion.id, lektionNr: lektion.nr, kind: 'check', key: partnerKey(text), text, partner: check.partner });
    }
    return [...lines.values()];
  });
}

/**
 * How fast a clip is played. The same rule the dialogues of the course edition have: a line of four words or more
 * that is quicker than the level's pace is slowed down to it. Spelled names and series keep their own rhythm.
 */
export function paceOf(level, text, seconds) {
  const words = same(text).split(' ').length;
  if (words < 4 || /(^|[\s,])(\p{L}[,-]\s?){2,}\p{L}\b/u.test(text) || /^(\p{L}+, ){4,}/u.test(text)) return 1;
  return Math.round(Math.max(0.75, Math.min(1, PACE[level] / ((words * 60) / seconds))) * 100) / 100;
}

/** Which recording says this text: at this very place, else in this Lektion, else anywhere in the level. The partner of a final check only at its place. */
export function finder(library) {
  const place = new Map(); const near = new Map(); const level = new Map();
  for (const source of library.sources) {
    const clip = library.clips[source.id];
    if (!clip) continue;
    const row = { text: source.text, speaker: source.speaker, voice: source.voice, clip };
    if (source.src !== 'word') place.set(source.src, row);
    const unit = source.src === 'word' ? 'word' : source.src.split('/')[0];
    for (const say of [same, loose]) {
      const key = `${unit}|${say(source.text)}`;
      if (!near.has(key)) near.set(key, row);
      if (unit !== 'word' && !level.has(say(source.text))) level.set(say(source.text), row);
    }
  }
  return (entry) => {
    if (entry.kind === 'word') {
      const row = near.get(`word|${same(entry.text)}`);
      return row ? { row, how: 'word' } : { how: 'missing' };
    }
    const here = place.get(`${entry.lektionId}/${entry.key}`);
    if (entry.kind === 'check') return here && same(here.text) === same(entry.text) ? { row: here, how: 'partner of the check' } : { how: 'missing' };
    if (here && same(here.text) === same(entry.text)) return { row: here, how: 'place' };
    if (here && loose(here.text) === loose(entry.text)) return { row: here, how: 'place, other capital letter' };
    for (const say of [same, loose]) {
      const row = near.get(`${entry.lektionId}|${say(entry.text)}`);
      if (row) return { row, how: 'same Lektion' };
    }
    const row = level.get(same(entry.text)) || level.get(loose(entry.text));
    return row ? { row, how: 'same level' } : { how: 'missing' };
  };
}

/** The manifest of one level, in the shape speech.js reads. `rate` only where the clip is slowed down. */
export function connect({ curriculum, library, bank, dialogues = [], takes = {}, find = finder(library) }) {
  // The course edition plays its dialogues at measured speeds; the same line plays at the same speed here.
  const measured = new Map(dialogues.map((r) => [`${r.unit}|line-${r.i}|${r.source}`, r.speed]));
  const level = curriculum.level.toLowerCase();
  // The six words planRenders lists without a Lektion belong to the words table; here every word has its Lektion.
  const entries = [...planRenders(curriculum).filter((e) => e.lektionId), ...planMore(curriculum), ...planPartners(curriculum).filter((e) => find(e).row)];
  const lektionen = {}; const voices = {}; const files = new Map(); const report = [];
  for (const entry of entries) {
    if (entry.kind === 'alias') continue;
    const { row, how } = find(entry);
    report.push({ ...entry, how, speaker: row?.speaker, source: row?.clip.sha256 });
    if (!row) continue;
    // A better take of the same words by the same voice, where one was chosen by hand (repairs.json, "takes").
    const source = takes[row.clip.sha256]?.use || row.clip.sha256;
    const made = bank[source];
    if (!made) throw new Error(`No improved file for ${entry.lektionId}/${entry.key}`);
    const clips = lektionen[entry.lektionId] ||= {};
    if (clips[entry.key]) {
      if (clips[entry.key].sha1 !== sha1(entry.text)) throw new Error(`Two texts under ${entry.lektionId}/${entry.key}`);
      continue; // the same words are already there, said by the person of the scene
    }
    const name = `course/a1/${made.sha256.slice(0, 16)}.m4a`;
    // Sixteen digits name every file; two recordings under one name would play the wrong words.
    if (files.has(name) && files.get(name).sha256 !== made.sha256) throw new Error(`Two recordings are called ${name}`);
    files.set(name, { source, sha256: made.sha256, bytes: made.bytes, seconds: made.seconds, voice: row.voice, text: row.text });
    const rate = measured.get(`${entry.lektionId}|${entry.key}|${row.clip.sha256}`)
      ?? (entry.kind === 'word' ? 1 : paceOf(level, entry.text, row.clip.duration));
    clips[entry.key] = { url: STORAGE + name, sha1: sha1(entry.text), voice: row.voice, ...(rate < 1 ? { rate } : {}) };
  }
  // An alias repeats a clip of its Lektion. settleManifest drops what the plan does not name, and a file nobody asks for is not uploaded.
  settleManifest(lektionen, entries);
  const used = new Set(Object.values(lektionen).flatMap((clips) => Object.values(clips).map(({ url }) => url)));
  for (const name of [...files.keys()]) if (!used.has(STORAGE + name)) files.delete(name);
  for (const clips of Object.values(lektionen)) for (const { voice } of Object.values(clips)) voices[voice] = (voices[voice] || 0) + 1;
  return { level, voices, lektionen, files, report, entries };
}

export function render({ level, generatedAt, voices, lektionen }) {
  const body = Object.keys(lektionen).sort().map((id) => `    ${JSON.stringify(id)}: {\n${Object.keys(lektionen[id]).sort()
    .map((key) => `      ${JSON.stringify(key)}: ${JSON.stringify(lektionen[id][key])},`).join('\n')}\n    },`).join('\n');
  return `// GENERATED by scripts/connect-course-audio.mjs — do not hand-edit.
// The recordings of ${level.toUpperCase()} (Google voices, made once and reused; Gemini TTS since December 2026, and a voice keeps
// the label of the first recordings, de-DE-Chirp3-HD-<name>): lektion id → key → file, the sha1 of the
// text it says, its voice, and the pace of a line that is slowed down for beginners. Keys: \`line-<i>\`, \`pretest\`,
// \`phonetik-<i>\`, and \`t-<hash>\` for everything found by its words (exercises, checks, checkpoint papers, vocabulary).
export default {
  level: ${JSON.stringify(level)},
  generatedAt: ${JSON.stringify(generatedAt)},
  voices: ${JSON.stringify(voices)},
  lektionen: {\n${body}\n  },
};
`;
}

/** The addresses of the two final-test tracks, for src/data/courseTests/abschlusstestA11.js and A12.js. */
export const renderFinals = (urls) => `// GENERATED by scripts/connect-course-audio.mjs — do not hand-edit.
// The listening part of the A1 final tests: one track per level, in the voices of the lessons (Google voices).
export default {
${Object.entries(urls).map(([level, url]) => `  '${level}': '${url}',`).join('\n')}
};
`;

async function main() {
  const arg = (name) => { const i = process.argv.indexOf(`--${name}`); if (i < 0) throw new Error(`--${name} is missing`); return resolve(process.argv[i + 1]); };
  const [libraryDir, bankDir, out] = [arg('library'), arg('bank'), arg('out')];
  const bank = JSON.parse(readFileSync(`${bankDir}-index.json`, 'utf8'));
  const dialogues = JSON.parse(readFileSync(arg('dialogues'), 'utf8'));
  const { takes } = JSON.parse(readFileSync(arg('repairs'), 'utf8'));
  const finals = JSON.parse(readFileSync(arg('finals'), 'utf8')); const tracks = {};
  const all = new Map(); const summary = {};
  for (const [level, folder] of Object.entries(LEVELS)) {
    const short = level.replace('.', '');
    const module = await import(pathToFileURL(join(ROOT, `src/data/curricula/${short}.js`)));
    const curriculum = module[`CURRICULUM_${short.toUpperCase()}`];
    const library = JSON.parse(readFileSync(join(libraryDir, folder, 'manifest.json'), 'utf8'));
    const result = connect({ curriculum, library, bank, dialogues, takes });
    for (const [name, file] of result.files) {
      if (all.has(name) && all.get(name).sha256 !== file.sha256) throw new Error(`Two recordings are called ${name}`);
      all.set(name, file);
    }
    const track = bank[finals[folder].sha256]; const trackName = `course/a1/${track.sha256.slice(0, 16)}.m4a`;
    if (all.has(trackName)) throw new Error(`Two recordings are called ${trackName}`);
    all.set(trackName, { source: finals[folder].sha256, sha256: track.sha256, bytes: track.bytes, seconds: track.seconds, voice: 'final test', text: `Final test ${folder}: ${finals[folder].lines} lines` });
    tracks[level] = STORAGE + trackName;
    const target = join(ROOT, `src/data/curricula/${short}.audio.js`);
    const known = existsSync(target) ? (await import(pathToFileURL(target))).default : null;
    // The date changes only when a recording changes, so a second run writes the same file.
    const unchanged = known && JSON.stringify(known.lektionen) === JSON.stringify(JSON.parse(JSON.stringify(Object.fromEntries(Object.keys(result.lektionen).sort().map((id) => [id, Object.fromEntries(Object.keys(result.lektionen[id]).sort().map((k) => [k, result.lektionen[id][k]]))])))));
    writeFileSync(target, render({ ...result, generatedAt: unchanged && known.generatedAt ? known.generatedAt : new Date().toISOString() }));
    // The static pages read a copy of the list (scripts/check-duplicates.mjs insists that both are the same).
    const twin = join(ROOT, `astro-site/src/data/curricula/${short}.audio.js`);
    if (existsSync(twin)) copyFileSync(target, twin);
    const how = {}; for (const r of result.report) how[r.how] = (how[r.how] || 0) + 1;
    summary[level] = { texts: result.entries.length, repeated: result.entries.filter((e) => e.kind === 'alias').length, how, missing: result.report.filter((r) => r.how === 'missing').map((r) => `${r.lektionId} ${r.key} ${r.text}`) };
    writeFileSync(join(out, `${short}.json`), JSON.stringify(result.report, null, 1));
  }
  writeFileSync(join(ROOT, 'src/data/courseTests/finalAudio.js'), renderFinals(tracks));
  const folder = join(out, 'upload/course/a1');
  mkdirSync(folder, { recursive: true });
  for (const old of readdirSync(folder)) if (!all.has(`course/a1/${old}`)) rmSync(join(folder, old)); // this folder is this script's own output
  let bytes = 0;
  for (const [name, file] of all) {
    const from = join(bankDir, `${file.source}.m4a`); const to = join(out, 'upload', name);
    if (createHash('sha256').update(readFileSync(from)).digest('hex') !== file.sha256) throw new Error(`${from} has changed`);
    copyFileSync(from, to); bytes += file.bytes;
  }
  writeFileSync(join(out, 'files.json'), JSON.stringify(Object.fromEntries([...all].sort()), null, 1));
  console.log(JSON.stringify(summary, null, 1)); console.log(all.size, 'sound files,', (bytes / 1e6).toFixed(1), 'MB');
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await main();
