import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { Clock, ChevronRight, Volume2, Loader2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { MOCK_DISCLAIMER_DE } from '../../data/examTracks';
import { resolveModelltest } from '../../data/modelltest';
import { attemptMock } from '../../data/mockExams/forms.js';
import {
  findResumableAttempt,
  loadAttempt,
  saveAnswers,
  advanceSection,
  completeAttempt,
} from '../../services/examService';
import { scoreObjectiveSections, mergeListeningResult, scoreListeningAnswers, openAnswers, requiresListeningPlayback } from '../../services/examScoring';
import { useLessonLang } from '../../lib/lesson/lessonLang.js';
import { useExerciseDetails, fetchExerciseQuestions } from '../../hooks/useListening';
import { selectListeningQuestions } from '../../data/courseTests/listeningQuestions.js';
import { getAudioUrl } from '../../utils/listeningHelpers';
import SEO from '../../components/SEO';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import Chip from '../../components/ui/Chip.jsx';
import { createExamAutosave } from './examAutosave.js';

// /modelltest/:examSlug/run — the timed runner (renovation Phase 5a).
//
// The timer anchor is exam_attempts.section_deadline (server-persisted), so a
// reload resumes the countdown instead of resetting it. Answers autosave
// (debounced) with the current section index in an in-answers _meta key, so a
// resume lands on the right section. Listening parts load their questions
// from the existing listening_exercises rows at runtime and register their
// answer keys for the final scoring pass.
//
// Styling is deliberately calm (docs/design/playbook.md): this is exam
// stress. Pressable answers are raised, reference text is flat, and nothing
// celebrates — that happens on the result screen, and only for a pass.

// Default plays per listening part. A part may override it with
// `playsAllowed` (the Abschlusstest A2.1 plays its 8:38 Hören once inside a
// 15-minute section); MockListeningPart resolves the cap per part below.
const PLAYS_ALLOWED = 2;

// A radio answer as a pressable raised option (rule 3: you can press this).
// The native radio stays inside for keyboard and screen-reader semantics.
const optionClass = (selected) =>
  `flex items-start gap-2.5 rounded-clay border bg-white px-3.5 py-2.5 text-sm cursor-pointer select-none ` +
  `shadow-raise transition-all duration-100 ease-snap active:translate-y-1 active:shadow-none ` +
  (selected ? 'border-siegel bg-siegel-wash text-ink' : 'border-rule text-graphite hover:border-siegel');

// What the writing field asks for, by the part's own task: „Ihre E-Mail" stood over a form to fill in.
const writingPlaceholder = (label) =>
  /Formular/.test(label) ? 'Füllen Sie das Formular hier aus …'
    : /E-Mail/.test(label) ? 'Schreiben Sie Ihre E-Mail hier …'
      : 'Schreiben Sie Ihren Text hier …';

// A course test with English twins (`instructionsEn`) keeps its German tasks and says them in English below,
// in the language the course is read in; every other test speaks German only, like the exam.
const COPY = {
  de: {
    part: (n, of) => `Teil ${n} von ${of}`,
    loading: 'Hörtext wird geladen…',
    loadFailed: 'Dieser Hörtext konnte nicht geladen werden. Bitte prüfen Sie die Verbindung und laden Sie ihn erneut.',
    reload: 'Erneut laden',
    play: 'Abspielen',
    playing: 'Wird abgespielt …',
    goOn: 'Weiterhören',
    brokeOff: 'Die Aufnahme ist abgebrochen. Hören Sie an dieser Stelle weiter. Das zählt nicht als neue Wiedergabe.',
    playsLeft: (n) => `Noch ${n}× abspielbar (wie in der Prüfung begrenzt)`,
    noPlays: 'Keine Wiedergabe mehr — beantworten Sie die Fragen.',
    notHeard: 'Ohne erfolgreiche Wiedergabe werden diese Hörfragen nicht bewertet. Es gibt dann kein Hörergebnis und kein Gesamturteil.',
    playFailed: 'Die Wiedergabe ist nicht gestartet. Bitte erneut versuchen — dieser Versuch zählt nicht.',
    selfCheck: 'Selbstcheck (wird nicht automatisch bewertet):',
    open: (n) => (n === 1 ? 'In diesem Teil ist noch eine Aufgabe offen.' : `In diesem Teil sind noch ${n} Aufgaben offen.`),
    openFree: 'Offene Aufgaben zählen als falsch.',
    openCourse: 'Hörfragen ohne erfolgreiche Wiedergabe werden nicht bewertet. Andere offene Aufgaben zählen als falsch.',
    anyway: 'Trotzdem weiter',
    finishAnyway: 'Trotzdem abschließen',
    finishing: 'Wird ausgewertet…',
    finish: 'Test abschließen',
    next: (title) => `Weiter zu: ${title}`,
    time: (clock) => `Verbleibende Zeit ${clock}`,
  },
  en: {
    part: (n, of) => `Part ${n} of ${of}`,
    loading: 'Loading the recording…',
    loadFailed: 'The recording could not be loaded. Please check your connection and load it again.',
    reload: 'Load again',
    play: 'Play',
    playing: 'Playing …',
    goOn: 'Go on listening',
    brokeOff: 'The recording broke off. Go on listening from there. It does not count as a new play.',
    playsLeft: (n) => (n === 1 ? 'You can play it once more' : `You can play it ${n} more times`),
    noPlays: 'No more plays — please answer the questions.',
    notHeard: 'These listening questions are not assessed until the recording plays successfully. Without it, there is no listening result or overall verdict.',
    playFailed: 'The recording did not start. Please try again — this try does not count.',
    selfCheck: 'Self-check (not marked automatically):',
    open: (n) => (n === 1 ? 'One task in this part is still open.' : `${n} tasks in this part are still open.`),
    openFree: 'Open tasks count as wrong.',
    openCourse: 'Unheard listening questions are not assessed. Other unanswered tasks count as wrong.',
    anyway: 'Continue anyway',
    finishAnyway: 'Finish anyway',
    finishing: 'Marking your test…',
    finish: 'Finish the test',
    next: (title) => `Continue to: ${title}`,
    time: (clock) => `Time left ${clock}`,
  },
};

const FIELD = 'rounded-clay border border-rule bg-white text-ink placeholder:text-graphite focus:border-siegel focus:outline-none';

/** One recording of a test with its questions; exported for its tests. */
export function MockListeningPart({ part, answers, onAnswer, registerKey, copy = COPY.de, requirePlayback = false }) {
  const { exercise, questions: allQuestions, loading, error, retry } = useExerciseDetails(part.level, String(part.exerciseNumber));
  // Plays live in the saved answers (`_plays`), so a reload cannot hand out fresh ones, and a play
  // counts only once the audio has actually started (Codex rescore, 2026-10-15: a blocked or
  // missing file used to spend both plays). A play that breaks off is given back, and the learner goes on
  // where it stopped: a part that never came through is not listening evidence.
  const plays = answers._plays?.[part.key] ?? 0;
  const [sound, setSound] = useState('idle'); // idle | loading | playing | waiting (for the rest of the file) | failed | broken
  const audioRef = useRef(null);
  const resumeAt = useRef(0);
  const here = useRef(false); // the browser also pauses a player that leaves the page: that is no break

  // The hook returns EVERY question of the exercise (23 per A1 exercise since
  // Wave 2/3). A part may cap that with `questionMax` — rendering below and
  // the scoring registration here read the same filtered list, so the items
  // the learner sees are exactly the items that count.
  const questions = useMemo(
    () => selectListeningQuestions(allQuestions, part),
    [allQuestions, part]
  );

  useEffect(() => {
    if (questions?.length) {
      registerKey(
        part.key,
        questions.map((q) => ({ id: q.id || q.question_number, correct: q.correct_answer }))
      );
    }
  }, [questions, part.key, registerKey]);

  const countPlays = (n) => onAnswer('_plays', { ...(answers._plays || {}), [part.key]: n });
  const breakOff = () => {
    if (!here.current || (sound !== 'playing' && sound !== 'waiting')) return;
    resumeAt.current = Math.max(0, audioRef.current.currentTime - 2); // two seconds back, to find the way in again
    setSound('broken');
    countPlays(plays - 1);
    audioRef.current.pause();
  };
  const breakOffNow = useRef(null);
  breakOffNow.current = breakOff;
  useEffect(() => {
    here.current = true;
    return () => { here.current = false; };
  }, []);
  // A dead connection gives no error, only silence: after ten seconds the learner is told.
  useEffect(() => {
    if (sound !== 'loading' && sound !== 'waiting') return undefined;
    const patience = setTimeout(() => (sound === 'waiting' ? breakOffNow.current() : audioRef.current?.pause()), 10000);
    return () => clearTimeout(patience);
  }, [sound]);

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-graphite text-sm py-6">
        <Loader2 className="w-4 h-4 animate-spin" /> {copy.loading}
      </div>
    );
  }
  // A failed or empty load is a load failure with a retry — never playable audio with no
  // questions to answer, whose unseen items the final scoring would count as wrong.
  if (error || !exercise || questions.length === 0) {
    return (
      <div className="space-y-3 py-4">
        <p role="alert" className="text-sm text-graphite">
          {copy.loadFailed}
        </p>
        <Button size="sm" variant="secondary" onClick={retry}>
          {copy.reload}
        </Button>
      </div>
    );
  }

  const audioUrl = part.audioUrl || getAudioUrl(part.level.toLowerCase(), part.exerciseNumber);
  const playsAllowed = part.playsAllowed ?? PLAYS_ALLOWED;
  const canPlay = plays < playsAllowed;
  const busy = sound === 'loading' || sound === 'playing' || sound === 'waiting';

  return (
    <div className="space-y-5">
      <Card tone="sunk" className="flex flex-wrap items-center gap-3 px-4 py-3">
        <Button
          size="sm"
          onClick={async () => {
            if (!canPlay || !audioRef.current) return;
            setSound('loading');
            if (audioRef.current.error || sound === 'broken') audioRef.current.load(); // ask for the file again
            audioRef.current.currentTime = sound === 'broken' ? resumeAt.current : 0;
            try {
              await audioRef.current.play();
            } catch {
              setSound(sound === 'broken' ? 'broken' : 'failed');
              return;
            }
            setSound('playing');
            countPlays(plays + 1);
          }}
          disabled={!canPlay || busy}
          aria-busy={sound === 'loading'}
        >
          {sound === 'loading' ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Volume2 className="w-4 h-4" />}
          {sound === 'playing' || sound === 'waiting' ? copy.playing : sound === 'broken' ? copy.goOn : copy.play}
        </Button>
        <span className="font-data text-[0.8125rem] text-graphite">
          {canPlay
            ? copy.playsLeft(playsAllowed - plays)
            : copy.noPlays}
        </span>
        <audio
          ref={audioRef}
          src={audioUrl}
          preload="none"
          onPlay={() => { if (!busy) audioRef.current.pause(); }} // a headset's play key gives no uncounted play
          onWaiting={() => setSound((now) => (now === 'playing' ? 'waiting' : now))}
          onPlaying={() => setSound((now) => (now === 'waiting' ? 'playing' : now))}
          onPause={() => { if (!audioRef.current?.ended) breakOff(); }} // the phone or a headset, never this page
          onError={breakOff}
          onEnded={() => setSound('idle')}
        />
        {(sound === 'failed' || sound === 'broken') && (
          <p role="alert" className="w-full text-[0.8125rem] font-bold text-accent-aprikose-ink">
            {sound === 'broken' ? copy.brokeOff : copy.playFailed}
          </p>
        )}
      </Card>
      {requirePlayback && !plays && <p role="status" className="text-sm text-graphite">{copy.notHeard}</p>}
      {questions.map((q) => {
        const qid = q.id || q.question_number;
        const key = `listening:${part.key}:${qid}`;
        // options are strings like "a) 2,50 €" or plain "Richtig"; the stored
        // answer is the extracted key, compared against correct_answer — the
        // same convention as components/listening (getAnswerKey there).
        const opts = (q.options || []).map((label) => {
          const m = String(label).match(/^([a-d])\)/);
          return { key: m ? m[1] : label, label };
        });
        return (
          <Card as="fieldset" key={qid} className="p-4">
            <legend className="px-1 text-sm font-bold text-ink">{q.question_text}</legend>
            <div className="mt-2 space-y-2">
              {opts.map((o) => (
                <label key={o.key} className={optionClass(answers[key] === o.key)}>
                  <input
                    type="radio"
                    name={key}
                    checked={answers[key] === o.key}
                    onChange={() => onAnswer(key, o.key)}
                    className="mt-0.5 accent-siegel"
                  />
                  <span>{o.label}</span>
                </label>
              ))}
            </div>
          </Card>
        );
      })}
    </div>
  );
}

const ModelltestRun = () => {
  const { examSlug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const resolved = resolveModelltest(examSlug);

  const [attempt, setAttempt] = useState(null);
  // The item set this attempt was started on (a parallel form, or the mock itself).
  const mock = attemptMock(resolved?.mock, attempt);
  const [answers, setAnswers] = useState({});
  const [sectionIndex, setSectionIndex] = useState(0);
  const [deadline, setDeadline] = useState(null);
  const [remaining, setRemaining] = useState(null);
  const [loading, setLoading] = useState(true);
  const [finishing, setFinishing] = useState(false);
  const [changingSection, setChangingSection] = useState(false);
  const [finishError, setFinishError] = useState(null);
  const [sectionError, setSectionError] = useState(null);
  // The section whose open tasks were named once: the next press hands it in (the timer never asks).
  const [warned, setWarned] = useState(null);
  const [lessonLang] = useLessonLang();
  const listeningKeysRef = useRef({});
  const autosaveRef = useRef(null);
  if (!autosaveRef.current) autosaveRef.current = createExamAutosave(saveAnswers);
  const changingSectionRef = useRef(false);
  // A pending autosave carries the answers with the section index of the moment it was scheduled;
  // every transition writes the answers itself, so the pending one is cancelled first (Codex rescore,
  // 2026-10-15). examService also queues writes per attempt, so one already in flight lands first.
  const cancelPendingSave = () => autosaveRef.current.cancel();

  useEffect(() => {
    const autosave = autosaveRef.current;
    return () => { autosave.flush(); };
  }, [examSlug]);

  const registerListeningKey = useCallback((partKey, items) => {
    listeningKeysRef.current[partKey] = items;
  }, []);

  // Load or resume the attempt
  useEffect(() => {
    if (!user || !resolved) return;
    let alive = true;
    const load = async () => {
      const id = location.state?.attemptId;
      const a = id ? await loadAttempt(id) : await findResumableAttempt(user.id, resolved.key);
      if (!alive) return;
      if (!a || a.status !== 'in_progress') {
        navigate(`/modelltest/${examSlug}`, { replace: true });
        return;
      }
      setAttempt(a);
      const saved = a.answers || {};
      setAnswers(saved);
      setSectionIndex(Math.min(saved._meta?.sectionIndex ?? 0, attemptMock(resolved.mock, a).sections.length - 1));
      setDeadline(a.section_deadline ? new Date(a.section_deadline).getTime() : null);
      setLoading(false);
    };
    load();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, resolved?.key]);

  // Countdown
  useEffect(() => {
    if (!deadline) return;
    const tick = () => setRemaining(Math.max(0, Math.round((deadline - Date.now()) / 1000)));
    tick();
    const iv = setInterval(tick, 1000);
    return () => clearInterval(iv);
  }, [deadline]);

  const section = mock?.sections[sectionIndex];
  const bilingual = Boolean(mock?.sections.some((s) => s.instructionsEn));
  const english = bilingual && lessonLang !== 'de';
  const copy = COPY[english ? 'en' : 'de'];
  const requirePlayback = requiresListeningPlayback(mock, answers);
  const isLast = mock ? sectionIndex >= mock.sections.length - 1 : false;

  // Once the learner submits (or time runs out) the answers are FROZEN: a retry after a failed
  // submission scores the same snapshot, and nothing typed after the deadline can enter it.
  const frozenRef = useRef(null);
  const setAnswer = (key, value) => {
    if (frozenRef.current) return;
    if (changingSectionRef.current) return;
    setAnswers((prev) => {
      const next = { ...prev, [key]: value, _meta: { sectionIndex } };
      if (attempt) autosaveRef.current.schedule(attempt.id, next);
      return next;
    });
  };

  // A listening part registers its keys only while it is ON SCREEN. An attempt resumed after the
  // Hören section never mounted it, so the keys are loaded here before scoring — and without them
  // the attempt is not submitted at all: listening may never silently leave the score.
  const loadMissingListeningKeys = async (snapshot) => {
    const { missing } = scoreListeningAnswers(mock, listeningKeysRef.current, snapshot);
    for (const key of missing) {
      const part = mock.sections.flatMap((sec) => sec.parts).find((p) => p.key === key);
      const questions = selectListeningQuestions(await fetchExerciseQuestions(part.level, String(part.exerciseNumber)), part);
      if (questions.length) registerListeningKey(key, questions.map((q) => ({ id: q.id || q.question_number, correct: q.correct_answer })));
    }
  };

  const finish = useCallback(async () => {
    if (!attempt || finishing) return;
    cancelPendingSave();
    if (!frozenRef.current) frozenRef.current = answers;
    const snapshot = frozenRef.current;
    setFinishing(true);
    setFinishError(null);
    try { await loadMissingListeningKeys(snapshot); } catch (err) { console.error('[ModelltestRun] listening keys:', err?.message); }
    const listening = scoreListeningAnswers(mock, listeningKeysRef.current, snapshot);
    if (!listening.complete) {
      setFinishing(false);
      setFinishError('Die Hörfragen konnten nicht geladen werden, darum ist der Test noch nicht ausgewertet. Bitte prüfen Sie die Verbindung und versuchen Sie es erneut.');
      return;
    }
    const objective = scoreObjectiveSections(mock, snapshot);
    const result = mergeListeningResult(objective, listening);
    const saved = await completeAttempt(attempt.id, {
      answers: { ...snapshot, _meta: { sectionIndex } },
      score: result.score,
      maxScore: result.maxScore,
      sectionScores: result.sectionScores,
    });
    // An unsaved result is not a result: the pass would be lost (Codex score review, 2026-10-08).
    // The frozen snapshot makes the retry score exactly the same answers.
    if (!saved) {
      setFinishing(false);
      setFinishError('Ihr Ergebnis konnte nicht gespeichert werden. Bitte prüfen Sie die Verbindung und versuchen Sie es erneut — Ihre Antworten bleiben erhalten.');
      return;
    }
    navigate(`/modelltest/${examSlug}/result/${attempt.id}`, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, finishing, answers, sectionIndex]);

  const nextSection = useCallback(async () => {
    if (!attempt || changingSectionRef.current) return;
    cancelPendingSave();
    if (isLast) {
      finish();
      return;
    }
    changingSectionRef.current = true;
    setChangingSection(true);
    const nextIdx = sectionIndex + 1;
    const nextAnswers = { ...answers, _meta: { sectionIndex: nextIdx } };
    try {
      const newDeadline = await advanceSection(attempt.id, nextAnswers, mock.sections[nextIdx].minutes);
      if (!newDeadline) {
        setSectionError('Der nächste Teil konnte nicht gespeichert werden. Bitte prüfen Sie die Verbindung und versuchen Sie es erneut — Ihre Antworten bleiben erhalten.');
        return;
      }
      setAnswers(nextAnswers);
      setSectionIndex(nextIdx);
      setDeadline(new Date(newDeadline).getTime());
      setSectionError(null);
      window.scrollTo({ top: 0 });
    } catch (error) {
      console.error('[ModelltestRun] next section:', error?.message);
      setSectionError('Der nächste Teil konnte nicht gespeichert werden. Bitte prüfen Sie die Verbindung und versuchen Sie es erneut — Ihre Antworten bleiben erhalten.');
    } finally {
      changingSectionRef.current = false;
      setChangingSection(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, isLast, sectionIndex, answers, finish]);

  // Time up → move on automatically (the exam does not wait either)
  useEffect(() => {
    if (remaining === 0 && !loading && !finishing) nextSection();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining]);

  if (!resolved) return null;
  if (loading) {
    return (
      <div className="min-h-screen bg-paper pt-24 flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-graphite" />
      </div>
    );
  }

  const open = openAnswers(section, answers, listeningKeysRef.current);
  const asking = open > 0 && warned === sectionIndex;
  const handIn = () => {
    if (open > 0 && !asking) { setWarned(sectionIndex); return; }
    nextSection();
  };

  const mm = remaining != null ? String(Math.floor(remaining / 60)).padStart(2, '0') : '--';
  const ss = remaining != null ? String(remaining % 60).padStart(2, '0') : '--';
  const low = remaining != null && remaining < 120;
  // The section deadline as a bar: how much of this section's time is left.
  const sectionSeconds = section.minutes * 60;
  const timePct = remaining != null ? Math.max(0, Math.min(100, (remaining / sectionSeconds) * 100)) : 100;

  return (
    <div className="min-h-screen bg-paper text-ink pt-20 pb-16 px-4">
      <SEO title={`${section.title} — ${mock.title}`} description="Übungstest läuft." path={`/modelltest/${examSlug}/run`} noindex />
      <div className="max-w-2xl mx-auto">

        {/* Section header + timer */}
        <div className="sticky top-16 z-40 -mx-4 px-4 pt-3 bg-paper/95 backdrop-blur-md border-b border-rule">
          <div className="flex items-center justify-between gap-3 pb-3">
            <div>
              <p className="font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-graphite">
                {copy.part(sectionIndex + 1, mock.sections.length)}
              </p>
              <h1 className="font-display text-lg font-semibold text-ink">{section.title}</h1>
            </div>
            <Chip
              tone={low ? 'himbeer' : 'quiet'}
              size="md"
              className="font-data tabular-nums"
              role="timer"
              aria-live={low ? 'polite' : 'off'}
              aria-label={copy.time(`${mm}:${ss}`)}
            >
              <Clock className="w-4 h-4" /> {mm}:{ss}
            </Chip>
          </div>
          <div className="h-1 w-full overflow-hidden rounded-pill bg-paper-sunk -mb-px" aria-hidden="true">
            <div
              className={`h-full rounded-pill transition-[width] duration-1000 ease-linear ${low ? 'bg-accent-himbeer' : 'bg-siegel'}`}
              style={{ width: `${timePct}%` }}
            />
          </div>
        </div>

        <p className="mt-5 text-sm text-graphite leading-relaxed" lang="de">{section.instructions}</p>
        {english && section.instructionsEn && <p className="mt-2 text-sm text-graphite leading-relaxed" lang="en">{section.instructionsEn}</p>}

        <div className="mt-6 space-y-8">
          {section.parts.map((part) => (
            <div key={part.key}>
              <p className="font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-siegel mb-3">
                {part.label}
              </p>

              {part.type === 'matching' && (
                <div className="space-y-4">
                  <Card as="ol" tone="sunk" className="p-4 space-y-1">
                    {part.options.map((o) => (
                      <li key={o.key} className="text-sm text-ink">
                        <span className="font-data font-bold uppercase mr-2">{o.key}</span>{o.label}
                      </li>
                    ))}
                  </Card>
                  {part.texts.map((t, ti) => {
                    const key = `${part.key}:${t.id}`;
                    return (
                      <Card key={t.id} className="p-4">
                        <p className="text-sm text-graphite leading-relaxed">
                          <span className="font-bold text-ink mr-1">Text {ti + 1}.</span>
                          {t.text}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {part.options.map((o) => (
                            <Chip
                              key={o.key}
                              raised
                              size="md"
                              tone={answers[key] === o.key ? 'label' : 'quiet'}
                              aria-pressed={answers[key] === o.key}
                              className="min-w-[2.5rem] justify-center font-data uppercase"
                              onClick={() => setAnswer(key, o.key)}
                            >
                              {o.key}
                            </Chip>
                          ))}
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}

              {part.type === 'mc-group' && (
                <div className="space-y-4">
                  {part.text && (
                    <Card tone="sunk" className="p-4 text-sm text-ink leading-relaxed whitespace-pre-line">
                      {part.text}
                    </Card>
                  )}
                  {part.items.map((item) => (
                    <Card as="fieldset" key={item.id} className="p-4">
                      <legend className="px-1 text-sm font-bold text-ink">{item.prompt}</legend>
                      <div className="mt-2 space-y-2">
                        {item.options.map((o) => (
                          <label key={o.key} className={optionClass(answers[item.id] === o.key)}>
                            <input
                              type="radio"
                              name={item.id}
                              checked={answers[item.id] === o.key}
                              onChange={() => setAnswer(item.id, o.key)}
                              className="mt-0.5 accent-siegel"
                            />
                            <span>{o.label}</span>
                          </label>
                        ))}
                      </div>
                    </Card>
                  ))}
                </div>
              )}

              {part.type === 'cloze' && (
                <Card className="p-5">
                  {part.textBefore && <p className="text-sm text-ink mb-2">{part.textBefore}</p>}
                  <p className="text-sm text-ink leading-[2.1] whitespace-pre-line">
                    {part.gapsText.map((piece, i) => {
                      if (piece.text != null) return <span key={i}>{piece.text}</span>;
                      const gap = part.gaps.find((g) => g.id === piece.gap);
                      return (
                        <select
                          key={i}
                          value={answers[gap.id] || ''}
                          onChange={(e) => setAnswer(gap.id, e.target.value)}
                          className={`mx-1 rounded-md border bg-white px-2 py-1 text-base font-bold focus:border-siegel focus:outline-none ${
                            answers[gap.id] ? 'border-siegel text-ink' : 'border-rule text-graphite'
                          }`}
                        >
                          <option value="">___</option>
                          {gap.options.map((o) => (
                            <option key={o.key} value={o.key}>{o.label}</option>
                          ))}
                        </select>
                      );
                    })}
                  </p>
                </Card>
              )}

              {part.type === 'listening' && (
                <MockListeningPart
                  requirePlayback={requirePlayback}
                  part={part}
                  answers={answers}
                  onAnswer={setAnswer}
                  registerKey={registerListeningKey}
                  copy={copy}
                />
              )}

              {part.type === 'writing' && (
                <div className="space-y-4">
                  <Card tone="sunk" className="p-4 text-sm text-ink leading-relaxed">
                    <span lang="de">{part.task}</span>
                    {english && part.taskEn && <span className="mt-2 block text-graphite" lang="en">{part.taskEn}</span>}
                  </Card>
                  <textarea
                    value={answers[`writing:${part.key}`] || ''}
                    onChange={(e) => setAnswer(`writing:${part.key}`, e.target.value)}
                    rows={10}
                    aria-label={part.label}
                    placeholder={writingPlaceholder(part.label)}
                    className={`w-full p-4 text-base leading-relaxed ${FIELD}`}
                  />
                  <Card className="p-4">
                    <p className="text-sm font-bold text-ink mb-2">{copy.selfCheck}</p>
                    <ul className="space-y-1.5">
                      {part.criteria.map((c) => (
                        <li key={c} className="text-sm text-graphite">· {c}</li>
                      ))}
                    </ul>
                  </Card>
                </div>
              )}
            </div>
          ))}
        </div>

        {(finishError || sectionError) && <p role="alert" className="mt-8 rounded-clay border border-accent-aprikose bg-accent-aprikose-wash p-3 text-sm font-bold text-accent-aprikose-ink">{finishError || sectionError}</p>}
        {asking && <p role="alert" className="mt-8 rounded-clay border border-accent-aprikose bg-accent-aprikose-wash p-3 text-sm font-bold text-accent-aprikose-ink">{copy.open(open)}{section.parts.some((p) => p.type !== 'writing') ? ` ${requirePlayback ? copy.openCourse : copy.openFree}` : ''}</p>}
        <Button size="lg" className="mt-8 w-full" onClick={handIn} disabled={finishing || changingSection}>
          {finishing ? copy.finishing : asking ? (isLast ? copy.finishAnyway : copy.anyway) : isLast ? copy.finish : copy.next(mock.sections[sectionIndex + 1].title)}
          <ChevronRight className="w-4 h-4" />
        </Button>

        <p className="mt-6 font-data text-[0.75rem] leading-relaxed text-graphite">
          {MOCK_DISCLAIMER_DE}
        </p>
      </div>
    </div>
  );
};

export default ModelltestRun;
