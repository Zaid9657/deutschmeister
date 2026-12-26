import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { curriculumFor } from '../src/data/curricula/index.js';
import { buildLesson } from '../src/lib/lesson/buildLesson.js';
import { compactCursor, expandCursor, cursorFromRow } from '../src/lib/lesson/courseCursor.js';
import { RUN_MAX_AGE_MS, stageItemCounts } from '../src/lib/lesson/runState.js';
import { groupWords } from '../src/lib/lesson/wortfeldPacing.js';

const now = Date.now();
const server = run => JSON.parse(JSON.stringify({ resume_cursor: compactCursor(run), resume_at: now }));
for (const level of ['a1.1','a1.2']) {
  const curriculum = curriculumFor(level);
  const pool = JSON.parse(readFileSync('src/data/lessonPools/' + level.replace('.', '') + '.json')).items;
  for (const lektion of curriculum.lektionen) {
    test(lektion.id + ' restores the first and last position of each lesson stage from account JSON', () => {
      const ctx = { curriculum, lektion, pool, cardIndex: new Map() };
      const { stages } = buildLesson({ ...ctx, attempt: 1, dueCards: [] });
      const stageCounts = stageItemCounts(stages);
      for (const [stageIndex, stage] of stages.entries()) {
        if (stage.kind === 'requeue' || stage.kind === 'recap') continue;
        const stageKey = stage.key;
        const count = stage.kind === 'wortfeld' ? groupWords(stage.words).length
          : stage.kind === 'read' ? stage.items.length + 1
            : ['scene','derived','practice','sound','fluency','dictation'].includes(stage.kind) ? stageCounts[stageKey] : 1;
        const row = itemIndex => ({ level, lektion_id: lektion.id,
          ...server({ flow: lektion.flow, savedAt: now, stageCounts, stageIndex, stageKey, itemIndex, pretestRecall: stage.kind === 'pretest' }) });
        for (const itemIndex of new Set([0, count - 1])) {
          const restored = expandCursor(row(itemIndex), ctx, now);
          assert.equal(restored?.stageKey, stageKey);
          assert.equal(restored.itemIndex, itemIndex);
          if (stage.kind === 'pretest') assert.ok(restored.pretestRecall);
        }
        assert.equal(expandCursor(row(count), ctx, now), null, stageKey);
        assert.equal(expandCursor({ ...row(0), level: 'retired' }, ctx, now), null);
      }
    });
  }
}

test('account snapshots reject replay, future, invalid, expired, completed and cleared runs', () => {
  const record = server({ savedAt: now, stageKey: 'scene' });
  for (const patch of [{ stageKey: 'recap' }, { itemIndex: -1 }, { attempt: 0 }, { savedAt: now - 1 }]) {
    assert.equal(cursorFromRow({ ...record, resume_cursor: { ...record.resume_cursor, ...patch } }, now), null);
  }
  assert.equal(cursorFromRow(record, now + RUN_MAX_AGE_MS + 1), null);
  assert.equal(cursorFromRow(record, now - 61000), null);
  assert.equal(cursorFromRow({ ...record, completed_at: new Date(now).toISOString() }, now), null);
  assert.equal(cursorFromRow({ ...record, resume_cursor: null }, now), null);
});

test('sync omits drafts, transcripts, card text and lesson bodies', () => {
  const privateFields = { transcript: 'PRIVATE', answer: 'PRIVATE', front: 'PRIVATE', de: 'PRIVATE' };
  const row = server({ savedAt: now, stageKey: 'scene', readAloud: { 1: { ...privateFields, attempts: 2 } },
    attempts: [{ itemId: 'item', correct: true, ...privateFields }], dueCards: [{ cardKey: 'key', ...privateFields }],
    misses: [{ id: 'item', ...privateFields }], skills: { writing: { state: 'done', ...privateFields } } });
  assert.doesNotMatch(JSON.stringify(row), /PRIVATE/);
  assert.equal(row.resume_cursor.readAloud[1].attempts, 2);
});

test('warm-up, missed dictation and writing resume with the same retry and no answer text', () => {
  const level = 'a1.1';
  const curriculum = curriculumFor(level);
  const lektion = curriculum.lektionen[0];
  const pool = JSON.parse(readFileSync('src/data/lessonPools/a11.json')).items;
  const dueCards = [{ cardKey: 'word', step: 2, front: 'Hello', back: 'Hallo' }];
  const ctx = { curriculum, lektion, pool, cardIndex: new Map([['word', { front: 'Hello', back: 'Hallo' }]]) };
  const { stages } = buildLesson({ ...ctx, attempt: 1, dueCards });
  const line = stages.find(s => s.kind === 'dictation').lines[0];
  const id = 'dictation-' + line.index;
  const writing = 'schreiben-' + (lektion.schreiben.taskKey || 'writing');
  const run = { flow: lektion.flow, stageKey: 'requeue', stageIndex: stages.findIndex(s => s.kind === 'requeue'),
    stageCounts: stageItemCounts(stages), savedAt: now, dueCards,
    attempts: [{ stage: 'dictation', itemId: id, correct: false }, { stage: 'writing', itemId: writing, correct: false }],
    misses: [{ id, answer: line.de }, { id: writing, stage: 'writing' }], requeued: [{ id: id + '~retry' }] };
  const row = { level, lektion_id: lektion.id, ...server(run) };
  assert.ok(!JSON.stringify(row).includes(line.de));
  const restored = expandCursor(row, ctx, now);
  assert.deepEqual(restored?.dueCards, dueCards);
  assert.equal(restored.requeued[0].answer, line.de);
  assert.equal(restored.requeued[0].lineIndex, line.index);
  assert.equal(restored.misses[1].stage, 'writing');
  row.resume_cursor.requeued[0] = 'obsolete';
  assert.equal(expandCursor(row, ctx, now), null);
});
