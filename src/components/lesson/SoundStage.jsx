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
  return <StageShell stage={{ ...stage, items: [item] }} eyebrow={t('stage.phonetik.eyebrow', lang)} part={stage.part} title={t('sound.title', lang)} lead={t('sound.lead', lang)} onBack={onBack}
    primaryLabel={t('action.next', lang)} primaryDisabled={!checked || !done} onPrimary={checked ? onNext : undefined}>
    <PlayButton lektionId={lektionId} audioKey={`sound-${itemIndex}`} text={item.text} onHeard={(now, source) => { setHeard(now); setDevice(source === 'tts'); }} onFallback={fallback ? undefined : () => setFallback(true)} />
    <p className="my-4 text-sm text-graphite">{lang === 'de' ? item.modelDe : item.modelEn}{note && ` ${note}`}</p>
    {fallback && <p lang="de" className="my-4 font-semibold">{item.text}</p>}
    {(heard || fallback) && !checked && <CheckedChoice hintFirst item={item} lang={lang} onResult={onResult} onNext={() => setChecked(true)} />}
    {checked && <div className="mt-5">
      <p className="mb-3 text-sm">{t('sound.say', lang)} <strong lang="de">{item.text}</strong></p>
      <ReadAloudLine lektionId={lektionId} lineKey={`sound-${itemIndex}`} text={item.text} keepVoice onResult={(r) => onSayResult(itemIndex, r)} />
    </div>}
  </StageShell>;
}
