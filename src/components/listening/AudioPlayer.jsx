import { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import useUiText from '../../hooks/useUiText.js';
import { formatDuration } from '../../utils/listeningHelpers';
import Card from '../ui/Card.jsx';

// The listening transport. Playful Depth (docs/design/playbook.md): the panel
// itself is flat reference furniture, the two controls on it are raised and
// physically depress, and the equalizer bars run in siegel only while audio is
// actually playing — paused is seven calm, static dots, so motion always means
// "sound is coming out of this".
//
// A play counts only once the audio has actually STARTED: a rejected play()
// (missing file, weak connection, blocked autoplay) spends none of the three
// plays, shows no "playing" state and says so — the Modelltest player's rule
// (ModelltestRun.jsx, Codex rescore 2026-10-15). The element's own pause and
// error events keep the playing state honest when the OS or the network stops
// the sound. `review` is the after-submit player: no cap, nothing counted.
const MAX_PLAYS = 3;
const BARS = [1, 2, 3, 4, 5, 6, 7];

const AudioPlayer = ({ src, onPlayCountChange, disabled = false, review = false }) => {
  const { say, lang } = useUiText();
  const isGerman = lang === 'de';
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playCount, setPlayCount] = useState(0);
  const [hasUnfinishedPlay, setHasUnfinishedPlay] = useState(false);
  const [playFailed, setPlayFailed] = useState(false);

  const [slow, setSlow] = useState(false);

  const canPlay = review || playCount < MAX_PLAYS;

  const handleTimeUpdate = useCallback(() => {
    if (audioRef.current) {
      setCurrentTime(Math.floor(audioRef.current.currentTime));
    }
  }, []);

  const handleLoadedMetadata = useCallback(() => {
    if (audioRef.current) {
      const seconds = audioRef.current.duration;
      setDuration(Number.isFinite(seconds) ? Math.floor(seconds) : 0);
    }
  }, []);

  const handleEnded = useCallback(() => {
    setIsPlaying(false);
    setHasUnfinishedPlay(false);
  }, []);

  const handleStopped = useCallback(() => {
    setIsPlaying(false);
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('pause', handleStopped);
    audio.addEventListener('error', handleStopped);
    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('pause', handleStopped);
      audio.removeEventListener('error', handleStopped);
    };
  }, [handleTimeUpdate, handleLoadedMetadata, handleEnded, handleStopped]);

  // Resolves true once sound has started; a rejection spends nothing.
  const startPlayback = async () => {
    try {
      audioRef.current.playbackRate = slow ? 0.75 : 1;
      await audioRef.current.play();
    } catch {
      setIsPlaying(false);
      setPlayFailed(true);
      return false;
    }
    setPlayFailed(false);
    setIsPlaying(true);
    return true;
  };

  const countPlay = () => {
    setHasUnfinishedPlay(true);
    if (review) return;
    const newCount = playCount + 1;
    setPlayCount(newCount);
    onPlayCountChange?.(newCount);
  };

  const togglePlay = async () => {
    if (disabled || !audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
      return;
    }
    // Starting a new play-through, or resuming the unfinished one (free).
    const newPlay = !hasUnfinishedPlay || audioRef.current.ended;
    if (newPlay) {
      if (!canPlay) return;
      audioRef.current.currentTime = 0;
    }
    if (!(await startPlayback())) return;
    if (newPlay) countPlay();
  };

  const restart = async () => {
    if (disabled || !canPlay || !audioRef.current) return;
    audioRef.current.currentTime = 0;
    if (!(await startPlayback())) return;
    countPlay();
  };

  const toggleSpeed = () => {
    if (disabled || !audioRef.current) return;
    audioRef.current.playbackRate = slow ? 1 : 0.75;
    setSlow(!slow);
  };

  // Seek only within a started listen. Neither the time slider nor playback
  // speed may initiate another play or reset the three-start counter.
  const seekDisabled = disabled || !hasUnfinishedPlay || !duration;
  const seek = seconds => {
    if (!audioRef.current || seekDisabled || !Number.isFinite(seconds)) return;
    const position = Math.max(0, Math.min(duration, seconds));
    audioRef.current.currentTime = position;
    setCurrentTime(Math.floor(position));
  };

  const playDisabled = disabled || (!isPlaying && !hasUnfinishedPlay && !canPlay);
  const restartDisabled = disabled || !canPlay;

  return (
    <Card className="p-3 sm:p-4">
      <audio ref={audioRef} src={src} preload="metadata" />

      <div className="flex items-center gap-2 sm:gap-3">
        {/* Play/Pause button */}
        <button
          type="button"
          onClick={togglePlay}
          disabled={playDisabled}
          className={`w-11 h-11 sm:w-14 sm:h-14 rounded-pill flex items-center justify-center flex-shrink-0 select-none transition-all duration-100 ease-snap ${
            playDisabled
              ? 'bg-paper-sunk text-graphite cursor-not-allowed'
              : 'bg-siegel text-white shadow-raise-siegel hover:bg-siegel-lift active:translate-y-1 active:shadow-none'
          }`}
          aria-label={isPlaying ? say('Pause audio','Wiedergabe pausieren','إيقاف التسجيل مؤقتًا')
            : say('Play audio','Aufnahme abspielen','تشغيل التسجيل')}
        >
          {isPlaying ? <Pause size={22} /> : <Play size={22} className="ml-0.5" />}
        </button>

        {/* Level meter: animated only while audio is running */}
        {isPlaying ? (
          <div className="equalizer hidden sm:flex h-8 items-end gap-[3px] flex-shrink-0" aria-hidden="true">
            {BARS.map((bar) => <span key={bar} />)}
          </div>
        ) : (
          <div className="hidden sm:flex h-8 items-center gap-[3px] flex-shrink-0" aria-hidden="true">
            {BARS.map((bar) => (
              <span key={bar} className="block h-[5px] w-[5px] rounded-pill bg-rule" />
            ))}
          </div>
        )}

        {/* Progress area */}
        <div className="flex-1 min-w-0">
          <input type="range" dir="ltr" min={0} max={duration || 1} step={1}
            className="block w-full h-7 accent-siegel cursor-pointer disabled:cursor-default"
            aria-label={say('Audio position', 'Position der Aufnahme', 'موضع التسجيل')}
            aria-valuetext={currentTime ? formatDuration(currentTime) : '0:00'}
            value={currentTime} disabled={seekDisabled}
            onChange={e => seek(Number(e.target.value))} />

          {/* Time & play count */}
          <div className="flex flex-wrap gap-x-2 justify-between font-data text-[0.6875rem] text-graphite">
            <bdi dir="ltr">
              {currentTime ? formatDuration(currentTime) : '0:00'} / {formatDuration(duration)}
            </bdi>
            {!review && (
              <span className={!canPlay ? 'font-bold text-accent-himbeer-ink' : ''}>
                <bdi dir="ltr">{playCount}/{MAX_PLAYS}</bdi> {say('plays', 'Durchläufe', 'مرات تشغيل')}
              </span>
            )}
          </div>
        </div>

        {/* Restart button */}
        <button
          type="button"
          onClick={restart}
          disabled={restartDisabled}
          className={`w-11 h-11 rounded-clay border flex items-center justify-center flex-shrink-0 select-none transition-all duration-100 ease-snap ${
            restartDisabled
              ? 'border-rule bg-paper-sunk text-graphite cursor-not-allowed'
              : 'border-rule bg-white text-graphite shadow-raise hover:border-siegel hover:text-siegel-deep active:translate-y-1 active:shadow-none'
          }`}
          title={say('Restart audio','Von vorne abspielen','إعادة تشغيل التسجيل من البداية')}
          aria-label={say('Restart audio','Von vorne abspielen','إعادة تشغيل التسجيل من البداية')}
        >
          <RotateCcw size={16} />
        </button>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-sm font-bold text-siegel-deep">
        <button type="button" disabled={seekDisabled}
          onClick={() => seek(audioRef.current.currentTime - 10)}
          className="inline-flex items-center gap-2 rounded-xl min-h-11 px-3 hover:bg-siegel-wash disabled:text-graphite disabled:opacity-60">
          <RotateCcw size={16} aria-hidden="true" />
          {say('Back 10 s', '10 s zurück', 'ارجع ١٠ ثوانٍ')}
        </button>
        <button type="button" disabled={disabled} aria-pressed={slow}
          onClick={toggleSpeed}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-siegel-wash px-3 aria-pressed:bg-siegel aria-pressed:text-white">
          {say('Slow', 'Langsam', 'بطيء')} <bdi dir="ltr">0.75×</bdi>
        </button>
      </div>

      {playFailed && (
        <p role="alert" className="mt-3 text-[0.8125rem] font-bold text-accent-aprikose-ink">
          {isGerman
            ? 'Die Wiedergabe ist nicht gestartet. Bitte erneut versuchen — dieser Versuch zählt nicht.'
            : 'Playback did not start. Please try again — this try does not count.'}
        </p>
      )}
    </Card>
  );
};

export default AudioPlayer;
