import { supabase } from '../utils/supabase.js';
import { curriculumFor } from '../data/curricula/index.js';
import { cursorFromRow, compactCursor } from '../lib/lesson/courseCursor.js';
import { RUN_MAX_AGE_MS } from '../lib/lesson/runState.js';

let unavailable = false;
function missingColumns(error) {
  if (error && ['42703', 'PGRST204'].includes(error.code) && /resume_(cursor|at)/.test(error.message)) unavailable = true;
  return unavailable;
}

// Missing columns before the optional migration, offline and timeouts all fall
// back to the existing device snapshot. A late read never replaces an active run.
export async function fetchCourseRow(userId, level, lessonId) {
  if (!userId || (unavailable && !lessonId)) return null;
  try {
    const signal = AbortSignal.timeout(2600);
    if (!unavailable) {
      let query = supabase.from('lesson_progress')
        .select('level,lektion_id,completed_at,resume_at,resume_cursor')
        .eq('user_id', userId);
      if (level) query = query.eq('level', level);
      // Filter before limiting so a more recent clear or completion cannot
      // hide the last open lesson. Direct reads still need those clears.
      if (lessonId) query = query.eq('lektion_id', lessonId);
      else query = query.eq('status', 'started').not('resume_cursor', 'is', null)
        .gte('resume_at', Date.now() - RUN_MAX_AGE_MS).order('resume_at', { ascending: false });
      const { data, error } = await query.limit(1).abortSignal(signal);
      if (!error) return data?.[0] || null;
      if (!missingColumns(error)) return null;
    }
    // Even without bookmark columns, a newer completion on another device
    // supersedes this device's older run. Share the original time budget.
    if (!lessonId || !level) return null;
    const { data, error } = await supabase.from('lesson_progress')
      .select('level,lektion_id,completed_at')
      .eq('user_id', userId).eq('level', level).eq('lektion_id', lessonId)
      .limit(1).abortSignal(signal);
    return error ? null : data?.[0] || null;
  } catch { return null; }
}

export async function readCourseCursor(userId, level) {
  const row = await fetchCourseRow(userId, level);
  const run = cursorFromRow(row);
  if (!run) return null;
  const lesson = curriculumFor(row.level)?.lektionen.find(l => l.id === row.lektion_id);
  return lesson ? { level: row.level, nr: lesson.nr, savedAt: run.savedAt } : null;
}

// Never upsert mastery or timestamps used for completion. The run starts first.
// A stale request (including the previous page's final save) cannot undo a newer clear.
export async function writeCourseCursor(userId, level, lektionId, run, stamp) {
  if (!userId || unavailable) return false;
  try {
    const { data, error } = await supabase.from('lesson_progress')
      .update({ resume_cursor: run ? compactCursor(run) : null, resume_at: stamp })
      .eq('user_id', userId).eq('level', level).eq('lektion_id', lektionId)
      .or('resume_at.is.null,resume_at.lt.' + stamp).select('resume_at')
      .abortSignal(AbortSignal.timeout(7000));
    if (error) { missingColumns(error); return false; }
    return data?.[0]?.resume_at === stamp;
  } catch { return false; }
}
