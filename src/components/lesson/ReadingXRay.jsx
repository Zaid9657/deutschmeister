import { lazy, Suspense, useState } from 'react';
import { Scan } from 'lucide-react';
import useUiText from '../../hooks/useUiText.js';

const SentenceXRay = lazy(() => import('../../pages/SentenceXRay.jsx'));

// Never put a lesson text in a URL. The learner stays on the current item,
// and the analyser treats this as private input rather than a shared example.
export default function ReadingXRay({ text }) {
  const { lang, say } = useUiText();
  const [open, setOpen] = useState(false);
  const [visited, setVisited] = useState(false);
  // A1 passages also contain headings, greetings, menus and speaker labels.
  // Offer complete utterances, not isolated prices or names.
  const lines = text.replace(/([.!?])\s+(?:–\s+)?(?=[A-ZÄÖÜ„])/gu, '$1\n').split(/\n+/u)
    .map((s) => s.trim().replace(/^.{1,32}: (?=[A-ZÄÖÜ])/u, ''))
    .filter((s) => s.length <= 500 && /[.?!]$/u.test(s) && s.match(/\p{L}+/gu)?.length >= 3
      && !/^(?:Hallo|Guten|Liebe|Lieber) /u.test(s));
  if (!lines.length) return null;
  return (
    <div lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'} className="border-t border-rule pt-3">
      <button type="button" aria-expanded={open} aria-controls="reading-xray"
        className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-siegel"
        onClick={() => { setVisited(true); setOpen(!open); }}>
        <Scan size={17} aria-hidden="true" />
        {open
          ? say('Back to reading', 'Zurück zum Text', 'العودة إلى القراءة')
          : say('Sentence X-Ray · Explore a sentence', 'Satzanalyse · Satz auswählen', 'تحليل جملة من النص · X-Ray')}
      </button>
      <div id="reading-xray" hidden={!open}>
        {visited && <Suspense fallback={<p role="status">{say('Loading…', 'Laden…', 'جارٍ التحميل…')}</p>}>
          <SentenceXRay lessonSentences={lines} />
        </Suspense>}
      </div>
    </div>
  );
}
