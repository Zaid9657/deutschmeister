import { useLocation } from 'react-router-dom';
import { AUTH_CONTINUITY_ENABLED } from '../../lib/authContinuityFlag.js';
import { peekReturnPath, clearReturnPath } from '../../lib/returnPath.js';
import { lazy, Suspense, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useOnboarding } from '../../hooks/useOnboarding';
import { Loader2 } from 'lucide-react';

// Lazy here too. App.jsx already lazy-loads IntroSlides for the /onboarding
// route, but this file statically imported it while itself being eagerly
// imported by App — which pinned IntroSlides into the entry chunk and made the
// lazy() there a no-op (Rollup warns about exactly this on every build).
const IntroSlides = lazy(() => import('./IntroSlides'));

const Spinner = () => (
  <div className="min-h-screen flex items-center justify-center bg-paper" role="status" aria-label="Loading">
    <Loader2 className="w-8 h-8 animate-spin text-siegel" aria-hidden="true" />
  </div>
);

const OnboardingGate = ({ children }) => {
  const { user } = useAuth();
  const location = useLocation();
  const { needsOnboarding, profileLoaded, completeOnboarding } = useOnboarding();
  // The page the learner opened. /dashboard is the normal sign-up landing and keeps today's exits.
  const requestedPath = location.pathname === '/dashboard' ? null : `${location.pathname}${location.search}`;

  // Consume an email's task only after its onboarding gate has opened. A
  // fresh account must retain it throughout the intro; later logins should
  // not keep returning to a task that already opened.
  useEffect(() => {
    if (!AUTH_CONTINUITY_ENABLED || !user || !profileLoaded || needsOnboarding) return;
    if (peekReturnPath() === `${location.pathname}${location.search}`) clearReturnPath();
  }, [user, profileLoaded, needsOnboarding, location.pathname, location.search]);

  // Anonymous visitors have no profile to load and no onboarding to do. Without
  // this, `profileLoaded` never flips (useOnboarding returns early when there is
  // no user) and every free route wrapped by this gate — /level/a1.1, the free
  // grammar lessons, /reading/a1.1, /listening/a1.1 — spins forever.
  if (!user) {
    return children;
  }

  if (!profileLoaded) {
    return <Spinner />;
  }

  if (needsOnboarding) {
    return (
      <Suspense fallback={<Spinner />}>
        <IntroSlides onComplete={completeOnboarding} requestedPath={requestedPath} />
      </Suspense>
    );
  }

  return children;
};

export default OnboardingGate;
