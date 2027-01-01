// THE funnel event registry — what each analytics event means, when it fires,
// and which properties it may carry. Shared by both front ends.
//
// DUPLICATED between the SPA and the Astro site (byte-identical, enforced by
// scripts/check-duplicates.mjs), like pricing.js and marketing.js.
//
// WHY THIS EXISTS. Until 2026-10 the Astro pages (/, /pricing/, /courses/…)
// sent no events at all, so a checkout started there was invisible, and the
// SPA's names lived only in the code that fired them. One registry means the
// homepage and the app describe the same funnel with the same words, and a
// GA4 report can be read without archaeology. docs/redesign-2026-10/measurement.md
// is the human-readable version of this file.
//
// THREE RULES.
//   1. Events go out only after the visitor accepted analytics
//      (dm_cookie_consent === 'accepted', set by public/consent.js). Before
//      that they are dropped, never queued.
//   2. No personal data and no learner text: properties pass through
//      sanitizeProps(), which keeps only the ALLOWED_PROPS keys and drops any
//      value that could be an email address or free text.
//   3. A client event is an OBSERVATION, never money. A purchase is real when
//      the Lemon Squeezy webhook writes a `purchases` row (weekly_truth reads
//      it). checkout_completed is the browser seeing a success screen, which a
//      refund, a blocked overlay or a reload can all make disagree with the ledger.

/**
 * name → { when: plain-language trigger, once: fire at most once per page view
 * (per `surface`/`product`) }. Keep `when` precise: it is what the report means.
 */
export const EVENTS = {
  resource_start: { when: 'First interaction with a free-library activity. Excludes simple visits.', once: false },
  resource_transfer: { when: 'First response to an application task. The result and whether help was used are finite labels.', once: false },
  resource_complete: { when: 'A learner finishes a practice activity. Completion is not an exam pass.', once: false },
  resource_course_click: { when: 'A course outline or free course entry was chosen from a resource. Measure actual starts separately.', once: false },
  // --- Marketing site (Astro) -------------------------------------------------
  deadline_card_view: { when: 'The launch deadline card is at least half visible in the active tab.', once: true },
  experiment_view: { when: 'The common comparison area is at least half visible in the active tab. Surface names the test and variant names the arm.', once: true },
  film_view: { when: 'The launch film is playing and at least half visible in the active tab. A poster alone never counts.', once: true },
  film_click: { when: 'The visitor activates a link tagged as the launch film CTA.', once: false },
  offer_viewed: {
    when: 'An offer surface (the station line, a ticket, a pricing column) is at least half on screen.',
    once: true,
  },
  demo_started: { when: 'The visitor checks their first answer in the "Der erste Halt" demo.', once: true },
  demo_completed: { when: 'All items of the "Der erste Halt" demo are answered correctly.', once: true },
  course_choice_saved: { when: 'A learner explicitly saves or removes a course choice on this browser.', once: false },
  course_sample_answered: { when: 'A visitor chooses a reply in the course example. Only correctness and the scene are counted.', once: false },
  practice_card_requested: { when: 'A learner explicitly requests the local practice note or calendar entry.', once: false },
  course_help_opened: { when: 'A learner opens the course question dialog while deciding on a course.', once: false },
  course_rated: { when: 'A signed-in learner rates a finished course privately, with analytics permission.', once: false },
  course_selected: { when: 'A station, a fit-chooser answer or a course card is chosen.', once: false },
  checkout_intent: { when: 'A Buy or AI Practice button is pressed, before the sign-in check.', once: false },
  checkout_opened: { when: 'The Lemon Squeezy checkout is opened for a signed-in buyer (overlay or same tab).', once: false },

  // --- App (SPA) — names already in use since 2026-08 ---------------------------
  // Keep the historical names for existing reports. Use just one name
  // per milestone in a funnel, never sum the two signup events.
  signup_started: { when: 'A validated signup form is submitted or the visitor starts Google signup.', once: false },
  signup_start: { when: 'Same start as signup_started, including Google signup from the speaking gate.', once: false },
  lesson1_start: { when: 'A new A1.1 lesson 1 run starts in the player. A visit or resume does not count.', once: false },
  level_test_start: { when: 'A new placement test starts, including a retake. A resume does not count.', once: false },
  level_test_complete: { when: 'A placement result is first displayed, including skipped sections. Reopening results does not count.', once: false },
  ai_session_start: { when: 'A live speaking session starts after microphone and server checks. Surface is speaking or placement.', once: false },
  signup_completed: { when: 'A new account is confirmed and signed in for the first time on this browser (surface = save-letter when the panel under an exam letter was the last door).', once: true },
  letter_started: { when: 'A visitor without an account types the first words of an exam letter (topic = the task key; never the text). Once per task and page view.', once: false },
  letter_ask_shown: { when: 'A visitor without an account asks for the assessment of a letter and sees the panel that offers the account (topic = the task key).', once: false },
  verification_email_resent: { when: 'The learner asks for the confirmation mail again (sign-up, sign-in or verify-email screen) and it was sent.', once: false },
  email_verified: { when: 'The verify-email screen sees the address confirmed.', once: true },
  onboarding_completed: { when: 'The onboarding slides are finished or left.', once: true },
  dashboard_viewed: { when: 'A personalised dashboard recommendation is ready, once per visit.', once: true },
  dashboard_action: { when: 'The learner chooses a dashboard recommendation, switches course or attempts a quick exercise.', once: false },
  lesson_started: { when: 'Start is pressed in the course lesson player or a guest starts from the mobile home button or home conversation. Opening the intro or resuming does not start a new run.', once: false },
  lesson_completed: {
    when: 'A course Lektion reaches its recap (practice_pct = first-try practice score; listening, speaking, writing = what the run measured, as the recap states it).',
    once: false,
  },
  lesson_first_sentence: { when: 'In the model-first pretest of Lektion 1, the learner writes their own introduction with the model hidden (hit = it was an introduction).', once: false },
  lesson_resumed: { when: 'The lesson player reopens a saved, unfinished run of a Lektion (same run_id as its lesson_started).', once: false },
  lesson_stage_viewed: { when: 'A stage of a Lektion run is shown for the first time in that run (step = the stage key, or scene:<chunk>:hear|meaning|say for each guided scene item).', once: false },
  first_part_opened: { when: 'The free first part of a course from A2.1 to B2.2 (/course/first) is shown for the first time on a device, without a saved place.', once: false },
  first_part_finished: { when: 'The last step of that free part is done and the page shows how the course goes on.', once: false },
  lesson_sync_failed: {
    when: 'A finished Lektion could not be written to the account; it is kept on the device and retried (step = attempts | progress | cards).',
    once: false,
  },
  speaking_first_turn: { when: 'A first speaking turn changes stage or stops; fixed stage/result labels only, no audio or transcript.', once: false },
  paywall_shown: { when: 'A lock, paywall or speaking-limit offer is rendered.', once: false },
  pricing_viewed: { when: 'The price page inside the app (/subscription) is opened, once per visit to it.', once: true },
  social_clicked: {
    when: 'A link to one of our social channels (SOCIAL_LINKS in navigation.js) is clicked; `surface` says where, `channel` which.',
    once: false,
  },
  checkout_started: { when: 'The app opens a checkout (the SPA name for checkout_opened); plan = the product key, amount = the price on the button, both from pricing.js.', once: false },
  checkout_reopened: { when: 'The learner presses „Open payment again“ on /subscription after closing the payment page; plan = the product key. It is not a new start.', once: false },
  open_purchase_continued: { when: 'The learner follows the line „You were about to buy …“ back to /subscription; plan = the product key.', once: false },
  checkout_completed: {
    when: 'The browser observes a successful checkout once (overlay success, or access appearing after a pending checkout). Not revenue.',
    once: true,
  },
};

/** The only property keys any event may carry. Anything else is dropped. */
export const ALLOWED_PROPS = [
  'surface', // which block fired it: hero, line, ticket, fit, pricing_level, pricing_pro, course_page…
  'product', // a pricing.js product key: course_a1_2, monthly, yearly, telc_b1_komplett
  'level', // lowercase sub-level: a1.1 … b2.2
  'choice', // a fit-chooser answer id
  'step', // demo item number, onboarding slide
  'result', // demo verdict: correct | typo | wrong
  'variant', // homepage copy variant id (sequential experiments)
  'plan', // monthly | yearly | a product key (SPA checkout)
  'amount', // gross price in EUR (a number from pricing.js, never typed by the visitor)
  'feature', // paywall feature id
  'topic', // grammar/lesson slug, or a writing-task key
  'run_id', // one lesson-player run (runState.js): joins start, stages and completion — random, never personal
  'signed_in', // boolean
  'practice_pct', // lesson_completed: first-try practice score, 0–100
  'listening', 'speaking', 'writing', // lesson_completed: skillStatus.js states (heard, recognised, assessed, skipped …)
  'entry_page', // first path of this page view
  'channel', // a SOCIAL_LINKS key: youtube | instagram | facebook | telegram
  'dm_source', 'dm_medium', 'dm_campaign', // first-touch attribution labels (public/attribution.js)
  // Fixed values the app already sends; until 2026-10-25 the GA mirror dropped them.
  'exit_path', // onboarding_completed: first-lesson | level-test | dashboard
  'slide', // onboarding slide number
  'hit', // lesson_first_sentence: boolean
  'offer', 'reason', 'moment', // paywall_shown, speaking limit: course | pro, why, when it showed
  // GA4 revenue parameters (checkout_completed → purchase). value = the bought
  // product's price charged now (launch or list price) from pricing.js by product key; currency = CURRENCY.
  'value', 'currency',
  'transaction_id', // a Lemon Squeezy order id, only once the browser can know it (today it cannot)
];

/**
 * GA4 counts key events and revenue only under its own standard names, so each
 * sender also sends this standard twin of an event to GA4 (gtag only, never
 * PostHog), with the same sanitised props. Our names are kept: reports and
 * PostHog keep reading them. Mark sign_up and purchase as key events in GA4 Admin.
 */
export const GA4_STANDARD_EVENTS = {
  signup_completed: 'sign_up',
  checkout_opened: 'begin_checkout',
  checkout_started: 'begin_checkout',
  checkout_completed: 'purchase',
};

const MAX_LEN = 64;
// An email address, or anything with whitespace runs long enough to be prose.
const LOOKS_PERSONAL = /@|\s.*\s.*\s/;

/** Keep only allowed keys with short, non-personal scalar values. */
export function sanitizeProps(props) {
  const out = {};
  if (!props || typeof props !== 'object') return out;
  for (const key of ALLOWED_PROPS) {
    if (!(key in props)) continue;
    const v = props[key];
    if (typeof v === 'boolean') out[key] = v;
    else if (typeof v === 'number' && Number.isFinite(v)) out[key] = v;
    else if (typeof v === 'string' && v.length > 0 && v.length <= MAX_LEN && !LOOKS_PERSONAL.test(v)) out[key] = v;
  }
  return out;
}

export const isFunnelEvent = (name) => Object.prototype.hasOwnProperty.call(EVENTS, name);

/** The dedupe key for once-per-view events: one per event and surface/product. */
export const onceKey = (name, props = {}) => `${name}:${props.surface || ''}:${props.product || ''}`;
