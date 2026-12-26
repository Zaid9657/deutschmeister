import { useEffect, useState } from 'react';
import { localizePlayer } from '../../lib/course/playerArabic.js';
import './playerGuide.css';

const turns = {
  a11: ['Wie heißen Sie?', 'عرّف بنفسك لآنا.', 'Introduce yourself to Ana.', 'Ich heiße Sam. Und Sie?'],
  office: ['Wo wohnen Sie?', 'أخبر آنا في أي مدينة تسكن.', 'Tell Ana which city you live in.', 'Ich wohne in Berlin.'],
  a12: ['Wie komme ich zum Rathaus?', 'دلّ آنا على الطريق.', 'Give Ana directions.', 'Gehen Sie geradeaus und dann nach rechts.'],
  a21: ['Passt es Ihnen am Freitag?', 'اقترح على آنا ساعة تناسبك.', 'Suggest a time that works for you.', 'Ja, am Freitag um zehn passt es mir.'],
  a22: ['Bis wann muss ich antworten?', 'حدّد لآنا موعدًا للرد.', 'Give Ana a deadline.', 'Bitte geben Sie mir bis Montag Bescheid.'],
  b11: ['Wer übernimmt diese Aufgabe?', 'اعرض المساعدة وحدّد متى تبدأ.', 'Offer to help and say when you can start.', 'Ich kann das übernehmen, sobald ich zurück bin.'],
  b12: ['Das sehe ich etwas anders.', 'اطلب من آنا توضيح رأيها.', 'Ask Ana to explain her view.', 'Was genau würden Sie anders machen?'],
  b21: ['Was spricht dagegen?', 'اذكر تحفّظًا مع ذكر السبب.', 'Raise a concern and give a reason.', 'Ich habe Bedenken, weil uns die Zeit für Tests fehlt.'],
  b22: ['Können wir uns darauf einigen?', 'وافق بشرط واضح.', 'Agree on one condition.', 'Einverstanden, sofern wir die Kosten teilen.'],
};
function Turn({ code, ar }) {
  const [open, setOpen] = useState(false);
  const [show, setShow] = useState(false);
  const [prompt, arabic, english, reply] = turns[code];
  return <div className="ana-turn">
    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
      <img src="/art/a11/ana-160.webp" width="44" height="44" alt="" />
      {ar ? 'دورك مع آنا' : 'Your turn with Ana'} <span aria-hidden="true">{open ? '−' : '+'}</span>
    </button>
    {open && <div className="ana-card">
      <strong lang="de" dir="ltr">{prompt}</strong>
      <p>{ar ? arabic : english} {ar ? 'جرّب بصوتك، دون تسجيل أو تقييم.' : 'Try aloud, without recording or scoring.'}</p>
      <button type="button" aria-expanded={show} onClick={() => setShow(!show)}>{show
        ? (ar ? 'أخفِ المثال وجرّب مجددًا' : 'Hide and try again')
        : (ar ? 'قارن جوابك بمثال' : 'Compare with an example')}</button>
      {show && <p role="status" lang="de" dir="ltr">{reply}</p>}
    </div>}
  </div>;
}

export default function PlayerGuide({ host, level, language, onLanguage }) {
  const ar = language === 'ar';
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const update = () => setHash(window.location.hash);
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  useEffect(() => {
    if (ar && host.current) return localizePlayer(host.current);
  }, [ar, host]);
  const code = hash.match(/^#\/learn\/(a1[12])\//)?.[1] || level.replace('.', '') || 'a11';
  const scene = code === 'a11' && hash.includes('/a11/02/') ? 'office' : code;
  if (!turns[code] || language === 'de') return null;
  return <aside translate="no" className="ana-guide" lang={language} dir={ar ? 'rtl' : 'ltr'}>
    <Turn key={scene} code={scene} ar={ar} />
    <button type="button" className="ana-language" lang={ar ? 'en' : 'ar'} onClick={() => onLanguage(ar ? 'en' : 'ar')}>
      {ar ? 'English' : 'العربية'}
    </button>
  </aside>;
}
