import {
  PRO_DAILY_LIMIT, PRO_INCLUDED_SESSION_MINUTES,
  PRO_SPEAKING_SESSIONS_PER_MONTH, PRO_WRITING_EVALUATIONS_PER_MONTH,
} from '../../data/marketing.js';
import { sayIn } from '../../lib/uiLanguage.js';

// This describes the plan, not a balance. Only the signed-in dashboard reads usage.
export default function PracticeAllowance({ lang }) {
  const say = sayIn(lang);
  const rows = [
    [say('Conversations', 'Gespräche', 'المحادثة'), PRO_SPEAKING_SESSIONS_PER_MONTH, say('per month', 'im Monat', 'شهريًا')],
    [say('Writing reviews', 'Textkorrekturen', 'تصحيح الكتابة'), PRO_WRITING_EVALUATIONS_PER_MONTH, say('per month', 'im Monat', 'شهريًا')],
    [say('Sentence X-Ray', 'Satzanalyse', 'تحليل الجمل'), PRO_DAILY_LIMIT, say('per day', 'am Tag', 'يوميًا')],
  ];
  const minutes = PRO_INCLUDED_SESSION_MINUTES;
  return <div className="mt-3 rounded-xl bg-siegel-wash p-3 text-sm text-siegel-deep" lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'} translate="no">
    <p className="font-semibold">{say('AI Practice shared across your courses', 'KI-Training für alle Ihre Kurse zusammen', 'حصص التدريب الذكي مشتركة بين دورات حسابك')}</p>
    <dl className="mt-2 grid gap-2 sm:grid-cols-3">
      {rows.map(([label, count, period]) => <div key={label} className="flex flex-wrap items-center justify-between gap-x-2 sm:block">
        <dt>{label}</dt>
        <dd><strong className="text-base">{count}</strong> {period}</dd>
      </div>)}
    </dl>
    <p className="mt-2 border-t border-rule pt-2">{say(
      `Each included conversation lasts ${minutes} minutes. Longer sessions use wallet credit.`,
      `Je Gespräch sind ${minutes} Minuten enthalten. Längere Gespräche kosten Guthaben.`,
      `مدة كل محادثة مشمولة ${minutes} دقائق. المحادثات الأطول تُخصم من رصيد المحفظة.`
    )}</p>
  </div>;
}
