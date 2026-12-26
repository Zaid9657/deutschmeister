import { nameFromIntroduction } from '../../lib/lesson/scene.js';
import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import Card from '../ui/Card.jsx';
import UmlautKeys from './UmlautKeys.jsx';
import StageShell from './StageShell.jsx';
import PlayButton from './PlayButton.jsx';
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
 * would take the retrieval attempt away. In the first encounter the model is
 * heard first, and its sound ends with that step: the second try is from memory.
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
  const [phase, setPhase] = useState(resumeRecall ? 'recall' : 'supported'); // supported → recall
  const [values, setValues] = useState({ supported: '', recall: '' });
  const [checked, setChecked] = useState(null); // null | { hit } for the current phase
  const [lang] = useLessonLang();
  const [showExample, setShowExample] = useState(false);
  // A hint changes the support on screen, never the active draft or resume point.
  const step = showExample ? 'supported' : phase;
  const ar = typeof window !== 'undefined' && window.dmReviewLanguage === 'ar';
  const de = lang === 'de';
  const openings = pretest.modelFirst?.openings || [];
  const value = values[phase];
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
      setShowExample(false);
      const hit = introductionHit(value, openings);
      setChecked({ hit });
      const name = nameFromIntroduction(value, openings);
      if (name) onName?.(name);
      // Corrections after a hint are not another unaided first attempt.
      if (phase === 'recall' && !recallReported.current) {
        recallReported.current = true;
        trackFirstSentence(id, hit);
      }
      return;
    }
    if (phase === 'supported') { setPhase('recall'); setChecked(null); onRecall?.(); return; }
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
      {phase === 'recall' && !checked && (
        <button
          data-replay-example
          type="button"
          className="inline-flex min-h-11 items-center text-sm font-bold text-siegel underline underline-offset-4"
          aria-expanded={showExample}
          onClick={() => {
            // Even if hidden again, this answer is no longer unaided.
            recallReported.current = true;
            setShowExample(!showExample);
          }}
        >
          {showExample
            ? (ar ? 'إخفاء المثال' : de ? 'Beispiel ausblenden' : 'Hide example')
            : (ar ? 'عرض المثال والاستماع إليه مجددًا' : de ? 'Beispiel mit Ton anzeigen' : 'Show example with audio')}
        </button>
      )}
      {step === 'supported' && (
        <Card tone="wash" className="p-5">
          <p className="font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-siegel-deep">{t('pretest.first.listen', lang)}</p>
          <p className="mt-2 text-[1.125rem] font-semibold text-ink" lang="de" dir="ltr">{pretest.model}</p>
          {typeof window !== 'undefined' && window.dmReviewLanguage === 'ar' && pretest.model === 'Ich heiße Ana.' && (
            <details className="dm-translation"><summary>عرض ترجمة المثال</summary><p>اسمي آنا.</p></details>
          )}
          <div className="mt-3"><PlayButton lektionId={id} audioKey="pretest" text={pretest.model} label={t('action.listen', lang)} /></div>
        </Card>
      )}
      <Card className="mt-4 p-5">
        <label htmlFor={`pretest-${phase}`} className="font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-graphite">
          {t(step === 'supported' ? 'pretest.first.yourTurn' : 'pretest.first.again', lang)}
        </label>
        <textarea dir="ltr"
          ref={input}
          key={phase}
          id={`pretest-${phase}`}
          rows={2}
          lang="de"
          value={value}
          onChange={(e) => setValues((v) => ({ ...v, [phase]: e.target.value }))}
          disabled={Boolean(checked)}
          className="mt-2 w-full resize-none rounded-clay border border-rule bg-white px-4 py-3 text-[1.0625rem] text-ink outline-none focus:border-siegel disabled:bg-paper-sunk"
        />
        <UmlautKeys forId={`pretest-${step}`} value={value} onChange={(next) => setValues((v) => ({ ...v, [step]: next }))} disabled={Boolean(checked)} />
        <p role="status" className="mt-2 text-[0.875rem] font-bold text-siegel-deep">
          {checked && (checked.hit
            ? <span className="flex items-center gap-2"><Check className="h-4 w-4" aria-hidden="true" /> {t('pretest.first.done', lang)}</span>
            : <span className="text-graphite">{t('pretest.first.hint', lang, { start: openings[0] || '' })}</span>)}
          {checked?.hit && (
            <span className="mt-2 block font-normal text-ink">
              {phase === 'supported'
                ? (ar ? 'قل جملتك بصوت عالٍ. جرّب كتابتها من الذاكرة في الخطوة التالية.' : de ? 'Sagen Sie Ihren Satz laut. Schreiben Sie ihn dann aus dem Gedächtnis.' : 'Say your sentence aloud. Next, try writing it from memory.')
                : (ar ? 'تخيّل أن السيدة كايا تستقبلك الآن. كيف تعرّف بنفسك؟ قل جملتك لها.' : de ? 'Frau Kaya begrüßt Sie an der Rezeption. Stellen Sie sich jetzt laut vor.' : 'Imagine Frau Kaya welcoming you at reception. Introduce yourself to her out loud.')}
            </span>
          )}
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
  const [value, setValue] = useState('');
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
        <UmlautKeys forId="pretest-answer" value={value} onChange={setValue} disabled={revealed} hint={false} />
        <p className="mt-2 text-[0.8125rem] text-graphite">
          {t('pretest.note', lang)}
        </p>
      </Card>

      {revealed && (
        <Card tone="wash" className="mt-4 p-5">
          <p className="font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-siegel-deep">{t('pretest.model', lang)}</p>
          <p className="mt-2 text-[1.125rem] font-semibold text-ink" lang="de">{pretest.model}</p>
          <div className="mt-3"><PlayButton lektionId={id} audioKey="pretest" text={pretest.model} label={t('action.listen', lang)} /></div>
          {hit && (
            <p className="mt-3 flex items-center gap-2 text-[0.875rem] font-bold text-siegel-deep">
              <Check className="h-4 w-4" aria-hidden="true" /> {t('pretest.goodStart', lang)}
            </p>
          )}
        </Card>
      )}
    </StageShell>
  );
}
