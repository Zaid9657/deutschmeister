import { useEffect, useMemo, useRef, useState } from 'react';
import { libraryCues } from '../../data/libraryListenCues.js';

const validRange = cue => Number.isFinite(cue?.start) && Number.isFinite(cue?.end)
  && cue.start >= 0 && cue.end > cue.start;

// A clip uses the same recording as the test but never seeks its player,
// changes its three-start counter or persists a practice result.
export default function useDialogueAudio(src, level, exercise, dialogues, onListen) {
  const full = useRef(null);
  const player = useRef(null);
  const session = useRef(null);
  const [active, setActive] = useState(null);
  const [failed, setFailed] = useState(null);
  const [slow, setSlow] = useState(false);
  const cues = useMemo(() => {
    const index = new Map();
    for (const dialogue of dialogues || []) {
      const n = dialogue.dialogue_number;
      const cue = libraryCues(level, Number(exercise), n);
      if (!validRange(cue)) continue;
      const timed = Array.isArray(dialogue.transcript) && cue.lines?.length === dialogue.transcript.length;
      if (timed && cue.lines.every(validRange) && dialogue.transcript.every(turn => turn?.text?.trim())) index.set(n, cue);
    }
    return index;
  }, [level, exercise, dialogues]);

  useEffect(() => {
    const release = () => {
      session.current?.cancel();
      if (player.current) {
        player.current.removeAttribute('src');
        player.current.load();
        player.current = null;
      }
    };
    return release;
  }, [src]);

  const stop = () => {
    session.current?.cancel();
    setActive(null);
    setFailed(null);
  };
  const pauseFull = () => full.current?.querySelector('audio')?.pause();
  const playing = (number, line) => active?.number === number && active?.line === line;
  const range = (number, line) => line == null ? cues.get(number) : cues.get(number)?.lines[line];
  const available = (number, line) => validRange(range(number, line));

  function play(number, line) {
    const cue = range(number, line);
    if (!validRange(cue) || !src) return;
    stop();
    if (playing(number, line)) return;
    pauseFull();
    const audio = player.current ||= new Audio(src);
    const turns = cues.get(number).lines;
    let timer;
    let last = null;
    const run = {
      cancel() {
        clearTimeout(timer);
        session.current = null;
        audio.ontimeupdate = audio.onended = audio.onerror = audio.onpause = null;
        audio.pause();
      },
    };
    session.current = run;
    const fail = () => {
      if (session.current !== run) return;
      stop();
      setFailed(number);
      player.current = null;
    };
    function tick() {
      if (session.current !== run) return;
      clearTimeout(timer);
      const time = audio.currentTime;
      if (time >= cue.end || audio.ended) return stop();
      const current = turns.findIndex(turn => validRange(turn) && time >= turn.start && time < turn.end);
      if (current !== last) {
        last = current;
        setActive({ number, line, current });
      }
      timer = setTimeout(tick, Math.min(60, Math.max(12, (cue.end - time) * 1000)));
    }
    audio.onerror = fail;
    audio.ontimeupdate = tick;
    audio.onended = stop;
    audio.onpause = () => { if (audio.paused && session.current === run) stop(); };
    try {
      audio.currentTime = cue.start;
      audio.playbackRate = slow ? 0.75 : 1;
      setActive({ number, line, current: -1 });
      audio.play().then(() => {
        if (session.current !== run) return;
        onListen?.();
        tick();
      }).catch(fail);
    } catch { fail(); }
  }

  return {
    active, playing, failed, slow, play, stop, pauseFull, available, full,
    toggleSlow() {
      if (player.current) player.current.playbackRate = slow ? 1 : 0.75;
      setSlow(!slow);
    },
  };
}
