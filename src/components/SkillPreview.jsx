import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import Card from './ui/Card.jsx';
import Button from './ui/Button';

export default function SkillPreview({ preview, say, login }) {
  const { skill, key, titles } = preview;
  const code = key.toUpperCase();
  const listening = skill === 'listening';
  return <Card as="section" className="w-full min-w-0 max-w-2xl p-5 text-start sm:p-7" data-skill-preview={skill}>
    <Link to={`/${skill}`} className="inline-flex min-h-11 items-center text-sm font-semibold text-siegel-deep underline underline-offset-2">
      {listening
        ? say('All listening levels', 'Alle Hörstufen', 'كل مستويات الاستماع')
        : say('All reading levels', 'Alle Lesestufen', 'كل مستويات القراءة')}
    </Link>
    <h1 className="mt-2 font-display text-2xl font-semibold">
      {listening ? say('Listening', 'Hören', 'الاستماع') : say('Reading', 'Lesen', 'القراءة')} · <bdi>{code}</bdi>
    </h1>
    <p className="mt-2 text-sm leading-relaxed text-graphite">{listening
      ? say('Topics from the course guide. The course includes the recordings and questions.', 'Themen aus der Kursübersicht. Die Aufnahmen und Fragen gehören zum Kurs.', 'مواضيع من دليل الدورة. التسجيلات والأسئلة متاحة ضمن الدورة.')
      : say('Topics from the course guide. The course includes the texts and questions.', 'Themen aus der Kursübersicht. Die Texte und Fragen gehören zum Kurs.', 'مواضيع من دليل الدورة. النصوص والأسئلة متاحة ضمن الدورة.')}</p>
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <Button href={`/courses/${key.replace('.', '-')}/`} size="sm">
        {say(`Explore the ${code} course`, `Kurs ${code} ansehen`, `استكشف دورة ${code}`)}
      </Button>
      {login}
    </div>
    <ol className="mt-5 divide-y divide-rule border-t border-rule">
      {titles.map((title, index) => <li key={title} className="flex items-center gap-3 py-3">
        <span aria-hidden="true" className="text-sm font-semibold tabular-nums text-siegel-deep">{String(index + 1).padStart(2, '0')}</span>
        {/* Keep each catalogue key isolated for the site's Arabic translation layer. */}
        <bdi className="min-w-0 flex-1 break-words text-start text-sm font-medium sm:text-base">{title}</bdi>
        <Lock size={16} aria-hidden="true" className="shrink-0 text-graphite" />
        <span className="sr-only">{say('Locked', 'Gesperrt', 'مغلق')}</span>
      </li>)}
    </ol>
  </Card>;
}
