import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { X, Zap, AlertTriangle, Clock } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSubscription } from '../contexts/SubscriptionContext';
import { safeGet, safeSet } from '../utils/safeStorage';
import Button from './ui/Button.jsx';
import TrialReturnCard, { ReturnCardSlot } from './TrialReturnCard.jsx';
import { hideReturnBanner, forgetReturnSlot, lastReturnSlotUser, syncLastReturnSlot } from '../lib/trialReturn.js';
import { chromeFor, isDashboard } from '../lib/chrome.js';

const DISMISS_KEY = 'dm_trial_banner_dismissed';

const TrialBanner = () => {
  const { user, loading: authLoading } = useAuth();
  const { profile, loading } = useSubscription();
  const location = useLocation();
  const [dismissed, setDismissed] = useState(
    () => safeGet(DISMISS_KEY, { session: true }) === '1'
  );
  // A read profile that can no longer carry the expired-trial card (subscribed, another tier, trial not over)
  // releases the space kept for it; otherwise every load would open a gap and close it again.
  const noReturnCard = Boolean(user && !loading && profile && (
    profile.is_subscribed || (profile.subscription_tier != null && profile.subscription_tier !== 'free') ||
    !(Date.parse(profile.trial_ends_at) <= Date.now())));
  useEffect(() => { if (noReturnCard) forgetReturnSlot(user.id); }, [noReturnCard, user?.id]);
  useEffect(() => { if (!authLoading) syncLastReturnSlot(user?.id); }, [authLoading, user?.id]);

  if (isDashboard(location.pathname) || hideReturnBanner(location.pathname)) return null;
  // A learner who saw the expired-trial card last time gets its space from the first frame, before the sign-in
  // check and the account have answered; the card then fills it instead of pushing the page down (LEARN-012).
  const courseHome = chromeFor(location.pathname) === 'course';
  if (!user) return authLoading ? <ReturnCardSlot userId={lastReturnSlotUser()} courseHome={courseHome} /> : null;
  if (loading) return <ReturnCardSlot userId={user.id} courseHome={courseHome} />;

  // Only show for free-tier users (not subscribed)
  if (profile?.subscription_tier !== 'free' && profile?.subscription_tier != null) return null;
  if (profile?.is_subscribed) return null;

  const trialEndsAt = profile?.trial_ends_at;
  if (!trialEndsAt) return null;

  const now = Date.now();
  const endsMs = new Date(trialEndsAt).getTime();
  if (!Number.isFinite(endsMs)) return null;
  if (endsMs <= now) return <TrialReturnCard key={user.id} banner courseHome={chromeFor(location.pathname) === 'course'} />;
  if (dismissed) return null;

  const msRemaining = endsMs - now;
  const daysRemaining = Math.ceil(msRemaining / (1000 * 60 * 60 * 24));
  const under24h = msRemaining < 24 * 60 * 60 * 1000;

  const handleDismiss = () => {
    safeSet(DISMISS_KEY, '1', { session: true });
    setDismissed(true);
  };

  // Attention = aprikose wash/ink (playbook §1). The three urgencies keep their
  // own icon and copy; the band deepens from a quiet siegel wash (plenty of
  // time) to the aprikose attention band, with a bright aprikose rule once the
  // trial ends today. Never colour alone — the icon and the words carry it.
  let urgency, icon, message, bandClass, dismissClass;

  if (under24h) {
    urgency = 'critical';
    icon = <Clock className="w-4 h-4 flex-shrink-0" aria-hidden="true" />;
    message = 'Your trial ends today!';
    bandClass = 'bg-accent-aprikose-wash text-accent-aprikose-ink border-b-2 border-accent-aprikose';
    dismissClass = 'text-accent-aprikose-ink hover:bg-accent-aprikose/20';
  } else if (daysRemaining <= 3) {
    urgency = 'urgent';
    icon = <AlertTriangle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />;
    // The end of the trial closes the other levels, not the account: the free
    // level stays open (src/config/freeTier.js), as SpeakingLimitOffer says.
    // Until 2026-10-04 this line read "Don't lose access to all features".
    // tests/trial-end-claims.test.mjs.
    message = `Only ${daysRemaining} ${daysRemaining === 1 ? 'day' : 'days'} left in your trial. After that, your free lessons stay open.`;
    bandClass = 'bg-accent-aprikose-wash text-accent-aprikose-ink border-b border-accent-aprikose/40';
    dismissClass = 'text-accent-aprikose-ink hover:bg-accent-aprikose/20';
  } else {
    urgency = 'normal';
    icon = <Zap className="w-4 h-4 flex-shrink-0 text-siegel" aria-hidden="true" />;
    message = `You have ${daysRemaining} days of your AI Practice trial left.`;
    bandClass = 'bg-siegel-wash text-siegel-deep border-b border-rule';
    dismissClass = 'text-siegel-deep hover:bg-siegel/10';
  }

  // Below the fixed navbar (Navbar.jsx: fixed top-0, h-16, z-50), never under
  // it. At top-0 the whole band — countdown, Upgrade and Dismiss — sat behind
  // the bar at every scroll position, clicks landed on the nav, and the band
  // left only a blank 64 px gap. Its in-flow box is now that gap.
  return (
    <div className={`sticky top-16 z-40 w-full print:hidden ${bandClass}`} data-urgency={urgency}>
      <div className="max-w-5xl mx-auto px-4 py-2.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-sm font-semibold min-w-0">
          {icon}
          <span className="leading-snug">{message}</span>
        </div>

        <div className="flex items-center gap-3 flex-shrink-0">
          <Button href="/pricing/" size="sm" className="whitespace-nowrap">
            <Zap className="w-3 h-3" aria-hidden="true" />
            See courses
          </Button>
          <button
            onClick={handleDismiss}
            aria-label="Dismiss"
            className={`p-1 rounded-md transition-colors ${dismissClass}`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default TrialBanner;
