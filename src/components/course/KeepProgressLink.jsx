import { keepProgressSignupHref, rememberPlace } from '../../lib/course/saveProgressAsk.js';
import { sayIn } from '../../lib/uiLanguage.js';

/**
 * The free step beside a purchase, for a visitor (2026-12-26): one quiet line, never a second filled button.
 * It says what the account does with the free lesson: the merge after sign-in is localProgress.js, the review of
 * the lesson's words needs an account (ReviewPage.jsx). A plain href, because the door's tag is read on a page load.
 */
export default function KeepProgressLink({ door, level, lang, className = '' }) {
  const say = sayIn(lang);
  return (
    <p className={`text-sm leading-relaxed text-graphite ${className}`} data-keep-progress={door}>
      <a href={keepProgressSignupHref({ door, level })} onClick={() => rememberPlace({ level })}
        className="inline-flex min-h-11 items-center font-bold text-siegel-deep underline underline-offset-2 hover:text-ink">
        {say('Or keep your progress with a free account', 'Oder den Fortschritt mit einem kostenlosen Konto behalten', 'أو احتفظ بتقدّمك بحساب مجاني')}
      </a>
      <span className="block">{say('Lesson 1 stays with you on every device, and its words come back for review.', 'Lektion 1 bleibt auf jedem Gerät bei Ihnen, und ihre Wörter kommen zur Wiederholung zurück.', 'يبقى الدرس 1 معك على كل جهاز، وتعود كلماته للمراجعة.')}</span>
    </p>
  );
}
