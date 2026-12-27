import { stageArabic } from '../../lib/lesson/stageArabic.js';
import { isolateLatin } from './NoticeStage.jsx';
import { TASK_COMMANDS_AR, useLessonLang } from '../../lib/lesson/strings.js';

export default function CommandHelp({ stage = null }) {
  const [lang] = useLessonLang();
  // The Arabic page already says all of this in Arabic.
  if (typeof window !== 'undefined' && window.dmReviewLanguage === 'ar') return null;
  return (
    <details className="mt-1 text-sm text-graphite open:rounded-clay open:border open:border-rule open:bg-paper open:p-3">
      <summary className="min-h-11 cursor-pointer content-center font-bold text-siegel-deep">{lang === 'de' ? 'Aufgaben verstehen · Arabische Hilfe' : 'Task commands · Arabic help'}</summary>
      {stageArabic(stage).map((line, i) => <p key={i} lang="ar" dir="rtl" className="mt-2 leading-relaxed">{isolateLatin(line)}</p>)}
      <details lang="ar" dir="rtl" className="mt-2">
        <summary className="min-h-11 cursor-pointer content-center font-bold text-siegel-deep">معاني أزرار الدرس والتعليمات</summary>
        <dl lang="ar" dir="rtl" className="mt-2 space-y-2 leading-relaxed">
          {TASK_COMMANDS_AR.map(([command, help]) => (
            <div key={command} className="flex flex-wrap gap-x-3">
              <dt lang="de" dir="ltr" className="font-bold text-ink">{command}</dt>
              <dd>{help}</dd>
            </div>
          ))}
        </dl>
      </details>
    </details>
  );
}
