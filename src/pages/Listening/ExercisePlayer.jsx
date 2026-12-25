import { useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useExerciseDetails, useSaveProgress } from '../../hooks/useListening';
import { hasRecording } from '../../lib/listeningRecording.js';
import { calculateScore, allQuestionsAnswered, exerciseAudioUrl } from '../../utils/listeningHelpers';
import AudioPlayer from '../../components/listening/AudioPlayer';
import QuestionCard from '../../components/listening/QuestionCard';
import ResultsView from '../../components/listening/ResultsView';
import SEO from '../../components/SEO';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import Chip from '../../components/ui/Chip.jsx';
import SectionHeading from '../../components/ui/SectionHeading.jsx';
import Reveal from '../../components/ui/Reveal.jsx';

const ExercisePlayer = () => {
  const { level, exerciseNumber } = useParams();
  return <ExerciseAttempt key={`${level}/${exerciseNumber}`} level={level} exerciseNumber={exerciseNumber} />;
};

const ExerciseAttempt = ({ level, exerciseNumber }) => {
  const navigate = useNavigate();
  const { i18n } = useTranslation();
  const isGerman = i18n.language === 'de';
  // The route level is lowercase (/listening/a1.1/…); the DB and the storage
  // folders use the uppercase form — normalize before every display.
  const levelKey = (level || '').toUpperCase();

  const { exercise, dialogues, questions, loading, error } = useExerciseDetails(level, exerciseNumber);
  const { saveProgress } = useSaveProgress();

  const [answers, setAnswers] = useState({});
  const [playsUsed, setPlaysUsed] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(null);
  const [saving, setSaving] = useState(false);

  // One dialogue's questions together: q2, q12 and the q21 dictation all belong
  // to dialogue 2, so a learner can answer them while that dialogue plays
  // instead of needing a full play per block of question numbers (plays are
  // capped). question_number orders within a dialogue; answers and the score
  // are keyed by question id, so the order changes nothing else.
  const orderedQuestions = useMemo(
    () => [...questions].sort((a, b) => (a.dialogue_number ?? 1e9) - (b.dialogue_number ?? 1e9) || a.question_number - b.question_number),
    [questions]
  );

  // A dictation field registers on every edit (QuestionCard); a cleared field
  // is no answer at all, because "all answered" counts the keys.
  const handleAnswer = (questionKey, answer) => {
    if (submitted) return;
    setAnswers((prev) => {
      if (answer === '' || answer == null) {
        const { [questionKey]: _cleared, ...rest } = prev;
        return rest;
      }
      return { ...prev, [questionKey]: answer };
    });
  };

  const handleSubmit = async () => {
    if (submitted || questions.length === 0) return;

    const calculatedScore = calculateScore(questions, answers);
    setScore(calculatedScore);
    setSubmitted(true);

    if (exercise) {
      setSaving(true);
      try {
        await saveProgress(exercise.id, calculatedScore, answers, playsUsed);
      } catch (err) {
        console.error('Error saving progress:', err);
      } finally {
        setSaving(false);
      }
    }
  };

  const handleRetry = () => {
    setAnswers({});
    setPlaysUsed(0);
    setSubmitted(false);
    setScore(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-paper pt-24 flex items-center justify-center" role="status" aria-label="Loading">
        <div className="animate-spin w-8 h-8 border-4 border-rule border-t-siegel rounded-full" aria-hidden="true" />
      </div>
    );
  }

  // An old link to an exercise whose recording was never made: say so, instead
  // of a play button that stays silent.
  const silent = exercise && !hasRecording(exercise);
  if (error || !exercise || silent) {
    return (
      <div className="min-h-screen bg-paper pt-24 px-4">
        <div className="max-w-3xl mx-auto py-16">
          <Card className="p-8 text-center">
            <p className="text-graphite mb-6">
              {silent
                ? (isGerman ? 'Für diese Übung gibt es noch keine Aufnahme.' : 'There is no recording for this exercise yet.')
                : error || (isGerman ? 'Übung nicht gefunden.' : 'Exercise not found.')}
            </p>
            <Button onClick={() => navigate(`/listening/${(level || '').toLowerCase()}`)}>
              {isGerman ? 'Zurück zu den Übungen' : 'Back to exercises'}
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  const audioUrl = exerciseAudioUrl(exercise, level, exerciseNumber);
  const allAnswered = allQuestionsAnswered(questions, answers);

  return (
    <div className="min-h-screen bg-paper font-body text-ink pt-24 pb-12 px-4 sm:px-6 lg:px-8">
      <SEO
        title={`Listening Exercise ${exerciseNumber} - German ${levelKey}`}
        description={`German listening comprehension exercise ${exerciseNumber} for level ${levelKey}. Listen to the dialogues and answer questions.`}
        path={`/listening/${(level || '').toLowerCase()}/${exerciseNumber}`}
      />
      <div className="max-w-3xl mx-auto">
        {/* Back button */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(`/listening/${(level || '').toLowerCase()}`)}
          className="mb-4 -ml-3"
        >
          <ArrowLeft size={18} />
          {levelKey} - {isGerman ? 'Übungen' : 'Exercises'}
        </Button>

        {/* If submitted, show results */}
        {submitted ? (
          <ResultsView
            exercise={exercise}
            questions={orderedQuestions}
            answers={answers}
            score={score}
            dialogues={dialogues}
            audioUrl={audioUrl}
            playsUsed={playsUsed}
            onRetry={handleRetry}
            nextExerciseHref={
              // 6 exercises per level (listening_exercises, marketing.js);
              // after the last one the results CTA falls back to the list.
              Number(exerciseNumber) < 6
                ? `/listening/${(level || '').toLowerCase()}/${Number(exerciseNumber) + 1}`
                : null
            }
          />
        ) : (
          <div className="space-y-6">
            {/* Exercise header */}
            <div>
              <Chip tone="label" className="mb-3">{levelKey}</Chip>
              <SectionHeading
                level={1}
                title={exercise.title || `${isGerman ? 'Übung' : 'Exercise'} ${exerciseNumber}`}
                lead={exercise.description || undefined}
              />
            </div>

            {/* Audio player */}
            <Reveal delay={80}>
              <AudioPlayer
                src={audioUrl}
                onPlayCountChange={setPlaysUsed}
              />
              <p className="font-data text-[0.6875rem] text-graphite mt-2 text-center">
                {isGerman
                  ? 'Hören Sie sich den Dialog an und beantworten Sie die Fragen unten.'
                  : 'Listen to the dialogue and answer the questions below.'}
              </p>
            </Reveal>

            {/* Questions */}
            <div className="space-y-4">
              <h3 className="font-display text-[1.0625rem] font-semibold text-ink">
                {isGerman ? 'Fragen' : 'Questions'} ({Object.keys(answers).length}/{questions.length})
              </h3>
              {orderedQuestions.map((q, i) => (
                <QuestionCard
                  key={q.id || q.question_number}
                  question={q}
                  selectedAnswer={answers[q.id || q.question_number]}
                  onAnswer={handleAnswer}
                  index={i}
                />
              ))}
            </div>

            {/* Submit button — the one primary action on this screen */}
            <Button
              size="lg"
              shimmer
              onClick={handleSubmit}
              disabled={!allAnswered || saving}
              className="w-full"
            >
              <Send size={18} />
              {saving
                ? (isGerman ? 'Wird gespeichert...' : 'Saving...')
                : (isGerman ? 'Antworten abgeben' : 'Submit Answers')}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ExercisePlayer;
