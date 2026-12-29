import { useEffect, useMemo, useState } from 'react';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import SituationScene from '../illustrations/SituationScene.jsx';
import { GlossLine } from './DialogStage.jsx';
import PlayButton from './PlayButton.jsx';
import ConversationTools from './ConversationTools.jsx';
import PlayLines from './PlayLines.jsx';
import ReadAloudLine from './ReadAloudLine.jsx';
import CommandHelp from './CommandHelp.jsx';
import { FeedbackArabicHelp } from './ArabicHelp.jsx';
import { buildLexicon, parseLektionId } from '../../lib/lesson/gloss.js';
import CheckedChoice from './CheckedChoice.jsx';
import { SCENE_PHASES } from '../../lib/lesson/buildGuided.js';
import { sayText } from '../../lib/lesson/scene.js';
import { partEyebrow, speechLine, t, useLessonLang } from '../../lib/lesson/strings.js';

/** A checked response between every 2–3 lines. Position is owned/saved by the player. */
export default function SceneStage({ stage, lektionId, itemIndex, onItemChange, results, onSayResult, onResult, onBack, onDone, names = {}, onNamesChange }) {
  const [lang] = useLessonLang();
  const arabic = typeof window !== 'undefined' && window.dmReviewLanguage === 'ar';
  const arrival = lektionId === 'a1.1-l01';
  const steps = arabic ? ['استمع', 'افهم', 'تحدّث'] : lang === 'de' ? ['Hören', 'Verstehen', 'Sprechen'] : ['Listen', 'Understand', 'Speak'];
  const [openGloss, setOpenGloss] = useState(null);
  const [transcript, setTranscript] = useState(true);
  const [translation, setTranslation] = useState(false);
  const [lastLine, remember] = useState(null);
  const [heardNow, setHeardNow] = useState(null);
  const index = Math.min(Math.floor(itemIndex / SCENE_PHASES.length), stage.chunks.length - 1);
  const phase = SCENE_PHASES[itemIndex % SCENE_PHASES.length];
  const chunk = stage.chunks[index];
  const parsed = useMemo(() => parseLektionId(lektionId), [lektionId]);
  const lexicon = useMemo(() => parsed ? buildLexicon(parsed.level, parsed.nr) : [], [parsed]);
  const ownName = names[chunk.say.ownName] || '';
  const spoken = sayText(chunk.say, ownName);
  const done = !!results[index];
  const next = () => itemIndex + 1 < stage.chunks.length * SCENE_PHASES.length ? onItemChange(itemIndex + 1) : onDone();
  const back = itemIndex > 0 ? () => onItemChange(itemIndex - 1) : onBack;
  // The preceding original dialogue line is the cue, including across a chunk boundary.
  const cue = chunk.cue;
  const shown = phase === 'hear' ? chunk.lines : phase === 'say' && cue ? [cue] : [];

  useEffect(() => {
    if (!openGloss) return undefined;
    const close = () => setOpenGloss(null);
    const key = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('click', close);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('click', close); document.removeEventListener('keydown', key); };
  }, [openGloss]);

  const help = <>
    <CommandHelp stage={stage} />
    <FeedbackArabicHelp keys={arrival
      ? phase === 'hear' ? ['scene.hear', 'scene.playAll'] : phase === 'meaning' ? ['scene.meaning'] : ['scene.say', 'scene.name', 'scene.surname', 'scene.enterName']
      : ['scene.hear', 'scene.playAll', 'scene.meaning', 'scene.say', 'scene.name', 'scene.surname', 'scene.enterName']} />
  </>;

  return (
    <section className="text-nacht-text">
      <SituationScene lektionId={lektionId} className={`${phase === 'meaning' ? 'max-h-[18svh]' : 'max-h-[32svh]'} w-full rounded-3xl border border-rule object-cover object-[50%_25%]`} />
      <p className="my-3 font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-siegel-deep">{partEyebrow(stage.part, t('scene.chunk', lang, { n: index + 1, total: stage.chunks.length }), lang)}</p>
      {arrival ? (
        <ol className="mb-4 flex gap-1.5 text-center text-sm font-bold" dir={arabic ? 'rtl' : 'ltr'}>
          {SCENE_PHASES.map((step, i) => (
            <li key={step} aria-current={phase === step ? 'step' : undefined}
              className={`flex-1 rounded-pill px-1 py-1.5 ${phase === step ? 'bg-siegel text-white' : 'bg-siegel-wash text-siegel-deep'}`}>
              {steps[i]}
            </li>
          ))}
        </ol>
      ) : help}
      {phase === 'hear' && <h1 className="mb-3 font-display text-2xl font-semibold text-siegel">{t('scene.hear', lang)}</h1>}
      {phase === 'hear' && <ConversationTools key={index} lektionId={lektionId} lines={chunk.lines} selectedLine={lastLine} onLine={n => { setHeardNow(n); if (n != null) remember(n); }}
        text={transcript} translate={translation} toggleText={() => setTranscript(!transcript)}
        toggleTranslation={() => { setTranscript(true); setTranslation(!transcript || !translation); }}/>}
      {shown.length > 0 && (phase !== 'hear' || transcript) && <ol className="dm-script space-y-3">
        {shown.map((line) => <li key={line.index} className={arrival ? (line.speaker === chunk.lines[0].speaker ? 'me-5 sm:me-12' : 'ms-5 sm:ms-12') : undefined} aria-current={line.index === heardNow || undefined}>
          <Card className={`rounded-3xl border p-4 ${line.index === heardNow ? 'border-siegel bg-siegel-wash' : 'border-nacht-rule'}`}>
            <p dir="ltr" className={arrival ? 'mb-1 text-sm font-bold text-siegel-deep' : 'font-data text-xs text-nacht-muted'}>{line.speaker}</p>
            <GlossLine line={line.de} lineIndex={line.index} lexicon={lexicon} lang={lang} openGloss={openGloss} setOpenGloss={setOpenGloss} />
            {arabic && phase === 'say' && <details className="dm-translation"><summary>عرض الترجمة</summary><p>{line.en}</p></details>}
            {((phase === 'hear' && translation) || (phase === 'say' && !arabic && lang !== 'de')) && <p className="mt-1 mb-3 text-sm text-graphite" dir={arabic ? 'rtl' : 'ltr'}>{line.en}</p>}
            <PlayButton lektionId={lektionId} audioKey={`line-${line.index}`} text={line.de} onSelect={() => remember(line.index)} />
          </Card>
        </li>)}
      </ol>}
      {phase === 'meaning' && <CheckedChoice replay={arrival ? <PlayLines key={index} lektionId={lektionId} lines={chunk.lines} onLine={setHeardNow} /> : null} translations={arabic ? chunk.lines : null} hintFirst startsHere firstGreeting={arrival && index === 0} key={chunk.meaning.id} item={chunk.meaning} lang={lang} onResult={onResult} onNext={next} />}
      {phase === 'say' && <div className="mt-5">
        <h1 className="mb-4 font-display text-3xl font-semibold text-siegel">{t('scene.say', lang)}</h1>
        {chunk.say.ownName && <label className="mb-4 block text-sm font-semibold text-nacht-text">
          {t(chunk.say.ownName === 'surname' ? 'scene.surname' : 'scene.name', lang)}
          <input dir="auto" value={ownName} maxLength={80} autoComplete="off" onChange={(e) => { onNamesChange?.({ ...names, [chunk.say.ownName]: e.target.value }); onSayResult(index, null); }} className="mt-2 block min-h-11 w-full rounded-xl border border-rule bg-white px-3 py-2 text-base text-ink" />
        </label>}
        {spoken ? <ReadAloudLine key={`${index}:${spoken}`} guided lektionId={lektionId} lineKey={`scene-${index + 1}-say`} text={spoken} keepVoice onResult={(r) => onSayResult(index, r)} /> : <Card className="p-5"><p>{t('scene.enterName', lang)}</p></Card>}
        {done && <p className="mt-3 text-sm font-bold" role="status">{results[index].usedMic && typeof results[index].pct === 'number' ? speechLine(results[index].pct, lang) : t('speaking.said', lang)}</p>}
        {done && index > 0 && index + 1 === stage.chunks.length && <p className="mt-3 text-sm text-graphite" data-scenes-done>{t('scene.allDone', lang, { total: stage.chunks.length })}</p>}
        <div className="dm-action-row mt-5"><Button className="w-full" disabled={!done} onClick={next}>{t('action.next', lang)}</Button></div>
      </div>}
      {phase === 'hear' && <div className="dm-action-row mt-5"><Button className="w-full" onClick={next}>{t('scene.meaning', lang)}</Button></div>}
      {back && <button type="button" className="mt-4 min-h-11 text-sm font-bold text-graphite" onClick={back}>{t('shell.back', lang)}</button>}
      {arrival && help}
    </section>
  );
}
