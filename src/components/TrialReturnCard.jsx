import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { useSubscription } from '../contexts/SubscriptionContext';
import { supabase } from '../utils/supabase';
import { LEMONSQUEEZY_CONFIG } from '../config/lemonsqueezy';
import { dismissReturn, returnDismissed, RETURN_DISMISS_MS, showTrialReturn, loadSavedWork, returnOffer, returnCopy, freeReturnOption } from '../lib/trialReturn.js';
import Button from './ui/Button.jsx';
import Card from './ui/Card.jsx';

export default function TrialReturnCard({ banner = false, courseHome = false }) {
  const { i18n } = useTranslation();
  const de = i18n.language === 'de';
  const copy = returnCopy(de ? 'de' : 'en');
  const { user } = useAuth();
  const { profile, purchases, subscription, loading, billingVerified, hasActiveSubscription } = useSubscription();
  const userId = user?.id;
  const eligible = showTrialReturn({ userId, profile, purchases, subscription, loading, billingVerified, subscribed: hasActiveSubscription() });
  const [dismissal, setDismissal] = useState(null);
  const [work, setWork] = useState(null);
  const hidden = (dismissal?.userId === userId && Date.now() - dismissal.at < RETURN_DISMISS_MS) || returnDismissed(userId);
  useEffect(() => {
    if (!eligible || hidden) return;
    let current = true;
    loadSavedWork(supabase, userId)
      .then((task) => { if (current) setWork({ userId, task }); })
      .catch(() => { if (current) setWork({ userId, error: true }); });
    return () => { current = false; };
  }, [userId, eligible, hidden]);
  if (!eligible || hidden) return null;
  const loaded = work?.userId === userId ? work : null;
  const task = loaded?.task;
  const offer = returnOffer(task?.level || profile?.current_level?.toLowerCase(), LEMONSQUEEZY_CONFIG.levelCourses, copy.lang);
  return (
    <div className={banner
      ? `border-b border-rule bg-paper px-4 py-4 ${courseHome ? 'mt-[calc(4rem+env(safe-area-inset-top))]' : ''}`
      : 'mb-8'}>
      <Card className="relative mx-auto max-w-5xl border border-rule p-5 shadow-none" lang={copy.lang}>
        <button type="button" aria-label={copy.dismiss} className="absolute right-3 top-3 rounded-md p-2 text-siegel hover:bg-siegel-wash"
          onClick={() => { dismissReturn(userId); setDismissal({ userId, at: Date.now() }); }}>
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
        <h2 className="pr-10 font-display text-xl text-ink">{copy.title}</h2>
        <p className="mt-2 text-sm text-graphite">{copy.body}</p>
        {task ? <>
          <p className="mt-3 font-semibold text-ink">{de ? task.detail : task.detailEn}: {de ? task.label : (task.labelEn || task.label)}</p>
          <p className="mt-1 text-sm text-graphite">{de ? task.next : task.nextEn}</p>
          <Button {...(task.external ? { href: task.href } : { to: task.href })} variant="ghost" className="mt-2">{copy.open}</Button>
        </> : <p className="mt-3 text-sm text-graphite" role="status">
          {!loaded ? copy.loading : loaded.error ? copy.error : copy.empty}
        </p>}
        <div className="mt-3 flex flex-wrap gap-3">
          <Button to={freeReturnOption.href} variant="ghost">{copy.free}</Button>
          <Button href={offer.href} variant="ghost" className="border border-siegel">{offer.label}</Button>
        </div>
      </Card>
    </div>
  );
}
