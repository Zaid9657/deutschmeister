import { readAloudBusy, watchReadAloud } from '../../lib/lesson/readAloudControls.js';
import { canChoose, finishActivity, initialTrail, leaveActivity } from '../../lib/lesson/activityOrder.js';
import StudentDesk from '../../components/lesson/StudentDesk.jsx';
import { useCourseCursor, useSyncCursor } from '../../hooks/useCourseCursor.js';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { curriculumFor, curriculumPath } from '../../data/curricula/index.js';
import buildLesson, { attemptFromCompletions } from '../../lib/lesson/buildLesson.js';
import { prevStageIndex, requeueFor, unservableIds } from '../../lib/lesson/requeue.js';
import { practiceScore, masteryStatus } from '../../lib/lesson/mastery.js';
import { skillLines, skillProps } from '../../lib/lesson/skillStatus.js';
import { countCompletedRuns, fetchWordsByIds, getLessonProgress, recordStageReach, startLesson } from '../../services/lessonService.js';
import { clearCourseContext, courseHome } from '../../lib/courseFlow.js';
import { hasLocalProgress, localRunCount, mergeLocalProgress, recordLocalLesson, retryLocalProgressSave } from '../../lib/course/localProgress.js';
import { buildCardIndex, fetchDueCards, warmupCards } from '../../services/reviewService.js';
import { enqueueRun, flushOutbox, outboxIsDurable, pendingRuns } from '../../lib/course/syncOutbox.js';
import { isFirstLesson, guestFirstRun, homeLessonEntry } from '../../lib/lesson/firstVisit.js';
import { clearRun, migrateRun, RUN_MAX_AGE_MS, stageItemCounts, packRun, readRun, resumeStageIndex, saveRun } from '../../lib/lesson/runState.js';
import LessonProgressBar from '../../components/lesson/LessonProgressBar.jsx';
import ComboChip, { nextCombo } from '../../components/lesson/ComboChip.jsx';
import LangToggle from '../../components/lesson/LangToggle.jsx';
import { readLessonLang, t, useLessonLang } from '../../lib/lesson/strings.js';
import StageShell from '../../components/lesson/StageShell.jsx';
import DialogStage from '../../components/lesson/DialogStage.jsx';
import WortfeldStage from '../../components/lesson/WortfeldStage.jsx';
import NoticeStage from '../../components/lesson/NoticeStage.jsx';
import PhonetikStage from '../../components/lesson/PhonetikStage.jsx';
import ReviewCard, { modeForCard } from '../../components/lesson/ReviewCard.jsx';
import { gradeCard } from '../../services/reviewService.js';
import { gradeTypedReview } from '../../lib/checkpoint/reviewGrading.js';
import { playChecked, speakGermanChecked, stopSound } from '../../lib/lesson/speech.js';
import { cardClip } from '../../lib/review/cardSound.js';
import PretestStage from '../../components/lesson/PretestStage.jsx';
import PracticeItem from '../../components/lesson/PracticeItem.jsx';
import DictationItem from '../../components/lesson/DictationItem.jsx';
import MatchItem from '../../components/lesson/MatchItem.jsx';
import WordOrderItem from '../../components/lesson/WordOrderItem.jsx';
import ListenSelectItem from '../../components/lesson/ListenSelectItem.jsx';
import SpeakingStage from '../../components/lesson/SpeakingStage.jsx';
import WritingStage from '../../components/lesson/WritingStage.jsx';
import GuideCard from '../../components/GuideCard.jsx';
import RecapStage from '../../components/lesson/RecapStage.jsx';
import { FeedbackArabicHelp } from '../../components/lesson/ArabicHelp.jsx';
import IntroStage from '../../components/lesson/IntroStage.jsx';
import { trackLessonCompleted, trackLessonResumed, trackLessonStageViewed, trackLessonStarted, trackLessonSyncFailed } from '../../lib/funnelTracking.js';
import SaveProgressAsk from '../../components/course/SaveProgressAsk.jsx';
import { isAskSettled, saveAskDue } from '../../lib/course/saveProgressAsk.js';
import { clearReturnPath } from '../../lib/returnPath.js';
import { rememberCheck } from '../../lib/course/checkShown.js';
import SessionBreak from '../../components/lesson/SessionBreak.jsx';
import { freeLektionen } from '../../config/freeTier.js';
import OtterSays from '../../components/illustrations/OtterSays.jsx';
import FullPageRedirect from '../../components/FullPageRedirect.jsx';
import { SESSION_COUNT, sessionCompleted, sessionOf } from '../../lib/lesson/sessions.js';
import useKeepFocus from '../../hooks/useKeepFocus.js';
import { useScreenTitle } from '../../hooks/useScreenTitle.js';

import { sceneStep, SCENE_PHASES } from '../../lib/lesson/buildGuided.js';
import { stageSteps } from '../../lib/lesson/stageReach.js';

const SceneStage = lazy(() => import('../../components/lesson/SceneStage.jsx'));
const SoundStage = lazy(() => import('../../components/lesson/SoundStage.jsx'));
const ReadStage = lazy(() => import('../../components/lesson/ReadStage.jsx'));
const FluencyStage = lazy(() => import('../../components/lesson/FluencyStage.jsx'));
const CheckStage = lazy(() => import('../../components/lesson/CheckStage.jsx'));

// The lesson player: route /course/:level/l/:nr, one stage per screen
// (docs/course-standard-2026-09-12.md §3). Everything it shows comes from the
// curriculum module and the exercise pool — this file sequences, it does not
// author. Persistence is best-effort and never blocks a stage.
//
// P4 closed the leak in "first lesson before sign-up": a signed-out learner
// used to play the whole lesson and have NOTHING written, so the work was gone
// the moment they signed up. Now the recap writes it to localStorage
// (src/lib/course/localProgress.js), the recap shows the save-progress card,
// and the first render WITH a user merges the local rows into lesson_progress
// / program_progress / lesson_attempts and clears the store. The merge runs
// here rather than in an auth callback because this and the course home are
// the only two screens where local course progress can exist.
//
// RESUME. The run (stage, item, answers) is saved to localStorage on every
// change and restored on mount (src/lib/lesson/runState.js), so a page
// load — or a return within 7 days — resumes the run instead of restarting the Lektion. The
// Sprechen stage's hand-off to the speaking coach is such a page load, and the
// coach's "Zurück zur Lektion" bar used to land the learner back on the intro.
// A resumed run rebuilds the identical stage list from the snapshot's
// `attempt` and warm-up cards, skips the intro, and the recap clears it.
//
// CHROME LANGUAGE. Every label this page and its stages show comes from
// src/lib/lesson/strings.js in the learner's chrome language — English by
// default, German in Deutsch-Modus (the LangToggle in the header row). The
// content (dialogue, questions, answers) is German in both.

/** The multi-item stages the player pages through one item at a time. */
const ITEM_STAGES = new Set(['practice', 'derived', 'dictation', 'requeue', 'warmup', 'sound', 'fluency']);

/** "Loading the lesson …" — while auth settles, or while a resumed run waits for its pool. */
function PlayerLoading() {
  return (
    <div className="min-h-screen bg-paper font-body text-graphite">
      <p className="mx-auto max-w-2xl px-4 py-16 text-sm italic">{t('player.loading', readLessonLang())}</p>
    </div>
  );
}

export function LessonPlayer(props) {
  const { user, loading } = useAuth();
  if (!props.preview && loading) {
    return <PlayerLoading />;
  }
  if (user && !props.preview) return <AccountRun key={user.id} owner={user.id} {...props} />;
  return <LessonRun key={user?.id || 'guest'} {...props} />;
}

/**
 * How long Start waits for the warm-up cards and the draw count before a run starts without them
 * (no warm-up; the draw known so far). A slow network costs the warm-up, never the lesson.
 */
const START_WAIT_MS = 4000;

/**
 * The owner boundary of one run, and the inputs it is built from (2026-10-25 cross-check, LSN-05 and
 * LSN-13). buildLesson is deterministic in (pool, warm-up cards, draw attempt), and two of those are
 * fetched. They used to land whenever they landed: a learner who pressed Start before the review cards
 * arrived had a warm-up inserted at index 0 under them — thrown back a stage, typed input lost — and a
 * late draw count could swap the practice seven mid-run. Now the intro shows at once, even while the
 * pool downloads (it needs only the curriculum and the Lektion); Start waits until the pool, the cards
 * and the count are in (START_WAIT_MS at most for the two fetches); and from Start on the inputs are
 * frozen — a late answer is ignored (`started`) and LessonStages is built from what Start saw.
 */
function AccountRun({ owner, ...props }) {
  const snapshot = useCourseCursor(owner, props.curriculum, props.lektion, props.pool);
  if (snapshot === undefined) return <PlayerLoading />;
  return <LessonRun {...props} accountRun={snapshot} />;
}

// The hand-off is a Start request. Reuse its readiness and once-only guards.
function HomeLessonStart({ start }) {
  useEffect(() => { start(); }, [start]);
  return <PlayerLoading />;
}

function LessonRun({ curriculum, lektion, pool, preview = false, accountRun }) {
  const { user } = useAuth();
  // The run this tab was in the middle of, if any (read once, on mount).
  // LessonPlayer waits for auth and remounts this run when the owner changes.
  const owner = user ? user.id : null;
  const [localRun] = useState(() => {
    if (preview) return null;
    if (!owner && isFirstLesson(curriculum.level, lektion.id)) return guestFirstRun();
    return readRun(curriculum.level, lektion.id, Date.now(), owner, lektion.flow || 'legacy');
  });
  const resumed = accountRun === undefined ? localRun : accountRun;
  // The DRAW attempt, derived from how often this learner has already finished
  // this Lektion — never a constant. It was `useState(1)` with no setter, which
  // meant the repeat that the standard makes the remediation path handed back
  // the identical seven for ever (DaF review #9 MAJOR 1). Signed in the count
  // comes from the attempt batches, signed out from the local store; either way
  // it is derived from what is already written, not from a new column.
  const [attempt, setAttempt] = useState(() => (resumed ? resumed.attempt : 1));
  // The count has been read (or given up on): Start waits for it.
  const [attemptSettled, setAttemptSettled] = useState(() => preview || !!resumed);
  // null = not loaded yet. A resumed run keeps the cards it was built with, so
  // a late fetch cannot insert or drop the warm-up and shift every stage.
  const [dueCards, setDueCards] = useState(() => (resumed ? resumed.dueCards : null));
  // One id per run, kept across a resume: joins its start, stages and completion in analytics.
  const [runId] = useState(() => (resumed && resumed.runId) || `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`);
  // The intro screen (IntroStage) is player state, not a stage: shown once per
  // run, before stage 0; preview mode and a resumed run skip it. Start fires
  // lesson_started.
  const [introDone, setIntroDone] = useState(preview || !!resumed);
  // From Start on, the run's inputs are frozen: neither fetch below may change them.
  const started = useRef(introDone);
  const startWrite = useRef(Promise.resolve());

  // Stage 0 warm-up: up to four cards due from the review ladder.
  useEffect(() => {
    if (resumed) return undefined;
    if (preview || !user) { setDueCards([]); return undefined; }
    let cancelled = false;
    const index = buildCardIndex(curriculum);
    fetchDueCards(user.id, curriculum.level, 4)
      .then((rows) => {
        if (cancelled || started.current) return;
        // Rows carry the key and the ladder step; the card's face comes from the curriculum.
        setDueCards(warmupCards(rows, index));
      })
      .catch(() => { if (!cancelled && !started.current) setDueCards([]); });
    return () => { cancelled = true; };
  }, [preview, user, curriculum, resumed]);

  useEffect(() => {
    if (preview) return undefined;
    if (!user) {
      if (!resumed) setAttempt(attemptFromCompletions(localRunCount(curriculum.level, lektion.id)));
      setAttemptSettled(true);
      return undefined;
    }
    let cancelled = false;
    // Merge first, THEN count: a guest who finished this Lektion three times
    // has those three runs in localStorage, and the count is only right once
    // they are batches in lesson_attempts. Reading the count before the merge
    // (two effects racing, as it used to be) is what handed the learner the
    // seven items they had just done — review #10 MAJOR 4.
    (hasLocalProgress(curriculum.level) ? mergeLocalProgress(user.id) : Promise.resolve(0))
      .then(() => getLessonProgress(user.id, curriculum.level))
      .then((rows) => {
        const row = rows.get(lektion.id);
        return countCompletedRuns(user.id, {
          level: curriculum.level,
          lektionId: lektion.id,
          completed: !!(row && row.completed_at),
        });
      })
      // A resumed run keeps the draw it was answering; nothing was finished
      // since it was saved, so the count could only disagree in an edge case,
      // and a changed draw under a restored item index would be a blank screen.
      // The same holds once Start has been pressed on a fresh run.
      .then((runs) => { if (!cancelled && !resumed && !started.current) setAttempt(attemptFromCompletions(runs)); })
      .catch(() => { /* fail-soft: attempt 1 */ })
      .finally(() => { if (!cancelled) setAttemptSettled(true); });
    return () => { cancelled = true; };
  }, [preview, user, curriculum.level, lektion.id, resumed]);

  // A slow network does not hold Start for long: the run starts with what is known by then.
  useEffect(() => {
    if (introDone) return undefined;
    const timer = setTimeout(() => {
      setDueCards((cards) => cards || []);
      setAttemptSettled(true);
    }, START_WAIT_MS);
    return () => clearTimeout(timer);
  }, [introDone]);

  // Signed in, the learner is back where the ask's round trip was meant to
  // bring them: the remembered place has done its job.
  useEffect(() => {
    if (user && !preview) clearReturnPath();
  }, [user, preview]);

  // Everything the stage list is built from is in.
  const ready = Boolean(pool) && dueCards !== null && attemptSettled;
  const [initialKey, setInitialKey] = useState('');
  const start = () => {
    if (!ready || started.current) return;
    started.current = true;
    if (!preview && user) startWrite.current = startLesson(user.id, curriculum.level, lektion.id).catch(() => false);
    trackLessonStarted(curriculum.level, lektion.id, runId);
    setIntroDone(true);
  };

  // A visitor's free Lektion: free, no account, and how many days this browser keeps the place (runState.js).
  const freeDays = !user && lektion.nr <= freeLektionen(curriculum.level) ? RUN_MAX_AGE_MS / 86400000 : 0;
  const [fromHome] = useState(() => homeLessonEntry({
    level: curriculum.level, lektion, owner, preview, resumed,
    search: typeof window === 'undefined' ? '' : window.location.search,
  }));
  if (!introDone && fromHome && freeDays) return <HomeLessonStart start={start} />;
  if (!introDone && !preview) {
    const available = ready ? buildLesson({ curriculum, lektion, pool, dueCards, attempt }).stages : [];
    return <StudentDesk curriculum={curriculum} lektion={lektion} restricted={!ready}
      navigation={{ stages: available, completed: [], open: target => {
        if (!canChoose(target)) return;
        setInitialKey(target.key);
        start();
      } }}>
      <IntroStage curriculum={curriculum} lektion={lektion} ready={ready} freeDays={freeDays} onStart={start} />
    </StudentDesk>;
  }
  if (!introDone) {
    return <IntroStage curriculum={curriculum} lektion={lektion} ready={ready} freeDays={freeDays} onStart={start} />;
  }
  // A resumed run (or a preview) rebuilds its stage list from the pool, so it waits for it; a fresh
  // run cannot get here without one — Start waits.
  if (!pool) return <PlayerLoading />;
  return (
    <LessonStages
      initialKey={initialKey}
      curriculum={curriculum}
      lektion={lektion}
      pool={pool}
      preview={preview}
      resumed={resumed}
      runId={runId}
      attempt={attempt}
      dueCards={dueCards || []}
      startWrite={startWrite.current}
    />
  );
}

/**
 * One run of one Lektion, stage by stage. Mounted only with everything it is built from — the pool,
 * the draw attempt and the warm-up cards, as LessonRun settled them — so nothing that arrives later
 * can rebuild the stages under the learner.
 */
function LessonStages({ initialKey, curriculum, lektion, pool, preview, resumed: storedRun, runId, attempt, dueCards, startWrite }) {
  const migration = useMemo(() => {
    if (!storedRun?.flowChanged) return { run: storedRun, status: null };
    const inputs = { curriculum, pool, attempt: storedRun.attempt, dueCards: storedRun.dueCards };
    const current = buildLesson({ ...inputs, lektion }).stages;
    const previous = storedRun.flow === 'legacy' ? buildLesson({ ...inputs, lektion: { ...lektion, flow: undefined } }).stages : [];
    return migrateRun(storedRun, current, previous, lektion.guided?.previousFlow);
  }, [storedRun, curriculum, lektion, pool]);
  const resumed = migration.run;

  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [lang] = useLessonLang();
  // Personalisation exists only while this run is mounted; never passed to packRun.
  const [names, setNames] = useState({});
  const [soundReadAloud, setSoundReadAloud] = useState(() => resumed?.soundReadAloud || {});
  const [fluencyReadAloud, setFluencyReadAloud] = useState(() => resumed?.fluencyReadAloud || {});
  const owner = user ? user.id : null;
  const lesson = useMemo(
    () => buildLesson({ curriculum, lektion, pool, dueCards, attempt }),
    [curriculum, lektion, pool, attempt, dueCards],
  );
  // Every stage carries its part (sessions.js), in both flows: the stage headers number by part only.
  const stages = useMemo(() => lesson.stages.map((s) => ({ ...s, part: sessionOf(s) })), [lesson]);
  const [trail, setTrail] = useState(() => initialTrail(stages, resumed, stageItemCounts(stages)));
  const [stageIndex, setStageIndex] = useState(() => (resumed
    ? resumeStageIndex(stages, resumed)
    : Math.max(0, stages.findIndex(entry => entry.key === initialKey && canChoose(entry)))));
  const [migrationAt] = useState(() => migration.status ? `${stageIndex}:${resumed?.itemIndex || 0}` : null);
  const [pretestRecall, setPretestRecall] = useState(() => resumed?.pretestRecall === true);
  const [itemIndex, setItemIndex] = useState(() => (resumed ? resumed.itemIndex : 0));
  // The otter's welcome after two days or more away: shown on the saved place, gone with the first step on.
  // A restored first recall opens without the model or the original draft.
  // Orient the learner even on a short break without showing either answer.
  const [awayAt] = useState(() => (resumed && (
    resumed.pretestRecall === true || Date.now() - resumed.savedAt >= 2 * 24 * 60 * 60 * 1000
  ) ? `${stageIndex}:${itemIndex}` : null));
  const [attempts, setAttempts] = useState(() => (resumed ? resumed.attempts : []));
  const [misses, setMisses] = useState(() => (resumed ? resumed.misses : []));
  // Consecutive first-try corrects across practice + dictation items, reset on
  // a miss (ComboChip.jsx's nextCombo, unit-tested there). Player-level state
  // because the combo spans stage boundaries within one run, not one item.
  const [combo, setCombo] = useState(() => (resumed ? resumed.combo : 0));
  const [requeued, setRequeued] = useState(() => (resumed ? resumed.requeued : []));
  // A finished part (sessions.js): { done } shows the pause screen before the next part starts.
  const [pause, setPause] = useState(null);
  // What the speaking and writing stages reported (skillStatus.js) — the recap
  // states each skill on its own line instead of letting Gold imply it.
  const [skills, setSkills] = useState(() => (resumed ? resumed.skills || {} : {}));
  const reportSkill = (skill) => (summary) => setSkills((prev) => ({ ...prev, [skill]: summary }));
  // The read-aloud lines' results as they are recorded (SpeakingStage onProgress), kept in the run
  // snapshot: the "speak freely" hand-off to the coach is a full page load, and on the way back every
  // line used to be idle again — re-recorded (allowance spent) or reported "skipped" (LSN-01).
  const [readAloud, setReadAloud] = useState(() => (resumed ? resumed.readAloud || {} : {}));
  const [sceneReadAloud, setSceneReadAloud] = useState(() => resumed?.sceneReadAloud || {});
  // Where the final check stands, so a reload does not start its turns again (runState.js, `check`).
  const [checkRun, setCheckRun] = useState(() => resumed?.check || null);
  // The final check's verdict per can-do (CheckStage); the recap ticks only what it shows.
  const [checkShown, setCheckShown] = useState(null);
  const [wordRows, setWordRows] = useState(() => new Map());
  const [saved, setSaved] = useState(false);
  // What the recap tells the learner about saving: 'local' (signed out) · 'syncing' · 'synced' · 'failed'.
  const [sync, setSync] = useState(null);
  // Warm-up (stage 0) card state: the same four faces ReviewPage.jsx renders
  // (flashcard/listening/typed/say-it), graded through the SAME helpers
  // (gradeCard / gradeTypedReview) so a card met here and on the Wiederholen
  // screen is judged the same way. The write to review_cards is fire-and-forget
  // (never blocks the lesson) — a failed ladder write costs a schedule, not the
  // lesson run.
  const [warmupRevealed, setWarmupRevealed] = useState(false);
  const [warmupTyped, setWarmupTyped] = useState('');
  const [warmupVerdict, setWarmupVerdict] = useState(null);
  const [writingPending, setWritingPending] = useState(false);
  const scoring = useSyncExternalStore(watchReadAloud, readAloudBusy, readAloudBusy);

  const stage = stages[stageIndex] || null;
  const warmupCard = stage && stage.kind === 'warmup' ? (stage.cards || [])[itemIndex] || null : null;
  const warmupMode = warmupCard ? modeForCard(warmupCard.kind, warmupCard.step ?? itemIndex) : null;
  const warmupClip = cardClip(curriculum.level, warmupCard?.cardKey, warmupCard);
  const playWarmupCard = (content) => (warmupClip
    ? playChecked(warmupClip.lektionId, warmupClip.key, warmupClip.text)
    : speakGermanChecked((content && (content.speak || content.front)) || ''));

  // The next step, or the way out, ends the voice of this one.
  useEffect(() => stopSound, [stageIndex, itemIndex]);

  useEffect(() => {
    if (!warmupCard) return;
    setWarmupRevealed(false);
    setWarmupTyped('');
    setWarmupVerdict(null);
  }, [warmupCard]);

  const checkWarmupTyped = useCallback(() => {
    if (!warmupCard) return;
    const { ok } = gradeTypedReview(warmupCard.cardKey, warmupCard.accepted, warmupTyped, { caseSensitive: warmupCard.caseSensitive });
    setWarmupVerdict(ok);
    setWarmupRevealed(true);
  }, [warmupCard, warmupTyped]);

  // The Wortfeld's real article/plural/audio, when the curriculum carries ids.
  useEffect(() => {
    const ids = (lektion.wortfeld || []).map((w) => w.wordId).filter(Boolean);
    if (!ids.length) return;
    let cancelled = false;
    fetchWordsByIds(ids).then((map) => { if (!cancelled) setWordRows(map); });
    return () => { cancelled = true; };
  }, [lektion]);

  useEffect(() => {
    if (resumed) trackLessonResumed(curriculum.level, lektion.id, runId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const path = useMemo(() => curriculumPath(curriculum), [curriculum]);

  /** Where the recap's primary ("Continue") goes: the next item on the course path. */
  const nextTarget = useMemo(() => {
    const i = path.findIndex((p) => p.kind === 'lektion' && p.nr === lektion.nr);
    const next = i >= 0 ? path[i + 1] : null;
    if (!next) return { to: courseHome(curriculum.level), label: t('action.backToCourse', lang) };
    if (next.kind === 'checkpoint') return { to: `/course/${curriculum.level}/checkpoint/${next.nr}`, label: `${next.title} →` };
    if (next.kind === 'leveltest') return { to: `/modelltest/${next.testSlug || curriculum.testSlug}`, label: t('player.finalTest', lang) };
    return { to: `/course/${curriculum.level}/l/${next.nr}`, label: t('player.nextLesson', lang, { nr: next.nr }) };
  }, [path, lektion.nr, curriculum.level, curriculum.testSlug, lang]);

  const score = practiceScore(attempts);
  const accuracy = score.accuracy;
  const status = masteryStatus(accuracy);

  // Every answer is logged with the stage the player was IN (not whatever the
  // item object says — derived items carry none) and whether it was the first
  // pass or a retry; mastery.js counts first-pass practice/derived/dictation
  // only. A second answer to the same (stage, item) — a reload that shows an
  // answered item again — is not logged twice.
  const recordResult = useCallback((item, { correct, errorTag, result, revealed, listened, confused }, kind) => {
    const stageKind = kind || item.stage || 'practice';
    setAttempts((prev) => (prev.some((a) => a.itemId === item.id && a.stage === stageKind)
      ? prev
      : [...prev, {
        itemId: item.id,
        stage: stageKind,
        pass: stageKind === 'requeue' ? 'retry' : 'first',
        correct,
        errorTag,
        result: typeof result === 'string' ? result : undefined,
        ...(revealed ? { revealed: true } : {}),
        ...(listened === false ? { listened: false } : {}),
      }]));
    if (!correct && !['requeue', 'scene', 'sound', 'read', 'fluency'].includes(stageKind)) {
      setMisses((prev) => (prev.some((m) => m.id === item.id) ? prev : [...prev, confused && confused.length ? { ...item, confused } : item]));
    }
    if (stageKind === 'practice' || stageKind === 'dictation') setCombo((c) => nextCombo(c, correct));
  }, []);
  const resultFor = (kind) => (item, outcome) => recordResult(item, outcome, kind);

  // FOCUS ON EVERY NEW SCREEN (2026-10 review): a new item or stage moves keyboard and screen-reader
  // focus to its heading, so a learner hears where they are instead of staying on a button that no
  // longer exists. An item that focused its own answer field already (typed items do) keeps it, and so
  // does the Wortfeld's group heading (an h3).
  const bodyRef = useRef(null);
  const manualSwitch = useRef(Boolean(initialKey && !resumed));
  useKeepFocus(bodyRef);
  useEffect(() => {
    const root = bodyRef.current;
    if (!root) return;
    if (manualSwitch.current) {
      manualSwitch.current = false;
      // On narrow screens the unchanged lesson art sits above the new task.
      // Land on the activity itself and leave native field focus intact.
      root.closest?.('.desk-work')?.scrollIntoView({ block: 'start' });
    }
    const active = typeof document !== 'undefined' ? document.activeElement : null;
    if (active && root.contains(active) && /^(INPUT|TEXTAREA|H3)$/.test(active.tagName)) return;
    // The reading question comes below its text: there the screen starts at the question, not at the title again.
    const below = root.querySelector('[data-starts-here]');
    const heading = (below || root).querySelector('h1, h2');
    if (!heading) return;
    if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
    heading.focus(); // scrolls it into view: after a long item the next one starts on screen
    if (below) below.scrollIntoView({ block: 'nearest' }); // … with its options, above the open cookie bar
  }, [stageIndex, itemIndex, pause]);

  const goStage = (next) => {
    setPretestRecall(false);
    setStageIndex(next);
    setItemIndex(trail.positions[stages[next]?.key] || 0);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'auto' });
  };

  // Visiting another activity records only the place we left. Completion is
  // recorded exclusively by the existing stage callback below.
  const chooseActivity = target => {
    const index = stages.indexOf(target);
    if (index < 0 || index === stageIndex || !canChoose(stage) || !canChoose(target) || pause || writingPending || readAloudBusy()) return;
    manualSwitch.current = true;
    setTrail(leaveActivity(trail, stage, itemIndex));
    goStage(index);
  };

  const advance = () => {
    if (readAloudBusy()) return;
    const { trail: finished, target } = finishActivity(stages, stageIndex, trail, readAloud);
    setTrail(finished);
    const nextStage = stages[target];
    let landing = target;
    // The requeue stage is skipped when nothing was missed.
    if (nextStage && nextStage.kind === 'requeue') {
      // A retry keeps the practice draw's Lektion bound (requeue.js servableIn): an item this Lektion
      // may not serve — a word the course has not taught yet — is skipped like one already seen, and
      // the miss comes back as itself when its topic has nothing else. An L2 miss used to get an L11 item.
      const used = [...attempts.map((a) => a.itemId), ...unservableIds(pool, lektion.nr)];
      const items = requeueFor(misses, pool, used, { level: curriculum.level });
      setRequeued(items);
      if (!items.length) landing = target + 1;
    }
    // A part ends here: show a saved place to stop instead of running straight on. The run is saved
    // at `landing`, so coming back later starts the next part.
    const done = stages[landing] ? sessionCompleted(stage, stages[landing]) : null;
    if (done) setPause({ done });
    goStage(landing);
  };

  // Back skips what advance() skips: an empty requeue stage is a blank screen.
  const backTo = prevStageIndex(stages, stageIndex, requeued.length);
  const back = backTo >= 0 && !scoring ? () => {
    if (readAloudBusy()) return;
    setTrail(leaveActivity(trail, stage, itemIndex));
    goStage(backTo);
  } : null;

  // Save the run on every stage or item change, so any full page load resumes
  // it (src/lib/lesson/runState.js). The recap ends the run and clears it, and
  // a run that has reached the recap is never saved again: "Back" from the
  // recap must not leave a snapshot whose resume would write the completion a
  // second time (one attempt batch is one finished run, lessonService.js).
  // The way back a detour stored (SpeakingStage) ends here: the learner is back, or the run is over. It used to keep
  // a "back to the lesson" bar on every later page of the visit (2026-12-26).
  const atRecap = stage?.kind === 'recap';
  useEffect(() => { clearCourseContext(); }, [atRecap]);
  const [cursorStatus, updateCursor] = useSyncCursor(preview ? null : owner, curriculum.level, lektion.id, startWrite, saved || atRecap);

  useEffect(() => {
    if (preview || !stage) return;
    if (saved || stage.kind === 'recap') { clearRun(curriculum.level, lektion.id, owner); return; }
    const kept = saveRun(curriculum.level, lektion.id, packRun({
      trail, flow: lektion.flow || 'legacy', stageCounts: stageItemCounts(stages), sceneReadAloud, soundReadAloud, fluencyReadAloud,
      pretestRecall: stage.kind === 'pretest' && pretestRecall,
      runId, stageKey: stage.key, stageIndex, itemIndex, attempt, attempts, misses, requeued, combo, dueCards, skills, readAloud, check: checkRun,
    }), owner);
    updateCursor(kept);
  }, [updateCursor, trail, pretestRecall, preview, saved, stage, stageIndex, itemIndex, attempt, attempts, misses, requeued, combo, dueCards, skills, readAloud, checkRun, curriculum.level, lektion.id, lektion.flow, sceneReadAloud, soundReadAloud, fluencyReadAloud, runId, owner, stages]);

  // Where learners stop: each stage once per run (a resumed run re-reports the stage it reopens on).
  // Not while a part's pause screen (or the save ask in its place) covers it: a learner who stops
  // for today never saw the next stage (Codex review, 2026-10-15).
  const viewedStages = useRef(new Set());
  const reachStep = stage?.kind === 'scene' ? sceneStep(itemIndex) : stage?.key;
  const reachSteps = useMemo(() => stageSteps(stages), [stages]);
  useEffect(() => {
    if (preview || pause || !stage || viewedStages.current.has(reachStep)) return;
    viewedStages.current.add(reachStep);
    trackLessonStageViewed(curriculum.level, lektion.id, runId, reachStep);
    if (user) startWrite.then(() => recordStageReach(user.id, { level: curriculum.level, lektionId: lektion.id, step: reachStep, steps: reachSteps }));
  }, [preview, pause, stage, curriculum.level, lektion.id, runId, reachStep, reachSteps, user, startWrite]);

  // Persist once, when the recap comes into view. Signed out, the same write
  // goes to localStorage instead of Supabase — never nowhere. Signed in, the run
  // goes into the sync outbox FIRST and is then flushed (syncOutbox.js), so a
  // failed or interrupted write is kept, retried, and said out loud on the recap.
  // "Saved to your account" only once THIS run has left the outbox — never on another run's success.
  // A queue that storage refused lives in memory: then the learner is told to keep the page open,
  // not that the lesson is kept on this device (Codex review, 2026-10-07).
  const runEntryKey = useRef(null);
  const flush = useCallback(() => {
    if (!user) {
      setSync(retryLocalProgressSave() ? 'local' : 'localFailed');
      return;
    }
    setSync('syncing');
    flushOutbox(user.id).then((r) => {
      const pending = pendingRuns(user.id).some((e) => e.key === runEntryKey.current);
      setSync(pending ? (outboxIsDurable() ? 'failed' : 'failedTemp') : 'synced');
      if (r.state === 'failed') for (const step of r.failed[0].steps) trackLessonSyncFailed(curriculum.level, lektion.id, step);
    });
  }, [user, curriculum.level, lektion.id]);

  useEffect(() => {
    if (preview || saved || !stage || stage.kind !== 'recap') return;
    setSaved(true);
    trackLessonCompleted(curriculum.level, lektion.id, runId, skillProps(skillLines({ score, attempts, skills })));
    if (!user) {
      const durable = recordLocalLesson({ level: curriculum.level, lektionId: lektion.id, status, accuracy, attempts });
      setSync(durable ? 'local' : 'localFailed');
      return;
    }
    const entry = enqueueRun({ userId: user.id, level: curriculum.level, lektionId: lektion.id, createdAt: new Date().toISOString(), attempts, accuracy, status });
    runEntryKey.current = entry ? entry.key : null;
    flush();
  }, [preview, saved, stage, user, curriculum.level, lektion, attempts, accuracy, status, runId, flush, score, skills]);

  // Back online after a failed save: send it again without asking.
  useEffect(() => {
    if ((sync !== 'failed' && sync !== 'failedTemp') || typeof window === 'undefined') return undefined;
    window.addEventListener('online', flush);
    return () => window.removeEventListener('online', flush);
  }, [sync, flush]);

  // THE SAVE-PROGRESS ASK (owner decision 2026-10-09, replacing „after the first checked answer"
  // of 2026-10-06; the rule is in src/lib/course/saveProgressAsk.js). Signed out, it comes at the
  // end of the first finished PART of the Lektion — after something worth saving, in L1 the
  // learner's own introduction — once per Lektion; its continue leads on to the pause screen.
  const [askSettled, setAskSettled] = useState(() => preview || isAskSettled(curriculum.level, lektion.id));

  if (!stage) return <Navigate to={courseHome(curriculum.level)} replace />;

  const items = stage.kind === 'requeue' ? requeued : stage.kind === 'warmup' ? stage.cards || [] : stage.items || stage.lines || [];
  const onItemNext = () => {
    if (readAloudBusy()) return;
    if (ITEM_STAGES.has(stage.kind) && itemIndex + 1 < items.length) setItemIndex(itemIndex + 1);
    else advance();
  };
  const gradeWarmupCard = (correct) => {
    if (user && warmupCard && !trail.completed.includes('warmup')) gradeCard(user.id, warmupCard.cardKey, correct).catch(() => {});
    onItemNext();
  };

  const wortfeld = (stage?.kind === 'wortfeld' ? stage.words : lektion.wortfeld || []).map((w) => ({ ...w, db: w.wordId ? wordRows.get(w.wordId) : null }));

  let body = null;
  switch (stage.kind) {
    case 'warmup':
      body = warmupCard ? (
        <StageShell stage={stage} variant="input" eyebrow={t('stage.warmup.eyebrow', lang)} part={stage.part} title={t('stage.warmup.title', lang)} onBack={back}>
          <ReviewCard
            content={warmupCard}
            mode={warmupMode}
            lang={lang}
            revealed={warmupRevealed}
            onReveal={() => setWarmupRevealed(true)}
            typed={warmupTyped}
            onTypedChange={setWarmupTyped}
            onCheckTyped={checkWarmupTyped}
            verdict={warmupVerdict}
            onPlay={() => playWarmupCard(warmupCard)}
            hasRecording={!!warmupClip}
            onGrade={gradeWarmupCard}
          />
        </StageShell>
      ) : null;
      break;
    case 'pretest':
      body = <PretestStage onSupportedHit={!owner && !preview ? () => setPretestRecall(true) : undefined} resumeRecall={pretestRecall && resumed?.stageKey === stage.key} onRecall={() => setPretestRecall(true)} onName={lektion.flow === 'guided' ? (full) => setNames((prev) => ({ ...prev, full })) : undefined} stage={stage} lektionId={lektion.id} onBack={back} onDone={advance} />;
      break;
    case 'scene':
      body = (
        <Suspense fallback={<PlayerLoading />}>
          <SceneStage
            names={names} onNamesChange={setNames}
            stage={stage} lektionId={lektion.id} itemIndex={itemIndex}
            results={sceneReadAloud} onSayResult={(index, result) => setSceneReadAloud((prev) => ({ ...prev, [index]: result }))}
            onResult={resultFor('scene')} onItemChange={next => { if (!readAloudBusy()) setItemIndex(next); }} onBack={back} onDone={advance}
          />
        </Suspense>
      );
      break;
    case 'sound':
      body = <Suspense fallback={<PlayerLoading />}><SoundStage key={itemIndex} stage={stage} lektionId={lektion.id} itemIndex={itemIndex}
        results={soundReadAloud} onSayResult={(i, r) => setSoundReadAloud((prev) => ({ ...prev, [i]: r }))}
        onResult={resultFor('sound')} onNext={onItemNext} onBack={back} /></Suspense>;
      break;
    case 'read':
      body = <Suspense fallback={<PlayerLoading />}><ReadStage stage={stage} lektionId={lektion.id} itemIndex={itemIndex}
        onItemChange={setItemIndex} onResult={resultFor('read')} onBack={back} onDone={advance} /></Suspense>;
      break;
    case 'fluency':
      body = <Suspense fallback={<PlayerLoading />}><FluencyStage key={itemIndex} stage={stage} lektionId={lektion.id} itemIndex={itemIndex}
        names={names} onNamesChange={setNames} results={fluencyReadAloud} onSayResult={(i, r) => setFluencyReadAloud((prev) => ({ ...prev, [i]: r }))}
        onNext={onItemNext} onBack={back} /></Suspense>;
      break;
    case 'dialog':
      body = <DialogStage stage={stage} lektionId={lektion.id} onBack={back} onDone={advance} />;
      break;
    case 'wortfeld':
      body = <WortfeldStage key={stage.key} lektionId={lektion.id} stage={{ ...stage, words: wortfeld }} group={itemIndex} onGroup={setItemIndex} onBack={back} onDone={advance} />;
      break;
    case 'notice':
      body = <NoticeStage stage={stage} onBack={back} onDone={advance} />;
      break;
    case 'phonetik':
      body = <PhonetikStage stage={stage} lektionId={lektion.id} onBack={back} onDone={advance} />;
      break;
    case 'practice':
    case 'requeue':
    case 'derived': {
      const item = items[itemIndex];
      if (!item) { body = null; break; }
      const retry = stage.kind === 'requeue';
      // A retry comes back as the same KIND of exercise it was (requeue.js):
      // a pool item as a practice card, a match/word order/listen item and a
      // dictation line as themselves.
      const derivedProps = {
        hintFirst: lektion.flow === 'guided' && !retry,
        item,
        index: itemIndex,
        total: items.length,
        part: stage.part,
        lektionId: lektion.id,
        onResult: resultFor(stage.kind),
        onNext: onItemNext,
        ...(retry ? { eyebrowKey: 'stage.requeue.eyebrow' } : {}),
      };
      if (item.type === 'match') body = <MatchItem key={item.id} {...derivedProps} />;
      else if (item.type === 'word_order') body = <WordOrderItem key={item.id} {...derivedProps} />;
      else if (item.type === 'listen_select') body = <ListenSelectItem key={item.id} {...derivedProps} />;
      else if (item.type === 'dictation') {
        body = <DictationItem key={item.id} {...derivedProps} line={{ index: item.lineIndex, de: item.answer }} />;
      } else if (stage.kind !== 'derived') {
        body = (
          <PracticeItem
            level={curriculum.level}
            lektionId={lektion.id}
            key={item.id}
            item={{ ...item, stage: stage.kind }}
            index={itemIndex}
            total={items.length}
            eyebrowKey={retry ? 'stage.requeue.eyebrow' : 'stage.practice.eyebrow'}
            part={stage.part}
            hintFirst={lektion.flow === 'guided' && !retry}
            allowReveal={retry}
            visitor={!authLoading && !user}
            onResult={resultFor(stage.kind)}
            onNext={onItemNext}
          />
        );
      } else body = null;
      break;
    }
    case 'dictation': {
      const line = items[itemIndex];
      body = line ? (
        <DictationItem hintFirst={lektion.flow === 'guided'} key={line.index} line={line} index={itemIndex} total={items.length} part={stage.part} lektionId={lektion.id} onResult={resultFor('dictation')} onNext={onItemNext} />
      ) : null;
      break;
    }
    case 'speaking':
      body = (
        <SpeakingStage
          stage={stage}
          level={curriculum.level}
          code={curriculum.code}
          lektion={lektion}
          initialResults={readAloud}
          onProgress={setReadAloud}
          onBack={back}
          onDone={advance}
          onReport={reportSkill('speaking')}
        />
      );
      break;
    case 'writing':
      body = <WritingStage stage={stage} lektionId={lektion.id} onResult={resultFor('writing')} onReport={reportSkill('writing')} onPending={setWritingPending} onBack={writingPending ? null : back} onDone={advance} />;
      break;
    case 'check':
      body = <Suspense fallback={<PlayerLoading />}><CheckStage stage={stage} lektion={lektion} onBack={back} resume={checkRun} onProgress={setCheckRun}
        onDone={(shown) => { setCheckShown(shown); rememberCheck(lektion.id, shown); advance(); }} /></Suspense>;
      break;
    case 'recap':
      // No Back: the run is finished, saved and cleared. Back used to start the final check again at
      // its first turn (a writing task at an empty text), and a refresh there lost the Lektion.
      body = (
        <>
        <RecapStage
          checkShown={checkShown}
          stage={stage}
          level={curriculum.level}
          accuracy={accuracy}
          status={status}
          score={score}
          skills={skillLines({ score, attempts, skills })}
          sync={sync}
          onRetrySync={flush}
          nextLabel={nextTarget.label}
          onCourseHome={() => {
            if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'auto' });
            navigate(courseHome(curriculum.level));
          }}
          onNext={() => {
            // The next page opens at its top, not at the scroll position of this recap.
            if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'auto' });
            navigate(nextTarget.to);
          }}
        />
        <GuideCard level={curriculum.level} nr={lektion.nr}
          lang={typeof window !== 'undefined' && window.dmReviewLanguage === 'ar' ? 'ar' : lang} />
        </>
      );
      break;
    default:
      body = null;
  }
  // Signed out means the session has LOADED and there is none: getSession can
  // take up to 8 s (AuthContext), and LevelSubscriptionGuard renders a free
  // level while it loads, so `!user` alone would flash the ask at a member.
  if (pause) {
    body = <SessionBreak done={pause.done} next={sessionOf(stage)} total={SESSION_COUNT} level={curriculum.level} lektionId={lektion.id} onContinue={() => setPause(null)} />;
  }
  if (saveAskDue({ signedOut: !authLoading && !user, preview, settled: askSettled, partDone: pause?.done, stageKind: stage.kind })) {
    body = <SaveProgressAsk level={curriculum.level} lektion={lektion} done={pause.done} next={sessionOf(stage)} total={SESSION_COUNT} onContinue={() => { setAskSettled(true); setPause(null); }} />;
  }

  const guidedScene = stage.kind === 'scene';
  const stepIndex = canChoose(stage) ? trail.completed.length - Number(trail.completed.includes(stage.key)) : stageIndex;
  const step = stepIndex + (guidedScene ? itemIndex / (stage.chunks.length * SCENE_PHASES.length) : ITEM_STAGES.has(stage.kind) ? itemIndex / Math.max(items.length, 1) : 0) + 1;

  const header = (
        <div className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-2">
          <Link
            to={courseHome(curriculum.level)}
            className="inline-flex items-center gap-1 text-sm font-bold text-siegel hover:text-siegel-deep"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> <span className="sr-only">{t('player.backToCourse', lang)}: </span>{curriculum.code}
          </Link>
          <LessonProgressBar
            step={step}
            total={stages.length}
            label={t('player.lesson', lang, { nr: lektion.nr })}
            stepLabel={t('player.stepOf', lang, { n: stepIndex + 1, total: stages.length })}
          />
          <LangToggle />
          {/* Last in the row: at phone width it is the chip that wraps, never the language switch. */}
          <ComboChip combo={combo} />
        </div>
  );
  const activity = <>
        {migrationAt === `${stageIndex}:${itemIndex}` && <div role="status" className="mb-4 text-sm text-graphite">
          <p>{t(`run.flow.${migration.status}`, lang)}</p>
          <FeedbackArabicHelp keys={[`run.flow.${migration.status}`]} />
        </div>}
        {awayAt === `${stageIndex}:${itemIndex}` && <OtterSays lektionId={lektion.id} className="mb-4">{t('otter.back', lang)}</OtterSays>}
        <div ref={bodyRef}>{body}</div>
  </>;
  if (!preview) return (
    <StudentDesk curriculum={curriculum} lektion={lektion} stage={stage} status={saved || atRecap ? '' : cursorStatus}
      progress={header} restricted={!!pause || scoring || writingPending || !canChoose(stage)}
      navigation={{ stages, completed: trail.completed, speechSkipped: trail.speechSkipped, open: chooseActivity }}>
      {activity}
    </StudentDesk>
  );
  return <div className="min-h-screen bg-paper font-body text-ink">
    <div className="mx-auto max-w-2xl px-4 pb-6 pt-6 sm:pb-10 sm:pt-10">{header}{activity}</div>
  </div>;
}

/**
 * The exercise pool per level, one chunk each. Written out rather than built
 * from a template literal because a `${key}.json` import makes the bundler emit
 * EVERY json file of the directory — the hand-written `*.extra.json` sources
 * included, which are build inputs and not something a learner downloads. A
 * level without an entry here has no pool: the player says so instead of
 * rendering a lesson with no practice (src/data/curricula/index.js only
 * promotes a level once its pool exists).
 */
const POOL_LOADERS = {
  'a1.1': () => import('../../data/lessonPools/a11.json'),
  'a1.2': () => import('../../data/lessonPools/a12.json'),
};

export default function LessonPlayerPage() {
  const { level, nr } = useParams();
  const curriculum = curriculumFor(level);
  const [pool, setPool] = useState(null);
  const [poolError, setPoolError] = useState(null);
  const lektionNr = Number(nr);
  const lektion = curriculum ? (curriculum.lektionen || []).find((l) => l.nr === lektionNr) : null;
  const [lang] = useLessonLang();
  useScreenTitle(lektion && `${t('player.lesson', lang, { nr: lektion.nr })}: ${lektion.title} · ${curriculum.code}`, lang);

  useEffect(() => {
    if (!curriculum) return undefined;
    let cancelled = false;
    const load = POOL_LOADERS[String(curriculum.level).toLowerCase()];
    if (!load) {
      setPoolError(new Error(`[lesson] no pool for level ${curriculum.level}`));
      return undefined;
    }
    load()
      .then((mod) => { if (!cancelled) setPool(mod.default || mod); })
      .catch((err) => { console.error('[lesson] pool load failed:', err); if (!cancelled) setPoolError(err); });
    return () => { cancelled = true; };
  }, [curriculum]);

  if (!curriculum) return <FullPageRedirect to="/courses/" />;
  if (!lektion) return <Navigate to={courseHome(curriculum.level)} replace />;
  // A pool that did not load is not a Lektion without practice (2026-10-25 cross-check, LSN-04): it
  // used to render one — no practice stage, a score over the few derived answers, the completion and
  // even Gold recorded. It goes to the app's ErrorBoundary instead: a chunk missing after a deploy
  // reloads once, anything else offers a refresh. No run is built, scored or completed without it.
  if (poolError) throw poolError;

  // Keyed by the Lektion: the recap's "Next lesson" is a client-side hop to the
  // same route, and without a key React kept the whole run (stage index, intro
  // done, answers, `saved`). Built-page walk, 2026-10-06: a hop from /l/1 on
  // its dialogue opened /l/2 on ITS dialogue, with no intro; from the recap the
  // same index is the next Lektion's recap. Every piece of player state, the
  // save-progress ask included, is per Lektion.
  // `pool` is null while it downloads: the intro shows meanwhile, and Start waits for it (LessonRun).
  return <LessonPlayer key={`${curriculum.level}:${lektion.id}`} curriculum={curriculum} lektion={lektion} pool={pool} />;
}
