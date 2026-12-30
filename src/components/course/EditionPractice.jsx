import { useEffect, useState } from 'react';
import { Play, Square } from 'lucide-react';
import { nativeAudioActive } from '../../lib/course/editionSkills.js';
import Echo from '../lesson/Echo.jsx';
import { speakGermanChecked } from '../../lib/lesson/speech.js';
import { usePlayback } from '../../lib/lesson/usePlayback.js';

// Optional language notes for the public Ana role plays, never assessed items.
const notes = {
  a11: ['heißen', 'to be called', 'يُدعى', 'Wie heißen Sie?', 'Ich heiße Sam.'],
  office: ['wohnen', 'to live', 'يسكن', 'Wo wohnen Sie?', 'Ich wohne in Bremen.'],
  a12: ['geradeaus', 'straight ahead', 'إلى الأمام مباشرةً', 'Gehen Sie geradeaus.', 'Gehen Sie nach rechts.'],
  a21: ['um zehn', 'at ten', 'الساعة العاشرة', 'am Freitag', 'um zehn Uhr'],
  a22: ['weil', 'because', 'لأنّ', 'Ich möchte hier arbeiten.', 'Weil ich hier arbeiten möchte.'],
  b11: ['umziehen', 'to move house', 'ينتقل إلى مسكن آخر', 'Ich ziehe um.', 'Ich bin umgezogen.'],
  b12: ['verschieben', 'to reschedule', 'يغيّر الموعد', 'Wir verschieben den Termin.', 'Der Termin wird verschoben.'],
  b21: ['der Austausch', 'exchange of ideas', 'تبادل الأفكار', 'Wir treffen uns.', 'Wir könnten uns treffen.'],
  b22: ['sofern', 'provided that', 'بشرط أن', 'Wir teilen die Kosten.', 'Ja, sofern wir die Kosten teilen.'],
};

// The package plays its own audio. Its mounted controls stay in charge.
// Keep the practice mic and device voice off during native playback/recording.
function usePackageBusy(host) {
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    const root = host.current;
    if (!root) return;
    const sync = () => {
      const playing = [...root.querySelectorAll('button')].some(el =>
        nativeAudioActive(el.getAttribute('aria-label')) || nativeAudioActive(el.textContent));
      setBusy(playing);
    };
    const observer = new MutationObserver(sync);
    observer.observe(root, { subtree: true, attributeFilter: ['aria-label'], childList: true, characterData: true });
    sync();
    return () => observer.disconnect();
  }, [host]);
  return busy;
}

function Voice({ kind, host, say, prompt }) {
  const busy = usePackageBusy(host);
  const sound = usePlayback({ item: prompt });
  if (busy) return <p role="status">{say('Pause the lesson audio or finish recording first.',
    'Pausieren Sie zuerst den Ton oder beenden Sie die Aufnahme.', 'أوقف صوت الدرس أو أنهِ التسجيل أولًا.')}</p>;
  if (kind === 'speak') return <Echo say={say} />;
  const playing = sound.state === 'playing';
  return <>
    <button type="button" className="ed-voice" disabled={sound.locked || sound.state === 'loading'}
      onClick={playing ? sound.stop : () => sound.play(() => speakGermanChecked(prompt))}>
      {playing ? <Square size={16}/> : <Play size={16}/>}
      {playing ? say('Stop','Stopp','إيقاف') : say('Listen · device voice','Anhören · Gerätestimme','استمع بصوت الجهاز')}
    </button>
    {sound.state === 'failed' && <p role="status">{say('The German device voice is unavailable. Read the example aloud.',
      'Keine deutsche Gerätestimme verfügbar. Lesen Sie das Beispiel vor.', 'تعذّر تشغيل الصوت الألماني على الجهاز. اقرأ المثال بصوت عالٍ.')}</p>}
  </>;
}

export default function EditionPractice({ kind, line, dialogue, host, say, scene, lines }) {
  if (kind === 'read' && dialogue?.length) return <div className="ed-task">
    <small>{say('Read the dialogue so far · no score', 'Bisherigen Dialog lesen · ohne Bewertung', 'اقرأ الحوار حتى الآن بلا تقييم')}</small>
    <ol lang="de" dir="ltr" className="ed-dialogue">
      {dialogue.map((text, index) => <li key={index}>{text}</li>)}
    </ol>
  </div>;
  const [place, prompt, reply, , taskAr, taskEn, , , , , model] = lines;
  const [term, en, ar, example, other] = notes[scene];
  return <div className="ed-task">
    <small>{line ? say('Repeat the current line · no score', 'Aktuelle Zeile nachsprechen · ohne Bewertung', 'ردّد الجملة الحالية بلا تقييم')
      : <>{say('Optional level practice · no score', 'Freiwillige Stufenübung · ohne Bewertung', 'تدريب اختياري للمستوى بلا تقييم')} · <bdi lang="de">{place}</bdi></>}</small>
    {kind === 'words' ? <>
      <strong lang="de" dir="ltr">{term}</strong>
      <details><summary>{say('Show meaning', 'Beispiel anzeigen', 'أظهر المعنى')}</summary>
        <p>{say(en, '', ar)}</p><p lang="de" dir="ltr">{[prompt,reply].find(s => s.includes(term)) || other}</p>
      </details>
    </> : kind === 'rule' ? <>
      <p>{say('Compare the two forms.', 'Vergleichen Sie die beiden Formen.', 'قارن بين الصيغتين.')}</p>
      <strong lang="de" dir="ltr">{example}</strong><strong lang="de" dir="ltr">{other}</strong>
    </> : <>
      <strong dir="ltr" lang="de">{line || prompt}</strong>
      {kind === 'read' && <p lang="de" dir="ltr">{reply}</p>}
      {kind === 'listen' || kind === 'speak'
        ? <Voice kind={kind} host={host} say={say} prompt={prompt}/>
        : <p>{say(taskEn, 'Formulieren Sie eine eigene Antwort.', taskAr)}</p>}
      {kind === 'write' && <label>
        {say('Draft · cleared on close', 'Entwurf · beim Schließen gelöscht', 'مسوّدة تُحذف عند الإغلاق')}
        <textarea lang="de" dir="ltr" rows={4} autoComplete="off" className="ph-no-capture"/>
      </label>}
      {!line && <details><summary>{say('Example reply', 'Beispielantwort', 'مثال للردّ')}</summary>
        <p lang="de" dir="ltr">{kind === 'read' ? model : reply}</p>
      </details>}
    </>}
  </div>;
}
