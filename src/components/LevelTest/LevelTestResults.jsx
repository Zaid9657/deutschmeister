import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, BookOpen, RefreshCw, Headphones, Mic, PenTool, CheckCircle2, XCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSubscription } from '../../contexts/SubscriptionContext';
import { getTopicsForLevel } from '../../data/grammarTopics';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import Chip from '../ui/Chip.jsx';
import Reveal from '../ui/Reveal.jsx';
import Aurora from '../ui/Aurora.jsx';
import confettiBurst from '../../lib/confetti.js';
import { placementSignupHref, rememberPlacement, PLACEMENT_REF } from '../../lib/placement.js';
import { placedCourseHref, FIRST_LESSON_HREF } from '../../lib/firstRun.js';
import { focusTopics } from './placementResult.js';
import { FREE_LEKTION_LABEL, FREE_LESSON_LABEL, TRIAL_DAYS, TRIAL_SPEAKING_SESSIONS } from '../../data/marketing.js';
import { stationFor, EXAM_ROUTE } from '../../data/offers.js';
import { firstPartHref, firstPartOf } from '../../data/firstParts.js';
import { courseGuide } from '../../data/courseGuide.js';
import { coursePriceLine, PRICE_TAX_NOTE, PRICE_TAX_NOTE_DE, PRICE_TAX_NOTE_AR } from '../../data/pricing.js';
import { usePriceNow } from '../CoursePrice.jsx';
import useUiText from '../../hooks/useUiText.js';

// The earned moment (docs/design/playbook.md). Finishing the placement test IS
// a win — one confetti burst, one `celebrate` action — and that is true at
// every level, so nothing on this screen frames the result as a pass or a
// fail. The level is a starting line, not a grade.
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
  guestRun = false,
  onRetake
}) => {
  const { user } = useAuth();
  const { hasFullCourse } = useSubscription();
  const priceNow = usePriceNow();
  const { lang, say } = useUiText();

  // One burst per mount — the ref guards StrictMode's double effect and every
  // later re-render, so the celebration can never repeat itself.
  const celebratedRef = useRef(false);
  useEffect(() => {
    if (celebratedRef.current) return;
    celebratedRef.current = true;
    confettiBurst();
  }, []);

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
  // opens Lektion 1 itself (FIRST_LESSON_HREF, the primary CTA's target); any
  // higher result opens the same course's home (`?from=placement` — CurriculumHomePage reads it, and the
  // profile's current_level once signed in). "Your test suggests", never a
  // level or pass promise — the result is a starting line, not a grade.
  const placedAtStart = finalSublevel === 'A1.1';
  const courseHref = placedAtStart ? FIRST_LESSON_HREF : '/course/a1.1?from=placement';
  const courseLabel = placedAtStart ? say('Start your course at Lektion 1', 'Den Kurs mit Lektion 1 beginnen', 'ابدأ دورتك من الدرس الأول') : say('Open the A1.1 course', 'Kurs A1.1 öffnen', 'فتح دورة A1.1');
  const courseDetail = placedAtStart
    ? say(`Twelve short everyday situations, from the first „Hallo“. ${FREE_LEKTION_LABEL} is free, no account needed.`, `Zwölf kurze Situationen aus dem Alltag, vom ersten „Hallo“ an. ${FREE_LEKTION_LABEL} ist kostenlos und braucht kein Konto.`, 'اثنا عشر موقفًا يوميًا قصيرًا تبدأ من أول كلمة «Hallo». الدرس الأول مجاني ولا يحتاج إلى حساب.')
    : say(`${FREE_LESSON_LABEL} is free. The A1.1 course is sold separately.`, `${FREE_LEKTION_LABEL} ist kostenlos. Den Kurs A1.1 kaufen Sie einzeln.`, 'الدرس الأول مجاني، وتُشترى دورة A1.1 على حدة.');
  // Name and description come from the guide the course list and the course page use, too.
  const guide = placedTicket && courseGuide[station.level];
  const courseCta = placedTicket && say(`See the ${placedTicket.code} course`, `Kurs ${placedTicket.code} ansehen`, `اطّلع على دورة ${placedTicket.code}`);

  // Section completion status
  const sections = [
    {
      name: 'Written',
      icon: PenTool,
      completed: true,
      score: writtenPercentage,
      detail: `${totalCorrect}/${totalQuestions} correct`
    },
    {
      name: 'Listening',
      icon: Headphones,
      completed: listeningScore != null,
      score: listeningScore,
      detail: listeningScore != null ? `${listeningScore}%` : 'Skipped'
    },
    {
      name: 'Speaking',
      icon: Mic,
      completed: speakingPercentage != null,
      score: speakingPercentage,
      detail: speakingPercentage != null ? `${speakingPercentage}/100` : 'Skipped'
    }
  ];

  // Get the scores object from speaking evaluation
  const speakingScoresObj = speakingScore?.scores || null;
  const speakingFeedback = speakingScore?.feedback || null;

  const writtenSkills = [
    { key: 'grammar', label: 'Grammar' },
    { key: 'vocabulary', label: 'Vocabulary' },
    { key: 'reading', label: 'Reading' },
  ];

  return (
    <div className="mx-auto max-w-2xl px-4 pt-16 pb-16 sm:pt-20">
      {/* Header */}
      <section className="relative -mx-2 overflow-hidden rounded-clay px-2 py-6 text-center sm:-mx-4 sm:px-4 sm:py-8">
        <Aurora />
        <div className="hero-line relative">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-pill bg-accent-limette-wash text-accent-limette-ink">
            <Trophy size={34} />
          </span>
          <h1 className="mt-4 font-display text-[1.5625rem] font-semibold leading-tight tracking-[-0.018em] text-ink sm:text-[1.75rem]">
            Your suggested German level
          </h1>
        </div>
      </section>

      {/* The figure — the one featured card on the screen */}
      <Reveal delay={80} className="mt-3">
        <Card raised edge="siegel" className="p-6 text-center">
          <p className="font-display text-[3.25rem] font-semibold leading-none tracking-[-0.02em] text-ink">
            {finalSublevel}
          </p>
          {demotions.length > 0 && (
            // Say why the level moved. A silently lowered result reads as a
            // bug to the person who just scored well on the written section.
            <p className="mx-auto mt-4 max-w-prose text-[0.875rem] leading-relaxed text-graphite">
              Adjusted down one sub-level for your{' '}
              {demotions.join(' and ')} {demotions.length > 1 ? 'sections' : 'section'} —
              your written score alone would have placed you higher.
            </p>
          )}
        </Card>
      </Reveal>

      {/* Signup CTA for guests */}
      {!user && (
        <Reveal delay={140} className="mt-4">
          <Card raised edge="siegel" className="p-5 text-center sm:p-6">
            <p className="font-display text-[1.0625rem] font-semibold leading-snug text-ink sm:text-[1.125rem]">
              Save your results and start practicing at {finalSublevel}
            </p>
            <p className="mx-auto mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-graphite">
              {say(
                <>Create a free account and this result is saved to it. Your first {TRIAL_DAYS} days also include {TRIAL_SPEAKING_SESSIONS} AI speaking sessions. Courses are bought separately.</>,
                <>Erstellen Sie ein kostenloses Konto, dann wird dieses Ergebnis darin gespeichert. In den ersten {TRIAL_DAYS} Tagen sind auch {TRIAL_SPEAKING_SESSIONS} KI-Gespräche dabei. Kurse kaufen Sie einzeln.</>,
                <>أنشئ حسابًا مجانيًا لتُحفظ هذه النتيجة فيه. وتشمل أول {TRIAL_DAYS} أيام أيضًا جلسات محادثة مع الذكاء الاصطناعي، وعددها {TRIAL_SPEAKING_SESSIONS}. أما الدورات فتُشترى على حدة.</>,
              )}
            </p>
            {/* A plain href, not a router Link: public/attribution.js records
                ?ref=level-test only on a page load (src/lib/placement.js). */}
            <Button className="mt-4" href={placementSignupHref(finalSublevel)}>
              {say('Create a free account and save my result', 'Kostenloses Konto erstellen und Ergebnis speichern', 'أنشئ حسابًا مجانيًا واحفظ نتيجتي')}
            </Button>
          </Card>
        </Reveal>
      )}

      {/* Section Summary — reference rows, flat */}
      {/* Recommendations */}
      <Reveal delay={140} className="mt-6">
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

          {courseComingSoon && <p className="text-sm text-graphite" data-placement-coming-soon>{courseComingSoon} {EXAM_ROUTE.body}</p>}

          <Card interactive as={Link} to={courseHref} className="flex items-center gap-4 p-4" data-placement-course>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-siegel-wash text-siegel">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-[0.9375rem] font-bold text-ink">{courseLabel}</span>
              <span className="mt-0.5 block text-[0.8125rem] leading-snug text-graphite">{courseDetail}</span>
            </span>
          </Card>

          <details className="rounded-xl border border-rule bg-white p-4">
            <summary className="cursor-pointer py-2 font-bold text-siegel-deep">Other ways to practise</summary>
            <div className="mt-3 space-y-3">
          <Card interactive as={Link} to="/speaking/" className="flex items-center gap-4 p-4">
            <span className="text-2xl" aria-hidden="true">🗣️</span>
            <span className="min-w-0">
              <span className="block text-[0.9375rem] font-bold text-ink">Practice Speaking with AI</span>
              <span className="mt-0.5 block text-[0.8125rem] leading-snug text-graphite">
                Have a real conversation at your {finalSublevel} level, then get feedback on grammar, vocabulary and how clearly you got your meaning across.
              </span>
            </span>
          </Card>

          <Card interactive as="a" href={`/grammar/${finalSublevel.toLowerCase()}/`} className="flex items-center gap-4 p-4">
            <span className="text-2xl" aria-hidden="true">📚</span>
            <span className="min-w-0">
              <span className="block text-[0.9375rem] font-bold text-ink">Start {finalSublevel} Grammar</span>
              <span className="mt-0.5 block text-[0.8125rem] leading-snug text-graphite">Begin with grammar topics at your level</span>
            </span>
          </Card>

          {listeningScore != null && listeningScore < 70 && (
            <Card interactive as={Link} to="/listening/" className="flex items-center gap-4 p-4">
              <span className="text-2xl" aria-hidden="true">🎧</span>
              <span className="min-w-0">
                <span className="block text-[0.9375rem] font-bold text-ink">Practice Listening</span>
                <span className="mt-0.5 block text-[0.8125rem] leading-snug text-graphite">Improve your comprehension skills</span>
              </span>
            </Card>
          )}

          {speakingPercentage != null && speakingPercentage < 70 && (
            <Card interactive as={Link} to="/speaking/" className="flex items-center gap-4 p-4">
              <span className="text-2xl" aria-hidden="true">🗣️</span>
              <span className="min-w-0">
                <span className="block text-[0.9375rem] font-bold text-ink">More Speaking Practice</span>
                <span className="mt-0.5 block text-[0.8125rem] leading-snug text-graphite">Build confidence with AI conversations</span>
              </span>
            </Card>
          )}

          {topWeakTopics[0] && (
            <Card interactive as="a" href={topWeakTopics[0].url} className="flex items-center gap-4 p-4">
              <span className="text-2xl" aria-hidden="true">🎯</span>
              <span className="min-w-0">
                <span className="block text-[0.9375rem] font-bold text-ink">Review {topWeakTopics[0].topic}</span>
                <span className="mt-0.5 block text-[0.8125rem] leading-snug text-graphite">Strengthen your weakest area</span>
              </span>
            </Card>
          )}
            </div>
          </details>
        </div>
      </Reveal>


      <Reveal delay={180} className="mt-8">
        <h2 className="font-display text-[1.25rem] font-semibold tracking-[-0.01em] text-ink">Test Summary</h2>
        <Card className="mt-3 overflow-hidden">
          {sections.map((section, index) => {
            // Special treatment: speaking row for logged-out users who skipped it
            if (section.name === 'Speaking' && !section.completed && !user) {
              return (
                <div key={index} className="border-b border-rule px-4 py-3.5 last:border-b-0">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-pill bg-accent-aprikose-wash text-accent-aprikose-ink">
                      <Mic size={20} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="block text-[0.9375rem] font-bold text-ink">Speaking</span>
                      <span className="block text-[0.8125rem] font-bold text-accent-aprikose-ink">
                        Not tested yet — try a free session
                      </span>
                    </div>
                  </div>
                  <Button variant="secondary" size="sm" to="/speaking/" className="ml-0 mt-3 sm:ml-[3.25rem]">
                    <Mic size={14} />
                    Try a free AI speaking session at {finalSublevel}
                  </Button>
                </div>
              );
            }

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
                  <span className="block font-data text-[0.75rem] text-graphite">{section.detail}</span>
                </div>
                {section.completed ? (
                  <CheckCircle2 size={20} className="flex-shrink-0 text-accent-limette-ink" aria-hidden="true" />
                ) : (
                  <XCircle size={20} className="flex-shrink-0 text-graphite" aria-hidden="true" />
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
          Written Test Breakdown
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
            Listening Comprehension
          </h2>
          <Card className="mt-3 p-5">
            <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
              <p className="font-display text-[2.25rem] font-semibold leading-none tracking-[-0.02em] text-ink">
                {listeningScore}%
              </p>
              <p className="flex-1 text-[0.9375rem] leading-relaxed text-graphite">
                {listeningScore >= 70 && 'You understood these recordings well'}
                {listeningScore >= 50 && listeningScore < 70 && 'Good foundation, some practice recommended'}
                {listeningScore < 50 && 'Focus on listening exercises to improve'}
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
            Speaking Evaluation
          </h2>
          <Card className="mt-3 p-5">
            <div className="flex flex-col items-center gap-1 border-b border-rule pb-4">
              <p className="font-display text-[2.75rem] font-semibold leading-none tracking-[-0.02em] text-ink">
                {speakingPercentage}
              </p>
              <span className="text-[0.875rem] text-graphite">Overall Score</span>
            </div>

            {speakingScoresObj && (
              <div className="mt-4 flex flex-col gap-3">
                {Object.entries(speakingScoresObj).map(([key, value]) => {
                  const labels = {
                    // The key is historical: the score is transcript-based clarity, not pronunciation.
                    pronunciation: 'Verständlichkeit',
                    grammar: 'Grammatik',
                    vocabulary: 'Wortschatz',
                    fluency: 'Flüssigkeit',
                    comprehension: 'Verständnis'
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
            Areas to Focus On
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
          Retake Test
        </Button>
        <Button variant="celebrate" size="lg" {...nextStep} className="flex-1">
          {toCoursePage ? courseCta : say('Start your first lesson', 'Die erste Lektion beginnen')}
        </Button>
      </Reveal>
    </div>
  );
};

export default LevelTestResults;
