import { ArrowRight, Languages } from 'lucide-react';
import { courseGuide } from '../../data/courseGuide.js';
import { outlines } from '../../data/courseOutlines.js';
import { courseDestination } from '../../lib/courseLibrary.js';
import { editionAction } from '../../lib/course/editionProgress.js';
import useUiText from '../../hooks/useUiText.js';
import Button from '../ui/Button.jsx';
import '../course-library.css';

// The pictures in German. data/courseGuide.js has only the English line, and other pages read it as it is.
const pictureDe = {
  'a1.1': 'Ein Mann bestellt an der Theke eines Cafés',
  'a1.2': 'Drei Freunde gehen durch Berlin',
  'a2.1': 'Ein Patient spricht mit einer Ärztin',
  'a2.2': 'Eine Frau schreibt zu Hause eine E-Mail',
  'b1.1': 'Ein Kollege und eine Kollegin planen zusammen ein Projekt',
  'b1.2': 'Zwei Freundinnen sprechen beim Kaffee über eine Idee',
  'b2.1': 'Drei Personen vergleichen am Tisch ihre Möglichkeiten',
  'b2.2': 'Zwei Frauen und ein Mann besprechen einen Plan',
};

export default function CourseLibrary({ library, courseSeat, onSelect, primary, onOpen, title, detail, secondary, place }) {
  const { lang, say } = useUiText();
  const { level, levels, edition } = library;
  const guide = courseGuide[level];
  const outline = outlines[level];
  const code = level.toUpperCase();
  const nameOf = l => say(courseGuide[l].name, courseGuide[l].nameDe);
  const destination = courseDestination(level, courseSeat);
  return (
    <section className="dm-library learn" aria-labelledby="library-title">
      <div className="top">
        <h1 className="library-heading" id="library-title">{say('My courses', 'Meine Kurse')}</h1>
        <div className="helper"><a href="/courses/">{say('All courses →', 'Alle Kurse →')}</a></div>
      </div>
      <div className="spread">
        {levels.length > 1 && <nav className="selector" aria-label={say('Choose a course', 'Kurs auswählen')}>
          <div className="options" style={{ '--columns': Math.min(4, levels.length) }}>
            {levels.map(l =>
              <button type="button" className="choice" key={l} aria-label={l.toUpperCase() + ' · ' + nameOf(l)}
                aria-pressed={l === level} aria-controls="my-course" onClick={() => onSelect(l)}>
                <span className="node" aria-hidden="true" />
                <span className="code">{l.toUpperCase()}</span>
                <span className="name">{nameOf(l)}</span><ArrowRight aria-hidden="true" />
              </button>)}
          </div>
        </nav>}
        <article className="feature" id="my-course" aria-live="polite" aria-labelledby="next-step">
          <figure key={level}>
            <img src={'/art/scenes/' + guide.scene + '-800.webp'} alt={say(guide.alt, pictureDe[level])} />
            <details className="phrase">
              <summary title={say('Show English translation', 'Englische Übersetzung zeigen')}><span lang="de">{guide.say}</span>
                <span className="sr-only">{say('English translation', 'Englische Übersetzung')}</span><Languages aria-hidden="true" /></summary>
              <span className="translation" lang={lang === 'de' ? 'en' : undefined}>{guide.en}</span>
            </details>
          </figure>
          <div>
            <p className="meta"><b>{code}</b><em />{say(guide.band, guide.bandDe)}<em />{courseSeat ? say('Free access', 'Freier Zugang') : say('Full course', 'Ganzer Kurs')}</p>
            <h2 className="course-heading" id="next-step">{edition ? say(guide.title, guide.titleDe) : title}</h2>
            <p className="description">{edition ? say(guide.copy, guide.copyDe) : detail}</p>
            <div className="terms">
              <div className="actions">
                <Button {...(edition ? { href: destination } : primary.target)} shape="pill" className="button"
                  onClick={onOpen} data-dashboard-action={edition ? 'edition' : primary.kind}>
                  {edition ? editionAction(level, place, say) : primary.label}<ArrowRight aria-hidden="true" />
                </Button>
                {edition ? (courseSeat && <a href="/course/edition">{say('Resume last activity', 'Letzte Aktivität fortsetzen')}</a>) : secondary}
              </div>
              {/* Under the button, so a number that arrives after a change of course moves no button. */}
              {edition && place?.finished && <p data-units-finished={place.finished} className="max-[620px]:!mt-3 text-[0.9375rem] font-bold text-siegel-deep">{say(`${place.finished} of ${place.total} units finished`, `${place.finished} von ${place.total} Einheiten fertig`)}</p>}
            </div>
            {edition && outline && <details className="syllabus" key={'chapters-' + level}>
              <summary>{say(`${outline.lessons.length} chapters · ${outline.units} units`, `${outline.lessons.length} Kapitel · ${outline.units} Einheiten`)}</summary>
              <ol lang="de">{outline.lessons.map(name => <li key={name}>{name}</li>)}</ol>
            </details>}
          </div>
        </article>
      </div>
    </section>
  );
}
