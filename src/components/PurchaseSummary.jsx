import { useLocation, useNavigate } from 'react-router-dom';
import { nextPath, returnPath } from '../lib/loginReturn.js';
import { clearBuyIntent } from '../lib/buyIntent.js';
import { PRICE_TAX_NOTE } from '../data/pricing.js';
import { COURSE_PAYMENT_REASSURANCE } from '../data/marketing.js';

export default function PurchaseSummary({ purchase, confirming = false, loggingIn = false }) {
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
      {!confirming && (
        <button
          type="button"
          onClick={continueWithoutBuying}
          className="mt-2 inline-flex min-h-11 items-center text-sm font-bold text-siegel underline underline-offset-4 hover:text-siegel-deep"
        >
          Continue without buying
        </button>
      )}
    </div>
  );
}
