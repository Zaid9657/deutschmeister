import { withTimeout } from '../utils/withTimeout';
import { supabase } from '../utils/supabase';

// ==========================================
// Helpers
// ==========================================

const toDbLevel = (level) => level.toLowerCase();

// ==========================================
// Data Transformation
// ==========================================

function mapDbLessonToApp(dbRow) {
  return {
    id: dbRow.id,
    level: dbRow.level,
    titleDe: dbRow.title_de || '',
    titleEn: dbRow.title_en || '',
    topic: dbRow.topic || '',
    contentDe: dbRow.content_de || '',
    contentEn: dbRow.content_en || '',
    keyVocabulary: dbRow.key_vocabulary || [],
    questions: dbRow.questions || [],
    checks: dbRow.checks || [],
    wordCount: dbRow.word_count || 0,
    difficulty: dbRow.difficulty || 1,
    estimatedReadingTime: dbRow.estimated_reading_time || 5,
    orderIndex: dbRow.order_index || 0,
  };
}

// ==========================================
// Public API
// ==========================================

/**
 * Fetch all reading lessons for a sub-level from Supabase.
 * The list page needs to distinguish a failed read from an empty level.
 * Callers using this for optional lesson navigation can keep their fallback.
 */
export async function getReadingLessonsByLevel(level, { throwOnError = false } = {}) {
  const dbLevel = toDbLevel(level);

  const { data, error } = await supabase
    .from('reading_lessons')
    .select('*')
    .eq('level', dbLevel)
    .order('order_index');

  if (error || !Array.isArray(data)) {
    if (throwOnError) throw error || new Error('Missing reading lessons');
    console.error('[readingService] getReadingLessonsByLevel ERROR:', error);
    return [];
  }

  // Exam parts are sometimes added after the following part. Sort only
  // those slots so that the list and the reader's Next button agree.
  const lessons = data.map(mapDbLessonToApp);
  const number = lesson => Number(lesson.titleDe.match(/wie in der Prüfung, Teil (\d+)/iu)?.[1]);
  const exam = lessons.filter(number).sort((a, b) => number(a) - number(b));
  let slot = 0;
  return lessons.map(lesson => number(lesson) ? exam[slot++] : lesson);
}

/**
 * Fetch a single reading lesson by ID and route level from Supabase.
 * Returns null if not found.
 */
export async function getReadingLessonById(id, level) {
  if (!id || typeof level !== 'string' || !level) return null;
  const dbLevel = toDbLevel(level);
  const { data, error } = await supabase
    .from('reading_lessons')
    .select('*')
    .eq('id', id)
    .eq('level', dbLevel)
    .single();

  if (error) {
    console.error('[readingService] getReadingLessonById ERROR:', error);
    return null;
  }

  if (!data || data.level !== dbLevel) {
    return null;
  }

  return mapDbLessonToApp(data);
}

/**
 * Track lesson completion in user_reading_progress table.
 * Fire-and-forget — errors are logged but not thrown.
 */
export async function markLessonComplete(userId, lessonId) {
  if (!userId || !lessonId) return;

  try {
    // last_read_at is this table's stamp; it has no completed_at column
    // (src/lib/listeningProgress.js), and sending one made every save a 400.
    const now = new Date().toISOString();
    const { error } = await supabase
      .from('user_reading_progress')
      .upsert(
        {
          user_id: userId,
          lesson_id: lessonId,
          completed: true,
          last_read_at: now,
          updated_at: now,
        },
        { onConflict: 'user_id,lesson_id' }
      );
    // supabase-js resolves on a REST error, so the catch below never saw one.
    if (error) console.error('[readingService] markLessonComplete:', error.message);
  } catch (err) {
    console.error('[readingService] markLessonComplete error:', err);
  }
}

/**
 * Load all completed reading lesson IDs for a user.
 * Returns a Set of lesson IDs.
 */
export async function loadUserReadingProgress(userId) {
  if (!userId) return new Set();

  const { data, error } = await supabase
    .from('user_reading_progress')
    .select('lesson_id')
    .eq('user_id', userId)
    .eq('completed', true);

  if (error || !data) {
    return new Set();
  }

  return new Set(data.map((row) => row.lesson_id));
}

// The picker only needs IDs. Fetching full lesson bodies for each level
// multiplied requests and made an incomplete read look like lost progress.
export async function getReadingIndex(levels) {
  const { data, error, count } = await withTimeout(
    supabase.from('reading_lessons').select('id,level', { count: 'exact' })
  );
  if (error) throw error;
  if (!Array.isArray(data) || (count != null && count !== data.length)) {
    throw new Error('Incomplete reading index');
  }
  const lessons = Object.fromEntries(levels.map(level => [level, []]));
  for (const row of data) {
    const key = String(row?.level ?? '').toLowerCase();
    if (!levels.includes(key)) continue;
    if (row.id == null) throw new Error('Missing lesson ID');
    lessons[key].push(row);
  }
  if (levels.some(level => !lessons[level].length)) throw new Error('Missing reading level');
  return lessons;
}
