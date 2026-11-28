import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CURRICULA } from '../src/data/curricula/index.js';
import { buildLesson } from '../src/lib/lesson/buildLesson.js';
import { buildCheckpoint, paperSeed } from '../src/lib/checkpoint/buildCheckpoint.js';
import { stageInstructionEntries, itemInstructionEntries } from '../src/lib/lesson/stageArabic.js';
import { checkpointExchange } from '../src/lib/checkpoint/speaking.js';
import { taskArabic, writingArabic } from '../src/lib/lesson/arabicHelp.js';

const poolFor = (curriculum) => JSON.parse(readFileSync(new URL('../src/data/lessonPools/' + curriculum.level.replace('.', '') + '.json', import.meta.url), 'utf8'));
const arabic = (text, source) => assert.match(text || '', /[\u0600-\u06ff]/, source);

test('every legacy stage of every live lesson has task-linked Arabic, including active retry items', () => {
  const seen = new Set();
  for (const curriculum of Object.values(CURRICULA)) {
    const pool = poolFor(curriculum);
    for (const lesson of curriculum.lektionen) for (const attempt of [1, 2, 6]) {
      // A1.1 uses the guided flow today; its recoverable legacy stages must obey the same rule.
      const { stages } = buildLesson({ curriculum, lektion: { ...lesson, flow: undefined }, pool, attempt });
      const practice = stages.find((stage) => stage.kind === 'practice')?.items || [];
      for (const stage of stages) {
        seen.add(stage.kind);
        const entries = stageInstructionEntries(stage.kind === 'requeue' ? { ...stage, items: practice } : stage);
        assert.ok(entries.length, lesson.id + ': ' + stage.kind);
        for (const entry of entries) arabic(entry.arabic, lesson.id + ': ' + entry.source);
      }
    }
  }
  assert.deepEqual([...seen].sort(), ['pretest', 'dialog', 'wortfeld', 'notice', 'phonetik', 'practice', 'derived', 'dictation', 'speaking', 'writing', 'requeue', 'recap'].sort());
});

test('every live checkpoint task and every writing point has Arabic across the retake cycle', () => {
  for (const curriculum of Object.values(CURRICULA)) {
    const pool = poolFor(curriculum);
    for (const checkpoint of curriculum.checkpoints) arabic(taskArabic(checkpointExchange(checkpoint.nr).promptEn), checkpoint.title);
    for (const checkpoint of curriculum.checkpoints) for (let round = 0; round < 8; round++) {
      const items = buildCheckpoint({ curriculum, checkpoint, pool, seed: paperSeed(checkpoint, round) });
      assert.ok(items.length);
      for (const item of items) {
        if (item.task) {
          const lines = writingArabic(item.task);
          const points = item.task.kind === 'formular' ? item.task.fields : item.task.leitpunkte;
          assert.equal(lines?.length, 1 + points.length, item.id);
          for (const line of lines) arabic(line, item.task.taskEn);
        } else arabic(taskArabic(item.promptEn), item.promptEn);
      }
    }
  }
});

test('changed instructions and unsupported task modes cannot silently inherit unrelated help', () => {
  const missing = stageInstructionEntries({ kind: 'pretest', pretest: { promptEn: 'A new untranslated command.' } });
  assert.equal(missing.at(-1).arabic, null);
  assert.equal(itemInstructionEntries({ type: 'new-mode' })[0].arabic, null);
  const task = Object.values(CURRICULA)[0].lektionen[0].schreiben;
  assert.equal(writingArabic({ ...task, fields: ['An untranslated field'] })[1], null);
  assert.equal(taskArabic('A new untranslated checkpoint command.'), null);
  for (const entry of stageInstructionEntries({ kind: 'checkpoint' })) arabic(entry.arabic, entry.source);
  const complete = taskArabic('Write 21 as one German number word. Use the present tense (Präsens). Use one word in the gap. Write the complete sentence, not just the missing word.');
  for (const part of ['21', 'Präsens', 'كلمة واحدة', 'الجملة كاملة']) assert.ok(complete.includes(part), part);
});

test('all legacy instruction renderers mount the closed RTL help, including read-aloud and open speaking', () => {
  const source = (name) => readFileSync(new URL('../src/components/lesson/' + name + '.jsx', import.meta.url), 'utf8');
  assert.match(source('StageShell'), /CommandHelp stage=\{stage\}/);
  assert.match(source('CommandHelp'), /stageArabic\(stage\)/);
  assert.match(source('CommandHelp'), /isolateLatin\(line\)/);
  assert.doesNotMatch(source('CommandHelp'), /<details[^>]*\bopen[= >]/);
  for (const name of ['PretestStage', 'DialogStage', 'WortfeldStage', 'NoticeStage', 'PhonetikStage', 'SpeakingStage', 'WritingStage', 'RecapStage']) assert.match(source(name), /StageShell stage=/, name);
  for (const name of ['PracticeItem', 'DictationItem', 'ListenSelectItem']) assert.match(source(name), /CommandHelp stage=/, name);
  assert.match(source('SpeakingStage'), /TaskArabicHelp taskEn=\{open.promptEn\}/);
  assert.match(source('SpeakingStage'), /TaskArabicHelp taskEn=\{task.promptEn\}/);
});

test('the actual guided and legacy flows both carry Arabic for every built stage instruction', () => {
  for (const curriculum of Object.values(CURRICULA)) {
    const pool = poolFor(curriculum);
    for (const lesson of curriculum.lektionen) {
      for (const stage of buildLesson({ curriculum, lektion: lesson, pool }).stages) {
        const entries = stageInstructionEntries(stage);
        assert.ok(entries.length, stage.kind);
        for (const entry of entries) arabic(entry.arabic, lesson.id + ': ' + entry.source);
      }
    }
  }
});
