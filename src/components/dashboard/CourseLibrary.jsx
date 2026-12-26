import { ArrowRight, Languages } from 'lucide-react';
import { courseGuide } from '../../data/courseGuide.js';
import { outlines } from '../../data/courseOutlines.js';
import { playerTitles } from '../../lib/course/playerTitles.js';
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

const phraseAr = {
  'a1.1': 'ما اسمك؟',
  'a1.2': 'كيف أصل إلى مبنى البلدية؟',
  'a2.1': 'هل يناسبك يوم الجمعة؟',
  'a2.2': 'متى يجب أن أردّ؟',
  'b1.1': 'من سيتولّى هذه المهمة؟',
  'b1.2': 'أرى الأمر بطريقة مختلفة قليلًا.',
  'b2.1': 'ما الحجج ضد ذلك؟',
  'b2.2': 'هل يمكننا الاتفاق على ذلك؟',
};

export default function CourseLibrary({ library, courseSeat, onSelect, primary, onOpen, title, detail, secondary, place }) {
  const { lang, say } = useUiText();
  const { level, levels, edition } = library;
  const guide = courseGuide[level];
  const outline = outlines[level];
  const code = level.toUpperCase();
  const ar = lang === 'ar';
  const destination = courseDestination(level, courseSeat) + (ar && edition ? '&ui=ar' : '');
  return (
    <section className="dm-library learn" aria-labelledby="library-title">
      <div className="top flex-wrap">
        <h1 className="library-heading" id="library-title">{say('My courses', 'Meine Kurse', 'دوراتي')}</h1>
        <div className="helper flex-wrap">
          {levels.length > 1 && <label className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-rule bg-paper px-3 text-sm font-bold text-siegel-deep">
            {say('Change course', 'Kurs wechseln', 'تغيير الدورة')}
            <select value={level} dir="ltr" aria-controls="my-course" className="min-h-11 cursor-pointer bg-transparent font-bold"
              onChange={event => onSelect(event.target.value)}>
              {levels.map(l => <option key={l} value={l}>{l.toUpperCase()}</option>)}
            </select>
          </label>}
          <a href={ar ? '/ar/courses/' : '/courses/'}>{say('All courses →', 'Alle Kurse →', 'كل الدورات ←')}</a>
        </div>
      </div>
      <div className="spread">
        <article className="feature" id="my-course" aria-live="polite" aria-labelledby="next-step">
          <figure key={level}>
            <img src={'/art/scenes/' + guide.scene + '-800.webp'} alt={say(guide.alt, pictureDe[level], playerTitles[guide.alt])} />
            <details className="phrase">
              <summary title={say('Show English translation', 'Englische Übersetzung zeigen', 'اعرض الترجمة العربية')}><span lang="de">{guide.say}</span>
                <span className="sr-only">{say('English translation', 'Englische Übersetzung', 'الترجمة العربية')}</span><Languages aria-hidden="true" /></summary>
              <span className="translation" lang={lang === 'de' ? 'en' : undefined}>{ar ? phraseAr[level] : guide.en}</span>
            </details>
          </figure>
          <div>
            <p className="meta"><b>{code}</b><em />{say(guide.band, guide.bandDe, playerTitles[guide.band])}<em />{courseSeat ? say('Free access', 'Freier Zugang', 'وصول مجّاني') : say('Full course', 'Ganzer Kurs', 'الدورة الكاملة')}</p>
            <h2 className="course-heading" id="next-step">{edition ? say(guide.title, guide.titleDe, playerTitles[guide.title]) : title}</h2>
            <p className="description">{edition ? say(guide.copy, guide.copyDe, playerTitles[guide.copy]) : detail}</p>
            <div className="terms">
              <div className="actions">
                <Button {...(edition ? { href: destination } : primary.target)} shape="pill" className="button"
                  onClick={onOpen} data-dashboard-action={edition ? 'edition' : primary.kind}>
                  {edition ? editionAction(level, place, say) : primary.label}<ArrowRight aria-hidden="true" />
                </Button>
                {!edition && secondary}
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
