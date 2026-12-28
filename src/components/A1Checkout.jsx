import { useEffect, useRef, useState } from 'react';
import { supabase } from '../utils/supabase';
import { useAuth } from '../contexts/AuthContext';
import { a1Offer, a1Terms } from '../lib/a1Offer.js';
import { clearBuyIntent } from '../lib/buyIntent.js';
import { isLaunchActive } from '../data/pricing.js';
import { CourseReviewStyle } from './CheckoutChoice.jsx';
import { usePriceNow } from './CoursePrice.jsx';
import useUiText from '../hooks/useUiText.js';
import SEO from './SEO';
import Card from './ui/Card.jsx';
import Button from './ui/Button.jsx';
import ReportProblemLink from './ReportProblemLink.jsx';

function useQuote(userId, lang, enabled, attempt) {
  const [offer, setOffer] = useState(null);
  useEffect(() => {
    if (!enabled) { setOffer(null); return; }
    const controller = new AbortController();
    const update = value => {
      if (!controller.signal.aborted) setOffer({ ...value, userId, attempt });
    };
    a1Offer(supabase, lang, { userId, signal: controller.signal }).then(update, () => update({ available: false }));
    return () => controller.abort();
  }, [enabled, userId, lang, attempt]);
  return enabled && offer && offer.userId === userId && offer.attempt === attempt ? offer : null;
}

// Visible only after a confirmed purchase, and only if the existing payment
// is eligible for credit. Declining it never changes the original course.
export function A1UpgradeLink() {
  const { user } = useAuth();
  const userId = user?.id;
  const { lang, say } = useUiText();
  const active = isLaunchActive(usePriceNow());
  const offer = useQuote(userId, lang, Boolean(userId && active), 0);
  if (!offer?.available || offer.kind !== 'upgrade') return null;
  const terms = a1Terms(lang);
  return (
    <a className="flex min-h-11 items-center gap-2 text-siegel-deep font-bold underline underline-offset-4"
      href={'/subscription?buy=a1_launch_pair' + (lang === 'ar' ? '&ui=ar' : '')} data-a1-upgrade>
      {say('Review the A1.2 upgrade', 'Erweiterung um A1.2 prüfen', 'راجع خيار إضافة A1.2')}
      <bdi dir="ltr">{terms.upgrade}</bdi>
    </a>
  );
}

export default function A1Checkout({ userId, verified, seat, busy, pending, acquired, onReady, refresh }) {
  const { lang, say } = useUiText();
  const ar = lang === 'ar';
  const base = ar ? '/ar' : '';
  const terms = a1Terms(lang);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState('');
  const request = useRef(null);
  const active = isLaunchActive(usePriceNow());
  const enabled = Boolean(userId && verified && !seat && active && !acquired && !pending);
  const offer = useQuote(userId, lang, enabled, attempt);
  const upgrade = offer?.kind === 'upgrade';
  const amount = upgrade ? terms.upgrade : terms.pair;
  const title = say('Review your order', 'Bestellung prüfen', 'راجع طلبك');
  const review = say('Review the price again', 'Preis erneut prüfen', 'راجع السعر من جديد');
  const waiting = say('Checking your account…', 'Ihr Konto wird geprüft…', 'عم نتحقّق من حسابك…');
  const access = seat || acquired || offer?.reason === 'owned';
  const linkStyle = 'inline-flex min-h-11 items-center text-siegel-deep font-semibold underline underline-offset-4';
  useEffect(() => {
    if (userId) clearBuyIntent();
    return () => request.current?.abort();
  }, [userId]);
  async function pay() {
    if (!enabled || !offer?.available || busy || request.current || status) return;
    const controller = new AbortController();
    request.current = controller;
    setStatus('opening');
    try {
      const confirmed = await a1Offer(supabase, lang, { userId, checkout: offer.kind, signal: controller.signal });
      if (controller.signal.aborted) return;
      if (!confirmed.available || !confirmed.url) throw new Error('Review required');
      onReady(confirmed.productKey, confirmed.price, confirmed.url, upgrade ? 'a1.2' : 'a1.1');
      setStatus('');
    } catch {
      if (!controller.signal.aborted) setStatus('error');
    } finally {
      request.current = null;
    }
  }
  const retry = () => {
    setStatus('');
    setAttempt(a => a + 1);
    if (!verified) refresh();
  };
  return (
    <div data-course-review="a1" dir={ar ? 'rtl' : 'ltr'} className="min-h-screen bg-paper px-4 pt-24 pb-16 text-start text-ink">
      <SEO title={title} description={title} path="/subscription" noindex />
      <CourseReviewStyle />
      <Card className="mx-auto mt-4 max-w-3xl overflow-hidden sm:mt-10">
        <div className="grid items-stretch sm:grid-cols-[34%_1fr]">
          <div className="relative hidden bg-paper-sunk sm:block">
            <img className={'absolute inset-0 h-full w-full object-cover ' + (upgrade ? 'object-[77%_center]' : 'object-[16%_center]')} alt=""
              src={upgrade ? '/bremen/art/registration-1168.webp' : '/bremen/art/reception-1168.webp'} />
          </div>
          <div className="space-y-4 p-5 sm:p-8">
            <p className="text-sm font-bold text-siegel-deep" dir="ltr" lang="de">DeutschMeister · A1</p>
            <h1 className="text-2xl sm:text-3xl">{title}</h1>
            {pending ? <div role="status" className="space-y-3">
              <p>{say('Waiting for payment confirmation. If you have paid, please wait here or check your courses.', 'Wir warten auf die Zahlungsbestätigung. Falls Sie bezahlt haben, prüfen Sie Ihre Kurse.', 'بانتظار تأكيد الدفع. إذا دفعت، استنّى هون أو راجع دوراتك.')}</p>
              <ReportProblemLink topic="payment" />
            </div> : access ? <p role="status">{say('Your course is available. Open your courses to continue.', 'Ihr Kurs ist verfügbar. Öffnen Sie jetzt Ihre Kurse.', 'دورتك متاحة. افتح دوراتك لتكمّل.')}</p>
              : !active || offer?.reason === 'expired' ? <p role="status">{say('This offer has ended.', 'Dieses Angebot ist beendet.', 'انتهى هالعرض.')}</p>
                : !verified && !busy || status === 'error' || offer && !offer.available ? <div role="status" className="space-y-3">
                  <p>{say('This offer could not be confirmed for your account. No payment page was opened.', 'Das Angebot konnte nicht bestätigt werden. Es wurde keine Zahlungsseite geöffnet.', 'ما قدرنا نأكّد هالعرض لحسابك. ما فتحنا صفحة الدفع.')}</p>
                  <Button disabled={busy} onClick={retry}>{review}</Button>
                </div> : !offer ? <p role="status">{waiting}</p> : <>
                  <h2 className="text-xl" data-a1-product={offer.kind}>{upgrade
                    ? say('Add A1.2 to your courses', 'A1.2 hinzufügen', 'أضف A1.2 لدوراتك')
                    : say('Both German courses', 'Beide Deutschkurse', 'باقة الألمانية')} {!upgrade && <bdi dir="ltr">A1.1 + A1.2</bdi>}</h2>
                  <dl className="space-y-2 border-y border-rule py-4 text-sm">
                    <div className="flex items-center justify-between gap-3"><dt>{say('Both courses separately', 'Beide Kurse einzeln', 'سعر الدورتين بشكل منفصل')}</dt><dd>{terms.separate}</dd></div>
                    <div className="flex items-center justify-between gap-3"><dt>{say('Bundle price', 'Paketpreis', 'سعر الباقة')}</dt><dd>{terms.pair}</dd></div>
                    {upgrade && <div className="flex items-center justify-between gap-3"><dt>{say('Already paid for A1.1', 'Für A1.1 bereits bezahlt', 'دفعت مسبقًا لـ A1.1')}</dt><dd dir="ltr">− {terms.credit}</dd></div>}
                    <div className="flex items-center justify-between gap-3 pt-2"><dt className="font-bold">{say('Due now, VAT included', 'Heute fällig inkl. MwSt.', 'المطلوب اليوم شامل الضريبة')}</dt><dd data-a1-total className="text-2xl font-extrabold text-siegel-deep">{amount}</dd></div>
                  </dl>
                  <p className="text-sm leading-relaxed">{say('Save ', 'Sie sparen ', 'بتوفّر ')}<strong>{terms.saving}</strong>
                    {say(' in total. One payment, no renewal or additional discounts.', ' insgesamt. Einmalig, ohne Verlängerung oder weitere Rabatte.', ' بالمجموع. دفعة واحدة، بدون تجديد أو خصومات إضافية.')}</p>
                  <p className="text-sm leading-relaxed">{upgrade
                    ? say('Keep A1.2. Your existing AI Practice period stays unchanged.', 'A1.2 bleibt dauerhaft. Die KI-Laufzeit bleibt gleich.', 'دورة A1.2 بتضلّ إلك. مدة تدريبك بالذكاء الاصطناعي بتضلّ زي ما هي.')
                    : say('Keep both courses. One ' + terms.days + '-day AI Practice window with usage limits.', 'Beide Kurse bleiben. Einmal ' + terms.days + ' Tage KI-Übungen mit Nutzungslimits.', 'بتحتفظ بالدورتين. معك فترة تدريب واحدة بالذكاء الاصطناعي مدتها ' + terms.days + ' يوم بحدود استخدام.')}</p>
                  <p className="text-xs leading-relaxed text-graphite">{say('Until ', 'Bis ', 'لغاية ')}{terms.date}{say(' inclusive, Berlin time.', ' einschließlich, Berliner Zeit.', ' شامل، بتوقيت برلين.')}</p>
                  <Button onClick={pay} disabled={busy || Boolean(status)} className="w-full" data-a1-payment>
                    {status === 'opening' ? waiting : say('Continue to payment · ', 'Weiter zur Zahlung · ', 'تابع للدفع · ') + amount}
                  </Button>
                  <p className="text-xs text-graphite">{say('Check the total on Lemon Squeezy before paying.', 'Prüfen Sie die Summe bei Lemon Squeezy vor der Zahlung.', 'تأكّد من المبلغ على صفحة Lemon Squeezy قبل الدفع.')}</p>
                </>}
            <nav className="flex flex-wrap gap-x-5 text-sm">
              <a className={linkStyle} href="/dashboard">{say('My courses', 'Meine Kurse', 'دوراتي')}</a>
              {!pending && !access && <a className={linkStyle} href={base + '/courses/'}>
                {say('Browse other options', 'Andere Angebote ansehen', 'شوف الخيارات الثانية')}
              </a>}
            </nav>
          </div>
        </div>
      </Card>
    </div>
  );
}
