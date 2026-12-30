import { hasExamPracticeAccess } from '../data/pricing.js';
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Link, useSearchParams, useLocation } from 'react-router-dom';
import {
  Mic, ArrowRight, Loader2, AlertTriangle, Monitor, Lock, Play,
  Wallet, MessageCircle, CheckCircle2, RotateCcw, Clock,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSubscription } from '../contexts/SubscriptionContext';
import { supabase, getAuthHeaders } from '../utils/supabase';
import SEO from '../components/SEO';
import { seoProps } from '../data/seoRoutes.js';
import { PRO_SPEAKING_SESSIONS_PER_MONTH, PRO_INCLUDED_SESSION_MINUTES } from '../data/marketing.js';
import { getConfigForLevel } from '../constants/speakingPrompts';
import { checkSpeakingSupport, acquireMicrophone, releaseMicrophone, micErrorMessage } from '../components/speaking/mediaSupport';
import SpeakingSession, { requestSpeakingEvaluation } from '../components/speaking/SpeakingSession';
import SpeakingEvaluationResults from '../components/SpeakingEvaluationResults';
import { LEVEL_ORDER } from '../config/levels';
import { readCourseContext } from '../lib/courseFlow.js';
import { realLifeTask } from '../lib/realLifePractice.js';
import { levelsForProduct } from '../data/pricing.js';
import { LEMONSQUEEZY_CONFIG } from '../config/lemonsqueezy';
import { isFreeSpeakingCapped, speakingLimitMoment, speakingLimitOffer } from '../lib/speakingOffer.js';
import SpeakingLimitOffer from '../components/speaking/SpeakingLimitOffer.jsx';
import Button from '../components/ui/Button.jsx';
import GoogleButton from '../components/ui/GoogleButton.jsx';
import useUiText from '../hooks/useUiText.js';
import { speakingGate } from '../lib/speakingGate.js';
import { enterTaskDoor } from '../lib/taskReturn.js';
import { clearBuyIntent } from '../lib/buyIntent.js';
import { trackSignupStarted } from '../lib/funnelTracking';
import { createFirstTurnTracker } from '../lib/speakingFirstTurn.js';
import { startFailure } from '../lib/speakingRequest.js';
import { track } from '../lib/analytics';
import ReportProblemLink from '../components/ReportProblemLink.jsx';
import Card from '../components/ui/Card.jsx';
import Chip from '../components/ui/Chip.jsx';
import SectionHeading from '../components/ui/SectionHeading.jsx';
import Reveal from '../components/ui/Reveal.jsx';
import Aurora from '../components/ui/Aurora.jsx';
import Tilt from '../components/ui/Tilt.jsx';
import PracticeAbout from '../components/PracticeAbout.jsx';

// English display names for the level picker (the German names in
// speakingPrompts.js are shared with the AI prompt config and stay unchanged).
const LEVEL_NAMES_EN = {
  'A1.1': 'Beginner 1', 'A1.2': 'Beginner 2',
  'A2.1': 'Elementary 1', 'A2.2': 'Elementary 2',
  'B1.1': 'Intermediate 1', 'B1.2': 'Intermediate 2',
  'B2.1': 'Upper Intermediate 1', 'B2.2': 'Upper Intermediate 2',
};
const DURATIONS = [5, 10, 15];
const PRICE_CENTS = { 5: 100, 10: 200, 15: 300 };

const FIELD_LABEL = 'block font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-siegel mb-2';
const PRESS = 'transition-all duration-100 ease-snap active:translate-y-1 active:shadow-none';

function normalizePlacementLevel(raw) {
  if (!raw) return 'A1.1';
  const up = String(raw).toUpperCase().replace(/\s+/g, '');
  if (LEVEL_ORDER.includes(up)) return up;
  const coarse = (up.match(/^(A1|A2|B1|B2)/) || [])[1];
  return coarse ? `${coarse}.1` : 'A1.1';
}

// Next-level suggestion (re-enabled in renovation Phase 4b): when the
// evaluation recommends HÖHER, the results screen offers the next sublevel.
function nextSpeakingLevel(level) {
  const idx = LEVEL_ORDER.indexOf(String(level || '').toUpperCase());
  return idx >= 0 && idx < LEVEL_ORDER.length - 1 ? LEVEL_ORDER[idx + 1] : null;
}

function euros(cents) {
  if (!cents) return '€0';
  return cents % 100 === 0 ? `€${cents / 100}` : `€${(cents / 100).toFixed(2)}`;
}

function BrowserUnsupportedBanner({ browserSupport }) {
  const isInApp = browserSupport.reason === 'in_app_browser';
  const handleCopy = async () => {
    try { await navigator.clipboard.writeText(window.location.href); }
    catch { window.prompt('Copy URL:', window.location.href); }
  };
  return (
    <Card tone="aprikose" className="max-w-lg mx-auto mb-6 p-6 text-center">
      <div className="w-14 h-14 mx-auto mb-4 rounded-clay bg-white flex items-center justify-center">
        <AlertTriangle className="w-7 h-7 text-accent-aprikose-ink" />
      </div>
      <h3 className="font-bold text-ink mb-2">
        {isInApp ? 'In-app browser detected' : 'Browser not supported'}
      </h3>
      <p className="text-sm text-graphite mb-4">
        {isInApp
          ? "Please open this page in Safari or Chrome. In-app browsers don't support the microphone."
          : "Your browser doesn't support the required audio features."}
      </p>
      {isInApp ? (
        <Button onClick={handleCopy}>
          Copy URL
        </Button>
      ) : (
        <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-clay bg-white border border-rule text-sm text-graphite">
          <Monitor className="w-4 h-4" /> Please use <strong>Chrome</strong>, <strong>Edge</strong> or <strong>Safari</strong>
        </div>
      )}
    </Card>
  );
}

// Pass = limette (success), miss = a calm siegel wash — never colour alone,
// the heading carries the verdict.
function MissionResultBanner({ passed }) {
  const isPassed = passed === true;
  return (
    <Card tone={isPassed ? 'limette' : 'wash'} className="max-w-lg mx-auto mb-6 p-5 flex items-center gap-4">
      <div className="w-12 h-12 rounded-clay bg-white flex items-center justify-center flex-shrink-0">
        {isPassed ? <CheckCircle2 className="w-6 h-6 text-accent-limette-ink" /> : <RotateCcw className="w-6 h-6 text-siegel" />}
      </div>
      <div>
        <h3 className={`font-bold ${isPassed ? 'text-accent-limette-ink' : 'text-siegel-deep'}`}>
          {isPassed ? 'Mission complete!' : 'Almost there'}
        </h3>
        <p className="text-sm text-graphite">
          {isPassed ? 'You reached the mission goal. Keep it up!' : "You didn't quite reach the goal — give it another try."}
        </p>
      </div>
    </Card>
  );
}

/**
 * What the failed-feedback card says, from the server's answer to the request
 * the session (or a retry) made. A grade still in progress (409) is not a
 * failure: the same request returns the grade once it is stored.
 */
function evaluationFailureMessage(failure) {
  if (!failure) return 'The evaluation could not be created.';
  if (failure.code === 'evaluation_in_progress') return 'Your feedback is still being prepared — try again in a moment.';
  if (failure.code === 'limit_reached') return "You've reached today's feedback limit. Your session is saved — try again tomorrow.";
  if (failure.code === 'no_learner_turns') return 'None of your answers reached us, so there is nothing to score for this session.';
  if (failure.status === 0) return 'No connection — your session is saved. Check your connection and try again.';
  return 'The feedback could not be loaded just now. Your session is saved — please try again.';
}

const SpeakingPage = () => {
  const { user } = useAuth();
  const { lang } = useUiText();
  const { profile, purchases, hasLevelAccess, hasActiveSubscription, loading: subLoading } = useSubscription();

  const [phase, setPhase] = useState('setup'); // setup | session | results | eval_failed
  const [selectedLevel, setSelectedLevel] = useState('A1.1');
  const [selectedMinutes, setSelectedMinutes] = useState(5);
  const [selectedMissionId, setSelectedMissionId] = useState(null);

  const [missions, setMissions] = useState([]);
  const [missionsLoading, setMissionsLoading] = useState(true);

  const [walletCents, setWalletCents] = useState(0);
  const [usage, setUsage] = useState(null);
  const [metaLoading, setMetaLoading] = useState(true);

  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState(null); // { type:'funds'|'error', ... }
  const [session, setSession] = useState(null);
  const [evaluation, setEvaluation] = useState(null);
  // A failed feedback request: { status, code, retryable, result } (SpeakingSession).
  const [evalFailure, setEvalFailure] = useState(null);
  // Every way on, and back, is at the end of a long screen: without this the next one opens above the
  // learner's view. Not on arrival: there the task from the lesson comes into view.
  const shownPhase = useRef(phase);
  useEffect(() => {
    if (shownPhase.current === phase) return;
    shownPhase.current = phase;
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [phase]);
  const [retryingEval, setRetryingEval] = useState(false);
  const pendingStartRef = useRef(null);

  useEffect(() => () => pendingStartRef.current?.(), []);
  useEffect(() => {
    if (phase === 'session') pendingStartRef.current = null;
  }, [phase]);

  const levelInitRef = useRef(false);
  const browserSupport = useMemo(() => checkSpeakingSupport(), []);
  const subscriber = !subLoading && typeof hasActiveSubscription === 'function' && hasActiveSubscription();

  // Default the level to the user's placement level, once — unless the
  // course player handed one over (?level=a1.1&mission=<mission_order>).
  const [searchParams] = useSearchParams();
  // The signed-out screen's "Log in" hands /login this page (state.from), as
  // every gate does; a bare /login returned the learner to /dashboard.
  // tests/page-login-return.test.mjs holds every page to that rule.
  const location = useLocation();
  const wantedLevel = String(searchParams.get('level') || '').toUpperCase();
  const wantedMission = Number(searchParams.get('mission')) || null;
  useEffect(() => {
    if (levelInitRef.current || subLoading) return;
    levelInitRef.current = true;
    setSelectedLevel(LEVEL_ORDER.includes(wantedLevel) ? wantedLevel : normalizePlacementLevel(profile?.current_level));
  }, [subLoading, profile, wantedLevel]);

  // The course hand-off WITHOUT a mission. Four A1.1 Lektionen have a
  // `sprechen.open` prompt but no mission row, so no ?mission= can be sent;
  // SpeakingStage now writes the prompt into the course context instead
  // (courseFlow.js: openPrompt / openTeil / hintWords). When it is there and no
  // mission was requested, THAT prompt is the task on screen — the learner
  // speaks to the thing the lesson promised, not to some other mission of the
  // level. On the server it stays a free session (no mission row, no pass
  // criteria), but the task itself is sent with the start call as
  // taskPrompt/taskTeil/taskHintWords — speaking-session validates it, stores it
  // on the session row (topic/scenario) and the coach works to it every turn.
  const courseTask = useMemo(() => {
    if (wantedMission) return null;
    if (location.state?.realLifeTopic) return realLifeTask(location.state.realLifeTopic, wantedLevel);
    const ctx = readCourseContext();
    if (!ctx || !ctx.openPrompt) return null;
    return {
      promptDe: ctx.openPrompt,
      teil: ctx.openTeil || 'Sprechen',
      hintWords: ctx.hintWords,
      lektion: ctx.title || null,
      level: String(ctx.level || '').toUpperCase(),
      anrede: ctx.anrede === 'du' ? 'du' : 'Sie',
    };
  }, [wantedMission, wantedLevel, location.state]);

  // Unknown availability must never be interpreted as a paid session.
  const metaRequest = useRef(null);
  const loadMeta = useCallback(async () => {
    metaRequest.current?.abort();
    setUsage(null);
    if (!user?.id) { setMetaLoading(false); return; }
    const controller = new AbortController();
    metaRequest.current = controller;
    const { signal } = controller;
    setMetaLoading(true);
    const timeout = setTimeout(() => {
      if (signal.aborted) return;
      controller.abort();
      setMetaLoading(false);
    }, 15000);
    try {
      const headers = await getAuthHeaders();
      if (signal.aborted) return;
      const [{ data: wallet, error: walletError }, response] = await Promise.all([
        supabase.from('speaking_wallet').select('balance_cents').eq('user_id', user.id).abortSignal(signal).maybeSingle(),
        fetch('/api/speaking/check-speaking-usage', {
          method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: '{}', signal,
        }),
      ]);
      if (walletError || !response.ok) return;
      const usageRes = await response.json();
      if (signal.aborted || typeof usageRes?.allowed !== 'boolean') return;
      setWalletCents(wallet?.balance_cents ?? 0);
      setUsage(usageRes);
    } catch {
      // Network and JSON failures leave usage unknown so the learner can retry.
    } finally {
      clearTimeout(timeout);
      if (!signal.aborted) setMetaLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadMeta();
    return () => metaRequest.current?.abort();
  }, [loadMeta]);

  // Missions for the selected level (public read via anon client).
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      setMissionsLoading(true);
      const { data, error } = await supabase
        .from('speaking_missions')
        .select('id, mission_order, level, title_de, title_en, scenario_de, pass_criteria, hint_words, target_structures, is_free')
        .eq('level', selectedLevel).eq('is_published', true)
        .order('mission_order', { ascending: true });
      if (cancelled) return;
      if (error) { console.error('Failed to load missions:', error); setMissions([]); }
      else setMissions(data || []);
      // Reset selection when the level changes — except the course hand-off.
      const wanted = wantedMission && selectedLevel === wantedLevel ? (data || []).find((m) => m.mission_order === wantedMission) : null;
      setSelectedMissionId(wanted ? wanted.id : null);
      setMissionsLoading(false);
    })();
    return () => { cancelled = true; };
  }, [selectedLevel, user, wantedMission, wantedLevel]);

  // ---- pricing / allowance ----
  const fiveMinFreeRemaining = usage?.allowed && Number.isFinite(usage.limit - usage.used)
    ? Math.max(0, usage.limit - usage.used) : (usage?.allowed ? 1 : 0);
  const fiveMinIsFree = !!usage?.allowed;
  const costFor = (m) => (m === 5 ? (fiveMinIsFree ? 0 : PRICE_CENTS[5]) : PRICE_CENTS[m]);
  const selectedCost = costFor(selectedMinutes);
  // Nobody pays for a conversation without the teacher's voice (check-speaking-usage.mjs says when there is none).
  const unavailable = (m) => usage?.teacherVoice === false && costFor(m) > 0;

  const metaUnavailable = !metaLoading && usage === null;
  let fiveMinLabel;
  if (metaLoading) {
    fiveMinLabel = '5 min · Checking availability…';
  } else if (metaUnavailable) {
    fiveMinLabel = '5 min · Availability unknown';
  } else if (usage?.tier === 'pro') {
    fiveMinLabel = fiveMinIsFree ? `5 min · ${fiveMinFreeRemaining}/${PRO_SPEAKING_SESSIONS_PER_MONTH} free this month` : `5 min — ${euros(PRICE_CENTS[5])}`;
  } else if (usage?.unlimited) {
    fiveMinLabel = '5 min · free';
  } else {
    fiveMinLabel = fiveMinIsFree ? `5 min · ${fiveMinFreeRemaining} free left` : `5 min — ${euros(PRICE_CENTS[5])}`;
  }
  const durationLabel = (m) => (unavailable(m) ? `${m} min · not available right now` : m === 5 ? fiveMinLabel : `${m} min — ${euros(PRICE_CENTS[m])}`);

  const activeMission = missions.find((m) => m.id === selectedMissionId) || null;
  // The course task is only the task while no mission is chosen and the level
  // still matches the lesson the learner came from.
  const courseTaskActive = !!courseTask && !activeMission
    && (!courseTask.level || courseTask.level === selectedLevel);
  const lessonPrompt = useRef(null);
  const shownHandoff = useRef(null);
  useEffect(() => {
    if (!location.state?.realLifeTopic || !courseTaskActive || shownHandoff.current === location.key) return;
    const frame = requestAnimationFrame(() => {
      if (!lessonPrompt.current) return;
      shownHandoff.current = location.key;
      lessonPrompt.current.focus({ preventScroll: true });
      lessonPrompt.current.scrollIntoView({ block: 'center', behavior: 'instant' });
    });
    return () => cancelAnimationFrame(frame);
  }, [courseTaskActive, location.key, location.state]);
  // A level's missions come with that level (the ticket lists them): the lock
  // asks hasLevelAccess, like every level lock, so a bought course keeps its
  // missions after its included AI Practice window ends. The session itself stays
  // metered by the allowance or the wallet on the server.
  const missionLocked = !!activeMission && !activeMission.is_free
    && !hasLevelAccess(activeMission.level || selectedLevel) && !hasExamPracticeAccess(purchases, activeMission.level || selectedLevel);
  const canAfford = selectedCost === 0 || walletCents >= selectedCost;
  const startDisabled = starting || metaLoading || metaUnavailable || missionLocked || !canAfford || unavailable(selectedMinutes) || !browserSupport.supported;

  // ---- the speaking limit (docs/SCORECARD.md work order #7b) ----
  // A non-subscriber with no free session left and no credit to pay with, or
  // a locked mission, used to meet a disabled Start, "top-ups are coming soon"
  // or a generic /pricing/ link. Now they see one concrete offer: the buyable
  // course for their level with its included AI Practice months, else AI Practice. The
  // decision is src/lib/speakingOffer.js; a course whose checkout id is unset
  // is never offered.
  const capped = isFreeSpeakingCapped({ subscriber, usage });
  const showLimitOffer = !subscriber && !subLoading && !metaLoading && !metaUnavailable && (missionLocked || (capped && !canAfford));
  const limitOffer = showLimitOffer
    ? speakingLimitOffer({
      profileLevel: profile?.current_level,
      practiceLevel: selectedLevel,
      checkoutIdFor: (key) => LEMONSQUEEZY_CONFIG.levelCourses[key]?.variantId || '',
      ownedLevels: (purchases || []).flatMap((p) => levelsForProduct(p.product_key)),
    })
    : null;
  const limitMoment = speakingLimitMoment({ usage, missionLocked });

  // ---- start ----
  const handleStart = async () => {
    if (startDisabled || pendingStartRef.current) return;
    setStarting(true);
    setStartError(null);
    const firstTurnTracker = createFirstTurnTracker(track);
    firstTurnTracker.mark('permission');
    // Microphone FIRST. The start call reserves the learner's allowance (a
    // trial session, a wallet debit, a free subscriber session); it used to
    // run before the permission prompt, so a denied or missing mic cost a
    // session the learner could never speak in.
    let mic;
    let cancelled = false;
    let sessionToken;
    let authHeaders;
    let closeCreatedSession;
    const cancelStart = () => {
      cancelled = true;
      firstTurnTracker.stop();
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
      firstTurnTracker.mark('permission', 'failed');
      firstTurnTracker.stop();
      console.error('Mic error:', err);
      setStartError({ type: 'error', message: micErrorMessage(err) });
      setStarting(false);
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
        }).catch((err) => console.warn('Abandoned speaking session close failed:', err.message));
      }
    };
    let handedOver = false;
    try {
      firstTurnTracker.mark('session');
      authHeaders = await getAuthHeaders();
      if (cancelled) return;
      const res = await fetch('/api/speaking/speaking-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({
          action: 'start',
          level: selectedLevel,
          minutes: selectedMinutes,
          ...(selectedMissionId ? { missionId: selectedMissionId } : {}),
          // No mission row exists for this Lektion's Sprechen task, so the task
          // itself travels with the start call; the server validates it, stores
          // it on the session and coaches to it on every turn.
          ...(courseTaskActive && !selectedMissionId
            ? {
              taskPrompt: courseTask.promptDe,
              taskTeil: courseTask.teil,
              taskAnrede: courseTask.anrede,
              ...(Array.isArray(courseTask.hintWords) && courseTask.hintWords.length
                ? { taskHintWords: courseTask.hintWords }
                : {}),
            }
            : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      sessionToken = data.session_token;
      if (cancelled) { cancelStart(); return; }
      if (res.status === 402) {
        setStartError({ type: 'funds', balance: data.balance_cents ?? walletCents, cost: data.cost_cents ?? selectedCost });
        // The server priced it: the free allowance is gone. Re-read it so the
        // limit offer replaces the dead end.
        loadMeta();
        return;
      }
      if (!res.ok) {
        setStartError({ type: 'error', message: startFailure(res.status, data) });
        // The allowance, the credit or the voice is not what this page thought.
        if (res.status === 409 || data.stage === 'tts') loadMeta();
        return;
      }
      if (!sessionToken) throw new Error('Failed to create speaking session');
      setSession({
        firstTurnTracker,
        sessionToken: data.session_token,
        plannedMinutes: data.planned_minutes || selectedMinutes,
        level: data.level || selectedLevel,
        mission: activeMission,
        // Display only, and deliberately NOT `mission`: the session really is a
        // free conversation (no mission row, no pass criteria), so the mission
        // result banner must stay away — but the task and its helper words stay
        // on screen while the learner speaks.
        courseTask: courseTaskActive
          ? { title_de: courseTask.promptDe, hint_words: courseTask.hintWords }
          : null,
        opening: { text: data.replyText, audioBase64: data.replyAudioBase64 },
        micStream: mic,
      });
      handedOver = true;
      setEvaluation(null);
      setPhase('session');
      track('ai_session_start', { surface: 'speaking' });
    } catch (err) {
      if (cancelled) return;
      console.error('start error:', err);
      setStartError({ type: 'error', message: 'Network error — please try again.' });
    } finally {
      if (!handedOver) {
        firstTurnTracker.mark('session', 'failed');
        firstTurnTracker.stop();
        releaseMicrophone(mic);
        if (pendingStartRef.current === cancelStart) pendingStartRef.current = null;
      }
      if (!cancelled) setStarting(false);
    }
  };

  const handleComplete = (result) => {
    setEvalFailure(null);
    if (result?.evaluation_failed) { setEvaluation(result); setEvalFailure({ status: 200, code: 'evaluation_failed', retryable: true, result }); setPhase('eval_failed'); }
    else if (result) { setEvaluation(result); setPhase('results'); }
    else { setPhase('setup'); }
    loadMeta();
  };

  // The feedback request failed (SpeakingSession): `session` stays, so the
  // same token can be asked again — the server returns a stored grade, says
  // 409 while one is being made, and lets a failed one be graded again.
  const handleEvaluationFailed = (failure) => {
    setEvaluation(failure.result || null);
    setEvalFailure(failure);
    setPhase('eval_failed');
    loadMeta();
  };

  const retryEvaluation = async () => {
    if (!session?.sessionToken || retryingEval) return;
    setRetryingEval(true);
    const outcome = await requestSpeakingEvaluation(session.sessionToken);
    setRetryingEval(false);
    if (outcome.ok) {
      setEvalFailure(null);
      setEvaluation(outcome.evaluation);
      setPhase('results');
    } else {
      setEvaluation(outcome.result || null);
      setEvalFailure(outcome);
    }
  };

  const backToSetup = () => { setSession(null); setEvaluation(null); setEvalFailure(null); setPhase('setup'); };
  // A cancelled session with no learner turn gives its allowance back once the
  // server has closed it — refresh the allowance shown on the setup screen then.
  const handleCancel = (ended) => { backToSetup(); Promise.resolve(ended).then(() => loadMeta()); };
  const retrySession = () => { setEvaluation(null); setPhase('setup'); };

  // One head for every branch below. It used to render on the setup screen
  // only, so a signed-out visitor arriving by an in-app link (the footer's
  // "AI Speaking Practice") kept the previous page's title and lost this
  // page's canonical, description and Open Graph tags.
  const seo = <SEO {...seoProps('/speaking')} />;

  // ---- guest gate ----
  // Not just a sign-in wall: this is the page an anonymous visitor (and the
  // crawler) actually gets, so it carries the real feature copy — mirrored into
  // scripts/prerender-spa-routes.mjs, keep the two in sync. Facts only, all of
  // them already true in this file (levels, durations, feedback dimensions);
  // the free-session count derives from marketing.js.
  if (!user) {
    const gate = speakingGate(lang);
    const rememberSpeaking = () => {
      // As on the writing gate, an explicit free signup supersedes a stale checkout.
      clearBuyIntent();
      enterTaskDoor(location);
    };
    return (
      <div className="min-h-screen bg-paper text-ink px-4 pt-24 pb-16 relative overflow-hidden">
        {seo}
        <Aurora />
        <div className="relative max-w-2xl mx-auto text-center">
          <div className="hero-line hidden sm:flex w-16 h-16 mx-auto mb-4 rounded-clay bg-siegel items-center justify-center" style={{ '--d': '0ms' }}>
            <Mic className="w-10 h-10 text-white" />
          </div>
          <SectionHeading
            level={1}
            size="page"
            align="center"
            title="German Speaking Practice"
            lead="Speak German out loud with an AI conversation partner that listens, answers at your level, and tells you afterwards what was right, what to fix, and what a native speaker would have said instead."
            className="mb-8"
          />
          <Card as="section" aria-labelledby="speaking-trial" tone="wash" className="mb-6 p-4 sm:p-6">
            <h2 id="speaking-trial" className="text-xl font-extrabold text-ink">{gate.trial}</h2>
            <p className="mt-2 text-sm text-graphite">{gate.terms}</p>
            <div className="my-4 mx-auto max-w-md">
              <GoogleButton onStart={() => { rememberSpeaking(); trackSignupStarted(); }} />
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button to="/signup?entry=free" state={{ from: location }} onClick={rememberSpeaking} size="lg">
                  {gate.signup} <ArrowRight className="w-5 h-5" aria-hidden="true" />
                </Button>
                <Button to="/login" state={{ from: location }} onClick={rememberSpeaking} size="lg" variant="secondary">
                  {gate.login}
                </Button>
              </div>
            </div>
            <p className="text-sm font-bold text-ink">{gate.disclosure}</p>
            <p className="mt-2 text-sm text-graphite">{gate.course}</p>
          </Card>
          <p className="text-sm text-graphite">{gate.guest}</p>
          <div className="mt-2 mb-6 flex flex-col sm:flex-row sm:gap-4 justify-center text-sm font-bold text-siegel-deep">
            <Link to="/course/a1.1/l/1" className="inline-flex items-center min-h-11 justify-center underline">{gate.lesson}</Link>
            <Link to="/level-test/" className="inline-flex items-center min-h-11 justify-center underline">{gate.test}</Link>
          </div>
          <div className="grid sm:grid-cols-3 gap-4 text-left mb-8">
            <Reveal delay={0}>
              <Card className="p-5 h-full">
                <h2 className="font-semibold text-ink text-sm mb-1.5">Every level, A1 to B2</h2>
                <p className="text-sm text-graphite leading-relaxed">
                  The partner adapts its vocabulary and pace to your CEFR level — from
                  first sentences at A1.1 to open discussion at B2.2.
                </p>
              </Card>
            </Reveal>
            <Reveal delay={90}>
              <Card className="p-5 h-full">
                <h2 className="font-semibold text-ink text-sm mb-1.5">Missions or open conversation</h2>
                <p className="text-sm text-graphite leading-relaxed">
                  Guided scenarios — ordering, appointments, small talk — or open
                  conversation. Sessions run 5, 10 or 15 minutes.
                </p>
              </Card>
            </Reveal>
            <Reveal delay={180}>
              <Card className="p-5 h-full">
                <h2 className="font-semibold text-ink text-sm mb-1.5">Feedback you can use</h2>
                <p className="text-sm text-graphite leading-relaxed">
                  After each session: grammar, vocabulary and clarity, with
                  concrete corrections — like a patient tutor who never rushes you.
                </p>
              </Card>
            </Reveal>
          </div>
          <PracticeAbout page="speaking" />
        </div>
      </div>
    );
  }

  // ---- session ----
  if (phase === 'session' && session) {
    return (
      <>
        {seo}
        <SpeakingSession
          firstTurnTracker={session.firstTurnTracker}
          level={session.level}
          mission={session.mission || session.courseTask}
          sessionToken={session.sessionToken}
          plannedMinutes={session.plannedMinutes}
          opening={session.opening}
          micStream={session.micStream}
          onComplete={handleComplete}
          onEvaluationFailed={handleEvaluationFailed}
          onCancel={handleCancel}
        />
      </>
    );
  }

  // ---- evaluation failed ----
  // The session is kept: "Retry feedback" asks for the same session's grade
  // again (no new session, nothing spoken is lost).
  if (phase === 'eval_failed') {
    const canRetry = !!session?.sessionToken && evalFailure?.retryable !== false;
    const preparing = evalFailure?.code === 'evaluation_in_progress';
    return (
      <div className="min-h-screen bg-paper text-ink flex items-center justify-center px-4 pt-20 pb-12">
        {seo}
        <Card className="max-w-md w-full p-6 text-center">
          <div className="w-16 h-16 mx-auto mb-5 rounded-clay bg-accent-aprikose-wash flex items-center justify-center">
            {preparing ? <Clock className="w-8 h-8 text-accent-aprikose-ink" /> : <AlertTriangle className="w-8 h-8 text-accent-aprikose-ink" />}
          </div>
          <h2 className="font-display text-xl font-semibold text-ink mb-2">
            {preparing ? 'Feedback on its way' : 'Feedback not ready'}
          </h2>
          <p className="text-sm text-graphite mb-6" role="status" aria-live="polite">{evaluationFailureMessage(evalFailure)}</p>
          {canRetry && (
            <Button onClick={retryEvaluation} disabled={retryingEval} size="lg" className="w-full mb-3">
              {retryingEval ? <Loader2 className="w-5 h-5 animate-spin" /> : <RotateCcw className="w-5 h-5" />}
              Retry feedback
            </Button>
          )}
          <Button onClick={backToSetup} size="lg" variant={canRetry ? 'secondary' : 'primary'} className="w-full">
            Back to overview
          </Button>
        </Card>
      </div>
    );
  }

  // ---- results ----
  if (phase === 'results' && evaluation) {
    const isMissionResult = !!session?.mission;
    const resultLevel = session?.level || selectedLevel;
    const nextLevel = nextSpeakingLevel(resultLevel);
    return (
      <div className="min-h-screen bg-paper text-ink pt-20 pb-12 px-4">
        {seo}
        {isMissionResult && <MissionResultBanner passed={evaluation.passed} />}
        <SpeakingEvaluationResults
          level={resultLevel}
          evaluation={evaluation}
          onRetry={retrySession}
          onNextLevel={
            nextLevel
              ? () => {
                  setSelectedLevel(nextLevel);
                  backToSetup();
                }
              : undefined
          }
          onBack={backToSetup}
        />
      </div>
    );
  }

  // ---- setup screen ----
  const levelConfig = getConfigForLevel(selectedLevel);

  return (
    <div className="min-h-screen bg-paper text-ink pt-16">
      {seo}

      {/* Hero strip */}
      <div className="relative overflow-hidden">
        <Aurora />
        <div className="relative max-w-lg mx-auto px-4 sm:px-6 pt-6 sm:pt-10 pb-2">
          <div className="flex items-start justify-between gap-3">
            <div className="hero-line" style={{ '--d': '0ms' }}>
              <Chip tone="label" className="mb-2">
                <Mic className="w-3 h-3" /> AI Speaking Practice
              </Chip>
              <h1 className="font-display text-[1.75rem] sm:text-[2.125rem] font-semibold leading-tight tracking-[-0.018em] text-ink">German Speaking Practice</h1>
            </div>
            <span className="hero-line inline-flex items-center gap-1.5 px-3 py-1.5 rounded-pill bg-white border border-rule font-data text-[0.8125rem] font-bold text-ink shadow-raise" style={{ '--d': '120ms' }}>
              <Wallet className="w-4 h-4 text-siegel" />
              {metaLoading ? '…' : metaUnavailable ? '—' : euros(walletCents)}
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 sm:px-6 pt-4 pb-6 sm:pb-10">
        {!browserSupport.supported && <BrowserUnsupportedBanner browserSupport={browserSupport} />}

        <p className="mb-5 text-sm text-graphite leading-relaxed">
          Speak German and get feedback at the end. For a level estimate, try the{' '}
          <Link className="font-semibold text-siegel-deep underline underline-offset-2" to="/level-test">placement test</Link>.
        </p>

        {/* Level */}
        <Reveal>
          <label className={FIELD_LABEL}>Level</label>
          <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1 mb-1">
            {LEVEL_ORDER.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => { levelInitRef.current = true; setSelectedLevel(lvl); }}
                className={`flex-shrink-0 px-4 py-2 rounded-clay font-data text-sm font-bold ${PRESS} ${
                  lvl === selectedLevel
                    ? 'bg-siegel text-white shadow-raise-siegel'
                    : 'bg-white text-graphite border border-rule shadow-raise hover:border-siegel hover:text-siegel-deep'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
          <p className="text-sm text-graphite mb-6">{LEVEL_NAMES_EN[selectedLevel] || levelConfig.name}</p>
        </Reveal>

        {/* Duration: only while a conversation can be started; the end-of-days offer below stands without it. */}
        {!limitOffer && (
          <Reveal delay={90}>
            <label className={FIELD_LABEL}>Duration</label>
            <div className="relative mb-6">
              <select
                value={selectedMinutes}
                onChange={(e) => setSelectedMinutes(Number(e.target.value))}
                className="w-full appearance-none rounded-clay border border-rule bg-white px-4 py-3.5 pr-10 text-ink font-medium focus:border-siegel"
              >
                {DURATIONS.map((m) => (
                  <option key={m} value={m} disabled={unavailable(m)}>{durationLabel(m)}</option>
                ))}
              </select>
              <Clock className="w-4 h-4 text-graphite absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
            <p className="text-sm text-graphite -mt-4 mb-6">
              {`Included sessions last ${PRO_INCLUDED_SESSION_MINUTES} minutes. Longer sessions use wallet credit.`}
            </p>
          </Reveal>
        )}

        {/* The course task, when the lesson handed one over without a mission.
            German first (it is what the learner speaks), the Goethe Teil as the
            label, the lesson's helper words as chips. */}
        {courseTaskActive && (
          <Reveal delay={135}>
            <label className={FIELD_LABEL}>Task from your lesson</label>
            <Card tone="wash" className="p-4 mb-6">
              <div className="flex flex-wrap items-center gap-2">
                <Chip tone="label">{courseTask.teil}</Chip>
                {courseTask.lektion && <Chip tone="quiet">{courseTask.lektion}</Chip>}
              </div>
              <p ref={lessonPrompt} lang="de" tabIndex={-1} className="mt-3 text-[1.0625rem] font-semibold text-ink leading-snug focus:!ring-0">{courseTask.promptDe}</p>
              {courseTask.hintWords.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {courseTask.hintWords.map((w, i) => (
                    <Chip key={i} lang="de" tone="label" size="md">{w}</Chip>
                  ))}
                </div>
              )}
              <p className="mt-3 text-sm text-graphite">
                This task stays on screen while you talk. Choosing another mission replaces it.
              </p>
            </Card>
          </Reveal>
        )}

        {/* Missions — clay cards the learner chooses from; the first mission of
            the level is the natural next one and gets the tilt. */}
        <Reveal delay={180}>
          <label className={FIELD_LABEL}>Mission (optional)</label>
          {missionsLoading ? (
            <div className="flex items-center gap-2 text-graphite text-sm py-3"><Loader2 className="w-4 h-4 animate-spin" /> Loading missions…</div>
          ) : (
            <div className="grid grid-cols-2 gap-3 mb-3">
              <Card
                as="button"
                type="button"
                interactive
                tone={selectedMissionId === null ? 'wash' : 'paper'}
                onClick={() => setSelectedMissionId(null)}
                className={`p-3.5 text-left ${selectedMissionId === null ? 'ring-2 ring-siegel ring-offset-2 ring-offset-paper' : ''}`}
              >
                <MessageCircle className={`w-4 h-4 mb-2 ${selectedMissionId === null ? 'text-siegel-deep' : 'text-graphite'}`} />
                <span className="block text-sm font-bold text-ink">{courseTask?.level === selectedLevel ? 'Lesson practice' : 'Open conversation'}</span>
              </Card>
              {missions.map((m, i) => {
                const locked = !m.is_free && !hasLevelAccess(m.level || selectedLevel) && !hasExamPracticeAccess(purchases, m.level || selectedLevel);
                const selected = selectedMissionId === m.id;
                const card = (
                  <Card
                    as="button"
                    type="button"
                    interactive
                    tone={selected ? 'wash' : 'paper'}
                    onClick={() => setSelectedMissionId(selected ? null : m.id)}
                    className={`w-full h-full p-3.5 text-left ${selected ? 'ring-2 ring-siegel ring-offset-2 ring-offset-paper' : ''}`}
                  >
                    <span className="flex items-center justify-between gap-2 mb-2">
                      <span className={`font-data text-[0.6875rem] font-bold tracking-[0.13em] ${selected ? 'text-siegel-deep' : 'text-graphite'}`}>{m.mission_order}</span>
                      {m.is_free ? null : locked ? <Lock className="w-3.5 h-3.5 text-graphite" /> : null}
                    </span>
                    <span className="block text-sm font-bold text-ink leading-snug">{m.title_en || m.title_de}</span>
                  </Card>
                );
                return i === 0 ? <Tilt key={m.id}>{card}</Tilt> : <div key={m.id}>{card}</div>;
              })}
            </div>
          )}
        </Reveal>

        {/* Selected mission preview */}
        {activeMission && (
          <Card className="p-4 mb-5">
            <p lang="de" className="text-sm text-graphite leading-relaxed">{activeMission.scenario_de}</p>
            {Array.isArray(activeMission.hint_words) && activeMission.hint_words.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {activeMission.hint_words.map((w, i) => (
                  <Chip key={i} lang="de" tone="label" size="md">{w}</Chip>
                ))}
              </div>
            )}
          </Card>
        )}

        {/* Start error / notices */}
        {!metaLoading && !metaUnavailable && startError?.type === 'funds' && !limitOffer && (
          <Card tone="wash" className="mb-4 p-3.5 text-sm text-siegel-deep text-center">
            Not enough credit — top-ups are coming soon.
          </Card>
        )}
        {startError?.type === 'error' && (
          <div className="mb-4 p-3.5 rounded-clay border border-accent-himbeer/30 bg-accent-himbeer-wash text-sm text-accent-himbeer-ink flex items-start justify-center gap-2">
            <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>
              {startError.message}{' '}
              <ReportProblemLink topic="technical" />
            </span>
          </div>
        )}
        {!metaLoading && !metaUnavailable && !canAfford && !startError && !limitOffer && (
          fiveMinIsFree && selectedMinutes !== 5 ? (
            <Card tone="wash" className="mb-4 p-3.5 text-sm text-siegel-deep text-center">
              Longer sessions are paid from credit. A 5-minute session is free for you.{' '}
              <button type="button" onClick={() => setSelectedMinutes(5)} className="font-bold underline underline-offset-2 hover:text-siegel">
                Switch to 5 min
              </button>
            </Card>
          ) : (
            <Card tone="wash" className="mb-4 p-3.5 text-sm text-siegel-deep text-center">
              {subscriber && selectedMinutes === 5
                ? `This month's ${PRO_SPEAKING_SESSIONS_PER_MONTH} included sessions are used. New ones start next month (UTC).`
                : 'Not enough credit — top-ups are coming soon.'}
            </Card>
          )
        )}

        {!metaLoading && canAfford && unavailable(selectedMinutes) && !startError && !limitOffer && (
          <Card tone="wash" className="mb-4 p-3.5 text-sm text-siegel-deep text-center">
            The teacher&apos;s voice isn&apos;t available right now, so paid conversations are paused. You haven&apos;t been charged for anything.
          </Card>
        )}

        {/* Start, or the offer at the speaking limit */}
        {metaUnavailable ? (
          <div>
            <p role="alert" className="mb-3 text-center text-sm text-ink">
              We couldn’t check your sessions. Try again to see what’s available.
            </p>
            <Button
              type="button"
              size="lg"
              className="w-full"
              onClick={() => { setStartError(null); loadMeta(); }}
            >
              <RotateCcw className="w-5 h-5" aria-hidden="true" />
              Try again
            </Button>
          </div>
        ) : limitOffer ? (
          <SpeakingLimitOffer offer={limitOffer} moment={limitMoment} />
        ) : (
          <Button
            shimmer
            size="lg"
            onClick={handleStart}
            disabled={startDisabled}
            className="w-full"
          >
            {starting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5" />}
            {metaLoading ? 'Checking your sessions…' : selectedCost > 0 ? `Check microphone & start · ${euros(selectedCost)}` : 'Check microphone & start'}
          </Button>
        )}
        {!limitOffer && (
          <p className="text-center font-data text-[0.75rem] text-graphite mt-3">
            {activeMission ? 'Guided mission' : courseTaskActive ? 'Lesson practice' : 'Free conversation'} · {`${selectedMinutes} minutes`}
          </p>
        )}
      </div>
    </div>
  );
};

export default SpeakingPage;
