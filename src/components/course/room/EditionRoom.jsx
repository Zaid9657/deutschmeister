import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { outlines } from '../../../data/courseOutlines.js';
import { curriculumFor } from '../../../data/curricula/index.js';
import { courseDestination } from '../../../lib/courseLibrary.js';
import { editionRequest } from '../../../lib/course/edition.js';
import { editionItems, roomNavigation } from '../../../lib/course/room.js';
import { stepLabel } from '../../../lib/course/roomText.js';
import { dashboardForCourse } from '../../../lib/course/anaScene.js';
import { sayIn, uiLanguage } from '../../../lib/uiLanguage.js';
import { useScreenTitle } from '../../../hooks/useScreenTitle.js';
import { useLessonLang } from '../../../lib/lesson/lessonLang.js';
import { useSubscription } from '../../../contexts/SubscriptionContext';
import Logo from '../../Logo.jsx';
import { GuideLink } from '../../GuideLink.jsx';
import LangToggle from '../../lesson/LangToggle.jsx';
import Button from '../../ui/Button.jsx';
import { CourseHeader, CourseAbout, LessonHero, NextIcon, StopIcon, StepTitle } from './CourseRoom.jsx';
import { CourseLayout, StudyAside } from './CourseLayout.jsx';
import { RoomPanel } from './RoomPanel.jsx';

// The ordinary edition URL still resumes the engine. A tab URL explicitly opens
// the course, after exactly the same server check, without mounting the engine
// or writing 'recent'. A combined seat must never read a single buyer's store.
export default function EditionRoom({ id, level, combined, denied }) {
  const [search, setSearch] = useSearchParams();
  const navigation = roomNavigation(search, setSearch);
  const { tab } = navigation;
  const [lessonLang] = useLessonLang();
  const lang = uiLanguage(lessonLang);
  const say = sayIn(lang);
  useScreenTitle(null, lang);
  const { profile } = useSubscription();
  const [snapshot, setSnapshot] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState('loading');
  useEffect(() => {
    let live = true;
    const load = () => {
      setStatus('loading');
      editionRequest(id, 'open', null, false, combined ? '' : level).then(saved => {
        if (!live) return;
        if (!saved || typeof saved !== 'object' || Array.isArray(saved)) throw new Error('No snapshot');
        // Only structural progress belongs on the course home.
        setSnapshot(Object.fromEntries(Object.entries(saved).filter(([k]) => k === 'recent' || k.startsWith('pilot-recap-'))));
        setStatus('ready');
      }).catch(e => { if (live) setStatus(e.status === 403 ? 'denied' : 'error'); });
    };
    load();
    const restore = event => { if (event.persisted) load(); };
    window.addEventListener('pageshow', restore);
    return () => { live = false; window.removeEventListener('pageshow', restore); };
  }, [attempt, id, level, combined]);
  const back = dashboardForCourse(level, lang, '', '');
  const base = courseDestination(level, combined) + (lang === 'ar' ? '&ui=ar' : '');
  const titles = outlines[level]?.lessons || curriculumFor(level).lektionen.map(x => x.title);
  const items = snapshot && editionItems(level, titles, snapshot, base);
  const next = items?.find(x => x.state === 'current');
  const recent = items?.find(x => x.resume);
  const featured = next || recent || items?.[0];
  const scope = (combined ? 'combined:' : 'edition:') + level + '/' + id;
  const plan = base + '#/learn/' + level.replace('.', '') + '/00/plan';
  const facts = items && say(`${titles.length} chapters · ${items.length} units`, `${titles.length} Kapitel · ${items.length} Einheiten`, `${titles.length} فصلًا · ${items.length} وحدة`);
  return <div dir={lang === 'ar' ? 'rtl' : 'ltr'} lang={lang} translate="no" data-course-frame="">
    <nav className="border-b border-rule" aria-label={say('Course navigation', 'Kursnavigation', 'تصفّح الدورة')}>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Logo face="chrome" wordmarkClassName="hidden sm:inline" />
        <a href={back} className="inline-flex min-h-11 items-center gap-2 font-bold text-siegel"><ArrowLeft size={18} className="cr-arrow" />{say('My courses', 'Meine Kurse', 'دوراتي')}</a>
        <GuideLink lang={lang} />
      </div>
    </nav>
    {status === 'denied' ? denied : status !== 'ready' ?
      <div className="course-room" role="status">{status === 'loading' ? say('Opening your course…', 'Kurs wird geöffnet…', 'جارٍ فتح الدورة…') : <>
        <p>{say('Could not load your course.', 'Der Kurs konnte nicht geladen werden.', 'تعذّر تحميل دورتك.')}</p>
        <Button onClick={() => setAttempt(n => n + 1)}>{say('Try again', 'Erneut versuchen', 'حاول مجددًا')}</Button>
      </>}</div> :
      <div className="course-room">
        <CourseHeader {...navigation} level={level} lang={lang} controls={<LangToggle syncQuery />} />
        <CourseLayout {...navigation} level={level} lang={lang} scope={scope} items={items} exam={profile?.exam_date}>
        <StudyAside />
        <RoomPanel>
          {tab === 'lessons' && <>
            <LessonHero level={level} item={featured}>
              <div className="cr-eyebrow">{!next ? say('Review', 'Wiederholen', 'مراجعة') : next.resume ?
                say('Resume', 'Fortsetzen', 'تابع من حيث توقّفت') : say('Up next', 'Als Nächstes', 'الخطوة التالية')} · <bdi>{stepLabel(featured, lang)}</bdi></div>
              <h2><StepTitle level={level} item={featured} lang={lang} /></h2>
              <p>{facts}</p>
              <Button href={featured.href} size="lg" data-unit={featured.id}>
                {featured.done ? say('Review unit', 'Einheit wiederholen', 'راجع الوحدة') : featured.resume ? say('Resume', 'Fortsetzen', 'تابع الدرس') : say('Start unit', 'Einheit starten', 'ابدأ الوحدة')} <NextIcon />
              </Button>
              {next && recent?.done && <a className="inline-flex min-h-11 items-center font-bold underline" href={recent.href}>
                {say('Return to', 'Zurück zu', 'العودة إلى')} <bdi className="ms-1">{recent.id}</bdi>
              </a>}
            </LessonHero>
            <div className="cr-list-head">
              <h2>{say('Course materials', 'Kursmaterial', 'محتوى الدورة')}</h2>
              <a className="inline-flex min-h-11 items-center font-bold underline" href={plan}>{say('Open player plan', 'Kursplan im Lernprogramm', 'خطة الدورة في المشغّل')}</a>
            </div>
            {titles.map((title, i) => {
              const chapter = items.filter(x => Number(x.chapter) === i + 1);
              return <section className="cr-group" key={i}>
                <div className="cr-group-head">
                  <strong>{say('Chapter', 'Kapitel', 'الفصل')} {i + 1} · <bdi lang="de" dir="ltr">{title}</bdi></strong>
                  <bdi dir="ltr">{chapter.filter(x => x.done).length} / {chapter.length}</bdi>
                </div>
                <div className="cr-unit-links">
                  {chapter.map(item => <a key={item.id} href={item.href} data-state={item.state}>
                    <StopIcon item={item} />
                    <span>{stepLabel(item, lang)}</span>
                    {item.done && <span className="sr-only">{say('Done', 'Abgeschlossen', 'مكتمل')}</span>}
                    {item.state === 'current' && <span>{say('Next', 'Weiter', 'التالي')}</span>}
                  </a>)}
                </div>
              </section>;
            })}
          </>}
          {tab === 'about' && <CourseAbout {...{ level, lang, facts }}>
            <p>{say('Open a unit to study or review it. Your course player keeps your place and runs the assessments.',
              'Öffnen Sie eine Einheit zum Lernen oder Wiederholen. Das Lernprogramm merkt sich Ihren Stand und führt Sie durch die Tests.',
              'افتح أي وحدة للدراسة أو المراجعة. يحفظ مشغّل الدورة موضعك ويعرض الاختبارات ضمن الدروس.')}</p>
            <a href={plan} className="inline-flex min-h-11 items-center font-bold underline">{say('Course plan', 'Kursplan', 'خطة الدورة')}</a>
          </CourseAbout>}
        </RoomPanel>
        </CourseLayout>
      </div>}
  </div>;
}
