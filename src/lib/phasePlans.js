// The four 28-day plans ("A1.1-Phase" to "A2.2-Phase"). They stood beside the
// courses and competed with them, so they are out of the interface (owner
// decision 2026-12-25): a new learner is shown the course of the level. Whoever
// has started a plan keeps it, with every tick.
//
// Started = at least one saved tick (a row in program_progress with the plan's
// key). There is no other enrolment. So a link to a plan asks startedPrograms()
// first (services/programProgress.js), and the plan's own page asks again
// (components/programs/PhasePlanGate.jsx).
//
// The keys are repeated here because the dashboard must not load four plans to
// show one link; tests/plans-retired.test.mjs compares them with the plans.
export const PHASE_PLANS = Object.freeze([
  { level: 'a1.1', href: '/a1-1-phase', programKey: 'a11_phase' },
  { level: 'a1.2', href: '/a1-2-phase', programKey: 'a12_phase' },
  { level: 'a2.1', href: '/a2-1-phase', programKey: 'a21_phase' },
  { level: 'a2.2', href: '/a2-2-phase', programKey: 'a22_phase' },
]);

export const PHASE_PLAN_KEYS = Object.freeze(PHASE_PLANS.map((plan) => plan.programKey));

/** The plans among `started` (a Set of program keys), in course order. Not known (null) = none to show. */
export const startedPlans = (started) => PHASE_PLANS.filter((plan) => Boolean(started?.has(plan.programKey)));
