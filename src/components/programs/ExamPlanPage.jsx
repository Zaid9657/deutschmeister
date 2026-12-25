import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, BookOpen, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, ClipboardCheck, FileText,
  Headphones, Info, Layers, Mic, PenLine, RefreshCw, Search,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { getProgramProgress, setProgramItemDone } from '../../services/programProgress';
import useUiText from '../../hooks/useUiText.js';
import { useScreenTitle } from '../../hooks/useScreenTitle.js';
import { clearCourseContext, saveCourseContext } from '../../lib/courseFlow.js';
import { currentDay, kindLabel, minutesShort, openItems, planDays, rowKind, rowTitle, tasksText } from '../../lib/planWords.js';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import Chip from '../ui/Chip.jsx';
import PlanLanguage from './PlanLanguage.jsx';

// The page of a bought exam plan, in English, German or Arabic.
//
// It answers, in this order, what somebody who has just paid asks on a phone: what
// do I do today, how long does it take, what is done, where do I go on. So the
// reader's own day stands on top with its tasks and one button; the whole plan
// follows as closed weeks. Ticks go to program_progress, one row per task id,
// exactly as before this page existed.
//
// A page passes its plan (see StartDeutsch1KursPage.jsx):
//   { programKey, program, words, chip, home, level, testHref }

const ICON = {
  lesson: BookOpen,
  review: RefreshCw,
  words: Layers,
  listening: Headphones,
  reading: FileText,
  writing: PenLine,
  speaking: Mic,
  xray: Search,
  overview: Info,
  official: FileText,
  test: ClipboardCheck,
};

/** Pages of the static site need a full page load; the app has no route for them. */
const isStatic = (href) => /^\/(grammar|leitfaden)\//.test(href);

/** One link of the plan. A PDF of the Goethe-Institut opens beside the plan, not over it. */
function PlanLink({ href, onOpen, children, ...rest }) {
  if (/^https:/.test(href)) return <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>{children}</a>;
  if (isStatic(href)) return <a href={href} onClick={onOpen} {...rest}>{children}</a>;
  return <Link to={href} onClick={onOpen} {...rest}>{children}</Link>;
}

/** `place` keeps the ids unique: a task can stand in the day on top and in its week. */
function PlanRow({ item, place, title, meta, done, disabled, doneLabel, onToggle, onOpen }) {
  const Icon = ICON[rowKind(item)] || BookOpen;
  return (
    <li className="flex items-center">
      <label htmlFor={`${place}-${item.id}`} className="-ms-2.5 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center">
        <input
          type="checkbox"
          id={`${place}-${item.id}`}
          checked={done}
          onChange={() => onToggle(item.id)}
          disabled={disabled}
          aria-label={doneLabel}
          className="h-6 w-6 cursor-pointer accent-siegel disabled:cursor-not-allowed"
        />
      </label>
      <PlanLink href={item.href} onOpen={onOpen} className="group flex min-h-11 min-w-0 flex-1 items-center gap-3 py-2">
        <Icon className="h-5 w-5 shrink-0 text-siegel" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className={`block text-[0.9375rem] font-semibold leading-snug transition-colors group-hover:text-siegel-deep ${done ? 'text-graphite line-through' : 'text-ink'}`}>{title}</span>
          <span className="mt-0.5 block text-sm leading-snug text-graphite">{meta}</span>
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 text-graphite rtl:-scale-x-100" aria-hidden="true" />
      </PlanLink>
    </li>
  );
}

export default function ExamPlanPage({ plan }) {
  const { user } = useAuth();
  const userId = user?.id;
  const { lang, say } = useUiText();
  const { program, programKey, words, home } = plan;
  const days = useMemo(() => planDays(program), [program]);
  const tasks = useMemo(() => days.flatMap((day) => day.items), [days]);

  const [state, setState] = useState('loading'); // loading | ready | failed
  const [attempt, setAttempt] = useState(0);
  const [done, setDone] = useState(() => new Set());
  const [shown, setShown] = useState(null); // number of the day on top; null = every task is ticked
  const [saveFailed, setSaveFailed] = useState(false);
  const saving = useRef(new Set());
  const dayHeading = useRef(null);

  const title = lang === 'de' ? program.title : words.title[lang];
  useScreenTitle(title, lang);

  // The way back that a task opened from here left behind has done its work.
  useEffect(() => { clearCourseContext(); }, []);

  useEffect(() => {
    if (!userId) return undefined;
    let alive = true;
    setState('loading');
    getProgramProgress(userId, programKey, { unknownOnError: true }).then((saved) => {
      if (!alive) return;
      if (!saved) { setState('failed'); return; }
      setDone(saved);
      setShown(currentDay(days, saved)?.n ?? null);
      setState('ready');
    });
    return () => { alive = false; };
  }, [userId, programKey, days, attempt]);

  const ready = state === 'ready';

  // The tick shows at once. When it could not be saved it goes away again and the page says so.
  const toggle = async (id) => {
    if (!ready || saving.current.has(id)) return;
    saving.current.add(id);
    const nowDone = !done.has(id);
    const put = (on) => setDone((before) => {
      const next = new Set(before);
      if (on) next.add(id); else next.delete(id);
      return next;
    });
    setSaveFailed(false);
    put(nowDone);
    const saved = await setProgramItemDone(userId, programKey, id, nowDone);
    saving.current.delete(id);
    if (!saved) { put(!nowDone); setSaveFailed(true); }
  };

  const dayName = (n) => say(`Day ${n}`, `Tag ${n}`, `اليوم ${n}`);
  const weekTitle = (w) => (lang === 'de' ? program.weeks[w].title : words.weeks[w].title[lang]);
  const weekIntro = (w) => (lang === 'de' ? program.weeks[w].intro : words.weeks[w].intro[lang]);
  const spareNote = say('spare day', 'Puffertag', 'يوم احتياطي');

  /** Leaves the way back for the task's page; both return bars of the site read it. */
  const openTask = (item, n) => () => saveCourseContext({
    level: plan.level,
    code: dayName(n),
    itemId: item.id,
    title: rowTitle(item, lang, words),
    homeHref: home,
    returnTo: home,
    returnLabel: say('Back to the plan', 'Zurück zum Plan', 'العودة إلى الخطّة'),
  });

  const rows = (day, place) => (
    <ul className="divide-y divide-rule">
      {day.items.map((item) => {
        const name = rowTitle(item, lang, words);
        return (
          <PlanRow
            key={item.id}
            item={item}
            place={place}
            title={name}
            meta={[kindLabel(item, lang), minutesShort(item.minutes, lang)].filter(Boolean).join(' · ')}
            done={done.has(item.id)}
            disabled={!ready}
            doneLabel={say(`Done: ${name}`, `Erledigt: ${name}`, `أُنجزت: ${name}`)}
            onToggle={toggle}
            onOpen={openTask(item, day.n)}
          />
        );
      })}
    </ul>
  );

  const finished = tasks.filter((item) => done.has(item.id)).length;
  const percent = Math.round((finished / tasks.length) * 100);
  const here = currentDay(days, done);
  const day = days.find((d) => d.n === shown) || null;
  const open = day ? openItems(day, done) : [];
  const openMinutes = open.reduce((sum, item) => sum + item.minutes, 0);
  const next = day && (days.find((d) => d.n > day.n && openItems(d, done).length) || here);
  const earlier = day ? days.filter((d) => d.n < day.n).flatMap((d) => openItems(d, done).map((item) => ({ item, n: d.n }))) : [];
  const shortest = Math.min(...days.map((d) => d.minutes));
  const longest = Math.max(...days.map((d) => d.minutes));

  const goOn = (n) => { setShown(n); dayHeading.current?.focus(); };
  const arrow = 'flex h-11 w-11 items-center justify-center rounded-full border border-rule bg-white text-siegel transition-colors hover:border-siegel disabled:cursor-not-allowed disabled:opacity-40';
  const textButton = 'min-h-11 text-start text-sm font-bold text-siegel transition-colors hover:text-siegel-deep';
  const lastOf = (kind) => tasks.filter((item) => rowKind(item) === kind).pop()?.href;

  const doors = [
    { href: plan.testHref, icon: ClipboardCheck, label: say('Practice test', 'Übungstest', 'الاختبار التدريبي') },
    { href: lastOf('writing'), icon: PenLine, label: say('Writing tasks', 'Schreibaufgaben', 'مهام الكتابة') },
    { href: '/speaking/', icon: Mic, label: say('Speaking practice', 'Sprechen üben', 'التدرّب على التحدّث') },
    { href: lastOf('overview'), icon: Info, label: say('How the exam works', 'So läuft die Prüfung ab', 'كيف يسير الامتحان') },
  ].filter((door) => door.href);

  return (
    <div className="min-h-screen bg-paper font-body text-ink">
      {/* pt-20: the menu bar is fixed (h-16); with py-10 it covered the label on top. */}
      <div className="mx-auto max-w-3xl px-4 pb-10 pt-20 sm:pt-24">
        <header>
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <Chip tone="label">{plan.chip}</Chip>
            <PlanLanguage />
          </div>
          <h1 className="mt-4 font-display text-[1.75rem] font-semibold leading-[1.1] tracking-[-0.022em] text-ink [overflow-wrap:anywhere] [text-wrap:balance] sm:text-[2.5rem]">{title}</h1>
          <p className="mt-2 text-[0.9375rem] leading-relaxed text-graphite sm:text-base">
            {say(
              `${days.length} days, about ${shortest} to ${longest} minutes a day. You go at your own pace.`,
              `${days.length} Tage, etwa ${shortest} bis ${longest} Minuten am Tag. Sie bestimmen das Tempo.`,
              `${days.length} يومًا، نحو ${shortest} إلى ${longest} دقيقة في اليوم. أنت تحدّد سرعتك.`,
            )}
          </p>
        </header>

        <section className="mt-5" aria-label={say('Your tasks now', 'Ihre Aufgaben jetzt', 'مهامك الآن')}>
          {state === 'loading' && (
            <Card className="min-h-[19rem] p-5" role="status">
              <p className="text-sm text-graphite">{say('Your plan is loading…', 'Ihr Plan wird geladen …', 'يجري تحميل خطّتك…')}</p>
            </Card>
          )}

          {state === 'failed' && (
            <Card tone="aprikose" className="p-5" role="alert">
              <p className="font-bold text-ink">{say('Your ticks could not be loaded.', 'Ihre Häkchen konnten nicht geladen werden.', 'تعذّر تحميل ما أنجزته.')}</p>
              <p className="mt-1 text-sm leading-relaxed text-ink">
                {say(
                  'They are still saved in your account. You can open every task below. To tick tasks, load the page again.',
                  'Sie sind weiter in Ihrem Konto gespeichert. Alle Aufgaben unten können Sie öffnen. Zum Abhaken laden Sie bitte neu.',
                  'لا يزال محفوظًا في حسابك. يمكنك فتح جميع المهام أدناه. لوضع علامة الإنجاز، أعد التحميل.',
                )}
              </p>
              <Button className="mt-4" onClick={() => setAttempt((n) => n + 1)}>{say('Try again', 'Noch einmal versuchen', 'حاول مرّة أخرى')}</Button>
            </Card>
          )}

          {ready && day && (
            <Card className="p-4 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-siegel">
                    {open.length === 0
                      ? say('Done', 'Erledigt', 'أُنجز')
                      : day.n !== here?.n
                        ? say('Another day of your plan', 'Ein anderer Tag Ihres Plans', 'يوم آخر من خطّتك')
                        : finished === 0
                          ? say('Start here', 'Hier geht es los', 'ابدأ من هنا')
                          : say('Today', 'Heute', 'اليوم')}
                  </p>
                  <h2 ref={dayHeading} tabIndex={-1} className="mt-0.5 font-display text-2xl font-semibold leading-tight text-ink focus:outline-none">
                    {say(`Day ${day.n} of ${days.length}`, `Tag ${day.n} von ${days.length}`, `اليوم ${day.n} من ${days.length}`)}
                  </h2>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button type="button" className={arrow} disabled={day.n === 1} onClick={() => setShown(day.n - 1)} aria-label={say('The day before', 'Einen Tag zurück', 'اليوم السابق')}>
                    <ChevronLeft className="h-5 w-5 rtl:-scale-x-100" aria-hidden="true" />
                  </button>
                  <button type="button" className={arrow} disabled={day.n === days.length} onClick={() => setShown(day.n + 1)} aria-label={say('The day after', 'Einen Tag weiter', 'اليوم التالي')}>
                    <ChevronRight className="h-5 w-5 rtl:-scale-x-100" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <p className="mt-1 text-sm text-graphite">
                {[
                  day.spare && spareNote,
                  open.length === 0 || open.length === day.items.length
                    ? tasksText(day.items.length, lang)
                    : say(`${open.length} of ${day.items.length} tasks left`, `noch ${open.length} von ${day.items.length} Aufgaben`, `بقي ${open.length} من ${day.items.length}`),
                  open.length > 0 && say(`about ${openMinutes} minutes`, `etwa ${openMinutes} Minuten`, `نحو ${minutesShort(openMinutes, 'ar')}`),
                ].filter(Boolean).join(' · ')}
              </p>
              <div className="mt-3 border-y border-rule">{rows(day, 'today')}</div>

              {open.length > 0 ? (
                <>
                  <PlanLinkButton item={open[0]} onOpen={openTask(open[0], day.n)}>
                    {day.items.length === 1
                      ? say('Start now', 'Jetzt starten', 'ابدأ الآن')
                      : open.length === day.items.length
                        ? say('Start with task 1', 'Mit Aufgabe 1 starten', 'ابدأ بالمهمّة 1')
                        : say(`Go on with task ${day.items.indexOf(open[0]) + 1}`, `Weiter mit Aufgabe ${day.items.indexOf(open[0]) + 1}`, `تابع مع المهمّة ${day.items.indexOf(open[0]) + 1}`)}
                  </PlanLinkButton>
                  <p className="mt-3 text-sm leading-relaxed text-graphite">
                    {say(
                      'Do a task, come back to this page and tick the box. Your ticks are saved in your account.',
                      'Machen Sie eine Aufgabe, kommen Sie auf diese Seite zurück und setzen Sie das Häkchen. Es wird in Ihrem Konto gespeichert.',
                      'أنجز مهمّة، ثم عُد إلى هذه الصفحة وضع علامة في المربّع. تُحفظ العلامات في حسابك.',
                    )}
                  </p>
                </>
              ) : (
                <div role="status" className="mt-4">
                  <p className="flex items-center gap-2 font-bold text-ink">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-siegel" aria-hidden="true" />
                    {say(`Day ${day.n} is done.`, `Tag ${day.n} ist erledigt.`, `أنجزت مهام اليوم ${day.n}.`)}
                  </p>
                  {next ? (
                    <>
                      <p className="mt-1 text-sm leading-relaxed text-graphite">{say('You can stop here for today, or go on now.', 'Für heute können Sie aufhören oder gleich weitermachen.', 'يمكنك التوقّف هنا اليوم أو المتابعة الآن.')}</p>
                      <Button variant="secondary" className="mt-3 w-full sm:w-auto" onClick={() => goOn(next.n)}>
                        {say(`Go on with day ${next.n}`, `Weiter mit Tag ${next.n}`, `تابع مع اليوم ${next.n}`)}
                      </Button>
                    </>
                  ) : (
                    <Button variant="secondary" className="mt-3 w-full sm:w-auto" onClick={() => goOn(null)}>{say('Go on', 'Weiter', 'متابعة')}</Button>
                  )}
                </div>
              )}

              {here && day.n !== here.n && open.length > 0 && (
                <button type="button" className={`${textButton} mt-1 block`} onClick={() => goOn(here.n)}>
                  {say(`Back to your day: day ${here.n}`, `Zurück zu Ihrem Tag: Tag ${here.n}`, `العودة إلى يومك: اليوم ${here.n}`)}
                </button>
              )}
              {here && day.n === here.n && earlier.length > 0 && (
                <button type="button" className={`${textButton} mt-1 block`} onClick={() => goOn(earlier[0].n)}>
                  {say(
                    `Still open from earlier days: ${tasksText(earlier.length, 'en')}. Show day ${earlier[0].n}`,
                    `Noch offen aus früheren Tagen: ${tasksText(earlier.length, 'de')}. Tag ${earlier[0].n} zeigen`,
                    `مهام لم تُنجز من أيام سابقة: ${earlier.length}. اعرض اليوم ${earlier[0].n}`,
                  )}
                </button>
              )}
            </Card>
          )}

          {ready && !day && (
            <Card className="p-5 sm:p-6">
              <h2 ref={dayHeading} tabIndex={-1} className="flex items-center gap-2 font-display text-2xl font-semibold leading-tight text-ink focus:outline-none">
                <CheckCircle2 className="h-6 w-6 shrink-0 text-siegel" aria-hidden="true" />
                {say(`All ${tasks.length} tasks are done.`, `Alle ${tasks.length} Aufgaben sind erledigt.`, `أنجزت جميع مهام الخطّة (${tasks.length}).`)}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-graphite">
                {say(
                  'Until your exam, repeat what you find hardest. The practice test shows you where you still lose points.',
                  'Wiederholen Sie bis zur Prüfung, was Ihnen am schwersten fällt. Der Übungstest zeigt Ihnen, wo Sie noch Punkte verlieren.',
                  'حتى موعد الامتحان، راجع ما تجد فيه أكبر صعوبة. يبيّن لك الاختبار التدريبي أين لا تزال تخسر نقاطًا.',
                )}
              </p>
              <Button to={plan.testHref} className="mt-4 w-full sm:w-auto">{say('Open the practice test', 'Übungstest öffnen', 'افتح الاختبار التدريبي')}</Button>
            </Card>
          )}
        </section>

        {ready && (
          <section className="mt-6">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-sm font-bold text-ink">{say('Your progress', 'Ihr Fortschritt', 'تقدّمك')}</h2>
              <p className="text-sm text-graphite">
                {say(`${finished} of ${tasks.length} tasks done`, `${finished} von ${tasks.length} Aufgaben erledigt`, `أنجزت ${finished} من ${tasks.length}`)}
              </p>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-pill bg-siegel-wash" role="progressbar" aria-label={say('Tasks done', 'Erledigte Aufgaben', 'المهام المنجزة')} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full rounded-pill bg-siegel transition-all motion-reduce:transition-none" style={{ width: `${percent}%` }} />
            </div>
          </section>
        )}

        <section className="mt-8">
          <h2 className="font-display text-xl font-semibold text-ink">{say('Who this plan is for', 'Für wen der Plan ist', 'لمن هذه الخطّة')}</h2>
          <p className="mt-2 text-[0.9375rem] leading-relaxed text-graphite">{lang === 'de' ? program.subtitle : words.lead[lang]}</p>
        </section>

        <section className="mt-8">
          <h2 className="font-display text-xl font-semibold text-ink">{say('Go straight to', 'Direkt zu', 'انتقل مباشرة إلى')}</h2>
          <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {doors.map(({ href, icon: Icon, label }) => (
              <li key={href}>
                <PlanLink href={href} className="flex h-full min-h-[4.5rem] flex-col justify-between gap-2 rounded-xl border border-rule bg-white p-3 text-sm font-bold leading-snug text-ink transition-colors hover:border-siegel hover:text-siegel-deep">
                  <Icon className="h-5 w-5 text-siegel" aria-hidden="true" />
                  {label}
                </PlanLink>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-8">
          <h2 className="font-display text-xl font-semibold text-ink">{say(`All ${days.length} days`, `Alle ${days.length} Tage`, `جميع الأيام (${days.length})`)}</h2>
          <div className="mt-3 space-y-3">
            {program.weeks.map((week, w) => {
              const weekDays = days.filter((d) => d.week === w);
              const all = weekDays.flatMap((d) => d.items);
              const [first, last] = [weekDays[0].n, weekDays[weekDays.length - 1].n];
              return (
                <details key={week.title} className="group/week rounded-xl border border-rule bg-white">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold leading-snug text-ink">{weekTitle(w)}</span>
                      <span className="mt-0.5 block text-sm text-graphite">
                        {[
                          say(`Days ${first} to ${last}`, `Tag ${first} bis ${last}`, `الأيام ${first}–${last}`),
                          ready && say(`${all.filter((i) => done.has(i.id)).length} of ${all.length} done`, `${all.filter((i) => done.has(i.id)).length} von ${all.length} erledigt`, `أنجزت ${all.filter((i) => done.has(i.id)).length} من ${all.length}`),
                        ].filter(Boolean).join(' · ')}
                      </span>
                    </span>
                    {ready && here?.week === w && <span className="shrink-0 rounded-pill bg-siegel-wash px-2.5 py-1 text-[0.75rem] font-bold text-siegel-deep">{say('You are here', 'Sie sind hier', 'أنت هنا')}</span>}
                    <ChevronDown className="h-5 w-5 shrink-0 text-graphite transition-transform group-open/week:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
                  </summary>
                  <div className="border-t border-rule px-4 pb-4">
                    <p className="mt-3 text-sm leading-relaxed text-graphite">{weekIntro(w)}</p>
                    <ol>
                      {weekDays.map((d) => (
                        <li key={d.n} className="mt-5">
                          <h3 className="border-b border-rule pb-1.5 text-sm font-bold text-siegel-deep">
                            {[dayName(d.n), d.spare && spareNote, minutesShort(d.minutes, lang)].filter(Boolean).join(' · ')}
                          </h3>
                          {rows(d, 'item')}
                        </li>
                      ))}
                    </ol>
                  </div>
                </details>
              );
            })}
          </div>
        </section>

        {/* Sticky, so that it is seen from whichever week the box was ticked in. */}
        {saveFailed && (
          <p role="alert" className="sticky bottom-[5.5rem] z-10 mt-6 rounded-xl border border-ink bg-accent-aprikose-wash p-3 text-sm font-semibold text-ink md:bottom-6">
            {say(
              'Your last tick was not saved. Check your internet connection and try again.',
              'Ihr letztes Häkchen wurde nicht gespeichert. Prüfen Sie Ihre Internetverbindung und versuchen Sie es noch einmal.',
              'لم تُحفظ علامتك الأخيرة. تحقّق من اتصالك بالإنترنت وحاول مرّة أخرى.',
            )}
          </p>
        )}

        <footer className="mt-10 border-t border-rule pt-6 text-sm leading-relaxed text-graphite">
          <p>
            {say(
              'Work at your own pace. The plan has one set of tasks for each day, but it does not run out. Each course is a separate one-time purchase. AI Practice is included for a limited time.',
              'Arbeiten Sie in Ihrem Tempo. Der Plan geht von einer Einheit pro Tag aus, aber er selbst läuft nicht ab. Jeder Kurs ist ein separater Einmalkauf. AI Practice ist für eine begrenzte Zeit enthalten.',
              'تعلّم بالسرعة التي تناسبك. تفترض الخطّة وحدة واحدة في اليوم، لكنّ الخطّة نفسها لا تنتهي. كلّ دورة تُشترى على حدة مرّة واحدة. تتضمّن الخطّة AI Practice لمدّة محدودة.',
            )}
          </p>
          <Link to="/subscription" className="mt-1 inline-flex min-h-11 items-center gap-1.5 font-bold text-siegel transition-colors hover:text-siegel-deep">
            {say('See your access and dates', 'Ihren Zugang und die Termine ansehen', 'اعرض وصولك والتواريخ')} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </footer>
      </div>
    </div>
  );
}

/** The one main button: the first open task of the day. */
function PlanLinkButton({ item, onOpen, children }) {
  const target = /^https:/.test(item.href)
    ? { href: item.href, target: '_blank', rel: 'noopener noreferrer' }
    : { ...(isStatic(item.href) ? { href: item.href } : { to: item.href }), onClick: onOpen };
  return <Button {...target} className="mt-4 w-full sm:w-auto">{children} <ArrowRight className="h-4 w-4" aria-hidden="true" /></Button>;
}
