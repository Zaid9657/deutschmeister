// Which exam writing task comes next for this learner: the first one in the
// exam's bank they have not sent yet, else the one they sent longest ago.
// The start page's "Open your next writing task" links to it.
import { supabase } from '../utils/supabase.js';
import { writingPractice } from '../lib/writingPractice.js';

/** Pure. `sent` = rows of { task_key, created_at }. */
export function nextWritingTaskKey(tasks, sent = []) {
  const last = new Map();
  for (const row of sent) {
    const at = Date.parse(row.created_at) || 0;
    last.set(row.task_key, Math.max(at, last.get(row.task_key) ?? 0));
  }
  const open = tasks.find((task) => !last.has(task.taskKey));
  if (open) return open.taskKey;
  return [...tasks].sort((a, b) => last.get(a.taskKey) - last.get(b.taskKey))[0]?.taskKey ?? null;
}

/** Never throws: when the read fails, null, and the link opens the exam's writing page without naming a task. */
export async function fetchNextWritingTask(userId, examKey) {
  const practice = writingPractice(examKey);
  if (!userId || !practice) return null;
  try {
    const { data, error } = await supabase.from('writing_submissions')
      .select('task_key, created_at').eq('user_id', userId).eq('exam_key', practice.bank.key);
    return error ? null : nextWritingTaskKey(practice.tasks, data || []);
  } catch (err) {
    console.error('[nextWritingTask] read failed:', err);
    return null;
  }
}
