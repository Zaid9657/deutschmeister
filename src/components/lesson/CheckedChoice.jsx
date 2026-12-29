import { useState } from 'react';
import Button from '../ui/Button.jsx';
import Filled from './Filled.jsx';
import { checkAnswer, checkOptionsFor, RESULT } from '../../lib/lesson/check.js';
import { guidedFeedback, feedbackReason } from '../../lib/lesson/guidedFeedback.js';
import { t } from '../../lib/lesson/strings.js';

/** Scene, sound and reading share the same choice grader and optional repair turn. */
export default function CheckedChoice({ item, lang, onResult, onNext, hintFirst = false, translations = null, replay = null, locked: waits = false, lockedNote = null, startsHere = false, firstGreeting = false }) {
  const arabic = typeof window !== 'undefined' && window.dmReviewLanguage === 'ar';
  const [answer, setAnswer] = useState(null);
  const [verdict, setVerdict] = useState(null);
  const [retried, setRetried] = useState(false);
  // In German the options are German (`optionsDe`, the same order); what is graded is always the option's place.
  const shown = lang === 'de' && item.optionsDe?.length === item.options.length ? item.optionsDe : item.options;
  const label = (option) => shown[item.options.indexOf(option)] ?? option;
  const locked = waits && !verdict; // the question stands from the start; its answer waits for the sound (SoundStage)
  const check = () => {
    if (!answer || verdict || locked) return;
    const checked = checkAnswer(answer, item.accepted, checkOptionsFor(item));
    setVerdict(hintFirst ? guidedFeedback(item, checked, retried, lang) : checked);
    if (!retried) onResult(item, { result: checked.result, correct: checked.result !== RESULT.WRONG, errorTag: checked.result === RESULT.WRONG ? 'Wortschatz' : null });
  };
  const retry = () => { setRetried(true); setVerdict(null); setAnswer(null); };
  return (
    <div data-starts-here={startsHere || undefined}>
      <h2 id={`${item.id}-prompt`} className="font-display text-2xl font-semibold text-siegel">{arabic && item.promptDe ? <span lang="de">{item.promptDe}</span> : lang === 'de' ? item.promptDe : item.promptEn}</h2>
      {arabic && item.promptDe && item.promptEn && <p className="mt-2 text-graphite" data-question-meaning>{item.promptEn}</p>}
      {translations && verdict && !verdict.hintOnly && <details className="dm-translation"><summary>عرض ترجمة الحوار</summary>
        {translations.map(line => <div key={line.index}><p lang="de">{line.de}</p><p>{line.en}</p></div>)}
      </details>}
      {locked && lockedNote && <p className="mt-2 text-sm font-bold text-ink">{lockedNote}</p>}
      <fieldset aria-labelledby={`${item.id}-prompt`} className={`mt-4 space-y-3 ${locked ? 'opacity-60' : ''}`} disabled={!!verdict || locked}>
        {item.options.map((option) => (
          <label key={option} className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border p-4 text-sm ${replay && answer === option ? 'border-siegel bg-siegel-wash font-bold text-ink' : 'border-rule bg-white'}`}>
            <input type="radio" name={item.id} value={option} checked={answer === option} onChange={() => setAnswer(option)} className="h-4 w-4 accent-siegel" />
            <span lang={shown === item.options ? item.optionsLang : 'de'}>{label(option)}</span>
          </label>
        ))}
      </fieldset>
      {/* The answer and the button in one row: while the cookie question is open the row stays on the screen (index.css),
          and an answer above it would lie behind it. */}
      <div className="dm-action-row mt-5">
        <p role="status" className="font-semibold text-ink">
          {verdict && (verdict.hintOnly ? `${t('otter.retry', lang)} ${verdict.hint}`.trim() : <Filled line={`${item.feedbackKey || 'scene'}.${verdict.result === RESULT.WRONG ? 'correction' : 'correct'}`} blank="answer" lang={lang}>{label(item.answer)}</Filled>)}
        </p>
        {firstGreeting && verdict?.result === RESULT.CORRECT && !verdict.hintOnly && (
          <p className="mt-1 text-sm font-bold text-siegel-deep" translate="no">
            {arabic ? 'أحسنت! فهمت كيف تُعرّف آنا بنفسها. الآن جرّب باسمك.'
              : lang === 'de' ? 'Gut gemacht! Jetzt stellen Sie sich mit Ihrem Namen vor.'
                : 'You understood how Ana introduces herself. Now try it with your name.'}
          </p>
        )}
        {verdict && !verdict.hintOnly && <p className="mt-1 text-sm text-graphite">{arabic && item.pair
          ? <><span lang="de">{item.pair.de}</span> – <span>{item.pair.en}</span></>
          : <>{label(item.answer)} · {feedbackReason(item, lang)}</>}</p>}
        {replay && verdict?.hintOnly && <div className="mt-3">{replay}</div>}
        <Button className={`w-full ${verdict ? 'mt-3' : ''}`} disabled={!answer || locked} onClick={verdict?.hintOnly ? retry : verdict ? onNext : check}>{t(verdict?.hintOnly ? 'action.again' : verdict ? 'action.next' : 'action.check', lang)}</Button>
      </div>
    </div>
  );
}
