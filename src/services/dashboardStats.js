// Explicit .js extension so node --test can import this module's pure
// functions (grammarRowStamps, computeStreak, computeStreakForgiving,
// computeActivitiesToday).
import { supabase } from '../utils/supabase.js';

// ──────────────────────────────────────────────────────────────
// Dashboard stats — Supabase-backed metrics for the dashboard.
// Every value here comes from a real, persisted, per-user source.
// A failed count stays unknown so a real zero remains distinguishable
// so one missing table never blanks the whole dashboard.
//
// Sources (verified against project omqyueddktqeyrrqvnyq):
//   - user_grammar_progress.last_accessed / completed_at  → activity dates
//   - xray_usage.used_at                                  → activity dates + X-Ray count
//   - speaking_evaluations.created_at                     → activity dates + session count
// No writes. Streak is derived from persisted timestamps (the vocabulary
// review log, vocab_srs_reviews, counts once its owner-applied migration lands).
// ──────────────────────────────────────────────────────────────

/** Local YYYY-MM-DD key for a timestamp (day-streak is per calendar day, local time). */
export const dayKey = (ts) => {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

/**
 * Activity stamps for one user_grammar_progress row. Completing a lesson also
 * touches last_accessed, and pushing both stamps made a single lesson fill 2
 * of the 3 daily-goal slots. Same-day stamps collapse to one; a completion and
 * a later re-visit on different days are both real activity days and both count.
 */
export function grammarRowStamps(row) {
  const stamps = [];
  if (row.completed_at) stamps.push(row.completed_at);
  if (row.last_accessed && dayKey(row.last_accessed) !== dayKey(row.completed_at)) {
    stamps.push(row.last_accessed);
  }
  return stamps;
}

/**
 * Vocabulary-trainer activity stamps (cross-check 2026-10-25, AI-25). A card
 * row keeps only its LATEST review, so re-reviewing Monday's cards on Tuesday
 * erased Monday from both streaks. The append-only vocab_srs_reviews log
 * (migrations/2026-10-25-vocab-srs-review-log.sql, written by a trigger on
 * vocab_srs_cards) keeps every review. A review both hold — the card's latest,
 * which the trigger copies verbatim — counts once, so the daily goal is not
 * filled twice by one card. Until the log exists its read fails soft (no rows)
 * and the card stamps count alone, as before. Pure.
 */
export function srsReviewStamps(cards, reviews) {
  const seen = new Set();
  const stamps = [];
  const add = (wordId, ts) => {
    const time = ts ? new Date(ts).getTime() : NaN;
    if (Number.isNaN(time)) return;
    const key = `${wordId}|${time}`;
    if (seen.has(key)) return;
    seen.add(key);
    stamps.push(ts);
  };
  (cards || []).forEach((r) => add(r.word_id, r.last_reviewed_at));
  (reviews || []).forEach((r) => add(r.word_id, r.reviewed_at));
  return stamps;
}

/**
 * Gather every activity timestamp for a user across the activity tables, plus
 * whether any lesson row exists (the same two reads, no extra query).
 */
async function fetchActivityTimestamps(userId, read) {
  const [grammar, xray, speaking, reading, listening, srs, writing, exams, lessonItems, lessons, srsLog] = await Promise.all([
    supabase
      .from('user_grammar_progress')
      .select('last_accessed, completed_at')
      .eq('user_id', userId),
    supabase
      .from('xray_usage')
      .select('used_at')
      .eq('user_id', userId),
    supabase
      .from('speaking_evaluations')
      .select('created_at')
      .is('scores->>_pending', null)
      .is('scores->>_failed', null)
      .eq('user_id', userId),
    // Reading and listening both counted for nothing before this: a learner
    // could finish a lesson or a dialogue every day and still show a 0-day
    // streak. Each table marks "done" its own way (src/lib/listeningProgress.js):
    // reading has `completed` + `last_read_at`, listening only `completed_at`.
    // Asking either for the other's column was a 400 on every dashboard load
    // until 2026-09-28, which is why both still counted for nothing.
    supabase
      .from('user_reading_progress')
      .select('last_read_at')
      .eq('user_id', userId)
      .eq('completed', true),
    supabase
      .from('user_listening_progress')
      .select('completed_at')
      .eq('user_id', userId)
      .not('completed_at', 'is', null),
    // Renovation Phase 6: SRS reviews, writing evaluations and completed
    // practice exams are real daily work and feed the streak + goal too.
    supabase
      .from('vocab_srs_cards')
      .select('word_id, last_reviewed_at')
      .eq('user_id', userId)
      .not('last_reviewed_at', 'is', null),
    supabase
      .from('writing_submissions')
      .select('created_at')
      .eq('user_id', userId),
    supabase
      .from('exam_attempts')
      .select('completed_at')
      .eq('user_id', userId)
      .eq('status', 'completed'),
    // P4: the rebuilt course engine. Before this, a learner could do a whole
    // Lektion a day and still see a 0-day streak — the Flame on the course
    // home was measuring everything EXCEPT the course. lesson_attempts is one
    // row per answered item (the work), lesson_progress one row per Lektion
    // (the finish); both fail soft like every source above.
    supabase
      .from('lesson_attempts')
      .select('created_at')
      .eq('user_id', userId),
    supabase
      .from('lesson_progress')
      .select('updated_at')
      .eq('user_id', userId),
    // Every trainer review, not only each card's latest (srsReviewStamps).
    // Newest first, so a long history keeps its recent days under the row cap.
    supabase
      .from('vocab_srs_reviews')
      .select('word_id, reviewed_at')
      .eq('user_id', userId)
      .order('reviewed_at', { ascending: false }),
  ].map(read));

  const stamps = [];
  (grammar.data || []).forEach((r) => stamps.push(...grammarRowStamps(r)));
  (xray.data || []).forEach((r) => r.used_at && stamps.push(r.used_at));
  (speaking.data || []).forEach((r) => r.created_at && stamps.push(r.created_at));
  (reading.data || []).forEach((r) => r.last_read_at && stamps.push(r.last_read_at));
  (listening.data || []).forEach((r) => r.completed_at && stamps.push(r.completed_at));
  stamps.push(...srsReviewStamps(srs.data, srsLog.data));
  (writing.data || []).forEach((r) => r.created_at && stamps.push(r.created_at));
  (exams.data || []).forEach((r) => r.completed_at && stamps.push(r.completed_at));
  (lessonItems.data || []).forEach((r) => r.created_at && stamps.push(r.created_at));
  (lessons.data || []).forEach((r) => r.updated_at && stamps.push(r.updated_at));
  // A missing optional review log falls back to the card stamps (see above).
  const incomplete = [grammar, xray, speaking, reading, listening, srs, writing, exams, lessonItems, lessons]
    .some((result) => result.error);
  return { stamps, incomplete, lessonActivity: lessonActivityFrom(grammar, lessons) };
}

/**
 * Has this learner touched a lesson at all — the scorecard's activation
 * definition (docs/SCORECARD.md §7: any user_grammar_progress OR lesson_progress
 * row)? `true` as soon as either table has a row; `null` (unknown) when a read
 * failed and the other found nothing, so a network error never shows the
 * first-run "start here" card to someone who has started (src/lib/firstRun.js).
 * Takes the two supabase results ({ data, error }) as they come back.
 */
export function lessonActivityFrom(grammarResult, lessonResult) {
  const rows = (r) => (Array.isArray(r?.data) ? r.data.length : 0);
  if (rows(grammarResult) + rows(lessonResult) > 0) return true;
  if (!grammarResult || !lessonResult || grammarResult.error || lessonResult.error) return null;
  return false;
}

/**
 * Consecutive-day streak ending today (or yesterday, so a streak isn't lost
 * before the user has acted today). Derived entirely from activity timestamps.
 */
export function computeStreak(timestamps) {
  const days = new Set(timestamps.map(dayKey).filter(Boolean));
  if (days.size === 0) return 0;

  const has = (d) => days.has(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`);

  const cursor = new Date();
  // If nothing today, allow the streak to be anchored at yesterday.
  if (!has(cursor)) {
    cursor.setDate(cursor.getDate() - 1);
    if (!has(cursor)) return 0;
  }

  let streak = 0;
  while (has(cursor)) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/**
 * The forgiving streak (P4, "completion levers").
 *
 * `computeStreak` above is strict: one missed calendar day and the count is
 * back to zero. That is the rule research flags as the single biggest reason
 * adult learners abandon a course after a normal bad week — and it is not a
 * rule about learning, only about bookkeeping. This variant forgives
 * `graceDaysPer7` missed days in any rolling seven-day window and keeps
 * counting; the second miss inside the same window still ends the streak, so
 * the number never becomes a lie.
 *
 * Both live side by side on purpose: `streak` keeps its meaning for the
 * dashboard (and for tests/progress.test.mjs, which pins strict behaviour),
 * `streakForgiving` is what the rebuilt course home shows on its Flame.
 *
 * Pure. `days` is any iterable of dayKey() strings (a Set is fine).
 * A missed TODAY is free and never spends grace — the learner may still act
 * later today, exactly as the strict version anchors on yesterday.
 *
 * @param {Iterable<string>} days
 * @param {{graceDaysPer7?: number}} [options]
 * @returns {number} days of activity in the surviving streak (missed days are
 *          forgiven, never counted — the number is days worked, not elapsed)
 */
export function computeStreakForgiving(days, { graceDaysPer7 = 1 } = {}) {
  const set = days instanceof Set ? days : new Set(days || []);
  if (set.size === 0) return 0;

  const keyFor = (offset) => {
    const d = new Date();
    d.setDate(d.getDate() - offset);
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  };

  let streak = 0;
  let seen = 0;
  const missOffsets = [];

  for (let offset = 0; seen < set.size && offset < 3650; offset += 1) {
    if (set.has(keyFor(offset))) {
      streak += 1;
      seen += 1;
      continue;
    }
    // Nothing yet today: not a miss, the day is not over.
    if (offset === 0) continue;
    missOffsets.push(offset);
    // Misses inside the seven-day window ENDING at this day (offsets are
    // counted backwards, so the window is (offset-7, offset]).
    const inWindow = missOffsets.filter((o) => o > offset - 7).length;
    if (inWindow > graceDaysPer7) break;
  }

  return streak;
}

/** Count of distinct activities done TODAY — feeds the daily-goal ring (target 3). */
export function computeActivitiesToday(timestamps) {
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${today.getMonth()}-${today.getDate()}`;
  let n = 0;
  timestamps.forEach((ts) => {
    if (dayKey(ts) === todayKey) n += 1;
  });
  return n;
}

const EMPTY_STATS = {
  streak: 0,
  streakForgiving: 0,
  activitiesToday: 0,
  speakingSessions: 0,
  xrayChecks: 0,
  lessonActivity: null, // unknown — see lessonActivityFrom
};

/**
 * Load all Supabase-backed dashboard stats for a user in one call.
 * A failed count is null. Bound each read independently so the others survive a timeout.
 */
export async function loadDashboardStats(userId, run = (query) => query) {
  const read = async (query) => {
    try { return await run(query); }
    catch (error) { return { error }; }
  };
  if (!userId) return { ...EMPTY_STATS };

  try {
    const [{ stamps: timestamps, incomplete, lessonActivity }, speakingCount, xrayCount] = await Promise.all([
      fetchActivityTimestamps(userId, read),
      read(supabase
        .from('speaking_evaluations')
        .select('id', { count: 'exact', head: true })
        .is('scores->>_pending', null)
        .is('scores->>_failed', null)
        .eq('user_id', userId)),
      read(supabase
        .from('xray_usage')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)),
    ]);

    const dayKeys = new Set(timestamps.map(dayKey).filter(Boolean));
    return {
      streak: computeStreak(timestamps),
      streakForgiving: computeStreakForgiving(dayKeys),
      activitiesToday: computeActivitiesToday(timestamps),
      speakingSessions: speakingCount.error ? null : speakingCount.count ?? null,
      xrayChecks: xrayCount.error ? null : xrayCount.count ?? null,
      incomplete,
      lessonActivity,
    };
  } catch (err) {
    console.error('[dashboardStats] loadDashboardStats error:', err);
    return { ...EMPTY_STATS, speakingSessions: null, xrayChecks: null, incomplete: true };
  }
}

export const DAILY_GOAL_TARGET = 3;
