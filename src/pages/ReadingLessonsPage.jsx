import Card from '../components/ui/Card.jsx';
import { useState, useEffect } from 'react';
import DataState from '../components/DataState';
import EmptyState from '../components/EmptyState';
import { withTimeout } from '../utils/withTimeout';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CheckCircle } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { useProgress } from '../contexts/ProgressContext';
import { levels, levelThemes as contentLevelThemes } from '../data/content';
import { getLevelSubtitle } from '../utils/listeningHelpers.js';
import { getReadingLessonsByLevel } from '../services/readingService';
import ReadingLessonCard from '../components/ReadingLessonCard';
import SEO from '../components/SEO';
import Reveal from '../components/ui/Reveal.jsx';
import LibraryIntro from '../components/LibraryIntro.jsx';
import useUiText from '../hooks/useUiText.js';

const ReadingLessonsPage = () => {
  const { level } = useParams();
  const navigate = useNavigate();
  const { i18n } = useTranslation();
  const { say } = useUiText();
  const { setCurrentLevel } = useTheme();
  const { isItemLearned } = useProgress();

  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const current = result?.level === level && result.attempt === attempt ? result : null;
  const loading = !current;
  const error = current?.error;
  const lessons = current?.lessons ?? [];
  const hasLessons = lessons.length > 0;

  const levelInfo = contentLevelThemes[level] || {};
  const isGerman = i18n.language === 'de';

  // Redirect if invalid level
  useEffect(() => {
    if (!levels.includes(level)) {
      navigate('/reading');
      return;
    }
    setCurrentLevel(level);
    return () => setCurrentLevel(null);
  }, [level, navigate, setCurrentLevel]);

  // Fetch lessons from Supabase
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const fetched = await withTimeout(getReadingLessonsByLevel(level, { throwOnError: true }));
        if (!cancelled) setResult({ level, attempt, lessons: fetched });
      } catch {
        if (!cancelled) setResult({ level, attempt, error: true });
      }
    };
    if (levels.includes(level)) {
      load();
    }
    return () => { cancelled = true; };
  }, [level, attempt]);

  const completedCount = lessons.filter((l) =>
    isItemLearned(level, 'readingLessons', l.id)
  ).length;

  const progressPercent =
    lessons.length > 0 ? Math.round((completedCount / lessons.length) * 100) : 0;

  const displayLevel = level.toUpperCase();
  const next = completedCount > 0 && lessons.find(l => !isItemLearned(level, 'readingLessons', l.id));

  return (
    <div className="min-h-screen bg-paper font-body text-ink pt-20 pb-12">
      <SEO title="German Reading Practice" description="Level-appropriate German reading lessons with comprehension exercises from A1 to B2." path="/reading" />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <LibraryIntro skill="reading" level={displayLevel} lead={getLevelSubtitle(displayLevel, i18n.language)}
          next={next && '/reading/' + level + '/' + next.id}>
          {levelInfo.part && <p className="mt-1 text-sm">
            {isGerman ? `Teil ${levelInfo.part} von 2` : `Part ${levelInfo.part} of 2`}
          </p>}
          {hasLessons && <div className="mt-3">
            <p className="font-bold">
              <bdi dir="ltr">{completedCount}/{lessons.length}</bdi> {say('texts marked as read', 'Texte als gelesen markiert', 'من النصوص مقروءة')}
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-pill bg-white/25">
              <div className="h-full rounded-pill bg-white" style={{ width: `${progressPercent}%` }} />
            </div>
          </div>}
        </LibraryIntro>

        {/* Lessons List */}
        <div className="space-y-3">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-[1.0625rem] font-semibold text-ink">
              {isGerman ? 'Leselektionen' : 'Reading Lessons'}
            </h2>
            {hasLessons && <div className="flex items-center gap-2 font-data text-[0.75rem] text-graphite">
              <CheckCircle className="w-4 h-4 text-accent-limette-ink" />
              <span>
                {completedCount} {say('read', 'gelesen', 'مقروء')}
              </span>
            </div>}
          </div>

          <DataState loading={loading} error={error} onRetry={() => setAttempt((a) => a + 1)}>
            {hasLessons ? lessons.map((lesson, index) => (
              <Reveal key={lesson.id} delay={70 * (index % 3)}>
                <ReadingLessonCard
                  lesson={lesson}
                  level={level}
                  index={index}
                  isCompleted={isItemLearned(level, 'readingLessons', lesson.id)}
                />
              </Reveal>
            )) : (
              <EmptyState
                title={isGerman ? 'Keine Lektionen gefunden' : 'No lessons found'}
                message={isGerman
                  ? 'Für diese Stufe sind derzeit keine Leselektionen verfügbar.'
                  : 'There are no reading lessons for this level yet.'}
              />
            )}
          </DataState>
        </div>

        {/* Legend */}
        {hasLessons && <Reveal delay={120}>
          <Card tone="sunk" className="mt-8 p-4">
            <p className="text-xs text-graphite text-center">
              {say('All texts on this level are open to you. Read, check the key words and try a new situation.',
                'Sie haben Zugang zu allen Texten dieser Stufe. Lesen Sie den Text, prüfen Sie die Wörter und lösen Sie eine neue Aufgabe.',
                'كل نصوص هذا المستوى متاحة لك. اقرأ النص وراجع المفردات ثم جرّب موقفًا جديدًا.')}
            </p>
          </Card>
        </Reveal>}
      </div>
    </div>
  );
};

export default ReadingLessonsPage;
