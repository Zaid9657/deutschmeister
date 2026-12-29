import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { PenTool, Loader2, CheckCircle, XCircle, Sparkles, AlertTriangle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSubscription } from '../contexts/SubscriptionContext';
import { supabase, getAuthHeaders } from '../utils/supabase';
import { EXAM_TRACKS, examTrackBySlug, MOCK_DISCLAIMER_DE } from '../data/examTracks';
import { WRITING_TASKS, writingTasksForExam, MAX_WRITING_POINTS } from '../data/writingTasks';
import CompletionMoment from '../components/CompletionMoment';
import SEO from '../components/SEO';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import Chip from '../components/ui/Chip.jsx';
import Reveal from '../components/ui/Reveal.jsx';
import Stat from '../components/ui/Stat.jsx';
import { examFeedbackOffer, writingOfferMoment } from '../lib/examFeedbackOffer.js';
import { levelsForProduct } from '../data/pricing.js';
import { trackLetterAskShown, trackLetterStarted, trackPaywallShown } from '../lib/funnelTracking.js';
import { LEMONSQUEEZY_CONFIG } from '../config/lemonsqueezy.js';
import { writingPractice, writingTaskPath } from '../lib/writingPractice.js';
import { standInNote, writtenIn } from '../lib/writingCopy.js';
import useLetterDraft from '../hooks/useLetterDraft.js';
import useUiText from '../hooks/useUiText.js';
import WritingAccountAsk from '../components/WritingAccountAsk.jsx';

const FIELD = 'w-full rounded-clay border border-rule bg-white px-4 py-3 text-base text-ink placeholder:text-graphite focus:border-siegel focus:outline-none';
const CRITERIA = [
  ['task', 'Task', 'Aufgabe', 'تنفيذ المطلوب'],
  ['structure', 'Structure', 'Aufbau', 'التنظيم'],
  ['accuracy', 'Accuracy', 'Korrektheit', 'الدقة'],
  ['vocabulary', 'Vocabulary', 'Wortschatz', 'المفردات'],
];
// Each criterion carries an equal share of the server's maximum (derive, never retype).
const CRITERION_MAX = MAX_WRITING_POINTS / CRITERIA.length;

// The fewest words a text may be sent with. A Formular is five short field values (5–40 words in
// the bank, and a correct value-only form can be eight words), so the floor is the task's own
// minimum, capped at the ten words a letter needs before grading is worth it. The server keeps its
// own character floor (evaluate-writing MIN_CHARS).
const submitWordFloor = (task) => Math.min(10, Number(task?.minWords) || 10);

// The task after this one in the bank (wrapping round); the first when none is open.
const nextTaskKey = (list, current) => {
  const i = list.findIndex((t) => t.taskKey === current);
  return list[(i + 1) % list.length]?.taskKey ?? null;
};

// /schreiben — exam-style writing with AI feedback (renovation Phase 5b).
// The grading happens server-side (netlify/functions/evaluate-writing.mjs,
// service-role write into writing_submissions); this page renders tasks from
// the synced task bank, submits, and shows the Richtwert feedback + history.
//
// Deep links (telc B1 pilot route, src/data/programs/telcB1Komplett.js):
//   ?task=<taskKey>  opens that task — only a key of THIS exam's bank, any
//                    other value is ignored (the first task stays selected);
//   &revise=1        loads the learner's own latest letter for that task into
//                    an EMPTY editor and shows its correction above it, so the
//                    revision day starts from the corrected draft. Typed text is
//                    never replaced silently: the card offers "Ihren letzten
//                    Brief laden" instead, and it only claims the letter is in
//                    the editor when it was loaded there for THIS task (a task
//                    switch releases the editor) — Codex review of PR B.
// The page speaks Sie, like the course (CLAUDE.md).
//
// WITHOUT AN ACCOUNT (site check 2026-12-25, exam report, change 2) the page
// opens too: the visitor reads the task and writes, the text stays on the
// device (hooks/useLetterDraft.js), and „Bewerten lassen" shows what the
// assessment needs instead of sending anything (WritingAccountAsk.jsx). After
// the sign-up or log-in they are back here with their text.
//
// An exam without writing tasks of its own (/schreiben/goethe-b1, /schreiben/dtz)
// says so and opens the letters of the exam lib/writingPractice.js names.
const SchreibenPage = () => {
  const { examSlug } = useParams();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { profile, purchases, hasProduct, hasActiveSubscription, loading: subscriptionLoading } = useSubscription();
  // Paid access to a level — a running subscription or included AI Practice window, or a bought course
  // covering it (retired band keys too). Not the trial: a trial learner is who the offer is for.
  const hasPaidAccess = (level) => (typeof hasActiveSubscription === 'function' && hasActiveSubscription())
    || (purchases || []).some((p) => levelsForProduct(p.product_key).includes(level));

  const { lang, say } = useUiText();
  const speech = writtenIn(lang); // for the sentences that follow the reader's language on this German page

  const wantedExam = useMemo(() => {
    if (examSlug) return examTrackBySlug(examSlug)?.key || 'telc_b1';
    if (profile?.exam_track && profile.exam_track !== 'none') return profile.exam_track;
    return 'telc_b1';
  }, [examSlug, profile?.exam_track]);
  const practice = writingPractice(wantedExam);
  const defaultExamKey = practice?.bank.key || wantedExam;

  const [examKey, setExamKey] = useState(defaultExamKey);
  useEffect(() => setExamKey(defaultExamKey), [defaultExamKey, examSlug]);

  const tasks = writingTasksForExam(examKey);
  const feedbackSpeech = { ...writtenIn(lang), translate: 'no' };
  const wantedTask = searchParams.get('task');
  const wantsRevision = searchParams.get('revise') === '1';
  const [taskKey, setTaskKey] = useState(() => wantedTask);
  // Returning from a named task to the base route selects its bank's first task.
  useEffect(() => {
    if (wantedTask === null) {
      setTaskKey(null);
      setLoadedFor(null);
    }
  }, [wantedTask, examSlug]);
  // A link to another task while the page is open selects that task.
  useEffect(() => {
    if (!wantedTask) return;
    setTaskKey(wantedTask);
    setResult(null);
    setLoadedFor(null);
  }, [wantedTask, examSlug]);
  const activeTask = tasks.find((t) => t.taskKey === taskKey) || tasks[0] || null;
  const feedbackOffer = examFeedbackOffer({
    examKey: activeTask?.examKey,
    hasPaidAccess,
    hasProduct,
    telcVariantId: LEMONSQUEEZY_CONFIG.courses.telc_b1_komplett.variantId,
    loading: subscriptionLoading,
  });
  // The revision view belongs to the task the link named, and only to it.
  const revising = wantsRevision && !!activeTask && activeTask.taskKey === wantedTask;

  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [revisionTip, setRevisionTip] = useState(null);
  const firstTip = Array.isArray(result?.improvements)
    ? result.improvements.find((tip) => typeof tip === 'string' && tip.trim())
    : null;
  const [errorMsg, setErrorMsg] = useState(null);
  const [errorBody, setErrorBody] = useState(null); // the refusal behind errorMsg, if the server sent one
  const [asking, setAsking] = useState(false); // without an account: the panel under the text
  const [cleared, setCleared] = useState(null); // the text "Text löschen" just took away, until the next word
  const [history, setHistory] = useState([]);

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const minWords = submitWordFloor(activeTask);

  const picker = useRef(null);
  // A route can change during sign-in header retrieval or grading, including
  // A → B → A. A response belongs to one editor visit, not just a task key.
  const pending = useRef(null);
  useEffect(() => {
    setSubmitting(false);
    setResult(null);
    setErrorMsg(null);
    setErrorBody(null);
    setRevisionTip(null);
    if (picker.current) picker.current.open = false;
    return () => { pending.current = null; };
  }, [user?.id, examSlug, wantedTask, wantsRevision, examKey, activeTask?.taskKey]);

  // The offer for the moment the learner is at (src/lib/examFeedbackOffer.js): after a trial
  // result, when the trial is over (403) or at the trial's limit (429). A refusal is a paywall.
  const offerMoment = writingOfferMoment({ result, error: errorBody, offer: feedbackOffer });
  const paywallKind = offerMoment && offerMoment.kind !== 'after_feedback' ? offerMoment.kind : null;
  const paywallOffer = paywallKind ? offerMoment.offer.href : null;
  useEffect(() => {
    if (paywallKind) trackPaywallShown('writing_limit', { moment: paywallKind, offer: paywallOffer });
  }, [paywallKind, paywallOffer]);

  // Revision day: the learner's own latest letter for this task, with its
  // correction. Undefined while loading, null when there is none yet.
  // `loadedFor` names the task whose letter the editor holds (null: none).
  const [lastLetter, setLastLetter] = useState(undefined);
  const [loadedFor, setLoadedFor] = useState(null);
  const textRef = useRef(text);
  useEffect(() => { textRef.current = text; }, [text]);
  const draft = useLetterDraft({ userId: user?.id, examKey, taskKey: activeTask?.taskKey, setText, textRef });
  useEffect(() => { setAsking(false); setCleared(null); }, [user?.id, examKey, activeTask?.taskKey]);
  useEffect(() => { setHistory([]); setLoadedFor(null); }, [user?.id]);
  useEffect(() => {
    if (!user || !revising) return undefined;
    let alive = true;
    const forTask = activeTask.taskKey;
    setLastLetter(undefined); // never show the previous task's correction while loading
    supabase
      .from('writing_submissions')
      .select('submission_text, feedback, total_score, max_score, created_at')
      .eq('user_id', user.id)
      .eq('exam_key', examKey)
      .eq('task_key', forTask)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!alive) return;
        if (error) console.error('[SchreibenPage] last letter:', error.message);
        setLastLetter(data || null);
        // Pre-fill only an empty editor: never overwrite what the learner typed.
        if (data?.submission_text && !textRef.current.trim()) {
          setText(data.submission_text);
          setLoadedFor(forTask);
        }
      });
    return () => { alive = false; };
  }, [user, revising, examKey, activeTask?.taskKey]);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    supabase
      .from('writing_submissions')
      .select('id, exam_key, task_key, total_score, max_score, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10)
      .then(({ data }) => { if (alive) setHistory(data || []); });
    return () => { alive = false; };
  }, [user, result]);

  const submit = async () => {
    if (!activeTask || submitting) return;
    if (pending.current || wordCount < minWords) return;
    // No account: nothing leaves this device. The panel says what the assessment needs.
    if (!user) {
      if (!asking) trackLetterAskShown(activeTask.taskKey);
      setAsking(true);
      return;
    }
    setRevisionTip(null);
    const request = {};
    pending.current = request; // two taps before React paints the disabled button
    setSubmitting(true);
    setErrorMsg(null);
    setErrorBody(null);
    setResult(null);
    try {
      const headers = await getAuthHeaders();
      if (pending.current !== request) return;
      const res = await fetch('/.netlify/functions/evaluate-writing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          exam_key: examKey, task_key: activeTask.taskKey, text,
          ...(lang === 'ar' || lang === 'en' ? { feedback_lang: lang } : {}),
        }),
      });
      const data = await res.json();
      if (pending.current !== request) return;
      if (!res.ok) {
        setErrorBody(data);
        // The alert names the offer the card under it shows (writingOfferMoment).
        const shown = writingOfferMoment({ error: data, offer: feedbackOffer })?.offer;
        setErrorMsg(
          data.error === 'limit_reached'
            ? say(`Assessment limit reached (${data.used}/${data.limit}).`,
              `Limit erreicht (${data.used}/${data.limit}). ${data.tier === 'free_trial' ? 'Mit AI Practice bekommen Sie mehr Bewertungen pro Monat.' : 'Nächsten Monat geht es weiter.'}`,
              `وصلت إلى حدّ التقييمات (${data.used}/${data.limit}).`)
            : data.error === 'subscription_required'
              ? say(`Your trial has ended. More assessments are available with ${shown.title}.`,
                `Ihre Testphase ist abgelaufen – weitere Bewertungen gibt es mit „${shown.title}“.`,
                `انتهت الفترة التجريبية. تتوفر تقييمات إضافية مع ${shown.title}.`)
              : say('Assessment failed. Please try again.', 'Die Bewertung ist fehlgeschlagen. Bitte versuchen Sie es noch einmal.', 'تعذّر التقييم. حاول مرة أخرى.')
        );
      } else if (data.evaluation_failed) {
        setErrorMsg(data.message);
      } else {
        setResult(data);
        // Assessed and in the account: the copy on this device has done its work.
        if (data.saved !== false) draft.forget();
      }
    } catch (e) {
      if (pending.current !== request) return;
      console.error('evaluate-writing call failed:', e);
      setErrorMsg(say('Network error. Please try again.', 'Netzwerkfehler – bitte versuchen Sie es noch einmal.', 'تعذّر الاتصال. حاول مرة أخرى.'));
    } finally {
      if (pending.current === request) {
        pending.current = null;
        setSubmitting(false);
      }
    }
  };

  const reset = () => {
    setResult(null);
    setText('');
    setLoadedFor(null);
  };

  // "Nächste Aufgabe schreiben" opens the next task of the bank; reset() alone reopened this one.
  const writeNext = () => {
    setTaskKey(nextTaskKey(tasks, activeTask?.taskKey));
    reset();
  };

  // The exam this page stands for; the letters may be another exam's.
  const standIn = practice?.standIn && examKey === defaultExamKey ? practice.track : null;
  const pageTrack = standIn || EXAM_TRACKS.find((t) => t.key === examKey);
  const [pathname, query] = activeTask ? writingTaskPath(pageTrack, activeTask).split('?') : ['/schreiben', ''];

  const editor = useRef(null);
  // Back from the sign-up with a letter: show the letter, not the top of the page, where it seems to be lost.
  const cameBack = Boolean(user) && draft.held;
  useEffect(() => { if (cameBack) editor.current?.scrollIntoView({ block: 'center' }); }, [cameBack]);
  useEffect(() => { if (revisionTip) editor.current?.focus(); }, [revisionTip]);
  const started = useRef(new Set()); // the tasks this visitor began on this page view
  const typing = (value) => {
    if (!user && value.trim() && !started.current.has(activeTask.taskKey)) {
      started.current.add(activeTask.taskKey);
      if (!text.trim()) trackLetterStarted(activeTask.taskKey);
    }
    setCleared(null);
    draft.write(value);
  };
  const clearText = () => {
    setCleared(text);
    draft.write(''); // off this device at once; "Rückgängig machen" works from this page's memory
    setAsking(false);
    editor.current?.focus();
  };
  const restoreText = () => {
    typing(cleared);
    editor.current?.focus();
  };
  const backToText = () => {
    setAsking(false);
    editor.current?.focus();
  };
  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      editor.current?.select(); // no clipboard in this browser: the text is marked, ready to copy
      return false;
    }
  };

  const inRange = activeTask ? wordCount >= activeTask.minWords && wordCount <= activeTask.maxWords : false;

  return (
    <div className="min-h-screen bg-paper text-ink pt-24 pb-12 px-4">
      <SEO title="Schreibtraining" description="Exam-style German writing with AI feedback." path="/schreiben" noindex />
      <div className="max-w-2xl mx-auto" {...speech}>
        <h1 className="font-display text-3xl text-ink">
          {say('Writing practice', 'Schreibtraining', 'تدريب الكتابة')}
        </h1>

        {standIn && (
          <Card tone="wash" className="mt-6 p-4 text-start" data-stand-in {...speech}>
            <p className="font-bold text-ink" {...writtenIn('de')}>{standIn.nameDe}</p>
            <p className="mt-1 text-base leading-relaxed text-ink">{standInNote(lang)}</p>
          </Card>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label className="flex min-w-0 flex-1 basis-60 items-center gap-2 text-sm font-bold">
            {say('Exam', 'Prüfung', 'الامتحان')}
            <select
              value={examKey}
              disabled={submitting}
              {...writtenIn('de')}
              onChange={(e) => { setExamKey(e.target.value); setTaskKey(null); setResult(null); setLoadedFor(null); }}
              className={`${FIELD} min-w-0`}
            >
              {EXAM_TRACKS.filter((t) => WRITING_TASKS.some((w) => w.examKey === t.key)).map((t) => (
                <option key={t.key} value={t.key}>{t.nameDe}</option>
              ))}
            </select>
          </label>
          {tasks.length > 1 && (
            <details ref={picker} className="w-full sm:w-auto sm:open:w-full">
              <summary className="cursor-pointer py-3 text-sm font-bold text-siegel">
                {say('Change task', 'Aufgabe wechseln', 'غيّر المهمة')} ({tasks.length})
              </summary>
              <div className="grid max-h-72 gap-2 overflow-y-auto p-1 sm:grid-cols-2" role="radiogroup" aria-label={say('Task', 'Aufgabe', 'المهمة')}>
                {tasks.map((t) => {
                  const selected = activeTask?.taskKey === t.taskKey;
                  return (
                    <Card
                      key={t.taskKey}
                      interactive
                      as="button"
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      disabled={submitting}
                      {...writtenIn('de')}
                      tone={selected ? 'wash' : 'paper'}
                      className={`w-full p-3 text-start ${selected ? 'border-siegel' : ''}`}
                      onClick={() => { setTaskKey(t.taskKey); setResult(null); setLoadedFor(null); }}
                    >
                      <span className="block font-bold text-ink">{t.title}</span>
                      <span className="text-xs text-graphite">{t.register} · {t.minWords}–{t.maxWords} Wörter</span>
                    </Card>
                  );
                })}
              </div>
            </details>
          )}
        </div>

        {activeTask && !result && revising && lastLetter !== undefined && (
          lastLetter ? (
            <Card className="mt-5 p-4" aria-label={say('Last feedback', 'Ihre letzte Korrektur', 'آخر تقييم')}>
              <p className="text-[0.75rem] font-extrabold uppercase tracking-[0.025em] text-graphite">
                {say('Last feedback', 'Ihre letzte Korrektur', 'آخر تقييم')} · {new Date(lastLetter.created_at).toLocaleDateString(lang)} · {lastLetter.total_score}/{lastLetter.max_score}
              </p>
              {loadedFor === activeTask.taskKey ? (
                <p className="mt-2 text-sm leading-relaxed text-ink">
                  {say('Your last text is in the editor. Use the corrections to revise it.', 'Ihr Brief steht unten im Textfeld. Arbeiten Sie die Korrekturen ein.', 'نصّك الأخير في المحرّر. راجعه بالاستعانة بالتصحيحات.')}
                </p>
              ) : (
                <p className="mt-2 text-sm leading-relaxed text-ink">
                  {say('Your current text differs from the last submission.', 'Im Textfeld steht nicht Ihr letzter Brief zu dieser Aufgabe.', 'النص الحالي مختلف عن آخر نص أرسلته لهذه المهمة.')} {' '}
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => { setText(lastLetter.submission_text); setLoadedFor(activeTask.taskKey); }}
                    className="font-bold text-siegel underline underline-offset-2 hover:text-siegel-deep"
                  >
                    {say('Load your last text', 'Ihren letzten Brief laden', 'حمّل آخر نص')}
                  </button>
                </p>
              )}
              {Array.isArray(lastLetter.feedback?.corrections) && lastLetter.feedback.corrections.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {lastLetter.feedback.corrections.map((c, i) => (
                    <li key={i} {...writtenIn('de')} className="text-sm leading-relaxed">
                      <span className="text-accent-himbeer-ink line-through">{c.original}</span>
                      {' → '}
                      <span className="text-accent-limette-ink font-bold">{c.corrected}</span>
                      {c.note && <bdi translate="no" className="block text-graphite text-[0.8125rem] mt-0.5">{c.note}</bdi>}
                    </li>
                  ))}
                </ul>
              )}
              {Array.isArray(lastLetter.feedback?.improvements) && lastLetter.feedback.improvements.length > 0 && (
                <ul className="mt-3 space-y-1">
                  {lastLetter.feedback.improvements.map((line) => (
                    <li key={line} className="text-sm text-graphite">· <bdi translate="no">{line}</bdi></li>
                  ))}
                </ul>
              )}
            </Card>
          ) : (
            <Card tone="sunk" className="mt-5 p-4 text-sm text-ink">
              {say('No previous assessment for this task. Write your first draft below.', 'Noch keine Bewertung für diese Aufgabe. Schreiben Sie unten Ihren ersten Entwurf.', 'لا يوجد تقييم سابق لهذه المهمة. اكتب مسوّدتك الأولى أدناه.')}
            </Card>
          )
        )}

        {activeTask && !result && (
          <>
            <p className="mt-3 text-sm font-semibold text-siegel-deep" {...speech}>
              {activeTask.register === 'formular'
                ? say('Read the German scenario. Copy the requested details, one field per line. No greeting needed.',
                  'Lesen Sie den Text und tragen Sie pro Zeile ein Feld ein. Eine Anrede ist nicht nötig.',
                  'اقرأ الموقف بالألمانية وانقل البيانات المطلوبة منه. اكتب كل حقل في سطر مستقل، من دون تحية.')
                : activeTask.register === 'informell'
                  ? say('Write a friendly message in German. Cover every point and use an informal tone.',
                    'Schreiben Sie eine persönliche Nachricht. Gehen Sie auf alle Punkte ein und duzen Sie den Empfänger.',
                    'اكتب رسالة ودّية بالألمانية. تناول كل النقاط واستخدم أسلوبًا غير رسمي.')
                  : say('Write a polite message in German. Address each point and use a suitable greeting and closing.',
                    'Schreiben Sie eine höfliche Nachricht zu allen Punkten mit passender Anrede und Grußformel.',
                    'اكتب رسالة مهذّبة بالألمانية. تناول كل النقاط وابدأ بتحية واختم بعبارة مناسبة.')}
            </p>
            <Card tone="wash" className="mt-3 p-4 text-start" {...writtenIn('de')}>
              <h2 className="mb-2 text-lg font-bold leading-snug">{activeTask.title}</h2>
              <p className="text-sm text-ink leading-relaxed">{activeTask.task}</p>
              <ul className="mt-2 space-y-1">
                {activeTask.leitpunkte.map((p) => (
                  <li key={p} className="text-sm text-graphite">· {p}</li>
                ))}
              </ul>
              <p className="mt-2 text-[0.75rem] text-graphite">
                {activeTask.register === 'formular' ? 'Formular' : 'Anrede · ' + activeTask.register}
              </p>
              {activeTask.pointsNote && (
                <p className="mt-2 text-sm text-graphite leading-relaxed">{activeTask.pointsNote}</p>
              )}
            </Card>

            <div className="mt-4">
              {revisionTip && (
                <p className="mb-3 rounded-xl border border-rule bg-white p-3 text-sm">
                  <strong>{say('Revise this first', 'Zuerst überarbeiten', 'ابدأ بهذا التعديل')}</strong>
                  <span {...feedbackSpeech} className="mt-1 block">{revisionTip}</span>
                </p>
              )}
              <label htmlFor="writing-text" className="mb-2 flex flex-wrap items-center justify-between gap-1 text-sm">
                <span className="font-bold">{say('Write in German', 'Schreiben Sie auf Deutsch', 'اكتب بالألمانية')}</span>
                <span className={inRange ? 'text-accent-limette-ink' : 'text-graphite'}>
                  {say('Exam target', 'Prüfungsziel', 'الطول المستهدف للامتحان')}{' '}
                  <bdi {...writtenIn('de')}>{activeTask.minWords}–{activeTask.maxWords}</bdi> {say('words', 'Wörter', 'كلمة')}
                </span>
              </label>
              <textarea
                id="writing-text"
                readOnly={submitting}
                ref={editor}
                value={text}
                onChange={(e) => typing(e.target.value)}
                rows={6}
                {...writtenIn('de')} // on the Arabic page too: read from the right, every full stop stood on the wrong side
                aria-describedby={draft.held ? 'draft-note' : undefined}
                placeholder="Schreiben Sie Ihren Text hier …"
                className={`${FIELD} p-4 leading-relaxed`}
              />
              {draft.held && (!user || text || cleared) && (
                <div className="mt-1 flex flex-wrap items-center justify-between gap-x-4 text-start" data-draft-note {...speech}>
                  <p id="draft-note" className="py-2 text-sm leading-relaxed text-graphite">
                    {!draft.stored
                      ? say('This browser does not keep your text. Copy it before you leave.', 'Dieser Browser speichert Ihren Text nicht. Kopieren Sie ihn, bevor Sie die Seite verlassen.', 'لا يحفظ هذا المتصفح نصّك. انسخه قبل مغادرة الصفحة.')
                      : user
                        ? text && say('Your text is still here. After the assessment it is removed from this device.', 'Ihr Text ist noch da. Nach der Bewertung wird er von diesem Gerät gelöscht.', 'ما زال نصّك هنا. وبعد التقييم يُحذف من هذا الجهاز.')
                        : say('Write without an account. Your text stays on this device.', 'Schreiben Sie ohne Konto. Ihr Text bleibt auf diesem Gerät.', 'اكتب دون حساب. يبقى نصّك على هذا الجهاز.')}
                  </p>
                  {(text || cleared) && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={text ? clearText : restoreText}
                      className="min-h-11 text-sm font-bold text-siegel underline underline-offset-2 hover:text-siegel-deep"
                    >
                      {text ? say('Delete text', 'Text löschen', 'احذف النص') : say('Undo', 'Rückgängig machen', 'تراجع')}
                    </button>
                  )}
                </div>
              )}
              <p className="mt-2 text-sm leading-relaxed text-graphite">
                {user
                  ? say('Each exam assessment uses one writing credit, including a revision. Editing is free.', 'Jede Prüfungsbewertung zählt, auch bei einer Überarbeitung. Das Bearbeiten ist kostenlos.', 'كل تقييم لنص امتحاني يستهلك تقييم كتابة واحدًا، حتى عند إعادة التقييم. تعديل النص مجاني.')
                  : say('Sign in for feedback. Writing here is free.', 'Für Feedback melden Sie sich an. Das Schreiben ist kostenlos.', 'الكتابة هنا مجانية. سجّل الدخول للحصول على التقييم.')}
              </p>
              {wordCount >= minWords && !inRange && (
                <p className="mt-2 text-sm font-bold text-accent-aprikose-ink">
                  {say('You can practise now. Your text is outside the exam range.', 'Sie können schon üben. Ihr Text liegt außerhalb der Prüfungsvorgabe.', 'يمكنك طلب تقييم تدريبي الآن. طول النص خارج النطاق المطلوب للامتحان.')}
                </p>
              )}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <Chip tone={inRange ? 'limette' : 'quiet'} size="md" className="tabular-nums">
                  {say(`${wordCount} words`, `${wordCount} Wörter`, `${wordCount} كلمة`)}
                </Chip>
                <div className="flex flex-wrap items-center justify-end gap-3">
                  {wordCount < minWords && (
                    <span id="submit-floor" className="text-xs text-graphite">
                      {say(`At least ${minWords} words, then you can have the text assessed.`, `Mindestens ${minWords} Wörter – dann können Sie den Text bewerten lassen.`, `اكتب ${minWords} كلمات على الأقل، ثم يمكنك طلب تقييم النص.`)}
                    </span>
                  )}
                  <Button
                    shimmer
                    onClick={submit}
                    disabled={submitting || wordCount < minWords}
                    aria-describedby={wordCount < minWords ? 'submit-floor' : undefined}
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <PenTool className="w-4 h-4" />}
                    {submitting ? say('Assessing…', 'Wird bewertet…', 'جارٍ التقييم…') : say('Assess my text', 'Bewerten lassen', 'طلب التقييم')}
                  </Button>
                </div>
              </div>
              {asking && !user && wordCount >= minWords && (
                <WritingAccountAsk
                  track={pageTrack}
                  from={{ pathname, search: `?${query}` }}
                  words={wordCount}
                  asked={Number(activeTask?.minWords) || 0}
                  stored={draft.stored}
                  onCopy={copyText}
                  onClose={backToText}
                />
              )}
            </div>
          </>
        )}

        {errorMsg && (
          <Card tone="himbeer" className="mt-4 flex items-start gap-2.5 border-accent-himbeer-ink/30 px-4 py-3 text-sm text-accent-himbeer-ink" role="alert">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{errorMsg}</span>
          </Card>
        )}
        {/* The trial is over, or at its limit: the alert used to recommend an offer with no way to it. */}
        {errorMsg && paywallKind && (
          <Card className="mt-3 p-5">
            <h2 className="font-display text-xl text-ink">{offerMoment.offer.title}</h2>
            <Button href={offerMoment.offer.href} className="mt-4">{offerMoment.offer.cta}</Button>
          </Card>
        )}

        {result && (
          <div className="mt-6 space-y-5">
            {/* Feedback — the readout is reference material, flat */}
            <Reveal>
              <Card className="p-6 text-center">
                <div className="flex items-end justify-center gap-1">
                  <Stat value={result.total_score} size="lg" />
                  <span className="pb-1 font-display text-xl text-graphite">/ {MAX_WRITING_POINTS}</span>
                </div>
                <p {...feedbackSpeech} className="mt-3 text-sm text-graphite leading-relaxed">{result.feedback}</p>
                {firstTip && (
                  <div className="mt-4 rounded-xl bg-siegel-wash p-4 text-start">
                    <p className="font-bold">{say('Revise this first', 'Zuerst überarbeiten', 'ابدأ بهذا التعديل')}</p>
                    <p {...feedbackSpeech} className="mt-1 text-sm">{firstTip}</p>
                    <Button className="mt-3" onClick={() => { setRevisionTip(firstTip); setResult(null); }}>
                      {say('Edit my text', 'Text bearbeiten', 'عدّل نصّي')}
                    </Button>
                  </div>
                )}
                <p className="mt-3 text-[0.75rem] text-graphite">
                  {say('Practice score only. This is not an official grade or a prediction.', 'Einschätzung nach Prüfungskriterien – keine offizielle Bewertung und keine Vorhersage Ihres Ergebnisses.', 'هذه نتيجة تدريبية فقط، ولا تتنبأ بدرجة الامتحان الرسمية.')}
                </p>
                {result.saved === false && (
                  <p role="status" className="mt-3 rounded-clay border border-accent-aprikose/30 bg-accent-aprikose-wash px-3 py-2 text-sm text-accent-aprikose-ink">
                    {say('We could not save your feedback. Copy the corrections now.', 'Ihre Bewertung konnte nicht gespeichert werden — notieren Sie sich die Korrekturen.', 'تعذّر حفظ التقييم. انسخ التصحيحات الآن.')}
                  </p>
                )}
              </Card>
            </Reveal>

            {/* The four criteria as reference rows with siegel progress */}
            <Reveal delay={90}>
              <Card className="overflow-hidden">
                {CRITERIA.map(([key, ...labels]) => {
                  const score = result.scores?.[key];
                  const pct = typeof score === 'number' ? Math.max(0, Math.min(100, (score / CRITERION_MAX) * 100)) : 0;
                  return (
                    <div key={key} className="px-5 py-3.5 border-b border-rule last:border-b-0">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-sm font-bold text-ink">{say(...labels)}</span>
                        <span className="text-[0.8125rem] text-graphite">{score ?? '–'}/{CRITERION_MAX}</span>
                      </div>
                      <div className="h-2 rounded-pill bg-paper-sunk overflow-hidden">
                        <div className="h-full rounded-pill bg-siegel" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
                {Array.isArray(result.leitpunkt_check) && activeTask && (
                  <ul className="px-5 py-4 bg-paper-sunk space-y-1.5">
                    {activeTask.leitpunkte.map((p, i) => (
                      <li key={p} className="flex items-start gap-2 text-sm">
                        {result.leitpunkt_check[i]
                          ? <CheckCircle className="w-4 h-4 text-accent-limette-ink mt-0.5 shrink-0" />
                          : <XCircle className="w-4 h-4 text-accent-himbeer-ink mt-0.5 shrink-0" />}
                        <span {...writtenIn('de')} className="text-graphite">{p}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </Reveal>

            {((Array.isArray(result.strengths) && result.strengths.length > 0) || (Array.isArray(result.improvements) && result.improvements.length > 0)) && (
              <Reveal delay={135}>
                <Card className="grid gap-4 p-5 sm:grid-cols-2">
                  {Array.isArray(result.strengths) && result.strengths.length > 0 && (
                    <div>
                      <p className="text-sm font-bold text-ink mb-2">{say('Strengths', 'Das gelingt Ihnen', 'نقاط القوة')}</p>
                      <ul className="space-y-1">
                        {result.strengths.map((line) => <li key={line} className="text-sm text-graphite">· <bdi translate="no">{line}</bdi></li>)}
                      </ul>
                    </div>
                  )}
                  {Array.isArray(result.improvements) && result.improvements.length > 0 && (
                    <div>
                      <p className="text-sm font-bold text-ink mb-2">{say('What to work on next', 'Daran arbeiten Sie als Nächstes', 'ما يمكنك تحسينه')}</p>
                      <ul className="space-y-1">
                        {result.improvements.map((line) => <li key={line} className="text-sm text-graphite">· <bdi translate="no">{line}</bdi></li>)}
                      </ul>
                    </div>
                  )}
                </Card>
              </Reveal>
            )}

            {Array.isArray(result.corrections) && result.corrections.length > 0 && (
              <Reveal delay={180}>
                <Card className="p-5">
                  <p className="text-sm font-bold text-ink mb-3">{say('Corrections', 'Korrekturen', 'التصحيحات')}</p>
                  <ul className="space-y-3">
                    {result.corrections.map((c, i) => (
                      <li key={i} {...writtenIn('de')} className="text-sm leading-relaxed">
                        <span className="text-accent-himbeer-ink line-through">{c.original}</span>
                        {' → '}
                        <span className="text-accent-limette-ink font-bold">{c.corrected}</span>
                        {c.note && <bdi translate="no" className="block text-graphite text-[0.8125rem] mt-0.5">{c.note}</bdi>}
                      </li>
                    ))}
                  </ul>
                </Card>
              </Reveal>
            )}

            <Reveal delay={270}>
              <CompletionMoment
                headline={say('Text assessed', 'Text bewertet!', 'تمّ تقييم النص')}
                detail={(
                  Number.isFinite(result.limit) && Number.isFinite(result.used) && (
                    <span className="text-[0.8125rem]">
                      {say('Assessments left', 'Verbleibende Bewertungen', 'التقييمات المتبقية')} · {Math.max(0, result.limit - result.used)}
                    </span>
                  )
                )}
                nextLabel={tasks.length > 1
                  ? say('Next task', 'Nächste Aufgabe schreiben', 'المهمة التالية')
                  : say('Try this task again', 'Diese Aufgabe noch einmal schreiben', 'أعد هذه المهمة')}
                onNext={writeNext}
              />
            </Reveal>
            {offerMoment?.kind === 'after_feedback' && (
              <Card className="p-5">
                <h2 className="font-display text-xl text-ink">{offerMoment.offer.title}</h2>
                <Button href={offerMoment.offer.href} className="mt-4">{offerMoment.offer.cta}</Button>
              </Card>
            )}
          </div>
        )}

        {history.length > 0 && !result && (
          <Reveal className="mt-10">
            <p className="flex items-center gap-2 text-[0.75rem] font-extrabold uppercase tracking-[0.025em] text-graphite">
              <Sparkles className="w-3.5 h-3.5" /> {say('Recent texts', 'Ihre letzten Texte', 'آخر النصوص')}
            </p>
            <ul className="mt-3 space-y-2">
              {history.map((h) => (
                <Card as="li" key={h.id} className="flex items-center justify-between px-4 py-3 text-sm">
                  <span className="text-graphite">
                    {new Date(h.created_at).toLocaleDateString(lang)} · <bdi>{WRITING_TASKS.find((t) => t.examKey === h.exam_key && t.taskKey === h.task_key)?.title ?? h.task_key}</bdi>
                  </span>
                  <span className="font-bold text-ink">{h.total_score}/{h.max_score}</span>
                </Card>
              ))}
            </ul>
          </Reveal>
        )}

        <p className="mt-10 text-[0.75rem] leading-relaxed text-graphite">
          {say(
            'Independent practice material. DeutschMeister is not affiliated with the providers of telc, Goethe-Zertifikat or DTZ. Scores are estimates based on public criteria, not official grades.',
            MOCK_DISCLAIMER_DE,
            'مواد تدريبية مستقلة. لا تنتمي DeutschMeister إلى الجهات المقدّمة لامتحانات telc أو Goethe-Zertifikat أو DTZ. النتائج تقديرية وفق المعايير المعلنة وليست درجات رسمية.',
          )}
        </p>
      </div>
    </div>
  );
};

export default SchreibenPage;
