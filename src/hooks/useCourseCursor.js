import { useEffect, useState, useCallback } from 'react';
import { fetchCourseRow, writeCourseCursor } from '../services/courseCursor.js';
import { expandCursor } from '../lib/lesson/courseCursor.js';
import { buildCardIndex } from '../services/reviewService.js';
import { startLesson } from '../services/lessonService.js';
import { readRun, runKey } from '../lib/lesson/runState.js';
import { safeGetJSON } from '../utils/safeStorage.js';
import { selectDashboardLevel } from '../lib/dashboardSelection.js';

// The caller is keyed by owner and lesson. Freeze this decision before the
// player mounts so an asynchronous response can never replace a live item.
export function useCourseCursor(owner, curriculum, lektion, pool) {
  const [row, setRow] = useState(undefined);
  useEffect(() => {
    if (!owner) return;
    let live = true;
    fetchCourseRow(owner, curriculum.level, lektion.id).then(r => { if (live) setRow(r); });
    return () => { live = false; };
  }, [owner, curriculum.level, lektion.id]);
  const [resolved, resolve] = useState(undefined);
  useEffect(() => {
    if (!owner || row === undefined || resolved !== undefined || (row?.resume_cursor && !pool)) return;
    let remote = null;
    if (row?.resume_cursor) {
      try { remote = expandCursor(row, { curriculum, lektion, pool, cardIndex: buildCardIndex(curriculum) }); }
      catch { /* A malformed or retired bookmark must never block access. */ }
    }
    const local = readRun(curriculum.level, lektion.id, Date.now(), owner, lektion.flow || 'legacy');
    const cleared = row && !row.resume_cursor ? row.resume_at : 0;
    const cutoff = Math.max(cleared || 0, Date.parse(row?.completed_at) || 0);
    resolve(local && local.savedAt > cutoff && local.savedAt >= (remote?.savedAt || 0) ? local : remote);
  }, [owner, row, resolved, curriculum, lektion, pool]);
  return resolved;
}

// The engine already persists its snapshot locally before this effect runs.
// Serialize writes and coalesce rapid input changes. On retry, use the latest
// snapshot only. A completion leaves an ordered tombstone, never a replay.
export function useSyncCursor(owner, level, id, startWrite, finished) {
  const [status, setStatus] = useState('');
  const [writer] = useState(() => ({ start: startWrite, stamp: 0, running: false, pending: null }));
  useEffect(() => {
    if (!owner) return;
    selectDashboardLevel(owner, level);
    let active = true;
    async function flush() {
      if (!writer.pending || writer.running) return;
      writer.running = true;
      const job = writer.pending;
      try {
        if (!(await writer.start)) writer.start = startLesson(owner, level, id);
        if (await writer.start && await writeCourseCursor(owner, level, id, job.run, job.stamp)) {
          if (job === writer.pending) {
            writer.pending = null;
            if (active) setStatus('saved');
          }
        }
      } catch { /* Local snapshot and course completion outbox remain independent. */ }
      finally {
        writer.running = false;
        if (job === writer.pending) {
          if (active) setStatus('device');
        } else if (writer.pending) flush();
      }
    }
    writer.flush = flush;
    window.addEventListener('online', flush);
    return () => { active = false; window.removeEventListener('online', flush); };
  }, [owner, level, id, startWrite, writer]);
  const update = useCallback((kept) => {
    if (!owner) return;
    const run = finished ? null : safeGetJSON(runKey(level, id, owner), null);
    if (!finished && (!kept || !run)) { setStatus('failed'); return; }
    const stamp = Math.max(writer.stamp + 1, run?.savedAt || Date.now());
    writer.stamp = stamp;
    writer.pending = { run: run && { ...run, savedAt: stamp }, stamp };
    setStatus('saving');
    writer.flush();
  }, [owner, level, id, finished, writer]);
  useEffect(() => { if (finished) update(); }, [finished, update]);
  return [status, update];
}
