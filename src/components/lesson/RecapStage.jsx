import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, BookOpen, Target, CalendarClock, Headphones, Mic, Check, Circle } from 'lucide-react';
import Card from '../ui/Card.jsx';
import GuideOtter from '../illustrations/GuideOtter.jsx';
import Chip from '../ui/Chip.jsx';
import StageShell from './StageShell.jsx';
import WordsLearnedCards from './WordsLearnedCards.jsx';
import { accuracyPercent } from '../../lib/lesson/mastery.js';
import { fetchLektionReviewDueAt } from '../../services/reviewService.js';
import { recapReviewSchedule } from '../../lib/review/recapSchedule.js';
import { useAuth } from '../../contexts/AuthContext';
import { useSubscription } from '../../contexts/SubscriptionContext';
import { shouldShowLessonEndOffer } from '../../lib/course/lessonEndOffer.js';
import { hasRecording } from '../../lib/listeningRecording.js';
import { fittingExtra } from '../../lib/course/extraPractice.js';
import CourseOfferCard from '../course/CourseOfferCard.jsx';
import SaveProgressCard from '../course/SaveProgressCard.jsx';
import { lessonDateFormat, t, useLessonLang } from '../../lib/lesson/strings.js';
import { curriculumFor } from '../../data/curricula/index.js';
import { recapCanDo } from '../../lib/course/canDo.js';
import { clearVoices, readVoices } from '../../lib/lesson/voiceKeep.js';
import { supabase } from '../../utils/supabase.js';
import { checkSpeakingSupport } from '../speaking/mediaSupport.js';
import { SOCIAL_LINKS } from '../../data/navigation.js';
import { SOCIAL_ICONS } from '../socialIcons.js';
import { trackSocialClicked } from '../../lib/funnelTracking.js';

/**
 * Stage 8 — Recap. OUTCOME FIRST (Wave 1, 2026-10-14): what the learner can do
 * now — the Lektion's own can-do lines — and when it comes back; then one
 * learning action, the next thing on the path. At the last free Lektion,
 * learners without the course get one Buy action below the can-dos and a
 * neutral way back to the course home. Owners keep the next-lesson action.
 * Everything that measures the run (the
 * mastery label, first-try accuracy, the four skill lines, the words and the
 * grammar point) and the extras sit in one closed <details>, so the screen
 * reads as an ability, not a score sheet. No XP, no hearts, no league
 * (standard §4, "Skip"). The words come back in the course review — the one
 * review destination; the "add to my vocab deck" button that sent them to a
 * second, separate deck is gone.
 *
 * The save-card exception remains: a SIGNED-OUT learner also gets the
 * save-progress card (P4, "first lesson before sign-up"). It is not a wall —
 * the primary action remains available — and it appears
 * only here, after the work is done, because that is the one moment the ask is
 * about something the learner already owns. The lesson is in localStorage by
 * the time this renders (LessonPlayerPage's recap effect).
 */
/** The text for one skillStatus line: `recap.skill.<skill>.<state>` with its numbers. */
function skillText(line, lang) {
  const pct = typeof line.pct === 'number' ? accuracyPercent(line.pct) : null;
  const state = line.skill === 'writing' && line.state === 'self-checked' && line.limitReached ? 'self-checked-limit' : line.state;
  return t(`recap.skill.${line.skill}.${state}`, lang, { ...line, pct });
}

export default function RecapStage({ checkShown = null, stage, accuracy, status, skills = [], sync = null, onRetrySync, nextLabel, onNext, onCourseHome, level }) {
  const { user, loading: authLoading } = useAuth();
  const { hasFullCourse, loading: subscriptionLoading } = useSubscription();
  const [lang] = useLessonLang();
  const pct = accuracyPercent(accuracy);
  const [reviewDueAt, setReviewDueAt] = useState(null);
  const review = recapReviewSchedule(reviewDueAt);
  const date = lessonDateFormat(lang, { day: 'numeric', month: 'long' });

  // "Go deeper": the Lektion this recap belongs to, found by reference — the
  // player hands the stage its Lektion's OWN wortfeld array unchanged
  // (buildLesson.js: `wortfeld: lektion.wortfeld || []`), so matching on that
  // reference finds the Lektion without needing buildLesson.js or
  // LessonPlayerPage.jsx to carry a new field.
  const curriculum = level ? curriculumFor(level) : null;
  const lektion = useMemo(
    () => curriculum?.lektionen?.find((l) => l.wortfeld === stage.wortfeld) || null,
    [curriculum, stage.wortfeld],
  );
  const ownsCourse = user ? hasFullCourse(level) : false;
  const showOffer = shouldShowLessonEndOffer({ level, lektion, hasFullCourse: ownsCourse, authLoading, subscriptionLoading });
  // Keep the next-lesson handoff closed while access is still being resolved.
  const courseHomePrimary = shouldShowLessonEndOffer({ level, lektion, hasFullCourse: ownsCourse, authLoading: false, subscriptionLoading: false });

  useEffect(() => {
    setReviewDueAt(null);
    if (!user || !lektion || sync !== 'synced') return undefined;
    let cancelled = false;
    fetchLektionReviewDueAt(user.id, lektion, level)
      .then((dueAt) => { if (!cancelled) setReviewDueAt(dueAt); })
      .catch(() => { /* no date promised without a saved schedule */ });
    return () => { cancelled = true; };
  }, [user, lektion, level, sync]);

  // The two pieces the curriculum names for this Lektion, each by a lookup of its own row: only a piece whose level
  // and length fit is recommended (extraPractice.js). Fail-soft like every other service call here: no row, no
  // length or an error — nothing is recommended, and nothing breaks.
  const [extras, setExtras] = useState({ listening: null, reading: null });
  useEffect(() => {
    let cancelled = false;
    setExtras({ listening: null, reading: null });
    const { listeningExercise, readingOrder } = lektion?.links || {};
    const look = async (kind, query, kept = (rows) => rows) => {
      const { data, error } = await query.limit(1);
      if (error) { console.error(`[RecapStage] ${kind} lookup:`, error.message); return; }
      const extra = fittingExtra({ kind, level, lektionNr: lektion.nr, row: kept(data || [])[0] || null });
      if (!cancelled) setExtras((prev) => ({ ...prev, [kind]: extra }));
    };
    if (level && listeningExercise != null) {
      look('listening', supabase.from('listening_exercises').select('level, exercise_number, title, total_duration_seconds, status')
        .ilike('level', level).eq('exercise_number', listeningExercise), (rows) => rows.filter(hasRecording)).catch(() => {});
    }
    if (level && readingOrder != null) {
      look('reading', supabase.from('reading_lessons').select('id, level, title_de, estimated_reading_time, word_count')
        .eq('level', String(level).toLowerCase()).eq('order_index', readingOrder)).catch(() => {});
    }
    return () => { cancelled = true; };
  }, [level, lektion]);

  // Same query shape SpeakingStage.jsx hands the player for the in-lesson
  // "open" speaking task: `/speaking/?level=<level>&mission=<missionOrder>` — with the slash,
  // because /speaking is a prerendered route (CLAUDE.md trailing-slash rule).
  const missionOrder = lektion?.sprechen?.open?.missionOrder;
  // The speaking coach needs an account: a visitor is not sent to its door from here (SpeakingStage says so and offers it).
  const speakingHref = user && missionOrder != null ? `/speaking/?level=${encodeURIComponent(level)}&mission=${missionOrder}` : null;

  // A guided Lektion has its own reading text in part 1, so it never says it has none.
  const noReading = Boolean(lektion) && lektion.links?.readingOrder == null && !lektion.guided?.read;
  const hasGoDeeper = Boolean(lektion && (extras.listening || extras.reading || speakingHref));


  // Completion records practice. Only an individual final-check result shows an ability.
  // A completed legacy run may now have guided content, but still has no check evidence.
  const hasCheck = Boolean(lektion?.guided?.check) && (!lektion.guided.previousFlow || Array.isArray(checkShown));
  const rows = recapCanDo(lektion, checkShown, lang);
  const canDo = rows.map((row) => row.line);
  const [canSpeak] = useState(() => Boolean(user) && checkSpeakingSupport().supported);
  const canDoLists = hasCheck ? [
    { title: t('recap.canDo.title', lang), how: `recap.canDo.inCheck.${canSpeak ? 'spoken' : 'written'}`, rows: rows.filter((r) => r.shown) },
    { title: t('recap.canDo.notYet', lang), how: 'recap.canDo.notInCheck', rows: rows.filter((r) => !r.shown) },
  ].filter((list) => list.rows.length > 0) : [
    { title: t('recap.canDo.practised', lang), how: 'recap.canDo.checkpoint', rows },
  ].filter((list) => list.rows.length > 0);
  const [voicesGone, setVoicesGone] = useState(false);
  const voiceOwner = user?.id;
  const voices = useMemo(() => (voicesGone ? {} : readVoices(lektion?.id, voiceOwner)), [voicesGone, lektion, voiceOwner]);

  return (
    <StageShell stage={stage}
      eyebrow={t('stage.recap.eyebrow', lang)}
      part={stage.part}
      title={t('stage.recap.title', lang)}
      primaryLabel={courseHomePrimary ? t('action.backToCourse', lang) : nextLabel || t('action.next', lang)}
      onPrimary={courseHomePrimary ? onCourseHome : onNext}
      primaryVariant={courseHomePrimary ? 'secondary' : 'primary'}
    >
      <Card raised edge={status === 'gold' ? 'siegel' : 'paper'} className="p-6">
        <GuideOtter lektionId={lektion?.id} pose="satisfied" size={112} className="mx-auto mb-3 h-28 w-28" />
        {lektion && <p className="mb-4 text-center text-[0.9375rem] leading-snug text-ink" data-otter-says>{t('otter.end', lang, { nr: lektion.nr })}</p>}
        {canDoLists.map((list, n) => (
          <div key={list.title} className={n > 0 ? 'mt-5' : undefined}>
            <h3 className="font-display text-lg text-ink">{list.title}</h3>
            {list.how && <p className="mt-1 text-[0.8125rem] text-graphite">{t(list.how, lang)}</p>}
            <ul className="mt-3 space-y-2">
              {list.rows.map(({ line, shown }) => (
                <li key={line} className="flex items-start gap-2 text-[0.9375rem] leading-snug text-ink">
                  {shown
                    ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-siegel-deep" aria-hidden="true" />
                    : <Circle className="mt-0.5 h-4 w-4 shrink-0 text-graphite" aria-hidden="true" />}
                  {/* The icons are hidden from screen readers: after a check, each can-do says its state in words. */}
                  <span>{line}{checkShown && <span className="sr-only">, {t(shown ? 'check.shown' : 'recap.canDo.notYet', lang)}</span>}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {stage.nextHook && <p className="mt-4 border-t border-rule pt-4 font-display text-lg text-siegel-deep">{lang === 'de' ? stage.nextHook.de : stage.nextHook.en}</p>}
        {lektion?.id === 'a1.1-l01' && (
          <details className="mt-4 rounded-clay border border-rule bg-siegel-wash px-4 text-siegel-deep">
            <summary className="min-h-11 cursor-pointer py-3 font-bold">
              {typeof window !== 'undefined' && window.dmReviewLanguage === 'ar'
                ? 'أنت الآن عند الاستقبال. كيف تعرّف بنفسك؟'
                : lang === 'de' ? 'Jetzt stehen Sie an der Rezeption. Wie stellen Sie sich vor?'
                  : 'You’re at reception now. How would you introduce yourself?'}
            </summary>
            <p className="pb-4 text-lg text-ink" dir="ltr" lang="de">Guten Tag! Ich heiße … Und wie heißen Sie?</p>
          </details>
        )}
        <p className={`${canDo.length ? 'mt-4 border-t border-rule pt-4 ' : ''}flex items-start gap-2 text-[0.875rem] leading-relaxed text-graphite`}>
          <CalendarClock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {t(`recap.canDo.${review.state}`, lang, { date: review.date ? date.format(review.date) : '' })}
        </p>

        {/* Where this run is saved (syncOutbox.js) — said in words, and never a reason to stop: Continue works either way. */}
        <p role="status" className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.8125rem] leading-snug text-graphite">
          {sync && <span>{t(`sync.${sync}`, lang)}</span>}
          {(sync === 'failed' || sync === 'failedTemp' || sync === 'localFailed') && onRetrySync && (
            <button type="button" onClick={onRetrySync} className="min-h-11 font-bold text-siegel-deep underline underline-offset-2 hover:text-ink">
              {t('sync.retry', lang)}
            </button>
          )}
        </p>
      </Card>

      {showOffer && <CourseOfferCard level={level} lektion={lektion} lang={lang} />}

      {!user && level ? <SaveProgressCard level={level} /> : null}

      {/* The first and latest recording, kept only on this device (voiceKeep.js, founder 2026-11-18). */}
      {voices.first && voices.latest && (
        <Card className="mt-5 p-5">
          <p className="font-display text-lg leading-snug text-ink">{t('recap.voices.title', lang)}</p>
          {[['first', voices.first], ['latest', voices.latest]].map(([kind, take]) => (
            <div key={kind} className="mt-4">
              <p className="font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-graphite">{t(`recap.voices.${kind}`, lang)}</p>
              {take.text && <p className="mt-1 text-[0.9375rem] text-ink" lang="de">{take.text}</p>}
              <audio controls preload="metadata" src={take.src} aria-label={t(`recap.voices.${kind}`, lang)} className="mt-2 w-full" />
            </div>
          ))}
          <p className="mt-4 text-[0.8125rem] leading-snug text-graphite">
            {t('recap.voices.device', lang)}{' '}
            <button type="button" className="min-h-11 font-bold text-siegel-deep underline underline-offset-2 hover:text-ink"
              onClick={() => { clearVoices(lektion?.id, voiceOwner); setVoicesGone(true); }}>
              {t('recap.voices.delete', lang)}
            </button>
          </p>
        </Card>
      )}

      <details className="mt-5 rounded-clay border border-rule bg-white">
        <summary className="flex min-h-11 cursor-pointer items-center px-5 font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-siegel-deep hover:text-ink">
          {t('recap.details', lang)}
        </summary>
        <div className="border-t border-rule p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone={status === 'gold' ? 'himbeer' : 'label'}>
              <Trophy className="h-3.5 w-3.5" aria-hidden="true" /> {t(`recap.mastery.${status === 'gold' || status === 'complete' ? status : 'started'}`, lang)}
            </Chip>
            <span className="font-data text-[0.8125rem] text-graphite">{t('recap.firstTry', lang, { pct })}</span>
          </div>

          {skills.length > 0 && (
            <div className="mt-5">
              <h3 className="font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-graphite">{t('recap.skills.title', lang)}</h3>
              <dl className="mt-2 divide-y divide-rule border-y border-rule">
                {skills.map((line) => (
                  <div key={line.skill} className="grid grid-cols-1 gap-0.5 py-2 sm:grid-cols-[8rem_1fr] sm:gap-3">
                    <dt className="text-[0.875rem] font-bold text-ink">{t(`recap.skill.${line.skill}`, lang)}</dt>
                    <dd className="text-[0.875rem] leading-snug text-graphite">{skillText(line, lang)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <dt className="flex items-center gap-1.5 font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-graphite">
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" /> {t('recap.words', lang)}
              </dt>
              <dd className="mt-1 font-display text-[1.5rem] font-semibold text-ink">{stage.wordCount || 0}</dd>
            </div>
            <div>
              <dt className="flex items-center gap-1.5 font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-graphite">
                <Target className="h-3.5 w-3.5" aria-hidden="true" /> {t('recap.grammar', lang)}
              </dt>
              <dd className="mt-1 text-[0.9375rem] font-bold leading-snug text-ink">{stage.grammar || '—'}</dd>
            </div>
          </dl>

          {stage.wortfeld && stage.wortfeld.length > 0 && (
            <div className="mt-5 border-t border-rule pt-4">
              <WordsLearnedCards words={stage.wortfeld} />
            </div>
          )}

          <p className="mt-5 border-t border-rule pt-4 text-[0.875rem] leading-relaxed text-graphite">
            {t(status === 'gold' ? 'recap.gold' : 'recap.done', lang)}
          </p>

          {hasGoDeeper && (
            <div className="mt-5 border-t border-rule pt-4">
              <h3 className="font-display text-lg text-ink">{t('recap.goDeeper.title', lang)}</h3>
              <ul className="mt-3 space-y-2.5">
                {[['listening', Headphones], ['reading', BookOpen]].map(([kind, Icon]) => extras[kind] && (
                  <li key={kind} data-recap-extra={kind}>
                    <Link to={extras[kind].href} className="inline-flex items-center gap-1.5 text-sm font-bold text-siegel hover:text-siegel-deep">
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{t(`recap.goDeeper.${kind}`, lang)}{extras[kind].title && <>: <span lang="de">{extras[kind].title}</span></>} · {t('recap.goDeeper.minutes', lang, { n: extras[kind].minutes })}</span>
                    </Link>
                  </li>
                ))}
                {speakingHref && (
                  <li>
                    <Link to={speakingHref} className="inline-flex items-center gap-1.5 text-sm font-bold text-siegel hover:text-siegel-deep">
                      <Mic className="h-4 w-4" aria-hidden="true" /> {t('recap.goDeeper.speaking', lang)}
                    </Link>
                  </li>
                )}
              </ul>
            </div>
          )}

          {/* Coverage said plainly (2026-10 review): a Lektion without a linked listening exercise or
              reading text says so instead of silently showing fewer links. */}
          {lektion && (lektion.links?.listeningExercise == null || noReading) && (
            <p className="mt-4 text-[0.8125rem] leading-snug text-graphite">
              {[
                lektion.links?.listeningExercise == null && t('recap.coverage.noListening', lang),
                noReading && t('recap.coverage.noReading', lang),
              ].filter(Boolean).join(' ')}
            </p>
          )}

          {/* Follow the channels: signed-in learners only. Signed-out learners have
              the save-progress card and, at the free boundary, the course offer above; sending them off-site before they have an account
              loses the signup. */}
          {user && (
            <div className="mt-5 border-t border-rule pt-4">
              <h3 className="font-display text-lg text-ink">{t('recap.follow.title', lang)}</h3>
              <p className="mt-1 text-sm text-graphite">{t('recap.follow.body', lang)}</p>
              <ul className="mt-3 flex flex-wrap gap-x-5">
                {SOCIAL_LINKS.map((item) => {
                  const Icon = SOCIAL_ICONS[item.key];
                  return (
                    <li key={item.key}>
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => trackSocialClicked(item.key, 'lesson_recap')}
                        className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-siegel hover:text-siegel-deep"
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" /> {lang === 'de' ? item.labelDe : item.labelEn}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </details>
    </StageShell>
  );
}
