import { FREE_LEVEL_LABEL } from '../../data/marketing.js';
import { COURSE_PRO_DAYS } from '../../data/pricing.js';
import useUiText from '../../hooks/useUiText.js';

/** Presentation only: no session, purchase-intent or entitlement dependencies. */
export default function AccountPreview() {
  const { say } = useUiText(); // Arabic comes from the catalogue, which matches the English lines
  return (
    <aside className="hidden w-full max-w-sm self-start rounded-xl border border-rule bg-nacht p-7 text-nacht-text lg:block" data-ground="nacht" aria-label={say('Your learning route', 'Ihr Lernweg')}>
      <p className="font-data text-xs font-bold uppercase tracking-widest text-siegel-deep">Deutsch, in Bewegung</p>
      <h2 className="mt-4 font-display text-dm-section">{say('Your next step has a place.', 'Ihr nächster Schritt steht fest.')}</h2>
      <ol className="mt-6 space-y-5 border-l border-nacht-rule pl-5">
        <li><strong>{say(<>{FREE_LEVEL_LABEL} · Lektion 1 is free</>, <>{FREE_LEVEL_LABEL} · Lektion 1 ist kostenlos</>)}</strong><p className="mt-1 text-sm text-nacht-muted">{say('Try the first Lektion without an account. An account lets you return to your progress.', 'Die erste Lektion geht ohne Konto. Mit einem Konto kommen Sie zu Ihrem Fortschritt zurück.')}</p></li>
        <li><strong>{say('A1.2 · continue the journey', 'A1.2 · so geht es weiter')}</strong><p className="mt-1 text-sm text-nacht-muted">{say(<>A separate course purchase keeps that level open, with {COURSE_PRO_DAYS} days of AI Practice included.</>, <>Mit dem Kauf des Kurses bleibt die Stufe für Sie offen, {COURSE_PRO_DAYS} Tage AI Practice sind dabei.</>)}</p></li>
        <li><strong>{say('AI Practice · your practice tools', 'AI Practice · Ihre Übungswerkzeuge')}</strong><p className="mt-1 text-sm text-nacht-muted">{say('The account trial and a course purchase are different choices. Creating an account does not buy a course.', 'Testzeit und Kurskauf sind zwei verschiedene Dinge. Mit dem Konto kaufen Sie noch keinen Kurs.')}</p></li>
      </ol>
      <a href="/courses/a1-2/#lesson-preview" className="mt-6 inline-block font-bold text-siegel-deep underline underline-offset-4">{say('See a real course example →', 'Ein echtes Kursbeispiel ansehen →')}</a>
    </aside>
  );
}
