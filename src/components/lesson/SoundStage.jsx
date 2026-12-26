import { useState } from 'react';
import StageShell from './StageShell.jsx';
import PlayButton from './PlayButton.jsx';
import ReadAloudLine from './ReadAloudLine.jsx';
import CheckedChoice from './CheckedChoice.jsx';
import { audioFor } from '../../lib/lesson/speech.js';
import { t, useLessonLang } from '../../lib/lesson/strings.js';

export default function SoundStage({ stage, itemIndex, lektionId, results, onSayResult, onResult, onNext, onBack }) {
  const [lang] = useLessonLang();
  const [heard, setHeard] = useState(false);
  const [device, setDevice] = useState(false); // the recording did not come, the device's voice spoke
  const [fallback, setFallback] = useState(false);
  const [checked, setChecked] = useState(false);
  const item = stage.items[itemIndex];
  const done = !!results[itemIndex];
  const recorded = !!audioFor(lektionId, `sound-${itemIndex}`, item.text);
  const note = (!recorded || device) && (lang === 'de' ? item.noteDe : item.noteEn);
  // The model prints the answer („HAL-lo“). With the recording the question is one for the ear, and the model stands
  // here once it is answered. The device's own voice may stress a word differently, and without sound there is
  // nothing to hear: then the model is shown first and the question asks about it, as the item is written.
  const byEar = recorded && !device && !fallback;
  const ask = `sound.ask.${{ 'word-stress': 'syllable', 'prefixed-stress': 'syllable', 'sentence-stress': 'word', melody: 'melody' }[item.soundKind] || 'line'}`;
  const question = byEar ? { ...item, promptDe: lang === 'de' ? t(ask, lang) : null, promptEn: t(ask, lang) } : item;
  return <StageShell stage={{ ...stage, items: [item] }} eyebrow={t('stage.phonetik.eyebrow', lang)} part={stage.part} title={t('sound.title', lang)} lead={t('sound.lead', lang)} onBack={onBack}
    primaryLabel={t('action.next', lang)} primaryDisabled={!checked || !done} onPrimary={checked ? onNext : undefined}>
    <PlayButton lektionId={lektionId} audioKey={`sound-${itemIndex}`} text={item.text} onHeard={(now, source) => { setHeard(now); setDevice(source === 'tts'); }} onFallback={fallback ? undefined : () => setFallback(true)} />
    {(checked || !byEar) && <p className="my-4 text-sm text-graphite">{lang === 'de' ? item.modelDe : item.modelEn}{note && ` ${note}`}</p>}
    {fallback && <p lang="de" className="my-4 font-semibold">{item.text}</p>}
    {!checked && <div className="mt-5"><CheckedChoice hintFirst item={question} lang={lang} locked={!heard && !fallback} lockedNote={t('sound.first', lang)} onResult={(_, outcome) => onResult(item, outcome)} onNext={() => setChecked(true)} /></div>}
    {checked && <div className="mt-5">
      <p className="mb-3 text-sm">{t('sound.say', lang)} <strong lang="de">{item.text}</strong></p>
      <ReadAloudLine lektionId={lektionId} lineKey={`sound-${itemIndex}`} text={item.text} keepVoice onResult={(r) => onSayResult(itemIndex, r)} />
    </div>}
  </StageShell>;
}
