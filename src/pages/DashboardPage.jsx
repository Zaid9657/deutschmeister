import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, BookOpen, Check, FileText, Headphones, Lock, Mic, RotateCcw, ScanSearch } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useProgress } from '../contexts/ProgressContext';
import { useSubscription } from '../contexts/SubscriptionContext';
import { courseForProduct, ownedPurchases, ownsExamProgramme, hasExamPracticeAccess } from '../data/pricing.js';
import { COURSE_LEVELS } from '../data/courses/levels.js';
import { examTrackByKey } from '../data/examTracks.js';
import { lessonPreview } from '../data/dashboardPractice.js';
import { GRAMMAR_TOPIC_COUNT } from '../data/marketing.js';
import { programKeyForCourse } from '../lib/courseNext.js';
import { STARTING_POINT_KEY } from '../lib/firstRun.js';
import { dashboardPlan, dashboardCourseLevel, dashboardCourseLevels } from '../lib/dashboardPlan.js';
import { trialOpensMock } from '../data/modelltestGate.js';
import { dashboardPath } from '../lib/dashboardPath.js';
import { readDashboardLevel, selectDashboardLevel } from '../lib/dashboardSelection.js';
import { readRun } from '../lib/lesson/runState.js';
import { sendDeviceWork, withDeviceWork } from '../lib/deviceCourseWork.js';
import { withTimeout } from '../utils/withTimeout.js';
import { track } from '../lib/analytics';
import { deriveCurrent, isTopicCompleted, topicPercent, reviewTopic } from '../services/currentPosition';
import { loadDashboardStats, DAILY_GOAL_TARGET } from '../services/dashboardStats';
import { getProgramProgress } from '../services/programProgress';
import { fetchExamActivity } from '../services/examActivity';
import { listAttempts } from '../services/examService';
import { readinessFromAttempts } from '../services/readiness';
import SEO from '../components/SEO';
import CourseAccessRetry from '../components/CourseAccessRetry.jsx';
import Button from '../components/ui/Button.jsx';
import QuickPractice from '../components/dashboard/QuickPractice.jsx';
import RealLifePractice from '../components/dashboard/RealLifePractice.jsx';
import LessonScene from '../components/dashboard/LessonScene.jsx';

const heading = 'font-display text-2xl font-semibold tracking-tight text-siegel-deep sm:text-[1.625rem]';
const quietLink = 'inline-flex text-center min-h-11 items-center justify-center gap-2 rounded-lg text-sm font-bold text-siegel hover:underline underline-offset-4';
// The progress context has no timeout of its own. A read that never settles
// must end in a retry, not in "Finding your next step…" forever.
const PROGRESS_WAIT_MS = 10000;
const target = (action) => action.fullLoad ? { href: action.href } : { to: action.href };

function ActionLink({ action, ...props }) {
  return action.fullLoad ? <a href={action.href} {...props}>{action.cta}</a>
    : <Link to={action.href} {...props}>{action.cta}</Link>;
}

function CoursePath({ level, path, unverified }) {
  return (
    <section className="min-w-0" aria-labelledby="course-heading">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <h2 id="course-heading" className={heading}>Your course</h2>
        <Link to={`/course/${level}`} className={quietLink}>Full course <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </div>
      <ol className="mt-1">
        {path.visible.map((step, index) => {
          // Unverified access shows a closed step as a preview (no link), never as locked.
          const node = unverified && step.locked ? { ...step, locked: false } : step;
          const status = node.locked ? 'Full course required' : node.done ? 'Completed · Review' : node.current ? 'Up next' : 'Coming up';
          const label = <><span className="block font-extrabold [overflow-wrap:anywhere]" lang={path.guided ? 'de' : undefined}>{node.title}</span>
            <span className="block text-sm text-graphite">{status}</span></>;
          return (
            <li key={node.id} className="relative flex min-h-[4.25rem] items-center gap-4" aria-current={node.current ? 'step' : undefined}>
              {index > 0 && <span className="absolute -top-1/2 left-[17px] h-full w-0.5 bg-rule" aria-hidden="true" />}
              <span aria-hidden="true" className={`relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full border text-sm font-extrabold ${node.locked ? 'border-rule bg-paper-sunk text-graphite' : node.current ? 'border-siegel bg-siegel text-white' : 'border-siegel bg-white text-siegel'}`}>
                {node.locked ? <Lock size={15} /> : node.done ? <Check size={18} /> : node.kind === 'checkpoint' ? 'C' + node.nr : node.kind === 'leveltest' ? <BookOpen size={16} /> : node.number}
              </span>
              {node.href ? <Link className="min-w-0 flex-1 rounded-lg py-2 hover:underline" to={node.href}>{label}</Link> : <div className="min-w-0 py-2">{label}</div>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function ExamGoal({ examTrack, date, readiness, purchases, hasFullCourse, trialWindowOpen }) {
  const days = date ? Math.ceil((new Date(date) - Date.now()) / 86400000) : null;
  const open = hasFullCourse(examTrack.sublevels.at(-1)) || ownsExamProgramme(purchases, examTrack.slug)
    || trialOpensMock(examTrack.slug, trialWindowOpen);
  return <section className="min-w-0">
    <h2 className={heading}>Your exam goal</h2>
    <p className="mt-4 font-bold">{examTrack.nameDe}</p>
    {days !== null && days >= 0 && <p>{days === 0 ? 'Exam day is today' : `${days} ${days === 1 ? 'day' : 'days'} to your exam`}</p>}
    {!!readiness?.lastTwo.length && <p className="mt-2 text-graphite">
      Recent practice {readiness.lastTwo.length === 1 ? 'test' : 'tests'} · {readiness.lastTwo.slice().reverse().map((a) => `${a.pct}%`).join(' → ')}
    </p>}
    <div className="flex flex-wrap gap-x-5">
      <a className={quietLink} href={`/pruefung/${examTrack.slug}/`}>Exam guide</a>
      {examTrack.hasMock && open && <Link className={quietLink} to={`/modelltest/${examTrack.slug}`}>Practice test</Link>}
      {examTrack.hasWriting && <Link className={quietLink} to={`/schreiben/${examTrack.slug}`}>Writing practice</Link>}
    </div>
  </section>;
}

function StudyTools({ level, review, cur, canPractise, canOpen }) {
  const practice = [
    { title: 'Speaking', Icon: Mic, to: `/speaking/?level=${level}` },
    { title: 'Sentence X-Ray', Icon: ScanSearch, to: '/analyze/' },
    { title: 'Listening', Icon: Headphones, to: canPractise ? `/listening/${level}` : '/listening/' },
    { title: 'Reading', Icon: FileText, to: canPractise ? `/reading/${level}` : '/reading/' },
    review
      ? { title: 'Review', en: review.topic.titleEn, Icon: RotateCcw, to: `/grammar/${review.level}/${review.topic.slug}/`, fullLoad: true }
      : { title: 'Review', en: 'Revisit your current grammar topic', Icon: RotateCcw,
          to: cur.nextTopic ? `/grammar/${cur.level}/${cur.nextTopic.slug}/` : '/grammar/', fullLoad: true },
    canOpen ? { title: `Explore ${level.toUpperCase()}`, Icon: BookOpen, to: `/level/${level}` }
      : { title: `Explore ${level.toUpperCase()} grammar`, Icon: BookOpen, to: `/grammar/${level}/`, fullLoad: true },
  ];
  return <section className="border-t border-rule pt-6">
    <h2 className={heading}>More ways to practise</h2>
    <div className="mt-4 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
      {practice.map(({ title, en, Icon, to, fullLoad }) => {
        const body = <><Icon size={19} className="shrink-0" aria-hidden="true" /><span>{title}{en && <span className="block text-sm font-normal text-graphite">{en}</span>}</span></>;
        const classes = 'flex min-h-14 items-center gap-3 border-b border-rule py-3 font-extrabold text-siegel hover:underline';
        return fullLoad ? <a key={title} href={to} className={classes}>{body}</a> : <Link key={title} to={to} className={classes}>{body}</Link>;
      })}
    </div>
    <a className={`${quietLink} mt-3`} href="/grammar/">Browse all {GRAMMAR_TOPIC_COUNT} grammar topics →</a>
  </section>;
}

// Key the view to the account, including unsaved exercise choices and pending reads.
export default function DashboardPage() {
  const { user } = useAuth();
  return user ? <LearnerDashboard key={user.id} user={user} /> : null;
}

function LearnerDashboard({ user }) {
  const { progress, loading: progressLoading, progressError, retryProgress } = useProgress();
  const { profile, purchases, hasLevelAccess, hasFullCourse, hasAccess, isInFreeTrial, trialWindowOpen,
    getTrialDaysRemaining, hasActiveSubscription, accountVerified } = useSubscription();
  const [selected, setSelected] = useState(() => readDashboardLevel(user.id));
  const [retry, setRetry] = useState(0);
  // A background refresh of this account can fail (a tab return on a weak
  // link). Once verified here, keep the last verified dashboard and its
  // practice; only an account never verified gets the full-page retry.
  const [verifiedOnce, setVerifiedOnce] = useState(accountVerified);
  if (accountVerified && !verifiedOnce) setVerifiedOnce(true);
  const [progressStalled, setProgressStalled] = useState(false);
  const [stats, setStats] = useState(null);
  const [historyRetry, setHistoryRetry] = useState(0);
  const retryingHistory = !!stats?.retrying;
  const [exam, setExam] = useState(null);
  const [course, setCourse] = useState(null);
  const [backOnline, setBackOnline] = useState(0);
  const viewed = useRef(false);
  const cur = useMemo(() => deriveCurrent(progress, profile?.current_level), [progress, profile?.current_level]);
  const examTrack = examTrackByKey(profile?.exam_track);
  const examKey = examTrack?.key;
  const choices = COURSE_LEVELS.filter((level) => hasLevelAccess(level));
  const selectedLevel = choices.includes(selected) ? selected : null;
  const args = { profile, purchases, hasLevelAccess, hasFullCourse, hasAccess, trialWindowOpen: trialWindowOpen(), selectedLevel, cur, progress,
    progressUnknown: !!progressError, walkLevel: cur.level, startingPoint: user.user_metadata?.[STARTING_POINT_KEY] };
  // A bundle owner's ladder is read whole, so the hero can follow their work (DASH-002).
  const readKey = dashboardCourseLevels(args).join(',');
  const doneByLevel = readKey && course?.key === readKey ? course.byLevel : null;
  const courseLevel = dashboardCourseLevel({ ...args, doneByLevel });

  useEffect(() => {
    if (!progressLoading) return undefined;
    const timer = setTimeout(() => setProgressStalled(true), PROGRESS_WAIT_MS);
    return () => clearTimeout(timer);
  }, [progressLoading]);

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
    withTimeout(Promise.all([fetchExamActivity(user.id), listAttempts(user.id, examKey)]))
      .then(([activity, attempts]) => {
        if (live) setExam({ key: examKey, activity, readiness: readinessFromAttempts(attempts) });
      })
      .catch(() => { if (live) setExam({ key: examKey, activity: null }); });
    return () => { live = false; };
  }, [user.id, examKey, retry]);

  // Work finished on this device counts (DASH-003): send it first, as the course home does, and
  // count what is still waiting. Back online, send and read again.
  useEffect(() => {
    if (!readKey) return;
    let live = true;
    const levels = readKey.split(',');
    withTimeout(sendDeviceWork(user.id, levels), 5000).catch(() => null)
      .then(() => Promise.all(levels.map((l) => withTimeout(getProgramProgress(user.id, programKeyForCourse(l), { unknownOnError: true }))
        .catch(() => null))))
      .then((sets) => {
        if (live) setCourse({ key: readKey, byLevel: Object.fromEntries(levels.map((l, i) => [l, withDeviceWork(sets[i], l, user.id)])) });
      });
    return () => { live = false; };
  }, [user.id, readKey, retry, backOnline]);

  useEffect(() => {
    const onOnline = () => setBackOnline((n) => n + 1);
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, []);

  const loading = progressLoading || !stats || (examKey && exam?.key !== examKey) || (readKey && !doneByLevel);
  const doneIds = courseLevel && doneByLevel ? doneByLevel[courseLevel] ?? null : null;
  const plan = loading ? null : dashboardPlan({ ...args, doneByLevel, lessonActivity: stats.lessonActivity, examActivity: exam?.activity });
  // The profile also decides access (premium, grandfathered A1.1), so an unread
  // profile is as unknown as unread billing: no offer, no lock, no grant.
  const uncertain = !accountVerified;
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
    setExam(null);
    setRetry((n) => n + 1);
    if (progressError) retryProgress();
  };
  if (uncertain && !verifiedOnce) return <CourseAccessRetry />;
  if (loading) return <div className="mx-auto min-h-screen max-w-6xl px-5 pt-28">
    {progressLoading && progressStalled ? <>
      <p role="status">We could not load your progress.</p>
      <button type="button" className={quietLink} onClick={() => window.location.reload()}>Retry progress</button>
    </> : <p role="status">Finding your next step…</p>}
  </div>;

  const path = kind === 'unknown' ? null : dashboardPath(level, doneIds, level && hasFullCourse(level));
  const active = path?.active;
  const lesson = kind === 'course' && active?.kind === 'lektion' ? active : null;
  const preview = lesson && lessonPreview(level, lesson.nr);
  const saved = lesson && readRun(level, lesson.id, Date.now(), user.id, 'guided');
  const practiceLesson = path?.review || lesson;
  const label = level?.toUpperCase();
  const name = String(user.user_metadata?.full_name || user.user_metadata?.name || '').trim().split(/\s+/)[0];
  const nameText = name && !name.includes('@') && name.length <= 28 ? `, ${name}` : '';
  const owned = ownedPurchases(purchases);
  const products = [...new Set(owned.map((p) => courseForProduct(p.product_key)).filter(Boolean))];
  const hasCourse = products.some((p) => p.levels.includes(level));
  const welcomeBack = !!(stats.lessonActivity || path?.completed || exam?.activity || saved || stats.streakForgiving);
  // While a refresh is unverified nothing is sold: no offer, upsell or "free" label.
  const freeLesson = lesson && !hasFullCourse(level) && !uncertain;
  const previous = path?.review;
  const alternative = lesson && previous
    ? { href: previous.href, cta: `Review lesson ${previous.nr}` }
    : uncertain && plan.secondary?.href.startsWith('/courses/') ? null : plan.secondary;
  const caption = kind === 'exam' ? 'Exam preparation' : kind === 'placement' ? 'Placement test'
    : kind === 'offer' ? 'Free lesson complete' : kind === 'grammar' ? 'Grammar' : freeLesson ? 'Free lesson'
    : lesson ? `Your course · Lesson ${lesson.nr}` : kind === 'complete' ? 'Complete' : 'Your course';
  const summary = path?.completed ? `${path.completed} of ${path.total} ${path.guided ? 'lessons' : 'steps'} done`
    : hasCourse ? `${label} is yours` : null;
  const studyLevel = level || examTrack?.sublevels[0] || cur.level;
  const studyCur = studyLevel === cur.level ? cur : deriveCurrent(progress, studyLevel);
  const review = studyLevel === cur.level ? reviewTopic(progress, profile?.current_level) : reviewTopic(progress, studyLevel);
  const canOpen = hasLevelAccess(studyLevel);
  const canPractise = canOpen || hasExamPracticeAccess(purchases, studyLevel);
  const examGoal = examTrack && <ExamGoal examTrack={examTrack} date={profile?.exam_date} readiness={exam?.readiness} purchases={purchases} hasFullCourse={hasFullCourse} trialWindowOpen={trialWindowOpen()} />;
  const goal = profile?.daily_goal_target || DAILY_GOAL_TARGET;
  const trial = isInFreeTrial() && !hasActiveSubscription();
  const days = getTrialDaysRemaining();
  const grammarDone = studyCur.topics.filter((t) => isTopicCompleted(progress, studyCur.level, t.id)).length;
  const topicProgress = studyCur.nextTopic ? topicPercent(progress, studyCur.level, studyCur.nextTopic.id) : 0;
  const historyFailed = stats.incomplete || stats.speakingSessions === null || stats.xrayChecks === null;
  const showProgress = historyFailed || stats.streakForgiving || stats.activitiesToday || stats.speakingSessions || stats.xrayChecks || grammarDone || topicProgress;

  return (
    <div className="mx-auto min-h-screen max-w-6xl px-4 pb-24 pt-20 font-body text-siegel-deep sm:px-8 sm:pt-24">
      <SEO title="Dashboard - Your German Learning Progress" description="Return to your German course, review a lesson or practise for your exam." path="/dashboard" />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <p className="break-words text-base font-extrabold sm:text-lg">{welcomeBack ? 'Welcome back' : 'Guten Tag'}{nameText}</p>
        {summary && <p className="text-sm font-semibold text-graphite">{summary}</p>}
      </div>
      {uncertain && <div className="mb-4"><CourseAccessRetry inline /></div>}
      {!(uncertain && kind === 'offer') && <section aria-labelledby="next-step" className="grid items-center overflow-hidden rounded-[1.25rem] bg-siegel-wash px-5 py-5 sm:rounded-[1.625rem] sm:px-9 sm:py-7 md:grid-cols-[1.32fr_1fr] md:gap-4 lg:px-12 lg:py-9">
        <div className="min-w-0">
          <p className="text-xs font-extrabold uppercase tracking-[0.1em] text-siegel">{label && `${label} / `}{caption}</p>
          <h1 id="next-step" className="mt-3 font-display text-[2.1rem] font-semibold leading-[1.06] tracking-tight [overflow-wrap:anywhere] sm:text-5xl lg:text-[3.5rem]">{preview?.title || plan.title}</h1>
          <p className="mt-3 max-w-[42ch] text-base leading-relaxed text-graphite sm:text-lg">
            {saved ? 'Your place is saved. ' : null}{preview?.detail || plan.detail}
          </p>
          <div className="mt-5 flex flex-col items-stretch gap-x-5 gap-y-1 sm:flex-row sm:flex-wrap sm:items-center">
            <Button {...target(plan)} onClick={() => record('primary')} className="min-h-[3.25rem] !whitespace-normal text-center" data-dashboard-action={kind}>
              {saved ? `Resume lesson ${lesson.nr}` : plan.cta}<ArrowRight aria-hidden="true" size={18} className="shrink-0" />
            </Button>
            {alternative && <ActionLink action={alternative} onClick={() => record('secondary')} className={quietLink} />}
            {kind === 'unknown' && <button className={quietLink} onClick={reload}>Retry progress</button>}
          </div>
        </div>
        <LessonScene level={level} nr={lesson?.nr || previous?.nr} exam={kind === 'exam'} />
      </section>}

      <div className="my-6 grid gap-7 sm:my-9 md:grid-cols-[1.3fr_1fr] md:gap-[6%]">
        <div id="learning-path" className="min-w-0 scroll-mt-24" tabIndex={-1}>
          {path ? <CoursePath level={level} path={path} unverified={uncertain} /> : kind === 'exam' && examGoal ? examGoal :
            kind === 'grammar' ? <section>
              <h2 className={heading}>Your grammar path</h2>
              <p className="mt-2 text-graphite">{studyCur.level.toUpperCase()} · {studyCur.topics.length} topics</p>
              {studyCur.topics.slice(studyCur.nextIndex, studyCur.nextIndex + 3).map((topic) =>
                <a className="flex min-h-12 items-center justify-between gap-3 border-b border-rule py-2 font-bold text-siegel hover:underline"
                  key={topic.id} href={`/grammar/${studyCur.level}/${topic.slug}/`}>{topic.titleEn}<ArrowRight aria-hidden="true" size={16} /></a>)}
            </section> :
            <section><h2 className={heading}>{kind === 'exam' ? 'Exam resources' : 'Your learning options'}</h2>
              <p className="mt-3 text-graphite">{kind === 'exam' ? 'Explore the format and choose a skill to practise.' : 'Choose your own starting point and return to your course at any time.'}</p>
              <a className={quietLink} href={kind === 'exam' ? '/pruefung/' : '/courses/'}>{kind === 'exam' ? 'Browse exams' : 'Browse courses'} →</a>
            </section>}
          {choices.length > 0 && (choices.length > 1 || selectedLevel || !path) && (
            <label className="mt-4 flex flex-wrap items-center gap-3 text-sm font-bold">Choose a course
              <select className="min-h-11 max-w-full rounded-xl border border-siegel bg-white px-3" value={selectedLevel || ''}
                onChange={(e) => {
                  const value = e.target.value || null;
                  selectDashboardLevel(user.id, value);
                  setSelected(value);
                  record('switch');
                }}>
                <option value="">Recommended{!selectedLevel && path ? ` · ${label}` : ''}</option>
                {choices.map((l) => <option key={l} value={l}>{l.toUpperCase()}{hasFullCourse(l) || uncertain ? '' : ' · Free lesson'}</option>)}
              </select>
            </label>
          )}
        </div>
        <div id="practice" tabIndex={-1} className="min-w-0 scroll-mt-24">
          {practiceLesson ? <QuickPractice level={level} lessonNr={practiceLesson.nr} review={!!path.review} onAttempt={() => record('practice')} />
            : kind === 'exam' ? <section><h2 className={heading}>Try a short reply</h2>
              <p className="mt-4 border-t border-rule pt-4 text-graphite">A friend invites you to dinner. Thank them and ask what time to come.</p>
              <details className="mt-3"><summary className={quietLink + ' cursor-pointer'}>Show an example</summary>
                <p lang="de" className="text-lg">Liebe Sara, vielen Dank für die Einladung! Wann soll ich kommen?</p></details></section>
            : <section><h2 className={heading}>{review ? 'A quick review' : 'Grammar practice'}</h2>
              <p className="mt-4 text-graphite">{review ? 'Revisit a topic you’ve studied.' : 'Read an explanation and try an example.'}</p>
              <a className={quietLink} href={review ? `/grammar/${review.level}/${review.topic.slug}/` : `/grammar/${studyCur.level}/`}>{review?.topic.titleEn || `Explore ${studyCur.level.toUpperCase()} grammar`} →</a>
            </section>}
        </div>
      </div>

      <RealLifePractice key={studyLevel} userId={user.id} level={studyLevel || profile?.current_level} onAction={record} />
      {kind !== 'exam' && examTrack && <div className="mb-7 border-t border-rule pt-6">{examGoal}</div>}
      {(owned.length > 0 || trial) && <section className="mb-6 border-t border-rule pt-5">
        <h2 className={heading}>Your access</h2>
        <div className="flex flex-wrap gap-x-6">
          {products.map((product) => <Link key={product.key} className={quietLink} to={product.home || `/${COURSE_LEVELS.includes(product.levels[0]) ? 'course' : 'level'}/${product.levels[0]}`}>{product.name} →</Link>)}
          {owned.some((p) => p.product_key === 'telc_b1_komplett') && <Link to="/telc-b1-kurs" className={quietLink}>telc B1 exam plan →</Link>}
          {ownsExamProgramme(owned, 'start-deutsch-1') && !products.some((p) => p.home === '/start-deutsch-1-kurs') &&
            <Link to="/start-deutsch-1-kurs" className={quietLink}>A1 exam plan →</Link>}
        </div>
        {trial && <p className="mt-2 text-graphite">Your AI practice trial has {days} {days === 1 ? 'day' : 'days'} left. Course purchases are separate. {!uncertain && <a href="/pricing/" className={quietLink}>See courses →</a>}</p>}
      </section>}
      {!!showProgress && <details className="mb-5 border-t border-rule pt-3">
        <summary className="cursor-pointer py-3 font-bold">Your practice history{historyFailed && ' · Some activity unavailable'}</summary>
        {historyFailed && <div role="status" className="text-graphite">
          <p>{stats.speakingSessions === null && stats.xrayChecks === null ? 'Speaking and Sentence X-Ray history is unavailable.'
            : stats.speakingSessions === null ? 'Speaking history is unavailable.'
            : stats.xrayChecks === null ? 'Sentence X-Ray history is unavailable.'
            : 'We couldn’t load all your activity.'}</p>
          <button type="button" className={quietLink} disabled={retryingHistory}
            onClick={() => { setStats({ ...stats, retrying: true }); setHistoryRetry((n) => n + 1); }}>{retryingHistory ? 'Checking history…' : 'Retry history'}</button>
        </div>}
        <ul className="flex flex-wrap gap-x-6 gap-y-2 py-3 text-graphite">
          {!stats.incomplete && stats.streakForgiving > 0 && <li>Day streak · {stats.streakForgiving}</li>}
          {!stats.incomplete && stats.activitiesToday > 0 && <li>Activities today · {stats.activitiesToday} (goal {goal})</li>}
          {stats.speakingSessions > 0 && <li>Speaking sessions · {stats.speakingSessions}</li>}
          {stats.xrayChecks > 0 && <li>Sentence X-Ray checks · {stats.xrayChecks}</li>}
          {grammarDone > 0 && <li>{studyCur.level.toUpperCase()} grammar · {grammarDone} topics completed</li>}
          {topicProgress > 0 && <li>{studyCur.nextTopic.titleEn} · {topicProgress}%</li>}
        </ul>
      </details>}
      {/* Unread grammar progress has no "current topic": Review opens the library, not topic 1. */}
      <StudyTools level={studyLevel} review={review} cur={progressError ? { ...studyCur, nextTopic: null } : studyCur} canPractise={canPractise} canOpen={canOpen} />
    </div>
  );
}
