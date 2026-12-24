import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BookOpen, ChevronRight, CheckCircle } from 'lucide-react';
import { useProgress } from '../contexts/ProgressContext';
import { useSubscription } from '../contexts/SubscriptionContext';
import PracticeAccessChip from '../components/PracticeAccessChip.jsx';
import { levels as ALL_LEVELS, mainLevels, getSubLevels } from '../data/content';
import { getReadingIndex } from '../services/readingService';
import SEO from '../components/SEO';
import { seoProps } from '../data/seoRoutes.js';
import { READING_LESSON_COUNTS_BY_LEVEL } from '../data/marketing';
import Card from '../components/ui/Card.jsx';
import { getLevelSubtitle } from '../utils/listeningHelpers.js';
import SectionHeading from '../components/ui/SectionHeading.jsx';
import Reveal from '../components/ui/Reveal.jsx';
import Aurora from '../components/ui/Aurora.jsx';
import PracticeAbout from '../components/PracticeAbout.jsx';

// Measured against reading_lessons (2026-08-24), not interpolated — the old
// 3,4,5,6,7,8,9,10 ramp here matched no measurement. See src/data/marketing.js.
const LESSON_COUNTS = READING_LESSON_COUNTS_BY_LEVEL;

const ReadingSectionPage = () => {
  const { i18n } = useTranslation();
  const navigate = useNavigate();
  const { isItemLearned } = useProgress();
  const { hasLevelAccess } = useSubscription();

  const [dbLessonCounts, setDbLessonCounts] = useState({});
  const [levelLessons, setLevelLessons] = useState({});

  const isGerman = i18n.language === 'de';

  const [attempt, setAttempt] = useState(0);
  const [unavailable, setUnavailable] = useState(false);
  const accessible = ALL_LEVELS.filter(level => level === 'a1.1' || hasLevelAccess(level)).join(',');
  useEffect(() => {
    let cancelled = false;
    const visible = accessible.split(',');
    setUnavailable(false);
    getReadingIndex(visible).then((lessons) => {
      if (cancelled) return;
      setDbLessonCounts(Object.fromEntries(visible.map(level => [level, lessons[level].length])));
      setLevelLessons(lessons);
    }).catch(() => { if (!cancelled) setUnavailable(true); });
    return () => { cancelled = true; };
  }, [attempt, accessible]);

  // Calculate completed lessons for a level
  const getCompletedCount = (level) => {
    const lessons = levelLessons[level] || [];
    return lessons.filter((l) => isItemLearned(level, 'readingLessons', l.id)).length;
  };

  // Calculate overall progress
  const overallCompleted = Object.keys(levelLessons).reduce(
    (sum, level) => sum + getCompletedCount(level),
    0
  );
  // One denominator for each card, its group and the summary. A partial
  // response must never turn the loaded subset into a completed course.
  const countFor = (level) => dbLessonCounts[level] || levelLessons[level]?.length || LESSON_COUNTS[level] || 0;
  const overallTotal = ALL_LEVELS.reduce((sum, level) => sum + countFor(level), 0);
  const progressReady = ALL_LEVELS.every(level => levelLessons[level]?.length === countFor(level));
  const overallProgress = overallTotal > 0 ? Math.round((overallCompleted / overallTotal) * 100) : 0;

  // Reading level card
  const ReadingLevelCard = ({ level }) => {
    const lessonCount = countFor(level);
    const completedCount = getCompletedCount(level);
    const progressPercent = lessonCount > 0 ? Math.round((completedCount / lessonCount) * 100) : 0;

    const handleClick = () => {
      navigate(`/reading/${level}`);
    };

    const displayLevel = level.toUpperCase();
    const done = progressPercent === 100 && completedCount > 0;

    return (
      <Card
        interactive
        as="button"
        type="button"
        edge={done ? 'limette' : 'paper'}
        onClick={handleClick}
        className="block w-full h-full p-4 text-left"
      >
        <div className="flex items-center gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="font-display text-lg font-semibold text-ink">{displayLevel}</span>
              <PracticeAccessChip level={level} levelAccess={hasLevelAccess(level)} />
            </div>
            <p className="text-sm text-graphite">{getLevelSubtitle(displayLevel, i18n.language)}</p>
            <p className="text-sm text-graphite">
              {lessonCount} {isGerman ? (lessonCount === 1 ? 'Lektion' : 'Lektionen') : (lessonCount === 1 ? 'lesson' : 'lessons')}
            </p>
          </div>

          <div className="flex-shrink-0 flex items-center gap-3">
            {completedCount > 0 && <div className="text-right">
              <p className={`font-data text-sm font-bold ${done ? 'text-accent-limette-ink' : 'text-ink'}`}>
                {completedCount}/{lessonCount}
              </p>
              <p className="font-data text-[0.6875rem] text-graphite">{progressPercent}%</p>
            </div>}
            {done ? (
              <CheckCircle className="w-5 h-5 text-accent-limette-ink" />
            ) : (
              <ChevronRight className="w-5 h-5 text-graphite" />
            )}
          </div>
        </div>

        {progressPercent > 0 && progressPercent < 100 && (
          <div className="mt-3 pt-3 border-t border-rule">
            <div className="h-1.5 overflow-hidden rounded-pill bg-paper-sunk">
              <div
                className="h-full rounded-pill bg-siegel"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}
      </Card>
    );
  };

  return (
    <>
      <SEO
        {...seoProps('/reading')}
        structuredData={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Home", "item": "https://deutsch-meister.de"},
            {"@type": "ListItem", "position": 2, "name": "Reading", "item": "https://deutsch-meister.de/reading/"}
          ]
        }}
      />
      <div className="min-h-screen bg-paper font-body text-ink pt-20 pb-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="relative overflow-hidden rounded-clay mb-8 -mx-2 px-2 py-6 sm:-mx-4 sm:px-4">
          <Aurora />
          <div className="relative flex items-center gap-4">
            <div
              className="hero-line w-14 h-14 rounded-clay bg-siegel text-white shadow-raise-siegel flex items-center justify-center flex-shrink-0"
              style={{ '--d': '60ms' }}
            >
              <BookOpen className="w-7 h-7" />
            </div>
            <SectionHeading
              level={1}
              size="page"
              title={isGerman ? 'Lesen' : 'Reading'}
              lead={isGerman
                ? 'Verbessern Sie Ihr Leseverständnis Schritt für Schritt'
                : 'Improve your reading comprehension step by step'}
            />
          </div>
        </div>

        {unavailable && (
          <Card tone="wash" className="mb-6 flex flex-wrap items-center justify-between gap-3 p-4">
            <p role="status" className="text-sm text-siegel-deep">
              {isGerman ? 'Die Übersicht ist nicht aktuell. Sie können eine Stufe öffnen.' : 'The list could not refresh. You can still choose a level.'}
            </p>
            <button type="button" className="min-h-11 px-3 font-bold text-siegel underline underline-offset-4"
              onClick={() => { setUnavailable(false); setAttempt(n => n + 1); }}>
              {isGerman ? 'Erneut versuchen' : 'Try again'}
            </button>
          </Card>
        )}

        {progressReady && overallCompleted > 0 && (
          <div className="mb-6">
            <div className="flex flex-wrap justify-between gap-2 mb-2">
              <p className="font-semibold">{isGerman ? 'Lesefortschritt' : 'Reading progress'}</p>
              <span className="font-data">{overallCompleted}/{overallTotal} · {overallProgress}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-pill bg-paper-sunk">
              <div className="h-full rounded-pill bg-siegel" style={{ width: `${overallProgress}%` }} />
            </div>
          </div>
        )}

        {/* Level Groups */}
        <div className="space-y-6">
          {mainLevels.map((mainLevel, groupIndex) => {
            const subLevels = getSubLevels(mainLevel);
            const groupLessonCount = subLevels.reduce(
              (sum, l) => sum + countFor(l),
              0
            );

            return (
              <Reveal key={mainLevel} delay={90 * groupIndex}>
                <Card className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <h2 className="font-display text-xl font-semibold text-ink">{mainLevel}</h2>
                    <p className="text-sm text-graphite">
                      {groupLessonCount} {isGerman ? 'Leselektionen' : 'reading lessons'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {subLevels.map((level) => (
                      <ReadingLevelCard key={level} level={level} />
                    ))}
                  </div>
                </Card>
              </Reveal>
            );
          })}
        </div>

        {/* Info note */}
        <Reveal delay={120}>
          <Card tone="sunk" className="mt-8 p-4">
            <p className="text-sm text-graphite text-center">
              {isGerman
                ? 'Leselektionen werden mit steigendem Niveau länger. Jede enthält Schlüsselvokabular und Verständnisfragen.'
                : 'Reading lessons get progressively longer as levels increase. Each includes key vocabulary and comprehension questions.'}
            </p>
          </Card>
        </Reveal>
        <PracticeAbout page="reading" lang={isGerman ? 'de' : 'en'} />
      </div>
    </div>
    </>
  );
};

export default ReadingSectionPage;
