import Logo from '../Logo.jsx';
import { useEffect } from 'react';
import { BookOpen, CheckCircle2, Home, Library, Map, RotateCcw } from 'lucide-react';
import { outlines } from '../../data/courseOutlines.js';
import { editionProgress } from '../../lib/course/editionProgress.js';
import { focusedPlace } from '../../lib/courseLibrary.js';
import { selectDashboardLevel } from '../../lib/dashboardSelection.js';
import { sayIn } from '../../lib/uiLanguage.js';

// Only the course engine may choose stages or report completion. Its plan and
// unit links are stable across sessions. Do not derive progress from the URL.
const route = /^#\/learn\/([ab][12])([12])\/(00|0[1-9]|1[0-2])\/([a-z0-9-]+)(?:\?.*)?$/;
const link = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-2 text-center text-sm font-bold hover:bg-siegel-wash focus-visible:outline-siegel max-sm:flex-col max-sm:gap-1 max-sm:text-xs';

export default function EditionDesk({ userId, lang, back, level, hash, places, saveLabel, courseHome }) {
  const say = sayIn(lang);
  const at = route.exec(hash || '#' + places.recent);
  const active = level || (at && at[1] + '.' + at[2]);
  const slug = active?.replace('.', '');
  const here = at && at[1] + at[2] === slug;
  const plan = here && at[3] === '00' && at[4] === 'plan';
  const lesson = here && !plan && at[3] !== '00';
  const progress = editionProgress(active, places, !level);
  const resume = plan && focusedPlace(active, places.recent);
  const chapter = lesson && outlines[active]?.lessons[Number(at[3]) - 1];
  // The selection is a device preference bounded by the signed-in account.
  // Looking at another plan must not move a learner away from an unfinished unit.
  useEffect(() => {
    if (lesson) selectDashboardLevel(userId, active);
  }, [active, lesson, userId]);

  return <div data-course-frame="" lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'} translate="no">
    <div className="border-b border-rule bg-white font-body text-siegel-deep">
      <nav aria-label={say('Course navigation', 'Kursnavigation', 'تصفّح الدورة')}
        className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-1 px-3 py-2 sm:gap-4 sm:px-5">
        <span className="inline-flex shrink-0" dir="ltr">
          <Logo to={null} face="chrome" wordmarkClassName="hidden lg:inline" />
        </span>
        <a href={back} className={link}>
          <Home size={18} aria-hidden="true" />{say('My courses', 'Meine Kurse', 'دوراتي')}
        </a>
        {courseHome && <a className={link} href={courseHome} data-back-room="">
          <BookOpen size={18} aria-hidden="true" />{say('Course', 'Kurs', 'الدورة')}
        </a>}
        {resume && !resume.endsWith('/00/plan') &&
          <a className={link} href={'#' + resume}>
            <BookOpen size={18} aria-hidden="true" />{say('Resume', 'Fortsetzen', 'تابع درسك')}
          </a>}
        {active && <a href={'#/learn/' + slug + '/00/plan'} aria-current={plan ? 'page' : undefined}
          className={link + (plan ? ' bg-siegel-wash' : '')}>
          <Map size={18} aria-hidden="true" />{say('Course plan', 'Kursplan', 'الخريطة')}
        </a>}
        <a className={link} href={lang === 'ar' ? '/ar/library/' : '/library/'}>
          <Library size={18} aria-hidden="true" />{say('Free library', 'Gratis-Mediathek', 'المكتبة المجانية')}
        </a>
        {active && <bdi className="hidden rounded-lg bg-siegel-wash px-3 py-1 font-bold text-siegel-deep sm:block">{active.toUpperCase()}</bdi>}
      </nav>
    </div>
    <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 text-sm font-bold">
      {active && <bdi className="text-siegel-deep sm:hidden">{active.toUpperCase()}</bdi>}
      {lesson && <bdi className="text-siegel-deep">{at[3]}{/^[a-z]$/.test(at[4]) && at[4].toUpperCase()}</bdi>}
      {chapter && <bdi lang="de" className="hidden font-display text-lg lg:block">{chapter}</bdi>}
      {progress?.finished && <details key={active} className="text-siegel-deep open:order-last open:w-full">
        <summary className="cursor-pointer py-2">
          <span className="inline-flex items-center gap-1 align-middle">
            <RotateCcw size={15} aria-hidden="true" />{say('Review', 'Wiederholen', 'مراجعة')}
            <bdi>{progress.finished} / {progress.total}</bdi>
          </span>
        </summary>
        <div className="grid gap-1 rounded-xl border border-rule bg-paper-sunk p-2 md:grid-cols-2">
          {Object.keys(places).sort().map(key => {
            const done = /^pilot-recap-([ab][12][12])-(0[1-9]|1[0-2])([b-z]?)$/.exec(key);
            if (!done || done[1] !== slug || places[key] !== '1') return null;
            const unit = done[3] || 'a';
            return <a key={key} href={'#/learn/' + slug + '/' + done[2] + '/' + unit}
              className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-start hover:bg-white"
              onClick={e => { e.currentTarget.closest('details').open = false; }}>
              <CheckCircle2 className="shrink-0" size={16} aria-hidden="true" />
              <bdi>{done[2]}{unit.toUpperCase()}</bdi>
              <bdi lang="de">{outlines[active].lessons[Number(done[2]) - 1]}</bdi>
            </a>;
          })}
        </div>
      </details>}
      <span role="status" className="ms-auto font-normal text-graphite">{saveLabel}</span>
    </div>
  </div>;
}
