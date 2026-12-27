import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Save } from 'lucide-react';
import Card from '../ui/Card.jsx';
import Button from '../ui/Button.jsx';
import { t, useLessonLang } from '../../lib/lesson/strings.js';
import { lektionPath, rememberPlace, saveProgressSignupHref, settleAsk } from '../../lib/course/saveProgressAsk.js';

// The save-progress ask at the end of a signed-out learner's first finished part
// of a Lektion (owner decision 2026-10-09; the rule and its reasons are in
// src/lib/course/saveProgressAsk.js). It is that part's pause screen for a guest
// and never a wall: "Continue without saving" goes straight on to the next part.
// Either button settles the ask for this Lektion, so it does not come back.
//
// The signup door is a plain href (the door tag is read on a page load). The
// login link is a router <Link> carrying the Lektion as `state.from`, which
// LoginPage honours in this tab. It remembers the place exactly like the
// signup door (`save`), because "I already have an account" can still turn
// into /login → /signup, or into a confirmation e-mail opened in a new tab,
// where only the stored return path and the run hand-off survive.

export default function SaveProgressAsk({ level, lektion, done, next = 2, total, onContinue }) {
  const [lang] = useLessonLang();
  const heading = useRef(null);
  const here = lektionPath(level, lektion.nr);

  // The ask replaces the screen the learner just left: say so to a screen reader.
  useEffect(() => { heading.current?.focus(); }, []);

  const settle = () => settleAsk(level, lektion.id);
  const save = () => {
    settle();
    rememberPlace({ level, lektionId: lektion.id, lektionNr: lektion.nr });
  };

  return (
    <section aria-labelledby="save-ask-title" className="flex min-h-[60vh] flex-col" data-save-ask="first">
      <header className="mb-5">
        <p className="font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-siegel">{t('session.eyebrow', lang, { done, total })}</p>
        <h1
          id="save-ask-title"
          ref={heading}
          tabIndex={-1}
          className="mt-2 font-display text-[1.375rem] font-semibold leading-tight tracking-[-0.018em] outline-none sm:text-[1.75rem]"
        >
          {t('saveAsk.title', lang)}
        </h1>
      </header>

      <Card raised edge="siegel" className="p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-siegel-wash text-siegel">
            <Save className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1 text-[0.9375rem] leading-relaxed">
            {/* What was done and what comes next, for the part that has been described (part 1 of the guided first Lektion). */}
            {done === 1 && lektion.nr === 1 && <p className="mb-3 text-ink">{t('saveAsk.done', lang)} {next === 2 && t('saveAsk.next.2', lang)}</p>}
            <p className="text-graphite">{t('saveAsk.body', lang)}</p>
          </div>
        </div>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <Button
            href={saveProgressSignupHref({ door: 'first', level, lektionNr: lektion.nr })}
            onClick={save}
            size="lg"
            className="w-full text-center sm:w-auto"
          >
            {t('saveAsk.cta', lang)}
          </Button>
          <Button
            variant="secondary"
            size="lg"
            onClick={() => { settle(); onContinue(); }}
            className="w-full text-center sm:w-auto"
          >
            {t('saveAsk.skip', lang)}
          </Button>
        </div>
        <Link
          to="/login"
          state={{ from: { pathname: here } }}
          onClick={save}
          className="mt-4 inline-block font-data text-[0.75rem] font-bold uppercase tracking-[0.13em] text-siegel hover:text-siegel-deep"
        >
          {t('save.haveAccount', lang)}
        </Link>
      </Card>
    </section>
  );
}
