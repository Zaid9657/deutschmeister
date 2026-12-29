import { useState, useEffect, useRef, useCallback } from 'react';
import { Mic, Square, Loader2, Volume2, Turtle, PhoneOff, X, AlertCircle, RotateCcw } from 'lucide-react';
import { getConfigForLevel } from '../../constants/speakingPrompts';
import { getAuthHeaders } from '../../utils/supabase';
import { pickAudioMimeType, blobToBase64, micErrorMessage, isLiveStream } from './mediaSupport';
import Button from '../ui/Button.jsx';
import MicrophoneCheck from './MicrophoneCheck.jsx';
import { measureMicrophone } from './microphoneLevel.js';
import { boundedSpeakingRequest } from '../../lib/speakingRequest.js';
import { createFirstTurnTracker } from '../../lib/speakingFirstTurn.js';
import { track } from '../../lib/analytics';
import { speakGermanChecked } from '../../lib/lesson/speech.js';
import { speakable } from '../../lib/speakable.js';
import Card from '../ui/Card.jsx';
import Chip from '../ui/Chip.jsx';
import ReportProblemLink from '../ReportProblemLink.jsx';

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

const EYEBROW = 'font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em]';
const STATUS_CHIP = 'inline-flex items-center gap-1.5 rounded-pill border border-rule bg-white px-3 py-1 font-data text-[0.75rem] text-graphite';

/**
 * Ask for a finished session's feedback. The server grades the transcript it
 * stored itself, so the session token is the whole request — and asking again
 * is safe: a finished grade comes back as it was stored, a grade in progress
 * answers 409, a failed one can be graded again (netlify/functions/evaluate-speaking.mjs).
 * The first request after a session and every "Retry feedback" use this one call.
 *
 * Resolves { ok: true, evaluation } or { ok: false, status, code, retryable, result }:
 * `status` 0 is a network failure, 200 an `evaluation_failed` answer (kept in `result`).
 */
export async function requestSpeakingEvaluation(sessionToken) {
  let res;
  try {
    res = await fetch('/api/speaking/evaluate-speaking', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(await getAuthHeaders()) },
      body: JSON.stringify({ session_token: sessionToken }),
    });
  } catch (err) {
    console.error('Evaluation error:', err);
    return { ok: false, status: 0, code: 'network', retryable: true, result: null };
  }
  const data = await res.json().catch(() => null);
  if (res.ok && data && !data.evaluation_failed) return { ok: true, evaluation: data };
  const status = res.ok ? 200 : res.status;
  const code = data?.error || (data?.evaluation_failed ? 'evaluation_failed' : null);
  if (!res.ok) console.error('Evaluation failed:', status, code);
  // Nothing to grade, or not this learner's session: asking again cannot help.
  const retryable = code !== 'no_learner_turns' && ![400, 401, 403, 404].includes(status);
  return { ok: false, status, code, retryable, result: data?.evaluation_failed ? data : null };
}

// Turn-based tap-to-speak session. Started by the caller (speaking-session
// action 'start'); this component only drives the conversation loop:
//   tap → record → speaking-turn (STT → teacher → TTS) → play + transcript
// then "Finish & get feedback" (or the timer) → action 'end' → evaluation.
// Cancel also sends 'end': the server counts the learner turns itself, and a
// session that got none is closed as 'cancelled' and its allowance released
// (netlify/functions/_shared/speakingCloseout.mjs).
//
// Shared by the /speaking flow and the placement test (evalMode='placement').
const SpeakingSession = ({
  level,
  mission = null,
  evalMode,              // 'placement' | undefined
  sessionToken,
  plannedMinutes = 5,
  opening,               // { text, audioBase64 }
  firstTurnTracker = null,
  micStream = null,      // granted before the session was created (acquireMicrophone)
  onComplete,            // (evaluation | null) — null only when the learner said nothing
  // ({ sessionToken, level, isPlacement, status, code, retryable, result }) — the
  // feedback request failed; the caller offers "Retry feedback". Without it a
  // failure falls back to onComplete (null, or the `evaluation_failed` answer).
  onEvaluationFailed,
  onCancel,              // (ended: Promise) — resolves once the server has closed the session
}) => {
  const isPlacement = evalMode === 'placement';
  const config = getConfigForLevel(level);
  const hintWords = Array.isArray(mission?.hint_words) ? mission.hint_words : [];
  // Everyone is told that this is an AI, also in the middle of a conversation (EU AI Act, Article 50; the voice providers ask for it too).
  const assistantLabel = isPlacement ? 'Frau Schmidt (AI)' : 'AI teacher';

  const [messages, setMessages] = useState(
    opening?.text ? [{ role: 'assistant', content: opening.text }] : [],
  );
  const [recordState, setRecordState] = useState('idle'); // idle | recording | processing
  const [isPlaying, setIsPlaying] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(plannedMinutes * 60);
  const [turnError, setTurnError] = useState(null); // { message, stage, retryable }
  const [ttsWarning, setTtsWarning] = useState(null); // null | 'device' (the learner's device reads) | 'text'
  const [noSpeech, setNoSpeech] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [micChecked, setMicChecked] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const meterRef = useRef(null);
  const [tracker] = useState(() => firstTurnTracker || createFirstTurnTracker(track, isPlacement ? 'placement' : 'speaking'));

  const streamRef = useRef(micStream);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const audioRef = useRef(null);
  const deviceRef = useRef(null); // AbortController while the learner's device reads a reply
  const timerRef = useRef(null);
  const messagesRef = useRef(messages);
  const endingRef = useRef(false);
  const startTimeRef = useRef(0);
  const lastRecordingRef = useRef(null); // { audioBase64, mimeType } for retry
  const lastReplyAudioRef = useRef(opening?.audioBase64 || null);
  const controlsRef = useRef(null);
  const turnInFlightRef = useRef(null); // the pending speaking-turn request, if any
  const aliveRef = useRef(false); // false once the learner has left this screen

  useEffect(() => { messagesRef.current = messages; }, [messages]);
  // The opening line and every new message come into view together with the
  // record button: the newest line sits right on top of the control bar, so
  // lining up ITS bottom edge keeps both on screen. Only then: a tap to record
  // does not drag away a learner who scrolled up to read an earlier reply.
  // scroll-margin clears the mobile tab bar.
  useEffect(() => {
    controlsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, micChecked]);
  // Finish is at the end of the conversation, and the next screen is a short one.
  useEffect(() => { if (evaluating) window.scrollTo({ top: 0, behavior: 'instant' }); }, [evaluating]);
  useEffect(() => {
    aliveRef.current = true;
    return () => { aliveRef.current = false; };
  }, []);

  // ---- audio playback ----
  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      try { audioRef.current.pause(); } catch { /* noop */ }
      audioRef.current = null;
    }
    if (deviceRef.current) {
      deviceRef.current.abort();
      deviceRef.current = null;
      try { window.speechSynthesis?.cancel(); } catch { /* noop */ }
    }
    setIsPlaying(false);
  }, []);

  // No teacher's voice (the provider is down, or the clip will not play): the
  // learner's own device reads the reply, and the screen says so. Without a
  // German voice on the device the reply stays in writing.
  const readOnDevice = useCallback(async (text, slow) => {
    stopAudio();
    const reading = new AbortController();
    deviceRef.current = reading;
    const heard = await speakGermanChecked(speakable(text), { rate: slow ? 0.65 : 0.88, signal: reading.signal });
    if (reading.signal.aborted) return;
    setTtsWarning(heard.ok ? 'device' : 'text');
    if (!heard.ok) { deviceRef.current = null; return; }
    setIsPlaying(true);
    const watch = setInterval(() => {
      if (!reading.signal.aborted && window.speechSynthesis.speaking) return;
      clearInterval(watch);
      if (deviceRef.current === reading) { deviceRef.current = null; setIsPlaying(false); }
    }, 200);
  }, [stopAudio]);

  const playAudio = useCallback((base64, text, slow = false) => {
    if (!base64) { if (text) readOnDevice(text, slow); return; }
    stopAudio();
    try {
      const audio = new Audio(`data:audio/mpeg;base64,${base64}`);
      audioRef.current = audio;
      audio.playbackRate = slow ? 0.75 : 1;
      if ('preservesPitch' in audio) audio.preservesPitch = true;
      audio.onended = () => setIsPlaying(false);
      audio.onerror = () => { if (audioRef.current === audio) readOnDevice(text, slow); };
      setIsPlaying(true);
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => { if (audioRef.current === audio) setIsPlaying(false); }); // autoplay blocked — replay button covers it
      }
    } catch {
      setIsPlaying(false);
    }
  }, [stopAudio, readOnDevice]);

  // ---- teardown ----
  const cleanup = useCallback(() => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    stopAudio();
    meterRef.current?.();
    if (recorderRef.current) {
      try { recorderRef.current.ondataavailable = null; recorderRef.current.onstop = null; recorderRef.current.stop(); } catch { /* noop */ }
      recorderRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, [stopAudio]);

  // ---- end: the server closes the session on the turns IT counted ----
  // keepalive so a Cancel that unmounts the page still reaches the server.
  const reportEnd = useCallback(async () => {
    const duration = startTimeRef.current ? Math.max(0, Math.round((Date.now() - startTimeRef.current) / 1000)) : 0;
    try {
      await boundedSpeakingRequest(async (signal) => fetch('/api/speaking/speaking-session', {
        signal,
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json', ...(await getAuthHeaders()) },
        body: JSON.stringify({ action: 'end', session_token: sessionToken, duration_seconds: duration }),
      }), 8000);
    } catch (err) { console.warn('[speaking] end log failed:', err?.message); }
  }, [sessionToken]);

  // ---- evaluation / end ----
  const endSession = useCallback(async () => {
    if (endingRef.current) return;
    endingRef.current = true;
    meterRef.current?.();

    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    stopAudio();
    // stop any in-flight recording without sending it
    if (recorderRef.current) {
      try { recorderRef.current.ondataavailable = null; recorderRef.current.onstop = null; recorderRef.current.stop(); } catch { /* noop */ }
      recorderRef.current = null;
    }
    if (streamRef.current) { streamRef.current.getTracks().forEach((t) => t.stop()); streamRef.current = null; }

    // A turn already sent is part of the session: wait for it before counting.
    // Finishing (or the timer running out) mid-"Thinking…" used to count zero
    // turns, skip the evaluation and throw away the learner's answer.
    if (turnInFlightRef.current) {
      try { await turnInFlightRef.current; } catch { /* its own error handling ran */ }
    }

    const currentMessages = messagesRef.current;
    const userTurns = currentMessages.filter((m) => m.role === 'user').length;
    tracker.stop();

    // Log the end (best-effort — must not block evaluation).
    await reportEnd();

    // Nothing said → no evaluation. The ONLY case that reports null.
    if (userTurns === 0) { onComplete?.(null); return; }

    // A failed request (409 still grading, 429, 5xx, offline, an unusable
    // grade) used to report null too — the practice page went silently back to
    // setup and the level test counted speaking as skipped, for a session that
    // had already used its allowance. Now the caller is told, and can retry.
    setEvaluating(true);
    const outcome = await requestSpeakingEvaluation(sessionToken);
    setEvaluating(false);
    if (outcome.ok) onComplete?.(outcome.evaluation);
    else if (onEvaluationFailed) {
      onEvaluationFailed({
        sessionToken, level, isPlacement,
        status: outcome.status, code: outcome.code, retryable: outcome.retryable, result: outcome.result,
      });
    } else onComplete?.(outcome.result);
  }, [sessionToken, level, isPlacement, onComplete, onEvaluationFailed, stopAudio, reportEnd, tracker]);

  // ---- timer: countdown from planned_minutes, auto-end at 0 ----
  useEffect(() => {
    startTimeRef.current = Date.now();
    timerRef.current = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) { endSession(); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The opening line follows the local microphone check, so it cannot leak
  // into the test recording. Cleanup also runs on route changes.
  useEffect(() => () => {
    cleanup();
    // StrictMode replays mount effects in development. Only a real departure
    // closes the observation, after the replay has had a chance to remount.
    queueMicrotask(() => { if (!aliveRef.current) tracker.stop(); });
  }, [cleanup, tracker]);
  useEffect(() => {
    if (micChecked && opening?.text) playAudio(opening.audioBase64, opening.text);
  }, [micChecked, opening?.audioBase64, opening?.text, playAudio]);

  // ---- turn: send the recorded audio to speaking-turn ----
  const postTurn = useCallback(async (audioBase64, mimeType) => {
    setRecordState('processing');
    setTurnError(null);
    setTtsWarning(null);
    setNoSpeech(false);
    tracker.mark('request');
    try {
      // The server builds the teacher's context from the transcript it stored;
      // the conversation is not sent along.
      const { res, data } = await boundedSpeakingRequest(async (signal) => {
        const res = await fetch('/api/speaking/speaking-turn', {
          signal,
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...(await getAuthHeaders()) },
          body: JSON.stringify({ sessionToken, audioBase64, mimeType }),
        });
        const data = await res.json().catch(() => ({}));
        return { res, data };
      });
      if (!aliveRef.current) return;

      if (!res.ok) {
        tracker.mark('request', 'failed');
        // Session-level problems end the session gracefully.
        if (data.code === 'session_expired' || data.code === 'session_closed') {
          setRecordState('idle');
          endSession();
          return;
        }
        // Replaying this clip could give the same wrong transcript. Allow a
        // fresh answer in this session, without sending another request.
        if (res.status === 422 && data.code === 'uncertain_german') {
          lastRecordingRef.current = null;
          setTurnError({ message: 'We may have misheard your German. Tap the microphone and repeat your answer slowly.', stage: 'stt', retryable: false });
          setRecordState('idle');
          return;
        }
        // Too long to send: the same recording would be refused again.
        if (res.status === 413) {
          setTurnError({ message: 'That answer was too long to send. Please record a shorter answer.', stage: 'input', retryable: false });
          setRecordState('idle');
          return;
        }
        setTurnError({
          // The server answers in German; this page speaks English.
          message: res.status === 401 ? 'Your sign-in has expired. Please sign in again in another tab, then send your recording again.' : {
            stt: "We couldn't process your recording. You can send it again.",
            llm: "The teacher can't answer right now. You can send your recording again.",
          }[data.stage] || 'Something went wrong. You can send your recording again.',
          stage: data.stage || 'unknown',
          retryable: true,
        });
        setRecordState('idle');
        return;
      }

      const { userTranscript, replyText, replyAudioBase64, warning } = data;
      if (data.noSpeech !== true && (typeof userTranscript !== 'string' || !userTranscript.trim())) {
        tracker.mark('request', 'failed');
        setTurnError({ message: "The reply couldn't be loaded. You can send your recording again.", stage: 'response', retryable: true });
        setRecordState('idle');
        return;
      }
      const next = [...messagesRef.current];
      if (userTranscript) next.push({ role: 'user', content: userTranscript });
      if (replyText) next.push({ role: 'assistant', content: replyText });
      messagesRef.current = next; // endSession may be waiting on this turn
      setMessages(next);
      setNoSpeech(data.noSpeech === true);
      if (userTranscript) tracker.mark('reply', 'completed');
      else tracker.mark('request', 'no_speech');
      lastRecordingRef.current = null;

      lastReplyAudioRef.current = warning === 'tts_unavailable' ? null : (replyAudioBase64 || null);
      // Not over the scoring screen, and not after the learner left: a reply
      // that lands on another page has nothing there to stop it.
      if (aliveRef.current && !endingRef.current) playAudio(lastReplyAudioRef.current, replyText);
      setRecordState('idle');
    } catch (err) {
      if (!aliveRef.current) return;
      tracker.mark('request', err.name === 'TimeoutError' ? 'timeout' : 'failed');
      setTurnError({ message: err.name === 'TimeoutError'
        ? 'The reply is taking too long. You can send the same recording again. If it did arrive, the teacher may answer it twice.'
        : 'The connection failed. Please try again.', stage: 'network', retryable: true });
      setRecordState('idle');
    }
  }, [sessionToken, endSession, playAudio, tracker]);

  // Remember the pending request so endSession can wait for it.
  const sendTurn = useCallback((audioBase64, mimeType) => {
    const request = postTurn(audioBase64, mimeType);
    turnInFlightRef.current = request;
    const clear = () => { if (turnInFlightRef.current === request) turnInFlightRef.current = null; };
    request.then(clear, clear);
    return request;
  }, [postTurn]);

  const handleRecordingStopped = useCallback(async () => {
    meterRef.current?.();
    setMicLevel(0);
    setRecordState('processing');
    const mimeType = recorderRef.current?.mimeType || pickAudioMimeType() || 'audio/webm';
    const blob = new Blob(chunksRef.current, { type: mimeType });
    chunksRef.current = [];
    if (!blob.size) { setRecordState('idle'); return; }
    try {
      const audioBase64 = await boundedSpeakingRequest(() => blobToBase64(blob), 5000);
      if (!aliveRef.current || endingRef.current) return;
      lastRecordingRef.current = { audioBase64, mimeType };
      sendTurn(audioBase64, mimeType);
    } catch {
      tracker.mark('recording', 'failed');
      if (!aliveRef.current) return;
      setTurnError({ message: "The recording couldn't be read. Please record your answer again.", stage: 'input', retryable: false });
      setRecordState('idle');
    }
  }, [sendTurn, tracker]);

  const startRecording = useCallback(async () => {
    setTurnError(null);
    stopAudio();
    setRecordState('processing');
    tracker.mark('recording');
    try {
      if (!isLiveStream(streamRef.current)) {
        streamRef.current = await boundedSpeakingRequest(async (signal) => {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          if (signal.aborted || !aliveRef.current || endingRef.current) {
            stream.getTracks().forEach((t) => t.stop());
            throw new Error('Microphone request cancelled');
          }
          return stream;
        }, 15000);
      }
      meterRef.current?.();
      const closeMeter = await measureMicrophone(streamRef.current, setMicLevel);
      if (!aliveRef.current || endingRef.current) { closeMeter(); return; }
      meterRef.current = closeMeter;
      const mimeType = pickAudioMimeType();
      const recorder = mimeType
        ? new MediaRecorder(streamRef.current, { mimeType })
        : new MediaRecorder(streamRef.current);
      recorderRef.current = recorder;
      chunksRef.current = [];
      recorder.ondataavailable = (e) => { if (e.data && e.data.size) chunksRef.current.push(e.data); };
      recorder.onstop = handleRecordingStopped;
      recorder.onerror = () => {
        recorder.onstop = null;
        meterRef.current?.();
        if (recorder.state !== 'inactive') recorder.stop();
        tracker.mark('recording', 'failed');
        if (!aliveRef.current) return;
        setTurnError({ message: 'The recording failed. Please record your answer again.', stage: 'input', retryable: false });
        setRecordState('idle');
      };
      recorder.start();
      setRecordState('recording');
    } catch (err) {
      meterRef.current?.();
      tracker.mark('recording', 'failed');
      if (!aliveRef.current) return;
      setTurnError({ message: micErrorMessage(err), stage: 'mic', retryable: false });
      setRecordState('idle');
    }
  }, [handleRecordingStopped, stopAudio, tracker]);

  const stopRecording = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try { recorderRef.current.stop(); } catch { /* noop */ }
    }
  }, []);

  const handleTapButton = () => {
    if (recordState === 'processing' || evaluating) return;
    if (recordState === 'recording') stopRecording();
    else startRecording();
  };

  const retryTurn = () => {
    if (recordState !== 'idle' || endingRef.current || turnInFlightRef.current) return;
    if (lastRecordingRef.current) {
      tracker.mark('request', 'retry');
      sendTurn(lastRecordingRef.current.audioBase64, lastRecordingRef.current.mimeType);
    }
  };

  if (!micChecked) {
    return <MicrophoneCheck stream={streamRef.current} tracker={tracker}
      onReady={(stream) => { streamRef.current = stream; setMicChecked(true); }}
      onCancel={() => { endingRef.current = true; tracker.stop(); cleanup(); onCancel?.(reportEnd()); }} />;
  }

  // ---- evaluating screen ----
  if (evaluating) {
    return (
      <div className="min-h-screen bg-paper text-ink flex flex-col items-center justify-center px-6">
        <Loader2 className="w-10 h-10 text-siegel animate-spin mb-5" />
        <h3 className="font-display text-lg font-semibold text-ink mb-1">Scoring your session…</h3>
        <p className="text-sm text-graphite">We're going through your conversation</p>
      </div>
    );
  }

  const isLowTime = timeRemaining <= 30;
  const isRecording = recordState === 'recording';
  const isProcessing = recordState === 'processing';
  // The newest thing the teacher said, for "Play again" and "Slower".
  const lastReply = [...messages].reverse().find((m) => m.role === 'assistant')?.content;
  const canReplay = !!lastReply && recordState === 'idle';
  const title = isPlacement ? 'Placement test' : (mission ? (mission.title_de || mission.title_en) : config.name);

  let statusText = 'Tap and speak';
  if (recordState === 'recording') statusText = 'Recording… tap to send';
  else if (recordState === 'processing') statusText = 'Thinking…';
  else if (isPlaying) statusText = `${isPlacement ? 'Frau Schmidt' : assistantLabel} is speaking — tap to reply`;

  return (
    <div className="min-h-[calc(100svh-5rem)] lg:min-h-screen bg-paper text-ink flex flex-col pt-16">
      {/* Header: title + countdown. Sticky under the navbar, so the timer and
          the 30-second warning stay in view however long the transcript grows. */}
      <div className="sticky top-16 z-10 flex-shrink-0 border-b border-rule bg-white">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0 flex items-center gap-2">
            <Chip tone="label" className="flex-shrink-0">
              {isPlacement ? 'A1–B2' : config.level}
            </Chip>
            <span lang={!isPlacement && mission?.title_de ? 'de' : undefined} className="text-sm font-medium text-graphite truncate">{title}</span>
          </div>
          <Chip tone={isLowTime ? 'himbeer' : 'quiet'} className="tabular-nums flex-shrink-0">
            <span className={`w-2 h-2 rounded-pill ${isLowTime ? 'bg-accent-himbeer animate-pulse' : 'bg-edge'}`} />
            {formatTime(timeRemaining)}
          </Chip>
        </div>
        {isLowTime && (
          <div className="bg-accent-himbeer-wash text-accent-himbeer-ink text-xs text-center py-1 font-medium">
            Less than 30 seconds left — time is nearly up.
          </div>
        )}
      </div>

      {/* Hint words (missions) */}
      {mission && hintWords.length > 0 && (
        <div className="flex-shrink-0 bg-paper-sunk border-b border-rule px-4 py-2">
          <div className="max-w-lg mx-auto flex items-center gap-2 flex-wrap justify-center">
            <span className={`${EYEBROW} text-graphite`}>Helper words</span>
            {hintWords.map((w, i) => (
              <Chip key={i} lang="de" tone="label" size="md">{w}</Chip>
            ))}
          </div>
        </div>
      )}

      {/* Transcript — flat cards: you on the siegel wash, the coach on white */}
      <div className="flex-1 flex flex-col justify-end">
        <div className="w-full max-w-lg mx-auto px-4 py-5 space-y-3">
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <Card
                tone={msg.role === 'user' ? 'wash' : 'paper'}
                className={`max-w-[80%] px-4 py-2.5 text-sm leading-relaxed text-ink ${
                  msg.role === 'user' ? 'rounded-br-md' : 'rounded-bl-md'
                }`}
              >
                <span className={`block ${EYEBROW} mb-0.5 ${msg.role === 'user' ? 'text-siegel-deep' : 'text-graphite'}`}>
                  {msg.role === 'user' ? 'You' : assistantLabel}
                </span>
                {/* Marked as German: a screen reader says it right, and the Arabic page neither translates nor reorders it. */}
                <bdi dir="ltr" translate="no"><span lang="de">{msg.content}</span></bdi>
              </Card>
            </div>
          ))}
          {recordState === 'processing' && (
            <div className="flex justify-start">
              <Card className="rounded-bl-md px-4 py-3 text-graphite">
                <span className="inline-flex gap-1">
                  <span className="w-1.5 h-1.5 rounded-pill bg-edge animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-1.5 h-1.5 rounded-pill bg-edge animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-1.5 h-1.5 rounded-pill bg-edge animate-bounce" style={{ animationDelay: '300ms' }} />
                </span>
              </Card>
            </div>
          )}
        </div>
      </div>

      {/* Notices */}
      <div className="max-w-lg mx-auto w-full px-4">
        {ttsWarning && (
          <div role="status" className="mb-3 p-2.5 rounded-clay border border-accent-aprikose/30 bg-accent-aprikose-wash text-xs text-accent-aprikose-ink text-center">
            {ttsWarning === 'device'
              ? "The teacher's voice isn't available right now. Your device is reading the reply aloud."
              : "Audio isn't available right now — read the reply above."}
          </div>
        )}
        {noSpeech && (
          <div className="mb-3 p-2.5 rounded-clay border border-accent-aprikose/30 bg-accent-aprikose-wash text-xs text-accent-aprikose-ink text-center">
            We couldn't hear any speech in that recording. Check that your microphone is on, unmuted and the one selected, then tap and speak.
          </div>
        )}
        {turnError && (
          <div role="alert" className="mb-3 p-3 rounded-clay border border-accent-himbeer/30 bg-accent-himbeer-wash text-sm text-accent-himbeer-ink">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <p>{turnError.message}</p>
                {turnError.retryable && lastRecordingRef.current && (
                  <button type="button" onClick={retryTurn} className="mt-2 inline-flex items-center gap-1.5 font-bold text-accent-himbeer-ink hover:underline underline-offset-2">
                    <RotateCcw className="w-3.5 h-3.5" /> Send again
                  </button>
                )}
                {/* New tab: leaving this screen would end the running session. */}
                <div className="mt-2"><ReportProblemLink topic="technical" newTab /></div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Control bar — the auto-scroll target (see controlsRef above) */}
      <div ref={controlsRef} className="flex-shrink-0 bg-white border-t border-rule pb-[env(safe-area-inset-bottom)] scroll-mb-20 lg:scroll-mb-0">
        <div className="max-w-lg mx-auto px-4 py-5 flex flex-col items-center">
          {/* Measured input only: silence stays still. */}
          <div className="h-4 mb-4 w-36 overflow-hidden rounded-pill bg-paper-sunk" role="meter" aria-label="Microphone level" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(1, micLevel * 5) * 100)}>
            <div className="h-full bg-siegel origin-left" style={{ transform: `scaleX(${Math.min(1, micLevel * 5)})` }} />
          </div>

          {/* The teacher's newest line again, left and right of the microphone. */}
          <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center">
            <Button variant="ghost" size="sm" className={`justify-self-center ${canReplay ? '' : 'invisible'}`} onClick={() => playAudio(lastReplyAudioRef.current, lastReply)}>
              <Volume2 className="w-3.5 h-3.5" /> Play again
            </Button>
            <button
              type="button"
              onClick={handleTapButton}
              disabled={recordState === 'processing'}
              aria-label={isProcessing ? 'Please wait' : isRecording ? 'Stop and send your answer' : 'Record your answer'}
              className={`relative w-20 h-20 rounded-pill flex items-center justify-center select-none transition-all duration-100 ease-snap disabled:cursor-not-allowed ${
                isProcessing
                  ? 'bg-paper-sunk text-graphite border border-rule'
                  : `text-white shadow-raise-siegel active:translate-y-1 active:shadow-none ${isRecording ? 'bg-siegel-deep' : 'bg-siegel hover:bg-siegel-lift'}`
              }`}
            >
              {isRecording && (
                <span className="absolute inset-0 rounded-pill bg-siegel/30 animate-ping" />
              )}
              {isProcessing
                ? <Loader2 className="w-8 h-8 animate-spin" />
                : isRecording
                  ? <Square className="w-7 h-7" fill="currentColor" />
                  : <Mic className="w-8 h-8" />}
            </button>
            <Button variant="ghost" size="sm" className={`justify-self-center ${canReplay ? '' : 'invisible'}`} onClick={() => playAudio(lastReplyAudioRef.current, lastReply, true)}>
              <Turtle className="w-3.5 h-3.5" /> Slower
            </Button>
          </div>
          <p className="mt-3 h-7 flex items-center">
            <span className={STATUS_CHIP}>
              {isPlaying && recordState === 'idle' && <Volume2 className="w-3.5 h-3.5 text-siegel" />}
              {statusText}
            </span>
          </p>

          <Button variant="secondary" className="mt-4" onClick={endSession}>
            <PhoneOff className="w-4 h-4" /> Finish &amp; get feedback
          </Button>

          <Button
            variant="ghost"
            size="sm"
            className="mt-3"
            onClick={() => {
              endingRef.current = true;
              tracker.stop();
              cleanup();
              // Close it server-side too (it used to stay 'active' forever),
              // after any turn already on its way, so that turn is counted.
              const inFlight = turnInFlightRef.current;
              const ended = inFlight ? inFlight.then(reportEnd, reportEnd) : reportEnd();
              onCancel?.(ended);
            }}
          >
            <X className="w-3 h-3" /> Cancel
          </Button>
        </div>
      </div>
    </div>
  );
};

export default SpeakingSession;
