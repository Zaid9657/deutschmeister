import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { editionRequest } from '../lib/course/edition';

export default function EditionLink() {
  const { user } = useAuth();
  const id = user?.id;
  const [allowed, setAllowed] = useState(null);
  useEffect(() => {
    let active = true;
    if (id) editionRequest(id, 'check').then(ok => { if (active && ok === true) setAllowed(id); }).catch(() => {});
    return () => { active = false; };
  }, [id]);
  if (!id || id !== allowed) return null;
  return <section className="mx-auto mb-4 flex max-w-6xl flex-wrap items-center justify-between gap-3 rounded-xl border border-rule bg-paper px-5 py-4">
    <div><h2 className="font-display text-xl font-semibold text-siegel-deep">Your courses · A1.1–B2.2</h2>
      <p className="text-sm text-graphite">Complimentary access · Your place follows you across devices.</p></div>
    <a className="inline-flex min-h-11 items-center rounded-lg bg-siegel px-4 font-bold text-white" href="/course/edition">Open my courses</a>
  </section>;
}
