import { useMemo, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Send } from 'lucide-react';
import useUiText from '../../hooks/useUiText.js';
import { answeredIn, questionGroups } from '../../components/listening/questionGroups.js';
import { useExerciseDetails, useSaveProgress } from '../../hooks/useListening';
import { hasRecording } from '../../lib/listeningRecording.js';
import { calculateScore, allQuestionsAnswered, exerciseAudioUrl } from '../../utils/listeningHelpers';
import useDialogueAudio from '../../components/listening/useDialogueAudio.js';
import { listeningPrompts } from '../../components/listening/dialoguePractice.js';
import ListeningPractice from '../../components/listening/ListeningPractice.jsx';
import AudioPlayer from '../../components/listening/AudioPlayer';
import QuestionCard from '../../components/listening/QuestionCard';
import ResultsView from '../../components/listening/ResultsView';
import SEO from '../../components/SEO';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import Chip from '../../components/ui/Chip.jsx';
import SectionHeading from '../../components/ui/SectionHeading.jsx';

const ExercisePlayer = () => {
  const { level, exerciseNumber } = useParams();
  return <ExerciseAttempt key={`${level}/${exerciseNumber}`} level={level} exerciseNumber={exerciseNumber} />;
};

const ExerciseAttempt = ({ level, exerciseNumber }) => {
  const navigate = useNavigate();
  const { say, lang } = useUiText();
  const isGerman = lang === 'de';
  // The route level is lowercase (/listening/a1.1/…); the DB and the storage
  // folders use the uppercase form — normalize before every display.
  const levelKey = (level || '').toUpperCase();

  const { exercise, dialogues, questions, loading, error } = useExerciseDetails(level, exerciseNumber);
  const { saveProgress } = useSaveProgress();

  const query = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const levelSlug = levelKey.toLowerCase();
  const launch = query?.get('mode');
  const [practice, setPractice] = useState(() => launch !== 'test'
    && (levelSlug === 'a1.1' || launch === 'practice' || query?.has('dialogue')));
  const [dialogue, setDialogue] = useState(() => Number(query?.get('dialogue')));
  const exerciseKey = levelSlug === 'a1.1' ? Number(exerciseNumber) : null;
  const events = useRef(new Set());
  const record = (action, number = '', flags = {}) => {
    const key = action + number;
    if (events.current.has(key) || typeof window === 'undefined') return;
    events.current.add(key);
    window.dispatchEvent(new CustomEvent('dm:resource', { detail: { skill: 'listening', action, level: levelSlug, mode: practice ? 'practice' : 'test', ...flags } }));
  };
  const start = () => record('start');
  const audioUrl = exerciseAudioUrl(exercise, level, exerciseNumber);
  const clips = useDialogueAudio(audioUrl, levelSlug, exerciseNumber, dialogues, start);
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
  const sortedQuestions = useMemo(
    () => [...questions].sort((a, b) => (a.dialogue_number ?? 1e9) - (b.dialogue_number ?? 1e9) || a.question_number - b.question_number),
    [questions]
  );

  const orderedQuestions = useMemo(
    () => listeningPrompts(sortedQuestions, levelSlug, exerciseNumber, practice),
    [sortedQuestions, levelSlug, exerciseNumber, practice]
  );
  const groups = useMemo(() => questionGroups(orderedQuestions), [orderedQuestions]);
  const [part, setPart] = useState(0);
  const position = Math.max(0, groups.findIndex(g => g.dialogue === dialogue));
  const shortAudio = practice && clips.available(groups[position]?.dialogue);
  const changeMode = next => {
    if (next === practice) return;
    clips.stop();
    clips.pauseFull();
    setPractice(next);
  };
  const groupHeading = useRef(null);
  const current = groups.length > 1 ? groups[part] : null;
  const missing = groups.findIndex(group => answeredIn(group, answers) < group.keys.length);
  const switchGroup = index => {
    setPart(index);
    groupHeading.current?.focus({ preventScroll: true });
    groupHeading.current?.scrollIntoView({ block: 'start' });
  };
  const groupName = group => group.dialogue == null
    ? say('Other questions', 'Weitere Fragen', 'أسئلة أخرى')
    : say('Dialogue', 'Dialog', 'الحوار') + ' ' + group.dialogue;

  const testStarted = Object.keys(answers).length > 0;
  const groupCopy = {
    mode: say('Correction mode', 'Korrekturmodus', 'طريقة التصحيح'),
    practice: say('Dialogue practice', 'Dialogtraining', 'تدريب بالحوار'),
    test: say('Test · submit together', 'Test · alles abgeben', 'الاختبار الكامل'),
    modeHelp: practice
      ? say('No grade. Switching to the test clears practice answers. Only full recordings count towards the test limit.',
        'Ohne Note. Beim Teststart werden Übungsantworten gelöscht. Nur die ganze Aufnahme zählt zum Testlimit.',
        'اسمع الحوار كما تشاء دون درجة. عند بدء الاختبار تُمسح إجابات التدريب. يقتصر حدّ التشغيل على التسجيل الكامل.')
      : testStarted
      ? say('Finish the test to see the answers. Practice is available on your next attempt.',
        'Nach der Abgabe sehen Sie die Lösungen. Beim nächsten Versuch können Sie üben.',
        'سلّم الاختبار لرؤية الحلول. يمكنك اختيار التدريب في المحاولة التالية.')
      : say('Choose before answering. In the test, you see corrections and your score after submission.',
        'Wählen Sie vor der ersten Antwort. Im Test sehen Sie die Korrekturen und das Ergebnis nach der Abgabe.',
        'اختر قبل الإجابة. في الاختبار تظهر التصحيحات والدرجة بعد تسليم كل الإجابات.'),
    choose: say('Choose questions', 'Fragen wählen', 'اختر مجموعة الأسئلة'),
    all: say('All questions','Alle Fragen','كل الأسئلة'),
    unfinished: say('First incomplete group', 'Erste offene Gruppe', 'أول مجموعة غير مكتملة'),
    explanation: say('Switching questions keeps your answers and the audio position.',
      'Beim Wechsel bleiben Ihre Antworten und die Position der Aufnahme erhalten.',
      'تبديل الأسئلة يحافظ على إجاباتك وموضع التسجيل.'),
    allHelp: say('Listen to the dialogue and answer the questions below.',
      'Hören Sie sich den Dialog an und beantworten Sie die Fragen unten.',
      'استمع إلى الحوار وأجب عن الأسئلة أدناه.'),
  };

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
    if (practice || submitted || !allQuestionsAnswered(questions, answers)) return;

    clips.stop();
    record('complete', 'test');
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
    clips.stop();
    setAnswers({});
    setPlaysUsed(0);
    setPart(0);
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
          {levelKey} · {say('Exercises', 'Übungen', 'التمارين')}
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
            clips={clips}
            exerciseKey={exerciseKey}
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
              <p className="mt-1 text-sm text-graphite">{say('AI voices', 'KI-Stimmen', 'أصوات مولّدة بالذكاء الاصطناعي')}</p>
            </div>

            {orderedQuestions.length > 0 && (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-1 rounded-clay border border-rule bg-paper-sunk p-1"
                  role="group" aria-label={groupCopy.mode}>
                  {[true, false].map(isPractice => (
                    <button key={String(isPractice)} type="button" aria-pressed={practice === isPractice}
                      disabled={isPractice && testStarted}
                      onClick={() => changeMode(isPractice)}
                      className="min-h-11 rounded-xl px-2 py-2 text-sm font-bold text-siegel-deep aria-pressed:bg-siegel aria-pressed:text-white disabled:opacity-50">
                      {isPractice ? groupCopy.practice : groupCopy.test}
                    </button>
                  ))}
                </div>
                <p className="text-sm text-graphite">
                  {groupCopy.modeHelp}
                </p>
              </div>
            )}

            {/* Audio player */}
            <div ref={clips.full} hidden={shortAudio} onPlayCapture={clips.stop} className="top-16 z-20 bg-paper py-1 [@media(min-height:640px)]:sticky [body:has([data-urgency])_&]:!static">
              <AudioPlayer
                src={audioUrl}
                onPlayCountChange={count => { start(); setPlaysUsed(count); }}
              />
            </div>
            {practice ? (
              <ListeningPractice questions={orderedQuestions} dialogues={dialogues} groups={groups} clips={clips}
                exercise={exerciseKey} position={position} onMove={index => setDialogue(groups[index].dialogue)}
                onTransfer={correct => record('transfer', '', { correct, helped: false })}
                onStart={start} onComplete={number => record('complete', number)} />
            ) : (
              <>
                <div className="space-y-4">
                  <div ref={groupHeading} tabIndex={-1} className="scroll-mt-64">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="font-display text-lg font-semibold text-ink">
                        {say('Questions', 'Fragen', 'الأسئلة')} <bdi dir="ltr">{Object.keys(answers).length}/{questions.length}</bdi>
                      </h2>
                      {groups.length > 1 && (
                        <select className="min-h-11 max-w-full rounded-xl border border-rule bg-white px-3 font-bold text-siegel-deep"
                          aria-label={groupCopy.choose}
                          value={part} onChange={e => setPart(Number(e.target.value))}>
                          {groups.map((group, i) => (
                            <option key={i} value={i}>
                              {groupName(group)} · {answeredIn(group, answers)}/{group.keys.length}
                            </option>
                          ))}
                          <option value={-1}>{groupCopy.all}</option>
                        </select>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-graphite">
                      {current
                        ? groupCopy.explanation
                        : groupCopy.allHelp}
                    </p>
                  </div>
                  {orderedQuestions.map((q, i) => (
                    <QuestionCard
                      key={q.id || q.question_number}
                      hidden={Boolean(current && (i < current.first || i >= current.first + current.keys.length))}
                      question={q}
                      selectedAnswer={answers[q.id || q.question_number]}
                      onAnswer={(key, value) => { if (value) start(); handleAnswer(key, value); }}
                      index={i}
                    />
                  ))}
                </div>

                {current && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Button variant="secondary" disabled={part === 0} onClick={() => switchGroup(part - 1)}>
                      {say('Previous', 'Zurück', 'السابق')}
                    </Button>
                    {part + 1 < groups.length ? (
                      <Button onClick={() => switchGroup(part + 1)}>
                        {groupName(groups[part + 1])}
                      </Button>
                    ) : missing >= 0 && missing !== part && (
                      <Button onClick={() => switchGroup(missing)}>
                        {groupCopy.unfinished}
                      </Button>
                    )}
                  </div>
                )}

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
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ExercisePlayer;
