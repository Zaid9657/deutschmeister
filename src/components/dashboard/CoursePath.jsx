import { Link } from 'react-router-dom';
import { ArrowUpRight, BookOpen, Check, Lock } from 'lucide-react';
import useUiText from '../../hooks/useUiText.js';

/** The three steps around the learner's place in a course. A step of the paid rest opens its own page, which says what opens it. */
export default function CoursePath({ level, path, heading, linkClass }) {
  const { say } = useUiText();
  const code = level.toUpperCase();
  return (
    <section className="min-w-0" aria-labelledby="course-heading">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <h2 id="course-heading" className={heading}>{say('Your course', 'Ihr Kurs')}</h2>
        {!path.guided && <Link to={`/course/${level}`} className={linkClass}>{say('Course map', 'Kursplan')} <ArrowUpRight size={16} aria-hidden="true" /></Link>}
      </div>
      <ol className="mt-1">
        {path.visible.map((node, index) => {
          const status = node.locked ? say(`Part of the full ${code} course`, `Teil des ganzen Kurses ${code}`) : node.done ? say('Completed · Review', 'Fertig · Wiederholen')
            : node.current ? say('Up next', 'Als Nächstes') : say('Coming up', 'Kommt danach');
          const label = <><span className="block font-extrabold [overflow-wrap:anywhere]"><span lang={path.guided ? 'de' : undefined}>{node.title}</span></span>
            <span className="block text-sm text-graphite">{status}</span></>;
          const to = node.href || node.lockedHref;
          return (
            <li key={node.id} className="relative flex min-h-[4.25rem] items-center gap-4" aria-current={node.current ? 'step' : undefined}>
              {index > 0 && <span className="absolute -top-1/2 start-[17px] h-full w-0.5 bg-rule" aria-hidden="true" />}
              <span aria-hidden="true" className={`relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full border text-sm font-extrabold ${node.locked ? 'border-rule bg-paper-sunk text-graphite' : node.current ? 'border-siegel bg-siegel text-white' : 'border-siegel bg-white text-siegel'}`}>
                {node.locked ? <Lock size={15} /> : node.done ? <Check size={18} /> : node.kind === 'checkpoint' ? 'C' + node.nr : node.kind === 'leveltest' ? <BookOpen size={16} /> : node.number}
              </span>
              {to ? <Link className="min-w-0 flex-1 rounded-lg py-2 hover:underline" to={to}>{label}</Link> : <div className="min-w-0 py-2">{label}</div>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
