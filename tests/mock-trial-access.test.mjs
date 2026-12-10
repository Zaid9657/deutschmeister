// A live account trial opens the mock exam of a B-level exam track (telc B1,
// Goethe B1, DTZ, telc B2) and nothing else (owner approval 2026-12-10, LEARN-010).
// The decision is ONE pure function, trialOpensMock (src/data/modelltestGate.js).
// The guard is evaluated from its own source with the real entitlement
// functions, so a drift in either shows up here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as gate from '../src/data/modelltestGate.js';
import { ownsExamProgramme } from '../src/data/pricing.js';
import { fullCourseReason } from '../src/lib/levelEntitlement.js';
import { subscriptionStatus } from '../src/lib/subscriptionStatus.js';
import { EXAM_TRACKS } from '../src/data/examTracks.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

// The app's own trial definition, from its source.
const { checkTrialStatus } = vm.runInNewContext(
  `${read('src/services/subscriptionService.js').replace(/^import[\s\S]*?;\r?\n/gm, '').replace(/^export const /gm, 'const ')}\n({ checkTrialStatus });`,
  { supabase: {}, console, Date, subscriptionStatus },
);

const DAY = 86400000;
const iso = (offset) => new Date(Date.now() + offset * DAY).toISOString();
const bought = (product_key) => ({ product_key, status: 'active', created_at: '2026-12-02T10:00:00Z' });
const FRESH = { created_at: '2026-12-05T10:00:00Z' };

// Account states. `profile: null` = no profile could be read (unverified).
const STATES = {
  'live trial': { profile: { ...FRESH, trial_started_at: iso(-1), trial_ends_at: iso(6) } },
  'expired trial': { profile: { ...FRESH, trial_started_at: iso(-8), trial_ends_at: iso(-1) } },
  'no trial': { profile: { ...FRESH } },
  'unverified (profile read failed)': { profile: null },
  'signed out': { profile: null, signedOut: true },
  'pre-switch subscriber': {
    profile: { created_at: '2026-10-01T10:00:00Z', is_subscribed: true },
    subscription: { status: 'active', plan_type: 'monthly', subscription_start: '2026-10-01T10:00:00Z', subscription_end: iso(20) },
  },
  'post-switch AI Practice subscriber': {
    profile: { ...FRESH, is_subscribed: true, trial_started_at: iso(-3), trial_ends_at: iso(4) },
    subscription: { status: 'active', plan_type: 'monthly', subscription_start: '2026-12-05T10:00:00Z', subscription_end: iso(25) },
  },
  'A1.2 course buyer': { profile: { ...FRESH }, purchases: [bought('course_a1_2')] },
  'A1 Exam Pack owner': { profile: { ...FRESH }, purchases: [bought('a1_exam_pack')] },
};

const B_MOCKS = ['telc-b1', 'goethe-b1', 'dtz', 'telc-b2'];
const OTHER_MOCKS = ['start-deutsch-1', 'goethe-a2'];
const ABSCHLUSS = ['abschlusstest-a1-1', 'abschlusstest-a1-2', 'abschlusstest-a2-1', 'abschlusstest-a2-2'];
const ALL = [...B_MOCKS, ...OTHER_MOCKS, ...ABSCHLUSS];
const set = (...lists) => new Set(lists.flat());

// state → the slugs that open.
const OPEN = {
  'live trial': set(B_MOCKS),
  'expired trial': set(),
  'no trial': set(),
  'unverified (profile read failed)': set(),
  'signed out': set(),
  'pre-switch subscriber': set(ALL),
  // Paying, not in trial: gets the AI tools, no course, so no mock (open question for the owner).
  'post-switch AI Practice subscriber': set(),
  'A1.2 course buyer': set(['start-deutsch-1', 'abschlusstest-a1-2']),
  'A1 Exam Pack owner': set(['start-deutsch-1']),
};

// The guard's own three statements, run with the real functions.
const guard = read('src/components/ExamSubscriptionGuard.jsx');
const statements = ['examAccess', 'trialMock', 'canOpen']
  .map((name) => guard.match(new RegExp(`const ${name} = [^;]+;`))?.[0] ?? `const ${name} = undefined;`).join('\n');

function guardOpens(state, examSlug) {
  const { profile = null, subscription = null, purchases = [], signedOut = false } = state;
  if (signedOut) return false; // the guard answers !user before it looks at canOpen (asserted below)
  const account = { profile, subscription, purchases };
  const inTrial = checkTrialStatus(profile).isInTrial;
  return Boolean(vm.runInNewContext(`${statements}\ncanOpen`, {
    resolved: gate.resolveModelltestGate(examSlug),
    hasFullCourse: (level) => Boolean(fullCourseReason(account, level)),
    hasAccess: inTrial || subscriptionStatus(subscription).isActive,
    isInFreeTrial: () => inTrial,
    purchases, examSlug, ownsExamProgramme,
    trialOpensMock: gate.trialOpensMock,
  }));
}

for (const [name, state] of Object.entries(STATES)) {
  test(`guard truth table: ${name}`, () => {
    for (const slug of ALL) {
      assert.equal(guardOpens(state, slug), OPEN[name].has(slug), `${name} / ${slug}`);
    }
  });
}

test('an unknown slug is never opened by the trial rule', () => {
  assert.equal(typeof gate.trialOpensMock, 'function');
  assert.equal(gate.trialOpensMock('no-such-exam', true), false);
  assert.equal(gate.trialOpensMock(undefined, true), false);
});

test('trialOpensMock: B-level tracks follow the track data, a course test never does', () => {
  assert.equal(typeof gate.trialOpensMock, 'function');
  const derived = EXAM_TRACKS.filter((t) => t.hasMock && /^b/.test(gate.resolveModelltestGate(t.slug).gateLevel)).map((t) => t.slug);
  assert.deepEqual(derived.sort(), [...B_MOCKS].sort());
  for (const slug of ALL) assert.equal(gate.trialOpensMock(slug, true), B_MOCKS.includes(slug), slug);
  for (const slug of ALL) assert.equal(gate.trialOpensMock(slug, false), false, `${slug} without a live trial`);
  for (const bad of [undefined, null, 'true', 1, {}]) assert.equal(gate.trialOpensMock('telc-b2', bad), false, `trial flag ${String(bad)}`);
});

test('the guard checks the signed-out visitor before canOpen', () => {
  assert.ok(guard.indexOf('if (!user)') < guard.indexOf('if (!canOpen)'));
  assert.match(guard, /import \{ resolveModelltestGate, trialOpensMock \} from '\.\.\/data\/modelltestGate';/);
});

// Every place that decides or shows whether a mock is open reads the one function.
const SITES = ['src/components/ExamSubscriptionGuard.jsx', 'src/lib/dashboardPlan.js', 'src/pages/DashboardPage.jsx', 'src/lib/firstRun.js'];
for (const file of SITES) {
  test(`${file} reads trialOpensMock from modelltestGate`, () => {
    assert.match(read(file), /import \{[^}]*\btrialOpensMock\b[^}]*\} from '[^']*modelltestGate(\.js)?';/);
  });
}

test('no other source decides a mock from the band top sublevel without it', () => {
  const sources = [
    'src/components/ExamSubscriptionGuard.jsx', 'src/components/LevelSubscriptionGuard.jsx', 'src/lib/dashboardPlan.js',
    'src/lib/firstRun.js', 'src/lib/examFeedbackOffer.js', 'src/pages/DashboardPage.jsx',
  ];
  const deciders = sources.filter((f) => /hasFullCourse\(|hasLevelAccess\(/.test(read(f)) && /sublevels|ownsExamProgramme|resolveModelltestGate/.test(read(f)));
  // LevelSubscriptionGuard (a programme page, not a mock) and examFeedbackOffer (writing feedback)
  // gate other things; every other decider must use the shared rule.
  for (const f of deciders.filter((x) => !/LevelSubscriptionGuard|examFeedbackOffer/.test(x))) {
    assert.match(read(f), /trialOpensMock/, `${f} decides a mock and ignores the trial rule`);
  }
});

// The dashboard card and the onboarding goal show the same answer as the guard.
test('dashboard plan and onboarding goal open a B-level mock for a live trial only', async () => {
  const { dashboardPlan } = await import('../src/lib/dashboardPlan.js');
  const { onboardingGoalAction } = await import('../src/lib/firstRun.js');
  const { deriveCurrent } = await import('../src/services/currentPosition.js');
  const plan = (slug, inFreeTrial) => {
    const track = EXAM_TRACKS.find((t) => t.slug === slug);
    return dashboardPlan({
      profile: { exam_track: track.key, current_level: 'a1', created_at: '2026-12-05T10:00:00Z' }, purchases: [],
      hasLevelAccess: () => false, hasFullCourse: () => false, hasAccess: inFreeTrial, inFreeTrial,
      examActivity: false, lessonActivity: false, doneIds: new Set(), cur: deriveCurrent({}, 'a1'), walkLevel: 'a1.1',
    });
  };
  for (const slug of [...B_MOCKS, 'goethe-a2']) {
    const opens = B_MOCKS.includes(slug);
    assert.equal(plan(slug, true).href === `/modelltest/${slug}`, opens, `${slug} trial primary`);
    assert.notEqual(plan(slug, false).href, `/modelltest/${slug}`, `${slug} no trial`);
    assert.equal(plan(slug, false).secondary, null, `${slug} no trial offers no mock`);
  }
  for (const slug of B_MOCKS) {
    const track = EXAM_TRACKS.find((t) => t.slug === slug);
    const goal = (inFreeTrial) => onboardingGoalAction({ examTrack: track.key, hasLevelAccess: () => false, inFreeTrial });
    if (goal(true).href === `/modelltest/${slug}`) {
      assert.equal(goal(true).locked, false, `${slug} mock is open on a live trial`);
      assert.equal(goal(false).locked, true, `${slug} mock is locked without it`);
    } else {
      assert.equal(goal(true).locked, true, `${slug} writing task keeps its own gate`);
    }
  }
});

test('look-alike slugs stay closed on a live trial', () => {
  for (const slug of ['abschlusstest-b1-1', 'abschlusstest-b1-2', 'DTZ', 'Telc-B1', 'telc-b2 ', 'telc-b2/run', 'telc-b2x', 'dtz?x=1', ' dtz']) {
    assert.equal(gate.trialOpensMock(slug, true), false, JSON.stringify(slug));
    // (the guard's old hasAccess fallback for an unresolved slug is untouched; the page itself is not-found)
  }
});
