import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { startedPrograms } from '../../services/programProgress';
import { PHASE_PLAN_KEYS, startedPlans } from '../../lib/phasePlans.js';
import useUiText from '../../hooks/useUiText.js';

/**
 * The way back into a retired 28-day plan, for a learner who has started one. Nothing at all for
 * everybody else, while the answer is on its way, and when it does not come. `level` = this level only.
 */
export default function StartedPlanLinks({ userId, level = null, className = '' }) {
  const { say } = useUiText();
  const [started, setStarted] = useState(null);
  useEffect(() => {
    let alive = true;
    startedPrograms(userId, PHASE_PLAN_KEYS).catch(() => null).then((keys) => { if (alive) setStarted(keys); });
    return () => { alive = false; };
  }, [userId]);

  const plans = startedPlans(started).filter((plan) => !level || plan.level === level);
  if (!plans.length) return null;
  return <section data-started-plans className={`border-t border-rule pt-5 ${className}`}>
    <h2 className="font-display text-2xl font-semibold tracking-tight text-siegel-deep">{plans.length > 1 ? say('Your 28-day plans', 'Ihre 28-Tage-Pläne', 'خططك لمدة 28 يومًا') : say('Your 28-day plan', 'Ihr 28-Tage-Plan', 'خطتك لمدة 28 يومًا')}</h2>
    <p className="mt-1 text-graphite">{say('Your ticks are saved. You can go on at any time.', 'Ihre Häkchen sind gespeichert. Sie können jederzeit weitermachen.', 'ما أنجزته محفوظ، ويمكنك المتابعة في أي وقت.')}</p>
    <div className="flex flex-wrap gap-x-6">
      {plans.map((plan) => <Link key={plan.level} to={plan.href} className="inline-flex min-h-11 items-center rounded-lg text-sm font-bold text-siegel underline-offset-4 hover:underline">
        {say(`Go on with the ${plan.level.toUpperCase()} plan →`, `Weiter mit dem Plan ${plan.level.toUpperCase()} →`, `تابع خطة ${plan.level.toUpperCase()} ←`)}
      </Link>)}
    </div>
  </section>;
}
