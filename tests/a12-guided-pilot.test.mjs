import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { CURRICULA } from '../src/data/curricula/index.js';
import { CURRICULUM_A12 as c } from '../src/data/curricula/a12.js';
import buildLesson from '../src/lib/lesson/buildLesson.js';
import { checkTurns, courseLexicon, canDoShown } from '../src/lib/lesson/finalCheck.js';
import { stageInstructionEntries } from '../src/lib/lesson/stageArabic.js';
import { taskArabic } from '../src/lib/lesson/arabicHelp.js';
import { guidedFindings } from '../scripts/lib/guided-content.mjs';
import { migrateRun, packRun, unpackRun, RUN_MAX_AGE_MS, stageItemCounts } from '../src/lib/lesson/runState.js';
import { recapCanDo, canDoList } from '../src/lib/course/canDo.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const pool = JSON.parse(read('src/data/lessonPools/a12.json'));
const pilot = c.lektionen[0];
const build = (l = pilot, attempt = 1) => buildLesson({ curriculum: c, lektion: l, pool, attempt });

test('every guided Lektion covers its scene and can-dos while Lektionen 12–12 stay legacy', () => {
  assert.equal(pilot.flow, 'guided');
  assert.equal(pilot.guided.chunks.length, 5);
  assert.equal(pilot.guided.read.questions.length, 2);
  assert.equal(pilot.guided.check.turns.length, 8);
  assert.equal(pilot.wortfeld.length, 17, 'Nehmen Sie is the one added chunk for the tram instruction');
  assert.equal(c.lektionen[1].flow, 'guided');
  assert.equal(c.lektionen[2].flow, 'guided');
  assert.equal(c.lektionen[3].flow, 'guided');
  assert.equal(c.lektionen[4].flow, 'guided');
  assert.equal(c.lektionen[5].flow, 'guided');
  assert.equal(c.lektionen[6].flow, 'guided');
  assert.equal(c.lektionen[7].flow, 'guided');
  assert.equal(c.lektionen[8].flow, 'guided');
  assert.equal(c.lektionen[9].flow, 'guided');
  assert.equal(c.lektionen[10].flow, 'guided');
  for (const l of c.lektionen.slice(11)) assert.equal(l.flow, undefined);
  for (const curriculum of Object.values(CURRICULA)) {
    assert.deepEqual(guidedFindings(curriculum), []);
    for (const l of curriculum.lektionen.filter(l => l.flow === 'guided')) {
      const pin = lines => createHash('sha1').update(lines.map(x => x.speaker + ': ' + x.de).join('\n')).digest('hex').slice(0, 8);
      for (const chunk of l.guided.chunks) {
        assert.equal(chunk.meaningLines, pin(l.dialog.lines.slice(chunk.from, chunk.to)));
        assert.equal(chunk.meaning.optionsDe.length, chunk.meaning.options.length);
      }
      assert.ok(l.guided.check.repeat.length >= l.canDo.length);
      for (let round = 0; round < 3; round++) {
        const turns = checkTurns(l.guided.check, round);
        for (let i = 0; i < l.canDo.length; i++) assert.ok(turns.some(t => t.canDo === i), l.id + ' #' + i);
      }
    }
  }
  assert.match(pilot.dialog.setting, /Fest.*Ana.*Rathaus/);
  assert.match(pilot.nextHook.de, /Lektion 2.*Wohnungsanzeige/);
  assert.match(pilot.dialog.lines.at(-1).de, /keine U-Bahn/);
});

test('all guided A1.2 stage commands, reading questions and check variants have source-linked Arabic', () => {
 for (const lesson of c.lektionen.filter(l => l.flow === 'guided')) {
  for (const attempt of [1, 2, 3]) for (const stage of build(lesson, attempt).stages) {
    for (const { source, arabic } of stageInstructionEntries(stage)) assert.match(arabic || '', /[\u0600-\u06ff]/, stage.kind + ': ' + source);
  }
  assert.match(lesson.notice.bodyAr, /[\u0600-\u06ff]/);
  assert.match(taskArabic(lesson.guided.check.open.en), /[\u0600-\u06ff]/);
  for (const round of [0, 1, 2, 3, 4, 5]) for (const turn of checkTurns(lesson.guided.check, round)) assert.match(taskArabic(turn.taskEn) || '', /[\u0600-\u06ff]/, turn.taskEn);
 }
});

test('guided A1.2 recall cues give the situation in either interface language', () => {
  for (const lesson of c.lektionen.filter(l => l.flow === 'guided')) {
    const recall = build(lesson).stages.find(stage => stage.kind === 'fluency');
    assert.ok(recall.lines.length, lesson.id);
    for (const line of recall.lines) {
      assert.ok(line.cue?.de?.trim(), lesson.id + ': German recall cue');
      assert.ok(line.cue?.en?.trim(), lesson.id + ': English recall cue');
    }
  }
});

test('a retake changes every guided A1.2 task fact while keeping all four can-dos', () => {
 for (const lesson of c.lektionen.filter(l => l.flow === 'guided')) {
  const check = { ...lesson.guided.check, lexicon: courseLexicon(c) };
  const first = checkTurns(check, 0), second = checkTurns(check, 1);
  assert.equal(first.length, lesson.guided.check.turns.length);
  assert.ok(first.length >= 6 && first.length <= 8, lesson.id);
  first.forEach((t, i) => assert.notDeepEqual([t.meaning, t.listen], [second[i].meaning, second[i].listen]));
  assert.deepEqual([...new Set(second.map(t => t.canDo))].sort(), [0, 1, 2, 3]);
 }
});

test('the real builder keeps the same guided stages in every draw and historical migration data', () => {
 const guided = c.lektionen.filter(l => l.flow === 'guided');
 for (const lesson of guided) for (const attempt of [1, 2, 3]) {
   assert.deepEqual(build(lesson, attempt).stages.map(s => s.kind), build(pilot, attempt).stages.map(s => s.kind), lesson.id);
   assert.equal(lesson.guided.previousFlow.flow, 'legacy');
   assert.ok(lesson.guided.previousFlow.items.wortfeld.length > 0);
   const turns=checkTurns(lesson.guided.check, attempt-1);
   for (const t of turns) if (/in einem Satz/u.test(t.taskDe)) assert.equal(t.meaning.oneSentence,true,t.taskDe);
 }
 for (const lesson of c.lektionen.filter(l => l.flow !== 'guided')) for (const attempt of [1,2,3]) {
   assert.ok(build(lesson,attempt).stages.some(s => s.kind === 'dialog'));
   assert.ok(!build(lesson,attempt).stages.some(s => s.kind === 'scene'));
 }
});

test('listening only earns a tick after real playback; a legacy completion remains completed and practised', () => {
  const turns = checkTurns(pilot.guided.check);
  const copied = turns.map(() => ({ outcome: 'shown', revealed: false, listened: false }));
  assert.deepEqual(canDoShown(turns, copied, 4), [true, false, true, true]);
  const heard = copied.map(o => ({ ...o, listened: true }));
  assert.deepEqual(canDoShown(turns, heard, 4), [true, true, true, true]);
  heard[1].revealed = true;
  assert.equal(canDoShown(turns, heard, 4)[1], false);
  const done = new Set([pilot.id]);
  assert.ok(canDoList(c, done, {}).filter(x => x.lektionId === pilot.id).every(x => x.state === 'practise'));
  assert.ok(done.has(pilot.id), 'a flow migration never rewrites completion');
  assert.ok(recapCanDo(pilot).every(x => !x.shown));
});

test('rollout migration checks both counts and item bounds, and keeps the seven-day expiry', () => {
  const now = Date.now(), current = build().stages;
  const old = build({ ...pilot, flow: undefined }).stages;
  const raw = packRun({ stageKey: 'practice', stageIndex: 5, itemIndex: 3, attempt: 2 });
  const changed = unpackRun(raw, now, 'guided');
  assert.equal(migrateRun(changed, current, old).run.itemIndex, 3);
  assert.equal(migrateRun({ ...changed, stageCounts: { practice: 99 } }, current, old).status, 'restart');
  assert.equal(migrateRun({ ...changed, itemIndex: 7 }, current, old).status, 'restart');
  assert.equal(migrateRun({ ...changed, stageKey: 'dialog' }, current, old).status, 'restart');
  assert.equal(migrateRun({ ...changed, stageKey: 'requeue' }, current, old).status, 'restart');
  const counts = stageItemCounts(current);
  assert.equal(counts.scene, 15);
  assert.equal(counts.practice, 7);
  assert.equal(counts.read, 2);
  assert.equal(RUN_MAX_AGE_MS, 7 * 24 * 60 * 60 * 1000);
  assert.equal(unpackRun(raw, raw.savedAt + RUN_MAX_AGE_MS + 1, 'guided'), null);
  assert.equal(unpackRun(packRun({ stageKey: 'recap' }), now, 'guided'), null);
  assert.equal(unpackRun(packRun({ flow: 'legacy', stageKey: 'practice' }), now, 'legacy').flow, 'legacy');
});

test('pre-rollout snapshots use the frozen item counts, including the changed vocabulary stage', () => {
  const now = Date.now(), current = build().stages;
  const rebuiltLegacy = build({ ...pilot, flow: undefined }).stages;
  const historical = pilot.guided.previousFlow;
  assert.equal(historical.flow, 'legacy');
  assert.equal(historical.stageCounts.wortfeld, 16);
  assert.equal(stageItemCounts(current).wortfeld, 16);
  assert.equal(pilot.wortfeld.length, 17);
  const old = unpackRun(packRun({ stageKey: 'wortfeld', itemIndex: 1 }, now), now, 'guided');
  assert.equal(migrateRun(old, current, rebuiltLegacy, historical).status, 'restart');
  const practice = { ...old, stageKey: 'practice', itemIndex: 4 };
  assert.equal(migrateRun(practice, current, rebuiltLegacy, historical).run.itemIndex, 4);
  const sameWords = current.map(s => s.kind === 'wortfeld' ? { ...s, words: pilot.wortfeld.filter(w => w.wordId) } : s);
  assert.equal(migrateRun(old, sameWords, rebuiltLegacy, historical).status, 'mapped');
  assert.equal(migrateRun({ ...old, itemIndex: 3 }, sameWords, rebuiltLegacy, historical).status, 'restart', 'card count and actual group positions are separate checks');
});

test('saved warm-up cards define their own unchanged migration count', () => {
  const dueCards = [{ cardKey: 'one' }, { cardKey: 'two' }, { cardKey: 'three' }];
  const current = buildLesson({ curriculum: c, lektion: pilot, pool, dueCards }).stages;
  const previous = buildLesson({ curriculum: c, lektion: { ...pilot, flow: undefined }, pool, dueCards }).stages;
  const run = unpackRun(packRun({ stageKey: 'warmup', itemIndex: 1, dueCards }), Date.now(), 'guided');
  const kept = migrateRun(run, current, previous, pilot.guided.previousFlow);
  assert.equal(kept.status, 'mapped');
  assert.equal(kept.run.itemIndex, 1);
  assert.deepEqual(kept.run.dueCards, dueCards);
});
