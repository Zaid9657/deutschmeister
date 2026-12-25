import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useSubscription } from '../contexts/SubscriptionContext';
import { ALL_LEVELS, levelsForProduct } from '../data/pricing';
import { editionRequest } from '../lib/course/edition';
import useUiText from '../hooks/useUiText.js';

export default function EditionLink() {
  const { user } = useAuth();
  const { say } = useUiText();
  const { purchases, billingVerified, hasFullCourse } = useSubscription();
  const id = user?.id;
  const [allowed, setAllowed] = useState(null);
  useEffect(() => {
    let active = true;
    if (id) editionRequest(id, 'check').then(ok => { if (active && ok === true) setAllowed(id); }).catch(() => {});
    return () => { active = false; };
  }, [id]);
  if (!id) return null;
  if (id !== allowed) {
    if (!billingVerified) return null;
    const bought = new Set((purchases || [])
      .filter(p => !p.status || p.status === 'active')
      .flatMap(p => levelsForProduct(p.product_key)));
    const owned = ALL_LEVELS.filter(l => !l.startsWith('a1.') && bought.has(l) && hasFullCourse(l));
    if (!owned.length) return null;
    return <section aria-label={say('My German courses', 'Meine Deutschkurse')} className="mx-auto mb-4 max-w-6xl rounded-xl border border-rule bg-paper px-5 py-4">
      <h2 className="font-display text-xl font-semibold text-siegel-deep">{say('Your German courses', 'Ihre Deutschkurse')}</h2>
      <div className="flex flex-wrap gap-3">
        {owned.map(l => <a key={l} href={'/course/edition?level=' + l} className="inline-flex min-h-11 items-center font-bold text-siegel">
          {say(`Continue ${l.toUpperCase()} →`, `${l.toUpperCase()} fortsetzen →`)}
        </a>)}
      </div>
    </section>;
  }
  return <section className="mx-auto mb-4 flex max-w-6xl flex-wrap items-center justify-between gap-3 rounded-xl border border-rule bg-paper px-5 py-4">
    <div><h2 className="font-display text-xl font-semibold text-siegel-deep">{say('Your courses · A1.1–B2.2', 'Ihre Kurse · A1.1–B2.2')}</h2>
      <p className="text-sm text-graphite">{say('Complimentary access · Your place follows you across devices.', 'Freier Zugang · Ihr Platz ist auf allen Ihren Geräten gespeichert.')}</p></div>
    <a className="inline-flex min-h-11 items-center rounded-lg bg-siegel px-4 font-bold text-white" href="/course/edition">{say('Open my courses', 'Meine Kurse öffnen')}</a>
  </section>;
}
