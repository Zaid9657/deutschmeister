import { useState, useEffect, useRef } from 'react';
import { Mic, Loader2, AlertCircle, Phone, Sparkles, Hand, Clock, RotateCcw } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { getAuthHeaders } from '../../utils/supabase';
import SpeakingSession, { requestSpeakingEvaluation } from '../speaking/SpeakingSession';
import { acquireMicrophone, releaseMicrophone, micErrorMessage } from '../speaking/mediaSupport';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import Chip from '../ui/Chip.jsx';
import Reveal from '../ui/Reveal.jsx';

// Placement speaking test — turn-based cascade, quota-exempt (mode 'placement').
// The system prompt lives server-side in speaking-session.mjs; this component
// only starts the session and hands the conversation to the shared engine.
//
// Only the intro/connecting/error screens are dressed here: the live
// conversation, its mic permission flow and its record button all belong to
// SpeakingSession, which already carries the Playful Depth treatment.

/** When the free speaking test opens again, from the server's placement_limit answer. */
function placementLimitMessage(data) {
  const at = Date.parse(data?.retry_after || '');
  const when = Number.isFinite(at)
    ? ` You can take it again from ${new Date(at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}.`
    : ' You can take it again later.';
  return `You have already taken the speaking test recently. It is free, so it can be taken a limited number of times.${when} Skip this part to see your results now.`;
}

const LevelTestSpeaking = ({ onComplete, onSkip }) => {
  const { user, loading: authLoading } = useAuth();
  const [stage, setStage] = useState('intro'); // intro | connecting | session | error | limit | eval_failed
  const [error, setError] = useState(null);
  const [errorKind, setErrorKind] = useState('connection'); // 'unavailable' | 'connection'
  const [session, setSession] = useState(null);
  // The feedback request failed after the conversation: { status, code, retryable }.
  const [evalFailure, setEvalFailure] = useState(null);
  const [retrying, setRetrying] = useState(false);
  const pendingStartRef = useRef(null);

  useEffect(() => () => pendingStartRef.current?.(), []);
  useEffect(() => {
    if (stage === 'session') pendingStartRef.current = null;
  }, [stage]);

  // No authenticated session → the speaking step can't run (backend is
  // JWT-required). Proceed silently as if the user pressed skip.
  useEffect(() => {
    if (!authLoading && !user && stage === 'intro') onSkip();
  }, [authLoading, user, stage, onSkip]);

  const startSession = async () => {
    if (pendingStartRef.current) return;
    if (!user) { setError('Please log in to take the speaking test.'); return; }
    setStage('connecting');
    setError(null);
    setErrorKind('connection');
    // Microphone before the session exists: a denied mic used to leave an
    // 'active' placement session behind that nobody could speak in.
    let mic;
    let cancelled = false;
    let sessionToken;
    let authHeaders;
    let closeCreatedSession;
    const cancelStart = () => {
      cancelled = true;
      releaseMicrophone(mic);
      closeCreatedSession?.();
    };
    pendingStartRef.current = cancelStart;
    try {
      mic = await acquireMicrophone();
      if (cancelled) { releaseMicrophone(mic); return; }
    } catch (err) {
      if (cancelled) return;
      pendingStartRef.current = null;
      console.error('Placement mic error:', err);
      setError(micErrorMessage(err));
      setStage('error');
      return;
    }
    closeCreatedSession = () => {
      if (sessionToken) {
        const token = sessionToken;
        sessionToken = null;
        void fetch('/api/speaking/speaking-session', {
          method: 'POST', keepalive: true,
          headers: { 'Content-Type': 'application/json', ...authHeaders },
          body: JSON.stringify({ action: 'end', session_token: token, duration_seconds: 0 }),
        }).catch((err) => console.warn('Abandoned placement session close failed:', err.message));
      }
    };
    let handedOver = false;
    try {
      authHeaders = await getAuthHeaders();
      if (cancelled) return;
      const res = await fetch('/api/speaking/speaking-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ action: 'start', mode: 'placement' }),
      });
      const data = await res.json().catch(() => ({}));
      sessionToken = data.session_token;
      if (cancelled) { cancelStart(); return; }
      // The free test's own cap (speaking-session.mjs): explain, offer the skip.
      if (res.status === 429 && data.error === 'placement_limit') {
        setError(placementLimitMessage(data));
        setStage('limit');
        return;
      }
      if (data.code === 'provider_unavailable') {
        // The AI service failed, not the learner's microphone or connection.
        setErrorKind('unavailable');
        setError('The AI speaking partner is not available right now. This is not a problem with your microphone or connection. You can skip speaking and finish the test without it.');
        setStage('error');
        return;
      }
      if (!res.ok) throw new Error(data.error || 'Failed to create speaking session');
      if (!data.session_token) throw new Error('Failed to create speaking session');
      setSession({
        sessionToken: data.session_token,
        plannedMinutes: data.planned_minutes || 5,
        opening: { text: data.replyText, audioBase64: data.replyAudioBase64 },
        micStream: mic,
      });
      handedOver = true;
      setStage('session');
    } catch (err) {
      if (cancelled) return;
      console.error('Placement speaking error:', err);
      setErrorKind('connection');
      setError(err.message || 'Failed to start speaking session');
      setStage('error');
    } finally {
      if (!handedOver) {
        releaseMicrophone(mic);
        if (pendingStartRef.current === cancelStart) pendingStartRef.current = null;
      }
    }
  };

  // The feedback request failed, or came back unusable: stay in this step and
  // offer the same request again — the level test used to record speaking as
  // skipped for a conversation the learner had just finished.
  const handleEvaluationFailed = (failure) => {
    setEvalFailure(failure);
    setStage('eval_failed');
  };
  const handleSessionComplete = (result) => {
    if (result?.evaluation_failed) {
      handleEvaluationFailed({ status: 200, code: 'evaluation_failed', retryable: true, result });
      return;
    }
    onComplete(result);
  };
  const retryEvaluation = async () => {
    if (!session?.sessionToken || retrying) return;
    setRetrying(true);
    const outcome = await requestSpeakingEvaluation(session.sessionToken);
    setRetrying(false);
    if (outcome.ok) onComplete(outcome.evaluation);
    else setEvalFailure(outcome);
  };

  // Live conversation — shared turn-based engine, placement evaluation.
  if (stage === 'session' && session) {
    return (
      <SpeakingSession
        level="placement"
        evalMode="placement"
        sessionToken={session.sessionToken}
        plannedMinutes={session.plannedMinutes}
        opening={session.opening}
        micStream={session.micStream}
        onComplete={handleSessionComplete}
        onEvaluationFailed={handleEvaluationFailed}
        onCancel={onSkip}
      />
    );
  }

  if (stage === 'eval_failed') {
    const preparing = evalFailure?.code === 'evaluation_in_progress';
    const canRetry = !!session?.sessionToken && evalFailure?.retryable !== false;
    return (
      <div className="mx-auto max-w-2xl px-4 pt-20 pb-16">
        <Card tone="aprikose" className="p-6 text-center">
          {preparing
            ? <Clock size={40} className="mx-auto mb-3 text-accent-aprikose-ink" aria-hidden="true" />
            : <AlertCircle size={40} className="mx-auto mb-3 text-accent-aprikose-ink" aria-hidden="true" />}
          <h2 className="font-display text-[1.25rem] font-semibold text-ink">
            {preparing ? 'Your result is on its way' : 'Your speaking result is not ready'}
          </h2>
          <p className="mt-2 text-[0.9375rem] leading-relaxed text-accent-aprikose-ink" role="status" aria-live="polite">
            {preparing
              ? 'Frau Schmidt is still scoring the conversation — try again in a moment.'
              : canRetry
                ? 'The conversation is saved, but its score could not be loaded just now. Please try again.'
                : 'This conversation cannot be scored. Skip this part to see your results.'}
          </p>
          <div className="mt-5 flex flex-col-reverse justify-center gap-3 sm:flex-row">
            <Button variant="secondary" onClick={onSkip}>Skip Speaking</Button>
            {canRetry && (
              <Button onClick={retryEvaluation} disabled={retrying}>
                {retrying ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <RotateCcw size={16} aria-hidden="true" />}
                Try Again
              </Button>
            )}
          </div>
        </Card>
      </div>
    );
  }

  if (stage === 'limit') {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-20 pb-16">
        <Card tone="aprikose" className="p-6 text-center">
          <Clock size={40} className="mx-auto mb-3 text-accent-aprikose-ink" aria-hidden="true" />
          <h2 className="font-display text-[1.25rem] font-semibold text-ink">Speaking test taken recently</h2>
          <p className="mt-2 text-[0.9375rem] leading-relaxed text-accent-aprikose-ink">{error}</p>
          <div className="mt-5 flex justify-center">
            <Button onClick={onSkip}>Skip Speaking</Button>
          </div>
        </Card>
      </div>
    );
  }

  if (stage === 'connecting') {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-20 pb-16">
        <Card raised className="p-10 text-center">
          <Loader2 size={44} className="mx-auto mb-4 animate-spin text-siegel" aria-hidden="true" />
          <h2 className="font-display text-[1.25rem] font-semibold text-ink">Wird gestartet…</h2>
          <p className="mt-2 text-[0.9375rem] text-graphite">Frau Schmidt bereitet sich vor</p>
        </Card>
      </div>
    );
  }

  if (stage === 'error') {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-20 pb-16">
        <Card tone="himbeer" className="p-6 text-center">
          <AlertCircle size={40} className="mx-auto mb-3 text-accent-himbeer-ink" aria-hidden="true" />
          <h2 className="font-display text-[1.25rem] font-semibold text-ink">{errorKind === 'unavailable' ? 'Speaking is unavailable right now' : 'Connection Error'}</h2>
          <p role="alert" className="mt-2 text-[0.9375rem] leading-relaxed text-accent-himbeer-ink">{error}</p>
          <div className="mt-5 flex flex-col-reverse justify-center gap-3 sm:flex-row">
            <Button variant="secondary" onClick={onSkip}>Skip Speaking</Button>
            <Button onClick={startSession}>Try Again</Button>
          </div>
        </Card>
      </div>
    );
  }

  // Intro
  if (!user) return null;
  return (
    <div className="mx-auto max-w-2xl px-4 pt-20 pb-16">
      <Reveal>
        <Card raised className="p-5 sm:p-8">
          <div className="text-center">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-pill bg-siegel-wash text-siegel">
              <Mic size={36} />
            </span>
            <h2 className="mt-4 font-display text-[1.5625rem] font-semibold leading-tight tracking-[-0.018em] text-ink">
              Speaking Test
            </h2>
            <Chip tone="label" className="mt-3">
              <Sparkles size={14} aria-hidden="true" /> Adaptive A1–B2
            </Chip>
          </div>

          <div className="mt-6 flex flex-col items-center justify-center gap-3 border-y border-rule py-4 sm:flex-row sm:gap-8">
            <span className="inline-flex items-center gap-2 font-data text-[0.8125rem] text-graphite">
              <Phone size={18} className="text-siegel" aria-hidden="true" />
              2–3 minute conversation
            </span>
            <span className="inline-flex items-center gap-2 font-data text-[0.8125rem] text-graphite">
              <Sparkles size={18} className="text-siegel" aria-hidden="true" />
              Adapts to your level
            </span>
          </div>

          <div className="mt-6">
            <h3 className="font-display text-[1.0625rem] font-semibold text-ink">How it works</h3>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-[0.9375rem] leading-relaxed text-graphite marker:text-siegel">
              <li>You'll talk with Frau Schmidt, an AI German teacher</li>
              <li><strong className="text-ink">Tap the button to record</strong> your answer, then tap again to send</li>
              <li>She replies out loud and adapts to your level</li>
              <li>Speak at whatever level feels comfortable — simple or advanced</li>
            </ul>
          </div>

          <Card tone="limette" className="mt-6 flex items-start gap-3 p-4">
            <Hand size={18} className="mt-0.5 flex-shrink-0 text-accent-limette-ink" aria-hidden="true" />
            <span className="text-[0.9375rem] leading-relaxed text-accent-limette-ink">
              Tip: Speak naturally! It's better to make mistakes than to stay silent.
            </span>
          </Card>

          <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row">
            <Button variant="secondary" onClick={onSkip}>Skip Speaking</Button>
            <Button className="flex-1" onClick={startSession} disabled={!user}>Start Speaking Test</Button>
          </div>
        </Card>
      </Reveal>
    </div>
  );
};

export default LevelTestSpeaking;
