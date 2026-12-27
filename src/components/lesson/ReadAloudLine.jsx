import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Loader2, Mic, RotateCcw, Square, X } from 'lucide-react';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import { useAuth } from '../../contexts/AuthContext';
import PlayButton from './PlayButton.jsx';
import FreeAccountNote from './FreeAccountNote.jsx';
import { holdMicrophone, stopSound } from '../../lib/lesson/speech.js';
import { FeedbackArabicHelp } from './ArabicHelp.jsx';
import { alignTranscript, selfConfirmedResult } from '../../lib/lesson/readaloud.js';
import { canRetryReadAloud, canSelfConfirmReadAloud, holdReadAloud } from '../../lib/lesson/readAloudControls.js';
import { keepTake } from '../../lib/lesson/voiceKeep.js';
import { getAuthHeaders } from '../../utils/supabase';
import { speechLine, t, useLessonLang } from '../../lib/lesson/strings.js';
import {
  blobToBase64,
  checkSpeakingSupport,
  micErrorMessage,
  pickAudioMimeType,
} from '../speaking/mediaSupport.js';

// One read-aloud line, scored (plan P3).
//
// The learner hears the model, records up to eight seconds, and gets the SAME
// sentence back with every word marked heard or not heard. The percentage is
// labelled *Verständlichkeit* — word recognition — and never "Aussprache":
// the speech-to-text engine is evidence that a listener would have understood
// the word, not that the vowel was right, and claiming otherwise would be a
// score we cannot defend.
//
// Everything degrades to the honest self-confirm this screen had before:
// no microphone, signed out, over the daily cap, or a server that is not
// answering — each says WHY in one line (`speaking.fallback.<reason>` in the
// lesson string table) and hands back "I said it".

const MAX_ATTEMPTS = 3;
const MAX_RECORD_MS = 8000;

// accountNote: a signed-out line says what an account gives and links there; a screen with several lines says it once above them.
// keepVoice: a Lektion's own stages keep the take on this device for the end screen (voiceKeep.js).
export default function ReadAloudLine({ lektionId, lineKey, text, speaker, onResult, guided = false, hideModel = false, keepVoice = false, accountNote = true }) {
  const { user } = useAuth();
  const [lang] = useLessonLang();
  const [support] = useState(() => checkSpeakingSupport());
  const [phase, setPhase] = useState('idle'); // idle | recording | scoring | scored
  const [result, setResult] = useState(null); // { words, pct }
  const [attempts, setAttempts] = useState(0);
  const [confirmed, setConfirmed] = useState(false);
  const [fallbackReason, setFallbackReason] = useState(null);
  const [micError, setMicError] = useState(null);

  const streamRef = useRef(null);
  const lockRef = useRef(null); // gives the play buttons back (speech.js holdMicrophone)
  const scoringRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const mountedRef = useRef(false);
  const pendingStartRef = useRef(null);
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;

  const releaseMic = useCallback(() => {
    if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
    if (recorderRef.current) {
      try {
        recorderRef.current.ondataavailable = null;
        recorderRef.current.onstop = null;
        if (recorderRef.current.state !== 'inactive') recorderRef.current.stop();
      } catch { /* noop */ }
      recorderRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    lockRef.current?.();
    lockRef.current = null;
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      pendingStartRef.current?.();
      scoringRef.current?.();
      releaseMic();
    };
  }, [releaseMic]);

  const micUnavailable = !support.supported;
  const signedOut = !user;
  const reason = fallbackReason || (micUnavailable ? 'no_mic' : signedOut ? 'signed_out' : null);
  const scoringPossible = !reason;

  const score = useCallback(async (audioBase64, mimeType) => {
    if (!mountedRef.current) return;
    try {
      const authHeaders = await getAuthHeaders();
      if (!mountedRef.current) return;
      const res = await fetch('/.netlify/functions/score-readaloud', {
        method: 'POST',
        signal: globalThis.AbortSignal?.timeout?.(30000),
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ audioBase64, mimeType, expected: text.normalize('NFC'), lektionId, lineKey }),
      });
      const data = await res.json().catch(() => ({}));
      if (!mountedRef.current) return;

      if (res.status === 429) { setFallbackReason('limit'); setPhase('idle'); return; }
      if (res.status === 401) { setFallbackReason('signed_out'); setPhase('idle'); return; }
      if (!res.ok) { setFallbackReason('server'); setPhase('idle'); return; }

      // The server is the score of record; aligning locally is only the
      // safety net for a response that arrived without the word list.
      const words = Array.isArray(data.words) && data.words.length
        ? data.words
        : alignTranscript(text.normalize('NFC'), (data.transcript || '').normalize('NFC')).words;
      const local = alignTranscript(text.normalize('NFC'), (data.transcript || '').normalize('NFC'));
      const pct = typeof data.pct === 'number' ? data.pct : local.pct;
      const extra = typeof data.extra === 'number' ? data.extra : local.extra;

      const nextAttempts = attempts + 1;
      setResult({ words, pct, extra });
      setAttempts(nextAttempts);
      setPhase('scored');
      // `transcript`, `words` and `extra` let the final check grade what was said like a typed answer
      // (finalCheck.spokenShown); the transcript stays in this browser like the rest of the result.
      onResultRef.current?.({ pct, attempts: nextAttempts, usedMic: true, words, extra, transcript: data.transcript || '' });
    } catch (err) {
      if (!mountedRef.current) return;
      console.error('[ReadAloudLine] scoring failed:', err);
      setFallbackReason('server');
      setPhase('idle');
    }
  }, [attempts, lektionId, lineKey, text]);

  const handleStopped = useCallback(async () => {
    if (!mountedRef.current) return;
    const mimeType = recorderRef.current?.mimeType || pickAudioMimeType() || 'audio/webm';
    const blob = new Blob(chunksRef.current, { type: mimeType });
    chunksRef.current = [];
    if (!blob.size) { releaseMic(); setPhase('idle'); return; }
    const release = holdReadAloud();
    scoringRef.current = release;
    releaseMic();
    setPhase('scoring');
    try {
      const audioBase64 = await blobToBase64(blob);
      if (!mountedRef.current) return;
      if (keepVoice && user && mountedRef.current) keepTake(lektionId, user.id, { text, src: `data:${mimeType};base64,${audioBase64}` });
      await score(audioBase64, mimeType);
    } catch {
      if (!mountedRef.current) return;
      setFallbackReason('server');
      setPhase('idle');
    } finally {
      release();
      if (scoringRef.current === release) scoringRef.current = null;
    }
  }, [releaseMic, score, keepVoice, user, lektionId, text]);

  const stopRecording = useCallback(() => {
    if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try { recorderRef.current.stop(); } catch { /* noop */ }
    }
  }, []);

  const startRecording = useCallback(async () => {
    if (!mountedRef.current || pendingStartRef.current) return;
    stopSound();
    setMicError(null);
    let cancelled = false;
    const cancelStart = () => { cancelled = true; };
    pendingStartRef.current = cancelStart;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (cancelled || !mountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      const mimeType = pickAudioMimeType();
      const recorder = mimeType
        ? new MediaRecorder(streamRef.current, { mimeType })
        : new MediaRecorder(streamRef.current);
      recorderRef.current = recorder;
      chunksRef.current = [];
      recorder.ondataavailable = (e) => { if (e.data && e.data.size) chunksRef.current.push(e.data); };
      recorder.onstop = handleStopped;
      // No voice in the learner's recording: silence what was pressed while the browser asked for the microphone, and
      // lock every play button on the screen until the microphone is given back.
      lockRef.current = holdMicrophone();
      recorder.start();
      setPhase('recording');
      timerRef.current = setTimeout(stopRecording, MAX_RECORD_MS);
    } catch (err) {
      if (cancelled || !mountedRef.current) return;
      console.error('[ReadAloudLine] mic error:', err);
      setMicError(micErrorMessage(err));
      releaseMic();
      setPhase('idle');
    } finally {
      if (pendingStartRef.current === cancelStart) pendingStartRef.current = null;
    }
  }, [handleStopped, releaseMic, stopRecording]);

  const selfConfirm = () => {
    setConfirmed(true);
    onResultRef.current?.(selfConfirmedResult(result, attempts));
  };

  const canRetry = canRetryReadAloud({ phase, attempts, maxAttempts: MAX_ATTEMPTS, micError });

  return (
    <Card className={guided ? 'p-5 text-center' : 'p-4'}>
      {speaker && (
        <p className="font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-graphite">{speaker}</p>
      )}

      {/* Before an attempt the plain line; afterwards the same line, word by word. */}
      {!hideModel && (result ? (
        <p className="mt-1 text-[1.0625rem] leading-relaxed text-ink" lang="de">
          {result.words.map((w, i) => (
            <span
              key={`${w.word}-${i}`}
              className={`mr-1.5 inline-flex items-baseline gap-1 ${w.hit ? 'text-accent-limette-ink' : 'text-accent-himbeer-ink'}`}
            >
              {w.hit
                ? <Check className="h-3.5 w-3.5 self-center" aria-hidden="true" />
                : <X className="h-3.5 w-3.5 self-center" aria-hidden="true" />}
              <span className={w.hit ? '' : 'font-bold underline decoration-dotted'}>{w.word}</span>
              <span className="sr-only">{t(w.hit ? 'speaking.heard' : 'speaking.notHeard', lang)}</span>
            </span>
          ))}
        </p>
      ) : (
        <p className={guided ? 'mt-1 font-display text-2xl font-semibold leading-snug text-siegel' : 'mt-1 text-[1.0625rem] leading-relaxed text-ink'} lang="de">{text}</p>
      ))}

      {result && (
        <p className="mt-2 text-sm font-bold text-ink">
          {speechLine(result.pct, lang)}
          <span className="ml-2 font-normal text-graphite">
            {t('speaking.wordsHeard', lang, { hit: result.words.filter((w) => w.hit).length, total: result.words.length })}
            {result.extra > 0 && <> · {t('speaking.extraWords', lang, { n: result.extra })}</>}
          </span>
        </p>
      )}

      <div className={`mt-3 flex flex-wrap items-center gap-2 ${guided ? 'justify-center' : ''}`}>
        {!hideModel && <PlayButton lektionId={lektionId} audioKey={lineKey} text={text} rate={0.85} label={t('speaking.model', lang)} />}

        {scoringPossible && phase === 'idle' && attempts === 0 && !micError && (
          <Button size="sm" variant="primary" shape={guided ? 'circle' : 'clay'} className={guided ? 'h-24 w-24' : ''} onClick={startRecording}>
            <Mic className={guided ? 'h-10 w-10' : 'h-4 w-4'} aria-hidden="true" /> <span className={guided ? 'sr-only' : ''}>{t('speaking.record', lang)}</span>
          </Button>
        )}
        {scoringPossible && phase === 'recording' && (
          <Button size="sm" variant="celebrate" onClick={stopRecording}>
            <Square className="h-4 w-4" aria-hidden="true" /> {t('speaking.stop', lang)}
          </Button>
        )}
        {scoringPossible && phase === 'scoring' && (
          <span className="inline-flex items-center gap-1.5 text-[0.8125rem] font-bold text-graphite">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> {t('speaking.scoring', lang)}
          </span>
        )}
        {canRetry && (
          <Button size="sm" variant="secondary" onClick={startRecording}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" /> {t('speaking.retry', lang, { n: MAX_ATTEMPTS - attempts })}
          </Button>
        )}

        {canSelfConfirmReadAloud({ scoringPossible, phase, canRetry, micError }) && !confirmed && (
          <button
            type="button"
            onClick={selfConfirm}
            className="inline-flex items-center gap-1.5 rounded-pill border border-rule bg-white px-3 py-1.5 text-[0.8125rem] font-bold text-graphite hover:border-siegel hover:text-siegel-deep"
          >
            <Check className="h-4 w-4" aria-hidden="true" /> {t('speaking.iSaidIt', lang)}
          </button>
        )}
        {confirmed && (
          <span className="inline-flex items-center gap-1.5 rounded-pill bg-siegel px-3 py-1.5 text-[0.8125rem] font-bold text-white">
            <Check className="h-4 w-4" aria-hidden="true" /> {t('speaking.said', lang)}
          </span>
        )}
      </div>

      <FeedbackArabicHelp keys={['speaking.model', 'speaking.record', 'speaking.stop', 'speaking.retry', 'speaking.iSaidIt', ...(reason ? [`speaking.fallback.${reason}`] : [])]} />
      {phase === 'recording' && (
        <p className="mt-2 text-xs text-graphite">{t('speaking.recording', lang, { s: MAX_RECORD_MS / 1000 })}</p>
      )}
      {reason === 'signed_out'
        ? accountNote && <FreeAccountNote quiet door="readaloud" lektionId={lektionId} text={t('speaking.fallback.signed_out', lang)} className="mt-2" />
        : reason && <p className="mt-2 text-xs text-graphite">{t(`speaking.fallback.${reason}`, lang)}</p>}
      {micError && <p className="mt-2 text-xs text-accent-himbeer-ink">{micError}</p>}
    </Card>
  );
}
