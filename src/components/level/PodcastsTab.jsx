import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '../../utils/supabase';
import { difficultyLabel } from '../../lib/podcastDifficulty.js';
import useUiText from '../../hooks/useUiText.js';
import { withTimeout } from '../../utils/withTimeout.js';
import DataState from '../DataState.jsx';
import { Play, Clock, X, Radio, Youtube } from 'lucide-react';
import { YOUTUBE_CHANNEL_URL } from '../../data/navigation';
import { shownPodcasts } from '../../config/ownerSwitches.js';
import Card from '../ui/Card.jsx';
import Chip from '../ui/Chip.jsx';
import Reveal from '../ui/Reveal.jsx';

const PodcastsTab = ({ subLevel }) => {
  const { lang, say } = useUiText();
  const closeLabel = say('Close podcast player', 'Podcast schließen', 'أغلق مشغّل البودكاست');
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [podcasts, setPodcasts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPodcast, setSelectedPodcast] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const linkedEpisode = searchParams.get('episode');
  const isGerman = lang === 'de';

  useEffect(() => {
    let cancelled = false;
    const fetchPodcasts = async () => {
      setLoading(true);
      setError(false);
      try {
        const result = await withTimeout(supabase.from('podcasts')
          .select('*').eq('sub_level', subLevel).eq('is_published', true).order('podcast_order'));
        if (cancelled) return;
        if (result.error || !Array.isArray(result.data)) setError(true);
        else setPodcasts(shownPodcasts(result.data));
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchPodcasts();
    return () => { cancelled = true; };
  }, [subLevel, attempt]);

  // A row on /podcasts/ links to its own episode: open that player.
  useEffect(() => {
    const episode = linkedEpisode && podcasts.find((p) => p.id === linkedEpisode);
    if (episode) setSelectedPodcast(episode);
  }, [linkedEpisode, podcasts]);

  const formatTime = (seconds) => {
    if (!seconds || isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const selectPodcast = (podcast) => {
    setSelectedPodcast(podcast);
  };

  const closePodcast = () => {
    setSelectedPodcast(null);
    if (!linkedEpisode) return;
    const next = new URLSearchParams(searchParams);
    next.delete('episode');
    setSearchParams(next, { replace: true });
  };

  // Difficulty is a content label, not a case — it takes accent tones only.
  const difficultyTone = (difficulty) =>
    difficulty === 'easy' ? 'limette' : difficulty === 'challenging' ? 'himbeer' : 'aprikose';

  if (loading || error) {
    return <DataState loading={loading} error={error} onRetry={() => setAttempt(n => n + 1)} />;
  }

  if (podcasts.length === 0) {
    return (
      <div className="flex items-center justify-center py-16">
        <Card raised className="p-10 max-w-md w-full text-center">
          <div className="w-20 h-20 rounded-clay bg-siegel flex items-center justify-center mx-auto mb-6">
            <Radio className="w-10 h-10 text-white" />
          </div>
          <h3 className="font-display text-xl font-semibold text-ink mb-2">
            {isGerman ? 'Noch keine Podcasts für dieses Niveau' : 'No podcasts for this level yet'}
          </h3>
          <p className="text-sm leading-relaxed text-graphite">
            {isGerman
              ? 'Zum Hören gibt es für dieses Niveau die Hörübungen.'
              : 'To listen at this level, use the listening exercises.'}
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Video Player Modal — player chrome sits on siegel, the one
          interactive colour (design-tokens.js rule 2). */}
      {selectedPodcast && (
        <div className="fixed inset-x-0 top-0 bottom-[var(--dm-consent-h,0px)] bg-ink/80 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-clay border border-rule shadow-overlay overflow-hidden max-w-4xl w-full max-h-full flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-rule">
              <div>
                <p className="font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-siegel">{selectedPodcast.sub_level}</p>
                <h3 className="font-display text-lg font-semibold text-ink">
                  {isGerman ? (selectedPodcast.title_de || selectedPodcast.title_en) : selectedPodcast.title_en}
                </h3>
              </div>
              <button
                onClick={closePodcast}
                className="p-2 text-graphite hover:bg-siegel-wash hover:text-siegel-deep rounded-pill transition-colors"
                aria-label={closeLabel}
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Video Player */}
            <div className="relative bg-ink">
              <video
                src={selectedPodcast.audio_url}
                controls
                playsInline
                autoPlay
                className="w-full max-h-[60vh]"
                controlsList="nodownload"
              >
                Your browser does not support the video tag.
              </video>
            </div>

            {/* Description */}
            {selectedPodcast.description_en && (
              <div className="p-4 border-t border-rule bg-paper-sunk">
                <p className="text-graphite">
                  {isGerman ? (selectedPodcast.description_de || selectedPodcast.description_en) : selectedPodcast.description_en}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Podcast Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {podcasts.map((podcast, index) => (
          <Reveal key={podcast.id} delay={Math.min(index, 8) * 80}>
            {/* A real button (Tab reaches it, Enter/Space open the player) — a
                clickable div was mouse-only. */}
            <Card
              interactive
              as="button"
              type="button"
              onClick={() => selectPodcast(podcast)}
              className="block w-full h-full p-4 text-start group"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="inline-flex min-h-11 items-center gap-2 rounded-pill bg-siegel px-4 font-bold text-white group-hover:bg-siegel-deep">
                  <Play className="h-4 w-4" aria-hidden="true" />{say('Play', 'Abspielen', 'تشغيل')}
                </span>
                {podcast.duration_seconds > 0 && (
                  <span className="flex items-center gap-1 font-data text-sm text-graphite">
                    <Clock className="h-4 w-4" aria-hidden="true" /><bdi>{formatTime(podcast.duration_seconds)}</bdi>
                  </span>
                )}
              </div>

              {/* Title */}
              <h3 className="font-semibold text-ink mb-1">
                {isGerman ? (podcast.title_de || podcast.title_en) : podcast.title_en}
              </h3>

              {/* Description */}
              {podcast.description_en && (
                <p className="text-sm text-graphite mb-3 line-clamp-2">
                  {isGerman ? (podcast.description_de || podcast.description_en) : podcast.description_en}
                </p>
              )}

              {/* Meta info */}
              <div className="flex items-center gap-3 font-data text-[0.8125rem] text-graphite">
                {podcast.difficulty && (
                  <Chip tone={difficultyTone(podcast.difficulty)}>
                    {difficultyLabel(podcast.difficulty, isGerman)}
                  </Chip>
                )}
              </div>
            </Card>
          </Reveal>
        ))}
      </div>

      {/* YouTube Channel Link */}
      <Card className="flex flex-wrap items-center gap-3 p-4">
        <Youtube className="w-6 h-6 text-graphite flex-shrink-0" />
        <p className="text-sm text-graphite flex-1">
          {isGerman
            ? 'Unsere Videos sind auch auf YouTube verfügbar!'
            : 'Our videos are also available on YouTube!'}
        </p>
        <a
          href={YOUTUBE_CHANNEL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center text-sm font-bold text-siegel transition-colors hover:text-siegel-deep whitespace-nowrap"
        >
          {isGerman ? 'Kanal ansehen →' : 'Visit channel →'}
        </a>
      </Card>
    </div>
  );
};

export default PodcastsTab;
