import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, ArrowRight, AlertCircle } from 'lucide-react';
import { useSubscription } from '../contexts/SubscriptionContext';
import { A1UpgradeLink } from '../components/A1Checkout.jsx';
import PracticeAllowance from '../components/course/PracticeAllowance.jsx';
import SEO from '../components/SEO';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import ReportProblemLink from '../components/ReportProblemLink.jsx';
import confettiBurst from '../lib/confetti.js';
import { consumeCheckoutSuccess } from '../lib/funnelTracking';
import { forgetOpenPurchase } from '../lib/openPurchase.js';
import { courseHomeFor } from '../lib/courseEntry.js';
import { sayIn, uiLanguage } from '../lib/uiLanguage.js';
import { ALL_LEVELS, COURSE_PRO_DAYS, courseForProduct, isProductOnSale, ownedPurchases, ownsProduct, productKeyForLevel } from '../data/pricing.js';
import { levelToSlug } from '../data/courseContents.js';
import { checkoutEntitlementConfirmed, checkoutProductKey, hasRecurringBilling, isRecurringProduct } from '../lib/checkoutAccess.js';
import { safeGetJSON, safeRemove } from '../utils/safeStorage';

// "Your ticket is valid" — the confirmation after a checkout (v4 "Die Linie",
// docs/redesign-2026-10/). The Lemon Squeezy redirect and the overlay's
// Checkout.Success both land here. It answers the three questions a new buyer
// has, in order: did it work, what do I have now (and until when), and where
// do I start. It never celebrates before the webhook has recorded the purchase.
//
// The AI Practice window's end is the purchase row's `access_until`. Every course
// order stores one (netlify/functions/lemonsqueezy-webhook.mjs
// handleCourseOrder keeps the original deadline even while a subscription
// covers AI Practice), so a missing date no longer means "already subscribed". The AI Practice
// line is chosen from the account's live recurring plan instead (proLineFor).

// A plan that renews by itself: a Lemon Squeezy subscription row (not a course
// row) that is active or on trial, not set to cancel, and inside its period.
export const renewingPlan = (subscription, now = Date.now()) => Boolean(
  hasRecurringBilling(subscription, now)
  && subscription.plan_type !== 'course'
  && ['active', 'on_trial'].includes(subscription.status)
  && !subscription.cancel_at_period_end
  && Date.parse(subscription.subscription_end) > now
);

/**
 * The AI Practice line on a course ticket (ACC-08). A renewing plan already covers the
 * AI tools. "You are never charged again" is said only to a buyer with no
 * recurring billing at all: a live subscriber was told it, and a failing or
 * paused plan can still charge. The course itself never renews.
 *
 * @param {{ proUntil: string|null, renewing: boolean, recurringBilling: boolean }} state
 */
export const proLineFor = ({ proUntil, renewing, recurringBilling }, language = typeof document === 'undefined' ? 'en' : uiLanguage(document.documentElement.lang)) => {
  if (language === 'ar') {
    if (renewing) return 'اشتراكك في التدريب الذكي يشمل هذه الأدوات ويستمرّ بالتجدّد كالمعتاد.';
    const windowText = proUntil ? `تتوفّر المحادثة وتصحيح الكتابة وتحليل الجمل حتى ${proUntil}.` : 'تتوفّر الأدوات خلال مدة التدريب الذكي المشمولة.';
    return windowText + (recurringBilling ? ' الدورة نفسها لا تتجدّد.' : ' بعدها تعود لحدود الاستخدام المجاني بلا رسوم تلقائية.');
  }
  if (language === 'de') {
    if (renewing) return 'Ihr bestehendes KI-Abonnement deckt das Training ab und verlängert sich wie bisher.';
    const windowText = proUntil ? `Gespräche, Textkorrekturen und Satzanalysen sind bis zum ${proUntil} enthalten.` : 'Die Werkzeuge stehen im enthaltenen KI-Zeitraum zur Verfügung.';
    return windowText + (recurringBilling ? ' Der Kurs selbst verlängert sich nicht.' : ' Danach gelten die kostenlosen Kontingente ohne weitere Abbuchung.');
  }
  if (renewing) return 'Your AI Practice subscription already covers the AI tools and keeps renewing as before.';
  const open = proUntil
    ? `AI speaking, writing feedback and Sentence X-Ray are open until ${proUntil}.`
    : 'AI speaking, writing feedback and Sentence X-Ray are available during the included AI Practice window. Each course is a separate one-time purchase.';
  return recurringBilling
    ? `${open} The course itself never renews.`
    : `${open} After that AI Practice returns to the free allowance — you are never charged again.`;
};

/**
 * The heading of a confirmed purchase: what is open now, by name. A bundle
 * covers several levels, so it names none of them.
 */
export const openHeading = ({ course, telc }) => {
  if (telc) return 'Your telc B1 plan is open.';
  if (!course) return 'Welcome to AI Practice.';
  if (!course.levels.length) return `Your ${course.code} is open.`;
  return course.levels.length === 1 ? `Your ${course.code} course is open.` : 'Your courses are open.';
};

const formatDate = (iso, lang) => {
  try {
    return new Date(iso).toLocaleDateString(lang === 'en' ? 'en-GB' : lang, { day: 'numeric', month: 'long', year: 'numeric' });
  } catch {
    return null;
  }
};

const SubscriptionSuccessPage = () => {
  const navigate = useNavigate();
  const { refreshSubscription, verifySubscription, hasActiveSubscription, hasLevelAccess, hasFullCourse,
    accountVerified, billingVerified, courseSeat, loading: accessLoading, purchases, subscription } = useSubscription();
  const [polling, setPolling] = useState(true);
  const [skipped, setSkipped] = useState(false);
  const [pendingProduct] = useState(() => checkoutProductKey(safeGetJSON('dm_checkout_pending', null, { session: true })?.plan));
  const celebratedRef = useRef(false);
  // verify-subscription replays a missed subscription event; it cannot recover
  // a course order, so a course purchase keeps the plain refresh (ACC-10).
  const canRecover = !pendingProduct || isRecurringProduct(pendingProduct);

  // A redirect may lack the session marker, for example after a reload.
  // Access from an older plan or a course's AI window is not a new sale.
  const RECENT_MS = 30 * 60 * 1000;
  const now = Date.now();
  const recent = (at) => {
    const age = now - Date.parse(at);
    return age >= 0 && age < RECENT_MS;
  };
  const expectedCourse = pendingProduct && !isRecurringProduct(pendingProduct);
  const justBought = ownedPurchases(purchases)
    .filter((p) => (!pendingProduct || p.product_key === pendingProduct)
      && (courseForProduct(p.product_key) || p.product_key === 'telc_b1_komplett')
      && recent(p.created_at))
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))[0];
  const newPlan = !expectedCourse && Boolean(
    subscription?.status === 'active' && typeof subscription.lemonsqueezy_subscription_id === 'string'
    && subscription.lemonsqueezy_subscription_id.trim()
    && isRecurringProduct(subscription.plan_type)
    && (!pendingProduct || subscription.plan_type === pendingProduct)
    && recent(subscription.subscription_start) && hasActiveSubscription()
  );
  // A matching older order or bundle proves access, not a new payment.
  const ticketKey = expectedCourse ? pendingProduct : pendingProduct ? null : justBought?.product_key;
  const courseBought = ticketKey ? courseForProduct(ticketKey) : null;
  const telcBought = ticketKey === 'telc_b1_komplett';
  const firstLevel = courseBought ? courseBought.levels[0] : null;
  const lang = uiLanguage(typeof document === 'undefined' ? 'en' : document.documentElement.lang);
  const say = sayIn(lang);
  const proUntil = justBought?.access_until ? formatDate(justBought.access_until, lang) : null;
  const proLine = proLineFor({ proUntil, renewing: renewingPlan(subscription), recurringBilling: hasRecurringBilling(subscription) });

  // Derive verification from context state on every render (a [] effect kept
  // reading the mount-time `subscription = null` and every payer fell through
  // to the "may take a moment" branch).
  const verified = pendingProduct
    ? checkoutEntitlementConfirmed(pendingProduct, { isSubscribed: newPlan, purchases })
    : newPlan || Boolean(justBought);
  const previousAccess = Boolean(verified && expectedCourse && !justBought);
  // The polling loop below reads this between refreshes, so it stops the
  // moment access lands instead of re-reading three tables five times (ACC-11).
  const verifiedRef = useRef(verified);
  verifiedRef.current = verified;

  // Where the first lesson is: the level's guided course when it has one
  // (A1.1–A2.2), else its level page. courseHomeFor falls back to the free
  // course, so a missing entitlement can never send a buyer to a lock.
  const courseHome = firstLevel ? courseHomeFor({ level: firstLevel, hasLevelAccess }) : null;
  const editionHome = /^course_(a2|b[12])_[12]$/.test(courseBought?.key) && firstLevel
    ? '/course/edition?level=' + firstLevel : null;
  const startHref = editionHome || courseBought?.home || (courseBought
    ? (courseHome === `/course/${firstLevel}` ? courseHome : `/level/${firstLevel}`)
    : telcBought ? '/telc-b1-kurs' : '/dashboard');
  const code = firstLevel?.toUpperCase();
  const openLabel = code ? say(`Open ${code}`, `${code} öffnen`, `افتح ${code}`)
    : courseBought ? say('Open the exam plan', 'Prüfungsplan öffnen', 'افتح خطة الامتحان')
    : telcBought ? say('Open the plan', 'Plan öffnen', 'افتح الخطة')
    : say('Start learning', 'Jetzt lernen', 'ابدأ التعلّم');
  const destination = lang === 'ar' ? startHref + (startHref.includes('?') ? '&' : '?') + 'ui=ar' : startHref;
  // A bundle stays on the chooser. The receipt hands off a level, never a
  // progress record, and only after this account's purchase is confirmed.
  const single = courseBought?.levels.length === 1;
  const openLesson = single && verified && !previousAccess && justBought?.status === 'active'
    && accountVerified === true && billingVerified === true && !accessLoading && !courseSeat
    && startHref === '/course/' + firstLevel && hasFullCourse(firstLevel);
  const days = courseBought?.proDays || COURSE_PRO_DAYS;
  const nextKey = productKeyForLevel('a1.2');
  const showNext = !skipped && verified && !previousAccess && !accessLoading && !courseSeat
    && accountVerified === true && billingVerified === true
    && justBought?.product_key === productKeyForLevel('a1.1') && justBought.status === 'active'
    && hasFullCourse('a1.1') && !hasFullCourse('a1.2') && !ownsProduct(nextKey, purchases) && isProductOnSale(nextKey);

  useEffect(() => {
    if (verified) setPolling(false);
  }, [verified]);

  // The earned moment (playbook §0: pass = celebrate). Fires exactly once, the
  // first time the purchase is confirmed. The not-yet-activated branch stays
  // calm: no confetti until the win is real.
  useEffect(() => {
    if (!verified || celebratedRef.current) return;
    celebratedRef.current = true;
    if (previousAccess) {
      // Drop only this checkout marker. Do not count an older order as a sale.
      if (safeGetJSON('dm_checkout_pending', null, { session: true })?.plan === pendingProduct) {
        safeRemove('dm_checkout_pending', { session: true });
      }
      return;
    }
    // A checkout opened on a static page (/pricing/, /courses/) armed the
    // dm_checkout_pending flag there; this is the first place the app sees it
    // finish. Consumed once, so a reload never counts a second completion.
    consumeCheckoutSuccess();
    confettiBurst();
  }, [verified, previousAccess, pendingProduct]);

  useEffect(() => {
    let cancelled = false;

    const confirmPurchase = async () => {
      // Poll while the Lemon Squeezy webhook lands. `subscription`/`purchases`
      // updating flips `verified` above, which ends the polling state and,
      // through verifiedRef, the loop itself.
      const maxAttempts = 5;
      const delayMs = 3000;

      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        if (cancelled || verifiedRef.current) return;
        await refreshSubscription();
        if (cancelled || verifiedRef.current) return;
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }

      // Still nothing: a subscription webhook that failed once is recoverable
      // here, before the buyer is told to email us (ACC-10).
      if (!cancelled && !verifiedRef.current && canRecover) await verifySubscription();
      if (!cancelled) setPolling(false);
    };

    confirmPurchase();

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // "Check again": the same recovery, then a fresh read.
  const checkAgain = async () => {
    setPolling(true);
    try {
      if (canRecover) await verifySubscription();
      await refreshSubscription();
    } finally {
      setPolling(false);
    }
  };

  // The provider sends people here after a payment. It may still be on its way
  // to us, so the start page must not offer to pay for it again.
  useEffect(() => { forgetOpenPurchase(); }, []);

  const loading = polling && !verified;
  const heading = openHeading({ course: courseBought, telc: telcBought });
  const seoTitle = !verified ? 'Confirming your payment' : previousAccess ? 'Course access' :
    heading.replace(/\.$/, '');
  const stopIndex = firstLevel ? ALL_LEVELS.indexOf(firstLevel) : -1;

  return (
    <div className="min-h-screen bg-nacht px-4 pb-16 pt-24 font-body text-nacht-text sm:pb-20 sm:pt-28" data-ground="nacht">
      <SEO title={seoTitle} description="Your DeutschMeister purchase." path="/subscription/success" noindex />
      <div className="mx-auto w-full max-w-2xl">
        {loading ? (
          <Card className="p-6 text-center sm:p-8">
            <Loader2 className="mx-auto mb-4 h-14 w-14 animate-spin text-ink" aria-hidden="true" />
            <h1 className="font-sign text-[1.75rem] font-extrabold leading-tight text-ink [font-stretch:82%]">
              {say('Confirming your payment…', 'Ihre Zahlung wird geprüft …', 'جارٍ التحقق من دفعتك…')}
            </h1>
            <p className="mt-2 text-graphite">{say('This usually takes a few seconds. Please keep this page open.', 'Bitte lassen Sie diese Seite kurz geöffnet.', 'عادةً يستغرق التحقق بضع ثوانٍ. أبقِ هذه الصفحة مفتوحة.')}</p>
          </Card>
        ) : previousAccess ? (
          <Card className="p-6 sm:p-8">
            <p className="text-sm font-bold text-siegel-deep">{say('Already in your account', 'Bereits im Konto', 'موجودة في حسابك مسبقًا')}</p>
            <h1 className="mt-2 font-display text-3xl font-bold text-ink">{courseBought?.name || 'telc B1'}</h1>
            <p className="mt-4 text-graphite">
              {say(
                'You already have access. This does not confirm a new payment. If you see an unexpected charge, contact support before paying again.',
                'Sie haben bereits Zugriff. Eine neue Zahlung wurde nicht bestätigt. Bei einer unerwarteten Belastung kontaktieren Sie bitte den Support, bevor Sie erneut zahlen.',
                'الدورة متاحة لك مسبقًا. هذا لا يؤكّد دفعة جديدة. إذا ظهر خصم غير متوقّع، تواصل مع الدعم قبل أن تدفع مجددًا.'
              )}
            </p>
            <div className="mt-6 flex flex-col items-start gap-4">
              <Button to={destination}>{openLabel}<ArrowRight size={18} aria-hidden="true" /></Button>
              <ReportProblemLink topic="payment" newTab />
            </div>
          </Card>
        ) : verified ? (
          <>
            <p className="text-[0.8125rem] font-extrabold text-siegel-deep">
              {say('Payment confirmed', 'Zahlung bestätigt', 'تم تأكيد الدفع')}
            </p>
            <h1 className="mt-3 font-sign text-[clamp(2.25rem,8vw,3.5rem)] font-extrabold leading-[0.95] [font-stretch:78%]">
              {single ? say(heading, `Willkommen in ${code}!`, `أهلًا بك في ${code}!`)
                : courseBought?.levels.length ? say(heading, 'Ihre Kurse sind bereit.', 'دوراتك جاهزة الآن.') : heading}
            </h1>
            {/* An already-started course may have a saved place, even on a new purchase. */}
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <Button variant="linie" size="lg" to={destination} state={openLesson ? { openPurchasedLesson: firstLevel } : undefined}>
                {openLesson ? say(`Start or continue ${code}`, `${code} starten oder fortsetzen`, `ابدأ أو تابع ${code}`) : openLabel}<ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Button>
              <p className="min-w-0 flex-[1_1_15rem] text-sm text-nacht-muted">{say(
                'Your place is saved after every finished step, on any device you sign in on.',
                'Nach jedem abgeschlossenen Schritt wird Ihr Stand in Ihrem Konto gespeichert.',
                'بنحفظ تقدّمك بعد كل خطوة بتكمّلها، وبتقدر ترجع إلها من أي جهاز بنفس الحساب.'
              )}</p>
            </div>

            {courseBought && courseBought.levels.length > 0 && courseBought.key !== 'a1_launch_upgrade' &&
              <PracticeAllowance lang={lang} />}

            {/* The ticket: what was bought, what it carries, until when. */}
            <div className="mt-8 grid overflow-hidden rounded-xl border border-rule bg-white text-ink sm:grid-cols-[11rem_1fr]">
              <div className="flex flex-col justify-between gap-4 bg-linie p-6 text-linie-ink sm:border-r-[3px] sm:border-dashed sm:border-linie-ink/30">
                <p className="text-[0.8125rem] font-extrabold">
                  {courseBought || telcBought ? say('One-time purchase', 'Einmalkauf', 'دفعة واحدة') : 'AI Practice'}
                </p>
                <p className="font-sign text-[2.75rem] font-extrabold leading-none [font-stretch:75%] [overflow-wrap:anywhere]">
                  {courseBought ? courseBought.code : telcBought ? 'telc B1' : 'AI Practice'}
                </p>
                {stopIndex >= 0 && (
                  <p className="text-[0.8125rem] font-bold">{say(`Stop ${stopIndex + 1} of ${ALL_LEVELS.length}`, `Stufe ${stopIndex + 1} von ${ALL_LEVELS.length}`, `المستوى ${stopIndex + 1} من ${ALL_LEVELS.length}`)}</p>
                )}
              </div>
              <div className="p-6">
                <ul className="space-y-3 text-[0.9375rem] leading-relaxed">
                  {courseBought && (
                    <li>
                      <strong>{single ? say(`${courseBought.name}, yours to keep`, `${courseBought.nameDe || courseBought.name} bleibt in Ihrem Konto`, `دورة ${code} تبقى في حسابك`) : say(
                        `${courseBought.name}, yours to keep${courseBought.allExamPacks ? ' — courses and exam packs as released' : ''}`,
                        `${courseBought.nameDe || courseBought.name} bleibt in Ihrem Konto`,
                        `تحتفظ بحزمة ${courseBought.code} في حسابك`
                      )}</strong>
                      <span className="block text-graphite">{courseBought.key === 'a1_exam_pack' ? 'Your A1 exam plan, short practice test and practice tasks — no expiry, nothing renews.' : courseBought.allExamPacks ? 'A1.1, A1.2 and the A1 Exam Pack are ready. Everything else is coming next, included when released.' : say('The guided course and its practice material stay in your account. Nothing renews.', 'Sie behalten den Kurs und die Übungen ohne automatische Verlängerung.', 'تحتفظ بالدروس والتمارين دون تجديد تلقائي للدورة.')}</span>
                    </li>
                  )}
                  {telcBought && (
                    <li>
                      <strong>Your 4-week telc B1 plan</strong>
                      <span className="block text-graphite">A few short activities a day, in the order that leads to the exam. The course area stays yours.</span>
                    </li>
                  )}
                  {courseBought?.key === 'a1_launch_upgrade' ? (
                    <li><strong>{say('Your AI Practice window stays unchanged.', 'Ihre KI-Laufzeit bleibt gleich.', 'مدّة تدريبك بالذكاء الاصطناعي بتضلّ زي ما هي.')}</strong></li>
                  ) : (courseBought || telcBought) && (
                    <li>
                      <strong>{say(`${days} days of AI Practice on board`, `${days} Tage KI-Training inklusive`, `${days} يومًا من التدريب الذكي`)}</strong>
                      <span className="block text-graphite">{proLine}</span>
                    </li>
                  )}
                  {!courseBought && !telcBought && (
                    <li>
                      <strong>Your AI Practice tools</strong>
                      <span className="block text-graphite">Your subscription is active. Cancel anytime in the billing portal.</span>
                    </li>
                  )}
                  <li>
                    <strong>{say('A receipt by email', 'Rechnung per E-Mail', 'فاتورتك عبر البريد الإلكتروني')}</strong>
                    <span className="block text-graphite">{say('Lemon Squeezy, our payment provider, sends the invoice to the address you paid with.', 'Lemon Squeezy sendet die Rechnung an die beim Kauf verwendete E-Mail-Adresse.', 'ترسل لك بوابة الدفع Lemon Squeezy الفاتورة إلى البريد المستخدم عند الدفع.')}</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="mt-5 flex flex-col items-start gap-4">
              {/* On nacht the link takes the line's colour (siegel teal is ~3:1 here). */}
              <span className="[&_a]:!text-siegel-deep [&_a:hover]:!text-siegel">
                <ReportProblemLink topic="payment" />
              </span>
              {showNext && <aside data-next-after-purchase className="w-full border-t border-rule pt-4 text-sm" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
                <p className="text-nacht-muted">{say(
                  'Curious about A1.2? It’s a separate course you can explore later.',
                  'Was kommt in A1.2? Diesen separaten Kurs können Sie sich auch später ansehen.',
                  'حابّ تعرف شو بتتعلّم في A1.2؟ هاي دورة منفصلة، وبتقدر تشوفها لاحقًا.'
                )}</p>
                <A1UpgradeLink />
                <div className="flex flex-wrap gap-x-6">
                  <a href={(lang === 'ar' ? '/ar' : '') + '/courses/' + levelToSlug('a1.2') + '/'}
                    className="inline-flex min-h-11 items-center font-bold text-siegel-deep underline underline-offset-4">
                    {say('Explore A1.2', 'A1.2 ansehen', 'شوف تفاصيل A1.2')}
                  </a>
                  <button type="button" className="min-h-11 font-bold text-graphite hover:underline" onClick={() => setSkipped(true)}>
                    {say('Skip', 'Überspringen', 'تخطَّ')}
                  </button>
                </div>
              </aside>}
            </div>
          </>
        ) : (
          <Card className="p-6 text-center sm:p-8">
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-accent-aprikose-wash">
              <AlertCircle className="h-12 w-12 text-accent-aprikose-ink" aria-hidden="true" />
            </div>

            <h1 className="mb-4 font-sign text-[1.75rem] font-extrabold leading-tight text-ink [font-stretch:82%]">
              {say('Payment not yet confirmed', 'Zahlung noch nicht bestätigt', 'لم تتأكد الدفعة بعد')}
            </h1>
            <p className="mb-4 text-[0.9375rem] leading-relaxed text-graphite sm:text-base" role="status">
              {say('We could not verify this purchase yet. If you paid, please do not pay again.', 'Der Kauf konnte noch nicht bestätigt werden. Falls Sie bereits gezahlt haben, zahlen Sie bitte nicht erneut.', 'لم نتمكن من تأكيد الشراء بعد. إذا دفعت بالفعل، فلا تدفع مرة أخرى.')}
            </p>
            <p className="mb-6 text-sm text-graphite">
              {say('Wait a minute, then check again. If you have a receipt and access is still missing, contact support with your order number.',
                'Warten Sie eine Minute und prüfen Sie erneut. Falls Sie eine Rechnung haben und der Zugang fehlt, senden Sie dem Support Ihre Bestellnummer.',
                'انتظر دقيقة ثم تحقّق مجددًا. إذا وصلتك الفاتورة وما زالت الدورة مغلقة، تواصل مع الدعم واذكر رقم الطلب.')}
            </p>

            <div className="flex flex-col items-center gap-3">
              <Button size="lg" onClick={checkAgain}>
                {say('Check again', 'Erneut prüfen', 'تحقّق مجددًا')}
              </Button>
              <button type="button" onClick={() => navigate('/dashboard')} className="inline-flex min-h-11 items-center text-sm font-bold text-siegel hover:underline">
                {say('Go to Dashboard', 'Zur Lernübersicht', 'العودة إلى لوحة التحكم')}
              </button>
              <ReportProblemLink topic="payment" />
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};

export default SubscriptionSuccessPage;
