import { FeedbackArabicHelp } from './ArabicHelp.jsx';
import UmlautKeys from './UmlautKeys.jsx';
import Filled from './Filled.jsx';
import CommandHelp from './CommandHelp.jsx';
import { guidedFeedback, feedbackReason, tipFor } from '../../lib/lesson/guidedFeedback.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Eye, X } from 'lucide-react';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import ExplainAnswer from './ExplainAnswer.jsx';
import FeedbackSheet from './FeedbackSheet.jsx';
import { partEyebrow, t, useLessonLang } from '../../lib/lesson/strings.js';
import { checkAnswer, tagError, RESULT, checkOptionsFor } from '../../lib/lesson/check.js';
import { isTypedItem } from '../../lib/lesson/buildLesson.js';

/**
 * Shown when the only thing wrong with an answer is its capitalisation — in
 * the chrome language (Sie register in Deutsch-Modus).
 */
export const caseHint = (lang) => t('practice.caseHint', lang);

/**
 * One controlled-practice item, one screen (standard §3 stage 4).
 *
 * Renders the four pool types: fill_blank typed, fill_blank with option chips,
 * multiple_choice, sentence_building (typed) and error_correction (typed).
 * Checking goes through the shared `checkAnswer` with every option derived from
 * the item by `checkOptionsFor()` — on a conjugation or article topic a
 * one-letter slip IS the grammar, so the typo allowance is off; capitalisation
 * is the answer on the polite `Ihr` items; a dictation folds separators.
 *
 * `onResult(item, { result, correct, errorTag })` fires ONCE per item, on the
 * first submit: that is the response the accuracy figure counts.
 *
 * After a miss, "Erklär mir das" mounts <ExplainAnswer>, which calls
 * netlify/functions/explain-answer. `level` and `lektionId` are optional and only
 * label the attempt row the function writes — pass them from the player when
 * available; the function falls back to the level default.
 *
 * `eyebrowKey` names the stage this item is shown in: 'stage.practice.eyebrow'
 * by default, 'stage.requeue.eyebrow' when the player re-asks the misses after
 * the writing step — the requeue used to reuse "Step 4 · Practice" after
 * "Step 6 · Writing", which read as the lesson going backwards. `part` (the
 * stage's part, from the player) goes in front of it: „Part 3 of 3 · Try again“.
 *
 * `visitor` (nobody signed in): the feedback says what an AI explanation needs instead of offering a button for it.
 *
 * `allowReveal` (after-evaluation gap #3) gates a secondary "Show answer"
 * control, shown only in the requeue stage (the player passes it there; the
 * first-pass practice stage keeps today's guess-only behaviour, on purpose —
 * a reveal on the FIRST look would let a learner skip ever trying). Revealing
 * shows <FeedbackSheet> in a neutral "revealed" tone (never the WRONG red —
 * this is the learner asking to be shown, not a graded miss to feel bad
 * about), disables the input, and fires `onResult` exactly once with
 * `{ result: RESULT.WRONG, correct: false, errorTag, revealed: true }` — a
 * reveal is not evidence of knowing the answer, so it must never count toward
 * gold (mastery.js: first-attempt correctness only) and the requeue never
 * re-queues it (requeue.js runs once per stage, from the ORIGINAL misses; a
 * revealed item is not re-collected into `misses` after the requeue stage,
 * so it simply ends there).
 */
export default function PracticeItem({ item, index, total, onResult, onNext, level, lektionId, eyebrowKey = 'stage.practice.eyebrow', part = null, allowReveal = false, hintFirst = false, visitor = false }) {
  const [lang] = useLessonLang();
  const [value, setValue] = useState('');
  const [picked, setPicked] = useState(null);
  const [state, setState] = useState(null);
  const [retried, setRetried] = useState(false);
  const recorded = useRef(false);
  const [explain, setExplain] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    setValue(''); setRetried(false); recorded.current = false; setPicked(null); setState(null); setExplain(false);
    if (inputRef.current) inputRef.current.focus();
  }, [item.id]);

  const chips = useMemo(() => (item.options && item.options.length ? item.options : null), [item]);
  const typed = isTypedItem(item);
  // Every check option comes from the ITEM (checkOptionsFor: strict, caseSensitive,
  // dictation, spelling), never from this call site — that is what keeps the
  // lesson, the checkpoint and the review grading one grader (REVIEW #6 BLOCKER 3).
  const checkOpts = useMemo(() => checkOptionsFor(item), [item]);
  const tip = !hintFirst && !state ? tipFor(item.hint, lang) : null;
  const answer = typed ? value : picked;
  const arrival = lektionId === 'a1.1-l01';
  const canSubmit = String(answer || '').trim().length > 0;

  const submit = () => {
    if (!canSubmit || state) return;
    const accepted = item.accepted && item.accepted.length ? item.accepted : [item.answer];
    const { result, expected, reason } = checkAnswer(answer, accepted, checkOpts);
    const correct = result !== RESULT.WRONG;
    const feedback = { result, reason, expected: expected || item.answer, hint: reason === 'case' ? caseHint(lang) : reason === 'number-form' ? t('practice.numberFormHint', lang) : null };
    setState(hintFirst ? guidedFeedback(item, feedback, retried, lang) : feedback);
    if (!recorded.current) onResult(item, {
      result,
      correct,
      errorTag: correct ? null : tagError(item, answer, item.answer),
    });
    recorded.current = true;
  };

  const reveal = () => {
    if (state) return;
    setState({
      result: RESULT.WRONG,
      expected: item.answer,
      hint: null,
      revealed: true,
    });
    if (!recorded.current) onResult(item, {
      result: RESULT.WRONG,
      correct: false,
      errorTag: tagError(item, answer, item.answer),
      revealed: true,
    });
    recorded.current = true;
  };

  const arabic = typeof window !== 'undefined' && window.dmReviewLanguage === 'ar';
  const canRetryTypo = (state?.result === RESULT.TYPO || state?.hintOnly) && !retried;
  const retryTypo = () => { setRetried(true); setState(null); setExplain(false); };
  useEffect(() => {
    if (retried && !state) inputRef.current?.focus();
  }, [retried, state]);

  return (
    <div className={state ? 'pb-36 sm:pb-0' : ''}>
      {!arrival && <CommandHelp stage={{ kind: 'practice', items: [item] }} />}
      <FeedbackArabicHelp keys={state?.reason === 'number-form' ? ['practice.numberFormHint'] : []} />
      <h2 className="font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-siegel-deep">
        {partEyebrow(part, t(eyebrowKey, lang, { n: index + 1, total }), lang)}
      </h2>
      <Card className="mt-4 p-5 sm:p-6">
        <p id={`question-${item.id}`} className="font-display text-[1.25rem] font-semibold leading-snug text-ink sm:text-[1.375rem]" lang="de">{item.questionDe}</p>
        {arabic && item.questionEn && state && !canRetryTypo && <details className="dm-translation" key={item.id}><summary>عرض الترجمة</summary><p>{item.questionEn}</p></details>}
        {!arabic && lang !== 'de' && item.questionEn && <p className="mt-1.5 text-[0.875rem] leading-snug text-graphite">{item.questionEn}</p>}

        {chips ? (
          // Full-width, stacked options on mobile (one thumb-width tap target
          // each); min 44px tall either way. Selected state is never colour
          // alone — the check icon carries it too.
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            {chips.map((opt) => {
              const on = picked === opt;
              // A wrong choice never carries the check mark; a revealed item says nothing about the choice.
              const Mark = state?.result === RESULT.WRONG ? X : Check;
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={!!state}
                  onClick={() => setPicked(opt)}
                  aria-pressed={on}
                  className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-clay border px-4 py-2.5 text-left text-[0.9375rem] font-bold transition-all duration-100 ease-snap disabled:opacity-70 motion-reduce:transition-none sm:w-auto ${
                    on ? 'border-siegel bg-siegel text-white shadow-raise-siegel' : 'border-rule bg-white text-ink shadow-raise hover:border-siegel active:translate-y-1 active:shadow-none'
                  }`}
                >
                  <span translate={arabic ? "no" : undefined}>{opt}</span>
                  {on && !state?.revealed && <Mark className="h-4 w-4 shrink-0" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="mt-5">
            <label htmlFor={`answer-${item.id}`} className="font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-graphite">
              {t('practice.yourAnswer', lang)}
            </label>
            <input
              id={`answer-${item.id}`}
              aria-describedby={[`question-${item.id}`, tip ? `hint-${item.id}` : null].filter(Boolean).join(' ')}
              ref={inputRef}
              type="text"
              value={value}
              disabled={!!state}
              dir={arrival ? 'ltr' : undefined}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }}
              className="mt-2 w-full rounded-clay border border-rule bg-white px-4 py-3 text-[1.0625rem] text-ink outline-none focus:border-siegel disabled:bg-paper-sunk"
              placeholder={['sentence_building', 'error_correction'].includes(item.type) ? t('practice.wholeSentence', lang) : '…'}
            />
            <UmlautKeys forId={`answer-${item.id}`} value={value} onChange={setValue} disabled={!!state} />
            {tip && <p id={`hint-${item.id}`} className="mt-2 text-[0.8125rem] text-graphite"><Filled line="practice.tip" blank="hint" lang={lang}>{tip}</Filled></p>}
          </div>
        )}

        {explain && (
          <ExplainAnswer
            item={item}
            expected={state && state.expected}
            userAnswer={answer}
            level={level}
            lektionId={lektionId}
            lang={lang}
          />
        )}
      </Card>

      {!state && (
        <div className="dm-action-row mt-6 flex flex-wrap items-center justify-end gap-3">
          {allowReveal && (
            <button
              type="button"
              onClick={reveal}
              className="flex min-h-11 items-center gap-1.5 rounded-pill border border-rule bg-white px-4 py-2.5 text-[0.875rem] font-bold text-graphite transition-colors duration-100 ease-snap hover:border-siegel hover:text-ink motion-reduce:transition-none"
            >
              <Eye className="h-4 w-4 shrink-0" aria-hidden="true" /> {t('action.showAnswer', lang)}
            </button>
          )}
          <Button onClick={submit} size="lg" disabled={!canSubmit} className="w-full sm:w-auto">{t('action.check', lang)}</Button>
        </div>
      )}

      {arrival && !state && <CommandHelp stage={{ kind: 'practice', items: [item] }} />}
      <FeedbackSheet
        arrival={arrival}
        hintOnly={state?.hintOnly}
        showAnswer={state?.showAnswer}
        result={state && state.result}
        expected={state && state.expected}
        hint={state && state.hint}
        hintAr={state && state.hintAr}
        revealed={!!(state && state.revealed)}
        explanation={hintFirst && state ? feedbackReason(item, lang) : state && state.result !== RESULT.CORRECT ? (lang !== 'de' && item.explanationEn ? item.explanationEn : item.explanationDe) : null}
        otherExplanation={state && state.result !== RESULT.CORRECT ? (lang !== 'de' && item.explanationEn ? item.explanationDe : item.explanationEn) : null}
        onExplain={state && state.result !== RESULT.CORRECT && !visitor ? () => setExplain(true) : null}
        explainNote={state && state.result !== RESULT.CORRECT && visitor ? <ExplainAnswer visitor item={item} level={level} lektionId={lektionId} lang={lang} /> : null}
        primaryLabel={canRetryTypo ? t('action.again', lang) : undefined}
        onContinue={canRetryTypo ? retryTypo : onNext}
      />
    </div>
  );
}
