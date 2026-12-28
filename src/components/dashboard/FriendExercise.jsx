import { useRef, useState } from 'react';
import { Coffee, Copy, Download, Share2, Users } from 'lucide-react';
import useUiText from '../../hooks/useUiText.js';
import Button from '../ui/Button.jsx';

// Only these public exercise keys travel in a link. Never copy the account URL,
// an incoming referral code, a learner's name or their course selection.
const scenes = [
  { id: 'cafe', art: 3, label: ['At the café', 'Im Café', 'في المقهى'], question: 'Was möchten Sie?' },
  { id: 'work', art: 5, label: ['At work', 'Bei der Arbeit', 'في العمل'], question: 'Warum gerade dieser Vorschlag?' },
  { id: 'start', art: 2, label: ['Introductions', 'Kennenlernen', 'التعارف'], question: 'Wie heißen Sie?' },
];

const dialogue = [
  ['A', 'Was möchten Sie trinken?'],
  ['B', 'Einen Kaffee, bitte.'],
  ['A', 'Mit Milch?'],
  ['B', 'Ja, bitte. Vielen Dank!'],
];

// This is an open, text-only activity. Neither partner needs to sign in or
// follow a link. The share sheet receives only the words shown here.
function CoffeePractice({ say }) {
  const [manual, setManual] = useState(false);
  const [copied, setCopied] = useState(false);
  const title = say('Café practice for two', 'Zu zweit im Café üben', 'تمرين لشخصين في المقهى');
  const instructions = say(
    'A takes the order. B orders a drink. Then switch roles and try tea instead of coffee.',
    'A nimmt die Bestellung auf. B bestellt ein Getränk. Tauschen Sie die Rollen und bestellen Sie Tee statt Kaffee.',
    'الأول بياخد الطلب والثاني بطلب مشروب. بدّلوا الأدوار وجرّبوا تطلبوا شاي بدل القهوة.'
  );
  const text = [title, instructions, '', ...dialogue.map(([role, words]) => role + ' · ' + words)].join('\n');
  const share = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  async function send() {
    setCopied(false);
    setManual(false);
    try {
      if (share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        setCopied(true);
      }
    } catch (error) {
      if (!share || error?.name !== 'AbortError') setManual(true);
    }
  }
  return <section className="mb-4 grid items-center gap-4 rounded-2xl border border-rule bg-siegel-wash p-5 sm:grid-cols-2" data-pair-practice>
    <div className="min-w-0">
      <h2 className="flex items-center gap-2 text-lg font-bold text-siegel-deep"><Coffee size={20} aria-hidden="true" />{title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-graphite">{instructions}</p>
    </div>
    <ol dir="ltr" lang="de" className="space-y-2 rounded-xl bg-white p-4 text-start text-ink">
      {dialogue.map(([role, words]) => <li key={words} className="flex items-baseline gap-2">
        <b className="text-siegel-deep">{role}</b><span>{words}</span>
      </li>)}
    </ol>
    <div className="flex flex-wrap gap-2 sm:col-span-2">
      <Button variant="secondary" size="sm" onClick={send}>
        {share ? <Share2 size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
        {share ? say('Share the dialogue', 'Dialog teilen', 'شارك الحوار') : say('Copy the dialogue', 'Dialog kopieren', 'انسخ الحوار')}
      </Button>
      <a className="inline-flex min-h-11 items-center gap-2 px-2 text-sm font-bold text-siegel-deep underline underline-offset-4"
        download="Bremen-Cafe.txt" href={'data:text/plain;charset=utf-8,' + encodeURIComponent(text)}>
        <Download size={16} aria-hidden="true" />{say('Save as text', 'Als Text speichern', 'نزّل الحوار كنص')}
      </a>
    </div>
    <p role="status" className="empty:hidden text-sm font-bold sm:col-span-2">
      {copied && say('Dialogue copied.', 'Dialog kopiert.', 'نسخت الحوار.')}
      {manual && say('Select and copy the dialogue below.', 'Kopieren Sie den Dialog unten.', 'حدّد الحوار بالأسفل وانسخه.')}
    </p>
    {manual && <textarea readOnly value={text} aria-label={title} onFocus={event => event.currentTarget.select()}
      rows={8} dir="auto" className="w-full rounded-xl border border-rule bg-white p-3 sm:col-span-2" />}
  </section>;
}

export default function FriendExercise({ firstLessonDone = false }) {
  const { lang, say } = useUiText();
  const [scene, choose] = useState(() => {
    const requested = new URLSearchParams(window.location?.search).get('scene');
    return scenes.find(item => item.id === requested) || scenes[0];
  });
  const [notice, setNotice] = useState('');
  const [pending, setPending] = useState(false);
  const field = useRef(null);
  const origin = window.location?.origin;
  if (!origin || origin === 'null') return null;
  const link = origin + (lang === 'ar' ? '/ar/' : '/') + '?scene=' + scene.id + '&ref=friend';
  const title = say('Try a free German exercise', 'Eine kostenlose Deutschübung ausprobieren', 'جرّب تمرين ألماني مجاني');

  async function send(native) {
    setPending(true);
    setNotice('');
    try {
      if (native) {
        await navigator.share({ title, text: title, url: link });
      } else {
        await navigator.clipboard.writeText(link);
        setNotice(say('Link copied.', 'Link kopiert.', 'نسخت الرابط.'));
      }
    } catch (error) {
      if (native && error?.name === 'AbortError') return;
      field.current?.focus();
      field.current?.select();
      setNotice(say('Select and copy the link above.', 'Kopieren Sie den Link oben.', 'حدّد الرابط بالأعلى وانسخه.'));
    } finally {
      setPending(false);
    }
  }

  return <div lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
    {firstLessonDone && <CoffeePractice say={say} />}
    <details className="mb-6 rounded-2xl border border-rule bg-white px-4 sm:px-6">
    <summary className="cursor-pointer py-4 font-extrabold text-siegel-deep">
      <Users aria-hidden="true" size={19} className="mx-2 inline" />
      {say('Try a free exercise with a friend', 'Gemeinsam eine kostenlose Übung lösen', 'جرّب تمرين مجاني مع صديق')}
    </summary>
    <div className="grid items-center gap-5 border-t border-rule py-5 sm:grid-cols-[1.25fr_1fr]">
      <div className="min-w-0">
        <fieldset disabled={pending}>
          <legend className="text-sm font-bold text-graphite">{say('Choose the scene your friend will see.', 'Welche Szene möchten Sie teilen?', 'اختار الموقف اللي رح يشوفه صديقك.')}</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {scenes.map(item => <label key={item.id} className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-3 text-sm font-bold ${item === scene ? 'border-siegel bg-siegel-wash' : 'border-rule'}`}>
              <input type="radio" name="friend-scene" value={item.id} checked={item === scene} className="accent-siegel" onChange={() => { choose(item); setNotice(''); }} />
              {say(...item.label)}
            </label>)}
          </div>
        </fieldset>
        <input readOnly ref={field} value={link} dir="ltr" onFocus={event => event.currentTarget.select()}
          aria-label={say('Exercise link', 'Link zur Übung', 'رابط التمرين')} className="mt-4 min-h-11 w-full rounded-lg border border-rule bg-paper px-3 text-base text-ink" />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" disabled={pending} onClick={() => send(false)}>
            <Copy size={16} aria-hidden="true" />{say('Copy link', 'Link kopieren', 'انسخ الرابط')}
          </Button>
          {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && <Button size="sm" variant="secondary" disabled={pending} onClick={() => send(true)}>
            <Share2 size={16} aria-hidden="true" />{say('Share', 'Teilen', 'شارك')}
          </Button>}
        </div>
        <p role="status" className="mt-1 text-sm font-bold text-siegel-deep">{notice}</p>
      </div>
      <figure className="flex items-center gap-4 rounded-xl bg-siegel-wash p-3 sm:flex-col sm:text-center">
        <img loading="lazy" src={'/bremen/journey/' + scene.art + '.webp'} alt="" className="aspect-square w-20 rounded-lg object-cover sm:aspect-[2/1] sm:w-full" />
        <figcaption className="text-lg font-bold text-siegel-deep" lang="de" dir="ltr">{scene.question}</figcaption>
      </figure>
    </div>
    </details>
  </div>;
}
