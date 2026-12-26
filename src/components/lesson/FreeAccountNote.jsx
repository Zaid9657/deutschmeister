import { PRO_INCLUDED_SESSION_MINUTES, TRIAL_DAYS, TRIAL_SPEAKING_SESSIONS } from '../../data/marketing.js';
import { lessonAiSignupHref, placeOfLektion, rememberPlace } from '../../lib/course/saveProgressAsk.js';
import { t, useLessonLang } from '../../lib/lesson/strings.js';

/**
 * What a visitor without an account reads at an AI step of the lesson BEFORE they tap anything (2026-12-26):
 * that it needs a free account, what the account gives here, and one way there that leads back to this place.
 *
 * `door` is a key of LESSON_AI_DOORS and names the sentence (`free.<door>`). The link is a plain href: the door's
 * tag is read on a page load (public/attribution.js). The click remembers the Lektion (returnPath.js); the run itself
 * is in localStorage and opens again at this step (runState.js). `text` replaces the sentence, `quiet` is the small
 * line under a single say-aloud sentence.
 */
export default function FreeAccountNote({ door, lektionId, text = null, quiet = false, className = '' }) {
  const [lang] = useLessonLang();
  const place = placeOfLektion(lektionId);
  const words = text || t(`free.${door}`, lang, { sessions: TRIAL_SPEAKING_SESSIONS, minutes: PRO_INCLUDED_SESSION_MINUTES, days: TRIAL_DAYS });
  const link = place && (
    <a
      href={lessonAiSignupHref({ door, level: place.level, lektionNr: place.lektionNr })}
      onClick={() => rememberPlace(place)}
      className={`${quiet ? '' : 'inline-flex min-h-11 items-center '}font-bold text-siegel-deep underline underline-offset-2 hover:text-ink`}
    >
      {t('free.link', lang)}
    </a>
  );
  if (quiet) return <p data-free-account={door} className={`text-xs leading-relaxed text-graphite ${className}`}>{words} {link}</p>;
  return (
    <div data-free-account={door} className={`text-[0.875rem] leading-relaxed text-graphite ${className}`}>
      <p>{words}</p>
      {place && <p className="flex flex-wrap items-center gap-x-3">{link}<span>{t('free.kept', lang)}</span></p>}
    </div>
  );
}
