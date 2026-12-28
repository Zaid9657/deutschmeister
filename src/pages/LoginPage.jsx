import { setReturnPath } from '../lib/returnPath.js';
import { AUTH_CONTINUITY_ENABLED } from '../lib/authContinuityFlag.js';
import { confirmationEmailRedirect, authEntryPath } from '../lib/confirmationContinuity.js';
import { useCallback, useEffect, useState } from 'react';
import { postAuthPath } from '../lib/buyIntent';
import { returnPath, nextPath, needsFullLoad, authLinkError, isExpiredLink, editionCourse } from '../lib/loginReturn';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Mail, Lock, Eye, EyeOff, AlertCircle, Loader2, RefreshCw, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../utils/supabase';
import { trackVerificationEmailResent } from '../lib/funnelTracking';
import { resendRefusal } from '../lib/signupConfirmation.js';
import SEO from '../components/SEO';
import Button from '../components/ui/Button';
import GoogleButton from '../components/ui/GoogleButton.jsx';
import { signInReturnNotice } from '../lib/googleSignIn.js';
import Card from '../components/ui/Card.jsx';
import AccountPreview from '../components/ui/AccountPreview.jsx';
import Logo from '../components/Logo';
import { peekBuyIntent } from '../lib/buyIntent.js';
import { purchaseStory } from '../lib/purchaseStory.js';
import PurchaseSummary, { PurchaseNotes, RefundLink } from '../components/PurchaseSummary.jsx';
import EmailCodeForm from '../components/EmailCodeForm.jsx';
import { EMAIL_CODE_ENABLED } from '../config/emailCode.js';
import useUiText from '../hooks/useUiText.js';
import { accountWord } from '../lib/accountWords.js';
import { CourseReviewStyle } from '../components/CheckoutChoice.jsx';
import { packWords } from '../lib/purchaseContents.js';
import { usePriceNow } from '../components/CoursePrice.jsx';

// The playbook form field (docs/design/playbook.md §1), with room for the
// leading icon. `focus:border-siegel` is the only focus treatment the field
// itself carries; the ring comes from the global *:focus-visible rule.
const FIELD =
  'w-full rounded-clay border border-rule bg-white py-3 ps-12 pe-4 text-base text-ink placeholder:text-graphite focus:border-siegel transition-colors';
const TEXT_LINK = 'font-bold text-siegel transition-colors hover:text-siegel-deep';

function useDoorNavigation() {
  const routerNavigate = useNavigate();
  // A page a static door handed over (?next=, src/lib/loginReturn.js) is an
  // Astro page with no SPA route, so it is left with a full page load — a
  // replace, like the router's: /login never stays behind in the history.
  const navigate = useCallback((to, options) => {
    if (needsFullLoad(to)) window.location.replace(to);
    else routerNavigate(to, options);
  }, [routerNavigate]);
  return navigate;
}

const LoginPage = () => {
  const { t } = useTranslation();
  const { lang, say } = useUiText();
  const german = lang === 'de';
  const tr = (english) => accountWord(lang, english);
  const location = useLocation();
  const checkoutElsewhere = location.state?.checkoutElsewhere === true;
  const priceNow = usePriceNow();
  // Sent here by a course of its own (/course/edition?focus=b1.2): name it, "Welcome Back" alone said nothing.
  const courseName = editionCourse(location.state?.from);
  const purchase = checkoutElsewhere ? null : purchaseStory(peekBuyIntent(location.search || location.state?.from?.search), priceNow);
  const { signIn, user, loading: authLoading } = useAuth();
  const [searchParams] = useSearchParams();
  const timedOut = searchParams.get('reason') === 'timeout';
  // A sign-in that came back with an error (expired, cancelled) says so instead of showing a bare form.
  const returnNotice = signInReturnNotice(location.search, location.hash);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  // 'idle' | 'sending' | 'sent' — the unconfirmed-account rescue path below.
  const [rescueOpen, setUnconfirmed] = useState(false);
  // The code from the e-mail was entered here, so the sign-in that follows
  // happened in this tab and it goes on by itself, to a checkout as well.
  const [codeHere, setCodeHere] = useState(false);
  const unconfirmed = rescueOpen && !codeHere;
  // The rescue opened by an expired confirmation link rather than a refused
  // sign-in: it says so and carries its own email field.
  const [linkExpired, setLinkExpired] = useState(false);
  const [resendState, setResendState] = useState('idle');
  // The last refused resend when the refusal was the send-rate limit (what
  // resendRefusal returns), shown as a plain line instead of GoTrue's text.
  const [resendRefused, setResendRefused] = useState(null);
  // A refusal names its wait ("after 44 seconds"); the button sits that out
  // with a countdown instead of taking clicks GoTrue will refuse again. Auth
  // logs, 09-28: one learner was refused three times in a row (44, 42, 3 s)
  // before the fourth click sent the mail; 6 of the 7 resends from 09-29 to
  // 10-06 were refused. The wait is for the address it was named for, so
  // typing another address frees the button.
  const [cooldown, setCooldown] = useState({ to: '', seconds: 0 });
  const waiting = cooldown.seconds > 0 && cooldown.to === email;

  useEffect(() => {
    if (cooldown.seconds <= 0) return undefined;
    const tick = setTimeout(() => setCooldown((c) => ({ ...c, seconds: c.seconds - 1 })), 1000);
    return () => clearTimeout(tick);
  }, [cooldown]);

  // A pending checkout (set on /pricing/ before the signup detour) beats the dashboard.
  // The door's page comes back whole, query and hash included (src/lib/loginReturn.js);
  // a static page's door, which cannot hand over state, names its page in ?next=.
  const from = purchase ? postAuthPath() : returnPath(location.state?.from) || nextPath(searchParams.get('next')) || postAuthPath();

  // Carry a one-use intention, never a URL or entitlement. Only an ordinary
  // sign-in without an explicit return should skip the dashboard.
  const openDoor = useDoorNavigation();
  const resume = !purchase && !location.state?.from && !searchParams.has('next') && !checkoutElsewhere;
  const navigate = useCallback((to, options) => openDoor(to, resume && to === '/dashboard'
    ? { ...options, state: { resumeLesson: true } } : options), [openDoor, resume]);

  // A confirmation link that expired (or was already used) lands here with
  // GoTrue's error in the hash. The page used to show "Welcome Back" and a
  // password form, and the resend rescue appeared only after a refused sign-in,
  // so learners signed up again instead. Open the rescue straight away and take
  // the error out of the address bar.
  useEffect(() => {
    if (!isExpiredLink(authLinkError(window.location))) return;
    setUnconfirmed(true);
    setLinkExpired(true);
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}`);
  }, []);

  // The signup confirmation link lands HERE already signed in: signUp's
  // emailRedirectTo is /login (AuthContext), and supabase-js reads the session
  // out of the URL hash. The page used to ignore that and show "Welcome Back"
  // plus a password form to a learner who was already in — the first screen
  // after confirming was a dead end (auth logs 2026-09-27: every /verify 303s
  // to /login). A signed-in visitor goes on to where login would have sent
  // them (onboarding, then the first-run card — src/lib/firstRun.js). Every
  // explicit sign-out path awaits signOut() before navigating here, so this
  // never bounces a user who just logged out.
  useEffect(() => {
    // A replacement link signs in both tabs. Only the fresh /login load
    // should resume checkout. Keep the recovery tab passive even after the
    // other tab consumes the shared intent and this one regains focus.
    if (checkoutElsewhere) {
      if (!authLoading && !user) navigate('/login', { replace: true });
      return;
    }
    if (unconfirmed && !authLoading && user && from.startsWith('/subscription?buy=')) {
      // Replace this entry so a lingering ?buy or state.from cannot restore
      // the intent on refocus or reload. Keep the shared intent for /login.
      navigate('/login', { replace: true, state: { checkoutElsewhere: true } });
      return;
    }
    if (AUTH_CONTINUITY_ENABLED && !authLoading && user) setReturnPath(from);
    if (!authLoading && user) navigate(from, { replace: true });
  }, [authLoading, user, from, navigate, unconfirmed, checkoutElsewhere]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setUnconfirmed(false);
    setLinkExpired(false);
    setResendState('idle');
    setResendRefused(null);
    setLoading(true);

    try {
      const { error } = await signIn(email, password);
      if (error) {
        // An unconfirmed account CANNOT reach /verify-email (that page needs a
        // session, and this login just refused to create one), so the rescue
        // has to live right here. Observed 2026-09-02: a real user hit this
        // wall nine times, re-signed-up, tried other passwords, and left —
        // the raw "Email not confirmed" string gave them nothing to do.
        if (error.code === 'email_not_confirmed' || /email not confirmed/i.test(error.message || '')) {
          setUnconfirmed(true);
        } else {
          setError(error.message);
        }
      } else {
        navigate(from, { replace: true });
      }
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  // Session-less resend — supabase.auth.resend only needs the email address.
  // The link goes to /login like the first one (AuthContext signUp's
  // emailRedirectTo, and the /signup panel's resend): supabase-js reads the
  // session out of the URL here and the effect above sends the learner on.
  // Without it GoTrue fell back to the Site URL, the Astro homepage, which reads
  // no session. Auth logs 2026-09-26 to 10-03: every /resend was logged with
  // redirect https://deutsch-meister.de/, and 3 /verify 303'd there: the
  // learner confirmed, then landed signed out. 12 of those 14 resends were refused
  // with the send-rate limit (429): a wait, not a failure, so it gets a plain
  // line (resendRefusal, src/lib/signupConfirmation.js), never the raw text.
  const handleResend = async () => {
    if (!email || waiting || resendState === 'sending') return;
    setError('');
    setResendState('sending');
    const { error: resendError } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/login`,
        ...(AUTH_CONTINUITY_ENABLED ? { emailRedirectTo: confirmationEmailRedirect(window.location.origin, from) } : {}),
      },
    });
    if (resendError) {
      const refusal = resendRefusal(resendError, resendRefused?.untimed ?? 0);
      setResendRefused(refusal);
      setCooldown({ to: email, seconds: refusal?.wait ?? 0 });
      if (!refusal) setError(resendError.message);
      setResendState('idle');
    } else {
      trackVerificationEmailResent();
      setResendRefused(null);
      setResendState('sent');
    }
  };

  if (checkoutElsewhere && user) {
    return (
      <div className="mx-auto max-w-lg px-4 pt-20 sm:pt-28">
        <SEO title="Signed in" path="/login" noindex />
        <Card className="p-6 text-center sm:p-10">
          <div role="status">
            <CheckCircle2 className="mx-auto mb-4 h-12 w-12 text-siegel" aria-hidden="true" />
            <h1 className="font-display text-3xl font-semibold text-ink">{german ? 'Sie sind angemeldet' : 'You’re signed in'}</h1>
            <p className="mt-3 leading-relaxed text-graphite">
              {german ? 'Setzen Sie den Kauf in dem Tab fort, in dem Sie den Bestätigungslink geöffnet haben.' : 'Continue checkout in the tab where you opened your confirmation link.'}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-graphite">
              {german ? 'Haben Sie den Tab geschlossen? Sehen Sie zuerst unter Ihren Käufen nach.' : 'Closed that tab? Check your purchases before trying again.'}
            </p>
          </div>
          <Button to="/subscription" className="mt-6 w-full">{german ? 'Kurse und Käufe ansehen' : 'View courses and purchases'}</Button>
          <Link to="/dashboard" className={`mt-2 inline-flex min-h-11 items-center ${TEXT_LINK}`}>{german ? 'Zum Dashboard' : 'Go to dashboard'}</Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="relative mx-auto flex min-h-screen max-w-6xl items-start justify-center gap-12 bg-paper px-4 pb-12 pt-20 font-body sm:px-6 sm:pt-24 lg:pt-28"
      data-course-review={purchase?.key === 'a1_launch_pair' ? 'a1' : undefined}>
      {purchase?.key === 'a1_launch_pair' && <CourseReviewStyle />}
      <SEO title="Log in" description="Log in to your DeutschMeister account to continue learning German grammar from A1 to B2." path="/login" />
      <motion.div
        initial={false}
        animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-md"
      >
        {/* Header */}
        <div className="text-center mb-8">
          {/* The Meister-Siegel, not a "D" tile: the D was the retired identity, and
              a second mark beside the seal in the nav reads as two products. Logo
              renders a plain <a>, which matters — "/" is served by the Astro build,
              so a router <Link to="/"> client-routes to a route the SPA does not
              have and lands the user on NotFoundPage. */}
          <div className="hidden sm:block"><Logo size={64} showWordmark={false} className="mb-6" /></div>
          <h1
            className={`hero-line font-display text-ink mb-2 ${purchase ? 'text-[1.625rem] font-semibold leading-[1.15] sm:text-[2.25rem]' : 'text-dm-hero'}`}
            style={{ '--d': '120ms' }}
          >
            {packWords(purchase, lang)?.login || tr(purchase ? 'Log in to buy this course' : 'Welcome back')}
          </h1>
          {!purchase && courseName && (
            <p className="hero-line mb-2 text-[0.9375rem] leading-relaxed text-ink sm:text-base" data-login-course={courseName}>
              {say(`Log in to open your ${courseName} course.`, `Melden Sie sich an, um Ihren Kurs ${courseName} zu öffnen.`, `سجّل الدخول لفتح دورتك ${courseName}.`)}{' '}
              <a href={`/courses/${courseName.toLowerCase().replace('.', '-')}/`} className="font-bold text-siegel-deep underline underline-offset-2">{say('Not bought yet? See the course', 'Noch nicht gekauft? Kurs ansehen', 'لم تشترها بعد؟ اطّلع على الدورة')}</a>
            </p>
          )}
          {!purchase && !courseName && (
            <p className="hero-line text-[0.9375rem] leading-relaxed text-graphite sm:text-base" style={{ '--d': '220ms' }}>
              {say('Log in to continue your German journey', 'Melden Sie sich an, um weiter Deutsch zu lernen', 'سجّل الدخول لتواصل تعلّم الألمانية')}
            </p>
          )}
          {purchase && <PurchaseSummary purchase={purchase} confirming={rescueOpen} loggingIn />}
        </div>

        {/* Form */}
        <Card className="p-5 sm:p-8">
          {timedOut && (
            <div className="mb-6 flex items-center gap-3 rounded-clay bg-siegel-wash px-4 py-3 text-sm text-siegel-deep">
              <AlertCircle className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
              {tr('You were signed out because you were inactive.')}
            </div>
          )}

          {returnNotice && (
            <div role="alert" className="mb-6 flex items-center gap-3 rounded-clay bg-siegel-wash px-4 py-3 text-sm text-siegel-deep">
              <AlertCircle className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
              {returnNotice}
            </div>
          )}

          {rescueOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 rounded-clay bg-accent-aprikose-wash px-4 py-4 text-accent-aprikose-ink"
            >
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 w-5 h-5 flex-shrink-0" aria-hidden="true" />
                {linkExpired ? (
                  <div className="text-sm">
                    {german ? <>
                      <p className="font-bold">Dieser Bestätigungslink ist abgelaufen oder wurde schon benutzt.</p>
                      <p className="mt-1">
                        Ihr Konto ist noch nicht aktiviert? Geben Sie Ihre E-Mail ein, dann schicken wir Ihnen einen neuen Link. Schon aktiviert? Melden Sie sich einfach unten an.
                      </p>
                    </> : <>
                      <p className="font-bold">This confirmation link has expired or was already used.</p>
                      <p className="mt-1">
                        Not activated yet? Enter your email and we will send you a fresh link. Already activated? Just log in below.
                      </p>
                    </>}
                  </div>
                ) : (
                  <div className="text-sm">
                    <p className="font-bold">{german ? 'Ihr Konto gibt es schon, es ist nur noch nicht aktiviert.' : <>Your account exists — it just isn't activated yet.</>}</p>
                    <p className="mt-1">
                      {german ? 'Suchen Sie die E-Mail mit dem Betreff' : 'Look for an email with the subject'}{' '}
                      <span className="font-semibold" translate="no">&ldquo;Confirm your DeutschMeister account&rdquo;</span>{' '}
                      {german
                        ? 'und klicken Sie auf den Link in der neuesten. Sehen Sie auch im Spam-Ordner nach.'
                        : <>and click the link in the newest one. Check your spam folder too.</>}
                    </p>
                  </div>
                )}
              </div>
              {linkExpired && resendState !== 'sent' && (
                <div className="mt-3">
                  <label htmlFor="resend-email" className="mb-1 block text-sm font-bold">
                    {t('auth.email')}
                  </label>
                  <input
                    id="resend-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-clay border border-rule bg-white px-4 py-2.5 text-base text-ink placeholder:text-graphite focus:border-siegel transition-colors"
                    placeholder="you@example.com"
                  />
                </div>
              )}
              {resendRefused && (
                <p role="status" className="mt-3 text-sm font-semibold">
                  {german ? (resendRefused.limitReached
                    ? 'Im Moment können wir keine weitere Bestätigungs-E-Mail schicken, weil das Limit erreicht ist. Versuchen Sie es später noch einmal und sehen Sie im Spam-Ordner nach der E-Mail, die wir schon geschickt haben.'
                    : 'An diese Adresse können wir nur eine E-Mail pro Minute schicken. Sehen Sie in Ihrem Postfach und im Spam-Ordner nach oder versuchen Sie es in einer Minute noch einmal.') : resendRefused.limitReached
                    ? 'The limit for confirmation emails is reached for now, so we cannot send another one. Please try again later, and look in your spam folder for the email we already sent.'
                    : 'We can send this address only one email a minute. Look in your inbox and spam folder for the one we already sent, or ask again in a minute.'}
                </p>
              )}
              {resendState === 'sent' ? (
                <p className="mt-3 flex items-center gap-2 text-sm font-semibold">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  {german ? `An ${email} geschickt. Klicken Sie auf den Link in dieser E-Mail und melden Sie sich dann hier an.` : <>Sent to {email} — click the link in that email, then log in here.</>}
                </p>
              ) : (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="mt-3"
                  onClick={handleResend}
                  disabled={waiting || resendState === 'sending'}
                >
                  {resendState === 'sending' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <RefreshCw className="w-4 h-4" />
                  )}
                  {german
                    ? (waiting ? `Neue E-Mail in ${cooldown.seconds} s` : 'Neue Bestätigungs-E-Mail schicken')
                    : <>{waiting ? `Send a fresh email in ${cooldown.seconds} s` : 'Send me a fresh confirmation email'}</>}
                </Button>
              )}
              {EMAIL_CODE_ENABLED && (
                <div className="mt-4 rounded-clay bg-white p-4 text-ink [&_[data-email-code]]:mb-0">
                  <EmailCodeForm
                    email={email}
                    onStart={() => setCodeHere(true)}
                    onRefused={() => setCodeHere(false)}
                    loginState={location.state?.from ? { from: location.state.from } : undefined}
                  />
                </div>
              )}
            </motion.div>
          )}

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 flex items-center gap-3 rounded-clay bg-accent-himbeer-wash px-4 py-3 text-accent-himbeer-ink"
            >
              <AlertCircle className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
              <p className="text-sm font-semibold">{tr(error)}</p>
            </motion.div>
          )}

          <GoogleButton />
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email */}
            <div>
              <label htmlFor="login-email" className="block text-sm font-bold text-ink mb-2">
                {t('auth.email')}
              </label>
              <div className="relative" dir="ltr">
                <Mail className="absolute start-4 top-1/2 -translate-y-1/2 w-5 h-5 text-graphite" aria-hidden="true" />
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className={FIELD}
                  placeholder="you@example.com"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label htmlFor="login-password" className="block text-sm font-bold text-ink mb-2">
                {t('auth.password')}
              </label>
              <div className="relative">
                <Lock className="absolute start-4 top-1/2 -translate-y-1/2 w-5 h-5 text-graphite" aria-hidden="true" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className={`${FIELD} pe-12`}
                  placeholder={tr('Your password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute end-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-md text-graphite transition-colors hover:text-siegel-deep"
                  aria-label={tr(showPassword ? 'Hide password' : 'Show password')}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" aria-hidden="true" /> : <Eye className="w-5 h-5" aria-hidden="true" />}
                </button>
              </div>
            </div>

            {/* Forgot Password */}
            <div className="flex justify-end">
              <Link to="/reset-password" className={`inline-flex min-h-11 items-center text-sm ${TEXT_LINK}`}>
                {t('auth.forgotPassword')}
              </Link>
            </div>

            {/* Submit — the one primary action on the screen */}
            <Button type="submit" shimmer disabled={loading} size="lg" className="w-full">
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  {tr('Loading...')}
                </>
              ) : (
                t('auth.login')
              )}
            </Button>
          </form>

          {/* Sign up link */}
          {purchase && <p className="mt-1 text-center"><RefundLink /></p>}
          <p className={`${purchase ? 'mt-1' : 'mt-4'} text-center text-graphite`}>
            {t('auth.noAccount')}{' '}
            <Link to={authEntryPath('/signup', from)} state={location.state?.from ? { from: location.state.from } : undefined} className={`${TEXT_LINK} inline-flex min-h-11 items-center`}>
              {t('auth.signup')}
            </Link>
          </p>
          {purchase && <PurchaseNotes purchase={purchase} confirming={rescueOpen} loggingIn />}
        </Card>
      </motion.div>
      {(!purchase || purchase.levels?.length === 1) && <AccountPreview level={purchase?.levels[0]} />}
    </div>
  );
};

export default LoginPage;
