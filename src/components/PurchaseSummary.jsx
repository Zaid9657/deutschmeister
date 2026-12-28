import { useLocation, useNavigate } from 'react-router-dom';
import { nextPath, returnPath } from '../lib/loginReturn.js';
import { clearBuyIntent } from '../lib/buyIntent.js';
import { packWords, purchaseContents, purchaseName, purchasePrice } from '../lib/purchaseContents.js';
import { LEVEL_COURSES, PRICE_TAX_NOTE, PRICE_TAX_NOTE_AR, PRICE_TAX_NOTE_DE } from '../data/pricing.js';
import { COURSE_PAYMENT_REASSURANCE, COURSE_PAYMENT_REASSURANCE_AR, COURSE_PAYMENT_REASSURANCE_DE } from '../data/marketing.js';
import useUiText from '../hooks/useUiText.js';
import { usePriceNow } from './CoursePrice.jsx';

const QUIET = 'text-siegel underline underline-offset-4 hover:text-siegel-deep';

/**
 * What the buyer chose, above the form: name, price, what is in it, and the
 * three steps. Short on purpose, so that the first field of the form is on the
 * first screen of a phone; everything else is PurchaseNotes, under the button.
 */
export default function PurchaseSummary({ purchase, confirming = false, loggingIn = false }) {
  const { lang, say } = useUiText();
  const now = usePriceNow();
  // A learner who logs in already has an account: only the buying steps are named.
  const steps = loggingIn && !confirming
    ? null
    : [say('Account', 'Konto', 'حساب'), say('Confirm email', 'E-Mail bestätigen', 'تأكيد البريد'), say('Pay', 'Bezahlen', 'الدفع')];
  const current = confirming ? 1 : 0;

  return (
    <div className="mt-3 text-start" data-purchase-summary>
      <p className="font-bold text-ink">{lang === 'en' ? purchase.name : purchaseName(purchase, lang)}</p>
      <p className="mt-1 text-sm leading-snug text-ink">{globalThis.dmPartner?.priceLine(LEVEL_COURSES[purchase.key]?.levels[0], now, lang) || (lang === 'en' ? purchase.priceLine : purchasePrice(purchase, lang, now))}</p>
      {!confirming && <p className="mt-1 text-sm leading-snug text-graphite" data-purchase-contents>{purchaseContents(purchase, lang)}</p>}
      <p className="mt-1 text-xs text-graphite">{say(PRICE_TAX_NOTE, PRICE_TAX_NOTE_DE, PRICE_TAX_NOTE_AR)}</p>
      {steps && (
        <ol className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm" aria-label={say('The three steps', 'Die drei Schritte', 'الخطوات الثلاث')} data-purchase-steps>
          {steps.map((step, index) => (
            <li key={step} aria-current={index === current ? 'step' : undefined} className={`flex items-center gap-1.5 ${index === current ? 'font-bold text-ink' : 'text-graphite'}`}>
              <span aria-hidden="true" className={`flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold ${index === current ? 'bg-siegel text-white' : 'border border-rule text-graphite'}`}>{index + 1}</span>
              {step}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/**
 * Under the button: what happens next, who takes the payment, and the way out of buying. Before the account
 * exists that is one short line; what to do when the link is opened elsewhere belongs to `confirming`, the
 * screen where the visitor waits for the e-mail.
 */
export function PurchaseNotes({ purchase, confirming = false, loggingIn = false }) {
  const { lang, say } = useUiText();
  const navigate = useNavigate();
  const location = useLocation();
  const continueWithoutBuying = () => {
    // Keep the form mounted and the lesson return intact. Drop both the
    // saved product and the buy query or router state that could restore it.
    clearBuyIntent();
    const next = loggingIn && (nextPath(returnPath(location.state?.from))
      || nextPath(new URLSearchParams(location.search).get('next')));
    const login = next ? `/login?next=${encodeURIComponent(next)}` : '/login';
    navigate(loggingIn ? login : '/signup?entry=free', { replace: true });
  };

  return (
    <div className="mt-5 border-t border-rule pt-4 text-start text-sm leading-relaxed text-graphite" data-purchase-notes>
      <p>
        {purchase?.key === 'a1_launch_pair' && (loggingIn || confirming)
          ? say('Continue in this browser to check your price. You decide whether to pay after you review the order.',
            'Prüfen Sie Ihren Preis in diesem Browser. Sie entscheiden erst danach über die Zahlung.',
            'كمّل بنفس المتصفّح عشان تتأكّد من السعر. بتقرّر إذا بدك تدفع بعد مراجعة الطلب.')
          : loggingIn && !confirming
          ? say('Your checkout opens after you log in.', 'Die Bezahlseite öffnet sich, sobald Sie angemeldet sind.')
          : !confirming ? say(
            'We send one email to confirm your address. Open it in this browser.',
            'Wir schicken eine E-Mail, um Ihre Adresse zu bestätigen. Öffnen Sie sie in diesem Browser.',
            'نرسل إليك رسالة واحدة لتأكيد عنوانك. افتحها في هذا المتصفح.',
          ) : say(
            'Open the link in the email in this browser: your checkout then opens by itself. In another browser or on another device it confirms your account and signs you in there, but your purchase stays here: come back to this browser and log in to pay.',
            'Öffnen Sie den Link aus der E-Mail in diesem Browser: Dann öffnet sich die Bezahlseite von selbst. In einem anderen Browser oder auf einem anderen Gerät bestätigt er Ihr Konto und meldet Sie dort an, der Kauf bleibt aber hier: Kommen Sie in diesen Browser zurück und melden Sie sich an, um zu bezahlen.',
            'افتح الرابط الموجود في الرسالة في هذا المتصفح، وستُفتح صفحة الدفع تلقائيًا. أما في متصفح آخر أو على جهاز آخر فيؤكد الرابط حسابك ويسجّل دخولك هناك، لكن عملية الشراء تبقى هنا: عُد إلى هذا المتصفح وسجّل الدخول لإتمام الدفع.',
          )}
      </p>
      <p className="mt-2">{packWords(purchase, lang)?.once || say(COURSE_PAYMENT_REASSURANCE, COURSE_PAYMENT_REASSURANCE_DE, COURSE_PAYMENT_REASSURANCE_AR)}</p>
      {!confirming && (
        <button
          type="button"
          onClick={continueWithoutBuying}
          className={`mt-2 inline-flex min-h-11 items-center font-bold ${QUIET}`}
        >
          {say('Continue without buying', 'Ohne Kauf fortfahren', 'المتابعة دون شراء')}
        </button>
      )}
    </div>
  );
}

/** The existing answer in the FAQ. A new tab, so that nothing typed into the form is lost. */
export function RefundLink() {
  const { say } = useUiText();
  return (
    <a href="/faq/#can-i-request-a-refund" target="_blank" rel="noopener" className={`inline-flex min-h-11 items-center text-sm ${QUIET}`}>
      {say('Can I request a refund?', 'Kann ich eine Rückerstattung beantragen?', 'هل يمكنني طلب استرداد المبلغ؟')}
    </a>
  );
}
