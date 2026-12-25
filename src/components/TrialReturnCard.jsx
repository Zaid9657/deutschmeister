import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSubscription } from '../contexts/SubscriptionContext';
import useUiText from '../hooks/useUiText.js';
import { supabase } from '../utils/supabase';
import { LEMONSQUEEZY_CONFIG } from '../config/lemonsqueezy';
import { dismissReturn, returnDismissed, RETURN_DISMISS_MS, showTrialReturn, loadSavedWork, returnOffer, freeReturnOption } from '../lib/trialReturn.js';
import Button from './ui/Button.jsx';
import Card from './ui/Card.jsx';

/** After the trial, for somebody who bought nothing: the free way on, the saved work and the course that fits, in the reader's language. */
export default function TrialReturnCard({ banner = false }) {
  const { lang, say } = useUiText();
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
  const offer = returnOffer(task?.level || profile?.current_level?.toLowerCase(), LEMONSQUEEZY_CONFIG.levelCourses, say);
  return (
    <div className={banner ? 'border-b border-rule bg-paper px-4 py-4' : 'mb-8'}>
      <Card className="relative mx-auto max-w-5xl border border-rule p-5 shadow-none" lang={lang}>
        <button type="button" aria-label={say('Hide for seven days', 'Für sieben Tage ausblenden', 'إخفاء لمدة سبعة أيام')} className="absolute end-3 top-3 rounded-md p-2 text-siegel hover:bg-siegel-wash"
          onClick={() => { dismissReturn(userId); setDismissal({ userId, at: Date.now() }); }}>
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
        <h2 className="pe-10 font-display text-xl text-ink">{say('Welcome back', 'Willkommen zurück', 'مرحبًا بعودتك')}</h2>
        <p className="mt-2 text-sm text-graphite">{say(
          'Your AI Practice trial has ended. You can keep learning for free, or look at the course that fits.',
          'Ihre AI-Practice-Testphase ist beendet. Sie können kostenlos weiterlernen oder den passenden Kurs ansehen.',
          'انتهت فترتك التجريبية للتدريب بالذكاء الاصطناعي. يمكنك مواصلة التعلّم مجانًا أو الاطّلاع على الدورة المناسبة لك.')}</p>
        {task ? <>
          <p className="mt-3 font-semibold text-ink">{say(...task.detail)}: {say(...task.label)}</p>
          <p className="mt-1 text-sm text-graphite">{say(...task.next)}</p>
          <Button {...(task.external ? { href: task.href } : { to: task.href })} variant="ghost" className="mt-2">{say('Open saved work', 'Gespeicherte Arbeit öffnen', 'فتح ما حفظته')}</Button>
        </> : <p className="mt-3 text-sm text-graphite" role="status">
          {!loaded ? say('Loading your saved progress.', 'Ihr gespeicherter Lernstand wird geladen.', 'جارٍ تحميل تقدّمك المحفوظ.') : loaded.error
            ? say('Your saved progress could not be loaded just now.', 'Ihr gespeicherter Lernstand konnte gerade nicht geladen werden.', 'تعذّر تحميل تقدّمك المحفوظ الآن.')
            : say('Nothing is saved here yet. Start with the free first lesson.', 'Hier ist noch nichts gespeichert. Beginnen Sie mit der kostenlosen ersten Lektion.', 'لا يوجد شيء محفوظ هنا بعد. ابدأ بالدرس الأول المجاني.')}
        </p>}
        <div className="mt-3 flex flex-wrap gap-3">
          <Button to={freeReturnOption.href} variant="ghost">{say(...freeReturnOption.label)}</Button>
          <Button href={offer.href} variant="ghost" className="border border-siegel">{offer.label}</Button>
        </div>
      </Card>
    </div>
  );
}
