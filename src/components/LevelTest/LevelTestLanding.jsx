import { ClipboardCheck, Clock, BarChart3, Lightbulb, PenTool, Headphones, Mic, ChevronRight, Award, GraduationCap, Repeat } from 'lucide-react';
import Button from '../ui/Button.jsx';
import Card from '../ui/Card.jsx';
import Chip from '../ui/Chip.jsx';
import SectionHeading from '../ui/SectionHeading.jsx';
import Reveal from '../ui/Reveal.jsx';
import PlacementPreview from './PlacementPreview.jsx';
import {
  levelTestFacts, levelTestSteps, LEVEL_TEST_RESULT, LEVEL_TEST_TIP,
  LEVEL_TEST_TITLE, LEVEL_TEST_EYEBROW, LEVEL_TEST_LEAD, LEVEL_TEST_LEAD_ACCOUNT,
} from '../../data/levelTestPage.js';

// The front door of the free funnel — the first screen a stranger meets. The words are
// src/data/levelTestPage.js, shared with the static copy, and say what THIS person gets: a visitor has no
// speaking part and one recording, an account has all of it.

const FACT_ICONS = { minutes: Clock, sections: ClipboardCheck, levels: BarChart3 };
const STEP_ICONS = { written: PenTool, listening: Headphones, speaking: Mic };
const RESULT_ICONS = { level: Award, course: GraduationCap, topics: Repeat };

// `resumeAt` names where a run this tab left unfinished stopped ("question 12 of
// 40", "the listening section"; src/pages/LevelTest.jsx); `lastLevel` is the result of a finished one. While
// either is set, going back to it is the one primary action and a fresh start turns secondary.
const LevelTestLanding = ({ onStart, resumeAt = null, onResume, lastLevel = null, onShowResult, signedIn = false }) => {
  const FACTS = levelTestFacts(signedIn);
  const STEPS = levelTestSteps(signedIn);
  return (
    <div className="mx-auto max-w-2xl px-4 pt-20 pb-16">
      <section className="py-6 sm:py-10">
        <div className="hero-line">
          <SectionHeading
            size="page"
            level={1}
            align="center"
            eyebrow={LEVEL_TEST_EYEBROW}
            title={LEVEL_TEST_TITLE}
          />
          <div className="mt-5 text-center" data-level-test-start>
            {resumeAt ? (
              <div data-level-test-resume>
                <Button size="lg" shimmer onClick={onResume}>
                  Continue your test
                  <ChevronRight size={20} />
                </Button>
                <p className="mt-3 text-sm text-graphite">You stopped at {resumeAt}. Your answers so far are kept in this tab.</p>
                <Button size="sm" variant="secondary" className="mt-3" onClick={onStart}>Start a new test</Button>
              </div>
            ) : lastLevel ? (
              <div data-level-test-last={lastLevel}>
                <p className="text-[0.9375rem] font-bold text-graphite">Your last result</p>
                <p className="mt-1 font-display text-[2.5rem] font-semibold leading-none text-ink" dir="ltr">{lastLevel}</p>
                <Button size="lg" className="mt-4" onClick={onShowResult}>
                  See my result and my course
                  <ChevronRight size={20} />
                </Button>
                <p className="mt-3 text-sm text-graphite">Your result is kept until you close this tab.</p>
                <Button size="sm" variant="secondary" className="mt-3" onClick={onStart}>Take the test again</Button>
              </div>
            ) : (
              <>
                <Button size="lg" shimmer onClick={onStart}>
                  Start the test
                  <ChevronRight size={20} />
                </Button>
                <p className="mx-auto mt-4 max-w-md text-[0.9375rem] leading-relaxed text-graphite">{signedIn ? LEVEL_TEST_LEAD_ACCOUNT : LEVEL_TEST_LEAD}</p>
              </>
            )}
          </div>
        </div>
      </section>

      <PlacementPreview />

      {/* At a glance */}
      <Reveal delay={90} className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {FACTS.map((fact) => {
          const Icon = FACT_ICONS[fact.key];
          return (
            <Card key={fact.key} tone="sunk" className="flex items-center gap-3 px-4 py-3">
              <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-clay bg-white text-siegel">
                <Icon size={20} aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block font-display text-[1.125rem] font-semibold leading-tight text-ink">{fact.value}</span>
                <span className="block text-[0.8125rem] font-bold text-graphite">
                  {fact.label}
                </span>
              </span>
            </Card>
          );
        })}
      </Reveal>

      {/* Test structure */}
      <section className="mt-10">
        <SectionHeading align="center" title="How it works" />
        <ol className="mt-5 flex flex-col gap-3">
          {STEPS.map((step) => {
            const Icon = STEP_ICONS[step.key];
            return (
              <Card key={step.key} as="li" className="flex items-start gap-3 p-4 sm:items-center sm:gap-4">
                <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-clay bg-siegel-wash text-siegel">
                  <Icon size={24} aria-hidden="true" />
                </span>
                {/* The time stands under the text on a phone: beside it, it left four words a line. */}
                <div className="flex min-w-0 flex-1 flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-4">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-[1.125rem] font-semibold leading-tight text-ink">
                      {step.title}
                    </h3>
                    <p className="mt-1 text-[0.9375rem] leading-snug text-graphite">{step.body}</p>
                  </div>
                  <Chip tone="quiet" className="flex-shrink-0">{step.time}</Chip>
                </div>
              </Card>
            );
          })}
        </ol>
      </section>

      {/* What you get — reference material, so it stays flat */}
      <section className="mt-10">
        <SectionHeading align="center" title="What you see at the end" />
        <Reveal delay={90} className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {LEVEL_TEST_RESULT.map((item) => {
            const Icon = RESULT_ICONS[item.key];
            return (
              <Card
                key={item.key}
                className="flex flex-row items-center gap-3 p-4 text-start sm:flex-col sm:text-center"
              >
                <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-clay bg-siegel-wash text-siegel">
                  <Icon size={20} aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <strong className="block text-[0.9375rem] font-bold leading-tight text-ink">{item.title}</strong>
                  <span className="mt-1 block text-[0.875rem] leading-snug text-graphite">{item.body}</span>
                </span>
              </Card>
            );
          })}
        </Reveal>
      </section>

      <Card tone="sunk" className="mt-8 flex items-start gap-3 p-4">
        <Lightbulb size={20} className="mt-0.5 flex-shrink-0 text-graphite" aria-hidden="true" />
        <p className="text-[0.9375rem] leading-relaxed text-graphite">{LEVEL_TEST_TIP}</p>
      </Card>
    </div>
  );
};

export default LevelTestLanding;
