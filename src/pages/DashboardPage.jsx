import PracticeBalance from '../components/dashboard/PracticeBalance.jsx';
import { roomHref } from '../lib/course/room.js';
import CourseLibrary from '../components/dashboard/CourseLibrary.jsx';
import FollowupPreference from '../components/FollowupPreference.jsx';
import CoursePath from '../components/dashboard/CoursePath.jsx';
import MorePractice from '../components/dashboard/MorePractice.jsx';
import { courseLibrary, courseDestination } from '../lib/courseLibrary.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, BookOpenText, FileText, Headphones, Layers, Map as MapIcon, Mic, PenLine, RotateCcw, ScanSearch } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useProgress } from '../contexts/ProgressContext';
import { useSubscription } from '../contexts/SubscriptionContext';
import { courseForProduct, ownedPurchases, ownsExamProgramme, hasExamPracticeAccess } from '../data/pricing.js';
import { EXAM_TRACKS, examTrackByKey } from '../data/examTracks.js';
import { lessonPreview } from '../data/dashboardPractice.js';
import { lessonPreviewDe } from '../data/dashboardPracticeDe.js';
import { levelToSlug } from '../data/courseContents.js';
import { GRAMMAR_TOPIC_COUNT } from '../data/marketing.js';
import { programKeyForCourse } from '../lib/courseNext.js';
import { STARTING_POINT_KEY } from '../lib/firstRun.js';
import { dashboardPlan, dashboardCourseLevel } from '../lib/dashboardPlan.js';
import { writingBankKey } from '../lib/writingStandIn.js';
import { dashboardPath } from '../lib/dashboardPath.js';
import { readDashboardLevel, selectDashboardLevel } from '../lib/dashboardSelection.js';
import { editionResume, guidedResume } from '../lib/course/resume.js';
import GuideCard from '../components/GuideCard.jsx';
import ResumeEntry from '../components/dashboard/ResumeEntry.jsx';
import { withTimeout } from '../utils/withTimeout.js';
import { track } from '../lib/analytics';
import { deriveCurrent, isTopicCompleted, topicPercent, reviewTopic } from '../services/currentPosition';
import { loadDashboardStats, DAILY_GOAL_TARGET } from '../services/dashboardStats';
import { getProgramProgress } from '../services/programProgress';
import { editionRequest } from '../lib/course/edition';
import { editionProgress } from '../lib/course/editionProgress.js';
import { fetchExamActivity } from '../services/examActivity';
import { listAttempts } from '../services/examService';
import { readinessFromAttempts } from '../services/readiness';
import SEO from '../components/SEO';
import CourseAccessRetry from '../components/CourseAccessRetry.jsx';
import Button from '../components/ui/Button.jsx';
import QuickPractice from '../components/dashboard/QuickPractice.jsx';
import RealLifePractice from '../components/dashboard/RealLifePractice.jsx';
import FriendExercise from '../components/dashboard/FriendExercise.jsx';
import CourseRating from '../components/dashboard/CourseRating.jsx';
import { curriculumFor } from '../data/curricula/index.js';
import LessonScene from '../components/dashboard/LessonScene.jsx';
import ExamGoal from '../components/dashboard/ExamGoal.jsx';
import OpenPurchaseLine from '../components/course/OpenPurchaseLine.jsx';
import StartedPlanLinks from '../components/course/StartedPlanLinks.jsx';
import { nextCourseLine } from '../lib/nextCourse.js';
import useUiText from '../hooks/useUiText.js';

const heading = 'font-display text-2xl font-semibold tracking-tight text-siegel-deep sm:text-[1.625rem]';
const quietLink = 'inline-flex text-center min-h-11 items-center justify-center gap-2 rounded-lg text-sm font-bold text-siegel hover:underline underline-offset-4';
const target = (action) => action.fullLoad ? { href: action.href } : { to: action.href };

function ActionLink({ action, ...props }) {
  return action.fullLoad ? <a href={action.href} {...props}>{action.cta}</a>
    : <Link to={action.href} {...props}>{action.cta}</Link>;
}

export function StudentProgress({ path, level, stats, goal, showReview, onReview, de }) {
  const { say } = useUiText();
  if (!path?.guided || !path.total) return null;
  const previous = showReview && path.review;
  const skill = previous?.href && (de ? lessonPreviewDe : lessonPreview)(level, previous.nr);
  const meters = [[say('Lessons completed', 'Abgeschlossene Lektionen'), path.completed, path.total]];
  if (!stats.incomplete && Number.isInteger(stats.activitiesToday) && stats.activitiesToday >= 0 && goal > 0) {
    meters.push([say('Activities today', 'Aktivitäten heute'), stats.activitiesToday, goal]);
  }
  return (
    <section aria-label={say('Your progress', 'Ihr Fortschritt')}
      className="mt-4 flex flex-wrap items-center gap-x-8 gap-y-3 rounded-2xl border border-rule bg-white px-5 py-4">
      {meters.map(([label, count, total]) => (
        <div key={label} className="min-w-0 flex-[1_1_12rem]">
          <div className="mb-2 flex justify-between gap-2 text-sm font-bold">
            <span>{label}</span><bdi dir="ltr" className="font-data text-siegel">{count} / {total}</bdi>
          </div>
          <div role="progressbar" aria-label={label} aria-valuenow={Math.min(count, total)} aria-valuemin={0} aria-valuemax={total}
            className="h-2 overflow-hidden rounded-full bg-siegel-wash">
            <div className="h-full rounded-full bg-siegel" style={{ width: `${100 * Math.min(count, total) / total}%` }} />
          </div>
        </div>
      ))}
      {previous?.href && <Link to={previous.href} onClick={onReview} className={quietLink}>
        <RotateCcw aria-hidden="true" size={16} className="shrink-0" />
        <span>{say('Review', 'Wiederholen')}</span>
        <span>{skill?.title || previous.title || previous.nr}</span>
      </Link>}
    </section>
  );
}

function StudyTools({ level, examTrack, review, cur, canPractise, canOpen }) {
  const writing = examTrack || EXAM_TRACKS.find(t => t.hasWriting && t.sublevels.includes(level));
  const { say } = useUiText();
  const skills = [
    { title: say('Grammar', 'Grammatik'), Icon: BookOpenText, to: `/grammar/${level}/`, fullLoad: true },
    { title: say('Vocabulary', 'Wortschatz'), Icon: Layers, to: canOpen ? `/level/${level}?tab=vocabulary` : '/vocabulary' },
    { title: say('Listening', 'Hören'), Icon: Headphones, to: canPractise ? `/listening/${level}` : '/listening/' },
    { title: say('Reading', 'Lesen'), Icon: FileText, to: canPractise ? `/reading/${level}` : '/reading/' },
    { title: say('Speaking', 'Sprechen'), Icon: Mic, to: `/speaking/?level=${level}` },
    { title: say('Writing', 'Schreiben'), Icon: PenLine, to: writing ? '/schreiben/' + writing.slug : '/schreiben' },
  ];
  const practice = [
    review
      ? { title: say('Review', 'Wiederholen'), topic: say(review.topic.titleEn, review.topic.titleDe), Icon: RotateCcw, to: `/grammar/${review.level}/${review.topic.slug}/`, fullLoad: true }
      : { title: say('Review', 'Wiederholen'), topic: say('Revisit your current grammar topic', 'Ihr aktuelles Grammatikthema noch einmal ansehen'), Icon: RotateCcw,
          to: cur.nextTopic ? `/grammar/${cur.level}/${cur.nextTopic.slug}/` : '/grammar/', fullLoad: true },
    { title: say('Sentence X-Ray', 'Satz-Analyse'), Icon: ScanSearch, to: '/analyze/' },
    ...(canOpen ? [{ title: <MorePractice level={level} />, Icon: BookOpen, to: `/level/${level}` }] : []),
  ];
  return <section aria-labelledby="practice-heading" className="min-w-0 rounded-[1.25rem] border border-rule bg-white p-4 sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 id="practice-heading" className={heading}>{say('Practice', 'Übungen')}</h2>
      <bdi dir="ltr" className="rounded-pill bg-siegel-wash px-3 py-1 text-sm font-extrabold text-siegel">{level.toUpperCase()}</bdi>
    </div>
    <nav aria-labelledby="practice-heading" className="my-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
      {skills.map(({ title, Icon, to, fullLoad }) => {
        const body = <><Icon size={21} aria-hidden="true" /><span>{title}</span></>;
        const props = { 'data-dashboard-skill': to, className: 'flex min-h-[4.75rem] min-w-0 flex-col items-center justify-center gap-1 rounded-xl border border-rule bg-paper px-1 py-2 text-center text-sm font-extrabold text-siegel [overflow-wrap:anywhere] hover:border-siegel hover:bg-siegel-wash focus-visible:border-siegel' };
        return fullLoad ? <a key={to} href={to} {...props}>{body}</a> : <Link key={to} to={to} {...props}>{body}</Link>;
      })}
    </nav>
    <h3 className="border-t border-rule pt-4 text-sm font-bold text-graphite">{say('More ways to practise', 'Weitere Übungen')}</h3>
    <div>
      {practice.map(({ title, topic, Icon, to, fullLoad }) => {
        const body = <><Icon size={19} className="shrink-0" aria-hidden="true" /><span>{title}{topic && <span className="block text-sm font-normal text-graphite">{topic}</span>}</span></>;
        const classes = 'flex min-h-11 items-center gap-2 py-1 text-sm font-extrabold text-siegel hover:underline';
        return fullLoad ? <a key={to} href={to} className={classes}>{body}</a> : <Link key={to} to={to} className={classes}>{body}</Link>;
      })}
    </div>
    <a className={quietLink} href="/grammar/">{say(<>Browse all {GRAMMAR_TOPIC_COUNT} grammar topics →</>, <>Alle {GRAMMAR_TOPIC_COUNT} Grammatikthemen ansehen →</>)}</a>
  </section>;
}

// Key the view to the account, including unsaved exercise choices and pending reads.
export default function DashboardPage() {
  const { user } = useAuth();
  return user ? <LearnerDashboard key={user.id} user={user} /> : null;
}

function LearnerDashboard({ user }) {
  const { lang, say } = useUiText();
  const de = lang === 'de';
  const { progress, loading: progressLoading } = useProgress();
  const { profile, purchases, hasLevelAccess, hasFullCourse, hasAccess, isInFreeTrial,
    getTrialDaysRemaining, hasActiveSubscription, billingVerified, accountVerified, courseSeat } = useSubscription();
  // Keep a deep link pending while the account's entitlements load.
  const [requested, setRequested] = useState(() => typeof window === 'undefined' ? null : new URLSearchParams(window.location?.search).get('level')?.toLowerCase());
  const [preferred, setPreferred] = useState(() => readDashboardLevel(user.id));
  const selected = requested && /^[ab][12]\.[12]$/.test(requested) && hasFullCourse(requested)
    ? requested : preferred;
  const [retry, setRetry] = useState(0);
  const [stats, setStats] = useState(null);
  const [historyRetry, setHistoryRetry] = useState(0);
  const retryingHistory = !!stats?.retrying;
  const [exam, setExam] = useState(null);
  const [course, setCourse] = useState(null);
  const [places, setPlaces] = useState(null);
  const viewed = useRef(false);
  const cur = useMemo(() => deriveCurrent(progress, profile?.current_level), [progress, profile?.current_level]);
  const examTrack = examTrackByKey(profile?.exam_track);
  const examKey = examTrack?.key;
  const examWriting = !!writingBankKey(examTrack);
  const library = courseLibrary({ selected, purchases, profile, hasFullCourse, courseSeat });
  const selectedLevel = library.level;
  const edition = library.edition;
  useEffect(() => {
    if (billingVerified && requested && selectedLevel === requested && preferred !== requested) {
      selectDashboardLevel(user.id, requested);
    }
  }, [billingVerified, requested, selectedLevel, preferred, user.id]);
  const args = { profile, purchases, hasLevelAccess, hasFullCourse, hasAccess, selectedLevel, cur, progress,
    walkLevel: cur.level, startingPoint: user.user_metadata?.[STARTING_POINT_KEY] };
  // The protected player keeps its own progress. Never mix in a legacy
  // 28-day programme or a grammar walk for these levels.
  const courseLevel = edition ? null : dashboardCourseLevel(args);
  // Only a learner whose next lesson can be locked is offered the free review first.
  const mayReview = !!courseLevel && !hasFullCourse(courseLevel);
  const canResume = accountVerified === true && billingVerified === true;
  // A fresh device has no saved selection. Compare only individually owned
  // A1 courses on login, never another edition or a locked lesson.
  const compareA1 = canResume && !requested && !preferred && courseLevel?.startsWith('a1.')
    && ['a1.1', 'a1.2'].every(l => hasFullCourse(l) && hasLevelAccess(l));

  useEffect(() => {
    let live = true;
    loadDashboardStats(user.id, withTimeout).then((data) => {
      if (!live) return;
      setStats(data);
    });
    return () => { live = false; };
  }, [user.id, retry, historyRetry]);

  useEffect(() => {
    if (!examKey) return;
    let live = true;
    // On demand: the writing bank is large, and only an exam with writing needs it.
    const nextWriting = examWriting
      ? import('../services/nextWritingTask.js').then((m) => m.fetchNextWritingTask(user.id, examKey)).catch(() => null) : null;
    withTimeout(Promise.all([fetchExamActivity(user.id), listAttempts(user.id, examKey), nextWriting]))
      .then(([activity, attempts, writingTask]) => {
        if (live) setExam({ key: examKey, activity, readiness: readinessFromAttempts(attempts), writingTask });
      })
      .catch(() => { if (live) setExam({ key: examKey, activity: null }); });
    return () => { live = false; };
  }, [user.id, examKey, examWriting, retry]);

  useEffect(() => {
    if (!courseLevel) return;
    let live = true;
    // The due cards are read before the first render, so the main button never changes under a finger.
    // An unread count is no count: the page then shows the course, as before.
    const due = mayReview
      ? withTimeout(import('../services/reviewService.js').then((m) => m.fetchReviewCounts(user.id, courseLevel)))
        .then((counts) => counts.due || 0).catch(() => 0) : 0;
    const position = canResume
      ? withTimeout(import('../services/studyResume.js').then(m => m.readStudyResume(user.id, courseLevel, compareA1)), 2200).catch(() => null)
      : null;
    Promise.all([
      withTimeout(getProgramProgress(user.id, programKeyForCourse(courseLevel), { unknownOnError: true })).catch(() => null),
      due, position,
    ]).then(([done, reviewDue, evidence]) => { if (live) setCourse({ level: courseLevel, done, reviewDue, evidence }); });
    return () => { live = false; };
  }, [user.id, courseLevel, mayReview, retry, canResume, compareA1]);

  // Place and finished units of A2.1 to B2.2: read from the server, never written here. An access to
  // all courses has one record for every level, a single course has its own. The page waits a moment
  // for it and then goes on without it: the button says "Open B1.2" until the place is known.
  const placesOf = edition ? (courseSeat ? 'all' : selectedLevel) : null;
  useEffect(() => {
    if (!placesOf) return;
    let live = true;
    const goOn = setTimeout(() => setPlaces((known) => known ?? { of: null }), 1200);
    editionRequest(user.id, 'open', null, false, placesOf === 'all' ? '' : placesOf).catch(() => null)
      .then((saved) => { if (live) setPlaces({ of: placesOf, saved }); });
    return () => { live = false; clearTimeout(goOn); };
  }, [user.id, placesOf, retry]);
  const stored = edition && places?.of === placesOf ? places.saved : null;
  const editionTarget = canResume && editionResume(stored, library, courseSeat);
  const editionPlace = editionProgress(selectedLevel, stored, placesOf === 'all')
    || (editionTarget && editionTarget.level === selectedLevel ? { place: editionTarget.place, started: true } : null);

  const loading = progressLoading || !stats || (edition && !places) || (examKey && exam?.key !== examKey) || (courseLevel && course?.level !== courseLevel);
  const doneIds = courseLevel && course?.level === courseLevel ? course.done : null;
  const saved = canResume && !loading && courseLevel && hasLevelAccess(courseLevel)
    ? guidedResume({ owner: user.id, level: courseLevel, doneIds, fullCourse: hasFullCourse(courseLevel), evidence: course.evidence })
    : null;
  const other = compareA1 && course?.evidence?.other;
  const loginLesson = other?.savedAt > (saved?.savedAt || 0) ? other : saved;
  const recommended = loading ? null : edition ? { kind: 'edition', level: selectedLevel } : dashboardPlan({ ...args, doneIds, lessonActivity: stats.lessonActivity, examActivity: exam?.activity,
    writingTask: exam?.writingTask, reviewDue: course?.reviewDue, say });
  // An active lesson can be ahead of the first unticked lesson. The course
  // path and earned completion counts remain server-derived.
  const plan = saved ? { kind: 'course', level: courseLevel, href: saved.href, title: saved.lesson.title,
    detail: say('Continue your lesson.', 'Lernen Sie weiter.', 'تابع درسك.') } : recommended;
  const uncertain = billingVerified === false;
  const kind = plan?.kind;
  const level = plan?.level;
  useEffect(() => {
    if (!kind || kind === 'unknown' || uncertain || viewed.current) return;
    viewed.current = true;
    track('dashboard_viewed', { surface: 'dashboard', choice: kind, level });
  }, [kind, level, uncertain]);

  const record = (choice) => track('dashboard_action', { surface: 'dashboard', choice, level, step: kind });
  const reload = () => {
    setStats(null);
    setCourse(null);
    setPlaces(null);
    setExam(null);
    setRetry((n) => n + 1);
  };
  if (uncertain) return <CourseAccessRetry de={de} />;
  if (loading) return <div className="mx-auto min-h-screen max-w-6xl px-5 pt-28">
    <p role="status">{say('Finding your next step…', 'Ihr nächster Schritt wird geladen …')}</p>
  </div>;

  const path = edition || kind === 'unknown' ? null : dashboardPath(level, doneIds, level && hasFullCourse(level));
  // Only an actual first lesson in this account's guided course counts.
  // Placement, a completed later step, and unconfirmed reads are insufficient.
  const firstLesson = path?.guided && courseLevel === level && curriculumFor(level)?.lektionen[0];
  const firstLessonDone = Boolean(canResume && firstLesson && hasLevelAccess(level) && doneIds?.has(firstLesson.id));
  const active = path?.active;
  const lesson = saved?.lesson || (kind === 'course' && active?.kind === 'lektion' ? active : null);
  const preview = lesson && (de ? lessonPreviewDe : lessonPreview)(level, lesson.nr);
  const practiceLesson = path?.review || lesson;
  const label = level?.toUpperCase();
  const name = String(user.user_metadata?.full_name || user.user_metadata?.name || '').trim().split(/\s+/)[0];
  const nameText = name && !name.includes('@') && name.length <= 28 ? `, ${name}` : '';
  const owned = ownedPurchases(purchases);
  const products = [...new Set(owned.map((p) => courseForProduct(p.product_key)).filter(Boolean))];
  const purchaseLinks = products.map((product) => <Link key={product.key} className={quietLink} to={product.home || courseDestination(product.levels[0], courseSeat)}>{say(product.name, product.nameDe)} →</Link>);
  const hasCourse = products.some((p) => p.levels.includes(level));
  const welcomeBack = !!(editionPlace?.started || stats.lessonActivity || path?.completed || exam?.activity || saved || stats.streakForgiving);
  const freeLesson = lesson && !hasFullCourse(level);
  const previous = path?.review;
  // The strict activity streak is zero only when neither today nor yesterday
  // has an activity. Bring the learner's own question forward once, leaving a
  // due deck or a saved course step as the main action.
  const returning = previous?.href && !stats.incomplete && stats.lessonActivity === true
    && stats.streak === 0 && stats.activitiesToday === 0 && kind !== 'review';
  const map = path?.guided ? '/course/' + level : null;
  const alternative = (lesson && previous) || (map && plan.secondary?.href === map) ? null : plan.secondary;
  const caption = kind === 'exam' ? say('Exam preparation', 'Prüfungsvorbereitung') : kind === 'placement' ? say('Placement test', 'Einstufungstest')
    : kind === 'offer' || kind === 'review' ? say('Free lesson complete', 'Kostenlose Lektion abgeschlossen') : kind === 'grammar' ? say('Grammar', 'Grammatik') : freeLesson ? say('Free lesson', 'Kostenlose Lektion')
    : lesson ? say(`Your course · Lesson ${lesson.nr}`, `Ihr Kurs · Lektion ${lesson.nr}`) : kind === 'complete' ? say('Complete', 'Abgeschlossen') : say('Your course', 'Ihr Kurs');
  const summary = courseSeat || path?.guided ? null : path?.completed ? say(`${path.completed} of ${path.total} ${path.guided ? 'lessons' : 'steps'} done`, `${path.completed} von ${path.total} ${path.guided ? 'Lektionen' : 'Schritten'} abgeschlossen`)
    : hasCourse ? say(`${label} is yours`, `${label} gehört Ihnen`) : null;
  const studyLevel = level || examTrack?.sublevels[0] || cur.level;
  const studyCur = studyLevel === cur.level ? cur : deriveCurrent(progress, studyLevel);
  const review = studyLevel === cur.level ? reviewTopic(progress, profile?.current_level) : reviewTopic(progress, studyLevel);
  const canOpen = hasLevelAccess(studyLevel);
  const canPractise = canOpen || hasExamPracticeAccess(purchases, studyLevel);
  const examGoal = examTrack && <ExamGoal examTrack={examTrack} userId={user.id} readiness={exam?.readiness} />;
  const nextCourse = nextCourseLine({ level, doneIds, hasFullCourse });
  const goal = profile?.daily_goal_target || DAILY_GOAL_TARGET;
  const trial = isInFreeTrial() && !hasActiveSubscription();
  const days = getTrialDaysRemaining();
  const grammarDone = studyCur.topics.filter((t) => isTopicCompleted(progress, studyCur.level, t.id)).length;
  const topicProgress = studyCur.nextTopic ? topicPercent(progress, studyCur.level, studyCur.nextTopic.id) : 0;
  const guideCard = <GuideCard surface="dashboard" lang={lang} level={level}
    nr={edition ? Number(editionPlace?.place?.slice(0, 2)) : lesson?.nr ?? previous?.nr} />;
  const resume = saved && say(`Resume lesson ${lesson.nr}`, `Lektion ${lesson.nr} fortsetzen`, `تابع الدرس ${lesson.nr}`);
  const placeSaved = saved?.exact ? say('Your place is saved. ', 'Ihr Stand ist gespeichert. ', 'مكانك محفوظ. ') : null;
  const historyFailed = stats.incomplete || stats.speakingSessions === null || stats.xrayChecks === null;
  const showProgress = historyFailed || stats.streakForgiving || stats.activitiesToday || stats.speakingSessions || stats.xrayChecks || grammarDone || topicProgress;

  return (
    <div className="mx-auto min-h-screen max-w-6xl px-4 pb-24 pt-20 font-body text-siegel-deep sm:px-8 sm:pt-24">
      <ResumeEntry href={editionTarget?.href || loginLesson?.href} lang={lang} />
      <SEO title={say('Dashboard - Your German Learning Progress', 'Dashboard – Ihr Lernfortschritt')} path="/dashboard"
        description={say('Return to your German course, review a lesson or practise for your exam.', 'Lernen Sie in Ihrem Deutschkurs weiter, wiederholen Sie eine Lektion oder üben Sie für Ihre Prüfung.')} />
      <header className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b border-rule pb-4 sm:mb-6">
        <div className="min-w-0">
          <p className="mb-1 text-sm font-extrabold text-siegel">{say('Dashboard', 'Lernübersicht')}</p>
          <h1 className="font-display text-3xl font-semibold text-siegel-deep [overflow-wrap:anywhere] sm:text-[2.625rem] sm:leading-tight">
            {welcomeBack ? say('Welcome back', 'Willkommen zurück') : 'Guten Tag'}<bdi>{nameText}</bdi>
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-x-4">
          {summary && <p className="text-sm font-semibold text-graphite">{summary}</p>}
          <a href={lang === 'ar' ? '/ar/library/' : '/library/'} className={quietLink}><BookOpen size={18} aria-hidden="true" />{say('Free library', 'Gratis-Mediathek')}<ArrowRight size={16} aria-hidden="true" /></a>
        </div>
      </header>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-6">
        <div className="min-w-0">
          {library.level ? <CourseLibrary library={library} guideCard={guideCard} courseSeat={courseSeat} place={editionPlace}
            onSelect={value => {
              if (!library.levels.includes(value)) return;
              if (window.location?.href && window.history?.replaceState) {
                const url = new URL(window.location.href);
                url.searchParams.set('level', value);
                if (lang === 'ar') url.searchParams.set('ui', 'ar');
                window.history.replaceState(window.history.state, '', url);
              }
              selectDashboardLevel(user.id, value);
              setRequested(null);
              setPreferred(value);
              track('dashboard_action', { surface: 'dashboard', choice: 'switch', level: value, step: kind });
            }}
            title={preview?.title || plan.title}
            detail={<>{placeSaved}{preview?.detail || plan.detail}</>}
            primary={edition ? null : { kind, target: target(plan), label: resume || plan.cta }}
            onOpen={() => record('primary')}
            secondary={<>
              {alternative && <ActionLink action={alternative} onClick={() => record('secondary')} className={quietLink} />}
              {kind === 'unknown' && <button className={quietLink} onClick={reload}>{say('Retry progress', 'Fortschritt neu laden')}</button>}
            </>}
          /> : <section aria-labelledby="next-step" className="grid items-center overflow-hidden rounded-[1.25rem] bg-siegel-wash px-5 py-5 sm:rounded-[1.625rem] sm:px-9 sm:py-7 md:grid-cols-[1.32fr_1fr] md:gap-4 lg:px-12 lg:py-9">
            <div className="min-w-0">
              <p className="text-xs font-extrabold uppercase tracking-[0.1em] text-siegel">{label && `${label} / `}{caption}</p>
              <h2 id="next-step" className="mt-3 font-display text-[2.1rem] font-semibold leading-[1.06] tracking-tight [overflow-wrap:anywhere] sm:text-[2.75rem] lg:text-[2.5rem]">{preview?.title || plan.title}</h2>
              <p className="mt-3 max-w-[42ch] text-base leading-relaxed text-graphite sm:text-lg">
                {placeSaved}{preview?.detail || plan.detail}{plan.topic && <>{' '}<span>{plan.topic}</span></>}
              </p>
              <div className="mt-5 flex flex-col items-stretch gap-x-5 gap-y-1 sm:flex-row sm:flex-wrap sm:items-center">
                <Button {...target(plan)} onClick={() => record('primary')} className="min-h-[3.25rem] !whitespace-normal text-balance !px-3 text-center sm:!px-5" data-dashboard-action={kind}>
                  {resume || plan.cta}<ArrowRight aria-hidden="true" size={18} className="shrink-0" />
                </Button>
                {alternative && <ActionLink action={alternative} onClick={() => record('secondary')} className={quietLink} />}
                {kind === 'unknown' && <button className={quietLink} onClick={reload}>{say('Retry progress', 'Fortschritt neu laden')}</button>}
              </div>
              {map && <div className="mt-2 flex flex-wrap items-center gap-x-5">
                <Link to={roomHref(level, 'guided', 'lessons', lang)} data-course-room={level} className={quietLink}>
                  <BookOpen size={17} aria-hidden="true" />{say('Course room', 'Kursraum')}
                </Link>
                <Link to={roomHref(level, 'guided', 'map', lang)} data-course-map={level} className={quietLink}>
                  <MapIcon size={17} aria-hidden="true" />{say('Course map', 'Kursplan')}
                </Link>
                {kind !== 'offer' && kind !== 'review' && <a className={quietLink} data-course-guide={level}
                  href={(lang === 'ar' ? '/ar' : '') + '/courses/' + levelToSlug(level) + '/'}>
                  <BookOpen size={17} aria-hidden="true" />{say('Course details', 'Kursdetails')}
                </a>}
              </div>}
            </div>
            <LessonScene level={level} nr={lesson?.nr || previous?.nr} exam={kind === 'exam'} />
          </section>}

          {!library.level && guideCard}
          <StudentProgress path={path} level={level} stats={stats} goal={goal} de={de}
            showReview={!!lesson} onReview={() => record('secondary')} />
        </div>
        <StudyTools examTrack={examTrack} level={studyLevel} review={review} cur={studyCur} canPractise={canPractise} canOpen={canOpen} />
      </div>
      {billingVerified && <PracticeBalance profile={profile} purchases={purchases} />}
      {/* At most one quiet line about a course: a payment left open, else the course after this one. */}
      <OpenPurchaseLine userId={user.id} de={de} className="mt-3" fallback={nextCourse && kind !== 'complete' ? <p data-next-course={nextCourse.level} className="mt-3 flex flex-wrap items-center gap-x-5 border-b border-rule text-sm">
        <span className="py-2 text-graphite">{say(`Your next course: ${nextCourse.code}.`, `Ihr nächster Kurs: ${nextCourse.code}.`)}</span>
        <a href={nextCourse.href} className={quietLink}>{say('See what is inside', 'Kursinhalt ansehen')}</a>
      </p> : null} />

      {user.email_confirmed_at && !owned.length && <FollowupPreference user={user} source="dashboard" />}
      {!edition && <div className="my-6 grid items-start gap-5 sm:my-8 md:grid-cols-[1.3fr_1fr]">
        <div id="learning-path" className="min-w-0 scroll-mt-24 rounded-2xl border border-rule bg-white p-5" tabIndex={-1}>
          {path ? <CoursePath level={level} path={path} heading={heading} linkClass={quietLink} /> : kind === 'exam' && examGoal ? examGoal :
            kind === 'grammar' ? <section>
              <h2 className={heading}>{say('Your grammar path', 'Ihr Weg durch die Grammatik')}</h2>
              <p className="mt-2 text-graphite">{studyCur.level.toUpperCase()} · {studyCur.topics.length}{say(' topics', ' Themen')}</p>
              {studyCur.topics.slice(studyCur.nextIndex, studyCur.nextIndex + 3).map((topic) =>
                <a className="flex min-h-12 items-center justify-between gap-3 border-b border-rule py-2 font-bold text-siegel hover:underline"
                  key={topic.id} href={`/grammar/${studyCur.level}/${topic.slug}/`}>{say(topic.titleEn, topic.titleDe)}<ArrowRight aria-hidden="true" size={16} /></a>)}
            </section> :
            <section><h2 className={heading}>{kind === 'exam' ? say('Exam resources', 'Material zur Prüfung') : say('Your learning options', 'Ihre Lernmöglichkeiten')}</h2>
              <p className="mt-3 text-graphite">{kind === 'exam' ? say('Explore the format and choose a skill to practise.', 'Lernen Sie das Format kennen und wählen Sie aus, was Sie üben möchten.')
                : say('Choose your own starting point and return to your course at any time.', 'Wählen Sie selbst, wo Sie anfangen. Zu Ihrem Kurs können Sie jederzeit zurückkehren.')}</p>
              <a className={quietLink} href={kind === 'exam' ? '/pruefung/' : '/courses/'}>{kind === 'exam' ? say('Browse exams', 'Prüfungen ansehen') : say('Browse courses', 'Kurse ansehen')} →</a>
            </section>}
        </div>
        <div id="practice" tabIndex={-1} className={`min-w-0 scroll-mt-24 rounded-2xl border border-rule p-5 ${returning ? 'bg-siegel-wash max-md:order-first' : 'bg-white'}`}>
          {returning && <p className="mb-2 text-sm font-bold text-siegel-deep" data-practice-return={previous.nr}>
            {say(`Ease back in with one question from lesson ${previous.nr}.`,
              `Steigen Sie mit einer Frage aus Lektion ${previous.nr} wieder ein.`,
              `خلّينا نرجع بسؤال واحد من الدرس ${previous.nr}.`)}
          </p>}
          {practiceLesson ? <QuickPractice level={level} lessonNr={practiceLesson.nr} review={!!path.review} onAttempt={() => record('practice')} />
            : kind === 'exam' ? <section><h2 className={heading}>{say('Try a short reply', 'Schreiben Sie eine kurze Antwort')}</h2>
              <p className="mt-4 border-t border-rule pt-4 text-graphite">{say('A friend invites you to dinner. Thank them and ask what time to come.', 'Eine Freundin lädt Sie zum Abendessen ein. Bedanken Sie sich und fragen Sie, wann Sie kommen sollen.')}</p>
              <details className="mt-3"><summary className={quietLink + ' cursor-pointer'}>{say('Show an example', 'Beispiel zeigen')}</summary>
                <p lang="de" className="text-lg">Liebe Sara, vielen Dank für die Einladung! Wann soll ich kommen?</p></details></section>
            : <section><h2 className={heading}>{review ? say('A quick review', 'Kurze Wiederholung') : say('Grammar practice', 'Grammatik üben')}</h2>
              <p className="mt-4 text-graphite">{review ? say('Revisit a topic you’ve studied.', 'Wiederholen Sie ein Thema, das Sie schon gelernt haben.') : say('Read an explanation and try an example.', 'Lesen Sie eine Erklärung und probieren Sie ein Beispiel aus.')}</p>
              <a className={quietLink} href={review ? `/grammar/${review.level}/${review.topic.slug}/` : `/grammar/${studyCur.level}/`}>{review ? say(review.topic.titleEn, review.topic.titleDe) : say(`Explore ${studyCur.level.toUpperCase()} grammar`, `Grammatik ${studyCur.level.toUpperCase()} ansehen`)} →</a>
            </section>}
        </div>
      </div>}

      <div id={edition ? 'practice' : undefined} tabIndex={edition ? -1 : undefined} className={edition ? 'mt-8 scroll-mt-24' : undefined}>
        <RealLifePractice key={studyLevel} userId={user.id} level={studyLevel || profile?.current_level} onAction={record} />
      </div>
      <FriendExercise firstLessonDone={firstLessonDone} />
      {firstLessonDone && path.completed === 1 && <CourseRating key={level} level={level} lessonDone={firstLessonDone} />}
      {kind !== 'exam' && examTrack && <div className="mb-7 border-t border-rule pt-6">{examGoal}</div>}
      <StartedPlanLinks userId={user.id} className="mb-6" />
      {(owned.length > 0 || trial) && <section className="mb-6 border-t border-rule pt-5">
        <h2 className={heading}>{say('Your access', 'Ihr Zugang')}</h2>
        <div className="flex flex-wrap gap-x-6">
          {products.length > 1 ? <details>
            <summary className={quietLink}>{say('View purchases', 'Käufe anzeigen')}</summary>
            <div className="flex flex-col items-start">
              {purchaseLinks}
            </div>
          </details> : purchaseLinks}
          {owned.some((p) => p.product_key === 'telc_b1_komplett') && <Link to="/telc-b1-kurs" className={quietLink}>{say('telc B1 exam plan →', 'Prüfungsplan telc B1 →')}</Link>}
          {ownsExamProgramme(owned, 'start-deutsch-1') && !products.some((p) => p.home === '/start-deutsch-1-kurs') &&
            <Link to="/start-deutsch-1-kurs" className={quietLink}>{say('A1 exam plan →', 'Prüfungsplan A1 →')}</Link>}
        </div>
        {trial && <p className="mt-2 text-graphite">{say(`Your AI practice trial has ${days} ${days === 1 ? 'day' : 'days'} left.`, `Ihre Testphase für AI Practice läuft noch ${days} ${days === 1 ? 'Tag' : 'Tage'}.`)} {say('Course purchases are separate.', 'Kurse kaufen Sie einzeln.')} <a href="/pricing/" className={quietLink}>{say('See courses →', 'Kurse ansehen →')}</a></p>}
      </section>}
      {!!showProgress && <details className="mb-5 border-t border-rule pt-3">
        <summary className="cursor-pointer py-3 font-bold">{say('Your practice history', 'Ihr Übungsverlauf')}{historyFailed && say(' · Some activity unavailable', ' · nicht vollständig geladen')}</summary>
        {historyFailed && <div role="status" className="text-graphite">
          <p>{stats.speakingSessions === null && stats.xrayChecks === null ? say('Speaking and Sentence X-Ray history is unavailable.', 'Ihr Verlauf zum Sprechen und zur Satz-Analyse ist nicht verfügbar.')
            : stats.speakingSessions === null ? say('Speaking history is unavailable.', 'Ihr Verlauf zum Sprechen ist nicht verfügbar.')
            : stats.xrayChecks === null ? say('Sentence X-Ray history is unavailable.', 'Ihr Verlauf zur Satz-Analyse ist nicht verfügbar.')
            : say('We couldn’t load all your activity.', 'Wir konnten nicht alle Ihre Aktivitäten laden.')}</p>
          <button type="button" className={quietLink} disabled={retryingHistory}
            onClick={() => { setStats({ ...stats, retrying: true }); setHistoryRetry((n) => n + 1); }}>{retryingHistory ? say('Checking history…', 'Ihr Verlauf wird geladen …') : say('Retry history', 'Verlauf neu laden')}</button>
        </div>}
        <ul className="flex flex-wrap gap-x-6 gap-y-2 py-3 text-graphite">
          {!stats.incomplete && stats.streakForgiving > 0 && <li>{say(<>Day streak · {stats.streakForgiving}</>, <>Tage in Folge · {stats.streakForgiving}</>)}</li>}
          {!stats.incomplete && stats.activitiesToday > 0 && <li>{say(<>Activities today · {stats.activitiesToday} (goal {goal})</>, <>Aktivitäten heute · {stats.activitiesToday} (Ziel: {goal})</>)}</li>}
          {stats.speakingSessions > 0 && <li>{say(<>Speaking sessions · {stats.speakingSessions}</>, <>Sprechübungen · {stats.speakingSessions}</>)}</li>}
          {stats.xrayChecks > 0 && <li>{say(<>Sentence X-Ray checks · {stats.xrayChecks}</>, <>Satz-Analysen · {stats.xrayChecks}</>)}</li>}
          {grammarDone > 0 && <li>{say(<>{studyCur.level.toUpperCase()} grammar · {grammarDone} topics completed</>, <>Grammatik {studyCur.level.toUpperCase()} · {grammarDone} {grammarDone === 1 ? 'Thema' : 'Themen'} abgeschlossen</>)}</li>}
          {topicProgress > 0 && <li>{say(<>{studyCur.nextTopic.titleEn} · {topicProgress}%</>, <>{studyCur.nextTopic.titleDe} · {`${topicProgress}\u00a0%`}</>)}</li>}
        </ul>
      </details>}
    </div>
  );
}
