import Logo from '../components/Logo.jsx';
import { editionUnit, editionSkill, editionSkills } from '../lib/course/editionSkills.js';
import GuideCard from '../components/GuideCard.jsx';
import PlayerGuide from '../components/course/PlayerGuide.jsx';
import { useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSubscription } from '../contexts/SubscriptionContext';
import { editionStore } from '../lib/course/edition';
import { lessonStartLang, withDeviceChoices } from '../lib/course/deviceChoices.js';
import { finishFirstPart, keepFirstPart, readFirstPart } from '../lib/course/firstPart.js';
import { courseDestination } from '../lib/courseLibrary.js';
import { LESSON_LANG_KEY } from '../lib/lesson/lessonLang.js';
import { trackFirstPart } from '../lib/funnelTracking.js';
import { loadResource } from '../lib/course/lessonFiles.js';
import { firstPartHref, firstPartOf } from '../data/firstParts.js';
import { sayIn } from '../lib/uiLanguage.js';
import useUiText from '../hooks/useUiText.js';
import FirstPartOver from '../components/course/FirstPartOver.jsx';
import Button from '../components/ui/Button.jsx';
import SEO from '../components/SEO';

function Player({ id, level, part }) {
  const node = useRef(null);
  const [skills, setSkills] = useState({});
  const { lang, say } = useUiText();
  const [status, setStatus] = useState('opening'); // 'opening' | 'failed' | '' (the lesson is there)
  const [kept, setKept] = useState(false);
  const [over, setOver] = useState(false);
  // As in the course itself: the words around the lesson follow its DE / EN switch, the Arabic website stays Arabic.
  const [reading, setReading] = useState(lang);
  const [lessonLang, setLessonLang] = useState(() => lessonStartLang(lang));
  const frameLang = lessonLang === 'de' ? 'de' : reading === 'ar' ? 'ar' : 'en';
  const frame = sayIn(frameLang);
  const site = useRef(lang);
  const coursePage = (lang === 'ar' ? '/ar' : '') + '/courses/' + level.replace('.', '-') + '/';
  const code = level.toUpperCase();
  useEffect(() => {
    const folder = '/lesson-files/' + level.replace('.', '') + '-first/';
    const owned = [];
    let mounted, stopped = false;
    const clear = () => {
      stopped = true;
      const unmount = mounted;
      mounted = null;
      if (unmount) queueMicrotask(unmount);
      owned.forEach(el => el.remove());
      for (const name of ['__dmEdition','__dmCourseAudio','__dmPracticeSamples','__dmPeople']) delete window[name];
    };
    (async () => {
      const { places, done } = readFirstPart(level);
      let finished = done;
      setSkills(editionSkills(places));
      const changed = (key, value) => {
        if (stopped) return;
        if (key.startsWith('dm_lesson_run:')) setSkills(prev => ({ ...prev, [key]: editionSkill(value) }));
        if (keepFirstPart(level, key, value)) setKept(true);
      };
      const local = withDeviceChoices(editionStore(places, changed), {
        siteLang: site.current, accountId: id,
        onChoice: (key, value) => { if (key === LESSON_LANG_KEY && !stopped) setLessonLang(value); }
      });
      window.__dmEdition = {
        local, tab: editionStore({}, () => {}),
        // The lesson hands over where the break after part 1 stands in the course.
        end(slot) {
          if (!slot || stopped) return;
          if (!finished) { finished = true; finishFirstPart(level); trackFirstPart('finished', level); }
          setOver(true);
        },
        // A link to the plan or to another unit: those belong to the course.
        leave() { window.location.assign(coursePage); }
      };
      await Promise.all([loadResource('script', folder + 'engine/recordings.js', owned),
        loadResource('link', folder + 'engine/entry.css', owned)]);
      if (stopped) return;
      const source = folder + 'engine/main.js';
      const player = await import(/* @vite-ignore */ source);
      if (stopped) return;
      mounted = player.mount(node.current);
      setStatus('');
      if (!done && !Object.keys(places).length) trackFirstPart('opened', level);
    })().catch(() => { if (!stopped) { clear(); setStatus('failed'); } });
    return () => { if (!stopped) clear(); };
  }, [id, level, coursePage]);
  const unit = editionUnit(level, '#/learn/' + level.replace('.', '') + '/01/a');
  return <div className="min-h-screen bg-paper font-body text-ink">
    <div data-course-frame="" lang={frameLang} dir={frameLang === 'ar' ? 'rtl' : 'ltr'} translate="no" className="ed-sample border-b border-rule bg-white text-siegel-deep">
      <a className="inline-flex min-h-11 items-center gap-3 font-bold" href={coursePage}><span dir="ltr"><Logo to={null} face="chrome" wordmarkClassName="hidden lg:inline" /></span>{frame(`← ${code} course`, `← Kurs ${code}`, `→ دورة ${code}`)}</a>
      <span className="font-bold">{frame(`First part, free · about ${part.minutes} minutes`, `Erster Teil, kostenlos · etwa ${part.minutes} Minuten`, `الجزء الأول مجاني · حوالي ${part.minutes} دقيقة`)}</span>
      <span role="status">{kept && !over && frame('Your place is kept on this device', 'Ihre Stelle bleibt auf diesem Gerät gespeichert', 'مكانك محفوظ على هذا الجهاز')}</span>
    </div>
    {status && <div className="mx-auto max-w-lg p-6 text-center" role="status">
      {status === 'failed' ? say('We couldn’t open the lesson. Check your connection and try again.', 'Die Lektion konnte nicht geöffnet werden. Prüfen Sie Ihre Verbindung und versuchen Sie es noch einmal.', 'تعذّر فتح الدرس. تحقّق من اتصالك وحاول مرة أخرى.')
        : say('Opening the lesson…', 'Die Lektion wird geöffnet…', 'جارٍ فتح الدرس…')}
      {status === 'failed' && <a className="block p-3 font-bold text-siegel" href={firstPartHref(level) + (lang === 'ar' ? '&ui=ar' : '')}>{say('Try again', 'Noch einmal versuchen', 'حاول مرة أخرى')}</a>}
    </div>}
    {over && !status && <>
      <FirstPartOver siteLang={lang} level={level} part={part} lang={frameLang} say={frame} />
      <GuideCard level={level} nr={1} lang={frameLang} />
    </>}
    <div className="ed-layout" dir={frameLang === 'ar' ? 'rtl' : 'ltr'}>
      {!status && !over && <PlayerGuide unit={unit} skill={skills[unit.run]} host={node} level={level} language={frameLang} onLanguage={setReading} />}
      <div ref={node} hidden={!!status || over} dir="ltr" lang={lessonLang} data-course-player="" />
    </div>
  </div>;
}

/** /course/first?level=a2.1: the first part of a course from A2.1 to B2.2, free and without an account. */
export default function FirstPartPage() {
  const { user, loading: signingIn } = useAuth();
  const { hasFullCourse, courseSeat, loading } = useSubscription();
  const { say } = useUiText();
  const level = new URLSearchParams(window.location.search).get('level') || '';
  const part = firstPartOf(level);
  const seo = <SEO title="Free first part" description="Try the first part of a German course." path="/course/first" noindex />;
  if (!part) return <>{seo}<div className="mx-auto max-w-lg px-5 py-12 text-center font-body text-ink">
    <h1 className="font-display text-3xl font-semibold leading-tight text-siegel-deep">{say('There is no free part here.', 'Hier gibt es keinen kostenlosen Teil.', 'لا يوجد جزء مجاني هنا.')}</h1>
    <Button className="mt-6" href="/courses/">{say('See all courses', 'Alle Kurse ansehen', 'عرض كل الدورات')}</Button>
  </div></>;
  // A buyer goes to the course itself. Only a signed-in learner waits for that answer.
  if (signingIn || (user && loading)) return <>{seo}<p role="status" className="p-6 text-center">{say('Opening the lesson…', 'Die Lektion wird geöffnet…', 'جارٍ فتح الدرس…')}</p></>;
  if (user && hasFullCourse(level)) return <Navigate to={courseDestination(level, courseSeat)} replace />;
  return <>{seo}<Player key={level + ':' + (user?.id || 'guest')} id={user?.id} level={level} part={part} /></>;
}
