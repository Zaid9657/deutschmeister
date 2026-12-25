// Activation lifecycle — the behavioural half of the funnel's missing middle.
//
// The trial sequence (trial-lifecycle.mjs) is clock-based: it fires on days
// 3, 6 and 8 whatever the user did. This one is behaviour-based: it reaches
// ONLY users who signed up and then never opened a single lesson — the
// audit's diagnosed cliff, where ~85% of ~170 monthly signups stall. Two
// messages, once each, per user:
//
//   activation_d1 — day 1–2 after signup, zero lessons: Lektion 1 of the free
//                   course, or, for a learner who chose an A2, B1 or B2 exam,
//                   that exam's free guide (2026-12-25)
//   activation_d4 — day 4–5, still zero lessons: the one feature worth seeing
//
// The windows are chosen to be DISJOINT from the trial sequence's (days 3–4,
// 6–7 and 7–8 from signup for a 7-day trial), so no user gets two lifecycle
// mails on the same day. Both jobs count those days from 00:00 UTC of the
// run's day (trial-lifecycle.mjs utcDayStart), so the 90 minutes between their
// runs cannot make them meet. tests/lifecycle.test.mjs pins this against the
// real 08:00 and 09:30 runs; move a window and the test tells you which day
// now collides.
//
// THE RULE THIS FUNCTION EXISTS TO KEEP: never tell someone they have not
// used a lesson when they have. Selection reads public.lifecycle_customer_state
// (the ONE definition of funnel status — migrations/2026-08-22-activation-
// lifecycle.sql, widened by 2026-09-28-lifecycle-lesson-activity.sql to count
// every lesson-activity source, the A1.1 course player included), and
// eligibility is RE-READ immediately before the claim, so a user who does
// their first lesson between selection and send is dropped. This file never
// queries an activity table itself: which tables count is the view's job, and
// tests/lifecycle.test.mjs fails if a source is missing from it.
//
// Both reads also require has_lesson_activity = false. That column exists only
// once the 2026-09-28 migration is applied, so on the older view the query
// errors and nothing is sent. The job fails closed and never mails on the
// three-table definition that let A1.1 learners through.
//
// SHIPS OFF, twice over:
//   1. LIFECYCLE_ACTIVATION_ENABLED must be exactly 'true' or the run no-ops
//      with a log line. The variable does not exist until an owner sets it.
//   2. Even switched on, an unmigrated database cannot send: selection reads
//      the view and the ledger's CHECK rejects the new kinds, and a failed
//      claim means no send (claim-before-send, same as trial-lifecycle).
// Canary: while LIFECYCLE_TEST_RECIPIENTS is set (comma-separated addresses),
// only those addresses are claimed or mailed — everyone else is skipped and
// left unclaimed, so emptying the list later resumes them from scratch.
// Dry run: ?dry=1 with the campaign secret reports counts, sends nothing,
// claims nothing.
import { schedule } from '@netlify/functions';
import { createClient } from '@supabase/supabase-js';
import { BRAND, emailHeader, ctaCell } from './_shared/brand.mjs';
import { tagEmailLink } from './_shared/emailLinks.mjs';
import { socialFooterLine } from './_shared/socialLinks.mjs';
import { unsubscribeSecret, unsubscribeUrl, unsubscribeHeaders } from './_shared/unsubscribe.mjs';
import { utcDayStart } from './trial-lifecycle.mjs';
import { continueUrl } from './continue.mjs';
import { resolveNextPaths, FIRST_STEP_PATH } from './course-reminder.mjs';
import { EXAM_TRACKS } from './_shared/supportCatalog.mjs';

const supabaseUrl = process.env.SUPABASE_URL || 'https://omqyueddktqeyrrqvnyq.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const FROM_ADDRESS = 'Zaid from DeutschMeister <zaid@deutsch-meister.de>';
const BASE_URL = 'https://deutsch-meister.de';
const UNSUB_SECRET = unsubscribeSecret();
const CAMPAIGN_SECRET = process.env.CAMPAIGN_SECRET;
const BATCH_SIZE = 100;

let supabase;
try {
  supabase = supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;
} catch (e) {
  console.error('Supabase init error:', e.message);
}

// ─── windows ─────────────────────────────────────────────────────────────────

// [lower, upper) in days since registration, counted from 00:00 UTC of the
// run's day. Exported for the disjointness test. Trial windows for reference
// (do not overlap them): day3 = [3,4), day6 ≈ [6,7), ended ≈ [7,8).
export const WINDOWS = {
  activation_d1: { lowerDays: 1, upperDays: 2 },
  activation_d4: { lowerDays: 4, upperDays: 5 },
};

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The [lower, upper) bounds (ISO) of registered_at for the run at `now`, or over
 * a sentinel `span` = { first, last } of run times. Measured from the start of
 * the run's UTC day, the reference trial_day3 uses too (utcDayStart).
 */
export function activationWindowBounds(kind, { span = null, now = Date.now() } = {}) {
  const w = WINDOWS[kind];
  return {
    lower: new Date(utcDayStart(span ? span.first : now) - w.upperDays * DAY_MS).toISOString(),
    upper: new Date(utcDayStart(span ? span.last : now) - w.lowerDays * DAY_MS).toISOString(),
  };
}

/** The first midnight at which a run selects a registration at `at` (ms): the run that day comes after it. */
export function activationWindowOpens(kind, at) {
  return utcDayStart(at + WINDOWS[kind].lowerDays * DAY_MS) + DAY_MS;
}

// ─── copy ────────────────────────────────────────────────────────────────────
// English (the post-signup product is English); Zaid voice, same register as
// trial-lifecycle. No urgency, no invented counts, no price figures — the
// claim tests ban them here. Both messages assume, correctly by construction,
// that the reader has not started a lesson.

const SHELL = ({ heading, body, ctaHref, ctaLabel, footerHref, unsubUrl }) => `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${heading}</title></head>
<body style="margin:0;padding:0;background:${BRAND.paper};font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.paper};padding:40px 16px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:${BRAND.white};border-radius:16px;overflow:hidden;border:1px solid ${BRAND.rule};">
        <tr>${emailHeader()}</tr>
        <tr>
          <td style="padding:36px 32px 28px;">
            ${body}
            <table cellpadding="0" cellspacing="0" style="margin:28px 0;">
              <tr>${ctaCell(ctaHref, ctaLabel)}</tr>
            </table>
            <p style="margin:0;font-size:16px;color:${BRAND.ink};line-height:1.6;">— Zaid</p>
          </td>
        </tr>
        <tr>
          <td style="padding:20px 32px;border-top:1px solid ${BRAND.rule};text-align:center;">
            <p style="margin:0;font-size:12px;color:${BRAND.graphite};line-height:1.6;">
              DeutschMeister · <a href="${footerHref}" style="color:${BRAND.graphite};">deutsch-meister.de</a>${socialFooterLine(BRAND.graphite)}<br>
              <a href="${unsubUrl}" style="color:${BRAND.graphite};">Unsubscribe from DeutschMeister emails</a>
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

const P = (text) => `<p style="margin:0 0 16px;font-size:16px;color:${BRAND.graphite};line-height:1.6;">${text}</p>`;

// Lektion 1 of the free A1.1 course: the first lesson row is the activation
// event this mail exists for, and the lesson needs no account. An SPA route, so
// no trailing slash (src/lib/firstRun.js FIRST_LESSON_HREF; the tests pin the two
// together). Until 2026-10-25 the CTA was the level test, promised as "ten
// minutes" against about 20 (PLACEMENT_TEST_MINUTES in src/data/marketing.js),
// and finishing it is not lesson activity. The test stays as a text link, with
// no duration: a function cannot import marketing.js, and a typed figure rots.
const FIRST_LESSON_URL = `${BASE_URL}/course/a1.1/l/1`;
const LEVEL_TEST_HREF = tagEmailLink(`${BASE_URL}/level-test/`, { medium: 'lifecycle', campaign: 'activation-d1', content: 'level-test' });

export const TEMPLATES = {
  activation_d1: {
    subject: 'Your first lesson: Lektion 1',
    ctaHref: FIRST_LESSON_URL,
    ctaLabel: 'Start Lektion 1 →',
    body:
      P('Hey! You signed up for DeutschMeister — and then, if the data is right, life happened. That\'s normal; it\'s what happens to most people after most signups.') +
      P(`So here's the smallest useful first step: <strong style="color:${BRAND.ink};">Lektion 1</strong> of the A1.1 course. It is free and starts with the first Hallo, one short step per screen.`) +
      P(`Already know some German? The <a href="${LEVEL_TEST_HREF}" style="color:${BRAND.siegel};">level test</a> tells you which lesson to start with. The first one you finish is the one that makes the second one easy.`),
  },
  // `nextStep: true` (2026-11-15): the button is the learner's signed continue
  // link (continue.mjs) to their next step; with no lesson activity, which this
  // audience has by construction, that is Lektion 1 (`ctaHref`). Until then it
  // opened /analyze/. Link target only: the label and body are owner wording.
  activation_d4: {
    subject: 'The three-second trick for German sentences',
    ctaHref: `${BASE_URL}${FIRST_STEP_PATH}`,
    nextStep: true,
    ctaLabel: 'Analyze a sentence →',
    body:
      P('One more nudge from me, and then I\'ll leave you in peace.') +
      P(`If you only ever try one thing here, make it <strong style="color:${BRAND.ink};">Sentence X-Ray</strong>: paste any German sentence and it shows you what every word is doing — the case, the role, and <em>why</em>. It's the difference between memorising German and understanding it.`) +
      P('Paste a sentence from anywhere — a song, a meme, a letter from the Amt. Three seconds later it makes sense.'),
  },
};

// The first mail for an A2, B1 or B2 exam goal (2026-12-25). Someone who told us
// they are preparing for telc B1 was invited to "the first Hallo" of A1.1. Their
// free exam guide is the useful first page: /leitfaden/<slug>/ explains the exam
// part by part and offers no course (the /pruefung/ hub does, and this mail makes
// no offer). An A1 goal, no goal, and a key this list does not know keep
// Lektion 1. English with the same message in German; the guide itself is in
// German, and the mail says so.
export const examGoal = (key) => EXAM_TRACKS.find((track) => track.key === key && track.level !== 'A1') || null;

const examGuideTemplate = (exam) => ({
  subject: `Your free exam guide: ${exam.nameDe}`,
  ctaHref: `${BASE_URL}/leitfaden/${exam.slug}/`,
  ctaContent: 'exam-guide',
  ctaLabel: 'Open the exam guide →',
  body:
    P('Hey! Thanks for signing up to DeutschMeister. Here is a good first page for you.') +
    P(`You chose <strong style="color:${BRAND.ink};">${exam.nameDe}</strong>. Start with the free exam guide. It shows you every part of the exam. The guide is written in German.`) +
    `<p lang="de" style="margin:0 0 16px;padding:0 0 0 14px;border-left:3px solid ${BRAND.rule};font-size:16px;color:${BRAND.graphite};line-height:1.6;">Sie haben ${exam.nameDe} gewählt. Beginnen Sie mit dem kostenlosen Prüfungsguide. Er zeigt Ihnen alle Teile der Prüfung.</p>` +
    P(`Not sure where you stand? The <a href="${LEVEL_TEST_HREF}" style="color:${BRAND.siegel};">level test</a> tells you which lesson to start with.`),
});

/** The template for one learner: the exam guide for an A2–B2 goal in the first mail, else the kind's own. */
export function templateFor(kind, { examTrack = null } = {}) {
  const exam = kind === 'activation_d1' ? examGoal(examTrack) : null;
  return exam ? examGuideTemplate(exam) : TEMPLATES[kind];
}

// Every link into the site carries the lifecycle UTM tags, so a click reaches
// dm_attribution as source "email" instead of untracked or a webmail host
// (docs/tracking-links.md, "Our own email"). The campaign is the kind with
// hyphens (activation_d1 -> activation-d1); utm_content names the link. A CTA
// to a prerendered route keeps its trailing slash before the query, one to the
// course (an SPA route) has none (test 5 in tests/lifecycle.test.mjs). The
// unsubscribe link is never tagged. A `nextStep` button is the signed continue
// link to `nextPath`, tagged the same way; `now` fixes its expiry for tests.
// Exported for tests/lifecycle-links.test.mjs.
export function renderHtml(kind, userId, { nextPath = FIRST_STEP_PATH, now = Date.now(), examTrack = null } = {}) {
  const tpl = templateFor(kind, { examTrack });
  const tags = { medium: 'lifecycle', campaign: kind.replaceAll('_', '-') };
  return SHELL({
    heading: tpl.subject,
    body: tpl.body,
    ctaHref: tpl.nextStep
      ? continueUrl(userId, nextPath, { ...tags, content: 'cta' }, { now })
      : tagEmailLink(tpl.ctaHref, { ...tags, content: tpl.ctaContent || 'cta' }),
    ctaLabel: tpl.ctaLabel,
    footerHref: tagEmailLink(`${BASE_URL}/`, { ...tags, content: 'footer' }),
    unsubUrl: unsubscribeUrl(userId),
  });
}

/** One Resend item. The List-Unsubscribe headers carry the footer's own link. */
export function mailItem(kind, recipient, { now = Date.now() } = {}) {
  return {
    from: FROM_ADDRESS,
    to: [recipient.email],
    reply_to: 'zaid@deutsch-meister.de',
    subject: templateFor(kind, recipient).subject,
    html: renderHtml(kind, recipient.id, { nextPath: recipient.nextPath || FIRST_STEP_PATH, now, examTrack: recipient.examTrack }),
    headers: unsubscribeHeaders(unsubscribeUrl(recipient.id)),
  };
}

/** The kinds whose button opens the learner's own next step. */
export const NEXT_STEP_KINDS = Object.freeze(Object.keys(TEMPLATES).filter((kind) => TEMPLATES[kind].nextStep));

/**
 * `recipients` with the exam goal of those who chose an A2–B2 exam as
 * `examTrack` (profiles.exam_track, set in the first run or the profile). A
 * failed read changes nobody: everyone then gets the ordinary first mail, which
 * is true for them too, and the day's window is not lost.
 */
async function withExamTracks(recipients, client) {
  const { data, error } = await client.from('profiles').select('id, exam_track').in('id', recipients.map((r) => r.id));
  if (error) {
    console.error('[activation-lifecycle] exam goals not readable, sending Lektion 1 to all:', error.message);
    return recipients;
  }
  const goals = new Map((data || []).filter((row) => examGoal(row.exam_track)).map((row) => [row.id, row.exam_track]));
  return goals.size === 0 ? recipients : recipients.map((r) => (goals.has(r.id) ? { ...r, examTrack: goals.get(r.id) } : r));
}

/**
 * `recipients` with the page each one's mail opens, resolved before the claim:
 * the next step as `nextPath` for a `nextStep` kind (trial-lifecycle.mjs
 * withNextPaths; throws on a failed read), the exam goal for the first mail.
 */
export async function withNextPaths(kind, recipients, client = supabase) {
  if (kind === 'activation_d1' && recipients.length > 0) return withExamTracks(recipients, client);
  if (!NEXT_STEP_KINDS.includes(kind) || recipients.length === 0) return recipients;
  const paths = await resolveNextPaths(client, recipients.map((r) => r.id));
  return recipients.map((r) => ({ ...r, nextPath: paths.get(r.id) || FIRST_STEP_PATH }));
}

// ─── selection ───────────────────────────────────────────────────────────────

// Users inside the window whose funnel status is still 'new' (no lesson
// activity of any kind, not subscribed), not opted out, message not yet sent.
//
// ONE definition of "who is due", read by this job and by the sentinel. The
// job passes nothing and gets today's run (`now` lets a test replay a run). The
// sentinel passes `span` = { first, last }, the scheduled runs since the job's
// last ledger row: the window then covers all of them ([day(first) - upper,
// day(last) - lower), activationWindowBounds), and a user counts only if their
// address was confirmed by the time their window opened — so nobody who became
// due (or confirmed) after a run is counted as missed; the next run mails them.
export async function selectCandidates(kind, { client = supabase, span = null, now = Date.now() } = {}) {
  const { lower, upper } = activationWindowBounds(kind, { span, now });

  const { data: rows, error } = await client
    .from('lifecycle_customer_state')
    .select('user_id, status, email_opted_out, has_lesson_activity, registered_at')
    .gte('registered_at', lower)
    .lt('registered_at', upper)
    .eq('status', 'new')
    .eq('has_lesson_activity', false);
  if (error) throw new Error(`lifecycle_customer_state query failed (2026-09-28-lifecycle-lesson-activity.sql applied?): ${error.message}`);

  const candidates = (rows || []).filter((r) => !r.email_opted_out && r.has_lesson_activity === false);
  if (candidates.length === 0) return [];

  // A failed ledger read must stop the run: read as "nobody was mailed", it
  // would re-send to everyone already mailed (the claim upsert ignores
  // duplicates, the send does not).
  const ids = candidates.map((r) => r.user_id);
  const { data: already, error: ledgerError } = await client
    .from('lifecycle_emails')
    .select('user_id')
    .eq('kind', kind)
    .in('user_id', ids);
  if (ledgerError) throw new Error(`ledger read failed: ${ledgerError.message}`);
  const sentAlready = new Set((already || []).map((r) => r.user_id));

  // Confirmed addresses only — same as trial-lifecycle.
  const emails = new Map();
  const confirmedAt = new Map();
  let page = 1;
  while (true) {
    const { data, error: authError } = await client.auth.admin.listUsers({ page, perPage: 1000 });
    if (authError) throw new Error(`listUsers: ${authError.message}`);
    for (const u of data.users) {
      if (u.email && u.email_confirmed_at) {
        emails.set(u.id, u.email.trim().toLowerCase());
        confirmedAt.set(u.id, Date.parse(u.email_confirmed_at));
      }
    }
    if (data.users.length < 1000) break;
    page++;
  }

  // Over a span, due at a run means confirmed at it: the run that selects a
  // user comes after their window opens (activationWindowOpens), so an address
  // confirmed by then was confirmed at that run. Without a span this is moot.
  const confirmedInTime = (r) => !span || confirmedAt.get(r.user_id) <= activationWindowOpens(kind, Date.parse(r.registered_at));

  return candidates
    .filter((r) => !sentAlready.has(r.user_id) && emails.has(r.user_id) && confirmedInTime(r))
    .map((r) => ({ id: r.user_id, email: emails.get(r.user_id) }));
}

// The re-read that keeps the rule: between selection and send, a user may
// have done their first lesson. Ask the view again for JUST these ids and
// drop anyone no longer 'new'. Returns the surviving subset.
async function recheckStillNew(recipients) {
  if (recipients.length === 0) return [];
  const { data, error } = await supabase
    .from('lifecycle_customer_state')
    .select('user_id, status, has_lesson_activity')
    .in('user_id', recipients.map((r) => r.id));
  if (error) throw new Error(`eligibility re-read failed: ${error.message}`);
  const stillNew = new Set(
    (data || []).filter((r) => r.status === 'new' && r.has_lesson_activity === false).map((r) => r.user_id),
  );
  return recipients.filter((r) => stillNew.has(r.id));
}

async function sendBatch(resendKey, items) {
  const res = await fetch('https://api.resend.com/emails/batch', {
    method: 'POST',
    headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(items),
  });
  if (!res.ok) throw new Error(`Resend batch ${res.status}: ${(await res.text()).slice(0, 300)}`);
}

async function sendKind(resendKey, kind, { dry, canary }) {
  let recipients = await selectCandidates(kind);

  // Canary: while the allowlist is set, ONLY listed addresses proceed — and
  // the rest are left unclaimed, so emptying the list resumes them cleanly.
  if (canary.size > 0) recipients = recipients.filter((r) => canary.has(r.email));

  if (dry) return { kind, wouldSend: recipients.length, sent: 0, failed: 0 };
  if (recipients.length === 0) return { kind, sent: 0, failed: 0 };
  recipients = await withNextPaths(kind, recipients);

  let sent = 0;
  let failed = 0;

  for (let i = 0; i < recipients.length; i += BATCH_SIZE) {
    // Eligibility re-read per slice, immediately before the claim.
    const slice = await recheckStillNew(recipients.slice(i, i + BATCH_SIZE));
    if (slice.length === 0) continue;

    // Claim BEFORE send: the unique key means a concurrent or repeated run
    // cannot re-send; a crash after this point costs at most a missed email.
    const { data: claims, error: claimError } = await supabase
      .from('lifecycle_emails')
      .upsert(slice.map((r) => ({ user_id: r.id, kind })), { onConflict: 'user_id,kind', ignoreDuplicates: true })
      .select('user_id');
    if (claimError) {
      console.error(`[activation-lifecycle] ${kind}: could not claim batch, skipping:`, claimError.message);
      failed += slice.length;
      continue;
    }

    const claimedIds = new Set((claims || []).map((r) => r.user_id));
    const claimed = slice.filter((r) => claimedIds.has(r.id));
    if (claimed.length === 0) continue;

    const items = claimed.map((r) => mailItem(kind, r));

    try {
      await sendBatch(resendKey, items);
      sent += claimed.length;
    } catch (err) {
      failed += claimed.length;
      console.error(`[activation-lifecycle] ${kind} batch failed:`, err.message);
    }
  }

  return { kind, sent, failed };
}

// ─── handler ─────────────────────────────────────────────────────────────────

const innerHandler = async (event) => {
  // The master switch. Absent or anything but the exact string 'true' → no-op.
  if (process.env.LIFECYCLE_ACTIVATION_ENABLED !== 'true') {
    console.log('[activation-lifecycle] LIFECYCLE_ACTIVATION_ENABLED is not "true" — doing nothing.');
    return { statusCode: 200, body: JSON.stringify({ enabled: false, sent: 0 }) };
  }

  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) return { statusCode: 500, body: 'RESEND_API_KEY not set' };
  if (!supabaseKey) return { statusCode: 500, body: 'SUPABASE_SERVICE_ROLE_KEY not set' };
  if (!UNSUB_SECRET) return { statusCode: 500, body: 'UNSUB_SECRET / CAMPAIGN_SECRET not set' };

  // Same auth shape as trial-lifecycle: scheduler invocations carry next_run;
  // manual runs need the campaign secret. Never publicly triggerable.
  const qs = event.queryStringParameters || {};
  let bodyPayload = {};
  try { bodyPayload = JSON.parse(event.body || '{}'); } catch { /* ignore */ }
  const isScheduled = typeof bodyPayload.next_run === 'string';
  const secretOk = Boolean(CAMPAIGN_SECRET) && qs.secret === CAMPAIGN_SECRET;
  if (!isScheduled && !secretOk) {
    console.warn('[activation-lifecycle] rejected unauthenticated invocation');
    return { statusCode: 401, body: JSON.stringify({ error: 'Unauthorized' }) };
  }

  const dry = qs.dry === '1';
  const canary = new Set(
    (process.env.LIFECYCLE_TEST_RECIPIENTS || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  );
  if (canary.size > 0) console.log(`[activation-lifecycle] canary mode: ${canary.size} allowlisted address(es)`);

  const results = [];
  for (const kind of Object.keys(WINDOWS)) {
    try {
      results.push(await sendKind(resendKey, kind, { dry, canary }));
    } catch (err) {
      console.error(`[activation-lifecycle] ${kind} failed:`, err.message);
      results.push({ kind, sent: 0, failed: 0, error: err.message });
    }
  }

  console.log('[activation-lifecycle]', JSON.stringify(results));
  return { statusCode: 200, body: JSON.stringify({ enabled: true, dry, results }) };
};

// 09:30 UTC: an hour and a half after trial-lifecycle (08:00), so the two
// jobs never overlap and a user in both queues gets mails hours apart —
// though the disjoint windows mean that should not happen at all.
export const handler = schedule('30 9 * * *', innerHandler);
