import { useEffect, useMemo, useState } from 'react';
import { Check, Circle } from 'lucide-react';
import Card from '../ui/Card.jsx';
import UmlautKeys from './UmlautKeys.jsx';
import OtterSays from '../illustrations/OtterSays.jsx';
import StageShell from './StageShell.jsx';
import ArabicHelp, { TaskArabicHelp, FeedbackArabicHelp } from './ArabicHelp.jsx';
import PlayButton from './PlayButton.jsx';
import ReadAloudLine from './ReadAloudLine.jsx';
import { useAuth } from '../../contexts/AuthContext';
import { useSubscription } from '../../contexts/SubscriptionContext';
import { shouldShowLessonEndOffer } from '../../lib/course/lessonEndOffer.js';
import { uiLanguage } from '../../lib/uiLanguage.js';
import { checkSpeakingSupport } from '../speaking/mediaSupport.js';
import { RESULT } from '../../lib/lesson/check.js';
import { checkResultArabic } from '../../lib/lesson/arabicHelp.js';
import { beyondStart, BEYOND, canDoShown, capitalsOnly, checkTurns, chosenWord, faultHintKey, modelAnswer, ownAnswer, partsToRepeat, spokenShown, spokenTarget, typedResult, uncheckedWords, writtenOnly } from '../../lib/lesson/finalCheck.js';
import { shownLines } from '../../lib/course/canDo.js';
import { t, useLessonLang } from '../../lib/lesson/strings.js';

const SPOKEN_TRIES = 2;

/** One turn: the partner's line (the check's `partner`), the task, then a spoken or typed answer with one more try. */
function CheckTurn({ turn, n, total, part, lektion, partner, opening, openingEn, canSpeak, onBack, onOutcome }) {
  const [lang] = useLessonLang();
  const de = lang === 'de';
  const [mode, setMode] = useState(canSpeak && !writtenOnly(turn) ? 'speak' : 'type');
  const [value, setValue] = useState('');
  const [tries, setTries] = useState(0);
  const [outcome, setOutcome] = useState(null); // 'shown' | 'practised' | 'missed' | 'unverified'
  const [retry, setRetry] = useState(null); // null | 'typo' | 'retry'
  const [showLetters, setShowLetters] = useState(false);
  const [heard, setHeard] = useState(false);
  const listening = Boolean(turn.listen || turn.spell);
  const assisted = showLetters || (listening && !heard);
  // What the learner answered (typed, or the transcript), so a later turn can follow their choice.
  const [answer, setAnswer] = useState('');
  // A right answer with a word neither course teaches: the sentence was checked, the word was not (`uncheckedWords`).
  const [unchecked, setUnchecked] = useState([]);
  // The fault the check names in a wrong answer, as a hint before the second try.
  const [hint, setHint] = useState(null);
  // An answer the check cannot judge (BEYOND): no try used, the beginning of the Lektion's own answer shown, one more
  // answer; a second such answer ends the turn unverified (then the whole answer is shown), and its can-do is not shown.
  const [beyond, setBeyond] = useState(false);
  // What the learner answered when the check could not judge it, so the screen does not tell them to begin as they did.
  const [beyondSaid, setBeyondSaid] = useState('');
  const start = beyondStart(turn, beyondSaid);
  const correct = outcome === 'shown' || outcome === 'practised';
  // A wrong answer to a number whose sound did not come or broke off says nothing about the learner's ear.
  const judged = outcome === 'missed' && listening && !heard && !showLetters ? 'unverified' : outcome;
  const verdict = outcome === 'practised' ? (showLetters ? 'check.practised' : 'check.notHeard') : 'feedback.correct';
  const onBeyond = (said = '') => { if (beyond) setOutcome('unverified'); else { setBeyond(true); setRetry(null); setBeyondSaid(said); } };

  const submit = () => {
    const result = typedResult(turn, value);
    if (result === BEYOND) { onBeyond(value); return; }
    const ok = result === RESULT.CORRECT || (tries > 0 && result === RESULT.TYPO);
    if (ok) { setOutcome(assisted ? 'practised' : 'shown'); setAnswer(value); setUnchecked(result === RESULT.CORRECT ? uncheckedWords(turn, value) : []); }
    else if (tries === 0) { setRetry(result === RESULT.TYPO ? 'typo' : 'retry'); setHint(result === RESULT.TYPO ? (capitalsOnly(turn, value) ? 'feedback.typo.case' : null) : faultHintKey(turn, value)); }
    else setOutcome('missed');
    setTries(tries + 1);
  };
  const spoken = (r) => {
    if (r.selfConfirmed) { setMode('type'); return; } // not measured: typing is the proof
    if (r.transcript && typedResult(turn, r.transcript) === BEYOND) { setMode('type'); onBeyond(r.transcript); return; }
    if (spokenShown(r, turn)) { setOutcome(assisted ? 'practised' : 'shown'); setAnswer(r.transcript || ''); setUnchecked(uncheckedWords(turn, r.transcript || '')); }
    else if (r.attempts >= SPOKEN_TRIES) setMode('type'); // speech recognition may be the problem, not the learner
  };

  // One main button per screen: while the learner types it checks the answer, afterwards it goes on.
  const typing = !outcome && mode === 'type';

  // Wherever the lesson's answer is shown, it can be heard — not only after an answer that was wrong.
  const hearModel = (turn.example || !ownAnswer(turn)) && !turn.listen && (
    <div className="mt-3"><PlayButton lektionId={lektion.id} audioKey={`check-answer-${n}`} text={modelAnswer(turn)} label={t('action.listen', lang)} /></div>
  );

  return (
    <StageShell
      eyebrow={t('check.eyebrow', lang, { n, total })}
      part={part}
      title={de ? turn.taskDe : turn.taskEn}
      onBack={onBack}
      primaryLabel={t(typing ? 'action.check' : 'action.next', lang)}
      primaryDisabled={typing ? !value.trim() : !outcome}
      onPrimary={typing ? submit : () => onOutcome({ outcome: judged, revealed: showLetters, listened: listening && heard && outcome === 'shown' }, answer)}
    >
      {n === 1 && <OtterSays lektionId={lektion.id} className="mb-5">{opening}</OtterSays>}
      {n === 1 && openingEn && <TaskArabicHelp taskEn={openingEn} />}
      <TaskArabicHelp taskEn={turn.taskEn} />
      {turn.cue && (
        <Card tone="wash" className="mb-4 p-5">
          <p className="font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-graphite">{partner}</p>
          <p className="mt-1 font-display text-xl font-semibold text-ink" lang="de">{turn.cue.de}</p>
          <div className="mt-3"><PlayButton lektionId={lektion.id} audioKey={`check-cue-${n}`} text={turn.cue.de} label={t('action.listen', lang)} /></div>
        </Card>
      )}
      {turn.listen && (
        // A heard number: only the sound, never its text, so the learner writes what they understood.
        <Card tone="wash" className="mb-4 p-5">
          <p className="font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-graphite">{partner}</p>
          {/* Without sound there is nothing to write down: the turn can be passed over, neither right nor wrong. */}
          <div className="mt-3"><PlayButton lektionId={lektion.id} audioKey={`check-listen-${n}`} text={turn.spoken} rate={0.8} label={t('action.listen', lang)}
            onHeard={outcome ? undefined : setHeard}
            onFallback={outcome ? undefined : () => onOutcome({ outcome: 'unverified', revealed: false, listened: false }, '')} fallbackLabel={t('audio.skipItem', lang)} /></div>
          <FeedbackArabicHelp keys={['audio.skipItem']} />
        </Card>
      )}
      {turn.spell && (
        <Card tone="wash" className="mb-4 p-5">
          <PlayButton lektionId={lektion.id} audioKey={`check-spell-${n}`} text={turn.spoken} rate={0.7} label={t('action.listen', lang)} onHeard={outcome ? undefined : setHeard} />
          {showLetters
            ? <p className="mt-3 text-[1.0625rem] text-ink" lang="de">{turn.letterNames}</p>
            : !outcome && <button type="button" className="mt-3 min-h-11 text-sm font-bold text-siegel-deep underline" onClick={() => setShowLetters(true)}>{t('check.letters', lang)}</button>}
          <FeedbackArabicHelp keys={['check.letters']} />
        </Card>
      )}

      {beyond && !correct && outcome !== 'missed' && (
        <Card tone="wash" className="mb-4 p-5" role="status">
          <p className="text-[0.9375rem] leading-snug text-ink">{t(outcome ? 'check.beyond.end' : start.started ? 'check.beyond.started' : 'check.beyond', lang)}</p>
          <FeedbackArabicHelp keys={[outcome ? 'check.beyond.end' : start.started ? 'check.beyond.started' : 'check.beyond']} />
          <p className="mt-2 font-display text-xl font-semibold text-ink" lang="de">{outcome ? modelAnswer(turn) : start.text}</p>
          {outcome && hearModel}
        </Card>
      )}
      {!outcome && mode === 'speak' && (
        <>
          <ReadAloudLine lektionId={lektion.id} lineKey={`check-${n}`} text={spokenTarget(turn)} guided hideModel keepVoice onResult={spoken} />
          <button type="button" className="mt-3 min-h-11 text-sm font-bold text-siegel-deep underline" onClick={() => setMode('type')}>{t('check.typeInstead', lang)}</button>
          <FeedbackArabicHelp keys={['check.typeInstead']} />
        </>
      )}
      {!outcome && mode === 'type' && (
        <Card className="p-5">
          <label htmlFor={`check-${n}`} className="font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-graphite">{t('practice.yourAnswer', lang)}</label>
          {turn.parts ? (
            // A short message: room for a greeting and a few sentences; Enter starts a new line here.
            <textarea
              id={`check-${n}`} lang="de" autoComplete="off" autoCapitalize="sentences" spellCheck={false} maxLength={400} rows={4} value={value}
              onChange={(e) => { setValue(e.target.value); setRetry(null); }}
              className="mt-2 w-full rounded-clay border border-rule bg-white px-4 py-3 text-[1.0625rem] leading-relaxed text-ink outline-none focus:border-siegel"
            />
          ) : (
            <input
              // (A sentence begins with a capital: the phone writes it, as German does.)
              id={`check-${n}`} lang="de" autoComplete="off" autoCapitalize="sentences" spellCheck={false} maxLength={120} value={value}
              onChange={(e) => { setValue(e.target.value); setRetry(null); }}
              onKeyDown={(e) => { if (e.key === 'Enter' && value.trim()) submit(); }}
              className="mt-2 min-h-11 w-full rounded-clay border border-rule bg-white px-4 py-3 text-[1.0625rem] text-ink outline-none focus:border-siegel"
            />
          )}
          <UmlautKeys forId={`check-${n}`} value={value} onChange={(next) => { setValue(next); setRetry(null); }} />
          {retry && <p role="status" className="mt-2 text-[0.875rem] text-ink">{t(retry === 'typo' ? 'feedback.typo' : 'otter.retry', lang)}{hint ? ` ${t(hint, lang)}` : ''}</p>}
          {retry && <FeedbackArabicHelp keys={[retry === 'typo' ? 'feedback.typo' : 'otter.retry', hint]} />}
        </Card>
      )}

      {/* Graded, the input goes; the learner's own answer stays on screen above its verdict (typed, or
          the speech transcript). */}
      {outcome && (answer || value).trim() && (
        <Card className="mb-3 p-5">
          <p className="font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-graphite">{t('practice.yourAnswer', lang)}</p>
          <p className="mt-1 whitespace-pre-line text-[1.0625rem] text-ink" lang="de">{answer || value}</p>
        </Card>
      )}
      {correct && (
        <p role="status" className="flex items-center gap-2 text-[0.9375rem] font-bold text-siegel-deep">
          {outcome === 'shown' && <Check className="h-4 w-4" aria-hidden="true" />} {t(verdict, lang)}
        </p>
      )}
      {correct && <FeedbackArabicHelp keys={[verdict]} />}
      {correct && unchecked.length > 0 && (
        <>
          <p className="mt-2 text-[0.875rem] text-graphite">{t('check.unchecked', lang, { word: unchecked.join(', ') })}</p>
          <FeedbackArabicHelp keys={['check.unchecked']} values={{ word: unchecked.join(', ') }} />
        </>
      )}
      {outcome === 'missed' && (
        <Card tone="wash" className="p-5" role="status">
          <OtterSays lektionId={lektion.id} className="mb-3">{t('otter.check.missed', lang)}</OtterSays>
          <p className="text-sm text-graphite">{t(turn.example ? 'check.example' : 'feedback.correctIs', lang)}</p>
          <FeedbackArabicHelp keys={['otter.check.missed', turn.example ? 'check.example' : 'feedback.correctIs']} />
          <p className="mt-1 font-display text-xl font-semibold text-ink" lang="de">{modelAnswer(turn)}</p>
          {hearModel}
        </Card>
      )}
    </StageShell>
  );
}

/**
 * The final check: its turns one by one, then which can-dos were shown, with a retake at once. `resume` is where it
 * stood before a reload and `onProgress` says where it stands now: verdicts and the chosen person, never an answer.
 */
export default function CheckStage({ stage, lektion, onBack, onDone, resume = null, onProgress = null }) {
  const [lang] = useLessonLang();
  const de = lang === 'de';
  const { user, loading: authLoading } = useAuth();
  const { hasFullCourse, loading: subscriptionLoading } = useSubscription();
  const [canSpeak] = useState(() => Boolean(user) && checkSpeakingSupport().supported);
  const [retake, setRetake] = useState(resume?.retake || 0);
  const [outcomes, setOutcomes] = useState(() => (resume?.outcomes || []).slice(0, (stage.check.turns || []).length));
  const [answers, setAnswers] = useState(() => outcomes.map(() => ''));
  const [chosenBefore, setChosenBefore] = useState(resume?.chosen || null);
  // The person the learner chose in a choice gap („meine Schwester"): the turns after it are about them.
  const chosen = useMemo(() => {
    const plain = checkTurns(stage.check, retake);
    return answers.map((a, j) => chosenWord(plain[j], a)).find(Boolean) || chosenBefore;
  }, [stage.check, retake, answers, chosenBefore]);
  const turns = useMemo(() => checkTurns(stage.check, retake, { chosen }), [stage.check, retake, chosen]);
  const canDo = shownLines(lektion, lang);
  const shown = canDoShown(turns, outcomes, canDo.length);
  const back = () => { setOutcomes(outcomes.slice(0, -1)); setAnswers(answers.slice(0, -1)); };
  useEffect(() => { onProgress?.({ retake, outcomes, chosen }); }, [onProgress, retake, outcomes, chosen]);

  if (outcomes.length < turns.length) {
    const n = outcomes.length + 1;
    return <CheckTurn key={`${retake}-${n}`} turn={turns[n - 1]} n={n} total={turns.length} part={stage.part} lektion={lektion} canSpeak={canSpeak}
      partner={stage.check.partner} opening={stage.check.open?.[de ? 'de' : 'en']} openingEn={stage.check.open?.en}
      onBack={n === 1 ? onBack : back} onOutcome={(o, a) => { setOutcomes([...outcomes, o]); setAnswers([...answers, a || '']); }} />;
  }

  const all = shown.every(Boolean);
  const parts = partsToRepeat(stage.check.repeat, shown, uiLanguage(lang));
  const again = () => { setRetake(retake + 1); setOutcomes([]); setAnswers([]); setChosenBefore(null); };
  // What really comes after this Lektion (buildGuided's `stage.next`): Lektion 3 leads to a checkpoint, Lektion 12 has no Lektion 13.
  const next = stage.next || { kind: 'lektion', nr: lektion.nr + 1 };
  const nextName = t(`check.next.${next.kind}`, lang, { nr: next.nr });
  // At the end of the free part the next Lektion belongs to the course: the summary comes next, not a lock.
  const freeEnd = shouldShowLessonEndOffer({ level: lektion.id.split('-')[0], lektion, hasFullCourse: user ? hasFullCourse(lektion.id.split('-')[0]) : false, authLoading, subscriptionLoading });
  const resultArabic = checkResultArabic(stage.check, shown, partsToRepeat(stage.check.repeat, shown, 'ar'), next);
  return (
    <StageShell
      eyebrow={t('check.eyebrow.done', lang)}
      part={stage.part}
      title={t('check.title', lang)}
      onBack={back}
      // The way on is the main button whatever the result was; the check can be repeated beside it (2026-12-26).
      primaryLabel={t('action.next', lang)}
      onPrimary={() => onDone(shown)}
      secondary={all ? null : (
        <button type="button" className="min-h-11 whitespace-nowrap text-sm font-bold text-siegel-deep underline" onClick={again}>{t('check.again', lang)}</button>
      )}
    >
      <Card raised className="p-6">
        <OtterSays lektionId={lektion.id} pose={all ? 'satisfied' : 'thinking'} className="mb-4">
          {all ? stage.check.passed?.[de ? 'de' : 'en'] : t(freeEnd ? 'otter.check.notYet.end' : 'otter.check.notYet', lang, { part: parts.join(t('check.and', lang)), next: nextName })}
        </OtterSays>
        <ul className="space-y-2">
          {canDo.map((line, i) => (
            <li key={line} className="flex items-start gap-2 text-[0.9375rem] leading-snug text-ink">
              {shown[i]
                ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-siegel-deep" aria-hidden="true" />
                : <Circle className="mt-0.5 h-4 w-4 shrink-0 text-graphite" aria-hidden="true" />}
              {/* The icons are hidden from screen readers, so each can-do says its state in words too. */}
              <span>{line}{shown[i]
                ? <span className="sr-only">, {t('check.shown', lang)}</span>
                : <span className="block text-[0.8125rem] text-graphite">{t('recap.canDo.notYet', lang)}</span>}</span>
            </li>
          ))}
        </ul>
        <ArabicHelp text={resultArabic} />
      </Card>
    </StageShell>
  );
}
