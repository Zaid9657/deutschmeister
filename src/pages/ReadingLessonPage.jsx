import useUiText from '../hooks/useUiText.js';
import { readingWords, readingMinutes } from '../utils/readingLabels';
import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  ChevronLeft,
  BookOpen,
  Eye,
  EyeOff,
  CheckCircle,
  Clock,
} from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { useProgress } from '../contexts/ProgressContext';
import { useAuth } from '../contexts/AuthContext';
import LevelSubscriptionGuard from '../components/LevelSubscriptionGuard';
import { levels } from '../data/content';
import {
  getReadingLessonById,
  getReadingLessonsByLevel,
  markLessonComplete,
} from '../services/readingService';
import { arabicReading } from '../services/arabicReading';
import VocabularyList from '../components/VocabularyList';
import ReadingChecks from '../components/ReadingChecks';
import ComprehensionQuestions from '../components/ComprehensionQuestions';
import ReadingPractice from '../components/ReadingPractice.jsx';
import { readingEvent } from '../lib/readingPractice.js';
import SEO from '../components/SEO';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import Chip from '../components/ui/Chip.jsx';
import Reveal from '../components/ui/Reveal.jsx';

const ReadingLessonPage = () => {
  const { level, lessonId } = useParams();
  const navigate = useNavigate();
  const { i18n, t } = useTranslation();
  const { say } = useUiText();
  const { setCurrentLevel } = useTheme();
  const { isItemLearned, markAsLearned } = useProgress();
  const { user } = useAuth();

  const routeKey = `${user?.id || "guest"}/${level}/${lessonId}`;
  const [result, setResult] = useState(null);
  const lesson = result?.key === routeKey ? result.lesson : null;
  const allLessons = result?.key === routeKey ? result.allLessons : [];
  const loading = result?.key !== routeKey;
  const [showTranslation, setShowTranslation] = useState(false);
  const [showWords, setShowWords] = useState(false);
  const [showQuestions, setShowQuestions] = useState(false);
  // Only the read marker persists. The result belongs to this visit.
  const [summary, setSummary] = useState(null);
  const activity = useRef({ started: false, helped: false });

  const isGerman = i18n.language === 'de';
  const isCompleted = lesson ? isItemLearned(level, 'readingLessons', lesson.id) : false;

  // Redirect if invalid
  useEffect(() => {
    if (!levels.includes(level)) {
      navigate('/dashboard');
      return;
    }
    setCurrentLevel(level);
    return () => setCurrentLevel(null);
  }, [level, navigate, setCurrentLevel]);

  // Keep the fetched row bound to both route segments, including during a
  // route transition before the next effect has started.
  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    setShowTranslation(false);
    setShowWords(window.location.hash === '#reading-words');
    setShowQuestions(window.location.hash === '#reading-questions');
    setSummary(null);
    activity.current = { started: false, helped: false };
    const load = async () => {
      const [fetchedLesson, fetchedAll] = await Promise.all([
        getReadingLessonById(lessonId, level).then(row => arabicReading(row, controller.signal)),
        getReadingLessonsByLevel(level),
      ]);
      if (!cancelled) {
        setResult({ key: routeKey, lesson: fetchedLesson, allLessons: fetchedAll });
      }
    };
    if (levels.includes(level)) load();
    return () => { cancelled = true; controller.abort(); };
  }, [level, lessonId, routeKey]);

  // Find current lesson index and neighbors
  const currentIndex = allLessons.findIndex((l) => l.id === lessonId);
  const previousLesson = currentIndex > 0 ? allLessons[currentIndex - 1] : null;
  const nextLesson = currentIndex >= 0 && currentIndex < allLessons.length - 1 ? allLessons[currentIndex + 1] : null;

  const handleMarkComplete = async () => {
    if (!lesson || isCompleted) return;
    await markAsLearned(level, 'readingLessons', lesson.id);
    if (user) {
      markLessonComplete(user.id, lesson.id);
    }
  };

  const handleChecksComplete = (score) => {
    setSummary(score);
    readingEvent(level, 'complete');
    if (!score.missed.length) handleMarkComplete();
  };

  const startActivity = (event) => {
    if (!event.target.closest('button,summary,textarea,a[href^="#"]')) return;
    if (!activity.current.started) {
      activity.current.started = true;
      readingEvent(level);
    }
    if (event.target.closest('.dm-translation, [data-reading-help]')) activity.current.helped = true;
  };

  const handleNavigateLesson = (targetLesson) => {
    if (targetLesson) {
      navigate(`/reading/${level}/${targetLesson.id}`);
    }
  };

  if (loading) {
    return (
      <div
        className="min-h-screen bg-paper pt-20 flex items-center justify-center"
        role="status"
        aria-label="Loading"
      >
        <div className="animate-spin w-10 h-10 border-4 border-rule border-t-siegel rounded-full" aria-hidden="true" />
      </div>
    );
  }

  if (!lesson || lesson.level !== level) {
    return (
      <div className="min-h-screen bg-paper pt-20 pb-12">
        <div className="max-w-2xl mx-auto px-4 pt-12">
          <Card className="p-8">
            <h2 className="font-display text-xl font-semibold text-accent-himbeer-ink mb-4">
              {isGerman ? 'Lektion nicht gefunden' : 'Lesson not found'}
            </h2>
            <p className="text-sm text-graphite mb-6">
              {isGerman
                ? 'Diese Lektion konnte nicht in der Datenbank gefunden werden.'
                : 'This lesson could not be found in the database.'}
            </p>
            <Button onClick={() => navigate(`/reading/${level}`)}>
              {t('common.back')}
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  // Split content into paragraphs for display
  const germanParagraphs = lesson.contentDe
    ? lesson.contentDe.split('\n').filter((p) => p.trim())
    : [];
  const englishParagraphs = lesson.contentEn
    ? lesson.contentEn.split('\n').filter((p) => p.trim())
    : [];

  const parallel = germanParagraphs.length === englishParagraphs.length && englishParagraphs.length > 0;
  const sections = [
    ['reading-text', say('Text', 'Text', 'النص')],
    lesson.keyVocabulary?.length && ['reading-words', say('Words', 'Wörter', 'المفردات'), setShowWords],
    lesson.checks?.length && ['reading-checks', say('Check', 'Test', 'اختبر فهمك')],
    ['reading-practice', say('Apply', 'Anwenden', 'طبّق')],
    lesson.questions?.length && ['reading-questions', say('Questions', 'Fragen', 'الأسئلة'), setShowQuestions],
  ].filter(Boolean);

  return (
    <LevelSubscriptionGuard level={lesson.level}>
    <div className="min-h-screen bg-paper font-body text-ink pt-20 pb-12">
      <SEO
        title={`${lesson.titleEn || lesson.titleDe} - German Reading ${level.toUpperCase()}`}
        description={`Read and understand: ${lesson.titleEn || lesson.titleDe}. German reading practice for ${level.toUpperCase()} with vocabulary and comprehension questions.`}
        path={`/reading/${level}/${lessonId}`}
      />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-6">
          <Button variant="ghost" size="sm" onClick={() => navigate(`/reading/${level}`)} className="mb-3 -ml-3">
            <ArrowLeft className="w-5 h-5" />
            {t('common.back')}
          </Button>

          {/* Lesson Title Card */}
          <Card raised edge={isCompleted ? 'limette' : 'siegel'} className="p-6">
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-clay bg-siegel text-white shadow-raise-siegel flex items-center justify-center flex-shrink-0">
                <BookOpen className="w-7 h-7" />
              </div>
              <div className="flex-1 min-w-0">
                <h1 className="font-display text-xl sm:text-[1.75rem] font-semibold leading-tight tracking-[-0.018em] text-ink">
                  {isGerman ? lesson.titleDe : lesson.titleEn}
                </h1>
                <div className="flex flex-wrap items-center gap-3 mt-2">
                  <Chip tone="label">{level.toUpperCase()}</Chip>
                  {lesson.topic && <Chip tone="quiet">{lesson.topic}</Chip>}
                  <span className="flex items-center gap-1 font-data text-[0.6875rem] text-graphite">
                    <BookOpen className="w-3.5 h-3.5" />
                    {readingWords(lesson.wordCount, isGerman)}
                  </span>
                  <span className="flex items-center gap-1 font-data text-[0.6875rem] text-graphite">
                    <Clock className="w-3.5 h-3.5" />
                    {readingMinutes(lesson.estimatedReadingTime)}
                  </span>
                </div>
              </div>
              {isCompleted && (
                <CheckCircle className="w-6 h-6 text-accent-limette-ink flex-shrink-0" />
              )}
            </div>
          </Card>
        </div>

        <div onClickCapture={startActivity} onInputCapture={startActivity}>
        {/* Reading Content — reference material, so it stays FLAT: hairlines,
            generous line height, nothing floating (design-tokens.js rule 3). */}
        <nav aria-label={say('Lesson sections', 'Lektionsabschnitte', 'أقسام درس القراءة')}
          className="mb-4 flex flex-wrap gap-1 rounded-xl bg-siegel-wash p-1">
          {sections.map(([id, label, expand]) => (
            <a key={id} href={`#${id}`} onClick={() => expand?.(true)}
              className="inline-flex min-h-11 flex-auto items-center justify-center rounded-lg px-2 text-sm font-bold text-siegel-deep hover:bg-white focus:bg-white">
              {label}
            </a>
          ))}
        </nav>
        <Reveal id="reading-text" tabIndex={-1} className="mb-6 scroll-mt-28">
          <Card className="overflow-hidden">
            {/* Content Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule bg-paper-sunk px-6 py-4">
              <h2 className="font-display text-[1.0625rem] font-semibold text-ink">
                {say('Reading text', 'Lesetext', 'نص القراءة')}
              </h2>
              <Button data-reading-help="" variant="secondary" size="sm" aria-pressed={showTranslation} disabled={!englishParagraphs.length} onClick={() => setShowTranslation(!showTranslation)}>
                {showTranslation ? (
                  <>
                    <EyeOff className="w-4 h-4" />
                    {say('Hide translation', 'Übersetzung verbergen', 'أخفِ الترجمة')}
                  </>
                ) : (
                  <>
                    <Eye className="w-4 h-4" />
                    {say('Show translation', 'Übersetzung zeigen', 'أظهر الترجمة')}
                  </>
                )}
              </Button>
            </div>

            {lesson.arabicUnavailable && (
              <p role="status" className="px-6 pt-4">تعذّر تحميل الترجمة العربية. يمكنك متابعة القراءة بالألمانية أو <button className="underline" onClick={() => window.location.reload()}>إعادة المحاولة</button>.</p>
            )}
            {/* Match the two columns only when both versions have the same
                paragraph count. Without alignment, keep a full translation. */}
            <div className="p-4 sm:p-6">
              <div className={showTranslation && parallel ? 'divide-y divide-rule' : 'max-w-prose'}>
                {germanParagraphs.map((paragraph, index) => (
                  <div key={index} className={showTranslation && parallel
                    ? 'grid gap-2 py-4 sm:grid-cols-2 sm:gap-6 first:pt-0 last:pb-0'
                    : 'mb-4 last:mb-0'}>
                    <p id={`reading-paragraph-${index}`} tabIndex={-1} lang="de" dir="ltr"
                      className="scroll-mt-28 text-left text-ink leading-[1.8] text-base sm:text-lg target:bg-siegel-wash">
                      {paragraph}
                    </p>
                    {showTranslation && parallel && (
                      <p dir="auto" className="rounded-lg bg-siegel-wash px-3 py-2 leading-relaxed text-siegel-deep">
                        {englishParagraphs[index]}
                      </p>
                    )}
                  </div>
                ))}
              </div>
              {showTranslation && !parallel && englishParagraphs.length > 0 && (
                <div className="mt-5 space-y-3 rounded-xl bg-siegel-wash p-4">
                  {englishParagraphs.map((paragraph, index) => (
                    <p key={index} dir="auto" className="text-siegel-deep leading-relaxed">{paragraph}</p>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </Reveal>

        {/* Key Vocabulary */}
        <Reveal id="reading-words" tabIndex={-1} delay={80} className="mb-6 scroll-mt-28">
          <VocabularyList vocabulary={lesson.keyVocabulary} isOpen={showWords} setIsOpen={setShowWords} />
        </Reveal>

        {/* Auto-checkable Richtig/Falsch and exam-style choice items */}
        {lesson.checks?.length > 0 && (
          <Reveal id="reading-checks" tabIndex={-1} delay={120} className="mb-6 scroll-mt-28">
            <ReadingChecks key={routeKey} checks={lesson.checks} paragraphs={germanParagraphs} onAllAnswered={handleChecksComplete} />
          </Reveal>
        )}

        {summary && (
          <div className="mb-4 rounded-xl bg-siegel-wash p-4 leading-relaxed text-ink" role="status">
            <p className="font-bold">
              {say(`${summary.correct} of ${summary.total} correct on this attempt`, `${summary.correct} von ${summary.total} in diesem Durchgang richtig`, `${summary.correct} من ${summary.total} صحيحة في هذه المحاولة`)}
            </p>
            {summary.missed.length > 0 ? (
              <>
                <p>{say('You finished the text. Revisit the evidence and try a new situation.', 'Sie haben den Text gelesen. Prüfen Sie die Belege und versuchen Sie eine neue Aufgabe.', 'أنهيت النص. راجع الدليل في الجمل ثم جرّب موقفًا جديدًا.')}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {summary.missed.map(index => (
                    <a key={index} href={`#reading-check-${index}`}
                      className="inline-flex min-h-11 items-center rounded-xl bg-white px-3 text-sm font-bold text-siegel-deep underline">
                      {say(`Review ${index + 1}`, `Frage ${index + 1} prüfen`, `راجع السؤال ${index + 1}`)}
                    </a>
                  ))}
                </div>
              </>
            ) : <p>{say('Now try a new situation.', 'Jetzt folgt eine neue Aufgabe.', 'جرّب الآن موقفًا جديدًا.')}</p>}
          </div>
        )}

        <div id="reading-practice" tabIndex={-1} className="mb-6 scroll-mt-28">
          <ReadingPractice key={routeKey} lesson={lesson}
            onFirstChoice={correct => readingEvent(level, { correct, helped: activity.current.helped || Boolean(summary?.missed.length) })} />
        </div>

        {/* Comprehension Questions */}
        <Reveal id="reading-questions" tabIndex={-1} delay={160} className="mb-6 scroll-mt-28">
          <ComprehensionQuestions key={lesson.id} questions={lesson.questions} isOpen={showQuestions} setIsOpen={setShowQuestions} />
        </Reveal>

        {/* Mark Complete / Navigation */}
        <Reveal delay={240}>
          <Card className="p-6">
            <div className="mb-4 space-y-3">
              {!isCompleted ? (
                <Button variant="secondary" onClick={handleMarkComplete} className="w-full">
                  {say('Mark as read', 'Als gelesen markieren', 'ضع علامة «قرأت النص»')}
                </Button>
              ) : (
                <p role="status" className="text-sm text-graphite">
                  {user ? say('Marked as read.', 'Als gelesen markiert.', 'وُضعت علامة «قرأت النص».')
                    : say('Marked as read in this browser.', 'In diesem Browser als gelesen markiert.', 'وُضعت علامة «قرأت النص» في هذا المتصفح.')}
                </p>
              )}
              <Button className="w-full" to={nextLesson ? `/reading/${level}/${nextLesson.id}` : `/reading/${level}`}>
                {nextLesson ? say('Next text', 'Nächster Text', 'النص التالي') : say('All texts', 'Alle Texte', 'كل النصوص')}
              </Button>
            </div>

            {/* Previous / Next Navigation */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleNavigateLesson(previousLesson)}
                disabled={!previousLesson}
              >
                <ChevronLeft className="w-5 h-5" />
                {say('Previous', 'Vorheriger Text', 'النص السابق')}
              </Button>

              <span dir="ltr" className="font-data text-[0.75rem] text-graphite">
                {currentIndex >= 0 ? `${currentIndex + 1} / ${allLessons.length}` : ''}
              </span>

            </div>
          </Card>
        </Reveal>
        </div>
      </div>
    </div>
    </LevelSubscriptionGuard>
  );
};

export default ReadingLessonPage;
