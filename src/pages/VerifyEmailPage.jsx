import { AUTH_CONTINUITY_ENABLED } from '../lib/authContinuityFlag.js';
import { confirmationEmailRedirect, authEntryPath, confirmationDestinationLabel } from '../lib/confirmationContinuity.js';
import { useState, useEffect } from 'react';
import { resendRefusal, RESEND_COOLDOWN_SECONDS } from '../lib/signupConfirmation.js';
import { postAuthPath } from '../lib/buyIntent';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, RefreshCw, LogOut, CheckCircle2, Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../utils/supabase';
import {
  trackVerificationPageViewed,
  trackVerificationEmailResent,
  trackEmailVerified,
} from '../lib/funnelTracking';
import { logAuditEvent, AUDIT_EVENTS } from '../lib/auditLogger';
import SEO from '../components/SEO';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card.jsx';
import Aurora from '../components/ui/Aurora.jsx';
import { peekBuyIntent } from '../lib/buyIntent.js';
import { purchaseStory } from '../lib/purchaseStory.js';
import { CourseReviewStyle } from '../components/CheckoutChoice.jsx';
import { packWords } from '../lib/purchaseContents.js';
import useUiText from '../hooks/useUiText.js';
import PurchaseSummary from '../components/PurchaseSummary.jsx';
import { usePriceNow } from '../components/CoursePrice.jsx';

// Keep the timer and notices scoped to the current address. A session
// change remounts this panel without carrying a previous address's refusal.
function ResendConfirmation({ user }) {
  const [resendState, setResendState] = useState('idle');
  const [cooldown, setCooldown] = useState(0);
  const [lastRefusal, setRefusal] = useState(null);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const tick = setTimeout(() => setCooldown((seconds) => seconds - 1), 1000);
    return () => clearTimeout(tick);
  }, [cooldown]);

  const handleResend = async () => {
    if (!user?.email || cooldown > 0 || resendState === 'sending') return;
    setResendState('sending');
    let result;
    try {
      result = await supabase.auth.resend({
        type: 'signup',
        email: user.email,
        options: {
          emailRedirectTo: `${window.location.origin}/login`,
          ...(AUTH_CONTINUITY_ENABLED ? { emailRedirectTo: confirmationEmailRedirect(window.location.origin, postAuthPath()) } : {}),
        },
      });
    } catch (error) {
      result = { error: error || true };
    }
    if (result.error) {
      const refusal = resendRefusal(result.error, lastRefusal?.untimed ?? 0);
      setRefusal(refusal);
      setCooldown(refusal?.wait ?? 0);
      setResendState(refusal ? 'waiting' : 'error');
      return;
    }
    setRefusal(null);
    setCooldown(RESEND_COOLDOWN_SECONDS);
    setResendState('sent');
    trackVerificationEmailResent();
  };

  return (
    <>
      {resendState === 'sent' && (
        <p role="status" className="flex items-center gap-2 rounded-clay bg-accent-limette-wash px-4 py-3 text-sm font-semibold text-accent-limette-ink">
          <CheckCircle2 className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
          Erneut gesendet. Verwenden Sie den Link in der neuesten E-Mail.
        </p>
      )}
      {resendState === 'waiting' && cooldown > 0 && (
        <p role="status" className="rounded-clay bg-siegel-wash px-4 py-3 text-sm font-semibold text-siegel-deep">
          {lastRefusal.limitReached
            ? 'The confirmation email limit has been reached. Please try again later.'
            : 'Check your inbox and spam folder for the latest link before requesting another email.'}
        </p>
      )}
      {resendState === 'error' && (
        <p role="alert" className="flex items-center gap-2 rounded-clay bg-accent-himbeer-wash px-4 py-3 text-sm font-semibold text-accent-himbeer-ink">
          <AlertCircle className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
          We couldn’t resend the link. Check your connection and try again.
        </p>
      )}
      <Button onClick={handleResend} variant="secondary" disabled={cooldown > 0 || resendState === 'sending'} size="lg" className="w-full">
        {resendState === 'sending' ? (
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
        ) : (
          <RefreshCw className="h-5 w-5" aria-hidden="true" />
        )}
        {cooldown > 0 ? `Resend in ${cooldown} s` : 'Keine E-Mail erhalten? Erneut senden'}
      </Button>
    </>
  );
}

const VerifyEmailPage = () => {
  const navigate = useNavigate();
  const { lang } = useUiText();
  const purchase = purchaseStory(peekBuyIntent(), usePriceNow());
  const { user, isEmailVerified, signOut } = useAuth();
  useEffect(() => { trackVerificationPageViewed(); }, []);

  useEffect(() => {
    if (AUTH_CONTINUITY_ENABLED && !user) {
      navigate(authEntryPath('/login', postAuthPath()), { replace: true });
      return;
    }
    if (!user) {
      navigate('/login', { replace: true });
      return;
    }
    if (isEmailVerified) {
      navigate(postAuthPath(), { replace: true });
    }
  }, [user, isEmailVerified, navigate]);

  useEffect(() => {
    if (!user || isEmailVerified) return;
    const interval = setInterval(async () => {
      const { data: { user: freshUser } } = await supabase.auth.getUser();
      if (freshUser?.email_confirmed_at) {
        trackEmailVerified();
        logAuditEvent(AUDIT_EVENTS.EMAIL_VERIFIED);
        clearInterval(interval);
        navigate(postAuthPath(), { replace: true });
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [user, isEmailVerified, navigate]);

  const handleSignOut = async () => {
    await signOut();
    navigate('/signup', { replace: true });
  };

  if (!user) return null;

  return (
    <div className="relative min-h-screen overflow-hidden flex items-center justify-center bg-paper px-4 py-12"
      data-course-review={purchase?.key === 'a1_launch_pair' ? 'a1' : undefined}>
      {purchase?.key === 'a1_launch_pair' && <CourseReviewStyle />}
      <SEO title="Verify Your Email" description="Confirm your email address to activate your DeutschMeister account." path="/verify-email" noindex />
      <Aurora />
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-md text-center"
      >
        <Card raised className="p-8">
          <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-siegel-wash flex items-center justify-center">
            <Mail className="w-8 h-8 text-siegel" aria-hidden="true" />
          </div>

          <h1 className="font-display text-[1.5625rem] font-semibold leading-tight tracking-[-0.018em] text-ink mb-3">
            {packWords(purchase, lang)?.confirm || (purchase ? 'Confirm your email to buy this course' : 'Confirm your email')}
          </h1>
          {purchase && <PurchaseSummary purchase={purchase} confirming />}

          <p className="text-graphite mb-2">
            We sent the confirmation link to this address:
          </p>
          <p className="text-[0.9375rem] font-bold text-siegel-deep mb-6 break-all" dir="ltr">{user.email}</p>

          <p className="text-sm text-graphite mb-6">
            Open the email with the subject &ldquo;Confirm your DeutschMeister account&rdquo; and click the confirmation link in it. Check your spam folder too. This page updates automatically.
          </p>

          <div className="flex items-center justify-center gap-2 text-[0.875rem] font-semibold text-graphite mb-6">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-siegel" aria-hidden="true" />
            Waiting for confirmation…
          </div>

          {AUTH_CONTINUITY_ENABLED && confirmationDestinationLabel(postAuthPath()) && (
            <p className="mb-4 text-sm text-graphite">After that: {confirmationDestinationLabel(postAuthPath())}.</p>
          )}

          <div className="flex flex-col gap-3">
            <ResendConfirmation key={user.email} user={user} />
            <Button onClick={handleSignOut} variant="secondary" size="lg" className="w-full">
              <LogOut className="w-4 h-4" />
              Sign out and use a different email
            </Button>
          </div>

          <p className="mt-6 text-xs text-graphite">
            Tip: check your spam folder too.
          </p>
        </Card>
      </motion.div>
    </div>
  );
};

export default VerifyEmailPage;
