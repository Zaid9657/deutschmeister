import { ArrowRight, Languages } from 'lucide-react';
import { courseGuide } from '../../data/courseGuide.js';
import { outlines } from '../../data/courseOutlines.js';
import { courseDestination } from '../../lib/courseLibrary.js';
import Button from '../ui/Button.jsx';
import '../course-library.css';

export default function CourseLibrary({ library, courseSeat, onSelect, primary, onOpen, title, detail, secondary }) {
  const { level, levels, edition } = library;
  const guide = courseGuide[level];
  const outline = outlines[level];
  const code = level.toUpperCase();
  const destination = courseDestination(level, courseSeat);
  return (
    <section className="dm-library learn" aria-labelledby="library-title">
      <div className="top">
        <h1 className="library-heading" id="library-title">My courses</h1>
        <div className="helper"><a href="/courses/">All courses ↗</a></div>
      </div>
      <div className="spread">
        {levels.length > 1 && <nav className="selector" aria-label="Choose a course">
          <div className="options" style={{ '--columns': Math.min(4, levels.length) }}>
            {levels.map(l =>
              <button type="button" className="choice" key={l} aria-label={l.toUpperCase() + ' · ' + courseGuide[l].name}
                aria-pressed={l === level} aria-controls="my-course" onClick={() => onSelect(l)}>
                <span className="node" aria-hidden="true" />
                <span className="code">{l.toUpperCase()}</span>
                <span className="name">{courseGuide[l].name}</span><ArrowRight aria-hidden="true" />
              </button>)}
          </div>
        </nav>}
        <article className="feature" id="my-course" aria-live="polite" aria-labelledby="next-step">
          <figure key={level}>
            <img src={'/art/scenes/' + guide.scene + '-800.webp'} alt={guide.alt} />
            <details className="phrase">
              <summary title="Show English translation"><span lang="de">{guide.say}</span>
                <span className="sr-only">English translation</span><Languages aria-hidden="true" /></summary>
              <span className="translation">{guide.en}</span>
            </details>
          </figure>
          <div>
            <p className="meta"><b>{code}</b><em />{guide.band}<em />{courseSeat ? 'Free access' : 'Full course'}</p>
            <h2 className="course-heading" id="next-step">{edition ? guide.title : title}</h2>
            <p className="description">{edition ? guide.copy : detail}</p>
            <div className="terms">
              <div className="actions">
                <Button {...(edition ? { href: destination } : primary.target)} shape="pill" className="button"
                  onClick={onOpen} data-dashboard-action={edition ? 'edition' : primary.kind}>
                  {edition ? 'Open ' + code : primary.label}<ArrowRight aria-hidden="true" />
                </Button>
                {edition ? (courseSeat && <a href="/course/edition">Resume last activity</a>) : secondary}
              </div>
            </div>
            {edition && outline && <details className="syllabus" key={'chapters-' + level}>
              <summary>{outline.lessons.length} chapters · {outline.units} units</summary>
              <ol lang="de">{outline.lessons.map(name => <li key={name}>{name}</li>)}</ol>
            </details>}
          </div>
        </article>
      </div>
    </section>
  );
}
