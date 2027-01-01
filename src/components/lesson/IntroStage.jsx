import { Link } from 'react-router-dom';
import { ArrowLeft, Clock3, CheckCircle2 } from 'lucide-react';
import StageShell from './StageShell.jsx';
import OtterSays from '../illustrations/OtterSays.jsx';
import CharacterAvatar from '../illustrations/CharacterAvatar.jsx';
import SituationScene from '../illustrations/SituationScene.jsx';
import { t, useLessonLang } from '../../lib/lesson/strings.js';
import { courseMetaFor, courseArtFor, lektionMinutesEstimate, lektionPartEstimate } from '../../data/curricula/meta.js';
export { courseMetaFor } from '../../data/curricula/meta.js';
import { courseHome } from '../../lib/courseFlow.js';

// The Lektion intro screen (Wave 1, 2026-09-19): the one screen a first-time
// learner sees BEFORE the first stage, so the pretest never opens on a person
// who does not yet know where they are. It is player state (`introDone` in
// LessonPlayerPage.jsx), not a `buildLesson` stage: it carries no item, records
// nothing, and `preview` mode skips it — so the stage count, the progress bar
// and every validator that reads the stage list stay exactly as they were.
//
// What it shows, and where each line comes from:
//   * the chapter (curriculum meta.chapters, grouped off the checkpoints) — orientation;
//   * "Lektion N · <title>" and the situation (lektionIntro.situationEn, or the
//     German `lektion.situation` in Deutsch-Modus);
//   * "By the end you can …" — lektionIntro.canDoEn, parallel to lektion.canDo
//     (tests/course-meta.test.mjs pins same length, same order);
//   * the people who speak in this Lektion — curriculum meta.characters filtered by
//     `appearsIn`, initial circles carrying `data-avatar-slot` for the Wave 2 art;
//   * the estimated time (a11.meta.js `lektionMinutesEstimate`, labelled as an estimate);
//   * ONE primary action, Start.
//
// The screen needs only the curriculum and the Lektion, so it shows at once — while the exercise
// pool still downloads (2026-10-25). Start stays disabled, labelled "Loading …", until `ready`:
// until the run's inputs (pool, warm-up cards, draw count) are in, so nothing that arrives after
// Start can rebuild the stages under the learner (LessonPlayerPage's LessonRun).
//
// Chrome strings live in INTRO_STRINGS below, keyed `intro.*` in the same shape
// as src/lib/lesson/strings.js (`en` default, `de` in Sie), and are picked by
// the same `useLessonLang()` flag — so the language toggle in the player header
// governs this screen too. They are local rather than in the shared table only
// because that file is being rewritten in the same wave (W1.2); the keys are
// ready to be lifted into STRINGS verbatim.
//
// A level without a meta module (anything but A1.1 today) still gets the
// screen: the German can-dos and situation from the curriculum, and the cast
// read off the dialogue lines.

export const INTRO_STRINGS = {
  en: {
    'intro.eyebrow': 'Before you start',
    'intro.chapter': 'Chapter {nr} · {title}',
    'intro.lektion': 'Lektion {nr} · {title}',
    'intro.byTheEnd': 'By the end you can …',
    'intro.people': 'Who speaks in this Lektion',
    'intro.map': 'Your path through this Lektion',
    'intro.part1': 'Listen, say and read',
    'intro.part2': 'The rule and practice',
    'intro.part3': 'Speak and write',
    'intro.part3.check': 'Speak, write and the final check',
    'intro.parts': '{parts} parts · about {lo}–{hi} min each (estimate; saved at each pause)',
    'intro.minutes': 'about {lo}–{hi} min (estimate)',
    'intro.start': 'Start',
    'intro.loading': 'Loading …',
    'intro.backToCourse': 'Back to the course',
  },
  de: {
    'intro.eyebrow': 'Bevor Sie beginnen',
    'intro.chapter': 'Kapitel {nr} · {title}',
    'intro.lektion': 'Lektion {nr} · {title}',
    'intro.byTheEnd': 'Am Ende können Sie …',
    'intro.people': 'Wer in dieser Lektion spricht',
    'intro.map': 'Ihr Weg durch diese Lektion',
    'intro.part1': 'Hören, sprechen und lesen',
    'intro.part2': 'Die Regel und Übungen',
    'intro.part3': 'Sprechen und schreiben',
    'intro.part3.check': 'Sprechen, schreiben und der Abschlusscheck',
    'intro.parts': '{parts} Teile · etwa {lo}–{hi} Min. je Teil (Schätzung; an jeder Pause gespeichert)',
    'intro.minutes': 'etwa {lo}–{hi} Min. (Schätzung)',
    'intro.start': 'Starten',
    'intro.loading': 'Wird geladen …',
    'intro.backToCourse': 'Zurück zum Kurs',
  },
};

const ti = (key, lang, vars) => {
  const s = (INTRO_STRINGS[lang] || INTRO_STRINGS.en)[key] ?? INTRO_STRINGS.en[key] ?? key;
  return vars ? s.replace(/\{(\w+)\}/g, (m, name) => (vars[name] == null ? m : String(vars[name]))) : s;
};

/** The orientation module for a level, when one exists (registered by level). */

/** Cast of one Lektion: from the meta module when there is one, else read off the dialogue. */
export function castFor(lektion, meta) {
  if (meta?.characters) return meta.characters.filter((c) => c.appearsIn.includes(lektion.nr));
  const seen = [];
  for (const line of lektion.dialog?.lines ?? []) {
    const name = String(line.speaker || '').trim();
    if (name && !seen.some((c) => c.name === name)) seen.push({ name, roleEn: '', appearsIn: [lektion.nr] });
  }
  return seen;
}

export default function IntroStage({ curriculum, lektion, meta = courseMetaFor(curriculum?.level), ready = true, freeDays = 0, onStart }) {
  const [lang] = useLessonLang();
  const de = lang === 'de';
  // An estimate from the Lektion's own step counts, labelled as one — never the 15-minute design target.
  const estimate = lektionMinutesEstimate(lektion);
  const chapter = meta?.chapters.find((c) => c.lektionen.includes(lektion.nr)) || null;
  const intro = meta?.lektionIntro?.[lektion.id] || null;
  const canDos = !de && intro?.canDoEn?.length ? intro.canDoEn : lektion.canDo || [];
  const situation = !de && intro?.situationEn ? intro.situationEn : lektion.situation || '';
  const cast = castFor(lektion, meta);
  const quickStart = lektion.flow === 'guided';
  const chapterTitle = chapter ? (de ? chapter.titleDe : chapter.titleEn) : null;

  const arrival = quickStart && lektion.id === 'a1.1-l01';
  const ar = typeof window !== 'undefined' && window.dmReviewLanguage === 'ar';
  // A returning member may have review cards before writing. Only the free
  // guest entry is guaranteed to open directly on the sentence.
  const firstGuest = arrival && freeDays > 0;
  const startLabel = firstGuest
    ? (ar ? 'ابدأ بكتابة جملتك' : de ? 'Schreiben Sie Ihren ersten Satz' : 'Start writing your sentence')
    : ti('intro.start', lang);
  const duration = quickStart && (
    <span className="mt-3 flex items-start gap-2 text-sm text-graphite">
      <Clock3 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      {ti('intro.parts', lang, lektionPartEstimate(lektion))}
    </span>
  );
  const overview = (
    <>
      <OtterSays lektionId={lektion.id} className="mb-5">{lektion.guided?.opening?.[de ? 'de' : 'en']}</OtterSays>
      {chapter && !de && (
        <p className="-mt-2 mb-5 font-data text-[0.75rem] text-graphite">
          {chapter.titleDe}{chapter.storyEn?.trim() ? ` · ${chapter.storyEn}` : ''}
        </p>
      )}

      {canDos.length > 0 && (
        <section aria-labelledby="dm-intro-cando" className="rounded-clay border border-rule bg-white p-4">
          <h2 id="dm-intro-cando" className="font-data text-[0.625rem] font-bold uppercase tracking-[0.13em] text-graphite">
            {ti('intro.byTheEnd', lang)}
          </h2>
          <ul className="mt-3 space-y-2">
            {canDos.map((line) => (
              <li key={line} className="flex items-start gap-2.5 text-[0.9375rem] leading-relaxed text-ink">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-siegel" aria-hidden="true" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {quickStart && (
        <section aria-labelledby="dm-intro-map" className="mt-5">
          <h2 id="dm-intro-map" className="font-data text-[0.625rem] font-bold uppercase tracking-[0.13em] text-graphite">
            {ti('intro.map', lang)}
          </h2>
          <ol className="mt-3 space-y-2">
            {[1, 2, 3].map((part) => (
              <li key={part} className="flex items-center gap-3 rounded-clay border border-rule bg-white px-4 py-3 text-[0.9375rem] text-ink">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-siegel-wash font-data text-sm font-bold text-siegel-deep">{part}</span>
                <span>{ti(`intro.part${part}${part === 3 && lektion.guided?.check ? '.check' : ''}`, lang)}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {cast.length > 0 && (
        <section aria-labelledby="dm-intro-cast" className="mt-5">
          <h2 id="dm-intro-cast" className="font-data text-[0.625rem] font-bold uppercase tracking-[0.13em] text-graphite">
            {ti('intro.people', lang)}
          </h2>
          <ul className="mt-3 flex flex-wrap gap-3">
            {cast.map((c) => (
              <li key={c.name} className="flex items-center gap-2.5">
                <span className="shrink-0 overflow-hidden rounded-full bg-siegel-wash" data-avatar-slot={c.name}>
                  <CharacterAvatar name={c.name} size={40} />
                </span>
                <span className="min-w-0">
                  <span className="block text-[0.875rem] font-bold leading-tight text-ink">{c.name}</span>
                  {!de && c.roleEn ? <span className="block max-w-[14rem] text-[0.75rem] leading-snug text-graphite">{c.roleEn}</span> : null}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );

  return (
    <div className="min-h-screen bg-paper font-body text-ink" data-intro-stage>
      <div className="mx-auto max-w-2xl px-4 pb-6 pt-2 sm:pb-10 sm:pt-6">
        <div className="mb-2 flex items-center justify-between gap-3">
          <Link
            to={courseHome(curriculum.level)}
            className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-siegel hover:text-siegel-deep"
          >
            {/* The name CONTAINS the visible text (WCAG 2.5.3): a speech user says "A1.1" and it works. */}
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> <span className={quickStart ? '' : 'sr-only'}>{ti('intro.backToCourse', lang)}:</span> {curriculum.code}
          </Link>
          {estimate.hi && lektion.flow !== 'guided' ? (
            <span className="inline-flex items-center gap-1 rounded-pill bg-siegel-wash px-3 py-1 font-data text-[0.6875rem] font-bold uppercase tracking-[0.13em] text-siegel-deep">
              <Clock3 className="h-3.5 w-3.5" aria-hidden="true" /> {ti('intro.minutes', lang, estimate)}
            </span>
          ) : null}
        </div>

        {/* An illustrated scene gets room for its characters; the flat placeholder keeps its strip. */}
        <SituationScene lektionId={lektion.id} className={`mb-4 w-full rounded-clay border border-rule object-cover object-[50%_25%] ${quickStart ? 'max-h-[23svh] sm:max-h-[32svh]' : ''} ${courseArtFor(curriculum?.level)?.situations?.[lektion.id]?.src ? 'h-48 sm:h-64' : 'h-32 sm:h-40'}`} />

        <StageShell stage={{ kind: 'intro' }} deferHelp={arrival}
          eyebrow={chapter ? ti('intro.chapter', lang, { nr: chapter.nr, title: chapterTitle }) : ti('intro.eyebrow', lang)}
          title={ti('intro.lektion', lang, { nr: lektion.nr, title: lektion.title })}
          lead={quickStart ? <>
            {arrival ? (
              <span data-first-minutes data-first-guest={firstGuest ? '' : undefined}>
                {ar ? 'استمع إلى آنا وهي تعرّف بنفسها عند الاستقبال، ثم اكتب جملة بالألمانية باسمك أنت.'
                  : de ? 'Ana kommt im Hostel an. Hören Sie, wie sie sich an der Rezeption vorstellt. Schreiben Sie den Satz mit Ihrem Namen und sagen Sie ihn laut.'
                  : 'Listen to Ana introduce herself at reception, then write a sentence in German with your own name.'}
              </span>
            ) : situation}
            {/* For a visitor at a free Lektion, said before Start (2026-12-26). `freeDays`: how long a run waits (runState.js). */}
            {freeDays > 0 && <span className="mt-3 block text-sm font-bold text-ink" data-intro-free>{t('intro.free', lang, { days: freeDays })}</span>}
            {!firstGuest && duration}
          </> : situation}
          primaryFirst={quickStart}
          primaryLabel={ready ? startLabel : ti('intro.loading', lang)}
          onPrimary={onStart}
          primaryDisabled={!ready}
        >
          {arrival ? (
            <details data-lesson-overview className="rounded-clay border border-rule px-4">
              <summary className="cursor-pointer py-4 font-bold text-siegel">
                {ar ? 'خطة الدرس والشخصيات' : de ? 'Lektionsplan und Personen' : 'Lesson plan and characters'}
              </summary>
              {firstGuest && <p className="mb-3">{duration}</p>}
              <p className="mb-3 text-sm text-graphite">{situation}</p>
              {overview}
            </details>
          ) : overview}
        </StageShell>
      </div>
    </div>
  );
}
