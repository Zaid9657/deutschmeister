import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useLevelExercises } from '../../hooks/useListening';
import DataState from '../../components/DataState';
import EmptyState from '../../components/EmptyState';
import { getLevelSubtitle } from '../../utils/listeningHelpers';
import ExerciseCard from '../../components/listening/ExerciseCard';
import SEO from '../../components/SEO';
import Button from '../../components/ui/Button.jsx';
import LibraryIntro from '../../components/LibraryIntro.jsx';
import { isListeningDone } from '../../lib/listeningProgress.js';
import Reveal from '../../components/ui/Reveal.jsx';

const LevelExercises = () => {
  const { level } = useParams();
  const { i18n } = useTranslation();
  const { exercises, loading, error, retry, progressUnavailable } = useLevelExercises(level);
  // Routes carry the level lowercase (/listening/a1.1) while the subtitle table
  // is keyed on the DB's uppercase form ("A1.1") — normalize here or every
  // level silently falls back to the raw slug.
  const levelKey = (level || '').toUpperCase();
  const subtitle = getLevelSubtitle(levelKey, i18n.language);
  const isGerman = i18n.language === 'de';

  const completed = exercises.filter(ex => isListeningDone(ex.progress)).length;
  const next = !progressUnavailable && completed > 0 && exercises.find(ex => !isListeningDone(ex.progress));

  if (loading || error) {
    return (
      <div className="min-h-screen bg-paper pt-24">
        <DataState loading={loading} error={error} onRetry={retry} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper font-body text-ink pt-20 pb-12 px-4 sm:px-6 lg:px-8">
      <SEO
        title={`German Listening Exercises ${levelKey}`}
        description={`Practice German listening comprehension at level ${levelKey} with audio exercises and comprehension questions.`}
        path={`/listening/${(level || '').toLowerCase()}`}
      />
      <div className="max-w-4xl mx-auto">
        <LibraryIntro skill="listening" level={levelKey} lead={subtitle}
          next={next && '/listening/' + levelKey.toLowerCase() + '/' + next.exercise_number}>
          {completed > 0 && <p className="mt-2 font-bold">
            <bdi dir="ltr">{completed} / {exercises.length}</bdi> {isGerman ? 'abgeschlossen' : 'completed'}
          </p>}
        </LibraryIntro>
        {progressUnavailable && <div role="status" className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <p>{isGerman ? 'Ihr Fortschritt konnte nicht geladen werden.' : 'Listening progress could not load.'}</p>
          <Button variant="secondary" onClick={retry}>{isGerman ? 'Erneut versuchen' : 'Try again'}</Button>
        </div>}

        {/* Exercises list */}
        {exercises.length === 0 ? (
          <EmptyState title={isGerman ? 'Noch keine Übungen verfügbar.' : 'No exercises available yet.'} />
        ) : (
          <div className="space-y-3">
            {exercises.map((exercise, index) => (
              <Reveal key={exercise.id} delay={70 * (index % 3)}>
                <ExerciseCard exercise={exercise} />
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default LevelExercises;
