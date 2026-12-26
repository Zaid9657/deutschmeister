import { useState, useRef } from 'react';
import { Headphones, Play, Pause, Loader2, Volume2, ChevronRight, AlertCircle } from 'lucide-react';
import { supabase } from '../../utils/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { isLevelFree } from '../../config/freeTier';
import { hasRecording } from '../../lib/listeningRecording.js';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import Chip from '../ui/Chip.jsx';
import Reveal from '../ui/Reveal.jsx';
import { exerciseAudioUrl } from '../../utils/listeningHelpers';
import { placementListeningQuestions } from './drawQuestions.js';

// The listening step of the placement test. Calm like the written step; the
// transport reuses the /listening/ player's treatment (docs/design/playbook.md):
// one large round siegel button that depresses on press, and the equalizer bars
// running ONLY while audio is actually coming out — paused is seven still dots,
// so motion always means sound.
//
// Every audio/media call below is unchanged: the same refs, the same play
// budget, the same handlers.

const BARS = [1, 2, 3, 4, 5, 6, 7];

const optionClass = (selected) =>
  'flex w-full items-center gap-3 rounded-clay border px-4 py-2.5 text-left select-none ' +
  'shadow-raise transition-all duration-100 ease-snap active:translate-y-1 active:shadow-none ' +
  (selected ? 'border-siegel bg-siegel-wash' : 'border-rule bg-white hover:border-siegel');

const LevelTestListening = ({ onComplete, onSkip }) => {
  const [stage, setStage] = useState('intro'); // intro, loading, testing
  const [exercises, setExercises] = useState([]); // Array of {level, exercise, questions}
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [currentQuestions, setCurrentQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [isPlaying, setIsPlaying] = useState(false);
  const [playCount, setPlayCount] = useState(0);
  const [audioProgress, setAudioProgress] = useState(0);
  const [audioFailed, setAudioFailed] = useState(false);
  const [error, setError] = useState(null);

  const audioRef = useRef(null);
  const maxPlays = 3;

  // Levels to test (one exercise per main level). Signed out, the database hands
  // out the free level only (migrations/2026-08-16-fix-rls-security.sql), so a
  // guest hears one clip, and the intro says one.
  const { user } = useAuth();
  const testLevels = ['A1.1', 'A2.1', 'B1.1', 'B2.1'].filter((level) => user || isLevelFree(level));
  const clips = testLevels.length;

  // Fetch one exercise from each level
  const loadExercises = async () => {
    setStage('loading');
    setError(null);

    try {
      const exercisePromises = testLevels.map(async (level) => {
        const { data: exerciseData, error: exError } = await supabase
          .from('listening_exercises')
          .select('*')
          .eq('level', level)
          .order('exercise_number');

        if (exError) throw exError;
        const playable = (exerciseData || []).filter(hasRecording);
        if (playable.length === 0) return null;

        // Pick a random exercise
        const exercise = playable[Math.floor(Math.random() * playable.length)];

        // Fetch questions
        const { data: questionsData, error: qError } = await supabase
          .from('listening_questions')
          .select('*')
          .eq('exercise_id', exercise.id)
          .order('question_number');

        if (qError) throw qError;

        // Only questions this card can present and score: since Course Factory
        // Wave 2 each A1/A2 exercise also carries dictation rows with no options,
        // and one of those kept "Next Exercise" disabled for good.
        return {
          level,
          exercise,
          questions: placementListeningQuestions(questionsData || [])
        };
      });

      const results = await Promise.all(exercisePromises);
      const validExercises = results.filter(r => r !== null && r.questions.length > 0);

      if (validExercises.length === 0) {
        setError('No listening exercises available');
        return;
      }

      setExercises(validExercises);
      setCurrentQuestions(validExercises[0].questions);
      setStage('testing');

    } catch (err) {
      console.error('Error loading exercises:', err);
      setError('Failed to load exercises');
    }
  };

  // Audio controls
  const togglePlay = () => {
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
    } else if (playCount < maxPlays) {
      setAudioFailed(false);
      if (audioRef.current.error) audioRef.current.load(); // a file that broke off has to be asked for again
      audioRef.current.play().catch((error) => { if (error?.name !== 'AbortError') setAudioFailed(true); });
    }
  };

  const handleAudioEnded = () => {
    setIsPlaying(false);
    setPlayCount(prev => prev + 1);
    setAudioProgress(0);
  };

  const handleTimeUpdate = () => {
    if (audioRef.current && audioRef.current.duration) {
      const progress = (audioRef.current.currentTime / audioRef.current.duration) * 100;
      setAudioProgress(progress || 0);
    }
  };

  // Answer handling
  const handleAnswerSelect = (questionId, option) => {
    let answerKey;
    if (option.match(/^[a-d]\)/)) {
      answerKey = option.charAt(0);
    } else {
      answerKey = option;
    }

    setAnswers(prev => ({
      ...prev,
      [questionId]: answerKey
    }));
  };

  const allQuestionsAnswered = () => {
    if (currentQuestions.length === 0) return false;
    return currentQuestions.every(q => answers[q.id] !== undefined);
  };

  // Navigation
  const nextExercise = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsPlaying(false);
    setAudioFailed(false);
    setPlayCount(0);
    setAudioProgress(0);

    if (currentExerciseIndex < exercises.length - 1) {
      const nextIndex = currentExerciseIndex + 1;
      setCurrentExerciseIndex(nextIndex);
      setCurrentQuestions(exercises[nextIndex].questions);
    } else {
      calculateAndComplete();
    }
  };

  const calculateAndComplete = () => {
    const levelScores = {};

    exercises.forEach(({ level, questions }) => {
      const mainLevel = level.substring(0, 2); // A1, A2, B1, B2
      let correct = 0;
      const total = questions.length;

      questions.forEach(q => {
        if (answers[q.id] === q.correct_answer) {
          correct++;
        }
      });

      levelScores[mainLevel] = {
        correct,
        total,
        percentage: total > 0 ? Math.round((correct / total) * 100) : 0
      };
    });

    // Determine listening level using 60% threshold
    let determinedLevel = 'A1';
    for (const level of ['A1', 'A2', 'B1', 'B2']) {
      if (levelScores[level] && levelScores[level].percentage >= 60) {
        determinedLevel = level;
      } else {
        break;
      }
    }

    // Overall percentage
    const totalCorrect = Object.values(levelScores).reduce((sum, s) => sum + s.correct, 0);
    const totalQuestions = Object.values(levelScores).reduce((sum, s) => sum + s.total, 0);
    const overallPercentage = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;

    onComplete(overallPercentage, {
      levelScores,
      determinedLevel,
      answers
    });
  };

  const currentExercise = exercises[currentExerciseIndex]?.exercise;
  const currentLevel = exercises[currentExerciseIndex]?.level;

  // Error state — checked first. A failed load leaves stage at 'loading'
  // (loadExercises clears the error when it starts again), and while the
  // loading screen was checked first, Retry and Skip never rendered: the
  // spinner turned forever and only a reload, which discards the written
  // answers, got the tester out.
  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-20 pb-16">
        <Card tone="himbeer" className="p-6 text-center">
          <AlertCircle size={36} className="mx-auto mb-3 text-accent-himbeer-ink" aria-hidden="true" />
          <p className="text-[0.9375rem] font-bold text-accent-himbeer-ink">{error}</p>
          <div className="mt-5 flex flex-col-reverse justify-center gap-3 sm:flex-row">
            <Button variant="secondary" onClick={onSkip}>Skip this part</Button>
            <Button onClick={loadExercises}>Try again</Button>
          </div>
        </Card>
      </div>
    );
  }

  // Intro screen
  if (stage === 'intro') {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-20 pb-16">
        <Reveal>
          <Card raised className="p-5 sm:p-8">
            <div className="text-center">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-pill bg-siegel-wash text-siegel">
                <Headphones size={36} />
              </span>
              <h2 className="mt-4 font-display text-[1.5625rem] font-semibold leading-tight tracking-[-0.018em] text-ink">
                Listening
              </h2>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-graphite">
                {clips === 1 ? 'One recording for beginners, then questions about it.' : 'One recording for each level, then questions about it.'}
              </p>
            </div>

            <div className="mt-6 flex flex-col items-center justify-center gap-3 border-y border-rule py-4 sm:flex-row sm:gap-8">
              <span className="inline-flex items-center gap-2 text-[0.875rem] font-bold text-graphite">
                <Volume2 size={18} className="text-siegel" aria-hidden="true" />
                {clips === 1 ? '1 recording' : `${clips} recordings`}
              </span>
              <span className="inline-flex items-center gap-2 text-[0.875rem] font-bold text-graphite">
                <Play size={18} className="text-siegel" aria-hidden="true" />
                Play each one up to 3 times
              </span>
            </div>

            <div className="mt-6">
              <h3 className="font-display text-[1.0625rem] font-semibold text-ink">How it works</h3>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-[0.9375rem] leading-relaxed text-graphite marker:text-siegel">
                <li>
                  {clips === 1
                    ? 'You hear 1 recording at level A1.1. With an account you hear 4, from A1 to B2.'
                    : `You hear ${clips} recordings, one for each level from A1 to B2.`}
                </li>
                <li>Read the questions while you listen. You can play a recording up to 3 times.</li>
                <li>{user ? 'After this part you can take a short speaking test.' : 'After this part you see your result.'}</li>
              </ul>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {testLevels.map((level, i) => (
                <span key={level} className="inline-flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-pill bg-paper-sunk text-[0.75rem] font-bold text-graphite">
                    {i + 1}
                  </span>
                  <Chip tone="label">{level}</Chip>
                </span>
              ))}
            </div>

            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row">
              <Button variant="secondary" onClick={onSkip}>
                Skip this part
              </Button>
              <Button className="flex-1" onClick={loadExercises}>
                Start listening
              </Button>
            </div>
          </Card>
        </Reveal>
      </div>
    );
  }

  // Loading screen
  if (stage === 'loading') {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-20 pb-16">
        <Card raised className="p-10 text-center">
          <Loader2 size={44} className="mx-auto mb-4 animate-spin text-siegel" aria-hidden="true" />
          <h2 className="font-display text-[1.25rem] font-semibold text-ink">One moment …</h2>
          <p className="mt-2 text-[0.9375rem] text-graphite">The recording is being prepared.</p>
        </Card>
      </div>
    );
  }

  // Testing screen
  return (
    <div className="mx-auto max-w-2xl px-4 pt-20 pb-16">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="font-display text-[1.125rem] font-semibold text-ink">Listening</span>
          <Chip tone="label">{currentLevel}</Chip>
        </div>
        <Chip tone="quiet" className="tabular-nums">
          Recording {currentExerciseIndex + 1} of {exercises.length}
        </Chip>
      </div>

      {/* Progress Bar — decorative; the counter chip above carries the number */}
      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-pill bg-paper-sunk" aria-hidden="true">
        <div
          className="h-full rounded-pill bg-siegel transition-[width] duration-300 ease-snap"
          // Dynamic: how far through the exercise set we are.
          style={{ width: `${((currentExerciseIndex) / exercises.length) * 100}%` }}
        />
      </div>

      {/* Audio Player — flat panel, raised controls */}
      {/* It stays in view under the bar while the questions scroll: the visitor answers with the recording running. */}
      <Card tone="sunk" className="sticky top-16 z-10 mt-6 p-3 sm:p-4" data-listening-player>
        <audio
          ref={audioRef}
          src={currentExercise ? exerciseAudioUrl(currentExercise, currentExercise.level, currentExercise.exercise_number) : ''}
          onPlaying={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)} // also when the phone or a headset pauses it
          onError={() => { setIsPlaying(false); setAudioFailed(true); }}
          onEnded={handleAudioEnded}
          onTimeUpdate={handleTimeUpdate}
        />

        <div className="flex items-center gap-3">
          <button
            type="button"
            className={`flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-pill select-none transition-all duration-100 ease-snap ${
              playCount >= maxPlays
                ? 'cursor-not-allowed bg-white text-graphite'
                : 'bg-siegel text-white shadow-raise-siegel hover:bg-siegel-lift active:translate-y-1 active:shadow-none'
            }`}
            onClick={togglePlay}
            disabled={playCount >= maxPlays}
            // Icon-only control: without a label a screen reader announced
            // just "button". The /listening/ player already does this.
            aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
          >
            {isPlaying ? <Pause size={24} /> : <Play size={24} className="ml-0.5" />}
          </button>

          {/* Level meter: animated only while audio is running */}
          {isPlaying ? (
            <div className="equalizer hidden h-8 flex-shrink-0 items-end gap-[3px] sm:flex" aria-hidden="true">
              {BARS.map((bar) => <span key={bar} />)}
            </div>
          ) : (
            <div className="hidden h-8 flex-shrink-0 items-center gap-[3px] sm:flex" aria-hidden="true">
              {BARS.map((bar) => (
                <span key={bar} className="block h-[5px] w-[5px] rounded-pill bg-rule" />
              ))}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="h-2 w-full overflow-hidden rounded-pill bg-white" aria-hidden="true">
              <div
                className="h-full rounded-pill bg-siegel transition-[width] duration-100 ease-linear"
                // Dynamic: audio playhead position.
                style={{ width: `${audioProgress}%` }}
              />
            </div>
          </div>

          <span className="flex-shrink-0 whitespace-nowrap text-[0.8125rem] font-bold tabular-nums text-graphite">
            {playCount}/{maxPlays} plays
          </span>
        </div>

        {audioFailed && (
          <p role="alert" className="mt-3 text-center text-[0.875rem] font-bold text-accent-aprikose-ink">
            The recording could not be played. Check your connection and press play again. This does not use up a play.
          </p>
        )}
        {currentExercise?.title && (
          <p className="mt-2 text-center text-[0.875rem] text-graphite" lang="de" dir="ltr">{currentExercise.title}</p>
        )}
      </Card>

      {/* Questions */}
      <div className="mt-6">
        <h3 className="font-display text-[1.0625rem] font-semibold text-ink">Questions</h3>
        <div className="mt-3 flex flex-col gap-4">
          {currentQuestions.map((question, qIndex) => (
            <Card key={question.id} className="p-4" dir="ltr">
              <p className="text-left text-[0.9375rem] font-bold leading-snug text-ink" lang="de">
                {qIndex + 1}. {question.question_text}
              </p>
              <div className="mt-3 flex flex-col gap-2">
                {question.options?.map((option, oIndex) => {
                  const userAnswer = answers[question.id];
                  let isSelected = false;
                  if (userAnswer) {
                    if (option.match(/^[a-d]\)/)) {
                      isSelected = option.charAt(0) === userAnswer;
                    } else {
                      isSelected = option === userAnswer;
                    }
                  }
                  return (
                    <button
                      key={oIndex}
                      type="button"
                      aria-pressed={isSelected}
                      className={optionClass(isSelected)}
                      onClick={() => handleAnswerSelect(question.id, option)}
                    >
                      <span className="text-[0.9375rem] leading-snug text-ink" lang="de">{option}</span>
                    </button>
                  );
                })}
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <Button variant="secondary" onClick={onSkip}>
          Skip
        </Button>
        <Button
          onClick={nextExercise}
          disabled={!allQuestionsAnswered()}
        >
          {currentExerciseIndex < exercises.length - 1 ? 'Next recording' : user ? 'Continue to speaking' : 'See my result'}
          <ChevronRight size={18} aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
};

export default LevelTestListening;
