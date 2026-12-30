import CharacterAvatar from '../illustrations/CharacterAvatar.jsx';
import { labelHelpSwitch, syncHelpLanguage } from '../../lib/course/helpSwitch.js';
import { anaScene, followScene } from '../../lib/course/anaScene.js';
import { useEffect, useState, useRef } from 'react';
import { localizePlayer } from '../../lib/course/playerArabic.js';
import './playerGuide.css';
import EditionSkills from './EditionSkills.jsx';
import { color } from '../../data/design-tokens.js';
import './editionLayout.css';

import { scenes as turns, pieces, fits } from '../../lib/course/anaPractice.js';


function Turn({ code, ar }) {
  const modal = useRef(null);
  const title = useRef(null);
  const [step, setStep] = useState(0);
  const [miss, setMiss] = useState(false);
  const [picked, setPicked] = useState([]);
  const [show, setShow] = useState(false);
  const [reverse, setReverse] = useState(() => Math.random() < 0.5);
  const [place, prompt, line, other, taskAr, taskEn, hintAr, hintEn, sayAr, sayEn, model] = turns[code];
  const words = line.split(' ');
  const tr = (arabic, english) => ar ? arabic : english;
  const next = n => {
    setMiss(false);
    setStep(n);
    title.current?.focus();
  };
  const close = () => modal.current?.close();
  const reset = () => {
    setStep(0);
    setMiss(false);
    setShow(false);
    setPicked([]);
    setReverse(!reverse);
  };
  const ready = picked.length === words.length;
  const label = tr('دورك مع آنا','Your turn with Ana');
  return <div className="ana-turn">
    <button type="button" aria-haspopup="dialog" onClick={() => modal.current.showModal()}>
      <CharacterAvatar name="Ana" size={44} />
      {label} <span aria-hidden="true">{ar ? '←' : '→'}</span>
    </button>
    <dialog className="ana-lab" ref={modal} aria-label={label} onClose={reset}>
      <header><CharacterAvatar name="Ana" size={44} />
        <div><strong lang="de" dir="ltr">{place}</strong><div>{tr('تدريب اختياري','Optional practice')} · <bdi>{step+1} / 3</bdi></div></div>
        <button type="button" onClick={close} aria-label={tr('العودة للدرس','Back to lesson')}>×</button>
      </header>
      <div className="ana-track" aria-hidden="true">{[0,1,2].map(i=><span key={i} data-lit={i<=step}/>)}</div>
      <div className="ana-activity">
        <h2 lang="de" dir="ltr" ref={title} tabIndex={-1}>{prompt}</h2>
        <p aria-live="polite">{[tr(taskAr,taskEn),tr('ركّب ردّك من الكلمات.','Build your reply.'),tr(sayAr,sayEn)][step]}</p>
        {step === 0 && <>
          {(reverse ? [other,line] : [line,other]).map(answer =>
            <button type="button" key={answer} lang="de" dir="ltr" className="ana-option"
              onClick={() => answer===line ? next(1) : setMiss(true)}>{answer}</button>)}
          {miss && <p role="status" className="ana-tip">{tr(hintAr,hintEn)}</p>}
        </>}
        {step === 1 && <>
          <div className="ana-reply" lang="de" dir="ltr" role="status">{picked.map(i=>words[i]).join(' ') || '…'}</div>
          <div className="ana-tiles" dir="ltr" lang="de">{pieces(line).map(i=>
            <button type="button" key={i} disabled={picked.includes(i)} onClick={()=>{
              if (!fits(line,picked,i)) { setMiss(true); return; }
              setMiss(false);
              setPicked([...picked,i]);
            }}>{words[i]}</button>)}</div>
          {miss && <p className="ana-tip" role="status">{tr('الكلمة التالية تبدأ بحرف','The next word starts with')} <bdi>{words[picked.length][0]}</bdi></p>}
          {ready && <button type="button" className="ana-primary" onClick={()=>next(2)}>{tr('أحسنت! جرّبها بصوتك','Well done! Try it aloud')}</button>}
        </>}
        {step === 2 && <>
          <small>{tr('جرّب بصوتك، دون تسجيل أو تقييم.','Try aloud, without recording or scoring.')}</small>
          {show && <p role="status" className="ana-reply" lang="de" dir="ltr">{model}</p>}
          <button type="button" className={show?'':'ana-primary'} aria-expanded={show} onClick={()=>setShow(!show)}>
            {show ? tr('أخفِ المثال وجرّب مجددًا','Hide and try again') : tr('قارن جوابك بمثال','Compare with an example')}</button>
          <button type="button" className={show?'ana-primary':''} onClick={close}>{tr('تابع الدرس','Continue lesson')}</button>
        </>}
      </div>
    </dialog>
  </div>;
}
export default function PlayerGuide({ host, level, language, onLanguage, unit, skill }) {
  const ar = language === 'ar';
  const [scene, setScene] = useState(() => anaScene(level, window.location.hash));
  useEffect(() => {
    if (host.current) return followScene(host.current, level, setScene);
  }, [host, level]);
  useEffect(() => {
    if (!host.current) return;
    syncHelpLanguage(host.current, language, window.__dmEdition?.local);
    return ar ? localizePlayer(host.current) : labelHelpSwitch(host.current, language);
  }, [ar, host, language]);
  if (!turns[scene]) return null;
  return <>
    {unit && <EditionSkills key={unit.run || unit.level + ':' + unit.chapter} host={host} language={language} unit={unit} current={skill} scene={scene} colors={color}/>}
    {language !== 'de' && <aside translate="no" className="ana-guide" lang={language} dir={ar ? 'rtl' : 'ltr'}>
    <Turn key={scene} code={scene} ar={ar} />
    <button type="button" className="ana-language" lang={ar ? 'en' : 'ar'} onClick={() => onLanguage(ar ? 'en' : 'ar')}>
      {ar ? 'English' : 'العربية'}
    </button>
  </aside>}
  </>;
}
