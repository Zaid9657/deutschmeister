import { useEffect, useRef, useState } from 'react';
import { Check, X, Loader2, CheckCircle, XCircle, PenTool, Sparkles } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { getAuthHeaders } from '../../utils/supabase';
import { MAX_WRITING_POINTS } from '../../data/writingTasks';
import { scoreWriting, countWords, formularText } from '../../lib/lesson/writing.js';
import { westernDigits } from '../../lib/lesson/digits.js';
import { WritingArabicHelp, FeedbackArabicHelp } from './ArabicHelp.jsx';
import FreeAccountNote from './FreeAccountNote.jsx';
import UmlautKeys from './UmlautKeys.jsx';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import { t, useLessonLang } from '../../lib/lesson/strings.js';
import { safeGetJSON, safeRemove, safeSetJSON } from '../../utils/safeStorage.js';

/**
 * The graded writing exercise, reusable by any stage that has a task.
 *
 *   <GradedWriting task={{ examKey, taskKey, kind, taskDe, fields, leitpunkte,
 *                          minWords, maxWords, sample }}
 *                  lektionId
 *                  onResult={(r) => …} />
 *
 * r = { scored, pct, total, max, leitpunktCheck, feedback, corrections,
 *       usedFallback, limitReached }
 *
 * WHAT IT PROMISES, AND WHAT IT DOES NOT. A signed-in learner's text goes to
 * netlify/functions/evaluate-writing (identity from the JWT, the prompt looked
 * up server-side by examKey + taskKey — the text below is never sent as
 * instructions) and comes back graded on the four criteria. When that is not
 * available — signed out, over the allowance, offline, a 500 — the screen falls
 * back to the MECHANICAL checklist of src/lib/lesson/writing.js and says so in
 * those words. It never lets a form check look like a correction: an unchecked
 * promise of feedback is exactly what FernUSG forbids.
 */

const CRITERIA = ['task', 'structure', 'accuracy', 'vocabulary']; // labelled by `writing.criteria.<key>`
const CRITERION_MAX = MAX_WRITING_POINTS / CRITERIA.length;
const FIELD_LABEL = 'font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-graphite';

/**
 * What an `ai` row says, by the mode the checklist is in. The course standard (§Writing, 2026-09-14)
 * describes ONE checklist with two moments: BEFORE submission it stands live under the text — one
 * row per Leitpunkt, decided by form where the Leitpunkt has a shape, and „prüft die KI“ where it
 * asks for a meaning („Warum Sie schreiben“, the Auftrag) — and AFTER a submission WITHOUT the KI it
 * is the fallback that replaces the grade. DaF review #22, Minor 38: round 22 rendered it only after
 * submission, so the standard described a screen that did not exist. The two labels differ on
 * purpose: live, the row names who will decide it; in the fallback the KI did not run, and a row
 * that said it was checking would promise a check that is not running (review #21, Minor 33).
 *
 * The German table is the Deutsch-Modus copy and the one tests/writing-course.test.mjs pins by
 * its literals; the English twin is the default chrome (docs/language-strategy.md). They live
 * here rather than in the lesson string table because the three labels are one decision.
 */
const AI_ROW_LABEL = {
  live: 'prüft die KI',
  liveSignedOut: 'prüft die KI — nach der Anmeldung',
  fallback: 'ohne KI-Bewertung nicht prüfbar',
};
const AI_ROW_LABEL_EN = {
  live: 'the AI checks this',
  liveSignedOut: 'the AI checks this — after you sign in',
  fallback: 'cannot be checked without the AI assessment',
};

/**
 * A row's name in the chrome language. The three form rows are chrome (their German is writing.js's, which
 * tests pin); a Leitpunkt or a form field is the German task itself and stays German in both.
 */
const rowLabel = (c, lang) => {
  if (c.key === 'length') return t('writing.row.length', lang, { range: c.label.replace(/\s.*$/, '') });
  return c.key === 'anrede' || c.key === 'gruss' ? t(`writing.row.${c.key}`, lang) : c.label;
};

/** Of the rows, the three named by the site; every other name is German and is not to be translated (Arabic pages). */
const CHROME_ROWS = ['length', 'anrede', 'gruss'];

/** The Formcheck rows — live under the text, or as the fallback card after a submission without the KI. */
function Checklist({ checks, mode, signedIn, lang }) {
  const aiLabelDe = mode === 'fallback' ? AI_ROW_LABEL.fallback : (signedIn ? AI_ROW_LABEL.live : AI_ROW_LABEL.liveSignedOut);
  const aiLabelEn = mode === 'fallback' ? AI_ROW_LABEL_EN.fallback : (signedIn ? AI_ROW_LABEL_EN.live : AI_ROW_LABEL_EN.liveSignedOut);
  const aiLabel = lang === 'de' ? aiLabelDe : aiLabelEn;
  return (
    <ul className="mt-3 space-y-2">
      {checks.map((c) => {
        // `ai` rows are UNDECIDABLE by form — either because every token of the Leitpunkt is a
        // function word („Warum Sie schreiben“), or because the Leitpunkt asks for an INTENTION
        // that has no form („Was die Gäste mitbringen sollen“: a description and an instruction
        // share one shape, and only a reading tells them apart — see QUESTION_SHAPES in
        // src/lib/lesson/writing.js, 2026-09-14). They are shown and named, never ticked and
        // never crossed. A row the Formcheck cannot decide used to be dropped from the list, and
        // the task then showed three Leitpunkte while the checklist showed two (DaF review #13,
        // MAJOR 1). The label says what the row is, in the mode it is in — see AI_ROW_LABEL.
        if (c.ai) {
          return (
            <li key={c.key} className="flex items-start gap-2 text-[0.9375rem]">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-graphite" aria-hidden="true" />
              <span className="text-graphite"><span lang="de">{c.label}</span> — {aiLabel}</span>
            </li>
          );
        }
        return (
          <li key={c.key} className="flex items-start gap-2 text-[0.9375rem]">
            {c.ok ? (
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-siegel" aria-hidden="true" />
            ) : (
              <X className="mt-0.5 h-4 w-4 shrink-0 text-accent-himbeer" aria-hidden="true" />
            )}
            <span className={c.ok ? 'text-ink' : 'text-graphite'}>
              <span lang={CHROME_ROWS.includes(c.key) ? undefined : 'de'}>{rowLabel(c, lang)}</span> — {t(c.ok ? 'writing.done' : 'writing.missing', lang)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

// A draft survives a reload or a closed tab for 7 days, per learner and task, and is dropped on
// submit (Codex score review, 2026-10-08: the text lived in component state only).
const DRAFT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const draftKey = (userId, taskKey, lektionId) => `dm_writing_draft:${userId || 'guest'}:${taskKey || ''}:${lektionId || ''}`;
const readDraft = (key) => {
  const d = safeGetJSON(key, null);
  return d && typeof d === 'object' && Date.now() - Number(d.savedAt) < DRAFT_MAX_AGE_MS ? d : null;
};

// AN ASSESSED LESSON TEXT STAYS (cross-check 2026-10-25, AI-15). After the AI assessment a reload or
// a step Back used to come back to an empty editor with Next disabled — and the retyped text spent
// the task's one free improved version. With `keepAssessed` (the lesson's WritingStage) the text and
// its assessment are kept beside the draft — which is still dropped on submit — and come back with
// the assessment shown and reported upward, without a second evaluate-writing request, until the
// learner moves on (WritingStage's Next) or opens the improved-version editor. A checkpoint keeps
// none: each attempt there is a new one. A guest's form check is kept too (2026-11-25: a refresh after
// Submit emptied the guest's text and closed Next): no AI runs for a guest, so nothing better can
// follow. A signed-in form-check fallback is not kept: its text stays as the draft instead, ready to
// hand in for a real assessment.
const assessedKeyOf = (key) => key.replace(/^dm_writing_draft:/, 'dm_writing_assessed:');
const keepsOutcome = (key, outcome) => outcome?.scored === true
  || (outcome?.usedFallback === true && key.startsWith('dm_writing_draft:guest:'));
const readAssessed = (key) => {
  const d = safeGetJSON(assessedKeyOf(key), null);
  return d && typeof d === 'object' && keepsOutcome(key, d.outcome)
    && Date.now() - Number(d.savedAt) < DRAFT_MAX_AGE_MS ? d : null;
};

/** Drop a lesson's kept assessment and draft — the learner has moved on past the writing stage. */
export function forgetAssessedWriting(userId, taskKey, lektionId) {
  const key = draftKey(userId, taskKey, lektionId);
  safeRemove(assessedKeyOf(key));
  safeRemove(key);
}

// The feedback reached the screen but not the learner's record (evaluate-writing answered
// saved:false after retrying the write): said plainly, so it is not taken for a normal save.
const NOT_SAVED = {
  de: 'Ihre Bewertung konnte nicht gespeichert werden — notieren Sie sich die Korrekturen.',
  en: 'Your assessment could not be saved — please note down the corrections.',
};

export default function GradedWriting({ task, lektionId = null, place = lektionId, onResult, onPending, allowRevision = false, keepAssessed = false }) {
  const { user, loading: authLoading } = useAuth();
  const [lang] = useLessonLang();
  const isFormular = task?.kind === 'formular';
  const points = (isFormular ? task?.fields : task?.leitpunkte) || [];

  const key = draftKey(user?.id, task?.taskKey, lektionId);
  const [restored] = useState(() => (keepAssessed ? readAssessed(key) : null));
  const [text, setText] = useState(() => readDraft(key)?.text || '');
  const [fields, setFields] = useState(() => restored?.fields || readDraft(key)?.fields || {});
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState(() => restored?.outcome || null); // the r object, once submitted
  const [note, setNote] = useState(() => restored?.note || null); // honest one-liner about the fallback
  // One improved version after feedback, in a lesson only (Wave 1 writing loop): the server counts
  // it against no other task (evaluate-writing courseSubmissionAllowed). A checkpoint never offers it.

  // A kept assessment comes back as the learner left it: the text in the (locked) editor, the result
  // reported upward once — the stage opens Next, the recap counts it. No grading request is made.
  const onResultRef = useRef(onResult);
  useEffect(() => { onResultRef.current = onResult; });
  useEffect(() => {
    if (!restored) return;
    setText(restored.text || '');
    onResultRef.current?.(restored.outcome);
  }, [restored]);

  // The account resolves after the first render: then take that learner's kept assessment or draft,
  // if nothing is typed.
  const loadedKey = useRef(key);
  useEffect(() => {
    if (loadedKey.current === key) return;
    loadedKey.current = key;
    const kept = keepAssessed && !outcome ? readAssessed(key) : null;
    if (kept) {
      setText(kept.text || '');
      setFields(kept.fields || {});
      setOutcome(kept.outcome);
      setNote(kept.note || null);
      onResultRef.current?.(kept.outcome);
      return;
    }
    const d = readDraft(key);
    if (!d) return;
    setText((prev) => prev || d.text || '');
    setFields((prev) => (Object.keys(prev).length ? prev : d.fields || {}));
  }, [key, keepAssessed, outcome]);
  useEffect(() => {
    if (outcome) return;
    const empty = !text.trim() && !Object.values(fields).some((v) => String(v ?? '').trim());
    if (empty) safeRemove(key);
    else safeSetJSON(key, { text, fields, savedAt: Date.now() });
  }, [key, text, fields, outcome]);

  const value = isFormular ? fields : text;
  const check = scoreWriting(task, value);
  const count = countWords(text);
  const min = Number(task?.minWords) || 0;
  const max = Number(task?.maxWords) || 0;
  const inRange = count >= min && (!max || count <= max);
  const submission = isFormular ? formularText(task?.fields, fields) : westernDigits(text);
  // A Formular is handed in with EVERY field filled (DaF review #18, MAJOR 2): the button used to
  // open as soon as one field had a character. `filled` is a letter or a digit — see scoreWriting.
  const canSubmit = isFormular ? check.checks.length > 0 && check.checks.every((c) => c.filled) : !!text.trim();

  /** The checklist result, used on its own whenever the AI is unavailable. */
  const mechanicalResult = (extra) => ({
    scored: false,
    pct: null,
    total: null,
    max: MAX_WRITING_POINTS,
    leitpunktCheck: points.map((p) => {
      const c = check.checks.find((x) => x.label === p);
      return !!c?.ok;
    }),
    feedback: null,
    corrections: [],
    usedFallback: true,
    limitReached: false,
    ...extra,
  });

  const finish = (r, noteText) => {
    safeRemove(key);
    // A lesson keeps its handed-in text until the learner moves on (see readAssessed): with its result,
    // or, after a signed-in fallback, as a draft again.
    if (keepAssessed && keepsOutcome(key, r)) {
      safeSetJSON(assessedKeyOf(key), { text, fields, outcome: r, note: noteText || null, savedAt: Date.now() });
    } else if (keepAssessed) {
      safeSetJSON(key, { text, fields, savedAt: Date.now() });
    }
    setOutcome(r);
    setNote(noteText || null);
    if (typeof onResult === 'function') onResult(r);
  };

  /**
   * What the learner is told when the grader refuses. An exhausted allowance is
   * NOT a network hiccup and must not read like one: the 429 says so in its own
   * sentence, and the course scope says it is the COURSE's allowance that ran
   * out (evaluate-writing bills course tasks against their own lifetime budget,
   * so "Ihr Kontingent an KI-Bewertungen" would name the wrong one). The
   * FernUSG half is unchanged — the checklist below still says, in those words,
   * that it only checks the form and does not correct the learner's German.
   */
  const remainingLine = (data) => {
    if (typeof data?.limit !== 'number') return t('writing.fallbackPlain', lang);
    const left = Math.max(0, data.limit - (data.used ?? 0));
    if (left > 0) return t('writing.fallbackLeft', lang, { left });
    return t(data?.scope === 'course' ? 'writing.courseQuotaUsed' : 'writing.quotaUsed', lang);
  };

  const submit = async () => {
    if (busy || !canSubmit) return;
    if (!user) {
      finish(mechanicalResult());
      return;
    }
    setBusy(true);
    onPending?.(true);
    try {
      const res = await fetch('/.netlify/functions/evaluate-writing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(await getAuthHeaders()) },
        body: JSON.stringify({ exam_key: task.examKey, task_key: task.taskKey, text: submission, feedback_lang: lang }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.evaluation_failed) {
        const limitReached = res.status === 429 || data.error === 'limit_reached';
        finish(
          mechanicalResult({ limitReached }),
          limitReached || data.error === 'subscription_required'
            ? remainingLine(data)
            : t('writing.unreachable', lang),
        );
        return;
      }
      const total = Number(data.total_score) || 0;
      finish({
        scored: true,
        pct: Math.max(0, Math.min(1, total / MAX_WRITING_POINTS)),
        total,
        max: data.max_score || MAX_WRITING_POINTS,
        leitpunktCheck: Array.isArray(data.leitpunkt_check)
          ? points.map((_, i) => !!data.leitpunkt_check[i])
          : points.map(() => false),
        feedback: data.feedback || null,
        corrections: Array.isArray(data.corrections) ? data.corrections : [],
        usedFallback: false,
        limitReached: false,
        // The server says whether another text of this task is still free (a re-run of the Lektion
        // may already have used the improved version) — never this component's own memory.
        canRevise: data.can_revise === true,
        scores: data.scores || null,
        lektionId,
        remaining: typeof data.limit === 'number' ? Math.max(0, data.limit - (data.used ?? 0)) : null,
        // false: the feedback is on screen but not in the learner's record (see NOT_SAVED).
        saved: data.saved !== false,
      });
    } catch (e) {
      console.error('[GradedWriting] evaluate-writing call failed:', e);
      finish(mechanicalResult(), t('writing.offline', lang));
    } finally {
      setBusy(false);
      onPending?.(false);
    }
  };

  const done = !!outcome;

  return (
    <div>
      <Card className="p-5">
        <WritingArabicHelp task={task} />
        {isFormular ? (
          <div className="space-y-3">
            {(task?.fields || []).map((field) => (
              <div key={field}>
                <label htmlFor={`f-${field}`} className={FIELD_LABEL}><span lang="de">{field}</span></label>
                <input
                  id={`f-${field}`}
                  type="text"
                  value={fields[field] || ''}
                  disabled={done}
                  onChange={(e) => setFields((prev) => ({ ...prev, [field]: e.target.value }))}
                  className="mt-1.5 w-full rounded-clay border border-rule bg-white px-4 py-2.5 text-[1rem] text-ink outline-none focus:border-siegel disabled:bg-paper-sunk"
                />
              </div>
            ))}
          </div>
        ) : (
          <>
            {points.length > 0 && (
              <ul className="mb-4 space-y-1 rounded-clay bg-paper-sunk p-4">
                {points.map((lp) => (
                  <li key={lp} className="text-[0.9375rem] text-graphite">
                    <span aria-hidden="true" className="mr-2 text-siegel">›</span>{lp}
                  </li>
                ))}
              </ul>
            )}
            <label htmlFor="writing-text" className={FIELD_LABEL}>{t('writing.yourText', lang)}</label>
            {!done && task?.starters?.length > 0 && (
              <div className="mt-2">
                <p className="font-data text-[0.6875rem] uppercase tracking-[0.13em] text-graphite">{t('writing.starters', lang)}</p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {task.starters.map((s) => (
                    <button
                      key={s}
                      type="button"
                      lang="de"
                      onClick={() => setText((v) => `${v}${v && !/\s$/.test(v) ? ' ' : ''}${s.replace(/…\s*$/, '').trimEnd()} `)}
                      className="min-h-11 rounded-pill border border-rule bg-white px-3 py-1.5 text-[0.875rem] text-ink hover:border-siegel"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <textarea
              id="writing-text"
              rows={6}
              value={text}
              disabled={done}
              onChange={(e) => setText(e.target.value)}
              className="mt-2 w-full resize-y rounded-clay border border-rule bg-white px-4 py-3 text-[1rem] leading-relaxed text-ink outline-none focus:border-siegel disabled:bg-paper-sunk"
            />
            <UmlautKeys forId="writing-text" value={text} onChange={setText} disabled={done} hint={false} />
            <p className={`mt-2 font-data text-[0.75rem] ${inRange ? 'text-siegel-deep' : 'text-graphite'}`}>
              {count} {t(count === 1 ? 'writing.word' : 'writing.words', lang)} · {t('writing.target', lang, { min, max })}
            </p>
          </>
        )}

        {!done && check.checks.length > 0 && (
          <div className="mt-5">
            <p className={FIELD_LABEL}>{t('writing.checklist', lang)}</p>
            <Checklist checks={check.checks} mode="live" signedIn={!!user} lang={lang} />
            {/* Deutsch-Modus: „Formcheck: nur die Form (Länge, Punkte, Anrede und Gruß), noch keine
                Bewertung." — the FernUSG line tests/writing-course.test.mjs pins; the English
                twin says the same thing (writing.formcheckLive). A Formular has none of those four:
                its line names the per-field check scoreWriting really makes (`.formular`). */}
            <p className="mt-3 text-[0.8125rem] leading-relaxed text-graphite">
              {t(isFormular ? 'writing.formcheckLive.formular' : 'writing.formcheckLive', lang)}
            </p>
          </div>
        )}

        {!done && user && <p className="mt-3 text-sm text-graphite">
          {lang === 'de' ? 'KI-Feedback kann eine Korrektur verbrauchen. Der Formcheck ist kostenlos.'
            : 'AI feedback may use one writing evaluation. The form check is free.'}
        </p>}
        {!done && !user && !authLoading && <FreeAccountNote door="writing" lektionId={place} className="mt-4 border-t border-rule pt-4" />}
        {!done && (
          <div className={`${canSubmit ? 'dm-action-row ' : ''}mt-4 flex justify-end`}>
            <Button onClick={submit} disabled={busy || !canSubmit}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <PenTool className="h-4 w-4" aria-hidden="true" />}
              {t(busy ? 'action.submitting' : 'action.submit', lang)}
            </Button>
          </div>
        )}
      </Card>

      {done && outcome.scored && allowRevision && outcome.canRevise && (() => {
        // The one thing to fix first: a Leitpunkt the text leaves out (coverage caps the score), else
        // the first correction. The offer itself needs neither — correct German that misses a point
        // has no correction, and it is exactly the text that most needs a second version.
        const missing = points.find((_, i) => !outcome.leitpunktCheck[i]);
        const fix = outcome.corrections[0];
        return (
          <Card tone="wash" className="mt-4 p-5">
            {(missing || fix) && <p className={FIELD_LABEL}>{t('writing.firstFix', lang)}</p>}
            {missing ? (
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink">
                {t('writing.notCovered', lang)}: <span lang="de">{missing}</span>
              </p>
            ) : fix && (
              <>
                <p className="mt-2 text-[0.9375rem] leading-relaxed" lang="de">
                  <span className="text-accent-himbeer-ink line-through">{fix.original}</span>
                  {' → '}
                  <span className="font-bold text-accent-limette-ink">{fix.corrected}</span>
                </p>
                {fix.note && <p className="mt-1 text-[0.8125rem] text-graphite">{fix.note}</p>}
              </>
            )}
            <Button className="mt-4" variant="secondary" onClick={() => { safeRemove(assessedKeyOf(key)); setOutcome(null); setNote(null); }}>
              {t('writing.improve', lang)}
            </Button>
            <p className="mt-2 text-[0.8125rem] text-graphite">{t('writing.improveNote', lang)}</p>
          </Card>
        );
      })()}

      {done && outcome.scored && (
        <>
          <Card className="mt-4 p-5 text-center">
            <p className="font-display text-[2rem] font-semibold leading-none tabular-nums text-ink">
              {outcome.total}
              <span className="ml-1 font-display text-[1rem] text-graphite">/ {outcome.max}</span>
            </p>
            {outcome.feedback && (
              <p className="mt-3 text-[0.9375rem] leading-relaxed text-graphite">{outcome.feedback}</p>
            )}
            <p className="mt-3 font-data text-[0.75rem] leading-relaxed text-graphite">
              {t('writing.assessmentNote', lang)}
              {typeof outcome.remaining === 'number' && t('writing.remaining', lang, { n: outcome.remaining })}
            </p>
            {outcome.saved === false && (
              <p role="status" className="mt-3 rounded-clay border border-accent-aprikose/30 bg-accent-aprikose-wash px-3 py-2 text-[0.875rem] leading-relaxed text-accent-aprikose-ink">
                {lang === 'de' ? NOT_SAVED.de : NOT_SAVED.en}
              </p>
            )}
          </Card>

          <Card className="mt-4 overflow-hidden">
            {CRITERIA.map((key) => {
              const label = t(`writing.criteria.${key}`, lang);
              const score = outcome.scores?.[key];
              const pct = typeof score === 'number' ? Math.max(0, Math.min(100, (score / CRITERION_MAX) * 100)) : 0;
              return (
                <div key={key} className="border-b border-rule px-5 py-3.5 last:border-b-0">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-[0.9375rem] font-bold text-ink">{label}</span>
                    <span className="font-data text-[0.8125rem] tabular-nums text-graphite">{score ?? '–'}/{CRITERION_MAX}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-pill bg-paper-sunk">
                    <div className="h-full rounded-pill bg-siegel" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
            {points.length > 0 && (
              <ul className="space-y-1.5 bg-paper-sunk px-5 py-4">
                {points.map((p, i) => (
                  <li key={p} className="flex items-start gap-2 text-[0.9375rem]">
                    {outcome.leitpunktCheck[i]
                      ? <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-accent-limette-ink" aria-hidden="true" />
                      : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-accent-himbeer-ink" aria-hidden="true" />}
                    <span className="text-graphite">
                      <span className="sr-only">{t(outcome.leitpunktCheck[i] ? 'writing.covered' : 'writing.notCovered', lang)}: </span>
                      {p}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {outcome.corrections.length > 0 && (
            <Card className="mt-4 p-5">
              <p className={FIELD_LABEL}>{t('writing.corrections', lang)}</p>
              <ul className="mt-3 space-y-3">
                {outcome.corrections.map((c, i) => (
                  <li key={`${c.original}-${i}`} className="text-[0.9375rem] leading-relaxed">
                    <span className="text-accent-himbeer-ink line-through">{c.original}</span>
                    {' → '}
                    <span className="font-bold text-accent-limette-ink">{c.corrected}</span>
                    {c.note && <span className="mt-0.5 block text-[0.8125rem] text-graphite">{c.note}</span>}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </>
      )}

      {done && !outcome.scored && (
        <Card tone="sunk" className="mt-4 p-5">
          <p className={FIELD_LABEL}>{t('writing.checklist', lang)}</p>
          {/* The FALLBACK without the KI: the same rows as under the text, and an `ai` row now says
              the KI did not run rather than that it is checking (DaF review #21, Minor 33). */}
          <Checklist checks={check.checks} mode="fallback" signedIn={!!user} lang={lang} />
          <p className="mt-4 text-[0.8125rem] leading-relaxed text-graphite">
            {note || (user ? t('writing.fallbackPlain', lang) : '')} {t(isFormular ? 'writing.fallbackNote.formular' : 'writing.fallbackNote', lang)}
          </p>
          {!user && <FreeAccountNote door="writing" lektionId={place} className="mt-4 border-t border-rule pt-4" />}
          <Button className="mt-4" variant="secondary" onClick={() => { safeRemove(assessedKeyOf(key)); setOutcome(null); setNote(null); }}>
            {t('writing.editRetry', lang)}
          </Button>
          <FeedbackArabicHelp keys={['writing.editRetry']} />
        </Card>
      )}

      {done && task?.sample && (
        <Card className="mt-4 p-5">
          <p className={FIELD_LABEL}>{t('writing.sample', lang)}</p>
          <p className="mt-2 whitespace-pre-line text-[1rem] leading-relaxed text-ink" lang="de">{task.sample}</p>
        </Card>
      )}
    </div>
  );
}
