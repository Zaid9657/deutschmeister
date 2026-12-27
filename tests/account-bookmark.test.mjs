import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createClient } from '@supabase/supabase-js';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { curriculumFor } from '../src/data/curricula/index.js';
import { buildLesson } from '../src/lib/lesson/buildLesson.js';
import * as cursors from '../src/lib/lesson/courseCursor.js';
import { RUN_MAX_AGE_MS, stageItemCounts } from '../src/lib/lesson/runState.js';
import { guidedResume } from '../src/lib/course/resume.js';

// Real PostgREST request construction and JSON round trips against a small
// in-memory lesson_progress table. Both devices have empty local storage.
const owner = 'synthetic-a';
const level = 'a1.1';
const now = Date.now();
async function device(rows, legacy = false) {
  const supabase = createClient('https://lesson.example.invalid', 'anon-key', {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: async (url, options) => {
      const q = new URL(url).searchParams;
      if (legacy && q.get('select')?.includes('resume_cursor')) {
        return Response.json({ code: '42703', message: 'column lesson_progress.resume_cursor does not exist' }, { status: 400 });
      }
      const matches = rows.filter(row => ['user_id', 'level', 'lektion_id', 'status'].every(key =>
        !q.has(key) || q.get(key) === 'eq.' + row[key]));
      if (options.method === 'PATCH') {
        const patch = JSON.parse(options.body);
        const accepted = matches.filter(row => row.resume_at == null || row.resume_at < patch.resume_at);
        return Response.json(accepted.map(row => Object.assign(row, patch)));
      }
      const active = matches.filter(row =>
        (!q.has('resume_at') || row.resume_at >= Number(q.get('resume_at').slice(4))) &&
        (q.get('resume_cursor') !== 'not.is.null' || row.resume_cursor != null));
      if (q.get('order') === 'resume_at.desc') active.sort((a, b) => b.resume_at - a.resume_at);
      return Response.json(active.slice(0, Number(q.get('limit'))));
    } },
  });
  return loadJsxModule('src/services/courseCursor.js', {
    '../utils/supabase.js': { supabase },
    '../data/curricula/index.js': { curriculumFor },
    '../lib/lesson/courseCursor.js': cursors,
    '../lib/lesson/runState.js': { RUN_MAX_AGE_MS },
  }, { AbortSignal });
}

test('fresh login returns to the last unfinished exercise even after another lesson was finished', async () => {
  const curriculum = curriculumFor(level);
  const [lektion, later, cleared, complete] = curriculum.lektionen;
  const pool = JSON.parse(readFileSync('src/data/lessonPools/a11.json')).items;
  const { stages } = buildLesson({ curriculum, lektion, pool, attempt: 1, dueCards: [] });
  const stageIndex = stages.findIndex(s => s.kind === 'scene');
  const snapshot = { flow: lektion.flow, stageKey: stages[stageIndex].key, stageIndex,
    itemIndex: 2, stageCounts: stageItemCounts(stages), runId: 'synthetic-run' };
  const rows = [lektion, later, cleared, complete].map((lesson, i) => ({
    user_id: owner, level, lektion_id: lesson.id, status: 'started', updated_at: new Date(now - 5000 + i).toISOString(),
  }));
  const phone = await device(rows);
  async function write(lesson, run, stamp) {
    assert.equal(await phone.writeCourseCursor(owner, level, lesson.id, run && { ...run, savedAt: stamp }, stamp), true);
  }
  await write(lektion, snapshot, now - 500);
  await write(cleared, null, now - 200);
  // The account's completion can land before its last clear.
  await write(complete, snapshot, now - 100);
  rows[3].status = 'gold';
  rows.push({ ...rows[0], user_id: 'synthetic-b', resume_at: now, resume_cursor: { ...rows[0].resume_cursor, savedAt: now } });

  const laptop = await device(rows);
  const cursor = await laptop.readCourseCursor(owner, level);
  const target = guidedResume({ owner, level, now, fullCourse: true, doneIds: new Set([complete.id]), evidence: { cursor, rows } });
  assert.equal(target?.href, '/course/a1.1/l/1');
  assert.equal(target.exact, true);
  assert.equal(cursor.savedAt, now - 500);
  const row = await laptop.fetchCourseRow(owner, level, target.lesson.id);
  const restored = cursors.expandCursor(row, { curriculum, lektion, pool, cardIndex: new Map() }, now);
  assert.equal(restored?.stageKey, 'scene');
  assert.equal(restored.itemIndex, 2);
  assert.equal(restored.runId, snapshot.runId);
  // Opening a lesson directly must still read its clear to reject stale local progress.
  assert.equal((await laptop.fetchCourseRow(owner, level, cleared.id))?.resume_at, now - 200);
  await write(lektion, null, now);
  assert.equal(await laptop.readCourseCursor(owner, level), null);
});

test('a direct lesson read sees completion on another device, even before account bookmarks are enabled', async () => {
  const id = 'a1.1-l01';
  const completed = { user_id: owner, level, lektion_id: id, status: 'complete', completed_at: new Date(now).toISOString() };
  for (const legacy of [true, false]) {
    const laptop = await device([{ ...completed, user_id: 'other', completed_at: null }, completed], legacy);
    const row = await laptop.fetchCourseRow(owner, level, id);
    assert.equal(row?.completed_at, completed.completed_at);
    assert.equal(await laptop.readCourseCursor(owner, level), null);
    assert.equal((await laptop.fetchCourseRow(owner, level, id))?.completed_at, completed.completed_at);
    assert.equal(await laptop.fetchCourseRow(owner, level, 'a1.1-l02'), null);
    if (legacy) assert.equal(await laptop.writeCourseCursor(owner, level, id, null, now), false);
  }
});
