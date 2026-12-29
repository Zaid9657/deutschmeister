import { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, BookMarked, MessageSquare, Headphones, Radio, Loader2, Filter, FileText, ArrowRight } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { useProgress } from '../contexts/ProgressContext';
import { useAuth } from '../contexts/AuthContext';
import { useSubscription } from '../contexts/SubscriptionContext';
import useUiText from '../hooks/useUiText.js';
import { enqueueWords } from '../services/srsService';
import { levels } from '../data/content';
import { fetchWordsForLevel, fetchSentencesForLevel } from '../services/vocabularyService';
import { fetchTopicsForLevel } from '../services/grammarService';
import { getReadingLessonsByLevel } from '../services/readingService';
import LevelDeck from '../components/vocab/LevelDeck.jsx';
import WordCard from '../components/WordCard';
import SentenceCard from '../components/SentenceCard';
import GrammarTopicCard from '../components/GrammarTopicCard';
import ReadingLessonCard from '../components/ReadingLessonCard';
import PodcastsTab from '../components/level/PodcastsTab';
import { useLevelExercises } from '../hooks/useListening';
import { courseFor } from '../data/courses/index.js';
import { courseDestination } from '../lib/courseLibrary.js';
import ExerciseCard from '../components/listening/ExerciseCard';
import SEO from '../components/SEO';
import EmptyState from '../components/EmptyState';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import Chip from '../components/ui/Chip.jsx';
import Reveal from '../components/ui/Reveal.jsx';
import LibraryIntro from '../components/LibraryIntro.jsx';

// This page is the LIBRARY of a level: words, sentences, grammar, texts and
// listening, in any order. The course is somewhere else and keeps its own
// progress, so nothing here counts a percentage or looks like a second course
// (site check of 2026-12-25). It carries one way back to the course.
const LevelPage = () => {
  const { level } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { say } = useUiText();
  const { setCurrentLevel } = useTheme();
  const { getGrammarTopicProgress, isItemLearned } = useProgress();
  const { user } = useAuth();
  const { hasFullCourse, courseSeat } = useSubscription();
  // A2.1 to B2.2 bought: that course has its own player, not the /course/:level page.
  const ownsEdition = !level.startsWith('a1.') && hasFullCourse(level);

  // "In den Trainer": enqueue the selected category as SRS cards (idempotent).
  // 'added' only when the write landed (enqueueWords returns 0 on an error),
  // and only for the words it added: another category or level starts again
  // at "In den Trainer" (the effect after the category state resets it).
  const [trainerAddState, setTrainerAddState] = useState('idle');
  const trainerAddTarget = useRef(null);
  const handleAddToTrainer = async () => {
    if (!user || trainerAddState === 'adding') return;
    const target = `${level}|${selectedCategory}`;
    trainerAddTarget.current = target;
    setTrainerAddState('adding');
    // Only real DB ids — the mapper falls back to `word-${index}` when a row
    // has none, and those can't reference public.words.
    const ids = filteredVocabulary.map((w) => w.id).filter((id) => /^[0-9a-f-]{36}$/.test(String(id)));
    const added = await enqueueWords(user.id, ids);
    if (trainerAddTarget.current !== target) return; // the learner moved on meanwhile
    setTrainerAddState(added > 0 ? 'added' : 'error');
  };

  // Deep links carry the tab in the query string — PodcastsPage sends users to
  // ?tab=podcasts, the prerendered "Start Listening" CTA to ?tab=listening, and
  // the level test to ?tab=vocabulary. Without this they all landed on the
  // default tab instead.
  const [searchParams, setSearchParams] = useSearchParams();
  const TAB_IDS = ['vocabulary', 'sentences', 'grammar', 'reading', 'listening', 'podcasts'];
  const requestedTab = searchParams.get('tab');
  const activeTab = TAB_IDS.includes(requestedTab) ? requestedTab : 'vocabulary';

  // Keep the URL in sync so the tab survives a refresh or a shared link.
  const selectTab = (tabId) => {
    const next = new URLSearchParams(searchParams);
    if (tabId === 'vocabulary') next.delete('tab');
    else next.set('tab', tabId);
    next.delete('episode');
    setSearchParams(next, { replace: true });
  };

  const [levelVocabulary, setLevelVocabulary] = useState([]);
  const [levelSentences, setLevelSentences] = useState([]);
  const [grammarTopics, setGrammarTopics] = useState([]);
  const [readingLessons, setReadingLessons] = useState([]);
  const [vocabLoading, setVocabLoading] = useState(true);
  const [grammarLoading, setGrammarLoading] = useState(true);
  const [readingLoading, setReadingLoading] = useState(true);
  const [showDeck, setShowDeck] = useState(true);
  const [wordLimit, setWordLimit] = useState(12);
  const [selectedCategory, setSelectedCategory] = useState('all');
  useEffect(() => {
    trainerAddTarget.current = null;
    setTrainerAddState('idle');
  }, [selectedCategory, level]);

  // Listening exercises for this level
  const { exercises: listeningExercises, loading: listeningLoading } = useLevelExercises(level.toUpperCase());

  useEffect(() => {
    if (!levels.includes(level)) {
      navigate('/dashboard');
      return;
    }
    setCurrentLevel(level);
    return () => setCurrentLevel(null);
  }, [level, navigate, setCurrentLevel]);

  // Fetch vocabulary and sentences from Supabase
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setVocabLoading(true);
      const [words, sents] = await Promise.all([
        fetchWordsForLevel(level),
        fetchSentencesForLevel(level),
      ]);
      if (!cancelled) {
        setLevelVocabulary(words);
        setLevelSentences(sents);
        setVocabLoading(false);
      }
    };
    if (levels.includes(level)) {
      load();
    }
    return () => { cancelled = true; };
  }, [level]);

  // Fetch grammar topics from Supabase
  useEffect(() => {
    let cancelled = false;
    const loadGrammar = async () => {
      setGrammarLoading(true);
      const topics = await fetchTopicsForLevel(level);
      if (!cancelled) {
        setGrammarTopics(topics);
        setGrammarLoading(false);
      }
    };
    if (levels.includes(level)) {
      loadGrammar();
    }
    return () => { cancelled = true; };
  }, [level]);

  // Fetch reading lessons from Supabase
  useEffect(() => {
    let cancelled = false;
    const loadReading = async () => {
      setReadingLoading(true);
      const lessons = await getReadingLessonsByLevel(level);
      if (!cancelled) {
        setReadingLessons(lessons);
        setReadingLoading(false);
      }
    };
    if (levels.includes(level)) {
      loadReading();
    }
    return () => { cancelled = true; };
  }, [level]);

  const tabs = [
    { id: 'vocabulary', label: t('levelPage.vocabulary'), icon: BookOpen },
    { id: 'sentences', label: t('levelPage.sentences'), icon: MessageSquare },
    { id: 'grammar', label: t('levelPage.grammar'), icon: BookMarked },
    { id: 'reading', label: t('levelPage.reading'), icon: FileText },
    { id: 'listening', label: t('levelPage.listening'), icon: Headphones },
    { id: 'podcasts', label: t('levelPage.podcasts', 'Podcasts'), icon: Radio },
  ];

  // Format level for display (a1.1 -> A1.1)
  const displayLevel = level.toUpperCase();

  // SEO metadata per level and tab
  const grammarSeo = {
    'A1.1': { title: 'German Grammar A1.1 - Complete Beginner', desc: 'Start learning German grammar with A1.1 beginner lessons. Master personal pronouns, sein & haben, articles, noun gender, and basic word order.' },
    'A1.2': { title: 'German Grammar A1.2 - Elementary Basics', desc: 'Continue your German journey with A1.2 grammar. Learn regular verb conjugation, accusative case, negation, possessive articles, and separable verbs.' },
    'A2.1': { title: 'German Grammar A2.1 - Elementary Intermediate', desc: 'Advance your German with A2.1 grammar topics. Master dative case, two-way prepositions, reflexive verbs, and comparative adjectives.' },
    'A2.2': { title: 'German Grammar A2.2 - Pre-Intermediate', desc: 'Build fluency with A2.2 German grammar. Learn genitive case, relative clauses, passive voice basics, and subordinate clause word order.' },
    'B1.1': { title: 'German Grammar B1.1 - Intermediate', desc: 'Reach intermediate German with B1.1 grammar. Master Konjunktiv II, extended adjective endings, infinitive clauses, and past perfect tense.' },
    'B1.2': { title: 'German Grammar B1.2 - Upper Intermediate', desc: 'Strengthen your German with B1.2 grammar. Learn indirect speech, passive alternatives, advanced modal verbs, and complex sentence structures.' },
    'B2.1': { title: 'German Grammar B2.1 - Advanced Intermediate', desc: 'Polish your German with B2.1 grammar. Master participle constructions, subjunctive mood, nominal style, and advanced relative clauses.' },
    'B2.2': { title: 'German Grammar B2.2 - Upper Advanced', desc: 'Perfect your German with B2.2 grammar. Learn advanced Konjunktiv I, complex passive forms, academic writing style, and nuanced connectors.' },
  };
  const vocabSeo = {
    title: `German Vocabulary ${displayLevel} - Word Lists & Practice`,
    desc: `Build your German vocabulary for level ${displayLevel}. Curated word lists with audio pronunciation, example sentences, and progress tracking.`,
  };
  const listeningSeo = {
    title: `German Listening Practice ${displayLevel} - Audio Exercises`,
    desc: `Improve your German comprehension with ${displayLevel} listening exercises. Dialogues with multiple choice questions and instant feedback.`,
  };
  const podcastsSeo = {
    title: `German Learning Videos ${displayLevel} - Podcasts`,
    desc: `Watch German learning videos for level ${displayLevel}. Conversations on everyday topics for learners.`,
  };

  const tabSeoMap = {
    grammar: grammarSeo[displayLevel] || { title: `German Grammar ${displayLevel}`, desc: `German grammar lessons for level ${displayLevel}.` },
    vocabulary: vocabSeo,
    sentences: { title: `German Sentences ${displayLevel} - Practice Phrases`, desc: `Practice German sentences and phrases for level ${displayLevel}. Learn everyday expressions with translations.` },
    listening: listeningSeo,
    podcasts: podcastsSeo,
    reading: { title: `German Reading Practice ${displayLevel}`, desc: `Read German texts at ${displayLevel} level with vocabulary support and comprehension questions.` },
  };
  const seo = tabSeoMap[activeTab] || tabSeoMap.grammar;
  const seoEducationalLevel = displayLevel.startsWith('A1') ? 'Beginner' : displayLevel.startsWith('A2') ? 'Elementary' : displayLevel.startsWith('B1') ? 'Intermediate' : 'Upper Intermediate';

  const categories = useMemo(() => {
    const counts = new Map();
    for (const { category } of levelVocabulary) {
      if (category) counts.set(category, (counts.get(category) || 0) + 1);
    }
    return [...counts].sort(([a], [b]) => a.localeCompare(b, 'de', { numeric: true }));
  }, [levelVocabulary]);

  // Filter vocabulary by selected category
  const filteredVocabulary = useMemo(() => {
    if (selectedCategory === 'all') return levelVocabulary;
    return levelVocabulary.filter((w) => w.category === selectedCategory);
  }, [levelVocabulary, selectedCategory]);

  const flashcards = useMemo(() => filteredVocabulary.filter(w => w.word && w.translation?.trim() && w.translation !== 'null'), [filteredVocabulary]);
  const compact = activeTab === 'vocabulary' && showDeck;

  // Reset filters when level changes
  useEffect(() => {
    setSelectedCategory('all');
    setWordLimit(12);
  }, [level]);

  return (
    <div className="min-h-screen bg-paper font-body text-ink pt-20 pb-12">
      <SEO
        title={seo.title}
        description={seo.desc}
        path={`/level/${level}`}
        structuredData={{
          "@context": "https://schema.org",
          "@type": "LearningResource",
          "name": seo.title,
          "description": seo.desc,
          "provider": { "@type": "Organization", "@id": "https://deutsch-meister.de/#organization", "name": "DeutschMeister", "url": "https://deutsch-meister.de" },
          "educationalLevel": seoEducationalLevel,
          "inLanguage": "de",
          "isAccessibleForFree": true
        }}
      />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <LibraryIntro skill={activeTab} level={displayLevel}
          context={!compact && say(`${displayLevel} library: extra practice`, `Bibliothek ${displayLevel}: zusätzlich üben`)}
          lead={!compact && say('Practise in any order. This does not change your place in the course.', 'Üben Sie in beliebiger Reihenfolge. Ihr Platz im Kurs ändert sich dadurch nicht.', 'تدرّب بأي ترتيب. لن يتغيّر مكانك في الدورة.')}>
          {(courseFor(level) || ownsEdition) && (
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              {ownsEdition
                ? <Button href={courseDestination(level, courseSeat)} variant="secondary" size="sm">{say('Open the course', 'Kurs öffnen')} <ArrowRight className="h-4 w-4" aria-hidden="true" /></Button>
                : <Button to={`/course/${level}`} variant="secondary" size="sm">{say('Open the course', 'Kurs öffnen')} <ArrowRight className="h-4 w-4" aria-hidden="true" /></Button>}
            </div>
          )}
        </LibraryIntro>

        <nav aria-label={say('Practice by skill', 'Üben nach Fertigkeit', 'تدريب حسب المهارة')}
          className={compact ? 'mb-3 flex gap-2 overflow-x-auto pb-1 [&>button]:shrink-0' :
            'mb-6 grid grid-cols-2 gap-2 min-[430px]:grid-cols-3 md:flex md:flex-wrap [&>button]:justify-center [&>button]:px-2 md:[&>button]:px-4'}>
          {tabs.map((tab) => (
            <Chip
              key={tab.id}
              size="md"
              raised
              tone={activeTab === tab.id ? 'ink' : 'quiet'}
              onClick={() => selectTab(tab.id)}
              aria-pressed={activeTab === tab.id}
              className="min-h-11 whitespace-nowrap"
            >
              <tab.icon className="w-4 h-4" aria-hidden="true" />
              {tab.label}
            </Chip>
          ))}
        </nav>

        {/* Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            {/* Vocabulary Tab */}
            {activeTab === 'vocabulary' && (
              <div>
                {vocabLoading && (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 text-graphite animate-spin" />
                  </div>
                )}
                {!vocabLoading && (
                  <>
                    <div className="mx-auto mb-3 flex max-w-2xl flex-wrap items-center justify-between gap-2">
                      {/* Keep the first word in reach even with dozens of categories. */}
                      {categories.length > 1 && (
                        <label className="flex min-w-0 flex-auto items-center gap-2 font-bold text-siegel">
                          <Filter className="w-4 h-4" aria-hidden="true" />
                          {say('Category', 'Kategorie', 'الفئة')}
                          <select value={selectedCategory} onChange={event => { setSelectedCategory(event.target.value); setWordLimit(12); }}
                            className="min-h-11 min-w-0 max-w-full flex-1 rounded-xl border border-rule bg-white px-3 text-base text-ink sm:max-w-sm">
                            <option value="all">{say('All', 'Alle', 'الكل')} ({levelVocabulary.length})</option>
                            {[false, true].map(course => {
                              const group = categories.filter(([name]) => /^Course\s[AB][12]\.[12]\s/i.test(name) === course);
                              return group.length > 0 && (
                                <optgroup key={String(course)} label={course ? say('Course lessons', 'Kurslektionen', 'دروس الكورس') : say('Topics', 'Themen', 'المواضيع')}>
                                  {group.map(([category, count]) => (
                                    <option key={category} value={category}>{category} ({count})</option>
                                  ))}
                                </optgroup>
                              );
                            })}
                          </select>
                        </label>
                      )}

                      <div className="flex gap-1 rounded-pill border border-rule bg-white p-1">
                        <Button size="sm" aria-pressed={showDeck} variant={showDeck ? 'primary' : 'ghost'} onClick={() => setShowDeck(true)}>
                          {say('Flashcards', 'Lernkarten', 'بطاقات')}
                        </Button>
                        <Button size="sm" aria-pressed={!showDeck} variant={showDeck ? 'ghost' : 'primary'} onClick={() => setShowDeck(false)}>
                          {say('Word list', 'Wortliste', 'قائمة الكلمات')}
                        </Button>
                      </div>
                    </div>
                    {showDeck && flashcards.length > 0 && (
                      <div className="mb-4">
                        <LevelDeck key={JSON.stringify([user?.id, level, selectedCategory])}
                          userId={user?.id} level={level} words={flashcards} />
                      </div>
                    )}
                    {/* Into the trainer — the persisted replacement for the old
                        "Mark learned" checkbox, which was never saved for
                        logged-in users. Adds the (filtered) words as SRS cards. */}
                    {user && filteredVocabulary.length > 0 && (
                      <Card raised edge="siegel" tone="wash" className="mb-5 flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                        <p className="text-sm text-siegel-deep">
                          {say(`Add all ${filteredVocabulary.length} words in this selection for spaced review.`,
                            `Alle ${filteredVocabulary.length} Wörter dieser Auswahl regelmäßig wiederholen.`,
                            `أضف كل كلمات هذه المجموعة للمراجعة المتباعدة. عدد الكلمات ${filteredVocabulary.length}`)}
                        </p>
                        <div className="flex flex-wrap items-center gap-3">
                          <Button
                            size="sm"
                            onClick={handleAddToTrainer}
                            disabled={trainerAddState === 'adding'}
                            className="shrink-0"
                          >
                            {trainerAddState === 'added'
                              ? say('Added ✓', 'Im Trainer ✓', 'تمت الإضافة ✓')
                              : trainerAddState === 'adding'
                                ? say('Adding…', 'Wird hinzugefügt…', 'جارٍ الإضافة…')
                                : trainerAddState === 'error'
                                  ? say('Not added · Retry', 'Nicht hinzugefügt — nochmal versuchen', 'لم تتم الإضافة · أعد المحاولة')
                                  : say('Add to trainer', 'In den Trainer', 'أضف إلى بطاقات المراجعة')}
                          </Button>
                          {/* The first review can start the day the words are added. */}
                          {trainerAddState === 'added' && (
                            <Link to="/vocabulary" className="text-sm font-bold text-siegel transition-colors hover:text-siegel-deep">
                              {say('Practise now →', 'Jetzt üben →', 'تدرّب الآن ←')}
                            </Link>
                          )}
                        </div>
                      </Card>
                    )}

                    {/* Word cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {(!showDeck || !flashcards.length) && filteredVocabulary.slice(0, wordLimit).map((word, index) => (
                        <Reveal key={word.id} delay={Math.min(index, 8) * 70}>
                          <WordCard word={word} level={level} />
                        </Reveal>
                      ))}
                      {levelVocabulary.length === 0 && (
                        <div className="col-span-full">
                          <EmptyState
                            title="No vocabulary here yet"
                            message="This level's word list isn't available right now. The other tabs still work — try Reading or Listening."
                          />
                        </div>
                      )}
                      {levelVocabulary.length > 0 && filteredVocabulary.length === 0 && (
                        <div className="col-span-full">
                          <EmptyState
                            title="No words in this category"
                            message="Nothing matches the filter you picked. Choose a different category to see more."
                          />
                        </div>
                      )}
                    </div>
                    {(!showDeck || !flashcards.length) && filteredVocabulary.length > wordLimit && (
                      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                        <span className="text-sm text-graphite" dir="ltr">{wordLimit} / {filteredVocabulary.length}</span>
                        <Button variant="secondary" onClick={() => setWordLimit(limit => limit + 12)}>
                          {say('Show more words', 'Mehr Wörter anzeigen', 'عرض كلمات إضافية')}
                        </Button>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Sentences Tab */}
            {activeTab === 'sentences' && (
              <div>
                {vocabLoading && (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 text-graphite animate-spin" />
                  </div>
                )}
                {!vocabLoading && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {levelSentences.map((sentence, index) => (
                      <Reveal key={sentence.id} delay={Math.min(index, 8) * 70}>
                        <SentenceCard sentence={sentence} level={level} />
                      </Reveal>
                    ))}
                    {levelSentences.length === 0 && (
                      <div className="col-span-full">
                        <EmptyState
                          title="No sentences here yet"
                          message="This level's sentence set isn't available right now. Try the Grammar or Reading tab in the meantime."
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Grammar Tab */}
            {activeTab === 'grammar' && (
              <div>
                {grammarLoading && (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 text-graphite animate-spin" />
                  </div>
                )}
                {!grammarLoading && grammarTopics.length > 0 && (
                  <div className="space-y-3">
                    {grammarTopics.map((topic, index) => {
                      const topicProgress = getGrammarTopicProgress(level, topic.id);
                      return (
                        <Reveal key={topic.id} delay={Math.min(index, 8) * 90}>
                          <GrammarTopicCard
                            topic={topic}
                            level={level}
                            isCompleted={topicProgress.completed}
                            progress={topicProgress.progress || 0}
                          />
                        </Reveal>
                      );
                    })}
                  </div>
                )}
                {!grammarLoading && grammarTopics.length === 0 && (
                  <Card className="col-span-full p-6 text-center">
                    <p className="text-graphite">No grammar topics available for this level yet.</p>
                  </Card>
                )}
              </div>
            )}

            {/* Reading Tab */}
            {activeTab === 'reading' && (
              <div>
                {readingLoading && (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 text-graphite animate-spin" />
                  </div>
                )}
                {!readingLoading && readingLessons.length > 0 && (
                  <div className="space-y-3">
                    {readingLessons.map((lesson, index) => (
                      <Reveal key={lesson.id} delay={Math.min(index, 8) * 90}>
                        <ReadingLessonCard
                          lesson={lesson}
                          level={level}
                          index={index}
                          isCompleted={isItemLearned(level, 'readingLessons', lesson.id)}
                        />
                      </Reveal>
                    ))}
                  </div>
                )}
                {!readingLoading && readingLessons.length === 0 && (
                  <Card className="p-6 text-center">
                    <p className="text-graphite">No reading lessons available for this level yet.</p>
                  </Card>
                )}
              </div>
            )}

            {/* Listening Tab */}
            {activeTab === 'listening' && (
              <div>
                {listeningLoading && (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 text-graphite animate-spin" />
                  </div>
                )}
                {!listeningLoading && listeningExercises.length > 0 && (
                  <div className="space-y-3">
                    {listeningExercises.map((exercise, index) => (
                      <ExerciseCard key={exercise.id} exercise={exercise} index={index} />
                    ))}
                  </div>
                )}
                {!listeningLoading && listeningExercises.length === 0 && (
                  <Card className="p-6 text-center">
                    <Headphones size={48} className="mx-auto mb-4 text-graphite/50" />
                    <p className="text-graphite">{t('levelPage.noListening', 'No listening exercises available for this level yet.')}</p>
                  </Card>
                )}
              </div>
            )}

            {/* Podcasts Tab */}
            {activeTab === 'podcasts' && (
              <PodcastsTab key={level} subLevel={level.toUpperCase()} />
            )}

          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

export default LevelPage;
