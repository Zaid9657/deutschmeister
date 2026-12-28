import { AUTH_CONTINUITY_ENABLED } from '../lib/authContinuityFlag.js';
import { confirmationEmailRedirect, authEntryPath, confirmationDestinationLabel } from '../lib/confirmationContinuity.js';
import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  trackSignupStarted,
  trackVerificationPageViewed,
  trackVerificationEmailResent,
} from '../lib/funnelTracking';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Mail, Lock, Eye, EyeOff, AlertCircle, Loader2, Check, RefreshCw, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../utils/supabase';
import SEO from '../components/SEO';
import Button from '../components/ui/Button';
import GoogleButton from '../components/ui/GoogleButton.jsx';
import Card from '../components/ui/Card.jsx';
import AccountPreview from '../components/ui/AccountPreview.jsx';
import Logo from '../components/Logo';
import {
  FREE_LEVEL_LABEL,
  TRIAL_DAILY_LIMIT,
  TRIAL_DAYS,
  TRIAL_SPEAKING_SESSIONS,
  PRO_INCLUDED_SESSION_MINUTES,
  TRIAL_WRITING_EVALUATIONS,
} from '../data/marketing.js';
import { FREE_COURSE_HREF } from '../data/offers.js';
import { pendingPlacement } from '../lib/placement.js';
import { postAuthPath } from '../lib/buyIntent';
import { peekBuyIntent } from '../lib/buyIntent.js';
import { PLANS, LEVEL_COURSES, courseForProduct, currentPrice, coursePriceLine, eur } from '../data/pricing.js';
import { usePriceNow } from '../components/CoursePrice.jsx';
import { CourseQuestions, CourseReviewStyle, CourseSummaryFrame, SaveCourseButton, useCourseChoice } from '../components/CheckoutChoice.jsx';
import PurchaseSummary, { PurchaseNotes, RefundLink } from '../components/PurchaseSummary.jsx';
import EmailCodeForm from '../components/EmailCodeForm.jsx';
import useUiText from '../hooks/useUiText.js';
import { accountWord } from '../lib/accountWords.js';
import { packWords } from '../lib/purchaseContents.js';
import { FIRST_LESSON_HREF } from '../lib/firstRun.js';
import { signupTask } from '../lib/taskSignupCopy.js';
import { letterDoorFrom } from '../lib/taskReturn.js';

// A signed-out Buy click (/pricing/, /courses/, the homepage line) stored what
// the visitor wanted before sending them here (lib/buyIntent.js). Say so: the
// account is step one of two, and the checkout resumes on its own afterwards —
// otherwise a buyer reads "Start your AI Practice trial" and thinks the purchase was lost.
const pendingPurchase = (now = Date.now()) => {
  const key = peekBuyIntent();
  if (!key) return null;
  const course = courseForProduct(key);
  if (course) {
    const level = LEVEL_COURSES[key]?.levels[0];
    const price = level ? globalThis.dmPartner?.quote(level, now)?.amount ?? currentPrice(level, now) : course.price;
    return { key, levels: course.levels, name: course.name, label: course.name, price, priceLine: level ? globalThis.dmPartner?.priceLine(level, now) || coursePriceLine(level, now) : eur(price), once: true };
  }
  const plan = PLANS[key];
  if (plan) return { label: plan.name, price: plan.price, priceLine: eur(plan.price), once: false, interval: plan.interval };
  return null;
};
import { signupOutcome, resendRefusal, signedInAs, RESEND_COOLDOWN_SECONDS } from '../lib/signupConfirmation.js';
import { existingAccount } from '../lib/signupConfirmation.js';

// The playbook form field (docs/design/playbook.md §1), with room for the
// leading icon. The focus ring comes from the global *:focus-visible rule.
const FIELD =
  'w-full rounded-clay border border-rule bg-white py-3 ps-12 pe-4 text-base text-ink placeholder:text-graphite focus:border-siegel transition-colors';
const TEXT_LINK = 'font-bold text-siegel transition-colors hover:text-siegel-deep';

const logFailedSignup = (email, error) => {
  supabase
    .from('signup_attempts')
    .insert({
      email,
      error_code: error.code || error.status || null,
      error_message: error.message || 'Unknown error',
      user_agent: navigator.userAgent,
    })
    .then(({ error: logError }) => {
      if (logError) console.error('Failed to log signup attempt:', logError);
    });
};

const SignupPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { signUp } = useAuth();
  const { lang, say } = useUiText();
  const german = lang === 'de';
  const tr = (english) => accountWord(lang, english);

  // A level-test result taken signed out on this browser, waiting to be saved
  // (src/lib/placement.js). Read once: the line below names the level the
  // visitor came here to keep.
  const [placedLevel] = useState(() => pendingPlacement());
  const priceNow = usePriceNow();
  const [checkoutElsewhere, setCheckoutElsewhere] = useState(false);
  // The code from the e-mail was entered in this tab, so the sign-in that
  // follows happened here and this tab goes on, to a checkout as well.
  const [codeHere, setCodeHere] = useState(false);
  const continuesElsewhere = checkoutElsewhere && !codeHere;
  const purchase = continuesElsewhere ? null : pendingPurchase(priceNow);
  const reviewLevel = LEVEL_COURSES[purchase?.key]?.levels[0];
  const reviewSurface = reviewLevel || (purchase?.key === 'a1_launch_pair' ? 'a1' : undefined);
  const choice = useCourseChoice(Boolean(reviewLevel));
  const pack = packWords(purchase, lang);
  // The exam task the visitor came for: from the practice tests' door
  // (components/TaskSignupDoor.jsx) or from the panel under their letter
  // (components/WritingAccountAsk.jsx), which is a page load without router state.
  const from = location.state?.from || letterDoorFrom(location.search);
  const task = purchase ? null : signupTask(from, lang);
  const loginState = from ? { from } : undefined;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Set once signUp answers without a session: the address the confirmation
  // link went to. It swaps the form for the check-your-inbox panel, because
  // /verify-email needs a session and would bounce the learner to /login
  // (src/lib/signupConfirmation.js has the evidence).
  const [sentTo, setSentTo] = useState('');
  const [resendState, setResendState] = useState('idle'); // 'idle' | 'sending' | 'sent'
  const [cooldown, setCooldown] = useState(0);
  // Refusals in a row that named no wait, and whether that reached the notice
  // (the hourly cap, not the 60 s window: src/lib/signupConfirmation.js).
  const [untimedRefusals, setUntimedRefusals] = useState(0);
  const [limitReached, setLimitReached] = useState(false);
  // Set when signUp answered for an address that already has an account:
  // Supabase sent no mail, so the inbox panel would promise one that never
  // comes (existingAccount in src/lib/signupConfirmation.js).
  const [knownAddress, setKnownAddress] = useState('');
  const knownHeading = useRef(null);
  const inboxHeading = useRef(null);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const tick = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(tick);
  }, [cooldown]);

  // The panel replaces the form the learner just submitted; move focus to its
  // heading so a screen reader announces it and a phone scrolls to it.
  useEffect(() => {
    if (sentTo) inboxHeading.current?.focus();
  }, [sentTo]);

  // Same for the has-an-account notice: it sits above the form, out of view on
  // a phone whose learner just pressed the button at the bottom.
  useEffect(() => {
    if (knownAddress) knownHeading.current?.focus();
  }, [knownAddress]);

  // The confirmation link opens /login, which resumes the purchase. Supabase
  // broadcasts the same session to this inbox tab before /login can clear
  // the intent. Leave checkout to that tab, including on later token refreshes.
  useEffect(() => {
    if (!sentTo) return undefined;
    let handedOff = false;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!signedInAs(session, sentTo)) {
        handedOff = false;
        setCheckoutElsewhere(false);
        return;
      }
      if (handedOff) return;
      const destination = postAuthPath();
      if (destination.startsWith('/subscription?buy=')) {
        handedOff = true;
        setCheckoutElsewhere(true);
        return;
      }
      navigate(destination, { replace: true });
    });
    return () => subscription.unsubscribe();
  }, [sentTo, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setKnownAddress('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    // signup_started means "the signup form is submitted" (src/data/events.js):
    // once per submit that passed the checks above, before the account
    // request. It used to fire on every visit to this page, and the homepage
    // door fired it again on the click, so the funnel counted views, twice.
    trackSignupStarted();
    setLoading(true);

    try {
      const { data, error } = await signUp(email, password);
      const outcome = signupOutcome({ data, error });
      if (outcome === 'error') {
        setError(error.message);
        logFailedSignup(email, error);
      } else if (outcome === 'signed-in') {
        if (AUTH_CONTINUITY_ENABLED) {
          navigate(authEntryPath('/verify-email', postAuthPath()), { replace: true });
          return;
        }
        navigate('/verify-email', { replace: true });
        return;
      } else if (existingAccount({ data, error })) {
        // No mail went out, so no inbox panel: say where the account is.
        setKnownAddress(email.trim());
        setPassword('');
      } else {
        // The event /verify-email fired on mount for this step, kept so the
        // signup funnel reads the same before and after.
        trackVerificationPageViewed();
        setSentTo(email.trim());
        setPassword('');
        setResendState('idle');
        setCooldown(RESEND_COOLDOWN_SECONDS);
      }
    } catch (err) {
      setError('An unexpected error occurred');
      logFailedSignup(email, { code: 'unexpected', message: err.message || 'Unexpected error' });
    } finally {
      setLoading(false);
    }
  };

  // Session-less resend: supabase.auth.resend needs only the address. The link
  // goes to /login like the first one (AuthContext signUp's emailRedirectTo),
  // which forwards a visitor who arrives signed in.
  const handleResend = async () => {
    if (!sentTo || cooldown > 0 || resendState === 'sending') return;
    setError('');
    setResendState('sending');
    const { error: resendError } = await supabase.auth.resend({
      type: 'signup',
      email: sentTo,
      options: {
        emailRedirectTo: `${window.location.origin}/login`,
        ...(AUTH_CONTINUITY_ENABLED ? { emailRedirectTo: confirmationEmailRedirect(window.location.origin, postAuthPath()) } : {}),
      },
    });
    if (resendError) {
      const refusal = resendRefusal(resendError, untimedRefusals);
      if (refusal) {
        setCooldown(refusal.wait);
        setUntimedRefusals(refusal.untimed);
        setLimitReached(refusal.limitReached);
      } else {
        setUntimedRefusals(0);
        setLimitReached(false);
        setError(resendError.message);
      }
      setResendState('idle');
    } else {
      trackVerificationEmailResent();
      setUntimedRefusals(0);
      setLimitReached(false);
      setResendState('sent');
      setCooldown(RESEND_COOLDOWN_SECONDS);
    }
  };

  const changeAddress = () => {
    setSentTo('');
    setResendState('idle');
    setCooldown(0);
    setUntimedRefusals(0);
    setLimitReached(false);
    setError('');
  };

  // Where the code leads. The listener above moves on by itself, except to a
  // checkout, which it leaves to the tab the link opened; here that is this tab.
  const afterCode = useRef(null);
  const codeStarted = () => {
    afterCode.current = postAuthPath();
    setCodeHere(true);
  };
  const codeConfirmed = () => {
    const destination = afterCode.current;
    afterCode.current = null;
    if (destination?.startsWith('/subscription?buy=')) navigate(destination, { replace: true });
  };

  if (continuesElsewhere) {
    return (
      <div className="mx-auto max-w-lg px-4 pt-20 sm:pt-28">
        <SEO title="Signed in" path="/signup" noindex />
        <Card className="p-6 text-center sm:p-10">
          <div role="status">
            <CheckCircle2 className="mx-auto mb-4 h-12 w-12 text-siegel" aria-hidden="true" />
            <h1 className="font-display text-3xl font-semibold text-ink">{german ? 'Sie sind angemeldet' : 'You’re signed in'}</h1>
            <p className="mt-3 leading-relaxed text-graphite">
              {german ? 'Setzen Sie den Kauf in dem Tab fort, in dem Sie den Link aus der E-Mail geöffnet haben.' : 'Continue checkout in the tab where you opened your email link.'}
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
    <div className="relative mx-auto flex min-h-screen max-w-6xl items-start justify-center gap-12 bg-paper px-4 pb-12 pt-20 font-body sm:px-6 sm:pt-24 lg:pt-28" data-course-review={reviewSurface}>
      {reviewSurface && <CourseReviewStyle />}
      <SEO title="Create account" description="Create a free DeutschMeister account to save lesson progress and try AI Practice." path="/signup" />
      <motion.div
        initial={false}
        animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-md"
      >
        {/* Header */}
        <div className="text-center mb-4 sm:mb-8">
          {/* The Meister-Siegel, not a "D" tile: the D was the retired identity, and
              a second mark beside the seal in the nav reads as two products. Logo
              renders a plain <a>, which matters — "/" is served by the Astro build,
              so a router <Link to="/"> client-routes to a route the SPA does not
              have and lands the user on NotFoundPage. */}
          {/* With a purchase or a task above the form the mark would push the button off a laptop's first screen. */}
          <div className={purchase || task ? 'hidden' : 'hidden sm:block'}><Logo size={64} showWordmark={false} className="mb-6" /></div>
          <h1
            className={`hero-line font-display text-ink mb-2 ${purchase || task ? 'text-[1.625rem] font-semibold leading-[1.15] sm:text-[2.25rem]' : 'text-dm-hero'}`}
            style={{ '--d': '120ms' }}
          >
            {purchase
              ? pack?.[sentTo ? 'confirm' : 'signup'] || tr(sentTo ? 'Confirm your email to buy this course' : 'Create your account to buy this course')
              : task ? task.title
                : say(
                  <>Save your lesson progress. Try AI Practice for {TRIAL_DAYS} days.</>,
                  <>Speichern Sie Ihren Lernfortschritt. Dazu {TRIAL_DAYS} Tage AI Practice zum Testen.</>,
                  <>احفظ تقدّمك في الدروس. وجرّب AI Practice لمدة {TRIAL_DAYS} أيام.</>,
                )}
          </h1>
          {task && !sentTo && (
            <div className="hero-line text-[0.9375rem] leading-relaxed text-graphite sm:text-base" style={{ '--d': '220ms' }} data-signup-task>
              {task.name && <p className="font-bold text-ink">{task.name}</p>}
              <p className="mt-1">{task.lead}</p>
            </div>
          )}
          {!purchase && !task && (
            <p className="hero-line text-[0.9375rem] leading-relaxed text-graphite sm:text-base mb-4" style={{ '--d': '220ms' }}>
              {say(
                'The account is free. Buy each course separately, only if you want it.',
                'Das Konto ist kostenlos. Jeden Kurs kaufen Sie einzeln, nur wenn Sie ihn möchten.',
                'الحساب مجاني. وتشتري كل دورة على حدة، إن أردتها فقط.',
              )}
            </p>
          )}
          {purchase && (
            <CourseSummaryFrame purchase={sentTo ? null : purchase} now={priceNow} boxed>
              <PurchaseSummary purchase={purchase} confirming={Boolean(sentTo)} />
            </CourseSummaryFrame>
          )}
        </div>

        {/* Form */}
        <Card className="p-5 sm:p-8">
          {placedLevel && (
            <p className="mb-6 rounded-clay border border-rule bg-siegel-wash px-4 py-3 text-sm leading-relaxed text-ink">
              {german ? <>
                Ihr Ergebnis im Einstufungstest, <span className="font-bold">{placedLevel}</span>, wird in Ihrem Konto
                gespeichert, sobald Sie sich zum ersten Mal in diesem Browser anmelden.
              </> : <>
                Your level test result, <span className="font-bold">{placedLevel}</span>, is saved to your
                account the first time you sign in on this browser.
              </>}
            </p>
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

          {knownAddress && (
            <div role="status" className="mb-6 rounded-clay border border-rule bg-siegel-wash px-4 py-3 text-start text-sm leading-relaxed text-ink">
              <p ref={knownHeading} tabIndex={-1} className="font-bold">
                {tr('This address already has an account')}
              </p>
              <p className="mt-1 text-[0.9375rem] font-bold text-siegel-deep break-all" dir="ltr">{knownAddress}</p>
              <p className="mt-2 text-graphite">
                {german
                  ? 'Es wurde keine neue E-Mail verschickt. Melden Sie sich mit Ihrem Passwort an oder setzen Sie ein neues, wenn Sie es vergessen haben.'
                  : <>No new email was sent. Log in with your password, or set a new one if you have forgotten it.</>}
              </p>
              <p className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
                <Link to={authEntryPath('/login', postAuthPath())} state={loginState} className={TEXT_LINK}>
                  {t('auth.login')}
                </Link>
                <Link to="/reset-password" className={TEXT_LINK}>
                  {tr('Reset your password')}
                </Link>
              </p>
            </div>
          )}

          {sentTo ? (
            <div className="text-center">
              <div className="w-14 h-14 mx-auto mb-5 rounded-full bg-siegel-wash flex items-center justify-center">
                <Mail className="w-7 h-7 text-siegel" aria-hidden="true" />
              </div>
              <h2
                ref={inboxHeading}
                tabIndex={-1}
                className="font-display text-[1.5625rem] font-semibold leading-tight tracking-[-0.018em] text-ink mb-3"
              >
                {tr(purchase ? 'Check your inbox to continue your purchase' : 'Check your inbox')}
              </h2>
              <p className="text-graphite mb-1">{tr('We sent the confirmation link to this address:')}</p>
              <p className="text-[0.9375rem] font-bold text-siegel-deep mb-5 break-all" dir="ltr">{sentTo}</p>
              <p className="text-start text-sm leading-relaxed text-graphite mb-6">
                {german ? 'Öffnen Sie die E-Mail mit dem Betreff' : 'Open the email with the subject'}{' '}
                <span className="font-semibold text-ink" translate="no">&ldquo;Confirm your DeutschMeister account&rdquo;</span>{' '}
                {german ? <>
                  und klicken Sie auf den Bestätigungslink. Sehen Sie auch im Spam-Ordner nach. Wenn außerdem eine
                  Willkommens-E-Mail kommt: Nehmen Sie den Link aus der Bestätigungs-E-Mail.
                </> : <>
                  and click the confirmation link in it.
                  Check your spam folder too. If a welcome email arrives as well, use the link in the confirmation email.
                </>}
              </p>

              <EmailCodeForm
                email={sentTo}
                onStart={codeStarted}
                onRefused={() => setCodeHere(false)}
                onConfirmed={codeConfirmed}
                loginTo={authEntryPath('/login', postAuthPath())}
                loginState={loginState}
              />

              {AUTH_CONTINUITY_ENABLED && confirmationDestinationLabel(postAuthPath(), lang) && (
                <p className="mb-4 text-sm text-graphite">{german ? 'Danach' : 'After that'}: {confirmationDestinationLabel(postAuthPath(), lang)}.</p>
              )}
              {task && (
                <p className="mb-6 text-start text-sm leading-relaxed text-graphite">
                  {task.letter ? say(
                    'Open the link in this browser: it brings you back to your text. On another device the text is not there.',
                    'Öffnen Sie den Link in diesem Browser: Er führt Sie zu Ihrem Text zurück. Auf einem anderen Gerät ist der Text nicht da.',
                    'افتح الرابط في هذا المتصفح ليعيدك إلى نصّك. أما على جهاز آخر فلن تجد النص.',
                  ) : say(
                    'Open the link in this browser: it brings you back to your task. On another device, log in there and open the task again.',
                    'Öffnen Sie den Link in diesem Browser: Er führt Sie zu Ihrer Aufgabe zurück. Auf einem anderen Gerät melden Sie sich dort an und öffnen die Aufgabe noch einmal.',
                    'افتح الرابط في هذا المتصفح ليعيدك إلى مهمتك. أما على جهاز آخر فسجّل الدخول هناك وافتح المهمة من جديد.',
                  )}
                </p>
              )}

              {resendState === 'sent' && (
                <p
                  role="status"
                  className="mb-4 flex items-center justify-center gap-2 rounded-clay bg-accent-limette-wash px-4 py-3 text-sm font-semibold text-accent-limette-ink"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  {tr('Sent again. Use the link in the newest email.')}
                </p>
              )}

              {limitReached && (
                <p
                  role="status"
                  className="mb-4 rounded-clay bg-accent-aprikose-wash px-4 py-3 text-start text-sm font-semibold text-accent-aprikose-ink"
                >
                  {german ? <>
                    Im Moment können wir keine weitere Bestätigungs-E-Mail schicken, weil das Limit erreicht ist.
                    Versuchen Sie es später noch einmal und sehen Sie im Spam-Ordner nach der E-Mail, die wir schon
                    geschickt haben.
                  </> : <>
                    The limit for confirmation emails is reached for now, so we cannot send another one. Please try again
                    later, and look in your spam folder for the email we already sent.
                  </>}
                </p>
              )}

              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleResend}
                disabled={cooldown > 0 || resendState === 'sending'}
              >
                {resendState === 'sending' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                {cooldown > 0
                  ? say(`Send it again in ${cooldown} s`, `Noch einmal senden in ${cooldown} s`, `إعادة الإرسال بعد ${cooldown} ث`)
                  : tr('Send it again')}
              </Button>

              {/* Waiting is not a dead end: the first lesson needs no account. Not for
                  somebody who is buying; their next step is the email. */}
              {!purchase && (
                <div className="mt-6 rounded-clay bg-siegel-wash px-4 py-4 text-start" data-while-waiting>
                  <Button to={FIRST_LESSON_HREF} className="w-full">
                    {say('Start lesson 1 while you wait', 'Inzwischen Lektion 1 starten', 'ابدأ الدرس الأول في أثناء الانتظار')}
                  </Button>
                  <p className="mt-2 text-sm leading-relaxed text-graphite">
                    {say(
                      'Your progress is kept in this browser and moves to your account when you log in here.',
                      'Ihr Fortschritt bleibt in diesem Browser und kommt in Ihr Konto, sobald Sie sich hier anmelden.',
                      'يبقى تقدّمك محفوظًا في هذا المتصفح وينتقل إلى حسابك عندما تسجّل الدخول منه.',
                    )}
                  </p>
                </div>
              )}

              <p className="mt-6 text-sm text-graphite">
                {tr('Wrong address?')}{' '}
                <button type="button" onClick={changeAddress} className={`${TEXT_LINK} min-h-11`}>
                  {tr('Use a different email')}
                </button>
              </p>
              <p className="text-sm text-graphite">
                {tr('Signed up with this address before?')}{' '}
                <Link to={authEntryPath('/login', postAuthPath())} state={loginState} className={`${TEXT_LINK} inline-flex min-h-11 items-center`}>
                  {t('auth.login')}
                </Link>
              </p>
              {purchase && <PurchaseNotes purchase={purchase} confirming />}
            </div>
          ) : (
            <>
          <GoogleButton onStart={trackSignupStarted} />
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email */}
            <div>
              <label htmlFor="signup-field-1" className="block text-sm font-bold text-ink mb-2">
                {t('auth.email')}
              </label>
              <div className="relative" dir="ltr">
                <Mail className="absolute start-4 top-1/2 -translate-y-1/2 w-5 h-5 text-graphite" aria-hidden="true" />
                <input
                  id="signup-field-1"
                  name="email"
                  type="email"
                  autoComplete="email"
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
              <label htmlFor="signup-field-2" className="block text-sm font-bold text-ink mb-2">
                {t('auth.password')}
              </label>
              <div className="relative">
                <Lock className="absolute start-4 top-1/2 -translate-y-1/2 w-5 h-5 text-graphite" aria-hidden="true" />
                <input
                  id="signup-field-2"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  className={`${FIELD} pe-12`}
                  placeholder={tr('At least 6 characters')}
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

            {/* No confirm-password field (removed 2026-10-11): the show-password
                toggle above catches typos, and every extra field on the one
                screen between a visitor and an account costs signups. A
                mistyped password is recovered through /reset-password. */}
            {/* Submit — the one primary action on the screen */}
            <Button type="submit" shimmer disabled={loading} size="lg" className="w-full">
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  {tr('Creating account...')}
                </>
              ) : (
                purchase ? tr('Create account and continue') : t('auth.signup')
              )}
            </Button>
          </form>

          {/* Trust line */}
          {/* EN: No credit card required · Cancel anytime */}
          <p className="mt-3 text-center text-xs text-graphite">
            {pack?.pay || tr(purchase ? 'Your account is free. You pay for the course at checkout.' : 'Free account · no credit card · no automatic charge when the trial ends')}
          </p>
          {reviewLevel && (
            <div className="mt-3 border-t border-rule pt-1">
              <SaveCourseButton level={reviewLevel} choice={choice} />
              <CourseQuestions level={reviewLevel} />
            </div>
          )}
          {purchase && <p className="text-center"><RefundLink /></p>}

          {/* Login link */}
          <p className={`${purchase ? 'mt-1' : 'mt-3'} text-center text-graphite`}>
            {t('auth.hasAccount')}{' '}
            <Link to={authEntryPath('/login', postAuthPath())} state={loginState} className={`${TEXT_LINK} inline-flex min-h-11 items-center`}>
              {t('auth.login')}
            </Link>
          </p>
          {purchase && <PurchaseNotes purchase={purchase} />}
            </>
          )}
        </Card>
        {!purchase && <section className="mt-6 text-center" aria-label="Trial allowances">
          {/* Free tier value list */}
          <ul className="hero-line text-start inline-block space-y-1 mb-2" style={{ '--d': '320ms' }}>
            {[
              [`Lesson 1 of ${FREE_LEVEL_LABEL} is free, with or without an account`, `Lektion 1 von ${FREE_LEVEL_LABEL} ist kostenlos, mit und ohne Konto`],
              [`${TRIAL_SPEAKING_SESSIONS} AI speaking sessions of ${PRO_INCLUDED_SESSION_MINUTES} minutes during the trial`, `${TRIAL_SPEAKING_SESSIONS} KI-Gespräche von ${PRO_INCLUDED_SESSION_MINUTES} Minuten in der Testzeit`],
              [`${TRIAL_DAILY_LIMIT} Sentence X-Ray analyses per day during the trial`, `${TRIAL_DAILY_LIMIT} Satzanalysen (Sentence X-Ray) pro Tag in der Testzeit`],
              [`${TRIAL_WRITING_EVALUATIONS} AI writing evaluations during the trial`, `${TRIAL_WRITING_EVALUATIONS} KI-Bewertungen von Texten in der Testzeit`],
            ].map(([en, de]) => say(en, de)).map((item) => (
              <li key={item} className="flex items-center gap-2 text-sm text-graphite">
                <Check className="w-4 h-4 text-siegel flex-shrink-0" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
          {/* The free first stop is the guided course (offers.js FREE_COURSE_HREF),
              not the grammar library: lesson 1 is where the save-progress ask
              brings a hesitant visitor back here. tests/free-door.test.mjs. */}
          <p className="hero-line mt-3 text-sm text-graphite" style={{ '--d': '380ms' }}>
            {german ? 'Möchten Sie sich erst umsehen?' : 'Want to look around first?'}{' '}
            <Link to={FREE_COURSE_HREF} className={TEXT_LINK}>{german
              ? <>Kurs {FREE_LEVEL_LABEL} ohne Konto beginnen.</>
              : <>Start the {FREE_LEVEL_LABEL} course without an account.</>}</Link>
          </p>
        </section>}
      </motion.div>
      {(!purchase || purchase.levels?.length === 1) && <AccountPreview level={purchase?.levels[0]} />}
    </div>
  );
};

export default SignupPage;
