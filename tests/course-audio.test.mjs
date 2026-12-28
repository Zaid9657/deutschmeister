// Guard suite for the recorded course audio (plan P1, "Recorded audio
// everywhere"). The recordings of A1.1 and A1.2 were made once with Google voices (Gemini TTS since 2026-12-28, Chirp 3 HD before) and are
// connected by scripts/connect-course-audio.mjs (2026-12): every text the lessons speak must have
// its recording, of exactly these words, in the voice of the person who says it. The plan of the
// texts is still planRenders (scripts/generate-course-audio.mjs, the older Azure run), so that
// script's plan, helpers and list format stay pinned too.
//
// What would actually break a learner: a recording of other words, two voices at once, or a
// recording that does not load and leaves silence. All three are played through below.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import {
  planRenders, sha1, slugify, voiceForSpeaker, phonetikSpeechText, wordSpeechText,
  estimateCents, renderManifest, settleManifest, mayRender, SPEAKER_VOICES, VOICE_FEMALE, VOICE_MALE, VOICE_DEFAULT,
  RATE, RATE_LISTEN, RATE_SPELL, BUCKET, ssml,
} from '../scripts/generate-course-audio.mjs';
import { CURRICULUM_A11 } from '../src/data/curricula/a11.js';
import { CURRICULUM_A12 } from '../src/data/curricula/a12.js';
import manifest from '../src/data/curricula/a11.audio.js';
import manifestA12 from '../src/data/curricula/a12.audio.js';
import { audioFor, clipFor, paceFor, partnerKey, textKey, hasRecordings, speakGermanChecked } from '../src/lib/lesson/speech.js';
import { connect, finder, paceOf, planMore, planPartners, render as renderConnected, STORAGE } from '../scripts/connect-course-audio.mjs';
import { cardClip } from '../src/lib/review/cardSound.js';
import { buildSoundItems, nounsOf } from '../src/lib/lesson/guidedSound.js';
import buildLesson from '../src/lib/lesson/buildLesson.js';
import { seriesText } from '../src/lib/lesson/guidedRead.js';
import { stubSpeech, stubPlayer, freshSpeech, settle } from './helpers/sound.mjs';
import { sayText } from '../src/lib/lesson/scene.js';
import { checkTurns, modelAnswer, ownAnswer } from '../src/lib/lesson/finalCheck.js';
import { buildCheckpoint, paperSeed } from '../src/lib/checkpoint/buildCheckpoint.js';
import { buildCardIndex } from '../src/services/reviewService.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

const plan = planRenders(CURRICULUM_A11);
const byKind = (kind) => plan.filter((e) => e.kind === kind);
/** Both recorded levels: the list the player reads and everything the lessons speak, the words of each Lektion included. */
const RECORDED = [[CURRICULUM_A11, manifest], [CURRICULUM_A12, manifestA12]]
  .map(([curriculum, list]) => ({ curriculum, list, spoken: [...planRenders(curriculum).filter((e) => e.lektionId), ...planMore(curriculum)] }));

// ── the plan covers the curriculum ──────────────────────────────────────────

test('planRenders covers every dialogue line of all 12 Lektionen', () => {
  assert.equal(CURRICULUM_A11.lektionen.length, 12, 'A1.1 is a 12-Lektion level');
  for (const lektion of CURRICULUM_A11.lektionen) {
    const lines = lektion.dialog.lines;
    for (let i = 0; i < lines.length; i += 1) {
      const entry = plan.find((e) => e.lektionId === lektion.id && e.key === `line-${i}`);
      assert.ok(entry, `${lektion.id} line-${i} is missing from the plan`);
      assert.equal(entry.text, lines[i].de, `${lektion.id} line-${i} renders the German verbatim`);
      assert.equal(entry.path, `course/a1.1/${lektion.id}/line-${i}.mp3`);
    }
  }
  assert.equal(byKind('line').length, CURRICULUM_A11.lektionen.reduce((n, l) => n + l.dialog.lines.length, 0));
});

test('a Lektion dictates and reads aloud its dialogue lines; a checkpoint speaks its own bank, planned by its words', () => {
  for (const cp of CURRICULUM_A11.checkpoints) {
    const clips = plan.filter((e) => e.lektionId === cp.id);
    assert.equal(clips.length, 28, `${cp.id}: four papers of two dictations, three texts and two lines to read aloud`);
    for (const paper of cp.hoeren.papers) for (const u of [...paper.say, ...paper.hear, ...paper.read]) {
      const entry = clips.find((e) => e.key === textKey(u.de || u.text));
      assert.ok(entry, `${u.id} is not planned`);
      assert.equal(entry.text, u.de || u.text);
      assert.equal(entry.path, `course/a1.1/${cp.id}/${entry.key}.mp3`);
      if (u.voice) assert.equal(entry.voice, u.voice === 'm' ? VOICE_MALE : VOICE_FEMALE);
      // …and the player looks exactly there: the level is the part of the id before the first hyphen.
      assert.equal(clipFor({ [entry.key]: { url: 'https://x/cp.mp3' } }, null, entry.text), 'https://x/cp.mp3');
      assert.equal(cp.id.split('-')[0], 'a1.1');
    }
  }
  for (const lektion of CURRICULUM_A11.lektionen) {
    for (const idx of lektion.hoeren?.lines || []) {
      assert.ok(
        plan.some((e) => e.lektionId === lektion.id && e.key === `line-${idx}`),
        `${lektion.id} dictates line ${idx} but nothing renders it`,
      );
    }
    for (const idx of lektion.sprechen?.readAloud || []) {
      assert.ok(plan.some((e) => e.lektionId === lektion.id && e.key === `line-${idx}`));
    }
  }
});

test('planRenders covers every pretest model answer', () => {
  assert.equal(byKind('pretest').length, 12);
  for (const lektion of CURRICULUM_A11.lektionen) {
    const entry = plan.find((e) => e.lektionId === lektion.id && e.key === 'pretest');
    assert.ok(entry, `${lektion.id} has no pretest render`);
    assert.equal(entry.text, lektion.pretest.model);
  }
});

test('planRenders covers every Phonetik item, with the syllable markup removed for speech', () => {
  assert.equal(byKind('phonetik').length, CURRICULUM_A11.lektionen.reduce((n, l) => n + l.phonetik.items.length, 0));
  for (const lektion of CURRICULUM_A11.lektionen) {
    lektion.phonetik.items.forEach((item, i) => {
      const entry = plan.find((e) => e.lektionId === lektion.id && e.key === `phonetik-${i}`);
      assert.ok(entry, `${lektion.id} phonetik-${i} is missing`);
      assert.equal(entry.display, item, 'the DISPLAY text stays exactly as authored');
      assert.ok(!/-/.test(entry.text), `syllable hyphen survived into speech: ${entry.text}`);
      assert.ok(!/[↗↘]/.test(entry.text), `melody arrow survived into speech: ${entry.text}`);
    });
  }
});

test('planRenders covers every Wortfeld entry the words table does not carry (wordId null)', () => {
  const missing = CURRICULUM_A11.lektionen.flatMap((l) => (l.wortfeld || []).filter((w) => !w.wordId));
  const words = byKind('word');
  if (missing.length === 0) {
    // Fully backfilled (2026-09-12: every Wortfeld entry has a words row). The word
    // step then renders nothing — generate-example-audio.mjs owns those rows' audio.
    assert.equal(words.length, 0, 'no wordId-null entries, so no course word renders');
    return;
  }
  assert.equal(words.length, missing.length, 'one render per wordId-null entry');
  for (const w of missing) {
    const german = (w.word || w.de).trim();
    const entry = words.find((e) => e.german === german);
    assert.ok(entry, `${german} has no audio render`);
    assert.equal(entry.path, `course/a1.1/words/${slugify(german)}.mp3`);
    assert.equal(entry.lektionId, null, 'word audio lives on the words row, not in the manifest');
  }
});

test('every wordId-null entry is in migrations/2026-09-13-a1-1-course-words.sql', () => {
  const sql = read('migrations/2026-09-13-a1-1-course-words.sql');
  for (const entry of byKind('word')) {
    const escaped = entry.german.replace(/'/g, "''");
    assert.ok(
      sql.includes(`'${escaped}'`),
      `${entry.german} is rendered but never seeded — the audio script's UPDATE by (german, level) would find no row`,
    );
  }
  assert.match(sql, /level = 'a1\.1'/, 'words.level is lowercase (CLAUDE.md)');
  const inserts = (sql.split('BEGIN;')[1] || '').split('COMMIT;')[0];
  assert.ok(inserts.includes('INSERT INTO public.words'), 'the migration inserts words');
  assert.ok(!/audio_url/.test(inserts), 'audio_url is left NULL for the script to fill');
  assert.ok(!/'null'/.test(inserts), "plural must be SQL NULL, never the string 'null'");
});

// The de-DE neural voices Microsoft lists (learn.microsoft.com, Speech language support, checked
// 2026-10-15; Gisela is a child's voice and the Multilingual ones are left out). A name outside
// this list would fail the owner's Azure run on its first clip.
const FEMALE_VOICES = ['Katja', 'Amala', 'Elke', 'Klarissa', 'Louisa', 'Maja', 'Tanja'].map((n) => `de-DE-${n}Neural`);
const MALE_VOICES = ['Conrad', 'Bernd', 'Christoph', 'Kasper', 'Killian', 'Klaus', 'Ralf'].map((n) => `de-DE-${n}Neural`);
const VERIFIED_VOICES = new Set([...FEMALE_VOICES, ...MALE_VOICES]);

test('every planned clip has a text, a voice, a unique path and a storage path under course/<level>/', () => {
  const paths = new Set();
  for (const e of plan) {
    assert.ok(e.text && e.text.trim(), `empty text for ${e.path}`);
    assert.ok(VERIFIED_VOICES.has(e.voice), `unknown voice ${e.voice}`);
    assert.match(e.path, /^course\/a1\.1\/[^/]+\/[a-z0-9-]+\.mp3$/);
    if (e.kind === 'alias') continue; // repeats an earlier clip: same file on purpose (next test)
    assert.ok(!paths.has(e.path), `duplicate path ${e.path}`);
    paths.add(e.path);
  }
});

test('a key that repeats a clip says the same words in the same voice, and costs nothing', () => {
  const aliases = byKind('alias');
  assert.ok(aliases.length > 0, 'the guided "say it" lines are dialogue lines');
  for (const a of aliases) {
    const source = plan.find((e) => e.lektionId === a.lektionId && e.key === a.aliasOf);
    assert.ok(source && source.kind !== 'alias', `${a.lektionId}/${a.key} repeats a clip that is rendered`);
    assert.equal(source.text, a.text);
    assert.equal(source.voice, a.voice);
    assert.equal(source.path, a.path);
    assert.ok(plan.indexOf(source) < plan.indexOf(a), 'the clip is planned before the key that repeats it');
  }
  assert.equal(estimateCents(aliases), 0);
});

// ── voices ──────────────────────────────────────────────────────────────────

test('every speaker in the curriculum is mapped, and no dialogue is one voice talking to itself', () => {
  const speakers = new Set(CURRICULUM_A11.lektionen.flatMap((l) => l.dialog.lines.map((x) => x.speaker)));
  for (const s of speakers) {
    assert.ok(SPEAKER_VOICES[s], `speaker "${s}" is not in SPEAKER_VOICES — it would fall back to ${VOICE_DEFAULT}`);
  }
  // The class, per dialogue (2026-10-15): with one voice per gender, L1, L3, L8 and L12 — two women
  // each — were one voice talking to itself, and a course-wide "two voices are used" never saw it.
  for (const l of CURRICULUM_A11.lektionen) {
    const cast = [...new Set(l.dialog.lines.map((x) => x.speaker))];
    const voices = new Set(cast.map(voiceForSpeaker));
    assert.equal(voices.size, cast.length, `L${l.nr}: ${cast.join(' + ')} share a voice`);
  }
  assert.equal(new Set(Object.values(SPEAKER_VOICES)).size, Object.keys(SPEAKER_VOICES).length, 'one voice per character');
});

test('voiceForSpeaker gives each character their own verified voice of the right gender, and defaults rather than throwing', () => {
  for (const name of ['Ana', 'Lena', 'Frau Kaya', 'Frau Wolf']) assert.ok(FEMALE_VOICES.includes(voiceForSpeaker(name)), name);
  for (const name of ['Tim', 'Paul', 'Herr Weber', 'Herr Schmidt']) assert.ok(MALE_VOICES.includes(voiceForSpeaker(name)), name);
  assert.equal(voiceForSpeaker('Ana'), VOICE_FEMALE, 'Ana keeps Katja, the narration voice');
  assert.equal(voiceForSpeaker('Tim'), VOICE_MALE);
  assert.equal(voiceForSpeaker('Niemand'), VOICE_DEFAULT);
  assert.equal(voiceForSpeaker(undefined), VOICE_DEFAULT);
});

test('the SSML carries the voice and the -10% rate', () => {
  const xml = ssml('Guten Tag & tschüss', VOICE_MALE);
  assert.ok(xml.includes(`name="${VOICE_MALE}"`));
  assert.ok(xml.includes(`rate="${RATE}"`));
  assert.ok(xml.includes('&amp;'), 'text is XML-escaped');
  assert.equal(RATE, '-10%', 'same rate as scripts/generate-example-audio.mjs');
  assert.equal(BUCKET, 'audio', 'same Supabase Storage bucket as the example-audio pipeline');
});

// ── pure helpers ────────────────────────────────────────────────────────────

test('phonetikSpeechText closes syllables, drops arrows and de-shouts the stress', () => {
  assert.equal(phonetikSpeechText('HAL-lo'), 'Hallo');
  assert.equal(phonetikSpeechText('Te-le-FON'), 'Telefon');
  assert.equal(phonetikSpeechText('ich BIN'), 'Ich bin');
  assert.equal(phonetikSpeechText('um ACHT Uhr'), 'Um acht Uhr');
  assert.equal(phonetikSpeechText('Hast du ZEIT?↗'), 'Hast du zeit?');
  assert.equal(phonetikSpeechText('die MÜT-ter'), 'Die Mütter');
  assert.equal(phonetikSpeechText(''), '');
});

test('wordSpeechText keeps the article and says a digit range out loud', () => {
  assert.equal(wordSpeechText({ de: 'der Buchstabe' }), 'der Buchstabe');
  assert.equal(wordSpeechText({ de: 'die Zahlen 0–10' }), 'die Zahlen 0 bis 10');
  assert.equal(wordSpeechText({ word: 'sofort' }), 'sofort');
});

test('slugify is storage-safe and transliterates the umlauts', () => {
  assert.equal(slugify('heißen'), 'heissen');
  assert.equal(slugify('das Frühstück'), 'das-fruehstueck');
  assert.equal(slugify('die Gäste'), 'die-gaeste');
  assert.equal(slugify('Zahlen 0–10'), 'zahlen-0-10');
});

test('sha1 is stable — it is the whole idempotency contract', () => {
  // Pinned literals: if these ever change, a re-run would re-render and re-upload
  // every clip in the level for nothing.
  assert.equal(sha1('Guten Tag und willkommen!'), '4a3ab545b353748a9134c9529bad66ad89883844');
  assert.equal(sha1('Ich heiße Ana.'), '4f0e765aff33667c3b712883769bd74b8ba0359d');
  assert.equal(sha1('a'), '86f7e437faa5a7fce15d1ddcb9eaeaea377667b8');
  assert.equal(sha1(plan[0].text), sha1(plan[0].text), 'same text, same hash');
  assert.notEqual(sha1('Ana'), sha1('Ana '), 'whitespace counts, so a trailing space re-renders');
});

test('the cost estimate follows from the characters, not from a retyped number', () => {
  const chars = plan.filter((e) => e.kind !== 'alias').reduce((n, e) => n + e.text.length, 0); // a repeated clip is rendered once
  assert.equal(estimateCents(plan), Math.round(chars * 16e-6 * 100 * 100) / 100);
  assert.ok(estimateCents(plan) < 100, 'the whole level must cost cents, not dollars');
});

// ── the manifest ────────────────────────────────────────────────────────────

test('the committed manifest has the exact exported shape', () => {
  for (const { curriculum, list } of RECORDED) {
    assert.equal(list.level, curriculum.level.toLowerCase());
    assert.ok(!Number.isNaN(Date.parse(list.generatedAt)), 'generatedAt is an ISO date');
    assert.ok(list.lektionen && typeof list.lektionen === 'object' && !Array.isArray(list.lektionen));
    assert.deepEqual(Object.keys(list).sort(), ['generatedAt', 'lektionen', 'level', 'voices']);
    const voices = {};
    for (const clips of Object.values(list.lektionen)) for (const { voice } of Object.values(clips)) voices[voice] = (voices[voice] || 0) + 1;
    assert.deepEqual({ ...list.voices }, voices, 'the voice counts are the list itself, counted');
  }
});

// The 30 German voices of Google, as the recordings name them (the label keeps the form of the first recordings).
const GOOGLE_FEMALE = ['Achernar', 'Aoede', 'Autonoe', 'Callirrhoe', 'Despina', 'Erinome', 'Gacrux', 'Kore', 'Laomedeia', 'Leda', 'Pulcherrima', 'Sulafat', 'Vindemiatrix', 'Zephyr'].map((n) => `de-DE-Chirp3-HD-${n}`);
const GOOGLE_MALE = ['Achird', 'Algenib', 'Algieba', 'Alnilam', 'Charon', 'Enceladus', 'Fenrir', 'Iapetus', 'Orus', 'Puck', 'Rasalgethi', 'Sadachbia', 'Sadaltager', 'Schedar', 'Umbriel', 'Zubenelgenubi'].map((n) => `de-DE-Chirp3-HD-${n}`);
const GOOGLE_VOICES = new Set([...GOOGLE_FEMALE, ...GOOGLE_MALE]);

test('every text the A1 lessons, checkpoints and word lists speak has its recording, of exactly these words', () => {
  let texts = 0;
  for (const { curriculum, list, spoken } of RECORDED) {
    for (const e of spoken) {
      const entry = list.lektionen[e.lektionId]?.[e.key];
      assert.ok(entry, `${e.lektionId}/${e.key} has no recording: „${e.text}“`);
      assert.equal(entry.sha1, sha1(e.text), `${e.lektionId}/${e.key} says other words than „${e.text}“`);
      texts += 1;
    }
    // The partner of a final check has a recording of their own once it exists; until then the model reader's version plays. All of them or none.
    const partners = planPartners(curriculum), own = partners.filter((e) => list.lektionen[e.lektionId]?.[e.key]);
    assert.ok(own.length === 0 || own.length === partners.length, `${curriculum.level}: only ${own.length} of ${partners.length} partner lines have their own recording`);
    for (const e of own) assert.equal(list.lektionen[e.lektionId][e.key].sha1, sha1(e.text), `${e.lektionId}/${e.key} says other words than „${e.text}“`);
    // Nothing else is in the list: an entry the lessons never ask for would hide that a text was changed.
    const known = new Set([...spoken, ...partners].map((e) => `${e.lektionId}|${e.key}`));
    for (const [id, clips] of Object.entries(list.lektionen)) for (const key of Object.keys(clips)) assert.ok(known.has(`${id}|${key}`), `${id}/${key} is not spoken anywhere`);
    assert.equal(curriculum.lektionen.length, 12);
  }
  assert.equal(texts, 1584, 'both levels, words and rule examples included');
});

test('whatever the lesson player, a checkpoint paper or a review card asks for is found in the lists', () => {
  // The plan above and the player are two pieces of code: with fewer nouns to look up, the plan wrote „den kuchen“
  // where the lesson says „den Kuchen“, and three sounds and eleven rule cards had no recording (2026-12-23).
  const silent = new Set(); let asked = 0;
  const hear = (unit, key, text) => { asked += 1; if (!audioFor(unit, key, text)) silent.add(`${unit} ${key}: ${text}`); };
  for (const { curriculum } of RECORDED) {
    const pool = JSON.parse(read(`src/data/lessonPools/${curriculum.level.toLowerCase().replace('.', '')}.json`));
    for (const lektion of curriculum.lektionen) {
      const { id } = lektion;
      for (let attempt = 1; attempt <= 3; attempt += 1) for (const stage of buildLesson({ curriculum, lektion, pool, dueCards: [], attempt }).stages) {
        if (stage.pretest?.model) hear(id, 'pretest', stage.pretest.model);
        for (const [i, chunk] of (stage.chunks || []).entries()) {
          for (const line of [...chunk.lines, chunk.cue].filter(Boolean)) hear(id, `line-${line.index}`, line.de);
          if (!chunk.say.ownName) hear(id, `scene-${i + 1}-say`, sayText(chunk.say, ''));
        }
        if (stage.kind === 'sound') stage.items.forEach((item, i) => hear(id, `sound-${i}`, item.text));
        if (stage.series) hear(id, 'read-series', seriesText(stage.series));
        for (const item of stage.items || []) if (item.type === 'listen_select') hear(id, `line-${item.lineIndex}`, item.answer);
        if (stage.kind === 'dictation') for (const line of stage.lines) hear(line.lektionId || id, `line-${line.index}`, line.de);
        if (stage.kind === 'fluency') stage.lines.forEach((line, i) => { if (!line.ownName) hear(id, `fluency-${i}`, sayText(line, '')); });
        if (stage.kind === 'check') for (let retake = 0; retake < 6; retake += 1) for (const turn of checkTurns(stage.check, retake)) {
          for (const text of [turn.cue?.de, turn.listen || turn.spell ? turn.spoken : null, !turn.listen && (turn.example || !ownAnswer(turn)) ? modelAnswer(turn) : null]) if (text) hear(id, 'check', text);
        }
      }
    }
    for (const checkpoint of curriculum.checkpoints) for (let round = 0; round < (checkpoint.assessmentPapers || 4); round += 1) {
      for (const task of buildCheckpoint({ curriculum, checkpoint, pool, seed: paperSeed(checkpoint, round) })) {
        const text = task.kind === 'readAloud' ? task.text || task.audioText : task.audioText;
        if (text) hear(task.lektionId, task.lineKey, text);
      }
    }
    for (const [cardKey, card] of buildCardIndex(curriculum)) if (card.speak) { asked += 1; if (!cardClip(curriculum.level, cardKey, card)) silent.add(`${curriculum.level} ${cardKey}: ${card.speak}`); }
  }
  assert.deepEqual([...silent], []);
  assert.ok(asked > 4000, `the walk is not vacuous (${asked})`);
});

test('each person of the course has one voice of their own, in both levels, in every line they say', () => {
  const voiceOf = new Map();
  for (const { curriculum, list } of RECORDED) for (const l of curriculum.lektionen) {
    const cast = new Map();
    l.dialog.lines.forEach((line, i) => {
      const { voice } = list.lektionen[l.id][`line-${i}`];
      assert.equal(voiceOf.get(line.speaker) || voice, voice, `${l.id}: ${line.speaker} changes voice`);
      voiceOf.set(line.speaker, voice);
      cast.set(line.speaker, voice);
    });
    assert.equal(new Set(cast.values()).size, cast.size, `${l.id}: two people share a voice`);
  }
  assert.equal(new Set(voiceOf.values()).size, voiceOf.size, 'one voice per character');
  for (const name of ['Ana', 'Lena', 'Frau Kaya', 'Frau Wolf', 'Frau Fischer', 'Frau Berger']) assert.ok(GOOGLE_FEMALE.includes(voiceOf.get(name)), name);
  for (const name of ['Tim', 'Paul', 'Herr Weber', 'Herr Schmidt', 'Herr Berg']) assert.ok(GOOGLE_MALE.includes(voiceOf.get(name)), name);
  assert.equal(voiceOf.size, 11, 'and nobody else speaks in the dialogues');
  // The partner of a final check, once recorded: a character keeps their voice, anybody else has one that nobody in this Lektion's dialogue has.
  const guests = new Map();
  for (const { curriculum, list } of RECORDED) for (const { lektionId, key, partner } of planPartners(curriculum)) {
    const voice = list.lektionen[lektionId][key]?.voice;
    if (!voice) continue;
    if (voiceOf.has(partner)) assert.equal(voice, voiceOf.get(partner), `${lektionId}: ${partner} changes voice in the final check`);
    else {
      assert.equal(guests.get(partner) || voice, voice, `${lektionId}: ${partner} has two voices`); guests.set(partner, voice);
      const { lines } = curriculum.lektionen.find((l) => l.id === lektionId).dialog;
      assert.ok(lines.every((line) => voiceOf.get(line.speaker) !== voice), `${lektionId}: ${partner} sounds like somebody in the dialogue`);
    }
  }
});

test('a quick line plays at the pace of its level, „Slower“ is always slower, and spelling keeps its rhythm', () => {
  let paced = 0;
  for (const { list } of RECORDED) for (const [id, clips] of Object.entries(list.lektionen)) for (const [key, { rate }] of Object.entries(clips)) {
    const pace = paceFor(id, key);
    assert.equal(pace, rate || 1);
    assert.ok(pace >= 0.75 && pace <= 1, `${id}/${key}: ${pace}`);
    const slow = paceFor(id, key, null, true);
    assert.ok(slow <= pace - 0.14 && slow >= 0.6, `${id}/${key}: slower is ${slow}, the line ${pace}`);
    paced += rate ? 1 : 0;
  }
  assert.ok(paced > 500, `the pace is not vacuous (${paced})`);
  assert.equal(paceOf('a1.1', 'Ich heiße Ana.', 0.5), 1, 'three words are never slowed down');
  assert.equal(paceOf('a1.1', 'Wie heißen Sie, bitte?', 1.5), 0.84, '160 words per minute → 135');
  assert.equal(paceOf('a1.2', 'Wie heißen Sie, bitte?', 1.5), 0.91, '… → 145 in A1.2');
  assert.equal(paceOf('a1.1', 'Wie heißen Sie, bitte?', 0.9), 0.75, 'never below three quarters');
  assert.equal(paceOf('a1.1', 'Wie heißen Sie, bitte?', 3), 1, 'a slow line is not touched');
  assert.equal(paceOf('a1.1', 'Mein Name ist K, A, Y, A.', 1.5), 1, 'spelled out');
});

test('a recording is found at its own place first, and never by words that differ', () => {
  const clip = (id) => ({ sha256: id });
  const library = {
    clips: { a: clip('a'), b: clip('b'), c: clip('c') },
    sources: [
      { id: 'a', src: 'a1.1-l01/line-0', text: 'Guten Tag!', speaker: 'ana', voice: 'v' },
      { id: 'b', src: 'a1.1-l01/t-x', text: 'Guten Tag!', speaker: 'narrator', voice: 'v' },
      { id: 'c', src: 'word', text: 'der Tag', speaker: 'dictionary', voice: 'v' },
    ],
  };
  const find = finder(library);
  assert.equal(find({ kind: 'line', lektionId: 'a1.1-l01', key: 'line-0', text: 'Guten Tag!' }).row.clip.sha256, 'a');
  assert.equal(find({ kind: 'say', lektionId: 'a1.1-l01', key: 't-x', text: 'Guten  Tag!' }).row.clip.sha256, 'b', 'spacing is not a different sentence');
  assert.equal(find({ kind: 'line', lektionId: 'a1.1-l01', key: 'line-0', text: 'Guten Tag?' }).how, 'missing', 'a changed line gets no recording of the old one');
  assert.equal(find({ kind: 'word', lektionId: 'a1.1-l01', key: 't-y', text: 'der Tag' }).row.clip.sha256, 'c');
  assert.equal(find({ kind: 'say', lektionId: 'a1.1-l01', key: 't-y', text: 'der Tag' }).how, 'missing', 'a word of the list is no line of a scene');
});

test('the older Azure run cannot mix its voices into the finished recordings', () => {
  assert.equal(mayRender({ lektionen: {} }), true);
  assert.equal(mayRender({ lektionen: { x: { 'line-0': { voice: VOICE_FEMALE } } } }), true);
  assert.equal(mayRender(manifest), false);
  assert.equal(mayRender(manifestA12), false);
  assert.match(read('scripts/generate-course-audio.mjs'), /if \(!mayRender\(previous\)\) \{[\s\S]{0,420}process\.exit\(1\);\s*\}\s*const azureKey/, 'and it stops before it reads a key');
});

test('every manifest entry is {url, sha1, voice} and a pace only where the line is slowed down', () => {
  for (const { list } of RECORDED) for (const [lektionId, entries] of Object.entries(list.lektionen)) {
    for (const [key, value] of Object.entries(entries)) {
      const { rate, ...rest } = value;
      assert.deepEqual(Object.keys(rest).sort(), ['sha1', 'url', 'voice'], `${lektionId}/${key}`);
      if ('rate' in value) assert.ok(typeof rate === 'number' && rate >= 0.75 && rate < 1, `${lektionId}/${key}: ${rate}`);
      // Named after its own content: an upload can never replace a file that is already there.
      assert.ok(value.url.startsWith(STORAGE), value.url);
      assert.match(value.url.slice(STORAGE.length), /^course\/a1\/[0-9a-f]{16}\.m4a$/);
      assert.match(value.sha1, /^[0-9a-f]{40}$/);
      assert.ok(GOOGLE_VOICES.has(value.voice), `unknown voice ${value.voice}`);
    }
  }
});

test('the browser gets the lists without the columns only the checks read', async () => {
  const { default: config } = await import('../vite.config.js');
  const slim = config.plugins.flat().find((p) => p.name === 'slim-recordings');
  assert.equal(slim.apply, 'build');
  for (const { list } of RECORDED) {
    const short = list.level.replace('.', '');
    const { code } = slim.transform(read(`src/data/curricula/${short}.audio.js`), `/x/src/data/curricula/${short}.audio.js`);
    const { default: small } = await import(`data:text/javascript,${encodeURIComponent(code)}`);
    const expected = Object.fromEntries(Object.entries(list.lektionen).map(([id, clips]) => [id, Object.fromEntries(Object.entries(clips).map(([key, { url, rate }]) => [key, rate ? { url, rate } : { url }]))]));
    assert.deepEqual(small.lektionen, expected, `${short}: every address and pace, nothing else`);
  }
  assert.equal(slim.transform('x', '/x/src/data/curricula/a11.js'), null, 'no other file is touched');
});

test('the connected list round-trips through the module loader and says who writes it', async () => {
  const lektionen = { 'a1.1-l01': { 'line-0': { url: `${STORAGE}course/a1/x.m4a`, sha1: sha1('x'), voice: GOOGLE_FEMALE[0], rate: 0.9 } } };
  const src = renderConnected({ level: 'a1.1', generatedAt: '2026-12-23T10:00:00.000Z', voices: { [GOOGLE_FEMALE[0]]: 1 }, lektionen });
  assert.match(src, /GENERATED by scripts\/connect-course-audio\.mjs — do not hand-edit/);
  const mod = await import(`data:text/javascript,${encodeURIComponent(src)}`);
  assert.deepEqual({ ...mod.default }, { level: 'a1.1', generatedAt: '2026-12-23T10:00:00.000Z', voices: { [GOOGLE_FEMALE[0]]: 1 }, lektionen });
});

test('renderManifest round-trips through the module loader and stays generated-file-shaped', async () => {
  const src = renderManifest({
    level: 'a1.1',
    generatedAt: '2026-09-13T10:00:00.000Z',
    voices: { [VOICE_FEMALE]: 2 },
    lektionen: { 'a1.1-l01': { 'line-0': { url: 'https://x/y.mp3', sha1: sha1('x'), voice: VOICE_FEMALE } } },
  });
  assert.match(src, /GENERATED by scripts\/generate-course-audio\.mjs — do not hand-edit/);
  const mod = await import(`data:text/javascript,${encodeURIComponent(src)}`);
  assert.equal(mod.default.lektionen['a1.1-l01']['line-0'].url, 'https://x/y.mp3');
  assert.equal(mod.default.generatedAt, '2026-09-13T10:00:00.000Z');

  const empty = renderManifest({ level: 'a1.1', generatedAt: null, voices: {}, lektionen: {} });
  const emptyMod = await import(`data:text/javascript,${encodeURIComponent(empty)}`);
  assert.deepEqual(emptyMod.default.lektionen, {});
  assert.equal(emptyMod.default.generatedAt, null);
});

// ── the engine asks the list and never guesses ──────────────────────────────

test('audioFor finds a recording by place or by words, returns null for anything else and never throws', () => {
  assert.equal(audioFor('a1.1-l01', 'line-0'), manifest.lektionen['a1.1-l01']['line-0'].url);
  assert.equal(audioFor('a1.2-l01', 'line-0'), manifestA12.lektionen['a1.2-l01']['line-0'].url);
  assert.equal(audioFor('a1.1-l01', null, CURRICULUM_A11.lektionen[0].wortfeld[0].de), manifest.lektionen['a1.1-l01'][textKey(CURRICULUM_A11.lektionen[0].wortfeld[0].de)].url, 'a word by what is said');
  assert.equal(audioFor('a1.1-l99', 'line-0'), null, 'unknown Lektion');
  assert.equal(audioFor('a1.1-l01', 'nope'), null, 'unknown key');
  assert.equal(audioFor(undefined, 'line-0'), null, 'no Lektion id — the player may not pass one yet');
  assert.equal(audioFor(null, null), null);
  assert.equal(audioFor('b2.2-l01', 'line-0'), null, 'a level with no manifest at all');
  assert.equal(hasRecordings('a1.1'), true);
  assert.equal(hasRecordings('A1.2'), true, 'levels are matched case-insensitively');
  assert.equal(hasRecordings('b1.1'), false);
  assert.equal(hasRecordings(undefined), false);
});

test('the three playback screens ask the manifest before they synthesise', () => {
  const dialog = read('src/components/lesson/DialogStage.jsx');
  // Since 2026-10 the screens call playChecked, which asks the manifest (audioFor) first and reports
  // whether sound actually started; the keys are unchanged.
  assert.match(read('src/lib/lesson/speech.js'), /export function playChecked[\s\S]{0,200}const url = audioFor\(lektionId, key, text\);\s*if \(url\) return playRecordingChecked/, 'playChecked asks the manifest before it synthesises');
  assert.match(read('src/components/lesson/PlayButton.jsx'), /const recorded = !!audioFor\(lektionId, audioKey, text\);/, 'and the badge asks the same question the play does');
  assert.match(dialog, /playChecked\(id, `line-\$\{i\}`/, 'DialogStage plays line-<i>');
  assert.match(dialog, /Aufnahme/);
  assert.match(dialog, /Computerstimme/);

  const dictation = read('src/components/lesson/DictationItem.jsx');
  assert.match(dictation, /line-\$\{line\.index\}/, 'the dictation reuses the dialogue line key');
  assert.match(dictation, /<PlayButton lektionId=\{id\} audioKey=\{key\}/, 'the dictation plays its line-<i> key through the checked PlayButton');
  assert.match(read('src/components/lesson/PlayButton.jsx'), /<AudioSourceBadge recorded=\{recorded && !device\} \/>/, 'and the PlayButton says recording or computer voice, also when the recording did not come');

  const pretest = read('src/components/lesson/PretestStage.jsx');
  assert.equal(pretest.match(/<PlayButton lektionId=\{id\} audioKey="pretest" text=\{pretest\.model\}/g).length, 2, 'PretestStage plays the model answer');

  const review = read('src/pages/lesson/ReviewPage.jsx');
  const lesson = read('src/pages/lesson/LessonPlayerPage.jsx');
  assert.match(read('src/lib/review/cardSound.js'), /line-\$\{parsed\.lineIdx\}/, 'sentence:<lektionId>:<idx> → line-<idx>');
  assert.match(review, /const clip = row && cardClip\(curriculum\?\.level, row\.card_key, face\);\s*if \(clip\) return playChecked\(clip\.lektionId, clip\.key, clip\.text\);/, 'the deck asks for the course recording first');
  assert.match(lesson, /cardClip\(curriculum\.level, warmupCard\?\.cardKey, warmupCard\)[\s\S]{0,120}playChecked\(warmupClip\.lektionId, warmupClip\.key, warmupClip\.text\)/, 'and so does the warm-up');
  assert.match(review, /playRecordingChecked\(wordUrl, text\)/, 'word cards use the words row recording, checked');
  // Checked everywhere (Codex rescore, 2026-10-15): the deck and the warm-up used unchecked playback.
  assert.doesNotMatch(review, /\bplayLine\(|\bplayWord\(|\bspeakGerman\(/, 'no unchecked player left in the deck');
  assert.match(read('src/pages/lesson/LessonPlayerPage.jsx'), /speakGermanChecked\(\(content && \(content\.speak \|\| content\.front\)\) \|\| ''\)/, 'nor in the warm-up');
  const card = read('src/components/lesson/ReviewCard.jsx');
  assert.match(card, /const listen = \(\) => sound\.play\(onPlay\);/, 'the card hears whether sound started, and whether it broke off (course-audio-screens.test.mjs)');
  assert.ok(!/new SpeechSynthesisUtterance/.test(review), 'ReviewPage speaks through lib/lesson/speech.js, not its own utterance');
});

test('nothing preloads audio: the badge is text, and no <audio preload> is introduced', () => {
  for (const p of [
    'src/components/lesson/DialogStage.jsx',
    'src/components/lesson/DictationItem.jsx',
    'src/components/lesson/PretestStage.jsx',
    'src/pages/lesson/ReviewPage.jsx',
  ]) {
    const src = read(p);
    assert.ok(!/<audio/.test(src), `${p} must not mount an <audio> element (new Audio(), metadata only)`);
    assert.ok(!/preload=/.test(src), `${p} must not preload audio`);
  }
});

test('the owner instructions name the four env vars and the two runs', () => {
  const doc = read('docs/owner-prompts.md');
  assert.match(doc, /Run the A1\.1 course audio/);
  for (const v of ['AZURE_SPEECH_KEY', 'AZURE_SPEECH_REGION', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY']) {
    assert.ok(doc.includes(v), `${v} is missing from docs/owner-prompts.md`);
  }
  assert.match(doc, /generate-course-audio\.mjs a1\.1 --dry/);
  assert.match(doc, /sync-curricula\.mjs/);
});

// ---------------------------------------------------------------------------
// Audio the learner can rely on (2026-10 review, "Make audio dependable").
// 1. A recording is only served for the text it was rendered from (sha1 per entry).
// 2. Playback reports what HAPPENED: no speechSynthesis, no German voice, an engine that never
//    starts — each is a named failure, not a silent "success".
// 3. A listening item answered from the text is recorded as read, not heard.
// ---------------------------------------------------------------------------

test('every recorded clip in the manifest still matches the text it was rendered from', () => {
  const planned = new Map(planRenders(CURRICULUM_A11).filter((e) => e.lektionId).map((e) => [`${e.lektionId}:${e.key}`, e]));
  for (const e of [...planMore(CURRICULUM_A11), ...planPartners(CURRICULUM_A11)]) if (!planned.has(`${e.lektionId}:${e.key}`)) planned.set(`${e.lektionId}:${e.key}`, e);
  const stale = [];
  for (const [lektionId, clips] of Object.entries(manifest.lektionen || {})) {
    for (const [key, entry] of Object.entries(clips || {})) {
      const plan = planned.get(`${lektionId}:${key}`);
      if (!plan) stale.push(`${lektionId}:${key} — no such line any more`);
      else if (entry.sha1 !== sha1(plan.text)) stale.push(`${lektionId}:${key} — rendered from different text; re-run scripts/connect-course-audio.mjs`);
    }
  }
  assert.deepEqual(stale, []);
});

test('no speechSynthesis at all is reported, not played', async () => {
  globalThis.window = {};
  assert.deepEqual(await speakGermanChecked('Hallo'), { ok: false, reason: 'no-speech' });
});

test('a browser with speech but no German voice says so — it does not speak German through an English voice', async () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const spoken = stubSpeech({ voices: [{ lang: 'en-US', name: 'English' }] });
    const pending = speakGermanChecked('Guten Tag');
    mock.timers.tick(1600);
    assert.deepEqual(await pending, { ok: false, reason: 'no-german-voice' });
    assert.equal(spoken.length, 0, 'nothing was queued');
  } finally {
    mock.timers.reset();
  }
});

test('success is reported only once the utterance has STARTED', async () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const spoken = stubSpeech({ voices: [{ lang: 'de-DE', name: 'Anna' }] });
    const pending = speakGermanChecked('Guten Tag', { rate: 0.75 });
    await Promise.resolve();
    mock.timers.tick(1);
    const result = await pending;
    assert.deepEqual(result, { ok: true, source: 'tts' });
    assert.equal(spoken[0].rate, 0.75, 'the slower speed reaches the engine');
    assert.equal(spoken[0].voice.lang, 'de-DE');
    spoken[0].onend({});
    assert.equal(await result.ended, true);
  } finally {
    mock.timers.reset();
  }
});

test('a device voice that fails or falls silent halfway has broken off; a slow one gets its time', async () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const spoken = stubSpeech({ voices: [{ lang: 'de-DE', name: 'Anna' }] });
    let cancels = 0; globalThis.window.speechSynthesis.cancel = () => { cancels += 1; };
    const speech = await freshSpeech();
    const speak = async (text) => { const pending = speech.speakGermanChecked(text); await settle(); mock.timers.tick(1); return pending; };
    const line = 'Ich möchte einen Termin am Donnerstag um zehn Uhr, bitte.';
    const silent = await speak(line);
    let how = null; silent.ended.then((value) => { how = value; });
    mock.timers.tick(12000); await settle();
    assert.equal(how, null, 'a very slow voice is still speaking');
    const before = cancels;
    mock.timers.tick(8000); await settle();
    assert.equal(how, 'broken', 'some engines never say that they are done');
    assert.equal(cancels, before + 1, 'and it does not go on in the next step');
    const failed = await speak(line);
    spoken.at(-1).onerror({ error: 'audio-hardware' });
    assert.equal(await failed.ended, 'broken');
    const stopped = await speak(line);
    speech.stopSound();
    spoken.at(-1).onerror({ error: 'interrupted' }); // what a browser says to our own stop
    assert.equal(await stopped.ended, false);
  } finally {
    mock.timers.reset();
  }
});

test('an engine that accepts the line and never speaks is a failure, not a success', async () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    stubSpeech({ voices: [{ lang: 'de-DE', name: 'Anna' }], starts: false });
    const pending = speakGermanChecked('Guten Tag');
    await Promise.resolve();
    mock.timers.tick(3100);
    assert.deepEqual(await pending, { ok: false, reason: 'did-not-start' });
  } finally {
    mock.timers.reset();
  }
});

// ── one voice at a time, the recording first, the browser's voice as the emergency exit ─────────────────

test('a recording that starts is reported as one, plays at its own pace, and tells when it is over', async () => {
  const spoken = stubSpeech({ voices: [{ lang: 'de-DE', name: 'Anna' }] });
  const { log, made } = stubPlayer();
  const speech = await freshSpeech();
  const [id, key] = Object.entries(manifest.lektionen).flatMap(([l, clips]) => Object.entries(clips).map(([k, e]) => [l, k, e.rate])).find(([, , rate]) => rate === 0.75);
  const result = await speech.playChecked(id, key, 'egal');
  assert.deepEqual(result, { ok: true, source: 'recording' });
  assert.deepEqual(log, ['new player', `play ${manifest.lektionen[id][key].url} ×0.75`]);
  assert.equal(made[0].preservesPitch, true, 'slower, not deeper');
  let over = null;
  result.ended.then((complete) => { over = complete; });
  await Promise.resolve();
  assert.equal(over, null, 'still playing');
  made[0].finish();
  assert.equal(await result.ended, true, 'played to its end');
  await speech.playChecked(id, key, 'egal', { slow: true });
  assert.equal(log.at(-1), `play ${manifest.lektionen[id][key].url} ×0.6`);
  assert.equal(made.length, 1, 'one player for the page: a phone lets it go on after the first tap');
  assert.equal(spoken.length, 0, 'the computer voice stayed out of it');
});

test('a new sound ends the one before it, and nothing is ever said twice at once', async () => {
  const cancels = [];
  const spoken = stubSpeech({ voices: [{ lang: 'de-DE', name: 'Anna' }] });
  globalThis.window.speechSynthesis.cancel = () => cancels.push(1);
  const { log } = stubPlayer((src) => (src === 'https://x/slow.m4a' ? 'silent' : 'plays'));
  const speech = await freshSpeech();
  const first = await speech.playRecordingChecked('https://x/a.m4a', 'eins');
  const second = await speech.playRecordingChecked('https://x/b.m4a', 'zwei');
  assert.equal(await first.ended, false, 'stopped, not finished');
  assert.deepEqual(log.slice(1), ['play https://x/a.m4a ×1', 'pause https://x/a.m4a', 'play https://x/b.m4a ×1']);
  // The computer voice ends a recording …
  const tts = await speech.speakGermanChecked('drei');
  assert.equal(await second.ended, false);
  assert.equal(log.at(-1), 'pause https://x/b.m4a');
  // … and a recording ends the computer voice.
  const before = cancels.length;
  await speech.playRecordingChecked('https://x/c.m4a', 'vier');
  assert.ok(cancels.length > before);
  assert.equal(await tts.ended, false);
  // A sound that is still loading when the next one is pressed says so. It is no failure, and it never speaks later.
  const waiting = speech.playRecordingChecked('https://x/slow.m4a', 'fünf');
  const next = speech.playRecordingChecked('https://x/d.m4a', 'sechs');
  assert.deepEqual(await waiting, { ok: false, reason: 'cancelled' });
  assert.deepEqual(await next, { ok: true, source: 'recording' });
  assert.deepEqual(spoken.map((u) => u.text), ['drei']);
  speech.stopSound();
  assert.equal(log.at(-1), 'pause https://x/d.m4a', 'leaving the screen is silence');
});

test('a device voice that waited for the browser\u2019s list of voices never speaks over a newer sound', async () => {
  const spoken = stubSpeech();
  let arrived; let voices = [];
  Object.assign(globalThis.window.speechSynthesis, { getVoices: () => voices, addEventListener: (_, tell) => { arrived = tell; } });
  stubPlayer();
  const speech = await freshSpeech();
  const old = speech.speakGermanChecked('eins');
  assert.deepEqual(await speech.playRecordingChecked('https://x/b.m4a', 'zwei'), { ok: true, source: 'recording' });
  voices = [{ lang: 'de-DE', name: 'Anna' }]; arrived();
  assert.deepEqual(await old, { ok: false, reason: 'cancelled' });
  assert.equal(spoken.length, 0);
});

test('a recording that the phone or a headset pauses has broken off, and does not go on behind the screen\u2019s back', async () => {
  stubSpeech({ voices: [{ lang: 'de-DE', name: 'Anna' }] });
  const { log, made } = stubPlayer();
  const speech = await freshSpeech();
  const first = await speech.playRecordingChecked('https://x/a.m4a', 'eins');
  made[0].pausedFromOutside();
  assert.equal(await speech.failureOf(first), 'broken');
  made[0].playedFromOutside();
  assert.equal(log.at(-1), 'pause https://x/a.m4a', 'the screen offers „Try again“, nothing plays unannounced');
  const second = await speech.playRecordingChecked('https://x/b.m4a', 'zwei');
  made[0].finish();
  assert.equal(await speech.failureOf(second), null, 'the end is a pause too, but no break');
  const third = await speech.playRecordingChecked('https://x/c.m4a', 'drei');
  const fourth = await speech.playRecordingChecked('https://x/d.m4a', 'vier');
  await settle(); // the browser announces the pause of the third while the fourth is already on
  assert.equal(await third.ended, false);
  let how = null; fourth.ended.then((value) => { how = value; }); await settle();
  assert.equal(how, null, 'our own pause of the sound before it breaks nothing');
});

test('while the microphone is open nothing sounds, whoever asks; afterwards everything works again', async () => {
  const spoken = stubSpeech({ voices: [{ lang: 'de-DE', name: 'Anna' }] });
  const { log } = stubPlayer();
  const speech = await freshSpeech();
  const told = []; const unwatch = speech.watchMicrophone(() => told.push(speech.microphoneOpen()));
  const running = await speech.playRecordingChecked('https://x/a.m4a', 'eins');
  const release = speech.holdMicrophone();
  assert.equal(await running.ended, false, 'a sound pressed while the browser asked for the microphone ends');
  const quiet = log.length;
  const cancelled = { ok: false, reason: 'cancelled' };
  assert.deepEqual(await speech.playRecordingChecked('https://x/b.m4a', 'zwei'), cancelled);
  assert.deepEqual(await speech.speakGermanChecked('zwei'), cancelled);
  assert.deepEqual(await speech.playChecked('a1.1-l01', 'line-0', 'egal'), cancelled);
  assert.deepEqual(await speech.playWord(null, 'Tisch'), cancelled);
  assert.equal(log.length, quiet); assert.equal(spoken.length, 0);
  const second = speech.holdMicrophone();
  release(); release();
  assert.equal(speech.microphoneOpen(), true, 'another recorder still holds it, and giving back twice changes nothing');
  second();
  assert.deepEqual(told, [true, true, true, false]);
  unwatch(); speech.holdMicrophone()();
  assert.equal(told.length, 4);
  assert.deepEqual(await speech.playRecordingChecked('https://x/b.m4a', 'zwei'), { ok: true, source: 'recording' });
});

test('a recording or nothing: a conversation never gets the device\u2019s voice', async () => {
  const spoken = stubSpeech({ voices: [{ lang: 'de-DE', name: 'Anna' }] });
  stubPlayer(() => 'broken');
  const speech = await freshSpeech();
  assert.deepEqual(await speech.playChecked('a1.1-l01', 'line-0', 'egal', { deviceVoice: false }), { ok: false, reason: 'error' });
  assert.equal(spoken.length, 0);
});

test('a conversation is one sound: line after line, the end of the last is its end, and a line that fails ends it', async () => {
  stubSpeech({ voices: [{ lang: 'de-DE', name: 'Anna' }] });
  const lines = [0, 1, 2].map((index) => ({ index, de: 'egal' }));
  const urls = lines.map((line) => manifest.lektionen['a1.1-l01'][`line-${line.index}`].url);
  const start = async (load) => {
    const player = stubPlayer(load); const speech = await freshSpeech(); const now = [];
    const result = await speech.playLinesChecked('a1.1-l01', lines, (i) => now.push(i));
    const next = async (event = 'finish') => { player.made[0][event](); await settle(); };
    return { ...player, speech, now, result, next, heard: () => player.log.filter((row) => row.startsWith('play ')).map((row) => urls.indexOf(row.split(' ')[1])) };
  };
  const whole = await start();
  assert.deepEqual(whole.result, { ok: true, source: 'recording' });
  assert.deepEqual([whole.heard(), whole.now], [[0], [0]], 'the second line waits for the end of the first');
  await whole.next(); await whole.next();
  assert.deepEqual([whole.heard(), whole.now], [[0, 1, 2], [0, 1, 2]]);
  await whole.next();
  assert.equal(await whole.result.ended, true);
  assert.deepEqual(whole.now, [0, 1, 2, null]);

  const stopped = await start();
  stopped.speech.stopSound(); await settle();
  assert.equal(await stopped.result.ended, false);
  assert.deepEqual([stopped.heard(), stopped.now], [[0], [0, null]], 'it never goes on by itself');

  const paused = await start();
  await paused.next('pausedFromOutside');
  assert.equal(await paused.result.ended, 'broken');
  assert.deepEqual([paused.heard(), paused.now], [[0], [0, null]]);

  const missing = await start((src) => (src === urls[1] ? 'broken' : 'plays'));
  await missing.next();
  assert.equal(await missing.result.ended, 'broken', 'the second line does not come');
  assert.deepEqual([missing.heard(), missing.now], [[0], [0, 1, null]]);

  const none = await start(() => 'broken');
  assert.deepEqual(none.result, { ok: false, reason: 'error' });
  assert.deepEqual([none.heard(), none.now], [[], [0, null]]);
});

test('a recording that breaks off halfway says so: after an error, and when the rest of it does not come', async () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const spoken = stubSpeech({ voices: [{ lang: 'de-DE', name: 'Anna' }] });
    const { log, made } = stubPlayer();
    const speech = await freshSpeech();
    const first = await speech.playRecordingChecked('https://x/a.m4a', 'eins');
    made[0].onerror();
    assert.equal(await speech.failureOf(first), 'broken');
    assert.equal(spoken.length, 0, 'the computer voice does not start in the middle of a line');

    const second = await speech.playRecordingChecked('https://x/b.m4a', 'zwei');
    let over = null; second.ended.then((how) => { over = how; });
    made[0].onwaiting(); mock.timers.tick(4900); made[0].onplaying(); mock.timers.tick(20000); await Promise.resolve();
    assert.equal(over, null, 'a short wait is not the end');
    made[0].onwaiting(); mock.timers.tick(5100); await Promise.resolve();
    assert.equal(over, 'broken');
    assert.equal(log.at(-1), 'pause https://x/b.m4a', 'and it does not start again by itself later');

    const third = await speech.playRecordingChecked('https://x/c.m4a', 'drei');
    made[0].onwaiting(); made[0].finish(); mock.timers.tick(9000);
    assert.equal(await speech.failureOf(third), null, 'heard to the end');
    const fourth = await speech.playRecordingChecked('https://x/d.m4a', 'vier');
    speech.stopSound();
    assert.equal(await speech.failureOf(fourth), null, 'stopped by the learner');
    assert.equal(await speech.failureOf({ ok: false, reason: 'did-not-start' }), 'did-not-start');
  } finally {
    mock.timers.reset();
  }
});

test('a recording that does not load is spoken by the computer voice; one that waits for a tap is not', async () => {
  const spoken = stubSpeech({ voices: [{ lang: 'de-DE', name: 'Anna' }] });
  stubPlayer((src) => (src.includes('tap') ? 'needs-tap' : 'broken'));
  const speech = await freshSpeech();
  assert.deepEqual(await speech.playRecordingChecked('https://x/gone.m4a', 'Guten Tag'), { ok: true, source: 'tts' });
  assert.deepEqual(spoken.map((u) => [u.text, u.rate]), [['Guten Tag', 0.92]], 'once, not twice');
  assert.deepEqual(await speech.playRecordingChecked('https://x/tap.m4a', 'Guten Tag'), { ok: false, reason: 'did-not-start' });
  assert.equal(spoken.length, 1);
  // No recording, no German voice: the learner is told, in words.
  stubSpeech({ voices: [{ lang: 'en-US', name: 'English' }] });
  assert.deepEqual(await speech.playRecordingChecked('https://x/gone.m4a', 'Guten Tag'), { ok: false, reason: 'no-german-voice' });
});

test('a recording that never starts gives way to the computer voice after five seconds', async () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const spoken = stubSpeech({ voices: [{ lang: 'de-DE', name: 'Anna' }] });
    stubPlayer(() => 'silent');
    const speech = await freshSpeech();
    const pending = speech.playRecordingChecked('https://x/stuck.m4a', 'Guten Tag', { rate: 0.8, speechRate: 0.85 });
    mock.timers.tick(4900);
    await new Promise((resolve) => { setImmediate(resolve); });
    assert.equal(spoken.length, 0, 'a slow connection gets its time');
    mock.timers.tick(200);
    await new Promise((resolve) => { setImmediate(resolve); });
    mock.timers.tick(1);
    assert.deepEqual(await pending, { ok: true, source: 'tts' });
    assert.equal(spoken[0].rate, 0.85, 'at the speed this line asks of the computer voice');
  } finally {
    mock.timers.reset();
  }
});

test('the microphone and the next step silence the voice, and every play control goes through the one rule', () => {
  const recorder = read('src/components/lesson/ReadAloudLine.jsx');
  assert.match(recorder, /stopSound\(\);[\s\S]{0,400}getUserMedia/, 'the model voice must not be recorded as the learner');
  assert.match(recorder, /lockRef\.current = holdMicrophone\(\);\s*recorder\.start\(\);/, 'silence and the lock come with the microphone, not with the question for it: an ignored question would lock every sound');
  assert.match(recorder.slice(recorder.indexOf('const releaseMic'), recorder.indexOf('useEffect(')), /lockRef\.current\?\.\(\);/, 'and end wherever the microphone is given back');
  assert.match(read('src/pages/lesson/LessonPlayerPage.jsx'), /useEffect\(\(\) => stopSound, \[stageIndex, itemIndex\]\);/);
  assert.match(read('src/pages/lesson/CheckpointPage.jsx'), /useEffect\(\(\) => stopSound, \[index, phase\]\);/);
  assert.match(read('src/pages/lesson/ReviewPage.jsx'), /useEffect\(\(\) => stopSound, \[card\]\);/);
  // A sound that made way for another one is never shown as a failure.
  assert.match(read('src/components/lesson/PlayButton.jsx'), /if \(!reason \|\| reason === 'cancelled'\) return null;/);
  // Every screen with sound of its own uses the one hook. PhonetikStage and DialogStage belong to the older flow, which
  // no A1 Lektion has any more.
  for (const screen of ['lesson/PlayButton', 'lesson/PlayLines', 'lesson/WortfeldStage', 'lesson/ReviewCard', 'vocab/SrsTrainer', 'WordCard', 'SentenceCard']) {
    const src = read(`src/components/${screen}.jsx`);
    assert.match(src, /usePlayback\(/, screen);
    assert.doesNotMatch(src, /new Audio\(|SpeechSynthesisUtterance/, screen);
  }
  for (const screen of ['PhonetikStage', 'DialogStage']) {
    const src = read(`src/components/lesson/${screen}.jsx`);
    assert.equal(src.split('.then(failureOf).then(setAudioFail);').length - 1, 1, screen);
    assert.ok(src.includes('<AudioFailureNotice reason={audioFail} />'), screen);
  }
});

test('the listening part of the A1 final tests plays the track in the voices of the lessons', async () => {
  const { default: finalAudio } = await import('../src/data/courseTests/finalAudio.js');
  const { COURSE_TESTS } = await import('../src/data/courseTests/index.js');
  for (const level of ['a1.1', 'a1.2']) {
    const parts = COURSE_TESTS.find((t) => t.level === level).mock.sections.flatMap((s) => s.parts || []).filter((p) => p.type === 'listening');
    assert.deepEqual(parts.map((p) => p.audioUrl), [finalAudio[level]], level);
    assert.match(finalAudio[level], /^https:\/\/omqyueddktqeyrrqvnyq\.supabase\.co\/storage\/v1\/object\/public\/audio\/course\/a1\/[0-9a-f]{16}\.m4a$/);
  }
  assert.match(read('src/pages/Modelltest/ModelltestRun.jsx'), /const audioUrl = part\.audioUrl \|\| getAudioUrl\(/, 'every other test keeps its own file');
});

test('the final check lets the learner hear its answer wherever it shows it', () => {
  const stage = read('src/components/lesson/CheckStage.jsx');
  // After a wrong answer, and after two answers nobody could judge; never beside the first words of an answer.
  assert.equal(stage.match(/\{hearModel\}/g).length, 1);
  assert.match(stage, /\{outcome \? modelAnswer\(turn\) : start\.text\}<\/p>\n\s+\{outcome && hearModel\}/);
  assert.match(stage, /const hearModel = \(turn\.example \|\| !ownAnswer\(turn\)\) && !turn\.listen &&/, 'an answer with the own name has no recording');
});

test('a review card plays the recording of its Lektion, for a sentence and for a word', () => {
  const l3 = CURRICULUM_A12.lektionen[2];
  assert.deepEqual(cardClip('a1.2', `sentence:${l3.id}:1`, { speak: l3.dialog.lines[1].de, lektionNr: 3 }), { lektionId: l3.id, key: 'line-1', text: l3.dialog.lines[1].de });
  const word = l3.wortfeld[0].de || l3.wortfeld[0].word;
  assert.deepEqual(cardClip('A1.2', 'word:any-id', { speak: word, lektionNr: 3 }), { lektionId: l3.id, key: null, text: word });
  assert.equal(cardClip('a1.2', 'word:any-id', { speak: 'ein Wort, das es nicht gibt', lektionNr: 3 }), null);
  assert.equal(cardClip('b1.1', 'sentence:b1.1-l01:0', { speak: 'x', lektionNr: 1 }), null, 'a level without a list');
  assert.equal(cardClip('a1.1', 'nonsense', { speak: 'x' }), null);
  assert.equal(cardClip('a1.1', null, null), null);
});

test('the labels say that the voice is an AI voice, and the sound step warns only about the computer voice', async () => {
  const { STRINGS } = await import('../src/lib/lesson/strings.js');
  assert.equal(STRINGS.en['audio.recorded'], 'AI recording');
  assert.equal(STRINGS.de['audio.recorded'], 'KI-Aufnahme');
  assert.match(STRINGS.en['wortfeld.audioBadge.recordings'], /AI recordings/);
  assert.match(STRINGS.de['wortfeld.audioBadge.recordings'], /KI-Aufnahmen/);
  for (const { curriculum } of RECORDED) for (const l of curriculum.lektionen) for (const item of buildSoundItems(l, nounsOf([...CURRICULUM_A11.lektionen, ...curriculum.lektionen]))) {
    assert.ok(audioFor(l.id, 'sound-0', item.text), `${l.id}: „${item.text}“ has no recording`);
    for (const said of [item.modelEn, item.modelDe, item.explanationEn, item.explanationDe]) assert.doesNotMatch(said, /computer voice|Computerstimme/i);
  }
  assert.match(read('src/components/lesson/SoundStage.jsx'), /const note = \(!recorded \|\| device\) && \(lang === 'de' \? item\.noteDe : item\.noteEn\);/);
});

test('listening items: no sound offers a way on, and reading the line is recorded as read, not heard', () => {
  const dictation = read('src/components/lesson/DictationItem.jsx');
  assert.match(dictation, /<PlayButton[^>]*onFallback=\{\(\) => setReadInstead\(true\)\}/);
  assert.match(dictation, /listened: heard && !readInstead/);
  const listen = read('src/components/lesson/ListenSelectItem.jsx');
  assert.match(listen, /<PlayButton[^>]*onFallback=\{onNext\}/, 'no sound: skip, never show the answer');
  for (const f of ['DialogStage', 'PhonetikStage', 'PretestStage', 'DictationItem', 'ListenSelectItem']) {
    assert.doesNotMatch(read(`src/components/lesson/${f}.jsx`), /\bplayLine\(/, `${f} uses the checked player`);
  }
  for (const lang of ['en', 'de']) {
    const strings = read('src/lib/lesson/strings.js');
    for (const key of ['audio.failed.no-german-voice', 'audio.failed.did-not-start', 'audio.slower', 'audio.retry']) {
      assert.ok((strings.match(new RegExp(`'${key.replace(/\./g, '\\.')}':`, 'g')) || []).length === 2, `${key} in both chrome languages (${lang})`);
    }
  }
});

// ── the guided Lektion: every line it speaks is planned, and found by its words ─────────────────────

/** Every German line a guided Lektion can ask the player to speak, in every sitting, as the player builds it. */
function guidedSpoken(lektion) {
  const { stages } = buildLesson({ curriculum: CURRICULUM_A11, lektion, pool: [], dueCards: [], attempt: 1 });
  const stage = (key) => stages.find((s) => s.key === key);
  const said = [];
  for (const chunk of stage('scene').chunks) {
    for (const line of chunk.lines) said.push(['scene line', line.de, `line-${line.index}`]);
    if (!chunk.say.ownName) said.push(['scene say', sayText(chunk.say)]);
  }
  for (const line of stage('fluency').lines) if (!line.ownName) said.push(['fluency', sayText(line)]);
  for (const item of stage('sound').items) said.push(['sound', item.text]);
  const check = stage('check')?.check;
  for (let retake = 0; check && retake < 6; retake += 1) {
    for (const turn of checkTurns(check, retake)) {
      if (turn.cue) said.push(['check cue', turn.cue.de]);
      if (turn.listen) said.push(['check listen', turn.spoken]);
      if (turn.spell) said.push(['check spell', turn.spoken]);
      if ((turn.example || !ownAnswer(turn)) && !turn.listen) said.push(['check answer', modelAnswer(turn)]);
    }
  }
  return said;
}

test('every line a guided Lektion speaks has a clip in the plan: under its key, or under its words', () => {
  let checked = 0;
  for (const lektion of CURRICULUM_A11.lektionen.filter((l) => l.flow === 'guided')) {
    // A manifest as the run would write it: one entry per planned key.
    const clips = Object.fromEntries(plan.filter((e) => e.lektionId === lektion.id).map((e) => [e.key, { url: `https://x/${e.path}` }]));
    for (const [where, text, key] of guidedSpoken(lektion)) {
      if (!text || text.includes('…')) continue; // the learner's own words: never a recording
      // A scene line has its place (`line-<i>`); every other line has only its words.
      assert.ok(key ? clips[key] : clipFor(clips, 'no-such-key', text), `${lektion.id} ${where}: no clip planned for „${text}“`);
      checked += 1;
    }
  }
  assert.ok(checked > 400, `the walk is not vacuous (${checked})`);
});

test('in a final check the partner beside the button speaks, where that recording exists', () => {
  const at = (url) => ({ url }); const words = 'Wie heißen Sie?';
  const both = { [textKey(words)]: at('model'), [partnerKey(words)]: at('partner') };
  for (const key of ['check-cue-0', 'check-listen-11']) assert.equal(clipFor(both, key, words), 'partner');
  for (const key of ['check-model-0', 'check-cue', 'scene-say-1', 'line-0', null, undefined]) assert.equal(clipFor(both, key, words), 'model', String(key));
  assert.equal(clipFor({ [textKey(words)]: at('model') }, 'check-cue-0', words), 'model', 'until the partner is recorded');
  assert.equal(clipFor(both, 'check-cue-0', 'Wie heißt du?'), null, 'and never another sentence');
});

test('the partners of the final checks: every line of every sitting is planned, and connected only from its own recording', () => {
  const lines = [CURRICULUM_A11, CURRICULUM_A12].flatMap(planPartners);
  assert.equal(new Set(lines.map((l) => l.lektionId)).size, 24);
  assert.ok(lines.length > 200 && lines.every((l) => l.key === partnerKey(l.text) && l.partner));
  const heard = new Set(lines.map((l) => `${l.lektionId}|${l.text}`)); // what CheckStage can put behind its buttons
  for (const { lektionen } of [CURRICULUM_A11, CURRICULUM_A12]) for (const lektion of lektionen) for (const retake of [0, 1, 2]) for (const turn of checkTurns(lektion.guided.check, retake)) {
    if (turn.cue?.de && !turn.cue.de.includes('…')) assert.ok(heard.has(`${lektion.id}|${turn.cue.de}`), turn.cue.de);
    if (turn.listen) assert.ok(heard.has(`${lektion.id}|${turn.spoken}`), turn.spoken);
  }
  const [one] = lines; const curriculum = { ...CURRICULUM_A11, lektionen: CURRICULUM_A11.lektionen.filter((l) => l.id === one.lektionId) };
  const run = (partner) => connect({ curriculum, bank: { m: { sha256: 'a'.repeat(64) }, p: { sha256: 'b'.repeat(64) } }, library: { clips: { m: { sha256: 'm', duration: 9 }, p: { sha256: 'p', duration: 9 } },
    sources: [{ id: 'm', src: `${one.lektionId}/${textKey(one.text)}`, text: one.text, voice: 'model' }, ...(partner ? [{ id: 'p', src: `${one.lektionId}/${one.key}`, text: partner, voice: 'partner' }] : [])] } });
  const voices = ({ lektionen }) => [lektionen[one.lektionId][textKey(one.text)]?.voice, lektionen[one.lektionId][one.key]?.voice];
  assert.deepEqual(voices(run(one.text)), ['model', 'partner'], 'both stand in the list, each under its own key');
  assert.deepEqual(voices(run(null)), ['model', undefined]);
  assert.ok(run(null).report.every((r) => r.kind !== 'check'), 'a partner without a recording is no missing recording: the model reader says the line');
  assert.deepEqual(voices(run('Ganz andere Worte.')), ['model', undefined]);
});

test('a clip found by its words is the clip of exactly those words', () => {
  assert.equal(textKey('Was ist dein Hobby?'), textKey('  Was ist  dein Hobby? '), 'spacing is not a different sentence');
  assert.notEqual(textKey('Was ist dein Hobby?'), textKey('Was ist dein Hobby'), 'punctuation is: it changes how the line is spoken');
  assert.notEqual(textKey('Tanzt du gern?'), textKey('Kochst du gern?'));
  assert.match(textKey('Guten Tag!'), /^t-[a-z0-9]+$/);
  const clips = { 'line-0': { url: 'https://x/line-0.mp3' }, [textKey('Tanzt du gern?')]: { url: 'https://x/t.mp3' } };
  assert.equal(clipFor(clips, 'line-0', 'anything'), 'https://x/line-0.mp3', 'a key of its own wins');
  assert.equal(clipFor(clips, 'check-cue-4', 'Tanzt du gern?'), 'https://x/t.mp3');
  assert.equal(clipFor(clips, 'check-cue-4', 'Kochst du gern?'), null, 'a retake with another sentence gets no recording of the first');
  assert.equal(clipFor(clips, 'check-cue-4'), null, 'no words given, no guess');
  assert.equal(clipFor(undefined, 'line-0', 'x'), null);
  const keys = new Set();
  for (const e of plan.filter((p) => p.kind === 'say' || p.kind === 'alias')) {
    assert.equal(e.key, textKey(e.text), 'a guided clip is filed under the key of its words');
    assert.ok(!keys.has(`${e.lektionId}|${e.key}`), `two texts under one key in ${e.lektionId}`);
    keys.add(`${e.lektionId}|${e.key}`);
  }
});

test('a heard number and a spelled name are recorded slower than a dialogue line', () => {
  const listen = plan.filter((e) => e.rate === RATE_LISTEN);
  const spell = plan.filter((e) => e.rate === RATE_SPELL);
  assert.ok(listen.length > 0 && spell.length > 0);
  assert.match(ssml('7', VOICE_DEFAULT, RATE_LISTEN), /<prosody rate="-20%">7<\/prosody>/);
  assert.match(ssml('A-N-A.', VOICE_DEFAULT, RATE_SPELL), /<prosody rate="-30%">/);
  assert.match(ssml('Guten Tag.', VOICE_DEFAULT), new RegExp(`<prosody rate="${RATE}">`), 'everything else keeps the course rate');
});

test('after a run the manifest holds the plan: repeated keys filled, failed and rewritten ones left out', () => {
  const l7 = plan.filter((e) => e.lektionId === 'a1.1-l07');
  const alias = l7.find((e) => e.kind === 'alias');
  const said = l7.find((e) => e.kind === 'say');
  const clip = (e) => ({ url: `https://x/${e.path}`, sha1: sha1(e.text), voice: e.voice });
  // Everything rendered: every planned key of the Lektion ends up in the manifest, an alias with its source's file.
  const all = { 'a1.1-l07': Object.fromEntries(l7.filter((e) => e.kind !== 'alias').map((e) => [e.key, clip(e)])) };
  assert.equal(settleManifest(all, plan), 0);
  assert.deepEqual(Object.keys(all['a1.1-l07']).sort(), l7.map((e) => e.key).sort());
  assert.deepEqual(all['a1.1-l07'][alias.key], all['a1.1-l07'][alias.aliasOf]);
  // The source render failed, or it was rendered from other words: the alias stays out.
  const failed = { 'a1.1-l07': { [said.key]: clip(said) } };
  settleManifest(failed, plan);
  assert.equal(failed['a1.1-l07'][alias.key], undefined);
  const stale = { 'a1.1-l07': { [alias.aliasOf]: { ...clip(alias), sha1: sha1('an older line') }, [alias.key]: clip(alias) } };
  settleManifest(stale, plan);
  assert.equal(stale['a1.1-l07'][alias.key], undefined, 'a clip of older words is not repeated under the new words');
  // A sentence the course no longer says, and a Lektion left with nothing, leave the manifest.
  const gone = { 'a1.1-l07': { [said.key]: clip(said), 't-gone': clip(said), 'line-99': clip(said) }, 'a1.1-l99': { 'line-0': clip(said) } };
  assert.equal(settleManifest(gone, plan), 3);
  assert.deepEqual(Object.keys(gone), ['a1.1-l07']);
  assert.deepEqual(Object.keys(gone['a1.1-l07']), [said.key]);
});
