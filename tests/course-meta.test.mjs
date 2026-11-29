// Guard suite for the A1.1 orientation layer (src/data/curricula/a11.meta.js).
//
// The meta file is English chrome around a German course, and the two can
// drift in exactly the ways this suite pins: a Lektion without an intro, a
// can-do list rendered with one line missing, a chapter that skips or repeats
// a Lektion, a "character" who never speaks, and an hour figure that was typed
// rather than derived. None of these would be caught by lint or by the
// curriculum validator, which only reads a11.js.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import * as lucideIcons from 'lucide-react';
import { A11_META, LANDESKUNDE, outcomeLineEn, chapterGroups, charactersOf, weeklyEstimate, WORTFELD_ICONS, WORTFELD_ICON_FALLBACK } from '../src/data/curricula/a11.meta.js';
import { CURRICULUM_A11 } from '../src/data/curricula/a11.js';
import { CURRICULA } from '../src/data/curricula/index.js';
import { CURRICULUM_META } from '../src/data/curricula/meta.js';
import { OWN_ICONS, WORTFELD_ICON_COMPONENTS } from '../src/components/lesson/wortfeldIcons.js';
import { curriculumPath } from '../src/data/curricula/index.js';
import { SUSTAINABLE_PER_WEEK } from '../src/lib/course/plan.js';
import { abschlusstestA11 } from '../src/data/courseTests/abschlusstestA11.js';
import buildLesson from '../src/lib/lesson/buildLesson.js';

const LEKTIONEN = CURRICULUM_A11.lektionen;
const NRS = LEKTIONEN.map((l) => l.nr);

test('every speaker in a curriculum with meta has an authored role in both languages', () => {
  for (const [level, meta] of Object.entries(CURRICULUM_META)) {
    const speakers = new Set(CURRICULA[level].lektionen.flatMap((l) => l.dialog.lines.map((line) => line.speaker.trim())).filter(Boolean));
    assert.deepEqual(new Set(meta.characters.map((c) => c.name)), speakers, level);
    for (const person of meta.characters) {
      for (const field of ['roleEn', 'roleDe']) {
        assert.ok(person[field]?.trim(), `${level} ${person.name}: ${field} is empty`);
        assert.doesNotMatch(person[field], /^(?:Appears in Lektion \d+\.|Kommt in Lektion \d+ vor\.)$/, `${level} ${person.name}: author ${field}`);
      }
    }
    for (const chapter of meta.chapters) assert.ok(chapter.storyEn?.trim(), `${level} chapter ${chapter.nr}: author storyEn`);
  }
});

/** Every English string the meta file exposes, flattened, so the character ban covers all of it. */
function englishStrings(meta) {
  const out = [];
  out.push(meta.aboutEn);
  for (const c of meta.chapters) out.push(c.titleEn, c.storyEn);
  for (const c of meta.characters) out.push(c.roleEn);
  for (const notes of Object.values(LANDESKUNDE)) for (const n of notes) out.push(n.titleEn, n.bodyEn);
  for (const intro of Object.values(meta.lektionIntro)) out.push(intro.situationEn, ...intro.canDoEn);
  out.push(...meta.outcomesEn);
  for (const s of meta.howItWorksEn.steps) out.push(s.label, s.descriptionEn);
  return out;
}

// ---------------------------------------------------------------------------
// 1. Lektion intros
// ---------------------------------------------------------------------------

test('every A1.1 Lektion has an intro and no intro points at a Lektion that does not exist', () => {
  const ids = LEKTIONEN.map((l) => l.id);
  for (const id of ids) {
    assert.ok(A11_META.lektionIntro[id], `missing lektionIntro for ${id}`);
    assert.ok(A11_META.lektionIntro[id].situationEn.trim().length > 0, `${id} needs a situationEn`);
  }
  assert.deepEqual(Object.keys(A11_META.lektionIntro).sort(), [...ids].sort(), 'intro keys must be exactly the Lektion ids');
});

test('canDoEn is parallel to canDo for every Lektion — same length, same order, nothing empty', () => {
  for (const l of LEKTIONEN) {
    const en = A11_META.lektionIntro[l.id].canDoEn;
    assert.ok(Array.isArray(en), `${l.id} canDoEn must be an array`);
    assert.equal(en.length, l.canDo.length, `${l.id}: canDoEn has ${en.length} lines, canDo has ${l.canDo.length}`);
    en.forEach((line, i) => {
      assert.match(line, /^I can /, `${l.id} canDoEn[${i}] must start with "I can" (renders "${l.canDo[i]}")`);
      assert.match(line, /\.$/, `${l.id} canDoEn[${i}] must end with a full stop`);
    });
  }
});

test('a German chunk quoted in a can-do is quoted in its English rendering too', () => {
  // „Guten Tag“, „Mir geht es gut, danke“, „hier“ … are what the learner will actually say;
  // an English line that drops them describes a different goal.
  const quoted = (s) => [...s.matchAll(/„([^“]+)“/g)].map((m) => m[1]);
  for (const l of LEKTIONEN) {
    l.canDo.forEach((de, i) => {
      const en = A11_META.lektionIntro[l.id].canDoEn[i];
      for (const chunk of quoted(de)) {
        assert.ok(en.includes(`„${chunk}“`), `${l.id} canDoEn[${i}] must keep the quoted chunk „${chunk}“`);
      }
    });
  }
});

// ---------------------------------------------------------------------------
// 2. Chapters
// ---------------------------------------------------------------------------

test('chapters partition the Lektionen exactly once, in order, cut at the checkpoints', () => {
  const flat = A11_META.chapters.flatMap((c) => c.lektionen);
  assert.deepEqual(flat, NRS, 'every Lektion nr once, in course order');
  A11_META.chapters.forEach((c, i) => {
    assert.equal(c.nr, i + 1);
    assert.ok(c.titleDe && c.titleEn && c.storyEn, `chapter ${c.nr} needs titleDe, titleEn and storyEn`);
    assert.doesNotMatch(c.titleEn, /^Chapter \d+$/, `chapter ${c.nr} still has the fallback title`);
    assert.doesNotMatch(c.titleEn, /Lektion \d/, `chapter ${c.nr} is named after a situation, not a Lektion range`);
  });
  // The grouping is the checkpoints', not a typed list.
  const expected = CURRICULUM_A11.checkpoints.map((cp, i) => {
    const prev = i === 0 ? 0 : CURRICULUM_A11.checkpoints[i - 1].afterLektion;
    return NRS.filter((nr) => nr > prev && nr <= cp.afterLektion);
  });
  assert.deepEqual(A11_META.chapters.map((c) => c.lektionen), expected);
  assert.equal(A11_META.chapters.length, CURRICULUM_A11.checkpoints.length, 'one chapter per checkpoint');
});

test('chapterGroups follows a moved checkpoint', () => {
  const moved = {
    ...CURRICULUM_A11,
    checkpoints: [
      { id: 'x-cp1', nr: 1, title: 'x', afterLektion: 4 },
      { id: 'x-cp2', nr: 2, title: 'x', afterLektion: 12 },
    ],
  };
  assert.deepEqual(chapterGroups(moved), [[1, 2, 3, 4], [5, 6, 7, 8, 9, 10, 11, 12]]);
});

// ---------------------------------------------------------------------------
// 3. Characters
// ---------------------------------------------------------------------------

test('every character is a real dialogue speaker, and every speaker is a character', () => {
  const speakers = new Map();
  for (const l of LEKTIONEN) {
    for (const line of l.dialog.lines) {
      if (!speakers.has(line.speaker)) speakers.set(line.speaker, []);
      const arr = speakers.get(line.speaker);
      if (!arr.includes(l.nr)) arr.push(l.nr);
    }
  }
  const names = A11_META.characters.map((c) => c.name);
  assert.deepEqual([...names].sort(), [...speakers.keys()].sort());
  for (const c of A11_META.characters) {
    assert.deepEqual(c.appearsIn, speakers.get(c.name), `${c.name}: appearsIn must equal the Lektionen they speak in`);
    assert.equal(c.firstLektion, c.appearsIn[0], `${c.name}: firstLektion is the first Lektion they speak in`);
    assert.doesNotMatch(c.roleEn, /^Appears in Lektion \d+\.$/, `${c.name} still has the fallback role — write one`);
  }
  // Ordered by first appearance, so the strip reads like the course.
  const firsts = A11_META.characters.map((c) => c.firstLektion);
  assert.deepEqual(firsts, [...firsts].sort((a, b) => a - b));
  // The cast the brief names is all there.
  for (const name of ['Ana', 'Tim', 'Lena', 'Frau Kaya', 'Herr Weber', 'Paul']) assert.ok(names.includes(name), `${name} missing`);
});

test('character roles repeat the stated facts and never invent a job for someone the course leaves blank', () => {
  // PERSONAS_A11 (scripts/validate-curriculum.mjs): only Ana (Studentin, Marokko) and Paul (Kellner)
  // carry a profession. A role line that gives Lena, Tim, Frau Kaya, Herr Weber, Frau Wolf or Herr
  // Schmidt a profession is a fact the course could later contradict (RULE 14).
  const byName = Object.fromEntries(A11_META.characters.map((c) => [c.name, c.roleEn]));
  assert.match(byName.Ana, /student/i);
  assert.match(byName.Ana, /Morocco/);
  assert.match(byName.Paul, /waiter/i);
  const professions = /\b(teacher|doctor|nurse|engineer|clerk|receptionist|secretary|cook|salesperson|shopkeeper)\b/i;
  for (const name of ['Lena', 'Tim', 'Frau Kaya', 'Herr Weber', 'Frau Wolf', 'Herr Schmidt']) {
    assert.doesNotMatch(byName[name], professions, `${name}: the course states no profession — describe the setting instead`);
  }
});

test('charactersOf reads a new speaker off the data with a neutral fallback role', () => {
  const extra = {
    ...CURRICULUM_A11,
    lektionen: [
      ...LEKTIONEN,
      { nr: 13, id: 'x-l13', dialog: { lines: [{ speaker: 'Frau Neu', de: 'Hallo.', en: 'Hello.' }] } },
    ],
  };
  const found = charactersOf(extra).find((c) => c.name === 'Frau Neu');
  assert.ok(found);
  assert.equal(found.firstLektion, 13);
  assert.match(found.roleEn, /Lektion 13/);
});

// ---------------------------------------------------------------------------
// 4. Outcomes
// ---------------------------------------------------------------------------

test('the six outcomes are can-dos the course teaches, not marketing', () => {
  assert.equal(A11_META.outcomesEn.length, 6);
  const all = new Set(Object.values(A11_META.lektionIntro).flatMap((i) => i.canDoEn.map(outcomeLineEn)));
  const allDe = new Set(LEKTIONEN.flatMap((l) => l.canDo));
  assert.equal(A11_META.outcomesDe.length, 6, 'the same six in Deutsch-Modus');
  for (const line of A11_META.outcomesDe) assert.ok(allDe.has(line), `"${line}" is not one of the course's can-dos`);
  for (const line of A11_META.outcomesEn) {
    assert.ok(all.has(line), `outcome "${line}" is not one of the course's can-dos`);
    // The list continues „By the end of A1.1 you can …": it read „you can say where I come from".
    assert.doesNotMatch(line, /\b(I|my|me)\b/, `outcome "${line}" speaks as the learner`);
    assert.doesNotMatch(line, /\b(pass the|fluent|guarantee|in \d+ (days|weeks)|get a job|visa)\b/i, `outcome "${line}" reads as a promise`);
  }
  assert.equal(new Set(A11_META.outcomesEn).size, 6, 'no outcome twice');
});

// ---------------------------------------------------------------------------
// 5. Time — derived, never typed
// ---------------------------------------------------------------------------

test('weeklyEstimate derives from the path minutes and the sustainable pace', () => {
  const est = weeklyEstimate();
  // The final test's length is its own sections' sum, one value (the independent score, 2026-11-20: 65 vs 40).
  const testMinutes = abschlusstestA11.sections.reduce((a, s) => a + s.minutes, 0);
  const path = curriculumPath(CURRICULUM_A11, { testMinutes });
  assert.equal(curriculumPath(CURRICULUM_A11).at(-1).minutes, null, 'no typed number for the final test');
  const sum = (kind) => path.filter((n) => n.kind === kind).reduce((a, n) => a + n.minutes, 0);
  assert.equal(est.lektionMinutes, LEKTIONEN.reduce((a, l) => a + l.minutes, 0));
  assert.equal(est.checkpointMinutes, sum('checkpoint'));
  assert.equal(est.finalTestMinutes, sum('leveltest'));
  assert.equal(est.totalMinutes, est.lektionMinutes + est.checkpointMinutes + est.finalTestMinutes);
  assert.equal(est.units, path.length);
  assert.equal(est.unitsPerWeek, SUSTAINABLE_PER_WEEK);
  assert.equal(est.weeks, Math.ceil(path.length / SUSTAINABLE_PER_WEEK));
  assert.equal(est.minutesPerWeek, Math.round(est.totalMinutes / est.weeks));
  assert.equal(est.hoursPerWeek, Math.round((est.minutesPerWeek / 60) * 10) / 10);
  assert.equal(est.minutesPerLektion, Math.round(est.lektionMinutes / LEKTIONEN.length));
  assert.equal(A11_META.howItWorksEn.minutesPerLektion, est.minutesPerLektion);
  assert.equal(A11_META.weeklyEstimate, weeklyEstimate);
});

test('weeklyEstimate moves when the minutes move (it is not a typed figure)', () => {
  const base = weeklyEstimate();
  const doubled = { ...CURRICULUM_A11, lektionen: LEKTIONEN.map((l) => ({ ...l, minutes: l.minutes * 2 })) };
  const est = weeklyEstimate(doubled);
  assert.equal(est.lektionMinutes, base.lektionMinutes * 2);
  assert.equal(est.minutesPerLektion, base.minutesPerLektion * 2);
  assert.ok(est.hoursPerWeek > base.hoursPerWeek, 'hours per week must rise with the minutes');
  assert.equal(est.weeks, base.weeks, 'the week count follows the unit count, not the minutes');
  // And the pace: half the units a week, twice the weeks.
  const slower = weeklyEstimate(CURRICULUM_A11, SUSTAINABLE_PER_WEEK / 5);
  assert.equal(slower.weeks, Math.ceil(base.units / 1));
  assert.ok(slower.hoursPerWeek < base.hoursPerWeek);
});

// ---------------------------------------------------------------------------
// 6. How it works
// ---------------------------------------------------------------------------

// I1 (2026-11-23): the row listed the ten legacy stages while every A1.1 Lektion runs the guided
// ones (scene, sounds, reading, from memory, final check). The rule: the row IS the guided run, in
// its order — every Lektion's built stage kinds (with a card due, so the warm-up is in) are the row
// minus what that Lektion lacks, and every row is a stage some Lektion runs.
test('the how-it-works row names the guided stages in the order the player runs them', () => {
  const keys = A11_META.howItWorksEn.steps.map((s) => s.key);
  const pool = JSON.parse(readFileSync(new URL('../src/data/lessonPools/a11.json', import.meta.url), 'utf8'));
  const run = new Set();
  for (const l of LEKTIONEN) {
    const kinds = buildLesson({ curriculum: CURRICULUM_A11, lektion: l, pool, dueCards: [{ cardKey: 'due' }] }).stages.map((s) => s.kind);
    assert.deepEqual(kinds, keys.filter((k) => kinds.includes(k)), `${l.id}: the course home must list its stages in their order`);
    kinds.forEach((k) => run.add(k));
  }
  assert.deepEqual(keys.filter((k) => !run.has(k)), [], 'the row names a stage no Lektion runs');
  for (const s of A11_META.howItWorksEn.steps) {
    // German compounds carry a soft hyphen where they may break.
    for (const label of [s.label, ...s.labelDe.split('\u00AD')]) assert.ok(label.length <= 12, `${s.key}: label "${label}" is too long for a row`);
    for (const line of [s.descriptionEn, s.descriptionDe]) {
      const words = line.trim().split(/\s+/).length;
      assert.ok(words <= 10, `${s.key}: description has ${words} words, max 10`);
    }
  }
});

// 2026-11-25: sixteen steps in five columns left the last card alone in its row.
test('no how-it-works card stands alone: every column count of its grid divides the number of steps', () => {
  const src = readFileSync(new URL('../src/components/course/CourseWelcome.jsx', import.meta.url), 'utf8');
  const grid = src.match(/<ol className="([^"]*\bgrid-cols-[^"]*)"/)[1];
  const columns = [...grid.matchAll(/grid-cols-(\d+)/g)].map((m) => Number(m[1]));
  assert.ok(columns.length >= 2, grid);
  for (const n of columns) assert.equal(A11_META.howItWorksEn.steps.length % n, 0, `${A11_META.howItWorksEn.steps.length} cards in ${n} columns`);
});

// ---------------------------------------------------------------------------
// 7. Hygiene
// ---------------------------------------------------------------------------

test('no English string carries markup or heading characters', () => {
  const all = englishStrings(A11_META);
  assert.ok(all.length > 60, 'the string sweep did not load');
  for (const s of all) {
    assert.equal(typeof s, 'string');
    assert.doesNotMatch(s, /[<>#]/, `"${s}" contains < > or #`);
    assert.ok(s.trim().length > 0, 'empty English string');
  }
});

test('the meta file types no hour figure of its own', () => {
  // The only hours a learner sees come from weeklyEstimate(); a literal like "5.8 h" or
  // "54 hours" in this file would be the retyped figure tests/claims.test.mjs exists to prevent.
  const src = readFileSync(new URL('../src/data/curricula/a11.meta.js', import.meta.url), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .split('\n')
    .filter((line) => !/^\s*\/\//.test(line))
    .join('\n');
  assert.doesNotMatch(src, /\d+([.,]\d+)?\s*(h\b|hours?|Stunden)/, 'an hour figure is typed in a11.meta.js');
  assert.doesNotMatch(src, /minutesPerLektion:\s*\d/, 'minutesPerLektion must be derived');
});

// ---------------------------------------------------------------------------
// 8. What the intro screen and the course home read (Wave 1, 2026-09-19)
// ---------------------------------------------------------------------------

test('every Lektion has at least one dialogue speaker in the cast, so the IntroStage strip is never empty', () => {
  for (const l of LEKTIONEN) {
    const cast = A11_META.characters.filter((c) => c.appearsIn.includes(l.nr));
    assert.ok(cast.length > 0, `Lektion ${l.nr} has no character with appearsIn including it`);
    for (const c of cast) assert.ok(c.roleEn.trim().length > 0, `${c.name} has an empty roleEn`);
  }
});

test('chapters carry the three banner fields the course home renders, and each Lektion sits in exactly one chapter', () => {
  for (const c of A11_META.chapters) {
    assert.ok(c.titleEn.trim() && c.titleDe.trim() && c.storyEn.trim(), `chapter ${c.nr} is missing titleEn / titleDe / storyEn`);
    assert.ok(Array.isArray(c.lektionen) && c.lektionen.length > 0, `chapter ${c.nr} has no Lektionen`);
  }
  for (const nr of NRS) {
    assert.equal(A11_META.chapters.filter((c) => c.lektionen.includes(nr)).length, 1, `Lektion ${nr} must be in exactly one chapter`);
  }
});

// ---------------------------------------------------------------------------
// 9. WORTFELD_ICONS — Wortfeld picture cards (Wave 2, 2026-09-19)
// ---------------------------------------------------------------------------

test('every Wortfeld word of every A1.1 Lektion has a WORTFELD_ICONS entry', () => {
  for (const l of LEKTIONEN) {
    for (const w of l.wortfeld || []) {
      const key = w.word;
      assert.ok(
        Object.prototype.hasOwnProperty.call(WORTFELD_ICONS, key),
        `Lektion ${l.nr} word "${key}" has no WORTFELD_ICONS entry`,
      );
    }
  }
});

test('every WORTFELD_ICONS value, and the fallback, resolve to a real lucide-react icon, or to one the course draws', () => {
  // „der Tisch" showed lucide's Table2, a spreadsheet (browser walk 2026-11-25).
  assert.ok(Object.hasOwn(OWN_ICONS, WORTFELD_ICONS.Tisch));
  assert.ok(![...Object.values(WORTFELD_ICONS)].some((name) => /^Table(?!t)/.test(name)), 'no spreadsheet icon');
  const names = new Set([...Object.values(WORTFELD_ICONS), WORTFELD_ICON_FALLBACK]);
  assert.ok(names.size > 0);
  for (const name of names) {
    const icon = lucideIcons[name] || OWN_ICONS[name];
    // lucide-react icons are forwardRef components: functions under CJS, objects under ESM.
    assert.ok(
      typeof icon === 'function' || (typeof icon === 'object' && icon !== null),
      `"${name}" does not resolve in lucide-react`,
    );
  }
});

test('every WORTFELD_ICONS value, and the fallback, is in the by-name icon map WortfeldStage draws from', () => {
  // The map exists so lucide-react can be tree-shaken (a namespace import put
  // all ~1,300 icons in the lesson player chunk). A name missing here would
  // silently render the fallback icon instead of the word's own.
  const names = new Set([...Object.values(WORTFELD_ICONS), WORTFELD_ICON_FALLBACK]);
  const missing = [...names].filter((name) => !Object.prototype.hasOwnProperty.call(WORTFELD_ICON_COMPONENTS, name));
  assert.deepEqual(missing, [], `add to src/components/lesson/wortfeldIcons.js: ${missing.join(', ')}`);
  for (const [name, icon] of Object.entries(WORTFELD_ICON_COMPONENTS)) {
    assert.equal(icon, OWN_ICONS[name] || lucideIcons[name], `"${name}" in wortfeldIcons.js must be lucide-react's ${name}`);
  }
});

test('WORTFELD_ICON_FALLBACK is a non-empty string naming a real icon', () => {
  assert.equal(typeof WORTFELD_ICON_FALLBACK, 'string');
  assert.ok(WORTFELD_ICON_FALLBACK.trim().length > 0);
});

// ---------------------------------------------------------------------------
// 10. WortfeldStage source pins (Wave 2, 2026-09-19)
// ---------------------------------------------------------------------------

test('WortfeldStage renders an icon circle, a flip toggle and a "show all English" control', () => {
  const src = readFileSync(new URL('../src/components/lesson/WortfeldStage.jsx', import.meta.url), 'utf8');
  assert.match(src, /bg-siegel-wash text-siegel/, 'the icon circle must use the siegel-wash/siegel token pair');
  assert.match(src, /aria-pressed=\{flipped\}/, 'the flip toggle must carry aria-pressed');
  assert.match(src, /wortfeld\.showAllEnglish/, 'must reference the show-all-English string key');
  assert.match(src, /wortfeld\.en/, 'a flipped card must render the text "EN" tag, not colour alone');
  assert.match(src, /WortfeldAudioBadge/, 'must keep an audio-source badge (one per stage since W3.4)');
  // Memory mode: a pressed toggle; the card's German (and the line that spells it) waits for the tap.
  assert.match(src, /aria-pressed=\{memory\}/);
  assert.match(src, /const german = memory \? flipped : !flipped;/);
  assert.match(src, /\{line && german && \(/);
});

test('the wortfeld string keys (EN tag, show/hide all English) exist in both chrome languages with no empty value', () => {
  const src = readFileSync(new URL('../src/lib/lesson/strings.js', import.meta.url), 'utf8');
  const keys = ['wortfeld.en', 'wortfeld.showAllEnglish', 'wortfeld.hideAllEnglish', 'wortfeld.memory'];
  for (const key of keys) {
    const matches = src.match(new RegExp(`'${key.replace('.', '\\.')}':\\s*'[^']+'`, 'g')) || [];
    assert.equal(matches.length, 2, `"${key}" must appear once in each of the en/de tables with a non-empty value`);
  }
});

// ---------------------------------------------------------------------------
// 11. Landeskunde notes (one per chapter, keyed by checkpoint/chapter nr)
// ---------------------------------------------------------------------------

test('every chapter has a Landeskunde note with both languages, both under 90 words, and a source', () => {
  const chapterNrs = A11_META.chapters.map((c) => c.nr);
  assert.deepEqual(Object.keys(LANDESKUNDE).map(Number).sort(), chapterNrs, 'LANDESKUNDE must have an entry for every chapter');
  for (const nr of chapterNrs) assert.ok(LANDESKUNDE[nr].length > 0, `chapter ${nr} has no Landeskunde note`);
  for (const [nr, note] of Object.entries(LANDESKUNDE).flatMap(([n, notes]) => notes.map((x) => [n, x]))) {
    // A note stands at its own chapter: the registration one stood at checkpoint 2, the flea market at 3.
    assert.ok(A11_META.chapters.find((c) => c.nr === Number(nr)).lektionen.includes(note.lektion), `"${note.titleDe}" is about Lektion ${note.lektion}, not chapter ${nr}`);
    for (const field of ['titleDe', 'titleEn', 'bodyEn', 'bodyDe', 'source']) {
      assert.ok(typeof note[field] === 'string' && note[field].trim().length > 0, `chapter ${nr}: "${field}" is empty`);
    }
    assert.ok(note.bodyEn.split(/\s+/).length <= 90, `chapter ${nr}: bodyEn over 90 words`);
    assert.ok(note.bodyDe.split(/\s+/).length <= 90, `chapter ${nr}: bodyDe over 90 words`);
    assert.ok(
      note.source === 'allgemein bekannt' || /^https:\/\//.test(note.source),
      `chapter ${nr}: source must be a real https URL or "allgemein bekannt"`,
    );
  }
});

test('Landeskunde notes carry no outcome promise or exam-fee figure', () => {
  const BANNED = /\b(garantiert|Erfolg garantiert|bestehen Sie sicher|€\s?\d|EUR\s?\d)\b/i;
  for (const [nr, note] of Object.entries(LANDESKUNDE).flatMap(([n, notes]) => notes.map((x) => [n, x]))) {
    for (const field of ['bodyEn', 'bodyDe']) {
      assert.ok(!BANNED.test(note[field]), `chapter ${nr}: "${field}" reads like an outcome promise or an exam fee figure`);
    }
  }
});

// ---------------------------------------------------------------------------
// Durations the learner is shown are an ESTIMATE from the Lektion's own steps (2026-10 review)
// ---------------------------------------------------------------------------

test('the duration estimate counts what the player actually builds, and no screen shows the 15-minute target as a duration', async () => {
  const { ESTIMATE_COUNTS, lektionMinutesEstimate, courseMinutesEstimate } = await import('../src/data/curricula/a11.meta.js');
  const { default: buildLesson, PRACTICE_SIZE } = await import('../src/lib/lesson/buildLesson.js');
  const pool = JSON.parse(readFileSync(new URL('../src/data/lessonPools/a11.json', import.meta.url), 'utf8'));
  assert.equal(ESTIMATE_COUNTS.practice, PRACTICE_SIZE);
  for (const l of LEKTIONEN) {
    const stages = buildLesson({ curriculum: CURRICULUM_A11, lektion: l, pool }).stages;
    assert.equal(stages.find((s) => s.kind === 'derived').items.length, ESTIMATE_COUNTS.derived, `L${l.nr}: derived count`);
    assert.equal(stages.find((s) => s.kind === 'practice').items.length, ESTIMATE_COUNTS.practice, `L${l.nr}: practice count`);
    const e = lektionMinutesEstimate(l);
    assert.ok(e.lo > l.minutes && e.hi > e.lo, `L${l.nr}: the estimate (${e.lo}–${e.hi}) is a range above the ${l.minutes}-minute design target`);
  }
  assert.deepEqual(A11_META.howItWorksEn.minutesEstimate, courseMinutesEstimate());
  const surfaces = {
    'src/components/lesson/IntroStage.jsx': /lektion\.minutes/,
    'src/pages/CurriculumHomePage.jsx': /\$\{current\.minutes\}|KIND_LABEL\[node\.kind\]\}\{node\.minutes/,
    'src/components/course/CourseWelcome.jsx': /how\.minutesPerLektion|hoursPerWeek/,
  };
  for (const [file, banned] of Object.entries(surfaces)) {
    assert.doesNotMatch(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), banned, `${file} shows the design target as a duration`);
  }
});

test('a checkpoint shows the range its own tasks give, counted on a built paper', async () => {
  const { CHECKPOINT_COUNTS, STEP_SECONDS, checkpointMinutesEstimate } = await import('../src/data/curricula/a11.meta.js');
  const { buildCheckpoint } = await import('../src/lib/checkpoint/buildCheckpoint.js');
  const pool = JSON.parse(readFileSync(new URL('../src/data/lessonPools/a11.json', import.meta.url), 'utf8'));
  for (const checkpoint of CURRICULUM_A11.checkpoints) {
    const items = Object.values(buildCheckpoint({ curriculum: CURRICULUM_A11, checkpoint, pool, seed: 'minutes' }));
    const of = (section, ...types) => items.filter((i) => i.section === section && (!types.length || types.includes(i.type))).length;
    assert.deepEqual({
      dictationLine: of('hoeren', 'dictation'), readQuestion: of('hoeren', 'multiple_choice') + of('lesen'), checkpointText: of('lesen'),
      practiceItem: of('bausteine'), derivedItem: of('schreiben', 'sentence_building'), writing: of('schreiben', 'graded_writing'), readAloudLine: of('sprechen'),
    }, CHECKPOINT_COUNTS, `checkpoint ${checkpoint.nr}`);
  }
  const e = checkpointMinutesEstimate();
  assert.ok(e.lo < e.hi && e.hi * 60 >= Object.entries(CHECKPOINT_COUNTS).reduce((a, [k, n]) => a + n * STEP_SECONDS[k][1], 0));
  assert.match(readFileSync(new URL('../src/pages/CurriculumHomePage.jsx', import.meta.url), 'utf8'), /checkpointMinutesEstimate\(\)/);
});

test('the guided estimate adds one checked meaning and say-it turn per chunk, retaining the legacy estimate elsewhere', async () => {
  const { lektionMinutesEstimate } = await import('../src/data/curricula/a11.meta.js');
  const l = LEKTIONEN[0];
  const legacy = lektionMinutesEstimate({ ...l, flow: undefined });
  const guided = lektionMinutesEstimate(l);
  assert.ok(guided.lo >= legacy.lo && guided.hi > legacy.hi, 'five-minute rounding may keep the low end in its original bucket');
  assert.deepEqual(lektionMinutesEstimate({ ...l, guided: undefined, flow: undefined }), legacy);
  const more = lektionMinutesEstimate({ ...l, guided: { ...l.guided, chunks: [...l.guided.chunks, ...l.guided.chunks] } });
  assert.ok(more.lo > guided.lo && more.hi > guided.hi, 'the estimate follows the data count');
  assert.equal(l.minutes, 15, 'the validator target is unchanged');
  // The final check counts, turn by turn, and so does a series that is shown before it is tested.
  const { STEP_SECONDS } = await import('../src/data/curricula/a11.meta.js');
  const seconds = (x) => x * 60;
  const noCheck = lektionMinutesEstimate({ ...l, guided: { ...l.guided, check: undefined } });
  assert.ok(guided.hi - noCheck.hi >= Math.floor((l.guided.check.turns.length * STEP_SECONDS.checkTurn[1]) / seconds(5)) * 5);
});
