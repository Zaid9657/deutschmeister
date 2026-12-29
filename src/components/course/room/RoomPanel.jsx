import { useCourseLayout } from './CourseLayout.jsx';
import { useState } from 'react';
import { sayIn } from '../../../lib/uiLanguage.js';
import { activityHref } from '../../../lib/course/room.js';
import Button from '../../ui/Button.jsx';
import { LearningPath, StudyCalendar } from './CourseTools.jsx';

function OpenActivity({ item, lang, tab, day, primary }) {
  const [confirm, setConfirm] = useState(false);
  const say = sayIn(lang);
  const target = x => activityHref(x.href, tab, day, x.id);
  if (item.state === 'waiting') return null;
  if (item.state === 'later' && primary) return confirm ? <div>
    <p>{say('We suggest finishing the next step first.', 'Wir empfehlen zuerst den nächsten Schritt.', 'ننصحك بإكمال الخطوة التالية أولًا.')}</p>
    <div className="mt-3 flex flex-wrap gap-2">
      <Button href={target(primary)}>{say('Next step', 'Nächster Schritt', 'الخطوة التالية')}</Button>
      <Button variant="secondary" href={target(item)}>{say('Open anyway', 'Trotzdem öffnen', 'افتح هذا النشاط')}</Button>
    </div>
  </div> : <Button onClick={() => setConfirm(true)}>{say('Open activity', 'Aufgabe öffnen', 'افتح النشاط')}</Button>;
  const label = item.state === 'locked' ? say('See access options', 'Zugang ansehen', 'خيارات الوصول')
    : item.done || item.kind === 'review' ? say('Review', 'Wiederholen', 'راجع الآن')
      : item.resume ? say('Resume', 'Fortsetzen', 'تابع من حيث توقّفت') : say('Open activity', 'Aufgabe öffnen', 'افتح النشاط');
  return <Button data-open={item.id} href={target(item)}>{label}</Button>;
}

export function RoomPanel({ children }) {
  const { tab, items, lang, level, day, stop, change, plans, save, exam, review } = useCourseLayout();
  const primary = items.find(x => x.state === 'current');
  const action = item => <OpenActivity key={item.id} {...{ item, lang, tab, day, primary }} />;
  return <div id="course-panel" tabIndex={0} role="tabpanel" aria-labelledby={'tab-' + tab}>
    {tab === 'map' && <LearningPath {...{ items, level, lang, stop, change, action }} />}
    {tab === 'calendar' && <StudyCalendar {...{ items, level, lang, day, change, action, plans, save, exam, review }} />}
    {children}
  </div>;
}
