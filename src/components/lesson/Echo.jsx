import { useEffect, useRef, useState } from 'react';
import { Mic, Square } from 'lucide-react';
import { checkSpeakingSupport, pickAudioMimeType } from '../speaking/mediaSupport.js';
import { holdMicrophone, playRecordingChecked } from '../../lib/lesson/speech.js';
import { usePlayback } from '../../lib/lesson/usePlayback.js';
import { AudioFailureNotice, SoundIcon } from './PlayButton.jsx';
import './Echo.css';

// A short self-check, separate from scored speaking. Never upload or persist a take.
export default function Echo({ say, disabled }) {
  const session = useRef(null);
  const [clip, setClip] = useState('');
  const [phase, setPhase] = useState('idle');
  const own = usePlayback({ item: clip });
  useEffect(() => () => { if (clip) URL.revokeObjectURL(clip); }, [clip]);
  useEffect(() => {
    const leave = () => {
      const pending = session.current;
      session.current = null;
      pending?.finish();
    };
    const hide = () => {
      if (document.hidden && session.current) { leave(); setPhase('idle'); }
    };
    document.addEventListener('visibilitychange', hide);
    return () => { document.removeEventListener('visibilitychange', hide); leave(); };
  }, []);

  async function record() {
    if (session.current) {
      if (phase === 'waiting') { const take = session.current; session.current = null; take.finish(); setPhase('idle'); }
      else session.current.finish();
      return;
    }
    if (disabled || own.locked || !checkSpeakingSupport().supported) { setPhase('failed'); return; }
    const release = holdMicrophone();
    let stream, recorder, timer;
    const take = {
      finish() {
        clearTimeout(timer);
        if (recorder?.state === 'recording') recorder.stop();
        stream?.getTracks().forEach(track => track.stop());
        release();
      },
    };
    session.current = take;
    setPhase('waiting');
    const fail = () => {
      take.finish();
      if (session.current !== take) return;
      session.current = null;
      setPhase('failed');
    };
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (session.current !== take) { take.finish(); return; }
      const mimeType = pickAudioMimeType();
      recorder = new MediaRecorder(stream, mimeType ? { mimeType } : {});
      const parts = [];
      recorder.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
      recorder.onerror = fail;
      recorder.onstop = () => {
        take.finish();
        if (session.current !== take) return;
        if (!parts.length) { fail(); return; }
        setClip(URL.createObjectURL(new Blob(parts, { type: recorder.mimeType || mimeType })));
        session.current = null;
        setPhase('idle');
      };
      recorder.start();
      setPhase('live');
      timer = setTimeout(take.finish, 15000);
    } catch { fail(); }
  }
  const busy = phase === 'waiting' || phase === 'live';
  return <div className="dm-echo" lang={say('en','de','ar')} translate="no">
    <button type="button" onClick={record} disabled={(disabled || own.locked) && !busy} aria-pressed={busy}>
      {busy ? <Square/> : <Mic/>}
      {phase === 'waiting' ? say('Cancel','Abbrechen','إلغاء') : busy ? say('Stop recording','Aufnahme stoppen','أوقف التسجيل')
        : clip ? say('Record again','Neu aufnehmen','سجّل مجددًا') : say('Record yourself','Selbst aufnehmen','سجّل صوتك')}
    </button>
    {clip && <button type="button" disabled={own.locked}
      onClick={own.state === 'idle' || own.state === 'failed' ? () => own.play(() => playRecordingChecked(clip, '', { deviceVoice: false })) : own.stop}>
      <SoundIcon state={own.state}/>{say('My voice','Meine Stimme','صوتي')}
    </button>}
    <small role="status">{phase === 'failed' ? say('Check microphone access or practise aloud.', 'Mikrofon prüfen oder laut üben.', 'تحقّق من إذن الميكروفون أو تدرّب بصوت عالٍ.')
      : say('Only on this device · 15 s', 'Nur auf diesem Gerät · 15 s', 'على هذا الجهاز فقط · ١٥ ثانية')}</small>
    <AudioFailureNotice reason={own.reason}/>
  </div>;
}
