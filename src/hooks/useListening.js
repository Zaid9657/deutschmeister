import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../utils/supabase';
import { useAuth } from '../contexts/AuthContext';
import { withTimeout } from '../utils/withTimeout';
import { LEVEL_ORDER } from '../config/levels';
import { isListeningDone } from '../lib/listeningProgress.js';
import { hasRecording } from '../lib/listeningRecording.js';


export function useListeningLevels() {
  const [levels, setLevels] = useState([]);
  const [progressUnavailable, setProgressUnavailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const { user } = useAuth();
  const retry = useCallback(() => { setLoading(true); setError(null); setAttempt((a) => a + 1); }, []);

  useEffect(() => {
    let cancelled = false;
    async function fetchLevels() {
      try {
        const { data: exercises, error: exError } = await withTimeout(
          supabase
            .from('listening_exercises')
            .select('id, level, exercise_number, status')
            .order('level')
            .order('exercise_number')
        );
        if (exError) throw exError;

        if (!Array.isArray(exercises)) throw new Error('Missing listening index');
        const progressMap = {};
        let progressFailed = false;
        if (user && exercises.length) {
          try {
            const { data: progress, error: progressError } = await withTimeout(
              supabase.from('user_listening_progress')
                .select('exercise_id, completed_at, score')
                .eq('user_id', user.id)
            );
            if (progressError || !Array.isArray(progress)) throw progressError || new Error('Missing listening progress');
            progress.forEach((p) => { progressMap[p.exercise_id] = p; });
          } catch {
            // The exercise catalogue remains usable when only progress failed.
            progressFailed = true;
          }
        }

        const levelData = {};
        LEVEL_ORDER.forEach((level) => {
          levelData[level] = { level, totalExercises: 0, completedExercises: 0 };
        });

        exercises.filter(hasRecording).forEach((ex) => {
          const key = String(ex.level ?? '').toUpperCase();
          if (levelData[key]) {
            levelData[key].totalExercises++;
            if (isListeningDone(progressMap[ex.id])) levelData[key].completedExercises++;
          }
        });

        if (!cancelled) {
          setProgressUnavailable(progressFailed);
          setLevels(Object.values(levelData).filter(level => level.totalExercises > 0));
        }
      } catch (err) {
        if (!cancelled) setError(err.message || 'Failed to load');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchLevels();
    return () => { cancelled = true; };
  }, [user, attempt]);

  return { levels, loading, error, retry, progressUnavailable };
}

export function useLevelExercises(level) {
  const [exercises, setExercises] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const { user } = useAuth();
  const retry = useCallback(() => { setLoading(true); setError(null); setAttempt((a) => a + 1); }, []);

  useEffect(() => {
    let cancelled = false;
    async function fetchExercises() {
      try {
        const { data: exerciseData, error: exError } = await withTimeout(
          supabase
            .from('listening_exercises')
            .select('*')
            .ilike('level', level)
            .order('exercise_number')
        );
        if (exError) throw exError;

        let progressMap = {};
        if (user && exerciseData?.length) {
          const { data: progress } = await supabase
            .from('user_listening_progress')
            .select('*')
            .eq('user_id', user.id)
            .in('exercise_id', exerciseData.map((e) => e.id));
          progress?.forEach((p) => { progressMap[p.exercise_id] = p; });
        }

        if (!cancelled) {
          setExercises(
            (exerciseData || []).filter(hasRecording).map((ex) => ({ ...ex, progress: progressMap[ex.id] || null }))
          );
        }
      } catch (err) {
        if (!cancelled) setError(err.message || 'Failed to load');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    if (level) fetchExercises();
    return () => { cancelled = true; };
  }, [level, user, attempt]);

  return { exercises, loading, error, retry };
}

/** The questions of one listening exercise, outside React — for scoring a part that is not on screen. */
export async function fetchExerciseQuestions(level, exerciseNumber) {
  const { data: exerciseData, error: exError } = await withTimeout(
    supabase
      .from('listening_exercises')
      .select('id')
      .ilike('level', level)
      .eq('exercise_number', parseInt(exerciseNumber))
      .single()
  );
  if (exError) throw exError;
  // Both requests are bounded: a stalled one must end in the runner's retry message, never in a
  // submit button that stays disabled (Codex review).
  const { data, error } = await withTimeout(
    supabase.from('listening_questions').select('*').eq('exercise_id', exerciseData.id).order('question_number')
  );
  if (error) throw error;
  return data || [];
}

export function useExerciseDetails(level, exerciseNumber) {
  const [exercise, setExercise] = useState(null);
  const [dialogues, setDialogues] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => { setLoading(true); setError(null); setAttempt((a) => a + 1); }, []);

  useEffect(() => {
    let cancelled = false;
    async function fetchDetails() {
      try {
        const { data: exerciseData, error: exError } = await withTimeout(
          supabase
            .from('listening_exercises')
            .select('*')
            .ilike('level', level)
            .eq('exercise_number', parseInt(exerciseNumber))
            .single()
        );
        if (exError) throw exError;

        // Bounded like fetchExerciseQuestions, and a failed read is a failed load:
        // supabase-js resolves a network/HTTP failure as { error, data: null }, and
        // publishing `data || []` turned a timed mock part into playable audio with
        // no questions, whose unseen items were later scored wrong.
        const [dialogueRes, questionRes] = await Promise.all([
          withTimeout(supabase.from('listening_dialogues').select('*').eq('exercise_id', exerciseData.id).order('dialogue_number')),
          withTimeout(supabase.from('listening_questions').select('*').eq('exercise_id', exerciseData.id).order('question_number')),
        ]);
        if (dialogueRes.error) throw dialogueRes.error;
        if (questionRes.error) throw questionRes.error;

        if (!cancelled) {
          setExercise(exerciseData);
          setDialogues(dialogueRes.data || []);
          setQuestions(questionRes.data || []);
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    if (level && exerciseNumber) fetchDetails();
    return () => { cancelled = true; };
  }, [level, exerciseNumber, attempt]);

  return { exercise, dialogues, questions, loading, error, retry };
}

export function useSaveProgress() {
  const { user } = useAuth();

  const saveProgress = async (exerciseId, score, answers, playsUsed) => {
    if (!user) return { success: false };
    // No `completed` flag: the row itself plus completed_at IS the completion
    // (src/lib/listeningProgress.js). Sending one made every save a 400.
    const { error } = await supabase
      .from('user_listening_progress')
      .upsert(
        {
          user_id: user.id,
          exercise_id: exerciseId,
          score,
          answers,
          plays_used: playsUsed,
          completed_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,exercise_id' }
      );
    // supabase-js resolves on a REST error; the caller's try/catch never sees it.
    if (error) console.error('[useListening] saveProgress:', error.message);
    return { success: !error, error };
  };

  return { saveProgress };
}
