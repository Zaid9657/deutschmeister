import { useEffect, useRef, useState } from 'react';
import useUiText from '../hooks/useUiText.js';
import { clearBuyIntent } from '../lib/buyIntent.js';
import { enterTaskDoor, letterSignupHref } from '../lib/taskReturn.js';
import { letterReady, whyAccount, writtenIn } from '../lib/writingCopy.js';
import Button from './ui/Button.jsx';
import Card from './ui/Card.jsx';

/**
 * Under a finished letter of somebody without an account: what the assessment
 * needs, and the way to it. A part of the page, not a pop-up; "Keep writing"
 * and Escape lead back to the text.
 *
 * Both ways out remember the task first (lib/taskReturn.js), so that the
 * confirmation e-mail or the log-in leads back to it. The text waits in this
 * browser (lib/writingDraft.js); it is in no address and in no event.
 *
 * @param {{ track: object, from: { pathname: string, search: string }, words: number, asked: number,
 *           stored: boolean, onCopy: () => Promise<boolean>, onClose: () => void }} props
 */
export default function WritingAccountAsk({ track, from, words, asked, stored, onCopy, onClose }) {
  const { lang, say } = useUiText();
  const heading = useRef(null);
  const [copied, setCopied] = useState(null);

  // The panel answers the button that was pressed: say so to a screen reader, and bring it into view on a phone.
  useEffect(() => { heading.current?.focus(); }, []);

  const remember = () => {
    // The letter is what they chose last: a checkout they left earlier must not take its place.
    clearBuyIntent();
    enterTaskDoor(from);
  };

  return (
    <Card
      as="section"
      aria-labelledby="letter-ask-title"
      {...writtenIn(lang)}
      className="mt-5 border-siegel p-5 text-start sm:p-6"
      data-letter-ask
      onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }}
    >
      <h2 id="letter-ask-title" ref={heading} tabIndex={-1} className="scroll-mt-24 font-display text-xl font-semibold leading-tight text-ink outline-none sm:text-2xl">
        {letterReady(words, lang, asked)}
      </h2>
      <p className="mt-3 text-base leading-relaxed text-graphite">{whyAccount(lang)}</p>
      <div className="mt-5 flex flex-col gap-3">
        <Button href={letterSignupHref(track)} onClick={remember} size="lg" className="w-full text-center">
          {say('Create account and assess my text', 'Konto erstellen und Text bewerten lassen', 'أنشئ حسابًا وقيّم نصّي')}
        </Button>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button to="/login" state={{ from }} onClick={remember} variant="secondary" className="w-full text-center">
            {say('I have an account', 'Ich habe schon ein Konto', 'لديّ حساب')}
          </Button>
          <Button onClick={onClose} variant="secondary" className="w-full text-center">
            {say('Keep writing', 'Ohne Bewertung weiterschreiben', 'أكمل الكتابة')}
          </Button>
        </div>
      </div>
      <p className="mt-4 text-sm leading-relaxed text-graphite">
        {stored
          ? say(
            'Open the confirmation e-mail on this device and your text is still here.',
            'Öffnen Sie die Bestätigungs-E-Mail auf diesem Gerät, dann ist Ihr Text noch da.',
            'افتح رسالة التأكيد على هذا الجهاز لتجد نصّك.',
          )
          : say(
            'This browser does not keep your text. Copy it before you create an account.',
            'Dieser Browser speichert Ihren Text nicht. Kopieren Sie ihn, bevor Sie ein Konto erstellen.',
            'لا يحفظ هذا المتصفح نصّك. انسخه قبل إنشاء الحساب.',
          )}
      </p>
      <button
        type="button"
        onClick={async () => setCopied(await onCopy() ? 'yes' : 'no')}
        className="min-h-11 text-base font-bold text-siegel underline underline-offset-2 hover:text-siegel-deep"
      >
        {say('Copy text', 'Text kopieren', 'انسخ النص')}
      </button>
      <p role="status" className="text-sm text-graphite">
        {copied === 'yes' && say('Copied.', 'Kopiert.', 'تم النسخ.')}
        {copied === 'no' && say(
          'Your text is selected. Copy it from the text field.',
          'Ihr Text ist markiert. Kopieren Sie ihn aus dem Textfeld.',
          'نصّك محدَّد. انسخه من حقل الكتابة.',
        )}
      </p>
    </Card>
  );
}
