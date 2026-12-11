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
import { examTrialLockCopy, lockCardKind, notOnSaleCopy } from '../lib/examTrialLock.js';
import { FREE_COURSE_HOME } from '../lib/courseEntry.js';
import ExamTrialSignup from './ExamTrialSignup.jsx';
import { useScreenTitle } from '../hooks/useScreenTitle.js';

export default function LockedContentOverlay({ level, examTrack = null, isTest = false }) {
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
  // One card, three kinds (CMP-001 as a rule for every test): 'trial' = a live account trial opens
  // this test; 'not-on-sale' = the course cannot be bought yet, so no price and no buy action;
  // 'offer' = the course is on sale, as always.
  const kind = examTrack ? 'trial' : lockCardKind({ level });
  const loginLabel = isGerman ? 'Anmelden' : 'Log In';
  const lang = isGerman ? 'de' : 'en';
  const loginButton = !user && <Button to="/login" state={{ from: location }} variant="secondary" className="mt-3">{loginLabel}</Button>;
  const trialCopy = kind === 'trial' ? examTrialLockCopy(examTrack.nameDe, lang) : null;
  const saleCopy = kind === 'not-on-sale' ? notOnSaleCopy(course.code, lang, isTest ? 'test' : 'course') : null;
  // The tab says what the card says: a lock screen had no title of its own, so the tab kept the
  // site's generic one (in-app) or the shell default (direct load).
  const offerHeading = course ? `${course.code} ${isGerman ? 'Kurs' : 'course'}` : null;
  useScreenTitle(trialCopy?.title || saleCopy?.title || offerHeading);
  return <div className="min-h-screen flex items-center justify-center bg-paper px-4 py-12">
    <Card className="p-8 max-w-md w-full text-center">
      {trialCopy && <>
        <h2 className="font-display text-2xl">{trialCopy.title}</h2>
        <p className="mt-4 leading-relaxed">{trialCopy.body}</p>
        <p className="mt-3 text-sm">{trialCopy.note}</p>
        <ExamTrialSignup level={level}>{trialCopy.primary}</ExamTrialSignup>
      </>}
      {saleCopy && <>
        <h2 className="font-display text-2xl">{saleCopy.title}</h2>
        <p className="mt-4 leading-relaxed">{saleCopy.body}</p>
        {!user && <p className="mt-3 text-sm">{saleCopy.note}</p>}
        <Button to={FREE_COURSE_HOME} className="mt-5">{saleCopy.free}</Button>
      </>}
      {kind === 'offer' && <>
      <h2 className="font-display text-2xl">{offerHeading}</h2>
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
      </>}
      {kind === 'offer' ? loginButton : <div>{loginButton}</div>}
    </Card>
  </div>;
}
