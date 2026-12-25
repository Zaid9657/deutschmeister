import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { supabase } from '../utils/supabase';
import { EMAIL_CODE_ENABLED } from '../config/emailCode.js';
import { verifyEmailCode } from '../lib/emailCode.js';
import useUiText from '../hooks/useUiText.js';
import Button from './ui/Button.jsx';

/**
 * One field for the code from the confirmation e-mail. Renders nothing while
 * EMAIL_CODE_ENABLED is off. `onStart` runs before the code is checked (the
 * page then knows that a sign-in that follows happened here), `onRefused` when
 * it did not work, `onConfirmed` once the learner is signed in.
 */
export default function EmailCodeForm({
  email, onStart, onConfirmed, onRefused, loginTo = '/login', loginState, client = supabase, enabled = EMAIL_CODE_ENABLED,
}) {
  const { say } = useUiText();
  const [code, setCode] = useState('');
  const [answer, setAnswer] = useState('idle'); // 'idle' | 'checking' | what verifyEmailCode returned

  if (!enabled || !email) return null;

  const submit = async (event) => {
    event.preventDefault();
    if (answer === 'checking') return;
    setAnswer('checking');
    onStart?.();
    const result = await verifyEmailCode({ client, email, code, enabled });
    if (result === 'confirmed') {
      onConfirmed?.();
      return;
    }
    onRefused?.();
    setAnswer(result);
  };

  const problem = {
    incomplete: say('Enter the whole code. It has 6 to 10 digits.', 'Geben Sie den ganzen Code ein. Er hat 6 bis 10 Ziffern.', 'أدخل الرمز كاملًا. يتكوّن من 6 إلى 10 أرقام.'),
    refused: say('This code did not work. Use the code in the newest email.', 'Dieser Code hat nicht funktioniert. Nehmen Sie den Code aus der neuesten E-Mail.', 'لم يعمل هذا الرمز. استخدم الرمز الموجود في أحدث رسالة.'),
    wait: say('Too many tries. Wait a minute, then try again.', 'Zu viele Versuche. Warten Sie eine Minute und versuchen Sie es dann noch einmal.', 'محاولات كثيرة. انتظر دقيقة ثم حاول مرة أخرى.'),
    failed: say('The code could not be checked. Check your connection and try again.', 'Der Code konnte nicht geprüft werden. Prüfen Sie Ihre Verbindung und versuchen Sie es noch einmal.', 'تعذّر التحقق من الرمز. تحقق من اتصالك وحاول مرة أخرى.'),
  }[answer];

  return (
    <form onSubmit={submit} noValidate className="mb-6 text-start" data-email-code>
      <label htmlFor="email-code" className="mb-1 block text-sm font-bold text-ink">
        {say('Code from the email', 'Code aus der E-Mail', 'الرمز من الرسالة')}
      </label>
      <p id="email-code-help" className="mb-2 text-sm text-graphite">
        {say('Type the code here instead of opening the link.', 'Geben Sie den Code hier ein, statt den Link zu öffnen.', 'اكتب الرمز هنا بدلًا من فتح الرابط.')}
      </p>
      <div className="flex flex-wrap gap-2">
        <input
          id="email-code"
          name="one-time-code"
          type="text"
          autoComplete="one-time-code"
          inputMode="numeric"
          dir="ltr"
          translate="no"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? 'email-code-error' : 'email-code-help'}
          className="min-w-0 flex-1 basis-40 rounded-clay border border-rule bg-white px-4 py-3 text-base text-ink focus:border-siegel transition-colors"
        />
        <Button type="submit" disabled={answer === 'checking'}>
          {answer === 'checking' && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
          {say('Confirm', 'Bestätigen', 'تأكيد')}
        </Button>
      </div>
      {problem && (
        <p id="email-code-error" role="alert" className="mt-2 text-sm font-semibold text-coral-accessible">
          {problem}
          {answer === 'refused' && <>{' '}
            {say('Already confirmed?', 'Schon bestätigt?', 'أكّدت بريدك من قبل؟')}{' '}
            <Link to={loginTo} state={loginState} className="underline underline-offset-2">{say('Try logging in.', 'Versuchen Sie, sich anzumelden.', 'جرّب تسجيل الدخول.')}</Link>
          </>}
        </p>
      )}
    </form>
  );
}
