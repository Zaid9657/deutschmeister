import { useLessonLang } from '../../lib/lesson/lessonLang.js';
import { isolateLatin } from './NoticeStage.jsx';
import { feedbackArabic, taskArabic, writingArabic } from '../../lib/lesson/arabicHelp.js';

/**
 * Native details is closed by default in both interface modes. German examples keep their direction.
 * On the Arabic page every line around it is Arabic already, so there is nothing to help with (2026-12-26).
 */
export default function ArabicHelp({ text }) {
  const [language] = useLessonLang();
  if (!text || text.length === 0 || (typeof window !== 'undefined' && window.dmReviewLanguage === 'ar')) return null;
  return (
    <details lang="ar" dir="rtl" className="mt-1 text-sm text-graphite open:rounded-clay open:border open:border-rule open:bg-paper open:p-3">
      <summary lang={language} dir="ltr" className="min-h-11 cursor-pointer content-center font-bold text-siegel-deep">{language === 'de' ? 'Arabische Hilfe' : 'Arabic help'}</summary>
      {Array.isArray(text) ? text.map((line, i) => (
        <p key={i} className="mt-2 leading-relaxed">{isolateLatin(line)}</p>
      )) : <p className="mt-2 leading-relaxed">{isolateLatin(text)}</p>}
    </details>
  );
}

export const TaskArabicHelp = ({ taskEn }) => <ArabicHelp text={taskArabic(taskEn)} />;
export const FeedbackArabicHelp = ({ keys, values }) => <ArabicHelp text={keys.filter(Boolean).map((key) => feedbackArabic(key, values)).filter(Boolean)} />;

export const WritingArabicHelp = ({ task }) => <ArabicHelp text={writingArabic(task)} />;
