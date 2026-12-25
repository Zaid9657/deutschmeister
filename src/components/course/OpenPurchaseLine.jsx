import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSubscription } from '../../contexts/SubscriptionContext';
import { trackOpenPurchaseContinued } from '../../lib/funnelTracking.js';
import { forgetOpenPurchase, openPurchaseOffer, readOpenPurchase } from '../../lib/openPurchase.js';
import { uiLanguage } from '../../lib/uiLanguage.js';

const action = 'inline-flex min-h-11 items-center rounded-lg text-sm font-bold text-siegel underline-offset-4 hover:underline';

/** One quiet line on the start page for a payment page the learner opened and left (lib/openPurchase.js). `fallback` shows when there is none. */
export default function OpenPurchaseLine({ userId, de = false, className = '', fallback = null }) {
  const { purchases, courseSeat, billingVerified } = useSubscription();
  const [key, setKey] = useState(() => readOpenPurchase(userId));
  const offer = openPurchaseOffer({ key, purchases, courseSeat });
  // Bought meanwhile, here or on another device: forget it. Only a verified read may say so.
  const settled = Boolean(key && billingVerified && !offer);
  useEffect(() => { if (settled) forgetOpenPurchase(); }, [settled]);
  if (!offer || !billingVerified) return fallback;
  // The Arabic reading knows the German line of a pack without its article (translations/buying.json).
  const article = uiLanguage('de') === 'ar' ? '' : 'das ';
  const what = offer.isCourse
    ? de ? `Sie wollten den Kurs ${offer.code} kaufen.` : `You were about to buy the ${offer.code} course.`
    : de ? `Sie wollten ${article}${offer.code} kaufen.` : `You were about to buy the ${offer.code}.`;
  return <div data-open-purchase={offer.key} className={`flex flex-wrap items-center gap-x-5 border-b border-rule text-sm ${className}`}>
    <p className="py-2 text-graphite">{what}</p>
    <span className="flex gap-x-5">
      {/* `paymentClosed` keeps the payment page from opening by itself: the learner sees the course and its price first. */}
      <Link to={offer.href} state={{ paymentClosed: true }} className={action} onClick={() => trackOpenPurchaseContinued(offer.key)}>{de ? 'Weiter' : 'Continue'}</Link>
      <button type="button" className={action} onClick={() => { forgetOpenPurchase(); setKey(null); }}>{de ? 'Entfernen' : 'Remove'}</button>
    </span>
  </div>;
}
