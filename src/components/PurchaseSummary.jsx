import { PRICE_TAX_NOTE } from '../data/pricing.js';
import { COURSE_PAYMENT_REASSURANCE } from '../data/marketing.js';

export default function PurchaseSummary({ purchase, confirming = false, loggingIn = false }) {
  return (
    <div className="mt-4 text-left" data-purchase-summary>
      <p className="font-bold text-ink">{purchase.name}</p>
      <p className="mt-2 text-sm leading-relaxed text-graphite">{purchase.priceLine}</p>
      <p className="mt-2 text-xs text-graphite">{PRICE_TAX_NOTE}</p>
      <p className="mt-3 text-sm leading-relaxed text-graphite">
        {confirming
          ? 'Confirm your email to continue to checkout for this course.'
          : loggingIn ? 'Your checkout opens after you log in.' : 'Your checkout opens after you confirm your email on this browser.'}
      </p>
      <p className="mt-2 text-sm leading-relaxed text-graphite">{COURSE_PAYMENT_REASSURANCE}</p>
    </div>
  );
}
