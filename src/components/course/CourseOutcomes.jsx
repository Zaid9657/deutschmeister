import { Circle } from 'lucide-react';
import Card from '../ui/Card.jsx';

// Course goals describe what to practise; ticks and ability claims require individual check evidence.
// The course home and welcome screen share the course\'s own can-do goals here.
//
// Reference material: flat card, hairline rule, no shadow (tokens rule 3).

export default function CourseOutcomes({ code = 'A1.1', outcomes = [], lang = 'en', className = '' }) {
  if (!outcomes.length) return null;
  const de = lang === 'de';
  return (
    <Card as="section" aria-labelledby="dm-course-outcomes" className={`p-5 ${className}`.trim()}>
      <p className="font-data text-[0.625rem] font-bold uppercase tracking-[0.13em] text-graphite">{de ? 'Was Sie lernen' : 'What you will practise'}</p>
      <h2 id="dm-course-outcomes" className="mt-1 font-display text-xl font-semibold leading-tight text-ink">
        {de ? `Ihre Ziele in ${code}` : `Your goals in ${code}`}
      </h2>
      <ul className="mt-4 space-y-2.5">
        {outcomes.map((line) => (
          <li key={line} className="flex items-start gap-2.5 text-[0.9375rem] leading-relaxed text-ink">
            <Circle className="mt-0.5 h-4 w-4 shrink-0 text-siegel" aria-hidden="true" />
            <span>{line}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 font-data text-[0.6875rem] text-graphite">
        {de
          ? 'Jede Zeile ist eines der „Ich kann …“-Ziele des Kurses, nach den Kannbeschreibungen für Goethe A1.'
          : 'Each line is one of the course’s own „Ich kann …“ goals, following the Goethe A1 can-do descriptions.'}
      </p>
    </Card>
  );
}
