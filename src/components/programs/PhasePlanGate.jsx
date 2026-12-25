import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useSubscription } from '../../contexts/SubscriptionContext';
import { getProgramProgress } from '../../services/programProgress';
import { courseLink } from '../../lib/courseLibrary.js';
import { withTimeout } from '../../utils/withTimeout.js';
import useUiText from '../../hooks/useUiText.js';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';

const Screen = ({ children }) => <div className="min-h-screen flex items-center justify-center bg-paper px-4 pb-12 pt-24 font-body text-ink">{children}</div>;
const heading = 'font-display text-2xl font-semibold leading-tight text-ink';

/**
 * Opens one of the four retired 28-day plans (lib/phasePlans.js) for a learner who has started it, and
 * only for them: `Plan` gets their saved ticks. Everybody else reads that the plan is not
 * offered any more and gets the course of the level.
 *
 * "Not started" is said only after a read that worked. While the account or the ticks load the page
 * waits, and a failed read offers another try. The answer is taken once per visit: a learner who
 * takes back their only tick is not sent away.
 */
export default function PhasePlanGate({ level, programKey, Plan }) {
  const { user, loading } = useAuth();
  const { hasFullCourse, courseSeat } = useSubscription();
  const { say } = useUiText();
  const location = useLocation();
  const userId = user?.id;
  const [read, setRead] = useState({ of: null, saved: null }); // whose ticks; saved null = the read failed
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!userId) return undefined;
    let alive = true;
    withTimeout(getProgramProgress(userId, programKey, { unknownOnError: true })).catch(() => null)
      .then((saved) => { if (alive) setRead({ of: userId, saved }); });
    return () => { alive = false; };
  }, [userId, programKey, attempt]);

  if (loading || (userId && read.of !== userId)) {
    return <Screen><p role="status" className="text-graphite">{say('One moment, please …', 'Einen Moment, bitte …', 'لحظة من فضلك…')}</p></Screen>;
  }

  if (userId && !read.saved) {
    return <Screen>
      <Card className="w-full max-w-lg p-6 sm:p-8" role="alert">
        <h1 className={heading}>{say('This page could not be loaded', 'Diese Seite konnte nicht geladen werden', 'تعذّر تحميل هذه الصفحة')}</h1>
        <p className="mt-3 leading-relaxed text-graphite">
          {say('Have you started this plan? Your ticks are still saved in your account.', 'Haben Sie diesen Plan angefangen? Ihre Häkchen sind weiter in Ihrem Konto gespeichert.', 'هل بدأت هذه الخطة؟ ما أنجزته لا يزال محفوظًا في حسابك.')}
        </p>
        <Button className="mt-6" onClick={() => { setRead({ of: null, saved: null }); setAttempt((n) => n + 1); }}>{say('Try again', 'Noch einmal versuchen', 'حاول مرّة أخرى')}</Button>
      </Card>
    </Screen>;
  }

  if (userId && read.saved.size > 0) return <Plan saved={read.saved} />;

  const code = level.toUpperCase();
  return <Screen>
    <Card className="w-full max-w-lg p-6 sm:p-8" data-plan-retired={level}>
      <h1 className={heading}>
        {say(`We no longer offer the 28-day plan for ${code}`, `Den 28-Tage-Plan für ${code} bieten wir nicht mehr an`, `لم نعد نقدّم خطة الـ28 يومًا للمستوى ${code}`)}
      </h1>
      <p className="mt-3 leading-relaxed text-graphite">
        {say(`Please learn with the ${code} course. It takes you through the level step by step.`, `Lernen Sie bitte mit dem Kurs ${code}. Er führt Sie Schritt für Schritt durch das Niveau.`, `تعلّم مع دورة ${code}، فهي ترافقك خطوة بخطوة خلال هذا المستوى.`)}
      </p>
      <Button {...courseLink(level, { hasFullCourse, courseSeat })} className="mt-6">{say(`Open the ${code} course`, `Kurs ${code} öffnen`, `افتح دورة ${code}`)}</Button>
      {!userId && <p className="mt-6 border-t border-rule pt-4 text-sm leading-relaxed text-graphite">
        {say('Have you already started this plan? Your progress is saved in your account.', 'Haben Sie diesen Plan schon angefangen? Ihr Fortschritt ist in Ihrem Konto gespeichert.', 'هل بدأت هذه الخطة من قبل؟ تقدّمك محفوظ في حسابك.')}{' '}
        <Button to="/login" state={{ from: location }} variant="ghost" size="sm">{say('Log in', 'Anmelden', 'تسجيل الدخول')}</Button>
      </p>}
    </Card>
  </Screen>;
}
