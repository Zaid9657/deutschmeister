import { useRef, useState } from 'react';
import { Eye, EyeOff, Languages, Play, Repeat1 } from 'lucide-react';
import Echo from './Echo.jsx';
import { audioFor, playLinesChecked } from '../../lib/lesson/speech.js';
import { usePlayback } from '../../lib/lesson/usePlayback.js';
import { sayIn, uiLanguage } from '../../lib/uiLanguage.js';
import { useLessonLang } from '../../lib/lesson/strings.js';
import { AudioFailureNotice, SoundIcon } from './PlayButton.jsx';

export default function ConversationTools({ lektionId, lines, selectedLine, onLine, text, translate, toggleText, toggleTranslation }) {
  const [lang] = useLessonLang();
  const say = sayIn(uiLanguage(lang));
  const [slow, setSlow] = useState(false);
  const selected = Math.max(0, lines.findIndex(line => line.index === selectedLine));
  const [elapsed, setElapsed] = useState(0);
  const [fraction, setFraction] = useState(0);
  const sequence = useRef(0);
  const { state, reason, locked, play, stop } = usePlayback();
  const playing = state === 'playing' || state === 'loading';
  const complete = lines.every(line => audioFor(lektionId, 'line-' + line.index, line.de));
  const start = (repeat = false) => {
    const attempt = ++sequence.current;
    const part = repeat ? [lines[selected]] : lines;
    setElapsed(0); setFraction(0);
    const mark = index => {
      if (attempt !== sequence.current) return;
      if (index != null) { setElapsed(0); setFraction(0); }
      onLine(index);
    };
    play(() => playLinesChecked(lektionId, part, mark, { slow, onTime(time, duration) {
      if (attempt === sequence.current) {
        setElapsed(Math.floor(time));
        setFraction(duration > 0 ? Math.min(1, time / duration) : 0);
      }
    }}));
  };
  return <div className="dm-conversation" translate="no">
    {complete && <>
      <div className="dm-track" dir="ltr">
        <button type="button" aria-label={playing ? say('Stop','Stopp','إيقاف') : say('Play conversation','Dialog abspielen','استمع إلى المحادثة')}
          disabled={locked} onClick={playing ? stop : () => start()}><SoundIcon state={state} idle={Play}/></button>
        <div className="dm-wave" aria-hidden="true">
          {Array.from({ length: 44 }, (_, n) => <i key={n} data-heard={n / 44 < fraction} style={{ height: (20 + Math.abs(Math.sin(n * 1.8) * Math.cos(n * .24)) * 80) + '%' }}/>)}
        </div>
        <span>{Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2,'0')}</span>
        <b>{selected + 1} / {lines.length}</b>
      </div>
      <div className="dm-choices">
        <button type="button" disabled={locked || playing} aria-pressed={slow} onClick={() => setSlow(!slow)}>
          {slow ? say('Slow','Langsam','بطيء') : say('Normal','Normal','عادي')}
        </button>
        <button type="button" disabled={locked} onClick={() => start(true)}><Repeat1/>{say('Repeat line','Satz wiederholen','أعد الجملة')} <bdi>{selected + 1}</bdi></button>
      </div>
      <AudioFailureNotice reason={reason}/>
    </>}
    <div className="dm-choices dm-captions">
      <button type="button" aria-pressed={text} onClick={toggleText}>{text ? <EyeOff/> : <Eye/>}
        {text ? say('Hide text','Text ausblenden','أخفِ النص') : say('Show text','Text zeigen','أظهر النص')}</button>
      <button type="button" aria-pressed={translate && text} onClick={toggleTranslation}><Languages/>
        {translate && text ? say('Hide translation','Übersetzung aus','أخفِ الترجمة') : say('Show translation','Übersetzung ein','أظهر الترجمة')}</button>
    </div>
    {!text && <p className="py-3 text-center text-sm">{say('Listen first, then check the text.', 'Erst hören, dann mitlesen.', 'استمع أولًا ثم راجع النص.')}</p>}
    <Echo say={say} disabled={locked}/>
  </div>;
}
