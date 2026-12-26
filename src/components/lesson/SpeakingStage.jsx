import { TaskArabicHelp } from './ArabicHelp.jsx';
import FreeAccountNote from './FreeAccountNote.jsx';
import { useAuth } from '../../contexts/AuthContext';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Mic, SkipForward } from 'lucide-react';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import Chip from '../ui/Chip.jsx';
import StageShell from './StageShell.jsx';
import ReadAloudLine from './ReadAloudLine.jsx';
import { saveCourseContext } from '../../lib/courseFlow.js';
import { speakingSummary } from '../../lib/lesson/skillStatus.js';
import { speechLine, t, useLessonLang } from '../../lib/lesson/strings.js';

/**
 * Stage 5 — Sprechen. Two halves:
 *  - read-aloud: hear the model, say it, and get the line back word by word
 *    (ReadAloudLine → netlify/functions/score-readaloud). The number is word
 *    recognition and is labelled *Verständlichkeit*, never "Aussprache". Where
 *    the microphone, the sign-in or the scorer is unavailable the line falls
 *    back to the honest self-confirm this stage used to be — a fake score
 *    would be worse than none.
 *  - the open prompt hands over to the existing speaking coach, which DOES
 *    grade a conversation, carrying the Goethe Teil and the mission. The
 *    course context is saved first so the coach shows the return bar back
 *    into this lesson.
 *
 * The prop contract with LessonPlayerPage: onBack / onDone, plus `onReport`,
 * which receives what this run measured (skillStatus.speakingSummary) when the
 * learner moves on — skipped, self-confirmed or recognised — so the recap can
 * say it instead of letting one Gold imply it.
 *
 * THE TRIP TO THE COACH (2026-10-25). "Speak freely" is a full page load, and
 * the line results lived only here: on the way back every line was idle again,
 * so the learner recorded each one again (spending scoring allowance) or skipped,
 * and the recap said speaking was skipped although it had been measured. Every
 * result now goes to `onProgress(results)` as it is recorded — the player keeps
 * it in the run snapshot (runState `readAloud`) — and comes back as
 * `initialResults`: a line measured before shows what was measured, and Next is
 * open. Recording it again replaces it.
 *
 * THE WAY OUT. The primary stays disabled until every read-aloud line is
 * confirmed or scored — but a learner without a microphone, or without the
 * nerve on day one, used to have only "Back" here and looped into the
 * dictation. "Skip for now" (secondary) calls the same onDone without
 * confirming anything: no result is recorded for the unconfirmed lines, so
 * nothing is logged as said or as correct — the accuracy figure counts
 * practice responses only (LessonPlayerPage.recordResult), and a skipped line
 * is simply absent from it. Skipped ≠ correct, and skipped ≠ wrong.
 */
export default function SpeakingStage({ stage, level, code, lektion, onBack, onDone, onReport, initialResults = null, onProgress }) {
  const [results, setResults] = useState(() => ({ ...(initialResults || {}) }));
  // Lines recorded on THIS visit show their result in ReadAloudLine itself; a result that came back
  // with the run is said under its line (ReadAloudLine starts idle — it keeps no history).
  const [recordedNow, setRecordedNow] = useState(() => new Set());
  const [lang] = useLessonLang();
  // Signed out: both halves say what they need before anything is tapped, each once, with one way to the account.
  const { user, loading: authLoading } = useAuth();
  const visitor = !authLoading && !user;
  const lines = stage.readAloud || [];
  const open = stage.open;
  const allDone = lines.every((l) => results[l.index] !== undefined);

  const recordResult = useCallback((index, result) => {
    setResults((prev) => ({ ...prev, [index]: result }));
    setRecordedNow((prev) => new Set(prev).add(index));
  }, []);

  // Each recorded result goes to the run snapshot as it happens — not only on Next, which the trip
  // to the coach never reaches.
  const reported = useRef(results);
  useEffect(() => {
    if (results === reported.current) return;
    reported.current = results;
    if (typeof onProgress === 'function') onProgress(results);
  }, [results, onProgress]);

  const finish = () => {
    if (typeof onReport === 'function') onReport(speakingSummary(lines.length, results));
    onDone();
  };

  // /speaking is a prerendered route, so the hand-off carries its slash (CLAUDE.md trailing-slash
  // rule): the slashless form paid a canonical redirect on this full page load.
  const speakingHref = open
    ? `/speaking/?level=${encodeURIComponent(level)}${open.missionOrder && open.teil !== 'Sprechen üben' ? `&mission=${open.missionOrder}` : ''}`
    : `/speaking/?level=${encodeURIComponent(level)}`;

  const goSpeak = () => {
    // The task travels with the hand-off. Four A1.1 Lektionen have no
    // `missionOrder`, so speakingHref carries no &mission=… and the coach page
    // would otherwise show a generic mission instead of the prompt the learner
    // just read two lines above (DaF review #4, MAJOR "missionOrder null").
    saveCourseContext({
      level,
      code: code || String(level).toUpperCase(),
      itemId: lektion.id,
      title: lektion.title,
      returnTo: `/course/${level}/l/${lektion.nr}`,
      openPrompt: open ? open.promptDe || null : null,
      openTeil: open ? open.teil || null : null,
      hintWords: open && Array.isArray(open.hintWords) ? open.hintWords : [],
      anrede: open ? open.anrede || 'Sie' : 'Sie',
    });
    window.location.assign(speakingHref);
  };

  return (
    <StageShell stage={stage}
      eyebrow={t('stage.speaking.eyebrow', lang)}
      part={stage.part}
      title={t('stage.speaking.title', lang)}
      onBack={onBack}
      primaryLabel={t('action.next', lang)}
      onPrimary={finish}
      primaryDisabled={lines.length > 0 && !allDone}
      secondary={
        lines.length > 0 && !allDone ? (
          <button
            type="button"
            onClick={finish}
            className="inline-flex items-center gap-1.5 rounded-pill border border-rule bg-white px-3 py-1.5 text-[0.8125rem] font-bold text-graphite hover:border-siegel hover:text-siegel-deep"
          >
            <SkipForward className="h-4 w-4" aria-hidden="true" /> {t('speaking.skip', lang)}
          </button>
        ) : null
      }
    >
      {visitor && lines.length > 0 && <FreeAccountNote door="readaloud" lektionId={lektion.id} className="mb-4" />}
      <ul className="space-y-3">
        {lines.map((l) => (
          <li key={`read-${l.index}`}>
            <ReadAloudLine
              lektionId={lektion.id}
              lineKey={`line-${l.index}`}
              text={l.de}
              speaker={l.speaker}
              keepVoice
              accountNote={false}
              onResult={(result) => recordResult(l.index, result)}
            />
            {results[l.index] && !recordedNow.has(l.index) && (
              <p className="mt-1.5 flex items-center gap-1.5 text-[0.8125rem] font-bold text-siegel-deep">
                <Check className="h-4 w-4" aria-hidden="true" />
                {results[l.index].usedMic && typeof results[l.index].pct === 'number'
                  ? speechLine(results[l.index].pct, lang)
                  : t('speaking.said', lang)}
              </p>
            )}
          </li>
        ))}
      </ul>

      {open && (
        <Card tone="wash" className="mt-5 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone="label">{open.teil || t('speaking.teilDefault', lang)}</Chip>
            {(open.hintWords || []).map((w) => (
              <Chip key={w} tone="quiet" className="normal-case" lang="de">{w}</Chip>
            ))}
          </div>
          <p className="mt-3 text-[1.0625rem] font-semibold text-ink" lang="de">{open.promptDe}</p>
          {lang !== 'de' && open.promptEn && <p className="mt-1 text-[0.9375rem] leading-relaxed text-graphite">{open.promptEn}</p>}
          <TaskArabicHelp taskEn={open.promptEn} />
          {visitor ? <FreeAccountNote door="speaking" lektionId={lektion.id} className="mt-3 border-t border-rule pt-3" /> : (
            <>
              <p className="mt-2 text-[0.875rem] text-graphite">
                {t('speaking.coachLead', lang)}
              </p>
              <div className="mt-4">
                <Button onClick={goSpeak} variant="secondary">
                  <Mic className="h-4 w-4" aria-hidden="true" /> {t('speaking.speakFree', lang)}
                </Button>
              </div>
            </>
          )}
        </Card>
      )}
    </StageShell>
  );
}

/** Shared optional exchange: the coach owns speaking, this card only self-reflection. */
export function PersonalExchange({ task, context, storageKey }) {
  const [lang] = useLessonLang();
  const [reflected, setReflected] = useState(() => {
    try { return sessionStorage.getItem(storageKey) === 'yes'; } catch { return false; }
  });
  const reflect = value => {
    setReflected(value);
    try { sessionStorage.setItem(storageKey, value ? 'yes' : 'no'); } catch { /* Optional self-check stays local to this visit. */ }
  };
  const openCoach = () => {
    saveCourseContext(context);
    window.location.assign('/speaking/?level=' + encodeURIComponent(context.level));
  };
  return (
    <Card className="mb-6 mt-6 p-5 sm:p-6" id="checkpoint-conversation">
      <h2 className="font-display text-xl text-ink">{t('checkpoint.exchange.title', lang)}</h2>
      <p className="mt-2 text-sm leading-relaxed text-graphite">{t('checkpoint.exchange.lead', lang)}</p>
      <p className="mt-3 font-semibold text-ink" lang="de">{task.promptDe}</p>
      {lang !== 'de' && <p className="mt-1 text-sm leading-relaxed text-graphite">{task.promptEn}</p>}
      <TaskArabicHelp taskEn={task.promptEn} />
      <Button variant="secondary" className="mt-4" onClick={openCoach}><Mic className="h-4 w-4" aria-hidden="true" />{t('checkpoint.exchange.open', lang)}</Button>
      <p className="mt-2 text-sm text-graphite">{t('checkpoint.exchange.return', lang)}</p>
      <label className="mt-4 flex min-h-11 cursor-pointer items-start gap-3 text-sm text-ink">
        <input className="mt-1 h-4 w-4 shrink-0 accent-siegel" type="checkbox" checked={reflected} onChange={event => reflect(event.target.checked)} />
        <span>{t('checkpoint.exchange.self', lang)}</span>
      </label>
      <p className="mt-2 text-sm text-graphite">{t('checkpoint.exchange.honest', lang)}</p>
    </Card>
  );
}
