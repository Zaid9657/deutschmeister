import { useEffect, useState } from 'react';
import useUiText from '../../hooks/useUiText.js';
import { getAuthHeaders } from '../../utils/supabase.js';
import { PRO_INCLUDED_SESSION_MINUTES } from '../../data/marketing.js';

export default function PracticeBalance({ profile, purchases = [] }) {
  const { say, lang } = useUiText();
  const [snapshot, setSnapshot] = useState();
  const [revision, reload] = useState(0);
  const end = Math.max(0, ...purchases.filter(p => p.status === 'active').map(p => Date.parse(p.access_until) || 0));
  const trialEnd = Date.parse(profile?.trial_ends_at) || 0;
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    const refresh = () => reload(n => n + 1);
    const now = Date.now();
    const midnight = new Date(now).setUTCHours(24, 0, 0, 0);
    const timer = setTimeout(refresh, Math.min(midnight, ...[end, trialEnd].filter(d => d > now)) - now + 500);
    timer.unref?.();
    window.addEventListener('focus', refresh);
    async function load() {
      const headers = await getAuthHeaders();
      if (!headers.Authorization) throw new Error('Signed out');
      const res = await fetch('/api/speaking/check-speaking-usage?view=dashboard', {
        method: 'POST', signal: controller.signal, headers, cache: 'no-store',
      });
      if (!res.ok) throw new Error('Practice unavailable');
      const data = await res.json();
      if (active) setSnapshot(data?.practice ? data : null);
    }
    load().catch(() => { if (active) setSnapshot(null); }).finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      controller.abort();
      clearTimeout(timeout);
      clearTimeout(timer);
      window.removeEventListener('focus', refresh);
    };
  }, [revision, trialEnd, end, profile?.subscription_tier]);

  const trial = snapshot?.tier === 'free_trial';
  const expired = snapshot?.tier === 'free_expired';
  const until = trial ? trialEnd : snapshot?.tier === 'pro' ? end : 0;
  const period = trial ? say('whole trial', 'gesamte Testphase', 'طوال التجربة') : say('this month', 'diesen Monat', 'هذا الشهر');
  const { writing, xray, walletCents } = snapshot?.practice || {};
  const rows = [
    [say('Speaking', 'Sprechen', 'المحادثة') + ' · ' + PRO_INCLUDED_SESSION_MINUTES + say(' min', ' Min.', ' د'), expired ? { limit: 0 } : snapshot, period],
    [say('Writing feedback', 'Textkorrekturen', 'تصحيح الكتابة'), writing, period],
    [say('Sentence X-Ray', 'Satz-Analyse', 'تحليل الجمل'), xray, say('today', 'heute', 'اليوم')],
  ];
  const missing = entry => !entry?.unlimited && (!Number.isInteger(entry?.limit) || (entry.limit > 0 && !Number.isInteger(entry.used)));
  const partial = rows.some(([, entry]) => missing(entry)) || !Number.isInteger(walletCents);
  const unavailable = say('Unavailable', 'Nicht verfügbar', 'تعذّرت القراءة');
  return <section className="mt-5 rounded-2xl border border-rule bg-white p-4 sm:p-5" aria-labelledby="practice-left">
    <div className="flex flex-wrap items-center justify-between gap-x-3">
      <h2 className="font-display text-lg font-bold text-siegel-deep" id="practice-left">
        {say('AI practice left on your account', 'Verbleibendes KI-Training im Konto', 'المتبقي من التدريب الذكي في حسابك')}
      </h2>
      {until > Date.now() && <p className="text-sm text-graphite">
        {trial ? say('Trial ends', 'Testphase bis', 'تنتهي التجربة في') : say('Included practice until', 'Training inklusive bis', 'التدريب المشمول حتى')}{' '}
        <bdi>{new Date(until).toLocaleDateString(lang, { dateStyle: 'medium' })}</bdi>
      </p>}
    </div>
    {snapshot === undefined ? <p role="status">{say('Checking…', 'Wird geprüft…', 'جارٍ التحقق…')}</p> : <>
      {snapshot && <ul className="my-3 grid gap-2 md:grid-cols-3">{rows.map(([label, entry, windowLabel]) =>
        <li key={label} className="flex items-center justify-between gap-2 rounded-xl bg-siegel/5 px-3 py-2 text-sm text-siegel-deep">
          <div className="font-semibold">{label}
            {entry?.limit > 0 && <div className="text-xs font-normal">{windowLabel}</div>}
          </div>
          <strong className="tabular-nums">{missing(entry) ? unavailable
            : entry.unlimited ? say('Unlimited', 'Unbegrenzt', 'بلا حد')
            : entry.limit === 0 ? say('Not included', 'Nicht enthalten', 'غير مشمول')
            : <bdi dir="ltr">{Math.max(0, entry.limit - entry.used)} / {entry.limit}</bdi>}</strong>
        </li>)}</ul>}
      {Number.isInteger(walletCents) && <p className="text-sm text-graphite">
        {say('Separate speaking wallet', 'Separates Sprechguthaben', 'محفظة المحادثة المنفصلة')}{' '}
        <bdi>{(walletCents / 100).toLocaleString(lang, { style: 'currency', currency: 'EUR' })}</bdi>
      </p>}
      {partial && <div role="status" className="text-sm">
        {say('Some balances could not be checked.', 'Nicht alle Kontingente konnten geladen werden.', 'تعذّر التحقق من بعض الأرصدة.')}
        <button className="min-h-11 px-3 font-bold text-siegel underline" onClick={() => { setSnapshot(undefined); reload(n => n + 1); }}>
          {say('Retry', 'Erneut versuchen', 'إعادة المحاولة')}
        </button>
      </div>}
    </>}
  </section>;
}
