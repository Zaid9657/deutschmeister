import { useEffect, useMemo, useRef, useState } from 'react';
import ReportProblemLink from '../components/ReportProblemLink.jsx';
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
import SectionHeading from '../components/ui/SectionHeading.jsx';
import Reveal from '../components/ui/Reveal.jsx';
import Stat from '../components/ui/Stat.jsx';
import { examFeedbackOffer, writingOfferMoment } from '../lib/examFeedbackOffer.js';
import { levelsForProduct } from '../data/pricing.js';
import { writingFailureIsOurs } from '../lib/aiFailure.js';
import { trackPaywallShown } from '../lib/funnelTracking.js';
import { LEMONSQUEEZY_CONFIG } from '../config/lemonsqueezy.js';

const FIELD = 'w-full rounded-clay border border-rule bg-white px-4 py-3 text-sm text-ink placeholder:text-graphite focus:border-siegel focus:outline-none';
const CRITERIA = [['task', 'Aufgabe'], ['structure', 'Aufbau'], ['accuracy', 'Korrektheit'], ['vocabulary', 'Wortschatz']];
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
const SchreibenPage = () => {
  const { examSlug } = useParams();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { profile, purchases, hasProduct, hasActiveSubscription, loading: subscriptionLoading } = useSubscription();
  // Paid access to a level — a running subscription or included AI Practice window, or a bought course
  // covering it (retired band keys too). Not the trial: a trial learner is who the offer is for.
  const hasPaidAccess = (level) => (typeof hasActiveSubscription === 'function' && hasActiveSubscription())
    || (purchases || []).some((p) => levelsForProduct(p.product_key).includes(level));

  const defaultExamKey = useMemo(() => {
    if (examSlug) return examTrackBySlug(examSlug)?.key || 'telc_b1';
    if (profile?.exam_track && profile.exam_track !== 'none') return profile.exam_track;
    return 'telc_b1';
  }, [examSlug, profile?.exam_track]);

  const [examKey, setExamKey] = useState(defaultExamKey);
  useEffect(() => setExamKey(defaultExamKey), [defaultExamKey]);

  const tasks = writingTasksForExam(examKey);
  const wantedTask = searchParams.get('task');
  const wantsRevision = searchParams.get('revise') === '1';
  const [taskKey, setTaskKey] = useState(() => wantedTask);
  // A link to another task while the page is open selects that task.
  useEffect(() => {
    if (!wantedTask) return;
    setTaskKey(wantedTask);
    setResult(null);
    setLoadedFor(null);
  }, [wantedTask]);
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
  const [errorMsg, setErrorMsg] = useState(null);
  const [errorOurs, setErrorOurs] = useState(false); // the failure is ours (network, 5xx, failed evaluation), not the learner's input or limit
  const [errorBody, setErrorBody] = useState(null); // the refusal behind errorMsg, if the server sent one
  const [history, setHistory] = useState([]);

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const minWords = submitWordFloor(activeTask);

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
    setSubmitting(true);
    setErrorMsg(null);
    setErrorOurs(false);
    setErrorBody(null);
    setResult(null);
    try {
      const res = await fetch('/.netlify/functions/evaluate-writing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(await getAuthHeaders()) },
        body: JSON.stringify({ exam_key: examKey, task_key: activeTask.taskKey, text }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorBody(data);
        // The alert names the offer the card under it shows (writingOfferMoment).
        const shown = writingOfferMoment({ error: data, offer: feedbackOffer })?.offer;
        setErrorMsg(
          data.error === 'limit_reached'
            ? `Limit erreicht (${data.used}/${data.limit}). ${data.tier === 'free_trial' ? 'Mit AI Practice bekommen Sie mehr Bewertungen pro Monat.' : 'Nächsten Monat geht es weiter.'}`
            : data.error === 'subscription_required'
              ? `Ihre Testphase ist abgelaufen – weitere Bewertungen gibt es mit „${shown.title}“.`
              : 'Die Bewertung ist fehlgeschlagen. Bitte versuchen Sie es noch einmal.'
        );
        setErrorOurs(writingFailureIsOurs({ status: res.status, data }));
      } else if (data.evaluation_failed) {
        setErrorMsg(data.message);
        setErrorOurs(writingFailureIsOurs({ status: res.status, data }));
      } else {
        setResult(data);
      }
    } catch (e) {
      console.error('evaluate-writing call failed:', e);
      setErrorMsg('Netzwerkfehler – bitte versuchen Sie es noch einmal.');
      setErrorOurs(writingFailureIsOurs({ thrown: true }));
    } finally {
      setSubmitting(false);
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

  const inRange = activeTask ? wordCount >= activeTask.minWords && wordCount <= activeTask.maxWords : false;

  return (
    <div className="min-h-screen bg-paper text-ink pt-24 pb-12 px-4">
      <SEO title="Schreibtraining" description="Exam-style German writing with AI feedback." path="/schreiben" noindex />
      <div className="max-w-2xl mx-auto">
        <SectionHeading
          size="page"
          level={1}
          eyebrow="Schreibtraining"
          title="Der Brief, den die Prüfung von Ihnen will"
          lead="Schreiben Sie die Aufgabe unter echten Bedingungen – die KI bewertet nach den vier dokumentierten Kriterien: Aufgabe, Aufbau, Korrektheit, Wortschatz, mit konkreten Korrekturen."
        />

        {/* Exam picker */}
        <Reveal delay={180} className="mt-6">
          <label className="block sm:max-w-xs">
            <span className="block text-xs text-graphite mb-1">Prüfung</span>
            <select
              value={examKey}
              onChange={(e) => { setExamKey(e.target.value); setTaskKey(null); setResult(null); setLoadedFor(null); }}
              className={FIELD}
            >
              {EXAM_TRACKS.filter((t) => WRITING_TASKS.some((w) => w.examKey === t.key)).map((t) => (
                <option key={t.key} value={t.key}>{t.nameDe}</option>
              ))}
            </select>
          </label>
        </Reveal>

        {/* Task picker — the cards a learner chooses from, so they press */}
        {tasks.length > 0 && (
          <div className="mt-4" role="radiogroup" aria-label="Aufgabe">
            <span className="block text-xs text-graphite mb-2">Aufgabe</span>
            <div className="grid gap-3 sm:grid-cols-2">
              {tasks.map((t, i) => {
                const selected = activeTask?.taskKey === t.taskKey;
                return (
                  <Reveal key={t.taskKey} delay={80 * i}>
                    <Card
                      interactive
                      as="button"
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      edge={selected ? 'siegel' : 'paper'}
                      tone={selected ? 'wash' : 'paper'}
                      className={`w-full h-full p-4 text-left ${selected ? 'border-siegel' : ''}`}
                      onClick={() => { setTaskKey(t.taskKey); setResult(null); setLoadedFor(null); }}
                    >
                      <span className="block font-bold text-ink">{t.title}</span>
                      <span className="mt-1 block font-data text-[0.75rem] text-graphite">
                        {t.register} · {t.minWords}–{t.maxWords} Wörter
                      </span>
                    </Card>
                  </Reveal>
                );
              })}
            </div>
          </div>
        )}

        {activeTask && !result && revising && lastLetter !== undefined && (
          lastLetter ? (
            <Card className="mt-5 p-4" aria-label="Ihre letzte Korrektur">
              <p className="font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-graphite">
                Ihre letzte Korrektur · {new Date(lastLetter.created_at).toLocaleDateString('de-DE')} · {lastLetter.total_score}/{lastLetter.max_score}
              </p>
              {loadedFor === activeTask.taskKey ? (
                <p className="mt-2 text-sm leading-relaxed text-ink">
                  Ihr Brief steht unten im Textfeld. Arbeiten Sie die Korrekturen ein und lassen Sie ihn neu bewerten.
                </p>
              ) : (
                <p className="mt-2 text-sm leading-relaxed text-ink">
                  Im Textfeld steht nicht Ihr letzter Brief zu dieser Aufgabe.{' '}
                  <button
                    type="button"
                    onClick={() => { setText(lastLetter.submission_text); setLoadedFor(activeTask.taskKey); }}
                    className="font-bold text-siegel underline underline-offset-2 hover:text-siegel-deep"
                  >
                    Ihren letzten Brief laden
                  </button>
                </p>
              )}
              {Array.isArray(lastLetter.feedback?.corrections) && lastLetter.feedback.corrections.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {lastLetter.feedback.corrections.map((c, i) => (
                    <li key={i} className="text-sm leading-relaxed">
                      <span className="text-accent-himbeer-ink line-through">{c.original}</span>
                      {' → '}
                      <span className="text-accent-limette-ink font-bold">{c.corrected}</span>
                      {c.note && <span className="block text-graphite text-[0.8125rem] mt-0.5">{c.note}</span>}
                    </li>
                  ))}
                </ul>
              )}
              {Array.isArray(lastLetter.feedback?.improvements) && lastLetter.feedback.improvements.length > 0 && (
                <ul className="mt-3 space-y-1">
                  {lastLetter.feedback.improvements.map((line) => (
                    <li key={line} className="text-sm text-graphite">· {line}</li>
                  ))}
                </ul>
              )}
            </Card>
          ) : (
            <Card tone="sunk" className="mt-5 p-4 text-sm text-ink">
              Zu dieser Aufgabe gibt es noch keinen Entwurf. Schreiben Sie zuerst den Brief und lassen Sie ihn bewerten – überarbeitet wird danach.
            </Card>
          )
        )}

        {activeTask && !result && (
          <>
            <Card tone="sunk" className="mt-5 p-4">
              <p className="text-sm text-ink leading-relaxed">{activeTask.task}</p>
              <ul className="mt-2 space-y-1">
                {activeTask.leitpunkte.map((p) => (
                  <li key={p} className="text-sm text-graphite">· {p}</li>
                ))}
              </ul>
              <p className="mt-2 font-data text-[0.75rem] text-graphite">
                Register: {activeTask.register} · {activeTask.minWords}–{activeTask.maxWords} Wörter
              </p>
              {activeTask.pointsNote && (
                <p className="mt-2 text-sm text-graphite leading-relaxed">{activeTask.pointsNote}</p>
              )}
            </Card>

            <div className="mt-4">
              <textarea
                aria-label="Your text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={12}
                placeholder="Schreiben Sie Ihren Text hier …"
                className={`${FIELD} p-4 leading-relaxed`}
              />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <Chip tone={inRange ? 'limette' : 'quiet'} size="md" className="font-data tabular-nums">
                  {wordCount} Wörter
                </Chip>
                <div className="flex flex-wrap items-center justify-end gap-3">
                  {wordCount < minWords && (
                    <span id="submit-floor" className="text-xs text-graphite">
                      Mindestens {minWords} Wörter – dann können Sie den Text bewerten lassen.
                    </span>
                  )}
                  <Button
                    shimmer
                    onClick={submit}
                    disabled={submitting || wordCount < minWords}
                    aria-describedby={wordCount < minWords ? 'submit-floor' : undefined}
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <PenTool className="w-4 h-4" />}
                    {submitting ? 'Wird bewertet…' : 'Bewerten lassen'}
                  </Button>
                </div>
              </div>
            </div>
          </>
        )}

        {errorMsg && (
          <Card tone="himbeer" className="mt-4 flex items-start gap-2.5 border-accent-himbeer-ink/30 px-4 py-3 text-sm text-accent-himbeer-ink" role="alert">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{errorMsg}</span>
          </Card>
        )}
        {/* Only a failure that is ours (network, 5xx, failed evaluation) offers one click to tell us (OPS-006); a limit, an ended trial or invalid input does not. */}
        {errorMsg && errorOurs && (
          <p className="mt-2"><ReportProblemLink topic="technical" /></p>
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
                <p className="mt-3 text-sm text-graphite leading-relaxed">{result.feedback}</p>
                <p className="mt-3 font-data text-[0.75rem] text-graphite">
                  Einschätzung nach Prüfungskriterien – keine offizielle Bewertung und keine Vorhersage Ihres Ergebnisses.
                </p>
                {result.saved === false && (
                  <p role="status" className="mt-3 rounded-clay border border-accent-aprikose/30 bg-accent-aprikose-wash px-3 py-2 text-sm text-accent-aprikose-ink">
                    Ihre Bewertung konnte nicht gespeichert werden — notieren Sie sich die Korrekturen.
                  </p>
                )}
              </Card>
            </Reveal>

            {/* The four criteria as reference rows with siegel progress */}
            <Reveal delay={90}>
              <Card className="overflow-hidden">
                {CRITERIA.map(([key, label]) => {
                  const score = result.scores?.[key];
                  const pct = typeof score === 'number' ? Math.max(0, Math.min(100, (score / CRITERION_MAX) * 100)) : 0;
                  return (
                    <div key={key} className="px-5 py-3.5 border-b border-rule last:border-b-0">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-sm font-bold text-ink">{label}</span>
                        <span className="font-data text-[0.8125rem] text-graphite">{score ?? '–'}/{CRITERION_MAX}</span>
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
                        <span className="text-graphite">{p}</span>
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
                      <p className="text-sm font-bold text-ink mb-2">Das gelingt Ihnen</p>
                      <ul className="space-y-1">
                        {result.strengths.map((line) => <li key={line} className="text-sm text-graphite">· {line}</li>)}
                      </ul>
                    </div>
                  )}
                  {Array.isArray(result.improvements) && result.improvements.length > 0 && (
                    <div>
                      <p className="text-sm font-bold text-ink mb-2">Daran arbeiten Sie als Nächstes</p>
                      <ul className="space-y-1">
                        {result.improvements.map((line) => <li key={line} className="text-sm text-graphite">· {line}</li>)}
                      </ul>
                    </div>
                  )}
                </Card>
              </Reveal>
            )}

            {Array.isArray(result.corrections) && result.corrections.length > 0 && (
              <Reveal delay={180}>
                <Card className="p-5">
                  <p className="text-sm font-bold text-ink mb-3">Korrekturen</p>
                  <ul className="space-y-3">
                    {result.corrections.map((c, i) => (
                      <li key={i} className="text-sm leading-relaxed">
                        <span className="text-accent-himbeer-ink line-through">{c.original}</span>
                        {' → '}
                        <span className="text-accent-limette-ink font-bold">{c.corrected}</span>
                        {c.note && <span className="block text-graphite text-[0.8125rem] mt-0.5">{c.note}</span>}
                      </li>
                    ))}
                  </ul>
                </Card>
              </Reveal>
            )}

            <Reveal delay={270}>
              <CompletionMoment
                headline="Text bewertet!"
                detail={(
                  <span className="font-data text-[0.8125rem]">
                    {`Noch ${Math.max(0, (result.limit ?? 0) - (result.used ?? 0))} Bewertung(en) in Ihrem Kontingent.`}
                  </span>
                )}
                nextLabel={tasks.length > 1 ? 'Nächste Aufgabe schreiben' : 'Diese Aufgabe noch einmal schreiben'}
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
            <p className="flex items-center gap-2 font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-graphite">
              <Sparkles className="w-3.5 h-3.5" /> Ihre letzten Texte
            </p>
            <ul className="mt-3 space-y-2">
              {history.map((h) => (
                <Card as="li" key={h.id} className="flex items-center justify-between px-4 py-3 text-sm">
                  <span className="text-graphite">
                    {new Date(h.created_at).toLocaleDateString('de-DE')} · {h.task_key}
                  </span>
                  <span className="font-data font-bold text-ink">{h.total_score}/{h.max_score}</span>
                </Card>
              ))}
            </ul>
          </Reveal>
        )}

        <p className="mt-10 font-data text-[0.75rem] leading-relaxed text-graphite">
          {MOCK_DISCLAIMER_DE}
        </p>
      </div>
    </div>
  );
};

export default SchreibenPage;
