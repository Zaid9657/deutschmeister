import CommandHelp from './CommandHelp.jsx';
import { guidedFeedback, feedbackReason } from '../../lib/lesson/guidedFeedback.js';
import { useEffect, useRef, useState } from 'react';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import UmlautKeys from './UmlautKeys.jsx';
import FeedbackSheet from './FeedbackSheet.jsx';
import { checkAnswer, tagError, RESULT, checkOptionsFor } from '../../lib/lesson/check.js';
import { politeCaseItem } from '../../data/lessonPools/quality.js';
import PlayButton from './PlayButton.jsx';
import { partEyebrow, t, useLessonLang } from '../../lib/lesson/strings.js';

/**
 * The listening item of stage 4: a dialogue line is played, the learner types
 * it. Checked NON-strictly and in dictation mode — a dictation tests the ear, so
 * punishing a one-letter slip would tag a hearing success as a grammar failure,
 * and a dash or a digit grouping the learner cannot hear (Lektion 6 dictates a
 * phone number) may not decide the answer either. The German text appears with
 * the feedback, so the line is never audio-only.
 *
 * The clip is the recording when the manifest has it (key `line-<i>`, the same
 * key the dialogue screen uses — a dictation line IS a dialogue line) and
 * browser speech otherwise; the badge says which.
 */
export default function DictationItem({ line, lektionId, index, total, onResult, onNext, eyebrowKey = 'stage.dictation.eyebrow', part = null, hintFirst = false }) {
  const [value, setValue] = useState('');
  const [state, setState] = useState(null);
  const [retried, setRetried] = useState(false);
  const recorded = useRef(false);
  // The learner chose to READ the line (the audio failed, or they asked for the text): the answer
  // is still checked, but it is recorded as read, not heard — never as listening evidence.
  const [readInstead, setReadInstead] = useState(false);
  // Listening evidence is a playback that STARTED and did not break off (PlayButton's onHeard), not the
  // absence of a "read" click: an answer typed after the audio failed is not a dictation (Codex review).
  const [heard, setHeard] = useState(false);
  const ref = useRef(null);
  const id = lektionId || line.lektionId || null;
  const key = `line-${line.index}`;
  const [lang] = useLessonLang();

  useEffect(() => {
    setValue(''); setRetried(false); recorded.current = false; setState(null); setReadInstead(false); setHeard(false);
    if (ref.current) ref.current.focus();
  }, [line.index]);

  const itemId = `dictation-${line.index}`;
  // The item, not the call site, decides the check options (REVIEW #6 BLOCKER 3):
  // this one is built here rather than drawn from a pool, so it is built in full
  // and handed to checkOptionsFor, which reads `kind: 'dictation'` off it. The
  // polite capital is part of it like everywhere else the line is graded: the
  // ONE predicate the checkpoint's dictation of the same line reads (lineIsCaseTask),
  // so „Gut. Wie geht es ihnen?" is wrong here too (2026-10-25 review, X-043).
  const item = {
    id: itemId, topic: 'hoeren', kind: 'dictation', stage: 'dictation', type: 'dictation',
    lineIndex: line.index, answer: line.de, accepted: [line.de],
    caseSensitive: politeCaseItem({ answer: line.de, accepted: [line.de] }),
  };

  const submit = () => {
    if (!value.trim() || state) return;
    const { result, expected } = checkAnswer(value, item.accepted, checkOptionsFor(item));
    const correct = result !== RESULT.WRONG;
    setState(hintFirst ? guidedFeedback(item, { result, expected }, retried, lang) : { result, expected });
    if (!recorded.current) onResult(item, { result, correct, errorTag: correct ? null : tagError(item, value, line.de), listened: heard && !readInstead });
    recorded.current = true;
  };

  const canRetryTypo = (state?.result === RESULT.TYPO || state?.hintOnly) && !retried;
  const retryTypo = () => { setRetried(true); setState(null); };
  useEffect(() => {
    if (retried && !state) ref.current?.focus();
  }, [retried, state]);

  return (
    <div className={state ? 'pb-36 sm:pb-0' : ''}>
      <CommandHelp stage={{ kind: 'dictation' }} />
      <h2 className="font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-siegel-deep">
        {partEyebrow(part, t(eyebrowKey, lang, { n: index + 1, total }), lang)}
      </h2>
      <Card className="mt-4 p-5 sm:p-6">
        <p className="text-[0.9375rem] text-graphite">{t('dictation.lead', lang)}</p>
        <div className="mt-4">
          <PlayButton lektionId={id} audioKey={key} text={line.de} rate={0.85} onFallback={() => setReadInstead(true)} onHeard={setHeard} />
        </div>
        {readInstead && (
          <p className="mt-3 rounded-clay border border-rule bg-paper-sunk p-3 text-[0.9375rem]">
            <strong lang="de">{line.de}</strong>
            <span className="mt-1 block text-[0.8125rem] text-graphite">{t('audio.readInstead', lang)}</span>
          </p>
        )}

        <label htmlFor={itemId} className="mt-5 block font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-graphite">
          {t('dictation.whatDoYouHear', lang)}
        </label>
        <input
          id={itemId}
          ref={ref}
          type="text"
          value={value}
          disabled={!!state}
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }}
          className="mt-2 w-full rounded-clay border border-rule bg-white px-4 py-3 text-[1.0625rem] text-ink outline-none focus:border-siegel disabled:bg-paper-sunk"
        />
        <UmlautKeys forId={itemId} value={value} onChange={setValue} disabled={!!state} />

      </Card>

      {!state && (
        <div className="dm-action-row mt-6 flex justify-end">
          <Button onClick={submit} size="lg" disabled={!value.trim()} className="w-full sm:w-auto">{t('action.check', lang)}</Button>
        </div>
      )}

      <FeedbackSheet
        hintOnly={state?.hintOnly}
        showAnswer={state?.showAnswer}
        result={state && state.result}
        expected={state && state.expected}
        hint={state?.hint}
        explanation={hintFirst && state ? feedbackReason({ type: 'dictation', explanationDe: 'Die Lösung gibt die gehörte Zeile wieder.', explanationEn: 'The answer reproduces the line you heard.' }, lang) : state && lang !== 'de' ? line.en : null}
        primaryLabel={canRetryTypo ? t('action.again', lang) : undefined}
        onContinue={canRetryTypo ? retryTypo : onNext}
      />
    </div>
  );
}
