import { useTranslation } from 'react-i18next';
import { useListeningLevels } from '../../hooks/useListening';
import EmptyState from '../../components/EmptyState';
import Button from '../../components/ui/Button.jsx';
import DataState from '../../components/DataState';
import ListeningLevelCard from '../../components/listening/ListeningLevelCard';
import SEO from '../../components/SEO';
import { seoProps } from '../../data/seoRoutes.js';
import LibraryIntro from '../../components/LibraryIntro.jsx';
import SectionHeading from '../../components/ui/SectionHeading.jsx';
import Reveal from '../../components/ui/Reveal.jsx';
import Tilt from '../../components/ui/Tilt.jsx';
import PracticeAbout from '../../components/PracticeAbout.jsx';
import { useSubscription } from '../../contexts/SubscriptionContext';
import { LEVEL_ORDER } from '../../config/levels';
import { LEVEL_COUNT, LISTENING_EXERCISE_COUNT } from '../../data/marketing.js';

const ListeningHome = () => {
  const { i18n } = useTranslation();
  const { levels, loading, error, retry, progressUnavailable } = useListeningLevels();
  const isGerman = i18n.language === 'de';
  const { hasLevelAccess } = useSubscription();
  // The database answers with the exercises this person may open. The other levels stand here too, as on the reading
  // and podcast pages, with the size every level has (2026-12-26); an open level that is missing is an empty one.
  const shown = LEVEL_ORDER.map((level) => levels.find((l) => l.level === level)
    || (hasLevelAccess(level) ? null : { level, totalExercises: LISTENING_EXERCISE_COUNT / LEVEL_COUNT, completedExercises: 0 })).filter(Boolean);

  if (loading || error) {
    return (
      <div className="min-h-screen bg-paper pt-24">
        <DataState loading={loading} error={error} onRetry={retry} />
      </div>
    );
  }

  return (
    <>
      <SEO
        {...seoProps('/listening')}
        structuredData={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Home", "item": "https://deutsch-meister.de"},
            {"@type": "ListItem", "position": 2, "name": "Listening", "item": "https://deutsch-meister.de/listening/"}
          ]
        }}
      />
      <div className="min-h-screen bg-paper font-body text-ink pt-20 pb-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
        <LibraryIntro skill="listening" lead={isGerman
                ? 'Verbessern Sie Ihr Hörverständnis mit Alltagsdialogen und Übungen.'
                : 'Improve your listening skills with everyday dialogues and exercises.'} />

        {levels.length > 0 && progressUnavailable && (
          <div role="status" className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <p>{isGerman ? 'Ihr Fortschritt konnte nicht geladen werden.' : 'Listening progress could not load.'}</p>
            <Button variant="secondary" onClick={retry}>{isGerman ? 'Erneut versuchen' : 'Try again'}</Button>
          </div>
        )}
        {!levels.length && (
          <EmptyState
            title={isGerman ? 'Keine Hörübungen verfügbar' : 'No listening exercises available'}
            message={isGerman ? 'Versuchen Sie es erneut oder hören Sie einen Podcast.' : 'Try again or practise with a podcast while you wait.'}
            action={<div className="flex flex-wrap justify-center gap-3">
              <Button onClick={retry}>{isGerman ? 'Erneut versuchen' : 'Try again'}</Button>
              <Button to="/podcasts/" variant="secondary">Podcasts</Button>
            </div>}
          />
        )}

        {/* Level grid */}
        {levels.length > 0 && <SectionHeading level={2} className="mb-4"
          title={isGerman ? "Wählen Sie Ihr Niveau" : "Choose your listening level"} />}
        <div className="grid gap-4 sm:grid-cols-2">
          {levels.length > 0 && shown.map((level, index) => (
            <Reveal key={level.level} delay={70 * (index % 3)} className="h-full">
              <Tilt className="h-full">
                <ListeningLevelCard
                  level={level.level}
                  totalExercises={level.totalExercises}
                  completedExercises={level.completedExercises}
                />
              </Tilt>
            </Reveal>
          ))}
        </div>
        <PracticeAbout page="listening" lang={isGerman ? 'de' : 'en'} />
      </div>
    </div>
    </>
  );
};

export default ListeningHome;
