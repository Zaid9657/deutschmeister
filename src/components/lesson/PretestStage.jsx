import { nameFromIntroduction } from '../../lib/lesson/scene.js';
import { useEffect, useRef, useState } from 'react';
import { Check, Play } from 'lucide-react';
import Card from '../ui/Card.jsx';
import StageShell from './StageShell.jsx';
import { AudioSourceBadge } from './DialogStage.jsx';
import { audioFor, playChecked, speechAvailable } from '../../lib/lesson/speech.js';
import { AudioFailureNotice } from './PlayButton.jsx';
import { normalizeAnswer } from '../../utils/answerMatch.js';
import { t, useLessonLang } from '../../lib/lesson/strings.js';
import { introductionHit } from '../../lib/lesson/pretest.js';
import { trackFirstSentence } from '../../lib/funnelTracking.js';

/**
 * Stage 1 — one production attempt BEFORE anything is taught, then the model
 * answer. The point is the attempt, not the score: a pretest is scored
 * generously (the accepted list is a set of sentence openings, matched as
 * prefixes) and a miss costs nothing, because the retrieval attempt itself is
 * what makes the teaching stick.
 *
 * The model answer is heard as well as read, once it is revealed — the
 * recording from the manifest (key `pretest`) when there is one, browser speech
 * otherwise. It is never played before the reveal: hearing the answer first
 * would take the retrieval attempt away.
 *
 * The prompt is the German `promptDe` as the title with its English twin
 * `promptEn` as the lead — in both chrome languages, because the German line
 * is the task and the English line is what makes it readable on day one.
 */
/**
 * The first encounter (L1, `pretest.modelFirst`): an A0 beginner has nothing to retrieve yet, so the
 * order is reversed — see and hear the model, write it with your own name while it is in view,
 * then once more with it hidden. Never blocking: a miss shows how to start and lets them go on.
 */
function ModelFirstPretest({ pretest, id, part, onBack, onDone, onName, resumeRecall, onRecall }) {
  const recorded = !!audioFor(id, 'pretest');
  const [step, setStep] = useState(resumeRecall ? 'recall' : 'supported'); // supported → recall
  const [values, setValues] = useState({ supported: '', recall: '' });
  const [checked, setChecked] = useState(null); // null | { hit } for the current step
  const [audioFail, setAudioFail] = useState(null);
  const [lang] = useLessonLang();
  const openings = pretest.modelFirst?.openings || [];
  const value = values[step];
  const input = useRef(null);
  const focusRetry = useRef(false);
  const recallReported = useRef(false);

  // Focus after React enables the input. Preserve the text for editing.
  useEffect(() => {
    if (!checked && focusRetry.current) {
      focusRetry.current = false;
      input.current?.focus();
    }
  }, [checked]);

  const onPrimary = () => {
    if (!checked) {
      const hit = introductionHit(value, openings);
      setChecked({ hit });
      const name = nameFromIntroduction(value, openings);
      if (name) onName?.(name);
      // Corrections after a hint are not another unaided first attempt.
      if (step === 'recall' && !recallReported.current) {
        recallReported.current = true;
        trackFirstSentence(id, hit);
      }
      return;
    }
    if (step === 'supported') { setStep('recall'); setChecked(null); setAudioFail(null); onRecall?.(); return; }
    onDone();
  };

  return (
    <StageShell stage={{ kind: 'pretest', pretest }}
      eyebrow={t('pretest.first.eyebrow', lang)}
      part={part}
      title={pretest.promptDe}
      lead={lang === 'de' ? null : pretest.promptEn}
      onBack={onBack}
      primaryLabel={checked ? t('action.next', lang) : t('action.check', lang)}
      primaryDisabled={!checked && !value.trim()}
      onPrimary={onPrimary}
    >
      {step === 'supported' && (
        <Card tone="wash" className="p-5">
          <p className="font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-siegel-deep">{t('pretest.first.listen', lang)}</p>
          <p className="mt-2 text-[1.125rem] font-semibold text-ink" lang="de">{pretest.model}</p>
          {typeof window !== 'undefined' && window.dmReviewLanguage === 'ar' && pretest.model === 'Ich heiße Ana.' && (
            <details className="dm-translation"><summary>عرض ترجمة المثال</summary><p>اسمي آنا.</p></details>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => { setAudioFail(null); playChecked(id, 'pretest', pretest.model).then((r) => setAudioFail(r.ok ? null : r.reason)); }}
              disabled={!pretest.model || (!recorded && !speechAvailable())}
              className="inline-flex items-center gap-2 rounded-clay border border-rule bg-white px-4 py-2 text-sm font-bold text-ink hover:border-siegel active:translate-y-0.5 disabled:opacity-40"
            >
              <Play className="h-4 w-4" aria-hidden="true" /> {t('action.listen', lang)}
            </button>
            <AudioSourceBadge recorded={recorded} />
          </div>
        </Card>
      )}
      <Card className="mt-4 p-5">
        <label htmlFor={`pretest-${step}`} className="font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-graphite">
          {t(step === 'supported' ? 'pretest.first.yourTurn' : 'pretest.first.again', lang)}
        </label>
        <textarea
          ref={input}
          key={step}
          id={`pretest-${step}`}
          rows={2}
          lang="de"
          value={value}
          onChange={(e) => setValues((v) => ({ ...v, [step]: e.target.value }))}
          disabled={Boolean(checked)}
          className="mt-2 w-full resize-none rounded-clay border border-rule bg-white px-4 py-3 text-[1.0625rem] text-ink outline-none focus:border-siegel disabled:bg-paper-sunk"
        />
        <p role="status" className="mt-2 text-[0.875rem] font-bold text-siegel-deep">
          {checked && (checked.hit
            ? <span className="flex items-center gap-2"><Check className="h-4 w-4" aria-hidden="true" /> {t('pretest.first.done', lang)}</span>
            : <span className="text-graphite">{t('pretest.first.hint', lang, { start: openings[0] || '' })}</span>)}
        </p>
        {checked && !checked.hit && (
          <button
            type="button"
            className="mt-1 inline-flex min-h-11 items-center gap-2 font-bold text-siegel underline underline-offset-4"
            onClick={() => { focusRetry.current = true; setChecked(null); }}
          >
            {t('action.again', lang)}
          </button>
        )}
      </Card>
      {/* Only the first step has sound; the recall step has none to fail. */}
      {step === 'supported' && <AudioFailureNotice reason={audioFail} />}
    </StageShell>
  );
}

export default function PretestStage({ stage, lektionId, onBack, onDone, onName, resumeRecall, onRecall }) {
  const pretest = stage.pretest || {};
  const id = lektionId || stage.lektionId || null;
  if (pretest.modelFirst) return <ModelFirstPretest resumeRecall={resumeRecall} onRecall={onRecall} onName={onName} pretest={pretest} id={id} part={stage.part} onBack={onBack} onDone={onDone} />;
  return <RetrievalPretest pretest={pretest} id={id} part={stage.part} onBack={onBack} onDone={onDone} />;
}

/** Every later Lektion: one attempt before anything is taught, then the model (the file header). */
function RetrievalPretest({ pretest, id, part, onBack, onDone }) {
  const recorded = !!audioFor(id, 'pretest');
  const [value, setValue] = useState('');
  const [audioFail, setAudioFail] = useState(null);
  const [revealed, setRevealed] = useState(false);
  const [lang] = useLessonLang();

  const hit = (() => {
    const user = normalizeAnswer(value);
    return (pretest.accepted || []).some((p) => user.startsWith(normalizeAnswer(p)));
  })();

  return (
    <StageShell stage={{ kind: 'pretest', pretest }}
      eyebrow={t('stage.pretest.eyebrow', lang)}
      part={part}
      title={pretest.promptDe}
      lead={lang === 'de' ? null : pretest.promptEn}
      onBack={onBack}
      primaryLabel={revealed ? t('action.next', lang) : t('action.showAnswer', lang)}
      onPrimary={revealed ? onDone : () => setRevealed(true)}
    >
      <Card className="p-5">
        <label htmlFor="pretest-answer" className="font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-graphite">
          {t('pretest.yourSentence', lang)}
        </label>
        <textarea
          id="pretest-answer"
          rows={2}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          disabled={revealed}
          className="mt-2 w-full resize-none rounded-clay border border-rule bg-white px-4 py-3 text-[1.0625rem] text-ink outline-none focus:border-siegel disabled:bg-paper-sunk"
          placeholder={t('pretest.placeholder', lang)}
        />
        <p className="mt-2 text-[0.8125rem] text-graphite">
          {t('pretest.note', lang)}
        </p>
      </Card>

      {revealed && (
        <Card tone="wash" className="mt-4 p-5">
          <p className="font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-siegel-deep">{t('pretest.model', lang)}</p>
          <p className="mt-2 text-[1.125rem] font-semibold text-ink" lang="de">{pretest.model}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => { setAudioFail(null); playChecked(id, 'pretest', pretest.model).then((r) => setAudioFail(r.ok ? null : r.reason)); }}
              disabled={!pretest.model || (!recorded && !speechAvailable())}
              className="inline-flex items-center gap-2 rounded-clay border border-rule bg-white px-4 py-2 text-sm font-bold text-ink hover:border-siegel active:translate-y-0.5 disabled:opacity-40"
            >
              <Play className="h-4 w-4" aria-hidden="true" /> {t('action.listen', lang)}
            </button>
            <AudioSourceBadge recorded={recorded} />
          </div>
          {hit && (
            <p className="mt-3 flex items-center gap-2 text-[0.875rem] font-bold text-siegel-deep">
              <Check className="h-4 w-4" aria-hidden="true" /> {t('pretest.goodStart', lang)}
            </p>
          )}
        </Card>
      )}
      <AudioFailureNotice reason={audioFail} />
    </StageShell>
  );
}
