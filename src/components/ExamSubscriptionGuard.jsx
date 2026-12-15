import { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSubscription } from '../contexts/SubscriptionContext';
import { useTranslation } from 'react-i18next';
import { trackPaywallShown } from '../lib/funnelTracking';
// Only the gate: the full resolver (src/data/modelltest.js) imports every mock
// body, and this guard is in the SPA entry chunk.
import { resolveModelltestGate, trialOpensMock, isBLevelMockTrack } from '../data/modelltestGate';
import { examTrackBySlug } from '../data/examTracks.js';
import { ownsExamProgramme } from '../data/pricing.js';
import LockedContentOverlay from './LockedContentOverlay';
import { lockCardKind } from '../lib/examTrialLock.js';

// Same brand-new-user race as SubscriptionGuard (see there for the full note).
const NEW_USER_WINDOW_MS = 10 * 60 * 1000;

// Guards the /modelltest/:examSlug* routes for BOTH registries the resolver
// covers. For an exam track, AI Practice/trial keeps the exact access
// SubscriptionGuard already gave it; on top of that, a band-course buyer
// unlocks their own band's mock — the €49 course is sold on including it
// (docs/course-research-2026-09-03.md §4). gateLevel there is the band's TOP
// sublevel (EXAM_TRACKS[].sublevels, last entry), never the first:
// hasLevelAccess() treats FREE_LEVELS (a1.1) as always-open, so gating on
// a1.1 would make the A1 mock free for everyone — a1.2 is never free, so it
// opens only via AI Practice/trial or an actual course purchase.
//
// For a COURSE test, gateLevel is the course's own level. a1.1 is a free
// level, so hasLevelAccess('a1.1') is always true — the Abschlusstest A1.1
// opens to every signed-in user. That is the recorded decision (Course
// Factory Wave 2 PR D), not a gap: this guard still requires `user` below.
// An anonymous visitor gets the level lock's signup screen (free account,
// trial, log-in door with `from`), not a bare "Welcome Back" login form:
// exam pages are where the exam-bound visitors arrive, and a login form is a
// dead end for someone with no account yet (business review 2026-10-11).
// The Abschlusstest A1.2 (Wave 3 PR D) gates on 'a1.2' — NOT free — so it
// opens through the course entitlement, exactly like /level/a1.2.
// New AI Practice subscriptions do not bypass a course or its final test.
// The one exception is the live account trial: it opens the mock exam of a B-level exam
// TRACK (telc B1, Goethe B1, DTZ, telc B2), by trialOpensMock in ../data/modelltestGate
// (owner approval 2026-12-10) — no course test, no A-level track, no expired trial.
const ExamSubscriptionGuard = ({ children }) => {
  const { examSlug, attemptId } = useParams();
  const { user, loading: authLoading } = useAuth();
  const { hasAccess, hasFullCourse, trialWindowOpen, purchases, loading: subLoading, refreshSubscription } = useSubscription();
  const location = useLocation();
  const { t } = useTranslation();
  const [retrying, setRetrying] = useState(false);
  const retriedRef = useRef(false);

  const resolved = resolveModelltestGate(examSlug);
  // hasFullCourse is hasLevelAccess for every level except one whose course is
  // free only up to its first Lektion while the Lektion gate is live: there the
  // Abschlusstest belongs to the paid rest of the course.
  const examAccess = resolved?.gateLevel ? hasFullCourse(resolved.gateLevel) : hasAccess;
  // A live account trial also opens the mock of a B-level exam track (never a course test,
  // never an A-level track): the one rule is trialOpensMock.
  const trialMock = trialOpensMock(examSlug, trialWindowOpen());
  // The result page of a B-level mock stays viewable once the window has closed (e.g. mid-attempt):
  // it loads the attempt through own-row RLS and renders only a completed one.
  const ownResult = Boolean(attemptId) && isBLevelMockTrack(examSlug);
  const canOpen = examAccess || ownsExamProgramme(purchases, examSlug) || trialMock || ownResult;
  // Nothing on sale opens this test (its course is "coming next"). A signed-in learner then gets the
  // same honest card the signed-out lock shows, not a plan page that cannot open it either
  // (EXAM-009, 2026-12-11). Wording only: canOpen is unchanged.
  const notOnSale = lockCardKind({ level: resolved?.gateLevel }) === 'not-on-sale';

  const isBrandNew =
    user?.created_at && Date.now() - new Date(user.created_at).getTime() < NEW_USER_WINDOW_MS;

  useEffect(() => {
    if (authLoading || subLoading || !user || canOpen) return;
    if (isBrandNew && !retriedRef.current) {
      retriedRef.current = true;
      setRetrying(true);
      refreshSubscription().finally(() => setRetrying(false));
      return;
    }
    if (!notOnSale) trackPaywallShown(location.pathname); // the not-on-sale card reports itself
    // refreshSubscription is not memoised in the provider; the effect's real
    // inputs are the loading/access flags.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, subLoading, user, canOpen, isBrandNew, location.pathname]);

  if (authLoading || subLoading || retrying) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-paper">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full border-4 border-rule border-t-siegel animate-spin" />
          <p className="text-graphite">{t('common.loading')}</p>
        </div>
      </div>
    );
  }

  if (!user) {
    // Where a live trial opens this test, say so (wording only; canOpen is unchanged).
    const examTrack = trialOpensMock(examSlug, true) ? examTrackBySlug(examSlug) : null;
    if (examTrack) return <LockedContentOverlay level={resolved?.gateLevel} examTrack={examTrack} />;
    return <LockedContentOverlay level={resolved?.gateLevel} isTest />;
  }

  if (!canOpen) {
    // Hold the redirect until the one brand-new-user retry has actually run.
    if (isBrandNew && !retriedRef.current) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-paper">
          <div className="w-16 h-16 rounded-full border-4 border-rule border-t-siegel animate-spin" />
        </div>
      );
    }
    if (notOnSale) return <LockedContentOverlay level={resolved.gateLevel} isTest />;
    return <Navigate to="/subscription" state={{ from: location }} replace />;
  }

  return children;
};

export default ExamSubscriptionGuard;
