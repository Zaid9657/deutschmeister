import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { courseForLevel, PRICE_TAX_NOTE, PRICE_TAX_NOTE_AR, PRICE_TAX_NOTE_DE } from '../data/pricing.js';
import { trackPaywallShown } from '../lib/funnelTracking';
import { beyondFreeLektionen, freeLektionen } from '../config/freeTier.js';
import { firstPartHref, firstPartOf } from '../data/firstParts.js';
import { curriculumFor } from '../data/curricula/index.js';
import { courseHome } from '../lib/courseFlow.js';
import { examDoor } from '../lib/examDoor.js';
import { courseContentsLine, doorLead, doorTitle, packCopy } from '../lib/examDoorCopy.js';
import { SUPPORT_LINK } from '../data/navigation.js';
import useUiText from '../hooks/useUiText.js';
import CourseBuyAction from './course/CourseBuyAction.jsx';
import ExamPackAction from './course/ExamPackAction.jsx';
import KeepProgressLink from './course/KeepProgressLink.jsx';
import LessonGoals from './course/LessonGoals.jsx';
import CoursePrice from './CoursePrice.jsx';
import Button from './ui/Button';
import Card from './ui/Card.jsx';
import SkillPreview from './SkillPreview.jsx';
import { skillPreview } from '../lib/skillPreview.js';

const LINK = 'inline-flex min-h-11 items-center text-siegel-deep underline underline-offset-2';

export default function LockedContentOverlay({ level }) {
  const { i18n } = useTranslation();
  const { lang, say } = useUiText();
  const { user } = useAuth();
  const location = useLocation();
  const course = courseForLevel(level);
  const courseStep = beyondFreeLektionen(location.pathname);
  const curriculum = courseStep ? curriculumFor(level) : null;
  const free = freeLektionen(level);
  // The Lektion somebody chose: the lock says what it is about (2026-12-26). A checkpoint has no can-dos of its own.
  const lessonNr = courseStep ? /\/l\/(\d+)/.exec(location.pathname)?.[1] : null;
  const paidLessons = curriculum?.lektionen.filter((l) => l.nr > free).length;
  // An exam plan, a practice test or a course's final test: name what was chosen.
  const door = course ? examDoor(location.pathname) : null;
  const preview = course && !door && skillPreview(location.pathname, level);
  const OfferHeading = preview ? 'h2' : 'h1';
  const pack = door?.pack ? packCopy(door, lang) : null;
  useEffect(() => { trackPaywallShown(level || 'unknown', { surface: 'lock' }); }, [level]);

  const heading = door ? doorTitle(door, lang)
    : course ? say(`${course.code} course`, `Kurs ${course.code}`, `دورة ${course.code}`)
      : say('This page is not open', 'Diese Seite ist nicht geöffnet', 'هذه الصفحة غير مفتوحة');
  const taxNote = say(PRICE_TAX_NOTE, PRICE_TAX_NOTE_DE, PRICE_TAX_NOTE_AR);

  const login = !user && <Button to="/login" state={{ from: location }}
    variant={pack || courseStep || preview ? 'ghost' : 'secondary'} size={preview ? 'sm' : 'md'} className={preview ? '' : 'mt-3'}>
    {door
      ? say('Already bought it? Log in', 'Schon gekauft? Anmelden', 'اشتريت من قبل؟ سجّل الدخول')
      : say('Log in', 'Anmelden', 'تسجيل الدخول')}
  </Button>;

  // Price and button first, the small print after them: on a phone the button has to be on the first screen.
  const courseOffer = course && <>
    <p className="mt-4"><CoursePrice level={level} language={lang} /></p>
    {!pack && <p className="mt-1 text-sm text-graphite" data-price-tax-note>{taxNote}</p>}
    {course.comingSoon && <p>{say('Coming next', 'Bald verfügbar')}</p>}
    <CourseBuyAction level={level} language={i18n.language} surface="lock" second={Boolean(pack)} />
    {door
      ? <p className="mt-4 text-sm leading-relaxed text-graphite">{courseContentsLine(level, curriculumFor(level), lang)}</p>
      : <p className="mt-4 text-sm leading-relaxed text-graphite">{say(`Pay once for this course only, with ${course.proDays} days of AI Practice included.`, `Einmal zahlen. Nur dieser Kurs, mit ${course.proDays} Tagen AI Practice inklusive.`)}</p>}
  </>;

  return <div className={`min-h-screen flex bg-paper px-4 pb-12 pt-24 font-body text-ink ${preview ? 'flex-col items-center justify-start gap-6 lg:flex-row lg:items-start lg:justify-center' : 'items-center justify-center'}`}>
    {preview && <SkillPreview preview={preview} say={say} login={login} />}
    <Card className={`w-full p-6 sm:p-8 ${lessonNr ? 'text-start' : 'text-center'} ${door ? 'max-w-lg' : 'max-w-md'}`}>
      <OfferHeading className="font-display text-2xl font-semibold leading-tight text-ink">{heading}</OfferHeading>
      {door && <p className="mt-3 leading-relaxed text-graphite">{doorLead(door, level, lang)}</p>}
      {pack && <>
        <section className="mt-6 rounded-xl border-2 border-siegel bg-siegel-wash p-5 text-start" data-lock-offer={door.pack.key}>
          <h2 className="font-display text-xl font-semibold text-ink">{pack.name}</h2>
          <p className="mt-1 font-bold text-ink">{pack.price}</p>
          <p className="mt-2 text-sm leading-relaxed text-ink">{pack.contents}</p>
          <p className="mb-4 mt-1 text-sm leading-relaxed text-graphite">{pack.fit}</p>
          <ExamPackAction pack={door.pack} name={pack.name} />
        </section>
        <section className="mt-4 rounded-xl border border-rule bg-white p-5 text-start" data-lock-offer={course.key}>
          <h2 className="font-display text-xl font-semibold text-ink">{say(`${course.code} course`, `Kurs ${course.code}`, `دورة ${course.code}`)}</h2>
          {courseOffer}
        </section>
        <p className="mt-4 text-sm leading-relaxed text-graphite" data-price-tax-note>{say('Each one is paid once, with no subscription.', 'Jedes Angebot zahlen Sie einmal, ohne Abo.', 'كلا الخيارين دفعة واحدة، دون اشتراك.')} {taxNote}</p>
      </>}
      {course && !pack && <>
        {lessonNr && <LessonGoals level={level} nr={lessonNr} lang={lang} className="mt-4 border-t border-rule pt-4" />}
        {!door && !curriculum && <p className="mt-4 leading-relaxed text-graphite">{courseContentsLine(level, curriculumFor(level), lang)}</p>}
        {courseOffer}
        {curriculum && <p className="mt-2 text-sm leading-relaxed text-graphite">{say(
          `Lesson ${free} stays free to revisit; your purchase opens the remaining ${paidLessons} lessons and ${curriculum.checkpoints.length} checkpoints${curriculum.testSlug ? ', plus the final test' : ''}.`,
          `Lektion ${free} bleibt für Sie kostenlos zugänglich; mit dem Kauf öffnen Sie die übrigen ${paidLessons} Lektionen und ${curriculum.checkpoints.length} Checkpoints${curriculum.testSlug ? ' sowie den Abschlusstest' : ''}.`,
        )}</p>}
        {firstPartOf(level) && <Button href={firstPartHref(level)} variant="secondary" className="mt-3" data-free-part={level}>{say('Try the first part free', 'Ersten Teil kostenlos testen', 'جرّب الجزء الأول مجانًا')}</Button>}
        {!courseStep && !preview && <p className="mt-3 text-sm"><a href={`/courses/${level.replace('.', '-')}/`} className={LINK}>{say(`See what is in the ${course.code} course`, `Kurs ${course.code} ansehen`, `اطّلع على محتوى دورة ${course.code}`)}</a></p>}
        {courseStep && !user && <KeepProgressLink door="lock" level={level} lang={lang} className="mt-5" />}
        {courseStep && <div className={`mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm ${lessonNr ? '' : 'justify-center'}`}>
          <Link to={courseHome(level)} className={LINK}>{say('Back to the course', 'Zurück zum Kurs')}</Link>
          <Link to={SUPPORT_LINK.href} className={LINK}>{say(SUPPORT_LINK.labelEn, SUPPORT_LINK.labelDe)}</Link>
        </div>}
      </>}
      {!preview && login}
      {!course && <p className="mt-4 text-sm"><a href="/pruefung/" className={LINK}>{say('See all exams', 'Alle Prüfungen ansehen', 'عرض جميع الامتحانات')}</a></p>}
      {door?.examPage && <div className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-1 border-t border-rule pt-3 text-sm">
        <a href={door.examPage} className={LINK}>{say('Back to the exam page', 'Zurück zur Prüfungsseite', 'العودة إلى صفحة الامتحان')}</a>
        {door.guide && <a href={door.guide} className={LINK}>{say('Free guide to the exam', 'Kostenloser Leitfaden zur Prüfung', 'دليل مجاني للامتحان')}</a>}
      </div>}
    </Card>
  </div>;
}
