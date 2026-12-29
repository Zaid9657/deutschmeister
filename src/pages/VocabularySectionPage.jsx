import { useState, useEffect } from 'react';
import { levelToSlug } from '../data/courseContents.js';
import useUiText from '../hooks/useUiText.js';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, ChevronRight, CheckCircle, Sun, TreePine, Waves, Moon, Lock } from 'lucide-react';
import { useProgress } from '../contexts/ProgressContext';
import { useAuth } from '../contexts/AuthContext';
import { useSubscription } from '../contexts/SubscriptionContext';
import { isLevelFree } from '../config/freeTier';
import { mainLevels, getSubLevels, levelThemes as contentLevelThemes } from '../data/content';
import { countWordsForLevel } from '../services/vocabularyService';
import { withTimeout } from '../utils/withTimeout';
import SrsTrainer from '../components/vocab/SrsTrainer';
import SEO from '../components/SEO';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import Chip from '../components/ui/Chip.jsx';
import Reveal from '../components/ui/Reveal.jsx';
import LibraryIntro from '../components/LibraryIntro.jsx';
import Stat from '../components/ui/Stat.jsx';

// Name + glyph only. This map used to carry a `color` gradient per band — a
// level is not a grammatical case, and colour means case (design-tokens.js
// rule 1), so the bands are neutral now and the band is named by a chip
// instead. (Class names are not quoted here on purpose: Tailwind's scanner
// does not parse comments, so a quoted legacy class would still be emitted.)
const mainLevelInfo = {
  A1: { name: 'Sunrise Warmth', icon: '🌅' },
  A2: { name: 'Forest Calm', icon: '🌿' },
  B1: { name: 'Ocean Depth', icon: '🌊' },
  B2: { name: 'Twilight Elegance', icon: '🌙' },
};

const iconMap = {
  'a1.1': Sun, 'a1.2': Sun,
  'a2.1': TreePine, 'a2.2': TreePine,
  'b1.1': Waves, 'b1.2': Waves,
  'b2.1': Moon, 'b2.2': Moon,
};

// Defined at module scope on purpose. It used to be declared inside the page
// component, which makes a NEW component type on every render — React then
// unmounts and remounts all eight cards, discarding their DOM and animations.
function VocabularyLevelCard({
  level, iconMap, contentLevelThemes, wordCounts,
  getCompletedCount, isLevelFree, user, hasLevelAccess,
}) {
  const { lang, say } = useUiText();
  const Icon = iconMap[level] || Sun;
  const levelInfo = contentLevelThemes[level] || {};

  const wordCount = wordCounts[level];
  const completedCount = getCompletedCount(level);
  const progressPercent = wordCount > 0 ? Math.round((completedCount / wordCount) * 100) : 0;

  const isFree = isLevelFree(level);
  const canAccess = isFree || (user && hasLevelAccess(level));
  const { loading, accountVerified, refreshSubscription } = useSubscription();

  if (!canAccess && (loading || (user && !accountVerified))) {
    return (
      <Card className="p-5">
        <Chip tone="label">{level.toUpperCase()}</Chip>
        <p className="mt-2 text-sm text-graphite" role="status">
          {loading ? 'Checking access…' : 'We couldn’t check your access.'}
        </p>
        {!loading && <Button variant="secondary" size="sm" className="mt-2" onClick={() => refreshSubscription()}>Try again</Button>}
      </Card>
    );
  }

  // A locked level leads to the static guide. Only accessible word lists
  // use client-side routing. Do not present a filtered guest count as zero.
  const guide = `${lang === 'ar' ? '/ar' : ''}/courses/${levelToSlug(level)}/`;
  return (
    <Card
      as={Link}
      to={canAccess ? `/level/${level}?tab=vocabulary` : guide}
      reloadDocument={!canAccess}
      interactive
      className="relative block overflow-hidden group"
    >
      <div className="p-5">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-clay bg-siegel-wash text-siegel flex items-center justify-center shrink-0">
              <Icon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Chip tone="label">{level.toUpperCase()}</Chip>
                {isFree && <Chip tone="limette">Free</Chip>}
              </div>
              <p className="mt-1 text-[0.8125rem] text-graphite truncate">{levelInfo.name}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {!canAccess ? (
              <Lock className="w-5 h-5 text-graphite" aria-hidden="true" />
            ) : wordCount > 0 ? (
              <Stat value={wordCount} label="words" size="sm" className="text-right" />
            ) : (
              <span className="text-[0.8125rem] text-graphite">
                {wordCount === 0 ? 'No words yet' : wordCount === null ? 'Unavailable' : 'Loading…'}
              </span>
            )}
            {canAccess && (progressPercent === 100 && completedCount > 0 ? (
              <CheckCircle className="w-5 h-5 text-accent-limette" />
            ) : (
              <ChevronRight className="w-5 h-5 text-siegel transition-transform group-hover:translate-x-0.5" />
            ))}
          </div>
        </div>
        {!canAccess && (
          <p className="border-t border-rule pt-3 text-sm font-bold text-siegel">
            {say('Included in the course · View details', 'Im Kurs enthalten · Details ansehen', 'ضمن الدورة · عرض التفاصيل')}
          </p>
        )}

        {/* Progress bar (if started) */}
        {canAccess && progressPercent > 0 && progressPercent < 100 && (
          <div className="mt-3 pt-3 border-t border-rule">
            <div className="h-1.5 bg-paper-sunk rounded-pill overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                className="h-full bg-siegel rounded-pill"
              />
            </div>
          </div>
        )}
      </div>

    </Card>
  );
}

const levels = mainLevels.flatMap((mainLevel) => getSubLevels(mainLevel));

const VocabularySectionPage = () => {
  const { say } = useUiText();
  const navigate = useNavigate();
  const { progress } = useProgress();
  const { user } = useAuth();
  const { hasLevelAccess } = useSubscription();

  const [wordCounts, setWordCounts] = useState({});
  const [requestedLevels, setRequestedLevels] = useState(levels);
  const [expandedLevel, setExpandedLevel] = useState('A1');

  // A missing key is pending, null is unavailable and only a real zero is empty.
  useEffect(() => {
    let cancelled = false;

    const loadCounts = async () => {
      const results = await Promise.all(requestedLevels.map(async (level) => {
        const count = await withTimeout(countWordsForLevel(level)).catch(() => null);
        return [level, count];
      }));
      if (!cancelled) {
        setWordCounts((previous) => ({ ...previous, ...Object.fromEntries(results) }));
      }
    };

    loadCounts();
    return () => { cancelled = true; };
  }, [requestedLevels]);

  const failedLevels = levels.filter((level) => wordCounts[level] === null);
  const countsLoading = levels.some((level) => wordCounts[level] === undefined);
  const retryCounts = () => {
    setWordCounts(Object.fromEntries(Object.entries(wordCounts).filter(([, count]) => count !== null)));
    setRequestedLevels(failedLevels);
  };
  const totalWords = Object.values(wordCounts).reduce((sum, count) => sum + count, 0);

  // Calculate completed words for a level (from progress tracking)
  const getCompletedCount = (level) => progress?.[level]?.vocabulary?.length ?? 0;

  // Count only the levels this visitor can actually open, even if the
  // public metadata includes counts for locked courses.
  const accessible = levels.filter(level => isLevelFree(level) || (user && hasLevelAccess(level)));
  const availableWords = accessible.length === levels.length ? totalWords
    : accessible.reduce((sum, level) => sum + (wordCounts[level] || 0), 0);

  return (
    <>
      <SEO
        title="German Vocabulary by Level | A1-B2 Word Lists"
        description="Build your German vocabulary with organized word lists for levels A1 to B2. Learn essential words with audio pronunciation and example sentences."
        keywords="German vocabulary, German word lists, learn German words, German vocabulary by level, CEFR vocabulary, German nouns, German verbs"
        path="/vocabulary"
        structuredData={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Home", "item": "https://deutsch-meister.de"},
            {"@type": "ListItem", "position": 2, "name": "Vocabulary", "item": "https://deutsch-meister.de/vocabulary"}
          ]
        }}
      />
      <div className="min-h-screen bg-paper font-body text-ink pt-20 pb-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <LibraryIntro skill="vocabulary" lead={say('Choose a level to practise words with pronunciation and examples.',
            'Wählen Sie eine Stufe und üben Sie Wörter mit Aussprache und Beispielen.',
            'اختر مستوى وتدرّب على الكلمات مع النطق والأمثلة.')}>
            <p role="status" className="mt-2 text-sm font-bold">
              {countsLoading ? say('Loading word counts…', 'Wortzahlen werden geladen…', 'جارٍ حساب عدد الكلمات…') : failedLevels.length > 0
                ? say('Some word counts are unavailable.', 'Einige Wortzahlen fehlen.', 'تعذّر تحميل عدد الكلمات لبعض المستويات.')
                : say(`${availableWords} words available to you`, `${availableWords} verfügbare Wörter`, `${availableWords} كلمة متاحة لك`)}
            </p>
            {failedLevels.length > 0 && (
              <Button variant="secondary" size="sm" className="mt-2" onClick={retryCounts}>{say('Retry word counts', 'Erneut laden', 'إعادة المحاولة')}</Button>
            )}
          </LibraryIntro>

          {/* The trainer — the persisted practice mode over the user's own deck */}
          {user && (
            <div className="mb-8">
              <SrsTrainer key={user.id} />
            </div>
          )}

          {/* Level Groups */}
          <div className="space-y-8">
            {mainLevels.map((mainLevel, mainIndex) => {
              const subLevels = getSubLevels(mainLevel);
              const info = mainLevelInfo[mainLevel];
              const isExpanded = expandedLevel === mainLevel;

              return (
                <Reveal key={mainLevel} delay={mainIndex * 90}>
                  {/* Main Level Header */}
                  <button
                    onClick={() => setExpandedLevel(isExpanded ? null : mainLevel)}
                    aria-expanded={isExpanded}
                    className="w-full mb-4 group text-left"
                  >
                    <Card
                      raised
                      edge="siegel"
                      className="flex items-center gap-3 p-4 transition-all duration-150 ease-snap group-hover:-translate-y-0.5 group-active:translate-y-1 group-active:shadow-none"
                    >
                      <span className="text-2xl" aria-hidden="true">{info.icon}</span>
                      <div className="flex-1 text-left">
                        <div className="flex items-center gap-2">
                          <Chip tone="label">{mainLevel}</Chip>
                        </div>
                        <h2 className="mt-1.5 font-display text-xl font-semibold text-ink">
                          Level {mainLevel}
                        </h2>
                        <p className="text-sm text-graphite">{info.name}</p>
                      </div>
                      <ChevronRight
                        className={`w-5 h-5 text-siegel transition-transform ${
                          isExpanded ? 'rotate-90' : ''
                        }`}
                      />
                    </Card>
                  </button>

                  {/* Sub-levels */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="grid gap-4 sm:grid-cols-2 mb-4"
                      >
                        {subLevels.map((level) => (
                          <VocabularyLevelCard
                            key={level}
                            level={level}
                            iconMap={iconMap}
                            contentLevelThemes={contentLevelThemes}
                            wordCounts={wordCounts}
                            getCompletedCount={getCompletedCount}
                            isLevelFree={isLevelFree}
                            user={user}
                            hasLevelAccess={hasLevelAccess}
                          />
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Show first level by default (A1.1) */}
                  {!isExpanded && mainLevel === 'A1' && (
                    <div className="grid gap-4 sm:grid-cols-2 mb-4">
                      {subLevels.map((level) => (
                        <VocabularyLevelCard
                            key={level}
                            level={level}
                            iconMap={iconMap}
                            contentLevelThemes={contentLevelThemes}
                            wordCounts={wordCounts}
                            getCompletedCount={getCompletedCount}
                            isLevelFree={isLevelFree}
                            user={user}
                            hasLevelAccess={hasLevelAccess}
                          />
                      ))}
                    </div>
                  )}
                </Reveal>
              );
            })}
          </div>

          {/* CTA */}
          <Reveal delay={120} className="mt-12">
            <Card raised edge="siegel" className="p-8 sm:p-10 text-center">
              <div className="w-16 h-16 rounded-clay bg-siegel-wash text-siegel flex items-center justify-center mx-auto mb-4">
                <BookOpen className="w-8 h-8" />
              </div>
              <h2 className="font-display text-[1.5625rem] font-semibold leading-tight tracking-[-0.018em] sm:text-[2.125rem] mb-3">
                Ready to Build Your Vocabulary?
              </h2>
              <p className="mb-6 max-w-xl mx-auto text-[0.9375rem] leading-relaxed text-graphite sm:text-base">
                Start with A1.1 and progress through all levels. Each word list includes pronunciation guides,
                example sentences, and category organization to help you learn effectively.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button size="lg" shimmer onClick={() => navigate('/level/a1.1?tab=vocabulary')}>
                  Start at A1.1
                  <ChevronRight className="w-5 h-5" />
                </Button>
                {!user && (
                  <Button size="lg" variant="secondary" onClick={() => navigate('/signup')}>
                    Create a free account
                  </Button>
                )}
              </div>
            </Card>
          </Reveal>
        </div>
      </div>
    </>
  );
};

export default VocabularySectionPage;
