import EditionRoom from '../components/course/room/EditionRoom.jsx';
import { roomHref } from '../lib/course/room.js';
import { editionPracticeTarget, editionSkill, editionSkills } from '../lib/course/editionSkills.js';
import { dashboardForCourse } from '../lib/course/anaScene.js';
import EditionDesk from '../components/course/EditionDesk.jsx';
import GuideCard from '../components/GuideCard.jsx';
import { finishedUnit } from '../lib/guideLesson.js';
import PlayerGuide from '../components/course/PlayerGuide.jsx';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useSubscription } from '../contexts/SubscriptionContext';
import { courseFolder, bookmark, editionRequest, editionStore } from '../lib/course/edition';
import { lessonStartLang, withDeviceChoices } from '../lib/course/deviceChoices.js';
import { carryFirstPart } from '../lib/course/firstPart.js';
import { loadResource } from '../lib/course/lessonFiles.js';
import { focusedPlace } from '../lib/courseLibrary.js';
import { LESSON_LANG_KEY } from '../lib/lesson/lessonLang.js';
import { sayIn } from '../lib/uiLanguage.js';
import useUiText from '../hooks/useUiText.js';
import Button from '../components/ui/Button.jsx';
import SEO from '../components/SEO';
import { SUPPORT_LINK } from '../data/navigation.js';
import { firstPartHref, firstPartOf } from '../data/firstParts.js';

const quiet = 'inline-flex min-h-11 items-center justify-center font-bold text-siegel underline-offset-4 hover:underline';

/** The account has no such course: what to do now, instead of one line on a white page. */
function NoCourse({ level, email, owned, onLogin, say }) {
  const code = level.toUpperCase();
  const again = window.location.search ? '/course/edition' + window.location.search + (window.location.hash || '') : '/course/edition';
  return <section data-no-course={owned ? 'closed' : 'none'} className="mx-auto max-w-lg px-5 py-12 text-center">
    <h1 className="font-display text-3xl font-semibold leading-tight text-siegel-deep">
      {owned ? say(`We can’t open your ${code} course right now.`, `Ihr Kurs ${code} lässt sich gerade nicht öffnen.`, `يتعذّر فتح دورتك ${code} حاليًا.`)
        : level ? say(`This account has no ${code} course.`, `Zu diesem Konto gehört kein Kurs ${code}.`, `دورة ${code} غير متاحة لهذا الحساب.`)
          : say('This account can’t open this page.', 'Dieses Konto kann diese Seite nicht öffnen.', 'لا يملك هذا الحساب صلاحية فتح الصفحة.')}
    </h1>
    {owned && <p className="mt-3 text-graphite">{say('Please try again. If it stays closed, write to us. We will look at your account.',
      'Bitte versuchen Sie es noch einmal. Bleibt der Kurs geschlossen, schreiben Sie uns. Wir sehen uns Ihr Konto an.', 'حاول مجددًا. إذا استمرّت المشكلة، راسلنا لنراجع حسابك.')}</p>}
    {!owned && email && <p className="mt-3 text-graphite">{say('You are logged in as', 'Sie sind angemeldet als', 'سجّلت الدخول باستخدام')}{' '}
      <bdi dir="ltr" translate="no" className="ph-no-capture font-bold [overflow-wrap:anywhere]">{email}</bdi></p>}
    <div className="mt-7 flex flex-col items-stretch gap-2">
      {owned ? <Button href={again}>{say('Try again', 'Noch einmal versuchen', 'حاول مرة أخرى')}</Button>
        : level ? <Button href={'/courses/' + level.replace('.', '-') + '/'}>{say(`See the ${code} course`, `Kurs ${code} ansehen`, `استعرض دورة ${code}`)}</Button>
          : <Button href="/dashboard">{say('My courses', 'Meine Kurse', 'دوراتي')}</Button>}
      {!owned && firstPartOf(level) && <Button variant="secondary" href={firstPartHref(level)}>{say('Try the first part free', 'Ersten Teil kostenlos testen', 'جرّب الجزء الأول مجانًا')}</Button>}
      {!owned && <Button variant="secondary" onClick={onLogin}>{say('Bought with another email? Log in again', 'Mit anderer E-Mail gekauft? Neu anmelden', 'اشتريت ببريد آخر؟ سجّل الدخول مجددًا')}</Button>}
      <a className={quiet} href={SUPPORT_LINK.href}>{say('Help', 'Hilfe', 'مساعدة')}</a>
    </div>
  </section>;
}

const SAVE = {
  saving: ['Saving…', 'Wird gespeichert…', 'جارٍ الحفظ…'],
  saved: ['Place saved', 'Lernstand gespeichert', 'حُفظ تقدّمك'],
  retry: ['Not saved yet · Retrying', 'Noch nicht gespeichert · Neuer Versuch läuft', 'لم يُحفظ التقدّم بعد · نعيد المحاولة'],
};

function Player({ id, level, email, onLogin }) {
  const node = useRef(null);
  const [skills, setSkills] = useState({});
  const { lang, say } = useUiText();
  const { hasFullCourse, billingVerified, loading } = useSubscription();
  // 'opening' | 'failed' (no connection) | 'refused' (not this account) | '' (the lesson is there)
  const [status, setStatus] = useState('opening');
  const [save, setSave] = useState('');
  // The words around the lesson follow the DE / EN switch inside it. The Arabic
  // website keeps them in Arabic; the lesson itself stays as it was written.
  const [reading, setReading] = useState(lang);
  const [lessonLang, setLessonLang] = useState(() => lessonStartLang(lang));
  const frameLang = lessonLang === 'de' ? 'de' : reading === 'ar' ? 'ar' : 'en';
  const frame = sayIn(frameLang);
  const [hash, setHash] = useState(() => window.location.hash || '');
  const [places, setPlaces] = useState({});
  const back = dashboardForCourse(level, frameLang, hash || (places.recent ? '#' + places.recent : ''), window.location.search);
  useEffect(() => {
    const root = node.current;
    if (status || !root?.querySelectorAll) return;
    const update = () => {
      // History replacements by the lesson engine do not emit hashchange.
      setHash(window.location.hash || '');
      for (const link of root.querySelectorAll('a[href="/dashboard"], a[data-return-to-courses]')) {
        link.dataset.returnToCourses = '';
        if (link.getAttribute('href') !== back) link.setAttribute('href',back);
      }
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(root,{subtree:true,childList:true});
    window.addEventListener('hashchange', update);
    window.addEventListener('popstate', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('hashchange', update);
      window.removeEventListener('popstate', update);
    };
  }, [back,status]);
  const site = useRef(lang);
  useEffect(() => {
    const folder = courseFolder(level);
    const owned = [], pending = new Map();
    let mounted, stopped = false, timer, saving = false, renew, checking = false;
    const clear = () => {
      stopped = true;
      clearTimeout(timer);
      clearInterval(renew);
      const unmount = mounted;
      mounted = null;
      if (unmount) queueMicrotask(unmount);
      owned.forEach(el => el.remove());
      for (const name of ['__dmEdition','__dmCourseAudio','__dmPracticeSamples','__dmPeople']) delete window[name];
    };
    const fail = err => {
      if (stopped) return;
      clear();
      setStatus(err?.status === 403 ? 'refused' : 'failed');
    };
    async function flush() {
      if (saving || !pending.size || stopped) return;
      const batch = Object.fromEntries([...pending].slice(0, 24));
      saving = true;
      let delay = 100;
      try {
        await editionRequest(id, 'save', batch, true, level);
        for (const [k,v] of Object.entries(batch)) if (pending.get(k) === v) pending.delete(k);
        if (!stopped) setSave(pending.size ? 'saving' : 'saved');
      } catch (e) {
        if (e.status === 401 || e.status === 403) return fail(e);
        delay = 6000;
        if (!stopped) setSave('retry');
      } finally {
        saving = false;
        if (!stopped && pending.size) timer = setTimeout(flush, delay);
      }
    }
    function changed(key, raw) {
      const value = bookmark(key, raw);
      if (stopped || value === undefined) return;
      if (key.startsWith('dm_lesson_run:')) setSkills(prev => ({ ...prev, [key]: editionSkill(value) }));
      if (key === 'recent' || key.startsWith('pilot-recap-')) {
        setPlaces(previous => ({ ...previous, [key]: value }));
      }
      pending.set(key, value);
      setSave('saving');
      clearTimeout(timer);
      timer = setTimeout(flush, 240);
    }
    async function check() {
      if (checking || stopped || !mounted) return;
      checking = true;
      try { await editionRequest(id, 'renew', null, false, level); }
      catch (e) { fail(e); }
      finally { checking = false; }
    }
    const resume = () => { if (document.hidden) flush(); else check(); };
    const restore = event => { if (event.persisted) window.location.reload(); };
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('pageshow', restore);
    window.addEventListener('pagehide', flush);
    (async () => {
      const saved = await editionRequest(id, 'open', null, false, level);
      if (stopped) return;
      // A buyer who took the free first part on this device goes on after it, unless the account has a place already.
      const carried = level ? carryFirstPart(level, saved) : {};
      setSkills(editionSkills(saved));
      setPlaces(Object.fromEntries(Object.entries(saved).filter(([key]) => key === 'recent' || key.startsWith('pilot-recap-'))));
      const local = withDeviceChoices(editionStore({ ...saved, ...carried }, changed), {
        siteLang: site.current, arabicSite: site.current === 'ar',
        onChoice: (key, value) => { if (key === LESSON_LANG_KEY && !stopped) setLessonLang(value); }
      });
      window.__dmEdition = { local, tab: editionStore({}, () => {}) };
      await Promise.all([loadResource('script',folder + 'engine/recordings.js',owned),
        loadResource('link',folder + 'engine/entry.css',owned)]);
      if (stopped) return;
      const source = folder + 'engine/main.js';
      const player = await import(/* @vite-ignore */ source);
      if (stopped) return;
      // Only the combined edition accepts a focus. Its normal session check
      // has already succeeded. An explicit lesson hash still takes precedence.
      const focus = new URLSearchParams(window.location.search).get('focus');
      if (!level && focus && !window.location.hash) {
        const path = focusedPlace(focus, saved.recent);
        if (path) window.history.replaceState(window.history.state, '', '#' + path);
      }
      mounted = player.mount(node.current, carried.recent || saved.recent);
      for (const [key, value] of Object.entries(carried)) changed(key, value);
      setStatus('');
      renew = setInterval(check, 180000);
    })().catch(fail);
    return () => {
      if (!stopped) { flush(); clear(); }
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('pageshow', restore);
      document.removeEventListener('visibilitychange', resume);
    };
  }, [id, level]);
  const unit = editionPracticeTarget(level, hash || '#' + places.recent);
  const params = new URLSearchParams(window.location.search);
  const activeLevel = level || unit?.level || /^#\/learn\/([ab][12])([12])\//.exec(hash)?.slice(1).join('.') || params.get('focus');
  const courseHome = activeLevel && /^[ab][12]\.[12]$/.test(activeLevel)
    ? roomHref(activeLevel, level ? 'edition' : 'combined', params.get('via'), frameLang, params) : null;
  const refused = status === 'refused' && !loading;
  // The server refuses, although this account holds the course: never tell a buyer that there is none.
  const holds = refused && Boolean(level) && billingVerified !== false && hasFullCourse(level);
  return <div className="min-h-screen bg-paper text-ink">
    {status ? <div data-course-frame="" lang={frameLang} dir={frameLang === 'ar' ? 'rtl' : 'ltr'} translate="no" className="mx-auto max-w-6xl px-4 text-sm">
      <a className="inline-flex min-h-11 items-center font-bold text-siegel" href={back}>{frame('← My courses', '← Meine Kurse', '→ دوراتي')}</a>
    </div> : <EditionDesk courseHome={courseHome} userId={id} lang={frameLang} back={back} level={level} hash={hash} places={places}
      saveLabel={save && frame(...SAVE[save])} />}
    {refused ? <NoCourse level={level} email={email} owned={holds} onLogin={onLogin} say={say} />
      : status && <div className="mx-auto max-w-lg p-6 text-center" role="status">
        {status === 'failed' ? say('We couldn’t open your courses. Check your connection and try again.', 'Ihre Kurse konnten nicht geöffnet werden. Prüfen Sie Ihre Verbindung und versuchen Sie es noch einmal.', 'تعذّر فتح دوراتك. تحقّق من اتصالك وحاول مجددًا.')
          : say('Opening your courses…', 'Ihre Kurse werden geöffnet…', 'جارٍ فتح دوراتك…')}
        {status === 'failed' && <a className="block p-3 font-bold text-siegel" href={level ? "/course/edition?level=" + level : "/course/edition"}>{say('Try again', 'Noch einmal versuchen', 'حاول مرة أخرى')}</a>}</div>}
    {/* The lesson is written from left to right and brings its own Arabic help. data-course-player keeps the
        Arabic word list of the website out of it (astro-site/arabic.js). */}
    <div className="ed-layout" dir={frameLang === 'ar' ? 'rtl' : 'ltr'}>
      {!status && <PlayerGuide unit={unit} skill={unit?.run ? skills[unit.run] : null} host={node} level={level} language={frameLang} onLanguage={setReading} />}
      <div ref={node} hidden={!!status} dir="ltr" lang={lessonLang} data-course-player="" />
    </div>
    {!status && finishedUnit(unit, places) &&
      <GuideCard level={unit.level} nr={Number(unit.chapter)} lang={frameLang} />}
  </div>;
}

export default function EditionPage() {
  const { user, signOut } = useAuth();
  const params = new URLSearchParams(window.location.search);
  const level = params.get('level') || '';
  const focus = level || params.get('focus');
  const room = params.has('tab') && !window.location.hash && /^[ab][12]\.[12]$/.test(focus);
  const { hasFullCourse, billingVerified, loading } = useSubscription();
  const { say } = useUiText();
  if (level && !/^(a2|b[12])\.[12]$/.test(level)) return <a href="/dashboard">Back to dashboard</a>;
  return <><SEO title="My courses" description="Continue your German lessons." path="/course/edition" noindex />
    {/* After signOut, ProtectedRoute opens the login page and brings the learner back to this address. */}
    {user && room && <EditionRoom key={user.id + ':' + level + ':' + focus} id={user.id} level={focus} combined={!level}
      denied={!loading && <NoCourse level={focus} email={user.email} owned={billingVerified !== false && hasFullCourse(focus)} onLogin={signOut} say={say} />} />}
    {user && !room && <Player key={user.id + level} id={user.id} level={level} email={user.email} onLogin={signOut} />}</>;
}
