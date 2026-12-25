// What a play control does on the screen (2026-12). speech.js plays; this hook knows, for one button or a screen with
// several, what is happening now, whose voice it is, and whether the learner has heard it.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { microphoneOpen, stopSound, watchMicrophone } from './speech.js';

/** True while a recorder holds the microphone: no play control works then, or its voice would be in the recording. */
export const useMicrophoneOpen = () => useSyncExternalStore(watchMicrophone, microphoneOpen, microphoneOpen);

const IDLE = { state: 'idle', which: null, reason: null };

/**
 *   sound.play(start, which)  `start` begins a sound and resolves with speech.js's result; `which` names the button
 *                             on a screen that has several (a word)
 *   sound.stop()              the learner has heard enough
 *   sound.state               'idle' | 'loading' | 'playing' | 'failed', of the button `sound.which`
 *   sound.reason              why it failed: the text is audio.failed.<reason>
 *   sound.device              the device's own voice spoke last, so no label may call it a recording
 *   sound.locked              the microphone is open
 *
 * `onHeard(heard, source)`: true from the moment a sound starts, false again when it broke off before any was complete.
 * A sound the learner stopped counts, they had heard what they wanted. `item` is what the control plays: another item
 * begins anew, and a control that leaves the screen takes its sound with it.
 */
export function usePlayback({ item = null, onHeard } = {}) {
  const [now, setNow] = useState(IDLE);
  const [device, setDevice] = useState(false);
  const locked = useMicrophoneOpen();
  const press = useRef(0); // a later press makes the end of an earlier sound meaningless
  const freshly = useRef(0); // when it was pressed, or when the sound began
  const sounding = useRef(false);
  const complete = useRef(false);
  const tell = useRef(onHeard);
  tell.current = onHeard;

  useEffect(() => {
    setNow(IDLE);
    setDevice(false);
    complete.current = false;
    return () => {
      press.current += 1;
      if (sounding.current) stopSound();
      sounding.current = false;
    };
  }, [item]);

  const play = async (start, which = null) => {
    press.current += 1;
    const mine = press.current;
    freshly.current = Date.now();
    sounding.current = true;
    setNow({ state: 'loading', which, reason: null });
    const result = await start();
    if (mine !== press.current) return;
    let reason = result.reason;
    if (result.ok) {
      freshly.current = Date.now();
      setDevice(result.source === 'tts');
      setNow({ state: 'playing', which, reason: null });
      tell.current?.(true, result.source);
      const how = await result.ended;
      if (mine !== press.current) return;
      if (how === true) complete.current = true;
      if (how === 'broken') {
        reason = 'broken';
        if (!complete.current) tell.current?.(false, result.source);
      }
    }
    sounding.current = false;
    setNow(reason && reason !== 'cancelled' ? { state: 'failed', which, reason } : IDLE); // another sound took over: no failure
  };

  const stop = () => {
    if (Date.now() - freshly.current < 500) return; // the second half of a double press or an impatient one, no wish to stop
    press.current += 1;
    sounding.current = false;
    setNow(IDLE);
    stopSound();
  };

  return { ...now, device, locked, play, stop };
}
