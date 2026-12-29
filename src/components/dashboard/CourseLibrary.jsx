import { roomHref } from '../../lib/course/room.js';
import { ArrowRight, BookOpen, Bookmark, Languages, Map as MapIcon } from 'lucide-react';
import { levelToSlug } from '../../data/courseContents.js';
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

export default function CourseLibrary({ library, courseSeat, onSelect, primary, onOpen, title, detail, secondary, place, guideCard }) {
  const { lang, say } = useUiText();
  const { level, levels, edition } = library;
  const guide = courseGuide[level];
  const outline = outlines[level];
  const code = level.toUpperCase();
  const ar = lang === 'ar';
  const destination = courseDestination(level, courseSeat) + (ar && edition ? '&ui=ar' : '');
  // A map is an explicit choice. The main button still opens the saved activity.
  const mode = courseSeat ? 'combined' : edition ? 'edition' : 'guided';
  const map = edition
    ? destination + '#/learn/' + level.replace('.', '') + '/00/plan'
    : roomHref(level, mode, 'map', lang);
  const overview = (ar ? '/ar' : '') + '/courses/' + levelToSlug(level) + '/';
  return (
    <section className="dm-library learn bg-white" dir={ar ? 'rtl' : 'ltr'} aria-labelledby="library-title">
      <div className="top flex-wrap">
        <h2 className="library-heading" id="library-title">{say('My courses', 'Meine Kurse')}</h2>
        <div className="helper flex-wrap">
          {levels.length > 1 && <label className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-rule bg-paper px-3 text-sm font-bold text-siegel-deep">
            {say('Change course', 'Kurs wechseln')}
            <select value={level} dir="ltr" aria-controls="my-course" className="min-h-11 cursor-pointer bg-transparent text-base font-bold"
              onChange={event => onSelect(event.target.value)}>
              {levels.map(l => <option key={l} value={l}>{l.toUpperCase()}</option>)}
            </select>
          </label>}
          <a href={ar ? '/ar/courses/' : '/courses/'}>{say('All courses →', 'Alle Kurse →')}</a>
        </div>
      </div>
      <div className="spread">
        <article className="feature !grid !grid-cols-1 !gap-4 sm:!grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] sm:!gap-5" id="my-course" aria-live="polite" aria-labelledby="next-step">
          <div>
            <p className="meta !mt-0"><b>{code}</b><em />{say(guide.band, guide.bandDe)}<em />{courseSeat ? say('Free access', 'Freier Zugang') : say('Full course', 'Ganzer Kurs')}</p>
            <h3 className="course-heading !text-3xl xl:!text-4xl" id="next-step">{edition ? say(guide.title, guide.titleDe) : title}</h3>
            <p className="description">{edition ? say(guide.copy, guide.copyDe) : detail}</p>
            <div className="terms">
              <div className="actions">
                <Button {...(edition ? { href: destination } : primary.target)} shape="pill" className="button"
                  onClick={onOpen} data-dashboard-action={edition ? 'edition' : primary.kind}>
                  {edition ? editionAction(level, place, say) : primary.label}<ArrowRight aria-hidden="true" />
                </Button>
                {!edition && secondary}
                {!edition && primary.kind !== 'review' && <a href={destination + '/review' + (ar ? '?ui=ar' : '')} className="study-shortcut">
                  <Bookmark aria-hidden="true" />{say('Review', 'Wiederholen')}
                </a>}
              </div>
              <div className="flex w-full flex-wrap items-center gap-x-5 text-sm">
                <a className="inline-flex min-h-11 items-center gap-2 font-bold" data-course-room={level} href={roomHref(level, mode, 'lessons', lang)}>
                  <BookOpen aria-hidden="true" />{say('Course room', 'Kursraum')}
                </a>
                {(edition || primary.target.to !== destination) && <a href={map} className={edition ? 'study-shortcut' : 'inline-flex min-h-11 items-center gap-2'} data-course-map={level}>
                  <MapIcon aria-hidden="true" />{say('Course map', 'Kursplan')}
                </a>}
                <a href={overview} className="inline-flex min-h-11 items-center gap-2" data-course-guide={level}>
                  <BookOpen aria-hidden="true" />{say('Course details', 'Kursdetails')}
                </a>
              </div>
              {/* Under the button, so a number that arrives after a change of course moves no button. */}
              {edition && place?.finished && <div className="w-full max-[620px]:mt-3">
                <p id="units-done" data-units-finished={place.finished} className="text-sm font-bold text-siegel-deep">{say(`${place.finished} of ${place.total} units finished`, `${place.finished} von ${place.total} Einheiten fertig`)}</p>
                <div role="progressbar" aria-labelledby="units-done" aria-valuemin={0} aria-valuenow={place.finished} aria-valuemax={place.total}
                  className="mt-2 h-2 overflow-hidden rounded-full bg-siegel-wash">
                  <div className="h-full rounded-full bg-siegel" style={{ width: `${100 * place.finished / place.total}%` }} />
                </div>
              </div>}
            </div>
            {guideCard}
          </div>
          <figure key={level} className="self-stretch">
            <img className="!h-32 sm:absolute sm:inset-0 sm:!h-full" src={'/art/scenes/' + guide.scene + '-800.webp'} alt={say(guide.alt, pictureDe[level])} />
            <details className="phrase">
              <summary title={say('Show English translation', 'Englische Übersetzung zeigen')}><span lang="de" dir="ltr">{guide.say}</span>
                <span className="sr-only">{say('English translation', 'Englische Übersetzung')}</span><Languages aria-hidden="true" /></summary>
              <span className="translation" lang={lang === 'de' ? 'en' : undefined}>{guide.en}</span>
            </details>
          </figure>
          {edition && outline && <details className="syllabus !mt-0 sm:col-span-2" key={'chapters-' + level}>
            <summary>{say(`${outline.lessons.length} chapters · ${outline.units} units`, `${outline.lessons.length} Kapitel · ${outline.units} Einheiten`)}</summary>
            <ol lang="de" dir="ltr">{outline.lessons.map(name => <li key={name}>{name}</li>)}</ol>
          </details>}
        </article>
      </div>
    </section>
  );
}
