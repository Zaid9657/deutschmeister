import { createContext, useContext, useState } from 'react';
import { ArrowRight, CalendarDays, Map, ChevronRight } from 'lucide-react';
import { dateKey, localDay, moveDay, nextStudyDate, validPlans } from '../../../lib/course/room.js';
import { sayIn } from '../../../lib/uiLanguage.js';
import { lessonsAr, stepLabel } from '../../../lib/course/roomText.js';
import { safeGetJSON, safeSetJSON } from '../../../utils/safeStorage.js';

// One calendar per mounted account + level. Only successfully saved changes
// are advertised in the side column. A failed edit stays in the open calendar.
const CourseContext = createContext(null);
export function CourseLayout({ children, items, scope, ...room }) {
  const storage = 'dm_study_days_v1:' + scope;
  const [plans, setPlans] = useState(() => validPlans(safeGetJSON(storage), items));
  const save = next => {
    if (!safeSetJSON(storage, next)) return false;
    setPlans(next);
    return true;
  };
  return <CourseContext.Provider value={{ ...room, items, plans, save }}>
    <div className="cr-layout">{children}</div>
  </CourseContext.Provider>;
}

export const useCourseLayout = () => useContext(CourseContext);

function ProgressDial({ done, total, name }) {
  const ratio = done / total;
  const pct = Math.round(ratio * 100);
  return <span className="cr-dial" role="progressbar" aria-label={name}
    aria-valuenow={done} aria-valuemin={0} aria-valuemax={total}>
    <svg viewBox="0 0 84 84" aria-hidden="true">
      <circle cx="42" cy="42" r="37" />
      {done > 0 && <circle cx="42" cy="42" r="37" pathLength="100" strokeDasharray={ratio * 100 + ' 100'} />}
    </svg>
    <b dir="ltr">{pct}%</b>
  </span>;
}

export function StudyAside({ children }) {
  const { lang, level, items, plans, exam, change, tab, day } = useCourseLayout();
  const say = sayIn(lang);
  if (items.some(x => x.state === 'waiting')) return null;
  const today = dateKey(new Date());
  const next = nextStudyDate(plans, exam, today);
  const event = next && items.find(item => plans[next] === item.id);
  const unit = items[0].kind === 'unit';
  const progress = say('My progress', 'Mein Fortschritt', 'تقدّمي');
  const done = items.filter(x => x.done).length;
  const noun = unit ? say('units', 'Einheiten', 'وحدة') : say('steps', 'Schritte', 'خطوة');
  const locale = lang === 'ar' ? 'ar-JO-u-nu-latn' : lang === 'de' ? 'de-DE' : 'en-GB';
  const format = options => localDay(next).toLocaleDateString(locale, options);
  const date = next === today ? say('Today', 'Heute', 'اليوم') :
    next === moveDay(today, 1) ? say('Tomorrow', 'Morgen', 'غدًا') :
      next && format({ weekday: 'long' });
  const title = event && event.kind === 'lektion' && lang === 'ar' && lessonsAr[level]?.[event.nr - 1];
  const jump = (to, patch) => {
    change({ tab: to, ...patch });
    requestAnimationFrame(() => {
      const target = document.getElementById('course-panel');
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: 'start' });
    });
  };
  const path = () => jump('map', { stop: (items.find(x => x.state === 'current') || items.find(x => !x.done) || items.at(-1)).id });
  const schedule = () => jump('calendar', { day: next || today });
  const mapLabel = say('View my path', 'Zum Lernweg', 'عرض مساري');
  const planLabel = next ? say('View date', 'Zum Termin', 'عرض الموعد') :
    say('Plan a lesson', 'Lerntag planen', 'حدّد يومًا للدراسة');
  const when = say('Next study date', 'Nächster Lerntag', 'موعد الدراسة القادم');
  const count = <span className="cr-count"><bdi dir="ltr">{done} / {items.length}</bdi> {noun}</span>;
  return <aside className="cr-aside" aria-label={say('Course summary', 'Kursübersicht', 'ملخّص الدورة')}>
    <div className="cr-summary" translate="no">
      <section className="cr-progress">
        <div className="cr-summary-line">
          <div><h2>{progress}</h2>{count}</div>
          <ProgressDial done={done} total={items.length} name={progress} />
        </div>
        <p>{unit ? say('Completed units in this course', 'Abgeschlossene Einheiten im Kurs', 'الوحدات التي أنجزتها في الدورة') :
          say('Includes lessons and tests', 'Lektionen und Tests zusammen', 'تشمل الخطوات الدروس والاختبارات')}</p>
        {tab !== 'map' && <button className="cr-shortcut" onClick={path} type="button" data-jump="map">
          <Map size={17} aria-hidden="true" />{mapLabel}<ArrowRight size={17} className="cr-arrow" aria-hidden="true" />
        </button>}
      </section>
      <section className="cr-upcoming">
        <h2>{when}</h2>
        {next ? <div className="cr-appointment">
          <time dateTime={next}><b>{Number(next.slice(-2))}</b>{format({ month: 'short' })}</time>
          <div><strong>{date}</strong><p>{event ? <>
            {stepLabel(event, lang)}{title ? ' · ' + title : ['unit','lektion'].includes(event.kind) && <> · <bdi lang="de" dir="ltr">{event.title}</bdi></>}
          </> : say('Exam', 'Prüfung', 'موعد الامتحان')}</p></div>
        </div> : <p>{say('Choose a day for your next lesson.', 'Wählen Sie einen Tag für die nächste Lektion.', 'اختَر من التقويم يومًا لدرسك القادم.')}</p>}
        {(tab !== 'calendar' || (next && (day || today) !== next)) &&
          <button className="cr-shortcut" type="button" onClick={schedule} data-jump="calendar">
            <CalendarDays size={17} aria-hidden="true" />{planLabel}<ArrowRight size={17} className="cr-arrow" aria-hidden="true" />
          </button>}
      </section>
    </div>
    <div className="cr-strip" translate="no">
      <button type="button" onClick={path} data-jump="map" aria-label={mapLabel + ' · ' + done + ' / ' + items.length + ' ' + noun}>
        <Map size={17} aria-hidden="true" /><span><bdi dir="ltr">{done} / {items.length}</bdi> {noun}</span>
      </button>
      <button type="button" onClick={schedule} data-jump="calendar">
        <CalendarDays size={17} aria-hidden="true" />
        <span>{next ? <>
          {next === today || next === moveDay(today, 1) ? date + ' · ' : ''}{format({ day: 'numeric', month: 'short' })}
        </> : planLabel}</span>
        <ChevronRight className="cr-arrow" size={14} aria-hidden="true" />
      </button>
    </div>
    {children}
  </aside>;
}
