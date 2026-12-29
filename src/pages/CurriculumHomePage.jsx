import { CourseHeader, LessonHero, CourseAbout, StepRow, NextIcon, StepTitle, StopIcon as Node } from '../components/course/room/CourseRoom.jsx';
import { CourseLayout, StudyAside } from '../components/course/room/CourseLayout.jsx';
import { RoomPanel } from '../components/course/room/RoomPanel.jsx';
import { roomNavigation } from '../lib/course/room.js';
import { roomName, stepLabel } from '../lib/course/roomText.js';
import PurchaseEntry from '../components/course/PurchaseEntry.jsx';
import LessonRing from '../components/course/LessonRing.jsx';
import EditionLink from '../components/EditionLink';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronDown, Compass } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSubscription } from '../contexts/SubscriptionContext';
import { LEVEL_ORDER } from '../config/levels.js';
import { courseMetaFor, checkpointMinutesEstimate, lektionMinutesEstimate, lektionPartEstimate } from '../data/curricula/meta.js';
import { courseTestDescription } from '../data/courseTests/index.js';
import { getProgramProgress } from '../services/programProgress';
import { loadDashboardStats } from '../services/dashboardStats';
import { curriculumPath, levelTestNodeId } from '../data/curricula/index.js';
import { SUPPORT_LINK } from '../data/navigation.js';
import { reviewLoad } from '../lib/reviewLoad.js';
import OpenPurchaseLine from '../components/course/OpenPurchaseLine.jsx';
import StartedPlanLinks from '../components/course/StartedPlanLinks.jsx';
import { isLevelFree, freeLektionen } from '../config/freeTier.js';
import { hasLocalProgress, localDoneIds, mergeLocalProgress } from '../lib/course/localProgress.js';
import { flushOutbox } from '../lib/course/syncOutbox.js';
import { latestRun } from '../lib/lesson/runState.js';
import { readCourseCursor } from '../services/courseCursor.js';
import { guidedResume } from '../lib/course/resume.js';
import { onlyFinalTestOpen, reconcileLevelTest } from '../lib/course/levelTestReconcile.js';
import { clearReturnPath } from '../lib/returnPath.js';
import ExamDatePlan from '../components/course/ExamDatePlan.jsx';
import CourseWelcome from '../components/course/CourseWelcome.jsx';
import KannIch from '../components/course/KannIch.jsx';
import { canDoLines, canDoList } from '../lib/course/canDo.js';
import { checksShown } from '../lib/course/checkShown.js';
import MilestoneCard from '../components/course/MilestoneCard.jsx';
import SEO from '../components/SEO';
import Button from '../components/ui/Button.jsx';
import Reveal from '../components/ui/Reveal.jsx';
import { useLessonLang } from '../lib/lesson/strings.js';
import { useScreenTitle } from '../hooks/useScreenTitle.js';
import SituationScene from '../components/illustrations/SituationScene.jsx';
import CoursePrice from '../components/CoursePrice.jsx';
import CourseBuyAction from '../components/course/CourseBuyAction.jsx';
import KeepProgressLink from '../components/course/KeepProgressLink.jsx';
import LessonGoals from '../components/course/LessonGoals.jsx';
import { sayIn, uiLanguage } from '../lib/uiLanguage.js';
import CourseAccessRetry from '../components/CourseAccessRetry.jsx';
import { courseForLevel } from '../data/pricing.js';
import { stationFor } from '../data/offers.js';
import { LEMONSQUEEZY_CONFIG } from '../config/lemonsqueezy.js';
import { setBuyIntent } from '../lib/buyIntent.js';
import { levelLockSignupHref } from '../lib/lockDoor.js';
import { setReturnPath } from '../lib/returnPath.js';
import { PLACEMENT_PROGRESS_KEY } from '../lib/placementRun.js';
import { safeGetJSON } from '../utils/safeStorage';

// Course home for a REBUILT level (docs/course-standard-2026-09-12.md): the
// path is 12 Lektionen + 4 checkpoints + the level test, grouped in four
// chapters. Progress lives in program_progress under `<level>_course`
// (a11_course …), written by the lesson engine and the checkpoint page, so
// the certificate and dashboard keep reading one ledger. Unlock is strict
// in-order, like the legacy course home. The Lehrplan (can-dos, exam parts,
// word count) is shown per chapter — buyers saw the same grid on the public
// course page; here it is the promise the learner is working through.
//
// P4 ("completion levers") adds three things and no gates:
//   * the exam-date plan (ExamDatePlan) in Calendar — a weekly
//     target when profiles.exam_date is set, a one-tap ask when it is not;
//   * the streak is the FORGIVING one (one missed day per rolling seven
//     is forgiven — src/services/dashboardStats.js), because a strict streak
//     punishes a normal week and is the thing learners quit over. Since Wave 1
//     (2026-10-14) it is one line of the "Kann ich" block, which leads the home
//     with the can-dos of the finished Lektionen instead of XP (canDo.js);
//   * a SIGNED-OUT visitor's locally finished Lektionen render as done
//     (src/lib/course/localProgress.js), and the first load with a user
//     present merges them into the account.
//
// Wave 1 (2026-09-19) adds the ORIENTATION layer for a lost first-time
// learner, all of it read from the level's meta module
// (src/data/curricula/a11.meta.js — English chrome derived from the German
// course, never retyped):
//   * chapter banners carry the chapter's English name, its German name as a
//     small line and the one-line story, instead of "Lektion 1–3";
//   * CourseWelcome (what this is, how a Lektion works, who you meet, what you
//     will be able to do) sits in About in one closed box, "How this
//     course works", for everybody. Until 2026-12-25 it stood open for a
//     visitor, and on a phone the lessons began twelve screens further down.
//     It is available to every learner;
//   * no tour opens by itself (Wave 1, 2026-10-14): the three-step FirstRunTour
//     sat on top of the welcome that already says the same, so it is gone and
//     the welcome is the one orientation, always one tap away;
//   * ENDOWED progress: a learner whose placement test (profiles.current_level,
//     UPPERCASE in the DB) suggests a level above this one, or who arrives from
//     the results page with `?from=placement`, has every node open. Nothing is
//     marked done for them — "your test suggests", never a level promise — and
//     the in-order rule simply stops applying.

/** The orientation module for a level, when one exists (A1.1 only today). */

/** Is `placed` (profiles.current_level, either case) strictly above `level` on the ladder? */
export const placedAbove = (placed, level) => {
  const a = LEVEL_ORDER.indexOf(String(placed || '').toUpperCase());
  const b = LEVEL_ORDER.indexOf(String(level || '').toUpperCase());
  return a >= 0 && b >= 0 && a > b;
};

export const programKeyFor = (level) => `${String(level).toLowerCase().replace('.', '')}_course`;

const hrefFor = (level, node) => {
  if (node.kind === 'lektion') return `/course/${level}/l/${node.nr}`;
  if (node.kind === 'checkpoint') return `/course/${level}/checkpoint/${node.nr}`;
  return `/modelltest/${node.testSlug}`;
};

// The final test of a FREE level is free too: /modelltest/<testSlug> sits
// behind ExamSubscriptionGuard, whose gate for a course test is
// hasLevelAccess(level) — true for every signed-in user when the level is in
// FREE_LEVELS. A signed-out visitor is asked to sign in there, never to pay.
// Say so on the node and in the footer, so the last step of the free course
// never reads like an unmarked paywall (Wave 0 front door).
// …unless the course is free only up to its first Lektion (Lektion gate): then the test is part of the paid rest.
const finalTestLabel = (level, lang) => {
  const free = isLevelFree(level) && !freeLektionen(level);
  if (lang === 'de') return free ? 'Abschlusstest · frei' : 'Abschlusstest';
  return free ? 'Final test · free' : 'Final test';
};
const kindLabelFor = (level, lang) => ({ lektion: lang === 'de' ? 'Lektion' : 'Lesson', checkpoint: 'Checkpoint', leveltest: finalTestLabel(level, lang) });
export default function CurriculumHomePage({ curriculum }) {
  const { user, loading: authLoading = true } = useAuth();
  const [lang] = useLessonLang();
  useScreenTitle(null, uiLanguage(lang)); // SEO below carries the title
  const de = lang === 'de';
  const { profile, hasFullCourse, loading: subLoading, accountVerified, billingVerified } = useSubscription() || {};
  const [searchParams, setSearchParams] = useSearchParams();
  const navigation = roomNavigation(searchParams, setSearchParams);
  const { tab } = navigation;
  const language = uiLanguage(lang);
  const say = sayIn(language);
  const level = curriculum.level;
  // Lektion gate (src/config/freeTier.js): say where the free part ends before the learner walks into it.
  const freeNr = freeLektionen(level);
  const payNotice = freeNr > 0 && Boolean(hasFullCourse) && !hasFullCourse(level);
  const unverified = user && !accountVerified;
  const course = courseForLevel(level);
  const buyable = course && !course.comingSoon && LEMONSQUEEZY_CONFIG.levelCourses[course.key]?.variantId;
  const nextLesson = `/course/${level}/l/${freeNr + 1}`;
  const meta = courseMetaFor(level);
  // Welcome copy is a separate authored surface; an orientation-only module supplies the path.
  const welcomeMeta = meta?.aboutEn ? meta : null;
  const programKey = programKeyFor(level);
  const KIND_LABEL = kindLabelFor(level, lang);
  // A Lektion's situation in the chrome language; English exists for the level with a meta module.
  const situationOf = (l) => (!de && meta?.lektionIntro?.[l.id]?.situationEn) || l.situation;
  // A visitor's progress is synchronous (localStorage), so their FIRST render is already final.
  // It used to wait for an effect: the 2,585 px welcome panel then appeared after first paint and
  // pushed the whole path down — CLS 0.365 on a cold mobile load (2026-10 measurement).
  const owner = user?.id;
  const scope = level + '/' + (owner || 'guest');
  // Account changes in another tab must not carry over this learner's numbers.
  const [progress, setDone] = useState(() => user ? null : { scope, ids: localDoneIds(curriculum.level) });
  const loaded = progress?.scope === scope && !!progress.ids;
  const failed = progress?.scope === scope && !progress.ids;
  const done = useMemo(() => loaded ? progress.ids : new Set(), [loaded, progress]);
  const [stats, setStats] = useState(null);
  const activityStreak = stats?.scope === scope ? stats.streak : 0;
  // Cards due today. Review leads the home, ahead of the next session (Wave 1, Codex review).
  const [reviews, setReviews] = useState(null);
  const reviewDue = reviews?.scope === scope ? reviews.due : 0;
  const [openChapter, setOpenChapter] = useState(null);
  // The step an owner tapped ahead of the order: one question is asked under it (id), nothing is closed.
  const [ask, setAsk] = useState(null);

  const path = useMemo(() => curriculumPath(curriculum), [curriculum]);
  // A Lektion's and a checkpoint's time as the range their own steps give (a11.meta.js), the final test's as its own minutes.
  const timeOf = (node) => {
    const l = node.kind === 'lektion' ? curriculum.lektionen.find((x) => x.id === node.id) : null;
    if (l?.flow === 'guided') {
      const { parts, lo, hi } = lektionPartEstimate(l);
      if (language === 'ar') return <span translate="no"> · {parts} أجزاء، نحو <bdi className="[direction:ltr]">{lo}–{hi}</bdi> دقيقة لكل جزء</span>;
      return de ? ` · ${parts} Teile à ca. ${lo}–${hi} Min.` : ` · ${parts} parts, about ${lo}–${hi} min each`;
    }
    if (l) { const e = lektionMinutesEstimate(l); return ` · ≈${e.lo}–${e.hi} min`; }
    if (node.kind === 'checkpoint') { const e = checkpointMinutesEstimate(); return ` · ≈${e.lo}–${e.hi} min`; }
    return node.minutes ? ` · ${node.minutes} min` : '';
  };
  // A Lektion left half-way (runState.js keeps it 7 days): offered by name, so stopping is never losing.
  const [bookmark, setBookmark] = useState(null);
  useEffect(() => {
    if (!owner || authLoading) return;
    let live = true;
    readCourseCursor(owner, level).then(cursor => {
      if (live) setBookmark({ scope, cursor });
    });
    return () => { live = false; };
  }, [owner, authLoading, level, scope]);
  const fullCourse = Boolean(hasFullCourse?.(level));
  const unfinished = useMemo(() => {
    if (owner) return loaded && guidedResume({
      owner, level, fullCourse, doneIds: done,
      evidence: bookmark?.scope === scope ? bookmark : null,
    })?.lesson;
    const lessons = curriculum.lektionen;
    const flows = Object.fromEntries(lessons.map(l => [l.id, l.flow || 'legacy']));
    const run = latestRun(level, lessons.map(l => l.id), Date.now(), null, flows);
    return lessons.find(l => l.id === run?.lektionId);
  }, [owner, loaded, level, fullCourse, done, bookmark, scope, curriculum]);

  useEffect(() => {
    // Signed out: the only progress that can exist is local (a free Lektion
    // finished before sign-up). Render it, so the path a visitor walked is
    // still visibly theirs.
    if (!user) { setDone({ scope, ids: localDoneIds(level) }); return; }
    let cancelled = false;
    const load = () => {
      getProgramProgress(user.id, programKey, { unknownOnError: true })
        .then(set => { if (!set) throw new Error('Progress unavailable'); return set; })
        // A pass whose completion write failed on the result screen is completed from the saved attempt.
        .then(async (set) => (onlyFinalTestOpen(path, set, curriculum) && (await reconcileLevelTest(user.id, curriculum))
          ? new Set(set).add(levelTestNodeId(curriculum))
          : set))
        // …and a checkpoint pass whose completion write failed, from its saved attempt row. Only a
        // checkpoint the learner has reached (its Lektionen done) can hold one, so the service loads
        // only then.
        .then(async (set) => {
          const reached = curriculum.checkpoints.some((cp) => !set.has(cp.id)
            && curriculum.lektionen.every((l) => l.nr > cp.afterLektion || set.has(l.id)));
          if (!reached) return set;
          const { reconcileCheckpoints } = await import('../services/checkpointService.js');
          const fixed = await reconcileCheckpoints(user.id, curriculum, set);
          return fixed.length ? new Set([...set, ...fixed]) : set;
        })
        .then((set) => { if (!cancelled) setDone({ scope, ids: set }); })
        .catch(() => { if (!cancelled) setDone({ scope, ids: null }); });
      loadDashboardStats(user.id)
        .then((s) => { if (!cancelled && s) setStats({ scope, streak: s.streakForgiving ?? s.streak ?? 0 }); })
        .catch(() => {});
      // On demand: reviewService pulls the pool rules, which the home chunk otherwise never needs.
      import('../services/reviewService.js')
        .then(({ fetchReviewCounts }) => fetchReviewCounts(user.id, level))
        .then((c) => { if (!cancelled) setReviews({ scope, due: c.due || 0 }); })
        .catch(() => {});
    };
    // Merge first when there is something local to merge, and send any finished
    // run still waiting in the sync outbox (syncOutbox.js), so the very first
    // signed-in render already shows the learner's own work as done.
    const sync = () => (hasLocalProgress(level) ? mergeLocalProgress(user.id) : Promise.resolve())
      .then(() => flushOutbox(user.id))
      .finally(load);
    sync();
    // Back online on this screen: send what is waiting, then show it. The player's own 'online'
    // listener leaves with the player, so a Lektion finished offline stayed queued — and the next
    // one locked — until another navigation or a reload (2026-10-25 cross-check, LSN-15).
    const onOnline = () => { if (!cancelled) sync(); };
    window.addEventListener('online', onOnline);
    return () => {
      cancelled = true;
      window.removeEventListener('online', onOnline);
    };
  }, [user, programKey, level, curriculum, path, scope]);

  // The recap's save-progress card remembered this page for the sign-up round
  // trip (src/lib/returnPath.js); signed in and here, that is done.
  useEffect(() => {
    if (user) clearReturnPath();
  }, [user]);

  const firstOpenIndex = path.findIndex((n) => !done.has(n.id));
  const current = firstOpenIndex === -1 ? null : path[firstOpenIndex];
  // An in-progress current lesson already has a destination. Give it one
  // resume action, keeping a separate link only for a different unfinished lesson.
  const resumeCurrent = loaded && current && unfinished?.id === current.id;
  const complete = firstOpenIndex === -1;
  // The next step is behind the purchase while cards from the free Lektion are due: the free review
  // is then the step this person can take, and it carries the main button.
  const nextLocked = payNotice && Boolean(current) && (current.kind !== 'lektion' || current.nr > freeNr);
  const reviewFirst = reviewDue > 0 && nextLocked;
  // That step says here what it is about and what it costs. „Continue" would only open the lock (2026-12-26).
  const offerHere = nextLocked && !subLoading && !unverified;
  const doneCount = path.filter((n) => done.has(n.id)).length;
  // Endowed: the placement test suggests a higher level, so every node is open
  // (never done). `?from=placement` covers the signed-out visitor whose result
  // could not be written to a profile.
  const endowed = placedAbove(profile?.current_level, level) || searchParams.get('from') === 'placement';
  // The course the test pointed at, for the sentence that says so: it must not end at a purchase that does not fit.
  const placedStation = placedAbove(profile?.current_level, level) ? stationFor(profile.current_level) : null;
  const firstScene = level === 'a1.1' && current?.kind === 'lektion' && current.nr === 1 && !resumeCurrent;
  // A visit counts for activity, but the day-one card congratulates a finished lesson.
  const streak = activityStreak === 1 && !doneCount ? 0 : activityStreak;
  const fresh = loaded && doneCount === 0;
  // A checkpoint's stored name is German ("Checkpoint 1: Lektion 1–3"); the English page says "Lessons".
  const titleOf = (node) => (!de && node.kind === 'checkpoint' ? node.title.replace(/^(Checkpoint \d+): Lektion /, '$1: Lessons ') : node.title);
  // Whoever has just seen a result of the level test in this tab, or has one in the account, is not sent back to it.
  const levelKnown = Boolean(profile?.current_level) || safeGetJSON(PLACEMENT_PROGRESS_KEY, null, { session: true })?.testState === 'results';
  const wordsTotal = curriculum.lektionen.reduce((s, l) => s + (l.wortfeld?.length || 0), 0);

  // Chapters: each checkpoint closes the Lektionen since the previous one.
  const chapters = [];
  let bucket = [];
  path.forEach((node, i) => {
    bucket.push({ ...node, index: i });
    if (node.kind === 'checkpoint' || node.kind === 'leveltest') { chapters.push(bucket); bucket = []; }
  });
  if (bucket.length) chapters.push(bucket);

  const items = chapters.flatMap((nodes, ci) => nodes.map(node => {
    const isDone = done.has(node.id);
    const unlocked = (!user || loaded) && (endowed || node.index === 0 || done.has(path[node.index - 1].id));
    const isCurrent = (!user || loaded) && current && current.id === node.id;
    const known = !user || (loaded && !subLoading);
    const paid = payNotice && (node.kind !== 'lektion' || node.nr > freeNr);
    const state = !known ? 'waiting' : paid ? 'locked' : isDone ? 'done' : isCurrent ? 'current' : unlocked ? 'open' : 'later';
    const lektion = node.kind === 'lektion' && curriculum.lektionen.find(l => l.id === node.id);
    const detail = lektion?.situation ? `${situationOf(lektion)}` : '';
    return { ...node, chapter: ci + 1, state, done: isDone, href: hrefFor(level, node), detail, resume: unfinished?.id === node.id };
  }));
  const facts = say(`${curriculum.lektionen.length} lessons · ${curriculum.checkpoints.length} checkpoints · ${wordsTotal} words`,
    `${curriculum.lektionen.length} Lektionen · ${curriculum.checkpoints.length} Checkpoints · ${wordsTotal} Wörter`,
    `${curriculum.lektionen.length} درسًا · ${curriculum.checkpoints.length} اختبارات مرحلية · ${wordsTotal} كلمة`);
  const ready = loaded && (!user || !subLoading);
  const review = reviewDue > 0 ? { id: 'review', kind: 'review', href: `/course/${level}/review` } : null;
  if (failed) return <div className="course-room cr-site" role="alert">
    <p>{say('Could not load your progress.', 'Ihr Lernstand konnte nicht geladen werden.', 'تعذّر تحميل تقدّمك.')}</p>
    <Button onClick={() => window.location.reload()}>{say('Try again', 'Erneut versuchen', 'حاول مجددًا')}</Button>
  </div>;
  return (
    <div className="min-h-screen bg-paper font-body text-ink" lang={language}>
      {ready && accountVerified && billingVerified && owner && fullCourse &&
        <PurchaseEntry level={level} items={items} language={language} />}
      <SEO title={`${curriculum.code} ${de ? 'Kurs' : 'Course'}`} path={`/course/${curriculum.code.toLowerCase()}`} />
      <div className="course-room cr-site">
        <CourseHeader {...navigation} level={level} lang={language}>
          <Reveal as="h1">{roomName(level, language)}</Reveal>
          {user && <span className="sr-only">{sayIn(uiLanguage(lang))('Course progress', 'Kursfortschritt', 'تقدّمي')}{loaded && <bdi>{doneCount} / {path.length}</bdi>}</span>}
        </CourseHeader>
        {!ready && tab !== 'lessons' ? <p role="status">{say('Loading your progress …', 'Ihr Fortschritt wird geladen …', 'جارٍ تحميل تقدّمك…')}</p> :
        <CourseLayout key={scope} {...navigation} level={level} lang={language} scope={'guided:' + scope} items={items} exam={user && profile?.exam_date} review={review}>
          <StudyAside>
            {ready && tab !== 'calendar' && reviewDue > 0 && !complete && (
              <div className="cr-review" data-review-due data-review-priority={reviewFirst ? 'primary' : 'secondary'}>
                <div className="text-[0.9375rem] text-ink">
                  <p className="font-bold">{reviewFirst
                    ? de ? `Ihre Wörter aus Lektion ${freeNr} sind bereit` : `Your words from lesson ${freeNr} are ready`
                    : de ? 'Zuerst kurz wiederholen' : 'A short review first'}</p>
                  <p className="text-graphite">{reviewLoad(reviewDue, de)}</p>
                </div>
                <Button to={`/course/${level}/review`} variant={reviewFirst ? 'primary' : 'secondary'} className="shrink-0">{de ? 'Wiederholung starten' : 'Start my review'} →</Button>
              </div>
            )}
          </StudyAside>
        <RoomPanel>
          {tab === 'lessons' && <>
            {payNotice && !subLoading && unverified && <CourseAccessRetry inline de={de} />}
            <Reveal delay={140}>
              {/* Until the account's progress is in, no step is named: the first Lektion flashed as „Start here". */}
              {user && !loaded ? (
                <p role="status" className="mt-4 flex min-h-[5.25rem] items-center rounded-clay border border-rule bg-white p-4 text-[0.9375rem] text-graphite">
                  {de ? 'Ihr Fortschritt wird geladen …' : 'Loading your progress …'}
                </p>
              ) : complete ? (
                <div className="mt-4"><Button to={`/course/${level}/complete`} variant="celebrate" size="lg">{de ? 'Kurs abgeschlossen · zum Ergebnis' : 'Course complete · see your result'} →</Button></div>
              ) : current ? (
                <div data-next-step={offerHere ? 'offer' : 'open'}>
                  <LessonHero level={level} item={current} lang={language}
                    art={firstScene && <SituationScene lektionId={current.id} className="object-cover" />}>
                    <div className="cr-eyebrow" translate="no">{resumeCurrent ? say('Pick up where you stopped', 'Hier fortsetzen', 'تابع من حيث توقّفت') : doneCount === 0 ? say('Start here', 'Hier starten', 'ابدأ هنا') : say('Up next', 'Als Nächstes', 'الخطوة التالية')} · {stepLabel(current, language)}</div>
                    <h2 translate="no"><StepTitle level={level} item={current} lang={language} /></h2>
                    {firstScene && <p>
                      {de ? 'Ana ist neu in Bremen. Hören Sie, wie sie sich vorstellt. Dann sagen Sie Ihren eigenen Namen.'
                        : 'It’s Ana’s first day in Bremen. Listen to her introduce herself, then say your own name.'}
                    </p>}
                    <p className="text-sm">{KIND_LABEL[current.kind]}{timeOf(current)}</p>
                    {!offerHere && <Button to={hrefFor(level, current)} variant={reviewFirst ? 'secondary' : 'primary'} size="lg" shimmer={!reviewFirst} disabled={!ready}>
                      {resumeCurrent ? say('Resume', 'Fortsetzen', 'تابع الدرس') : doneCount === 0 ? (de ? 'Starten' : 'Start') : (de ? 'Weiter' : 'Continue')} <NextIcon />
                    </Button>}
                  </LessonHero>
                {offerHere && (
                  <div className="mt-4 border-t border-rule pt-4">
                    {/* Price and button first: below the goals the button left the first screen of a phone. */}
                    <p className="text-[0.9375rem] text-ink">
                      {de ? `Diese ${current.kind === 'lektion' ? 'Lektion' : 'Etappe'} gehört zum Kurs ${curriculum.code}.` : `This ${current.kind === 'lektion' ? 'lesson' : 'step'} is part of the ${curriculum.code} course.`}
                      {' '}<span className="font-bold"><CoursePrice level={level} language={uiLanguage(lang)} /></span>
                    </p>
                    <CourseBuyAction level={level} language={lang} surface="lock" second={reviewFirst} />
                    {current.kind === 'lektion' && <LessonGoals level={level} nr={current.nr} lang={uiLanguage(lang)} heading={false} className="mt-4" />}
                    {!user && <KeepProgressLink door="home" level={level} lang={uiLanguage(lang)} className="mt-3" />}
                  </div>
                )}
                </div>
              ) : null}
              {loaded && unfinished && !resumeCurrent && !done.has(unfinished.id) && (!payNotice || unfinished.nr <= freeNr) && (
                <p className="mt-3 text-[0.875rem] text-graphite">
                  <Link to={`/course/${level}/l/${unfinished.nr}`} className="inline-flex min-h-11 items-center font-bold text-siegel-deep underline underline-offset-2 hover:text-ink">
                    {de ? `Lektion ${unfinished.nr} ist noch offen — setzen Sie dort fort` : `Lesson ${unfinished.nr} is half-done — pick up where you stopped`} →
                  </Link>
                </p>
              )}
              {welcomeMeta && fresh && !endowed && !levelKnown && (
                <p className="mt-2 text-[0.875rem]">
                  <Link to="/level-test/" className="inline-flex min-h-11 items-center font-bold text-siegel-deep underline underline-offset-2 hover:text-ink">
                    {de ? `Nicht sicher, ob ${curriculum.code} Ihr Niveau ist? Zum Einstufungstest` : `Not sure ${curriculum.code} is your level? Take the placement test`}
                  </Link>
                </p>
              )}
            </Reveal>

          </>}
          {tab === 'about' && <CourseAbout lang={language} level={level} facts={facts}>
            <Reveal delay={180} className="mt-5">
              {endowed && (
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-pill bg-white/80 px-3 py-1 font-data text-xs font-bold text-siegel-deep ring-1 ring-rule" data-endowed>
                  <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {de ? `Ihr Test deutet auf ein Niveau über ${curriculum.code} hin.${payNotice ? '' : ' Alle Schritte sind offen. Wählen Sie Ihren Einstieg.'}` : `Your test suggests a level above ${curriculum.code}${payNotice ? '.' : ' — everything here is open; start where you like.'}`}
                </p>
              )}
              {endowed && payNotice && (
                <p className="mt-1">
                  <a href={placedStation?.coursePage || '/courses/'} data-placed-course className="inline-flex min-h-11 items-center text-sm font-bold text-siegel-deep underline underline-offset-2 hover:text-ink">
                    {placedStation
                      ? sayIn(uiLanguage(lang))(`See the ${placedStation.code} course`, `Kurs ${placedStation.code} ansehen`, `اطّلع على دورة ${placedStation.code}`)
                      : sayIn(uiLanguage(lang))('See all eight courses', 'Alle acht Kurse ansehen', 'اطّلع على الدورات الثماني')}
                  </a>
                </p>
              )}
            </Reveal>
            {loaded && curriculum.lektionen.some((l) => done.has(l.id)) && (
              <Reveal delay={140} className="mt-5">
                <KannIch
                  items={canDoList(curriculum, done, checksShown())}
                  checkpointsPassed={curriculum.checkpoints.filter((cp) => done.has(cp.id)).length}
                  checkpointsTotal={curriculum.checkpoints.length}
                  streak={activityStreak}
                />
              </Reveal>
            )}

            {loaded && <MilestoneCard streak={streak} />}

            <Reveal delay={200}>
              {/* A level with welcome copy says this at the end of „How this course works“. */}
              {!welcomeMeta && (
                <details className="mt-3 text-sm text-graphite">
                  <summary className="min-h-11 cursor-pointer content-center font-bold text-siegel-deep">
                    {de ? 'Wie funktioniert der Abschlusstest?' : 'How does the final test work?'}
                  </summary>
                  <p className="leading-relaxed">{courseTestDescription(curriculum.testSlug, lang)}</p>
                </details>
              )}
            </Reveal>
          </CourseAbout>}
          {tab === 'calendar' && <div>
              {user && level === 'a1.1' && !profile?.exam_date ? (
                <details className="mt-3 text-sm text-graphite">
                  <summary className="min-h-11 cursor-pointer content-center font-bold text-siegel-deep">
                    {de ? 'Prüfung planen (optional)' : 'Plan for an exam (optional)'}
                  </summary>
                  <ExamDatePlan curriculum={curriculum} path={path} doneIds={done} />
                </details>
              ) : <ExamDatePlan curriculum={curriculum} path={path} doneIds={done} />}
          </div>}
          {tab === 'lessons' && <>
            {/* After the trial this page is the start page of a free learner: a payment left open is offered here too. */}
            {user && <OpenPurchaseLine userId={user.id} de={de} className="mt-4" />}

            {/* Said once: where the next step is behind the purchase, the card above has the price and the button. */}
            {!offerHere && payNotice && !subLoading && !unverified && (
              <Reveal delay={220} data-lektion-gate className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-clay border border-rule bg-white p-4">
                <p className="text-[0.9375rem] font-bold text-ink">
                  {de ? `Lektion ${freeNr} ist kostenlos. Den restlichen Kurs kaufen Sie einmalig.` : `Lesson ${freeNr} is free. The rest of this course is a one-time purchase.`}
                  {' '}<CoursePrice level={level} language={lang} />
                </p>
                {buyable && (
                  <Button
                    {...(user ? { to: `/subscription?buy=${course.key}`, state: { from: { pathname: nextLesson } } }
                      : { href: levelLockSignupHref(level), onClick: () => { setBuyIntent(course.key); setReturnPath(nextLesson); } })}
                    variant="secondary" size="sm">
                    {de ? `${course.code}-Kurs kaufen` : `Get the ${course.code} course`}
                  </Button>
                )}
              </Reveal>
            )}
          </>}
        {tab === 'about' && <div className="mt-5">
        {welcomeMeta && (
          <details id="dm-course-welcome-panel" className="group mb-8 rounded-clay border border-rule bg-white">
            <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 rounded-clay px-4 py-2 font-bold text-siegel-deep hover:bg-siegel-wash [&::-webkit-details-marker]:hidden">
              <Compass className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{de ? 'So funktioniert der Kurs' : 'How this course works'}</span>
              <ChevronDown className="ms-auto h-5 w-5 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
            </summary>
            <CourseWelcome curriculum={curriculum} meta={welcomeMeta} className="pb-6 pt-3" />
          </details>
        )}

          <EditionLink />
        </div>}
        {tab === 'lessons' && <div>
        <div className="cr-list-head" translate="no">
          <h2>{say('Course materials', 'Kursmaterial', 'محتوى الدورة')}</h2>
          <span>{facts}</span>
        </div>
        {chapters.map((nodes, ci) => {
          const lektionen = nodes.filter((n) => n.kind === 'lektion').map((n) => curriculum.lektionen.find((l) => l.id === n.id)).filter(Boolean);
          const chapterDone = nodes.filter((n) => done.has(n.id)).length;
          const isFinal = nodes.find((n) => n.kind === 'leveltest') && lektionen.length === 0;
          const chapterMeta = !isFinal && meta ? meta.chapters[ci] : null;
          const title = isFinal
            ? (de ? 'Abschlusstest' : 'Final test')
            : (de ? chapterMeta?.titleDe : chapterMeta?.titleEn) ?? `${de ? 'Lektion' : 'Lessons'} ${lektionen[0]?.nr}–${lektionen[lektionen.length - 1]?.nr}`;
          const canDos = lektionen.flatMap((l) => l.canDo || []);
          const teile = [...new Set(lektionen.flatMap((l) => l.examTeile || []))];
          const open = openChapter === ci;
          return (
            <section key={ci} className="cr-group">
              <div className="cr-group-head">
                {!isFinal && lektionen[0] && level === 'a1.1' && <SituationScene lektionId={lektionen[0].id}
                  className="aspect-[3/1] w-full rounded-clay object-cover object-[50%_20%]" />}
                <strong>
                  {chapterMeta && <span className="text-sm">{de ? 'Kapitel' : 'Chapter'} {ci + 1} · </span>}
                  {title}
                </strong>
                {ready && <bdi>{chapterDone} / {nodes.length}</bdi>}
                {canDos.length > 0 && (
                  <button type="button" onClick={() => setOpenChapter(open ? null : ci)} aria-expanded={open}
                    className="inline-flex min-h-11 items-center gap-1 text-sm font-bold">
                    {de ? 'Lehrplan' : 'Syllabus'} <ChevronDown className={`h-4 w-4 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
                  </button>
                )}
              </div>
              {open && (
                <div className="mt-2 rounded-clay border border-rule bg-white p-4 text-[0.875rem]">
                  {chapterMeta && <p className="mb-3">{!de && <bdi lang="de">{chapterMeta.titleDe} · </bdi>}{de ? lektionen.map(l => l.situation).join(' · ') : chapterMeta.storyEn}</p>}
                  <p className="font-data text-xs font-bold uppercase tracking-[0.13em] text-graphite">{de ? 'Das kann ich danach' : 'What I can do afterwards'}</p>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-ink">{lektionen.flatMap((l) => canDoLines(l, lang)).map((c) => <li key={c}>{c}</li>)}</ul>
                  {teile.length > 0 && <p className="mt-3 text-graphite"><span className="font-bold text-ink">{de ? 'Prüfungsteile:' : 'Exam parts:'}</span> <span lang="de">{teile.join(' · ')}</span></p>}
                </div>
              )}

              <ol>
                {nodes.map(node => {
                  const item = items[node.index];
                  const { state } = item;
                  const row = <StepRow item={item} level={level} lang={language}
                    marker={<LessonRing state={state} size={40}><Node item={item} number /></LessonRing>}>
                    <span className="sr-only" lang="de">{titleOf(node)}</span>
                    {item.state === 'done' && <span className="sr-only">{say('(done)', '(abgeschlossen)', '(مكتمل)')}</span>}
                    {item.state === 'locked' && <span className="sr-only">{say(`Part of the full ${curriculum.code} course`, `Teil des ganzen Kurses ${curriculum.code}`, `ضمن الدورة الكاملة ${curriculum.code}`)}</span>}
                  </StepRow>;
                  return <li key={node.id}>
                    {item.state === 'waiting' ? row : item.state === 'later' ?
                      <button type="button" className="block w-full rounded-full" aria-expanded={ask === node.id}
                        onClick={() => setAsk(ask === node.id ? null : node.id)}>{row}</button>
                      : <Link className="block" to={item.href}>{row}</Link>}
                    {item.state === 'later' && ask === node.id && current && (
                      <OutOfOrder id={`ask-${node.id}`} first={current} firstHref={hrefFor(level, current)} href={item.href} de={de} />
                    )}
                  </li>;
                })}
              </ol>
            </section>
          );
        })}
        </div>}
        </RoomPanel>
        </CourseLayout>}

        {/* A free learner's start page after the trial, so whoever has started the old A1 plan finds it here too. */}
        {user && <StartedPlanLinks key={user.id} userId={user.id} level={level} className="mt-4 pb-5" />}

        <footer className="mt-4 border-t border-rule pt-6 text-sm text-graphite">
          <p>
            {de ? (endowed ? `${payNotice ? '' : 'Alle Lektionen sind für Sie offen. '}Ihr Fortschritt wird nach jedem Schritt gespeichert.` : 'Wir empfehlen die Lektionen der Reihe nach. Ihr Fortschritt wird nach jedem Schritt gespeichert.') : (endowed ? `${payNotice ? 'Your progress saves' : 'Every lesson is open for you and saves'} on every step.` : 'We suggest the lessons in order. Your progress saves on every step.')}
            {de ? (user ? ' Der aktuelle Übungsschritt kann nur in diesem Browser gespeichert sein.' : ' Bis zur Anmeldung bleibt Ihr Fortschritt auf diesem Gerät.') : (user ? ' Unfinished exercises may only be saved in this browser.' : ' Your progress saves on this device until you sign in.')}
          </p>
          <div className="mt-2 flex flex-wrap gap-x-5">
            <Link to={`/course/${level}/review`} className={FOOT_LINK}>{de ? 'Wiederholen' : 'Review'}</Link>
            <Link to={`/modelltest/${curriculum.testSlug}`} className={FOOT_LINK}>{finalTestLabel(level, lang)}</Link>
            <Link to={`/courses/${level.replace('.', '-')}/`} className={FOOT_LINK} reloadDocument>{de ? 'Lehrplan' : 'Syllabus'}</Link>
            <Link to="/courses/" className={FOOT_LINK} reloadDocument>{de ? 'Alle Kurse' : 'All courses'}</Link>
            {/* The course home drops the site footer (src/lib/chrome.js), so the
                way to reach a human has to live in this one-line footer too. */}
            <Link to={SUPPORT_LINK.href} className={FOOT_LINK}>{de ? SUPPORT_LINK.labelDe : SUPPORT_LINK.labelEn}</Link>
          </div>
        </footer>
      </div>
    </div>
  );
}

const FOOT_LINK = 'inline-flex min-h-11 items-center font-bold text-siegel hover:text-siegel-deep';

/** An owner tapped a step ahead of the order: say what we suggest, and leave the choice to the learner. */
function OutOfOrder({ id, first, firstHref, href, de }) {
  const at = first.kind === 'lektion' ? [`lesson ${first.nr}`, `Lektion ${first.nr}`] : first.kind === 'checkpoint' ? [`checkpoint ${first.nr}`, `Checkpoint ${first.nr}`] : ['the final test', 'den Abschlusstest'];
  return (
    <div
      id={id}
      role="group"
      tabIndex={-1}
      aria-labelledby={`${id}-text`}
      ref={(node) => { if (node && !node.contains(document.activeElement)) { node.focus({ preventScroll: true }); node.scrollIntoView({ block: 'nearest' }); } }}
      className="z-10 mt-3 w-64 max-w-full rounded-clay border border-rule bg-white p-4 text-center shadow-raise focus:outline-none"
    >
      <p id={`${id}-text`} className="text-[0.9375rem] font-bold text-ink">{de ? `Wir empfehlen zuerst ${at[1]}. Trotzdem öffnen?` : `We suggest ${at[0]} first. Open this one anyway?`}</p>
      <div className="mt-3 flex flex-col gap-2">
        <Button to={firstHref}>{de ? `Zu ${at[1]}` : `Go to ${at[0]}`}</Button>
        <Button to={href} variant="secondary">{de ? 'Trotzdem öffnen' : 'Open anyway'}</Button>
      </div>
    </div>
  );
}
