import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { courseForLevel, PRICE_TAX_NOTE, PRICE_TAX_NOTE_DE } from '../data/pricing.js';
import { trackPaywallShown } from '../lib/funnelTracking';
import { beyondFreeLektionen, freeLektionen } from '../config/freeTier.js';
import { curriculumFor } from '../data/curricula/index.js';
import { courseHome } from '../lib/courseFlow.js';
import { SUPPORT_LINK } from '../data/navigation.js';
import CourseBuyAction from './course/CourseBuyAction.jsx';
import CoursePrice from './CoursePrice.jsx';
import Button from './ui/Button';
import Card from './ui/Card.jsx';
import { examTrialLockCopy } from '../lib/examTrialLock.js';

export default function LockedContentOverlay({ level, examTrack = null }) {
  const { i18n } = useTranslation();
  const { user } = useAuth();
  const location = useLocation();
  const isGerman = i18n.language === 'de';
  const course = courseForLevel(level);
  const courseStep = beyondFreeLektionen(location.pathname);
  const curriculum = courseStep ? curriculumFor(level) : null;
  const free = freeLektionen(level);
  const paidLessons = curriculum?.lektionen.filter((l) => l.nr > free).length;
  useEffect(() => { trackPaywallShown(level || 'unknown', { surface: 'lock' }); }, [level]);
  // A signed-out visitor on an exam test a trial opens: the true way in, no course, no price.
  if (examTrack) {
    const copy = examTrialLockCopy(examTrack.nameDe, isGerman ? 'de' : 'en');
    return <div className="min-h-screen flex items-center justify-center bg-paper px-4 py-12">
      <Card className="p-8 max-w-md w-full text-center">
        <h2 className="font-display text-2xl">{copy.title}</h2>
        <p className="mt-4 leading-relaxed">{copy.body}</p>
        <p className="mt-3 text-sm">{copy.note}</p>
        <Button to="/signup" state={{ from: location }} className="mt-5">{copy.primary}</Button>
        <div><Button to="/login" state={{ from: location }} variant="secondary" className="mt-3">{copy.secondary}</Button></div>
      </Card>
    </div>;
  }
  return <div className="min-h-screen flex items-center justify-center bg-paper px-4 py-12">
    <Card className="p-8 max-w-md w-full text-center">
      <h2 className="font-display text-2xl">{course?.code} {isGerman ? 'Kurs' : 'course'}</h2>
      {course && <>
        {curriculum && <p className="mt-4 leading-relaxed">{isGerman
          ? `Lektion ${free} bleibt für Sie kostenlos zugänglich; mit dem Kauf öffnen Sie die übrigen ${paidLessons} Lektionen und ${curriculum.checkpoints.length} Checkpoints${curriculum.testSlug ? ' sowie den Abschlusstest' : ''}.`
          : `Lesson ${free} stays free to revisit; your purchase opens the remaining ${paidLessons} lessons and ${curriculum.checkpoints.length} checkpoints${curriculum.testSlug ? ', plus the final test' : ''}.`}</p>}
        <p className="my-4"><CoursePrice level={level} language={i18n.language} /></p>
        <p>{isGerman ? `Einmal zahlen. Nur dieser Kurs, mit ${course.proDays} Tagen KI-Werkzeugen inklusive.` : `Pay once for this course only, with ${course.proDays} days of AI tools included.`}</p>
        <p className="my-3 text-sm" data-price-tax-note>{isGerman ? PRICE_TAX_NOTE_DE : PRICE_TAX_NOTE}</p>
        {course.comingSoon && <p>{isGerman ? 'Bald verfügbar' : 'Coming next'}</p>}
        <CourseBuyAction level={level} language={i18n.language} surface="lock" />
        {courseStep && <div className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm">
          <Link to={courseHome(level)} className="inline-flex min-h-11 items-center text-siegel-deep underline underline-offset-2">{isGerman ? 'Zurück zum Kurs' : 'Back to the course'}</Link>
          <Link to={SUPPORT_LINK.href} className="inline-flex min-h-11 items-center text-siegel-deep underline underline-offset-2">{isGerman ? SUPPORT_LINK.labelDe : SUPPORT_LINK.labelEn}</Link>
        </div>}
      </>}
      {!user && <Button to="/login" state={{ from: location }} variant="secondary" className="mt-3">{isGerman ? 'Anmelden' : 'Log In'}</Button>}
    </Card>
  </div>;
}
