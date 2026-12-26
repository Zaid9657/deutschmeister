import { supabase } from '../utils/supabase.js';
import { withTimeout } from '../utils/withTimeout.js';
import { readCourseCursor } from './courseCursor.js';
import { getProgramProgress } from './programProgress.js';
import { guidedResume } from '../lib/course/resume.js';
import { programKeyForCourse } from '../lib/courseNext.js';

// The old started row identifies a lesson, not a stage. Keep a bounded
// fallback for accounts that used the course before stage bookmarks existed.
async function readEvidence(owner, level) {
  if (!owner || !['a1.1', 'a1.2'].includes(level)) return null;
  const [cursor, rows] = await Promise.all([
    withTimeout(readCourseCursor(owner, level), 1800).catch(() => null),
    withTimeout(supabase.from('lesson_progress').select('lektion_id,status,updated_at')
      .eq('user_id', owner).eq('level', level), 1800)
      .then(({ data, error }) => !error && Array.isArray(data) ? data : null).catch(() => null),
  ]);
  return { cursor, rows };
}

async function readStandalone(owner, level, fullCourse) {
  const [evidence, doneIds] = await Promise.all([
    readEvidence(owner, level),
    withTimeout(getProgramProgress(owner, programKeyForCourse(level), { unknownOnError: true }), 1800).catch(() => null),
  ]);
  return guidedResume({ owner, level, doneIds, fullCourse, evidence });
}

export async function readStudyResume(owner, level, compareA1 = false) {
  if (!compareA1) return readEvidence(owner, level);
  const [selected, other] = await Promise.all([
    readEvidence(owner, level),
    readStandalone(owner, level === 'a1.1' ? 'a1.2' : 'a1.1', true).catch(() => null),
  ]);
  return { ...selected, other };
}

export async function freeResume(owner, level) {
  return (await readStandalone(owner, level, false))?.href || null;
}
