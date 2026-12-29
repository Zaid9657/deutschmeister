import { useRef, useState } from 'react';
import { CalendarDays, Check, ChevronLeft, ChevronRight, Circle, Plus, Trash2 } from 'lucide-react';
import { sayIn } from '../../../lib/uiLanguage.js';
import { dateKey, localDay, monthGrid, moveDay, studyDay } from '../../../lib/course/room.js';
import Button from '../../ui/Button.jsx';
import { activityImage, stepLabel } from '../../../lib/course/roomText.js';
import { StepTitle, StopIcon } from './CourseRoom.jsx';

function stepState(item, say) {
  if (item.state === 'locked') return say('Full course', 'Ganzer Kurs', 'ضمن الدورة الكاملة');
  if (item.state === 'done') return say('Done', 'Abgeschlossen', 'مكتمل');
  if (item.state === 'current') return say('Up next', 'Als Nächstes', 'الخطوة التالية');
  return say('Upcoming', 'Später', 'لاحقًا');
}

// The guided chapters have four stops. Wrap the editions every four units.
// The map selects a stop first so looking ahead
// neither changes the saved place nor starts a test.
export function LearningPath({ items, level, lang, stop, change, action }) {
  const say = sayIn(lang);
  const detail = useRef(null);
  const chosen = items.find(x => x.id === stop) || items.find(x => x.state === 'current') || items.find(x => !x.done) || items.at(-1);
  const tracks = Array.from({ length: Math.ceil(items.length / 4) }, (_, i) => items.slice(4 * i, 4 * i + 4));
  return <section className="cr-tools cr-path" translate="no">
    <div>
      <h2>{say('Learning path', 'Ihr Lernweg', 'مسار التعلّم')}</h2>
      <div className="cr-key">
        <span><Check size={16} aria-hidden="true" />{say('Done', 'Abgeschlossen', 'مكتمل')}</span>
        <span><i />{say('Next', 'Als Nächstes', 'التالي')}</span>
        <span><Circle size={14} aria-hidden="true" />{say('Upcoming', 'Später', 'لاحقًا')}</span>
      </div>
      <div className="cr-tracks">
        {tracks.map((line, i) => {
          return <div key={line[0].id} className="cr-track" data-reverse={i % 2 === 1}>
            {line.map(item => <button type="button" className="cr-station" key={item.id} data-stop={item.id}
              aria-pressed={item === chosen} aria-current={item.state === 'current' ? 'step' : undefined}
              data-state={item.state} aria-label={[stepLabel(item, lang), item.title, stepState(item, say)].join(' · ')}
              onClick={() => {
                change({ stop: item.id }, true);
                if (detail.current.getBoundingClientRect().top > window.innerHeight * .72 || detail.current.getBoundingClientRect().bottom < 160) {
                  detail.current.scrollIntoView({ block: 'center' });
                }
              }}>
              <span className="cr-stop"><StopIcon item={item} number /></span>
              <span>{stepLabel(item, lang)}</span>
            </button>)}
          </div>;
        })}
      </div>
    </div>
    <div className="cr-detail" ref={detail} aria-live="polite">
      <img src={activityImage(level, chosen)} alt="" />
      <div>
        <p className="cr-eyebrow">{stepState(chosen, say)} · {stepLabel(chosen, lang)}</p>
        <h3><StepTitle level={level} lang={lang} item={chosen} hint /></h3>
        {action(chosen)}
      </div>
    </div>
  </section>;
}

export function StudyCalendar({ items, level, lang, plans: saved, save, day, change, action, exam, review }) {
  const say = sayIn(lang);
  const locale = lang === 'ar' ? 'ar-JO-u-nu-latn' : lang === 'de' ? 'de-DE' : 'en-GB';
  const today = dateKey(new Date());
  const date = studyDay(day) ? day : today;
  const format = (key, options) => localDay(key).toLocaleDateString(locale, options);
  const full = key => format(key, { dateStyle: 'full' });
  const calendar = useRef(null);
  const [temporary, setTemporary] = useState(null);
  const plans = temporary || saved;
  const available = items.filter(x => !['waiting', 'locked'].includes(x.state));
  const current = available.find(x => x.state === 'current') || available.find(x => !x.done) || available[0];
  const [pick, setPick] = useState('');
  const chosen = available.find(x => x.id === pick) || current;
  const planned = items.find(x => x.id === plans[date]);
  const grid = monthGrid(date);
  const update = id => {
    const next = { ...plans };
    if (id) next[date] = id;
    else delete next[date];
    setTemporary(save(next) ? null : next);
    setPick('');
  };
  const select = (day, keyboard = false) => {
    if (!studyDay(day)) return;
    change({ day }, true);
    if (keyboard) requestAnimationFrame(() => calendar.current?.querySelector('[data-day="' + day + '"]')?.focus());
  };
  const dates = [...new Set([...Object.keys(plans), ...(studyDay(exam) ? [exam] : []), ...(review ? [today] : [])])].sort();
  const events = key => [key === exam && say('Exam date', 'Prüfungstermin', 'موعد الامتحان'),
    key === today && review && say('Review due', 'Wiederholung fällig', 'مراجعة مستحقة'),
    plans[key] && say('Study', 'Lernen', 'درس مخطّط')].filter(Boolean).join(' · ');
  return (
    <section className="cr-tools cr-calendar" translate="no">
      <div className="cr-month">
        <div className="cr-month-head">
          <h2 aria-live="polite">{format(date, { month: 'long', year: 'numeric' })}</h2>
          <button type="button" onClick={() => select(today)}>{say('Today', 'Heute', 'اليوم')}</button>
          <button type="button" aria-label={say('Previous month', 'Voriger Monat', 'الشهر السابق')} onClick={() => select(moveDay(date, 0, -1))}><ChevronLeft className="cr-arrow" size={19} /></button>
          <button type="button" aria-label={say('Next month', 'Nächster Monat', 'الشهر التالي')} onClick={() => select(moveDay(date, 0, 1))}><ChevronRight className="cr-arrow" size={19} /></button>
        </div>
        <div className="cr-dates" ref={calendar} role="group" aria-label={say('Choose a day', 'Tag auswählen', 'اختر يومًا')}>
          {grid.slice(0, 7).map(key => <span key={key}>{format(key, { weekday: 'short' })}</span>)}
          {grid.map(key => <button type="button" key={key} data-day={key} data-event={!!events(key)}
            data-other={key.slice(0, 7) !== date.slice(0, 7)} aria-label={[full(key), events(key)].filter(Boolean).join(' · ')}
            tabIndex={key === date ? 0 : -1} aria-pressed={key === date} aria-current={key === today ? 'date' : undefined}
            onClick={() => select(key)} onKeyDown={e => {
              const rtl = lang === 'ar' ? -1 : 1;
              const delta = { ArrowRight: rtl, ArrowLeft: -rtl, ArrowUp: -7, ArrowDown: 7 }[e.key];
              if (delta == null) return;
              e.preventDefault();
              select(moveDay(key, delta), true);
            }}>{Number(key.slice(-2))}</button>)}
        </div>
        <p className="cr-note">{say('A dot marks a day with a plan or deadline.', 'Ein Punkt markiert einen Lern- oder Prüfungstag.', 'النقطة تشير إلى يوم فيه درس أو مراجعة أو امتحان.')}</p>
      </div>
      <div className="cr-day">
        <CalendarDays size={25} aria-hidden="true" />
        <h3 aria-live="polite">{full(date)}</h3>
        {date === exam && <strong>{say('Exam date', 'Prüfungstermin', 'موعد الامتحان')}</strong>}
        {date === today && review && <div className="cr-event">{action(review)}</div>}
        {planned ? <div className="cr-event">
          <p>{stepLabel(planned, lang)} · {stepState(planned, say)}</p>
          <h4><StepTitle level={level} item={planned} lang={lang} /></h4>
          {action(planned)}
          <button type="button" className="cr-remove" onClick={() => update(null)}><Trash2 size={16} />{say('Remove from calendar', 'Aus Kalender entfernen', 'إزالة من التقويم')}</button>
        </div> : <>
          <p>{say('No lesson planned.', 'Keine Lektion geplant.', 'لم تحدّد درسًا لهذا اليوم بعد.')}</p>
          {date >= today && chosen && <div className="cr-event">
            <label>{say('Choose an activity', 'Aktivität wählen', 'اختر نشاطًا')}
              <select dir="auto" value={chosen.id} onChange={e => setPick(e.target.value)}>
                {available.map(item => <option key={item.id} value={item.id}>{stepLabel(item, lang)} · {item.title}</option>)}
              </select>
            </label>
            <Button onClick={() => update(chosen.id)} data-plan=""><Plus size={18} />{say('Plan for this day', 'Für diesen Tag planen', 'أضف إلى هذا اليوم')}</Button>
          </div>}
        </>}
        <p className="cr-note" role="status">{temporary
          ? say('Storage unavailable. Changes last only while this calendar is open.', 'Speichern nicht möglich. Änderungen gelten nur bis zum Verlassen des Kalenders.', 'تعذّر الحفظ على الجهاز. ستبقى التغييرات حتى تغادر التقويم.')
          : say('Your own study plan, saved in this browser only.', 'Ihr Lernplan wird nur in diesem Browser gespeichert.', 'خطة دراسة شخصية تُحفظ في هذا المتصفّح فقط.')}</p>
      </div>
      {dates.length > 0 && <div className="cr-agenda">
        <h3>{say('My dates', 'Meine Termine', 'مواعيدي')}</h3>
        {dates.map(key => {
          const item = items.find(x => x.id === plans[key]);
          return <button key={key} type="button" onClick={() => { select(key, true); calendar.current?.scrollIntoView({ block: 'center' }); }}>
            <time dateTime={key}>{format(key, { dateStyle: 'medium' })}</time>
            <span>{events(key)} {item && <bdi dir="ltr" lang="de"> · {item.title}</bdi>}</span>
            <ChevronRight className="cr-arrow" size={17} />
          </button>;
        })}
      </div>}
    </section>
  );
}
