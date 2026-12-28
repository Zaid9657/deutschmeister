import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, BookOpen, RefreshCw, Headphones, Mic, PenTool, CheckCircle2, Repeat } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSubscription } from '../../contexts/SubscriptionContext';
import { getTopicsForLevel } from '../../data/grammarTopics';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import Chip from '../ui/Chip.jsx';
import Reveal from '../ui/Reveal.jsx';
import confettiBurst from '../../lib/confetti.js';
import { placementSignupHref, rememberPlacement, PLACEMENT_REF } from '../../lib/placement.js';
import { placedCourseHref, FIRST_LESSON_HREF } from '../../lib/firstRun.js';
import { focusTopics } from './placementResult.js';
import { TRIAL_DAYS, TRIAL_SPEAKING_SESSIONS } from '../../data/marketing.js';
import { stationFor, EXAM_ROUTE } from '../../data/offers.js';
import { firstPartHref, firstPartOf } from '../../data/firstParts.js';
import { courseGuide } from '../../data/courseGuide.js';
import { coursePriceLine, PRICE_TAX_NOTE, PRICE_TAX_NOTE_DE, PRICE_TAX_NOTE_AR } from '../../data/pricing.js';
import { usePriceNow } from '../CoursePrice.jsx';
import useUiText from '../../hooks/useUiText.js';

// The order of this screen (2026-12-26): the level, the course that fits with its price and its free try, then the
// account that keeps the result, then the readout. The account used to stand first and the course below it.
//
// Finishing the test IS a win — one confetti burst and a trophy — and that is true at every level, so nothing on
// this screen frames the result as a pass or a fail. Only a test without one right answer has no trophy and no
// tick: a prize for "0 of 40" reads as a machine that does not look. The level is a starting line, not a grade.
//
// Where the old screen leaned on green/orange/red bars, the readout now names
// what it means: every score sits in a chip whose tone follows the SAME
// thresholds the colours used to (limette for strong, aprikose for the gaps),
// and the figure itself is always in the chip — colour never carries a meaning
// on its own.

const scoreTone = (value, strong, fair) => (value >= strong ? 'limette' : value >= fair ? 'quiet' : 'aprikose');

// `guestRun`: the run was started signed out (src/pages/LevelTest.jsx binds
// every run to its owner). Only a guest's result is kept on the browser.
const LevelTestResults = ({
  placement,
  listeningScore,
  speakingScore,
  again = false, // opened a second time from the start page
  guestRun = false,
  onRetake
}) => {
  const { user } = useAuth();
  const { hasFullCourse } = useSubscription();
  const priceNow = usePriceNow();
  const { lang, say } = useUiText();

  const anyCorrect = placement.totalCorrect > 0;

  // One burst per mount — the ref guards StrictMode's double effect and every
  // later re-render, so the celebration can never repeat itself.
  const celebratedRef = useRef(false);
  useEffect(() => {
    if (celebratedRef.current || again || !anyCorrect) return;
    celebratedRef.current = true;
    confettiBurst();
  }, [again, anyCorrect]);

  const { typeScores, weakTopics, writtenPercentage, speakingPercentage, totalCorrect, totalQuestions, sublevel: finalSublevel, demotions } = placement;
  // Only topics up to one band above the result (placementResult.js): a
  // beginner is never sent to review B1/B2 grammar they have not met.
  const topWeakTopics = focusTopics(weakTopics, finalSublevel);
  const getTypePercentage = (type) => {
    if (typeScores[type].total === 0) return 0;
    return Math.round((typeScores[type].correct / typeScores[type].total) * 100);
  };

  // A guest's result is kept on this browser, so the "save my results" door
  // below keeps its promise: the first profile load after sign-in writes it to
  // profiles.current_level when the account has no placement yet
  // (src/lib/placement.js) — also when the guest signed in during the test.
  // The run decides, not who is signed in now: an account's result whose
  // account signed out on another tab was kept here too, and handed to the
  // next account that signed in. The level stored is the one this screen
  // shows, i.e. after any demotion.
  useEffect(() => {
    if (guestRun) rememberPlacement(finalSublevel);
  }, [guestRun, finalSublevel]);

  // Where the result leads. A1.1 starts at its free Lektion 1. Every other level has a course that is sold
  // on its own: an account that has it opens it, everybody else reads the course page first (the free
  // placement test opens no course). Only a level without any course starts in grammar, served by the
  // Astro build: a full-load <a> with the trailing slash, or the hub if the topic list is ever empty.
  const placedCourse = placedCourseHref(finalSublevel);
  const firstTopic = getTopicsForLevel(finalSublevel.toLowerCase())[0];
  const station = stationFor(finalSublevel);
  const doorTag = new URLSearchParams({ ref: PLACEMENT_REF, utm_medium: 'onsite', utm_content: finalSublevel.toLowerCase() });
  const placedTicket = station?.level !== 'a1.1' && station?.status === 'ticket' && placedCourse ? {
    code: station.code,
    owned: hasFullCourse(station.level),
    to: placedCourse,
    ticketHref: `${station.coursePage}?${doorTag}`,
    priceLine: coursePriceLine(station.level, priceNow, lang),
  } : null;
  const courseComingSoon = station?.status === 'building' ? `${station.code} course coming soon.` : null;
  const toCoursePage = Boolean(placedTicket && !placedTicket.owned);
  const freePart = toCoursePage && firstPartOf(station.level) ? firstPartHref(station.level) : null;
  const nextStep = toCoursePage ? { href: placedTicket.ticketHref }
    : placedCourse ? { to: placedCourse }
      : { href: firstTopic ? `/grammar/${finalSublevel.toLowerCase()}/${firstTopic.slug}/` : '/grammar/' };

  // The placement hook into the free A1.1 course (Wave 1). An A1.1 result
  // opens Lektion 1 itself (FIRST_LESSON_HREF, the primary CTA's target), with the course's price beside it. A
  // higher result opens the same free lesson as the way back for somebody who guessed: until 2026-12-26 it opened
  // the A1.1 course home, which said "above A1.1" and then offered only A1.1 for sale.
  const placedAtStart = finalSublevel === 'A1.1';
  const startCourse = placedAtStart ? {
    owned: hasFullCourse('a1.1'),
    pageHref: `${station.coursePage}?${doorTag}`,
    priceLine: globalThis.dmPartner?.priceLine('a1.1', priceNow, lang) || coursePriceLine('a1.1', priceNow, lang),
  } : null;
  const startGuide = courseGuide['a1.1'];
  // Name and description come from the guide the course list and the course page use, too.
  const guide = placedTicket && courseGuide[station.level];
  const courseCta = placedTicket && say(`See the ${placedTicket.code} course`, `Kurs ${placedTicket.code} ansehen`, `اطّلع على دورة ${placedTicket.code}`);

  // Section completion status
  const sections = [
    {
      name: say('Written', 'Schriftlich'),
      icon: PenTool,
      completed: true,
      score: writtenPercentage,
      detail: say(`${totalCorrect}/${totalQuestions} correct`, `${totalCorrect} von ${totalQuestions} richtig`)
    },
    {
      name: say('Listening', 'Hören'),
      icon: Headphones,
      completed: listeningScore != null,
      score: listeningScore,
      detail: listeningScore != null ? `${listeningScore}%` : say('Skipped', 'Übersprungen')
    },
    {
      name: say('Speaking', 'Sprechen'),
      icon: Mic,
      completed: speakingPercentage != null,
      score: speakingPercentage,
      detail: speakingPercentage != null ? `${speakingPercentage}/100` : user ? say('Skipped', 'Übersprungen') : say('Only with an account', 'Nur mit Konto')
    }
  ];

  // Get the scores object from speaking evaluation
  const speakingScoresObj = speakingScore?.scores || null;
  const speakingFeedback = speakingScore?.feedback || null;

  const writtenSkills = [
    { key: 'grammar', label: say('Grammar', 'Grammatik') },
    { key: 'vocabulary', label: say('Vocabulary', 'Wortschatz') },
    { key: 'reading', label: say('Reading', 'Lesen') },
  ];

  return (
    <div className="mx-auto max-w-2xl px-4 pt-16 pb-16 sm:pt-20">
      <section className="hero-line py-5 text-center sm:py-7">
        {anyCorrect && (
          <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-pill bg-accent-limette-wash text-accent-limette-ink" data-placement-trophy>
            <Trophy size={26} aria-hidden="true" />
          </span>
        )}
        <h1 className="font-display text-[1.375rem] font-semibold leading-tight tracking-[-0.018em] text-ink sm:text-[1.625rem]">
          {say('Your suggested German level', 'Ihr empfohlenes Deutschniveau')}
        </h1>
        <p className="mt-2 font-display text-[3.25rem] font-semibold leading-none tracking-[-0.02em] text-siegel-deep" dir="ltr">
          {finalSublevel}
        </p>
        {!anyCorrect && (
          <p className="mx-auto mt-3 max-w-prose text-[0.9375rem] leading-relaxed text-graphite" data-placement-none>
            {say('No answer was right this time, so we suggest that you start at the beginning.', 'Diesmal war keine Antwort richtig. Deshalb empfehlen wir, von vorn anzufangen.')}
          </p>
        )}
        {demotions.length > 0 && (
          // Say why the level moved. A silently lowered result reads as a
          // bug to the person who just scored well on the written section.
          <p className="mx-auto mt-3 max-w-prose text-[0.875rem] leading-relaxed text-graphite">
            {say(
              `We suggest a lower level because of your result in ${demotions.join(' and ')}. Your written answers alone would have placed you higher.`,
              `Wir empfehlen eine niedrigere Stufe wegen Ihres Ergebnisses im ${demotions.map((part) => ({ listening: 'Hören', speaking: 'Sprechen' })[part]).join(' und im ')}. Ihre schriftlichen Antworten allein hätten eine höhere Stufe ergeben.`,
              `نقترح مستوى أدنى بسبب نتيجتك في ${demotions.map((part) => ({ listening: 'الاستماع', speaking: 'المحادثة' })[part]).join(' و')}. إجاباتك المكتوبة وحدها كانت ستضعك في مستوى أعلى.`,
            )}
          </p>
        )}
      </section>

      {/* The course that fits: first on the screen, with its price and what is free */}
      <Reveal delay={80} className="mt-1">
        <h2 className="font-display text-[1.25rem] font-semibold tracking-[-0.01em] text-ink">{say('Choose your next step', 'Ihr nächster Schritt', 'اختر خطوتك التالية')}</h2>
        <div className="mt-3 flex flex-col gap-3">
          {placedTicket && (
            <Card raised edge="siegel" className="p-5" data-placement-station={station.level}>
              <p className="text-sm font-bold text-siegel-deep">{say(`Your course: ${placedTicket.code}`, `Ihr Kurs: ${placedTicket.code}`, `دورتك: ${placedTicket.code}`)}</p>
              <p className="mt-1 font-display text-[1.375rem] font-semibold leading-tight text-ink">{say(guide.title, guide.titleDe)}</p>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-graphite">{say(guide.copy, guide.copyDe)}</p>
              {placedTicket.owned ? (
                <Button className="mt-4" to={placedTicket.to}>{say('Open your course', 'Ihren Kurs öffnen', 'افتح دورتك')}</Button>
              ) : (
                <>
                  <p className="mt-3 text-sm font-bold text-ink" data-placement-price>{placedTicket.priceLine}</p>
                  <p className="mt-1 text-xs text-graphite">{say('Pay once and keep the course.', 'Einmal zahlen und den Kurs behalten.', 'ادفع مرة واحدة وتبقى الدورة لك.')} {say(<>{PRICE_TAX_NOTE}</>, PRICE_TAX_NOTE_DE, PRICE_TAX_NOTE_AR)}</p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <Button href={placedTicket.ticketHref}>{courseCta}</Button>
                    {freePart && <Button variant="secondary" href={freePart} data-free-part={station.level}>{say('Try the first part free', 'Ersten Teil kostenlos testen', 'جرّب الجزء الأول مجانًا')}</Button>}
                  </div>
                </>
              )}
            </Card>
          )}

          {startCourse && (
            <Card raised edge="siegel" className="p-5" data-placement-station="a1.1">
              <p className="text-sm font-bold text-siegel-deep">{say('Your course: A1.1', 'Ihr Kurs: A1.1')}</p>
              <p className="mt-1 font-display text-[1.375rem] font-semibold leading-tight text-ink">{say(startGuide.title, startGuide.titleDe)}</p>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-graphite">{say(startGuide.copy, startGuide.copyDe)}</p>
              {!startCourse.owned && (
                <>
                  <p className="mt-3 text-sm font-bold text-ink" data-placement-price>{startCourse.priceLine}</p>
                  <p className="mt-1 text-xs text-graphite">{say('Pay once and keep the course.', 'Einmal zahlen und den Kurs behalten.', 'ادفع مرة واحدة وتبقى الدورة لك.')} {say(<>{PRICE_TAX_NOTE}</>, PRICE_TAX_NOTE_DE, PRICE_TAX_NOTE_AR)}</p>
                </>
              )}
              <div className="mt-4 flex flex-wrap gap-3">
                <Button to={FIRST_LESSON_HREF}>{startCourse.owned ? say('Start lesson 1', 'Lektion 1 beginnen') : say('Try lesson 1 free', 'Lektion 1 kostenlos testen')}</Button>
                {!startCourse.owned && <Button variant="secondary" href={startCourse.pageHref}>{say('See the A1.1 course', 'Kurs A1.1 ansehen', 'اطّلع على دورة A1.1')}</Button>}
              </div>
            </Card>
          )}

          {courseComingSoon && <p className="text-sm text-graphite" data-placement-coming-soon>{courseComingSoon} {EXAM_ROUTE.body}</p>}

          {/* A guest's second step: the account that keeps the result */}
          {!user && (
            <Card className="p-5" data-placement-save>
              <p className="font-display text-[1.125rem] font-semibold leading-snug text-ink">
                {say('Keep this result', 'Dieses Ergebnis behalten')}
              </p>
              <p className="mt-1 max-w-prose text-[0.9375rem] leading-relaxed text-graphite">
                {say(
                  <>Create a free account and this result is saved to it. Your first {TRIAL_DAYS} days also include {TRIAL_SPEAKING_SESSIONS} AI speaking sessions. Courses are bought separately.</>,
                  <>Erstellen Sie ein kostenloses Konto, dann wird dieses Ergebnis darin gespeichert. In den ersten {TRIAL_DAYS} Tagen sind auch {TRIAL_SPEAKING_SESSIONS} KI-Gespräche dabei. Kurse kaufen Sie einzeln.</>,
                  <>أنشئ حسابًا مجانيًا لتُحفظ هذه النتيجة فيه. وتشمل أول {TRIAL_DAYS} أيام أيضًا جلسات محادثة مع الذكاء الاصطناعي، وعددها {TRIAL_SPEAKING_SESSIONS}. أما الدورات فتُشترى على حدة.</>,
                )}
              </p>
              {/* A plain href, not a router Link: public/attribution.js records
                  ?ref=level-test only on a page load (src/lib/placement.js). */}
              <Button className="mt-4" variant="secondary" href={placementSignupHref(finalSublevel)}>
                {say('Create a free account', 'Kostenloses Konto erstellen')}
              </Button>
            </Card>
          )}

          {!placedAtStart && (
            <Card interactive as={Link} to={FIRST_LESSON_HREF} className="flex items-center gap-4 p-4" data-placement-course>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-siegel-wash text-siegel">
                <BookOpen className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-[0.9375rem] font-bold text-ink">{say('Would you rather start from the beginning?', 'Möchten Sie lieber von vorn anfangen?')}</span>
                <span className="mt-0.5 block text-[0.875rem] leading-snug text-graphite">{say('Open lesson 1 for beginners. It is free and needs no account.', 'Öffnen Sie Lektion 1 für Anfänger. Sie ist kostenlos und braucht kein Konto.')}</span>
              </span>
            </Card>
          )}

          <details className="rounded-xl border border-rule bg-white p-4">
            <summary className="cursor-pointer py-2 font-bold text-siegel-deep">{say('Other ways to practise', 'Andere Wege zu üben')}</summary>
            <div className="mt-3 space-y-3">
          <Card interactive as={Link} to="/speaking/" className="flex items-center gap-4 p-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-siegel-wash text-siegel" aria-hidden="true"><Mic className="h-5 w-5" /></span>
            <span className="min-w-0">
              <span className="block text-[0.9375rem] font-bold text-ink">{say('Practise speaking with an AI', 'Sprechen mit einer KI üben')}</span>
              <span className="mt-0.5 block text-[0.8125rem] leading-snug text-graphite">
                {user
                  ? say('Have a conversation at your level, then get feedback on grammar, vocabulary and how clear you were.', 'Führen Sie ein Gespräch auf Ihrem Niveau. Danach bekommen Sie eine Rückmeldung zu Grammatik, Wortschatz und Verständlichkeit.')
                  : say('With a free account: a conversation at your level, then feedback on grammar, vocabulary and how clear you were.', 'Mit einem kostenlosen Konto: ein Gespräch auf Ihrem Niveau, danach eine Rückmeldung zu Grammatik, Wortschatz und Verständlichkeit.')}
              </span>
            </span>
          </Card>

          <Card interactive as="a" href={`/grammar/${finalSublevel.toLowerCase()}/`} className="flex items-center gap-4 p-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-siegel-wash text-siegel" aria-hidden="true"><BookOpen className="h-5 w-5" /></span>
            <span className="min-w-0">
              <span className="block text-[0.9375rem] font-bold text-ink">{say(<>Grammar topics for {finalSublevel}</>, <>Grammatikthemen für {finalSublevel}</>)}</span>
              <span className="mt-0.5 block text-[0.8125rem] leading-snug text-graphite">{say('Begin with grammar topics at your level', 'Beginnen Sie mit Grammatikthemen auf Ihrem Niveau')}</span>
            </span>
          </Card>

          {listeningScore != null && listeningScore < 70 && (
            <Card interactive as={Link} to="/listening/" className="flex items-center gap-4 p-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-siegel-wash text-siegel" aria-hidden="true"><Headphones className="h-5 w-5" /></span>
              <span className="min-w-0">
                <span className="block text-[0.9375rem] font-bold text-ink">{say('Practise listening', 'Hören üben')}</span>
                <span className="mt-0.5 block text-[0.8125rem] leading-snug text-graphite">{say('Improve your comprehension skills', 'Üben Sie das Hörverstehen')}</span>
              </span>
            </Card>
          )}

          {speakingPercentage != null && speakingPercentage < 70 && (
            <Card interactive as={Link} to="/speaking/" className="flex items-center gap-4 p-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-siegel-wash text-siegel" aria-hidden="true"><Mic className="h-5 w-5" /></span>
              <span className="min-w-0">
                <span className="block text-[0.9375rem] font-bold text-ink">{say('More speaking practice', 'Mehr Sprechen üben')}</span>
                <span className="mt-0.5 block text-[0.8125rem] leading-snug text-graphite">{say('Build confidence with AI conversations', 'Üben Sie in Gesprächen mit der KI')}</span>
              </span>
            </Card>
          )}

          {topWeakTopics[0] && (
            <Card interactive as="a" href={topWeakTopics[0].url} className="flex items-center gap-4 p-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-siegel-wash text-siegel" aria-hidden="true"><Repeat className="h-5 w-5" /></span>
              <span className="min-w-0">
                <span className="block text-[0.9375rem] font-bold text-ink">{say(<>Review {topWeakTopics[0].topic}</>, <>Wiederholen: {topWeakTopics[0].topic}</>)}</span>
                <span className="mt-0.5 block text-[0.8125rem] leading-snug text-graphite">{say('Strengthen your weakest area', 'Üben Sie dieses Thema noch einmal')}</span>
              </span>
            </Card>
          )}
            </div>
          </details>
        </div>
      </Reveal>


      <Reveal delay={180} className="mt-8">
        <h2 className="font-display text-[1.25rem] font-semibold tracking-[-0.01em] text-ink">{say('Test summary', 'Überblick über den Test')}</h2>
        <Card className="mt-3 overflow-hidden">
          {sections.map((section, index) => {
            const Icon = section.icon;
            return (
              <div key={index} className="flex items-center gap-3 border-b border-rule px-4 py-3.5 last:border-b-0">
                <span
                  className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-pill ${
                    section.completed ? 'bg-siegel-wash text-siegel' : 'bg-paper-sunk text-graphite'
                  }`}
                >
                  <Icon size={20} />
                </span>
                <div className="min-w-0 flex-1">
                  <span className="block text-[0.9375rem] font-bold text-ink">{section.name}</span>
                  <span className="block text-[0.875rem] tabular-nums text-graphite">{section.detail}</span>
                </div>
                {section.completed && section.score > 0 && (
                  <CheckCircle2 size={20} className="flex-shrink-0 text-accent-limette-ink" aria-hidden="true" />
                )}
              </div>
            );
          })}
        </Card>
      </Reveal>

      {/* Written Test Breakdown */}
      <Reveal delay={220} className="mt-8">
        <h2 className="flex items-center gap-2 font-display text-[1.25rem] font-semibold tracking-[-0.01em] text-ink">
          <PenTool size={20} className="text-siegel" aria-hidden="true" />
          {say('Written questions', 'Schriftliche Fragen')}
        </h2>
        <Card className="mt-3 overflow-hidden">
          {writtenSkills.map((skill) => {
            const pct = getTypePercentage(skill.key);
            return (
              <div key={skill.key} className="border-b border-rule px-5 py-4 last:border-b-0">
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <span className="text-[0.875rem] font-bold text-ink">{skill.label}</span>
                  <Chip tone={scoreTone(pct, 70, 50)}>{pct}%</Chip>
                </div>
                <div className="h-2 overflow-hidden rounded-pill bg-paper-sunk" aria-hidden="true">
                  {/* Dynamic: the measured share for this skill. */}
                  <div className="h-full rounded-pill bg-siegel" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </Card>
      </Reveal>

      {/* Listening Score (if taken) */}
      {listeningScore != null && (
        <Reveal delay={260} className="mt-8">
          <h2 className="flex items-center gap-2 font-display text-[1.25rem] font-semibold tracking-[-0.01em] text-ink">
            <Headphones size={20} className="text-siegel" aria-hidden="true" />
            {say('Listening', 'Hören')}
          </h2>
          <Card className="mt-3 p-5">
            <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
              <p className="font-display text-[2.25rem] font-semibold leading-none tracking-[-0.02em] text-ink">
                {listeningScore}%
              </p>
              <p className="flex-1 text-[0.9375rem] leading-relaxed text-graphite">
                {listeningScore >= 70 && say('You understood these recordings well', 'Sie haben diese Aufnahmen gut verstanden')}
                {listeningScore >= 50 && listeningScore < 70 && say('Good foundation, some practice recommended', 'Eine gute Grundlage. Etwas Übung hilft noch.')}
                {listeningScore < 50 && say('Focus on listening exercises to improve', 'Üben Sie besonders das Hören')}
              </p>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-pill bg-paper-sunk" aria-hidden="true">
              {/* Dynamic: the measured listening share. */}
              <div className="h-full rounded-pill bg-siegel" style={{ width: `${listeningScore}%` }} />
            </div>
          </Card>
        </Reveal>
      )}

      {/* Speaking Score (if taken) */}
      {speakingPercentage != null && (
        <Reveal delay={300} className="mt-8">
          <h2 className="flex items-center gap-2 font-display text-[1.25rem] font-semibold tracking-[-0.01em] text-ink">
            <Mic size={20} className="text-siegel" aria-hidden="true" />
            {say('Speaking', 'Sprechen')}
          </h2>
          <Card className="mt-3 p-5">
            <div className="flex flex-col items-center gap-1 border-b border-rule pb-4">
              <p className="font-display text-[2.75rem] font-semibold leading-none tracking-[-0.02em] text-ink">
                {speakingPercentage}
              </p>
              <span className="text-[0.875rem] text-graphite">{say('Overall score', 'Gesamtpunkte')}</span>
            </div>

            {speakingScoresObj && (
              <div className="mt-4 flex flex-col gap-3">
                {Object.entries(speakingScoresObj).map(([key, value]) => {
                  const labels = {
                    // The key is historical: the score is transcript-based clarity, not pronunciation.
                    pronunciation: say('Clarity', 'Verständlichkeit', 'الوضوح'),
                    grammar: say('Grammar', 'Grammatik', 'القواعد'),
                    vocabulary: say('Vocabulary', 'Wortschatz', 'المفردات'),
                    fluency: say('Fluency', 'Flüssigkeit', 'الطلاقة'),
                    comprehension: say('Understanding', 'Verständnis', 'الفهم')
                  };
                  return (
                    <div key={key}>
                      <div className="mb-1.5 flex items-center justify-between gap-3">
                        <span className="text-[0.875rem] font-bold text-ink">{labels[key] || key}</span>
                        <Chip tone={scoreTone(value, 16, 12)}>{value}/20</Chip>
                      </div>
                      <div className="h-2 overflow-hidden rounded-pill bg-paper-sunk" aria-hidden="true">
                        {/* Dynamic: this criterion's share of its 20 points. */}
                        <div className="h-full rounded-pill bg-siegel" style={{ width: `${(value / 20) * 100}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {speakingFeedback && (
              <Card tone="sunk" className="mt-4 p-4">
                <p className="text-[0.9375rem] leading-relaxed text-graphite">{speakingFeedback}</p>
              </Card>
            )}
          </Card>
        </Reveal>
      )}

      {/* Weak Areas — the gaps, on aprikose, under a heading that says so */}
      {topWeakTopics.length > 0 && (
        <Reveal delay={340} className="mt-8">
          <h2 className="flex items-center gap-2 font-display text-[1.25rem] font-semibold tracking-[-0.01em] text-ink">
            <BookOpen size={20} className="text-siegel" aria-hidden="true" />
            {say('What to repeat', 'Was Sie wiederholen können')}
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {topWeakTopics.map((topic, index) => (
              <a
                key={index}
                href={topic.url}
                className="inline-flex items-center rounded-pill bg-accent-aprikose-wash px-3.5 py-1.5 text-sm font-bold text-accent-aprikose-ink shadow-raise-aprikose transition-transform duration-feedback ease-out-strong select-none active:translate-y-1 active:shadow-none"
              >
                {topic.topic}
              </a>
            ))}
          </div>
        </Reveal>
      )}

      {/* Actions — the primary CTA lands the learner in a lesson that is open for them, or on the page
          of the course their level needs. It never promises a lesson behind a purchase. */}
      <Reveal delay={420} className="mt-8 flex flex-col-reverse gap-3 border-t border-rule pt-6 sm:flex-row">
        <Button variant="secondary" onClick={onRetake}>
          <RefreshCw size={18} />
          {say('Take the test again', 'Test noch einmal machen')}
        </Button>
        {/* "Free" only where the button opens lesson 1 for somebody who has not bought A1.1; an owner of a higher course goes to that course. */}
        {startCourse && !startCourse.owned && nextStep.to === FIRST_LESSON_HREF
          ? <Button variant="celebrate" size="lg" to={FIRST_LESSON_HREF} className="flex-1">{say('Try lesson 1 free', 'Lektion 1 kostenlos testen')}</Button>
          : <Button variant="celebrate" size="lg" {...nextStep} className="flex-1">
            {toCoursePage ? courseCta : say('Start your first lesson', 'Die erste Lektion beginnen')}
          </Button>}
      </Reveal>
    </div>
  );
};

export default LevelTestResults;
