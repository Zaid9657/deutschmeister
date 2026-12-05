import { checkAnswer, checkOptionsFor } from '../src/lib/lesson/check.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CURRICULA } from '../src/data/curricula/index.js';
import { buildLesson } from '../src/lib/lesson/buildLesson.js';
import { buildCheckpoint, paperSeed } from '../src/lib/checkpoint/buildCheckpoint.js';
import { stageArabic, stageInstructionEntries, itemInstructionEntries } from '../src/lib/lesson/stageArabic.js';
import { checkpointExchange } from '../src/lib/checkpoint/speaking.js';
import { checkResultArabic, taskArabic, writingArabic } from '../src/lib/lesson/arabicHelp.js';
import { partsToRepeat } from '../src/lib/lesson/finalCheck.js';

const poolFor = (curriculum) => JSON.parse(readFileSync(new URL('../src/data/lessonPools/' + curriculum.level.replace('.', '') + '.json', import.meta.url), 'utf8'));
const arabic = (text, source) => assert.match(text || '', /[\u0600-\u06ff]/, source);

test('reading help shows each translated instruction once, including both questions', () => {
  const curriculum = CURRICULA['a1.2'];
  const pool = poolFor(curriculum);
  for (const lektion of curriculum.lektionen) {
    const { stages } = buildLesson({ curriculum, lektion, pool, attempt: 1 });
    const read = stages.find(stage => stage.kind === 'read');
    const translated = stageInstructionEntries(read).map(item => item.arabic);
    assert.ok(translated.every(Boolean), lektion.id);
    assert.deepEqual(stageArabic(read), [...new Set(translated)], lektion.id);
    assert.ok(stageArabic(read).length >= 2 + read.items.length, lektion.id);
  }
});

test('the household check translates completion, individual skills and retake advice', () => {
  const curriculum = CURRICULA['a1.2'];
  const lektion = curriculum.lektionen[7];
  const { stages } = buildLesson({ curriculum, lektion, pool: poolFor(curriculum), attempt: 1 });
  const { check, next } = stages.find(stage => stage.kind === 'check');
  const shown = [true, true, true, true];
  const passed = checkResultArabic(check, shown, [], next);
  assert.equal(passed[0], check.passed.ar);
  assert.equal(passed.length, 5);
  assert.ok(passed.slice(1).every(line => line.includes('أظهرتم هذه المهارة.')));
  const partial = [true, true, true, false];
  const repeat = partsToRepeat(check.repeat, partial, 'ar');
  const practice = checkResultArabic(check, partial, repeat, next);
  assert.equal(repeat.length, 1);
  assert.ok(practice[0].includes(repeat[0]));
  assert.ok(practice[0].includes('الدرس 9'));
  assert.match(practice.at(-1), /مزيد من التدريب/u);
  assert.equal(checkResultArabic({ ...check, passed: {} }, partial, repeat, next), null);
});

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

test('the medical practice item help keeps formal address and singular sie distinct', () => {
  const curriculum = CURRICULA['a1.2'];
  const lektion = curriculum.lektionen[5];
  const pool = poolFor(curriculum);
  const items = [1,2,3].flatMap(attempt =>
    buildLesson({ curriculum, lektion, pool, attempt }).stages.find(stage => stage.kind === 'practice').items);
  const formal = items.find(item => item.id === 'extra-a12-l06-10');
  const singular = items.find(item => item.questionEn?.includes('subject: sie = she'));
  assert.ok(formal, 'the formal address question is served');
  assert.ok(singular, 'the singular sie question is served');
  assert.ok(itemInstructionEntries(formal).some(entry => entry.arabic?.includes('المخاطبة الرسمية')));
  assert.ok(itemInstructionEntries(singular).some(entry => entry.arabic?.includes('امرأة واحدة')));
  const informal = { type: 'fill_blank', questionEn: 'Informal address.' };
  assert.ok(itemInstructionEntries(informal).every(entry => !entry.arabic?.includes('المخاطبة الرسمية')));
});
test('clinic practice frames the learner-to-learner question and preserves formal address in reordered tiles', () => {
  const curriculum = CURRICULA['a1.2'];
  const lektion = curriculum.lektionen[5];
  const pool = poolFor(curriculum);
  const stages = [1,2,3].map(attempt => buildLesson({ curriculum, lektion, pool, attempt }).stages);
  const practice = stages.map(steps=>steps.find(stage=>stage.kind==='practice').items);
  const firstFriend = practice[0].find(item=>item.questionEn?.includes('do you see the doctor'));
  const retryFriend = practice.slice(1).flat().find(item=>item.questionEn?.includes('Do you like to help?'));
  assert.ok(firstFriend && retryFriend, 'both served scenes practise the stem change with du');
  assert.match(firstFriend.questionDe,/^Fragen Sie eine Freundin:/u);
  assert.match(retryFriend.questionDe,/^Fragen Sie eine Freundin\./u);
  for (const item of [firstFriend,retryFriend]) {
    assert.ok(itemInstructionEntries(item).some(entry=>entry.arabic?.includes('صديقةً') && entry.arabic?.includes('غير الرسمية du')));
  }
  const falsePrefix = { type:'fill_blank', questionEn:'Ask a friendly colleague.' };
  assert.ok(itemInstructionEntries(falsePrefix).every(entry=>!entry.arabic?.includes('صديقةً')));
  for (const steps of stages) {
    const item = steps.find(stage=>stage.kind==='derived').items.find(candidate=>candidate.type==='word_order');
    assert.equal(item.answer,'Ihr Auge ist gesund.');
    assert.ok(item.caseSensitive);
    assert.match(taskArabic(item.promptEn),/المخاطبة الرسمية Sie/u);
    const grade = answer => checkAnswer(answer,item.accepted,checkOptionsFor(item));
    assert.equal(grade('Gesund ist Ihr Auge.').result,'correct');
    assert.equal(grade('gesund. ist Ihr Auge').result,'correct');
    assert.equal(grade('Gesund ist ihr Auge.').reason,'case');
    assert.equal(grade('Gesund ist ihr Auge.').result,'wrong');
  }
});

test('the family word-order draw keeps the aunt as the referent in either order', () => {
  const curriculum = CURRICULA['a1.2'];
  const lektion = curriculum.lektionen[6];
  const pool = poolFor(curriculum);
  for (const attempt of [1,2,3]) {
    const stage = buildLesson({ curriculum, lektion, pool, attempt }).stages.find(stage=>stage.kind==='derived');
    const item = stage.items.find(candidate=>candidate.type==='word_order');
    assert.equal(item.answer,'Ihr Gesicht ist schön.');
    assert.ok(item.caseSensitive);
    assert.ok(item.tokens.includes('ihr'));
    assert.match(taskArabic(item.promptEn),/الشخص المذكور/u);
    const grade = answer => checkAnswer(answer,item.accepted,checkOptionsFor(item));
    assert.equal(grade('ihr Gesicht ist schön.').result,'correct');
    assert.equal(grade('schön. ist ihr Gesicht').result,'correct');
    assert.equal(grade('Schön ist Ihr Gesicht.').result,'wrong');
    assert.equal(grade('Schön ist Ihr Gesicht.').reason,'case');
  }
});

test('sound help reserves the listening, stress and melody actions for their actual item', () => {
  const matchers = {
    'sound-word': /اختاروا ما سمعتموه/u,
    'word-stress': /موضع النبر/u,
    'prefixed-stress': /موضع النبر/u,
    'sentence-stress': /كلمة منبورة/u,
    melody: /اختاروا السهم/u,
  };
  const met = new Set();
  for (const curriculum of Object.values(CURRICULA)) {
    const pool = poolFor(curriculum);
    for (const lektion of curriculum.lektionen.filter(lesson => lesson.flow === 'guided')) {
      const stage = buildLesson({ curriculum, lektion, pool }).stages.find(step => step.kind === 'sound');
      for (const item of stage.items) {
        const [general, specific] = stageInstructionEntries({ ...stage, items: [item] });
        assert.match(general.arabic, /حسب تعليمات السؤال/u);
        assert.doesNotMatch(general.arabic, /النبر|النغمة|السهم/u);
        assert.equal(specific.source, item.promptEn);
        if (matchers[item.soundKind]) {
          met.add(item.soundKind);
          assert.match(specific.arabic, matchers[item.soundKind], item.id);
        }
      }
    }
  }
  for (const kind of ['sound-word', 'word-stress', 'melody']) assert.ok(met.has(kind), kind);
  const component = readFileSync(new URL('../src/components/lesson/SoundStage.jsx', import.meta.url), 'utf8');
  assert.match(component, /StageShell stage=\{\{ \.\.\.stage, items: \[item\] \}\}/u);
});

test('household practice names the listener and explains the informal singular and plural gaps in Arabic', () => {
  const curriculum = CURRICULA['a1.2'];
  const lektion = curriculum.lektionen[7];
  const pool = poolFor(curriculum);
  const items = [1, 2, 3].flatMap(attempt =>
    buildLesson({ curriculum, lektion, pool, attempt }).stages.find(stage => stage.kind === 'practice').items);
  const singular = items.filter(item => item.questionEn?.startsWith('Ask Tim.'));
  const plural = items.filter(item => item.questionEn?.startsWith('Ask Lena and Tim.'));
  assert.ok(singular.some(item => item.answer === 'Hol'), 'the served rug request has one listener');
  assert.ok(plural.some(item => ['Kommt', 'Seid'].includes(item.answer)), 'a served request has two listeners');
  for (const item of singular) {
    assert.match(item.questionDe, /^Bitten Sie Tim\./u);
    assert.ok(itemInstructionEntries(item).some(entry => /Tim.*غير الرسمية du/u.test(entry.arabic)));
  }
  for (const item of plural) {
    assert.match(item.questionDe, /^Bitten Sie Lena und Tim\./u);
    assert.ok(itemInstructionEntries(item).some(entry => /Lena وTim.*للجمع ihr/u.test(entry.arabic)));
  }
  const timed = items.find(item => /^Tim, ___/u.test(item.questionDe));
  assert.ok(timed, 'the existing dialogue still has its named speaker');
  assert.equal(timed.answer, 'komm');
});

test('the coat fitting retake asks a friend and explains the informal address in Arabic', () => {
  const curriculum = CURRICULA['a1.2'];
  const lektion = curriculum.lektionen[9];
  const pool = poolFor(curriculum);
  const items = [1, 2, 3].flatMap(attempt =>
    buildLesson({ curriculum, lektion, pool, attempt }).stages.find(stage => stage.kind === 'practice').items);
  const item = items.find(candidate => candidate.questionEn?.includes('Does the coat fit you?'));
  assert.ok(item, 'the practice actually serves the fitting question');
  assert.match(item.questionDe, /^Fragen Sie eine Freundin\. Passt ___ der Mantel\? \(du\)$/u);
  assert.equal(item.answer, 'dir');
  assert.ok(itemInstructionEntries(item).some(entry => /صديقةً.*غير الرسمية du/u.test(entry.arabic)));
});
