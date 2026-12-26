import { curriculumFor } from '../../data/curricula/index.js';
import { canDoLines } from '../../lib/course/canDo.js';
import { sayIn } from '../../lib/uiLanguage.js';

/**
 * What a Lektion behind the purchase is about, before anybody pays for it (2026-12-26): its number and title and the
 * first can-dos of the curriculum, never a text of its own. Shown through LessonGoals.jsx.
 */
export default function LessonGoalsList({ level, nr, lang, limit = 3, heading = true, className = '' }) {
  const say = sayIn(lang);
  const lektion = curriculumFor(level)?.lektionen.find((l) => l.nr === Number(nr));
  if (!lektion) return null;
  return (
    <div className={`text-start ${className}`} data-lesson-goals={lektion.id}>
      {heading && <p className="font-bold text-ink">{say(`Lesson ${lektion.nr}`, `Lektion ${lektion.nr}`, `الدرس ${lektion.nr}`)}{': '}<span lang="de">{lektion.title}</span></p>}
      <p className="mt-1 text-sm text-graphite">{say('After this lesson:', 'Nach dieser Lektion:', 'بعد هذا الدرس:')}</p>
      <ul className="mt-1 list-disc space-y-1 ps-5 text-[0.9375rem] leading-snug text-ink">
        {canDoLines(lektion, lang).slice(0, limit).map((line) => <li key={line}>{line}</li>)}
      </ul>
    </div>
  );
}
