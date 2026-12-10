// Trial lifecycle emails — the missing middle of the funnel.
//
// Until now the only emails a signed-up learner ever received were the welcome
// mail and the daily sentence. Nothing told them their trial was ending, and
// nothing brought them back after it lapsed: 1,450 signups produced 4 paying
// subscriptions. This sends three messages, once each, per user:
//
//   trial_day3   — day 3 of the trial: a useful next course step
//   trial_day6   — before it ends: what stays free and the A1.1 course offer
//   trial_ended  — after it ends: saved progress and the next course step
//
// Safe to re-run: every send is recorded in `lifecycle_emails` with a
// UNIQUE(user_id, kind), and the insert happens BEFORE the send, so a crash
// mid-run can drop a message but can never duplicate one. Opted-out users
// (profiles.email_daily_sentence = false) are skipped entirely.
import { runLateTrial, lateTrialEnabled } from './_shared/lateTrial.mjs';
import { sendRetryableMail, retryableLifecycleUsers } from './_shared/retryableMail.mjs';
import { schedule } from '@netlify/functions';
import { recordMailFailure } from './_shared/mailFailure.mjs';
import { createClient } from '@supabase/supabase-js';
import { reconcileUserEntitlement } from './_shared/subscriptionEntitlement.mjs';
import { coursePriceLine } from './_shared/pricing.mjs';
import { tagEmailLink } from './_shared/emailLinks.mjs';
import { socialFooterLine } from './_shared/socialLinks.mjs';
import { BRAND } from './_shared/brand.mjs';
import { htmlToText } from './_shared/plainText.mjs';
import { unsubscribeSecret, unsubscribeUrl, unsubscribeHeaders } from './_shared/unsubscribe.mjs';
import { continueUrl } from './continue.mjs';
import { resolveNextPaths, FIRST_STEP_PATH } from './course-reminder.mjs';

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

// ─── copy ────────────────────────────────────────────────────────────────────

const SHELL = ({ heading, body, ctaHref, ctaLabel, footerHref, unsubUrl, lang = 'en' }) => `<!DOCTYPE html>
<html lang="${lang}">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${heading}</title></head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;padding:40px 16px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
        <tr>
          <td style="background:#0F766E;padding:32px;text-align:center;">
            <div style="display:inline-flex;align-items:center;justify-content:center;width:56px;height:56px;border-radius:14px;background:rgba(255,255,255,0.2);margin-bottom:12px;">
              <span style="color:#ffffff;font-size:28px;font-weight:700;font-family:Georgia,'Times New Roman',serif;">M</span>
            </div>
            <p style="margin:0;color:#ffffff;font-size:20px;font-weight:700;letter-spacing:-0.3px;">DeutschMeister</p>
          </td>
        </tr>
        <tr>
          <td style="padding:36px 32px 28px;">
            ${body}
            <table cellpadding="0" cellspacing="0" style="margin:28px 0;">
              <tr>
                <td style="border-radius:10px;background:#0F766E;">
                  <a href="${ctaHref}" style="display:inline-block;padding:14px 28px;color:#ffffff;font-size:15px;font-weight:600;text-decoration:none;letter-spacing:-0.2px;">${ctaLabel}</a>
                </td>
              </tr>
            </table>
            <p style="margin:0;font-size:16px;color:#1e293b;line-height:1.6;">— Zaid</p>
          </td>
        </tr>
        <tr>
          <td style="padding:20px 32px;border-top:1px solid #f1f5f9;text-align:center;">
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

const P = (text) => `<p style="margin:0 0 16px;font-size:16px;color:#475569;line-height:1.6;">${text}</p>`;

// `nextStep: true`: the signed continue link opens the learner's resolved
// course step, which can require a purchase. No progress resolves to Lektion 1;
// that path alone does not prove the learner has never started.
// The one-time purchase wording follows COURSE_PAYMENT_REASSURANCE in
// src/data/marketing.js; the price comes from the synced pricing data at render time.
const TEMPLATES = {
  trial_day3: {
    subject: 'Your next step in German',
    ctaHref: `${BASE_URL}${FIRST_STEP_PATH}`,
    nextStep: true,
    ctaLabel: 'Open your next course step →',
    body:
      P('Hi! Here\'s something to try in your next course step: choose a German sentence, look away, and say it aloud from memory. Then look back and compare.') +
      P('The button opens your next course step. If you\'re just starting, that\'s Lektion 1 of A1.1, which stays free. Later lessons may ask you to buy the course.'),
  },
  trial_day6: {
    subject: 'Your AI practice trial is ending',
    ctaHref: `${BASE_URL}/subscription?buy=course_a1_1`,
    ctaLabel: 'Buy the A1.1 course →',
    body: (now) =>
      P('Your AI practice trial ends within the next day. The trial speaking and writing feedback allowances end then, and Sentence X-Ray returns to its free daily limit.') +
      P('Lektion 1 of A1.1 stays free. You can revisit it and try saying a sentence aloud before looking back at the text.') +
      P(`When you're ready for the later lessons, you can buy the whole A1.1 course: ${coursePriceLine('a1.1', now)}. It is a one-time purchase.`),
  },
  trial_ended: {
    subject: 'Your progress is saved',
    ctaHref: `${BASE_URL}${FIRST_STEP_PATH}`,
    nextStep: true,
    ctaLabel: 'Open your next course step →',
    body:
      P('Your trial has ended. Your saved progress is still in your account, and Lektion 1 of A1.1 stays free.') +
      P('You can revisit Lektion 1 and try a sentence aloud from memory. Or open your next course step below; later lessons may ask you to buy the course.'),
  },
};

const GERMAN_TRIAL_ENDED = {
  subject: 'Ihr Lernfortschritt bleibt gespeichert',
  lang: 'de',
  ctaLabel: 'Nächsten Kursschritt öffnen →',
  body:
    P('Ihre Testphase ist beendet. Ihr gespeicherter Lernfortschritt bleibt in Ihrem Konto. Lektion 1 von A1.1 bleibt kostenlos.') +
    P('Sie können Lektion 1 wiederholen und einen Satz laut aus dem Gedächtnis sagen. Über die Schaltfläche öffnen Sie Ihren nächsten Kursschritt; für spätere Lektionen kann ein Kurskauf nötig sein.'),
};

// MAIL-002: "your saved progress" is said only to a learner the funnel view
// (lifecycle_customer_state.has_lesson_activity) shows with lesson activity.
// Everyone else, and anyone whose activity could not be read, gets this neutral
// wording, which states only what is true for every recipient.
const NEUTRAL_TRIAL_ENDED = {
  subject: 'Your trial has ended',
  body:
    P('Your trial has ended. Lektion 1 of A1.1 stays free.') +
    P('The button below opens your next course step. Later lessons may ask you to buy the course.'),
};

const GERMAN_NEUTRAL_TRIAL_ENDED = {
  subject: 'Ihre Testphase ist beendet',
  body:
    P('Ihre Testphase ist beendet. Lektion 1 von A1.1 bleibt kostenlos.') +
    P('Über die Schaltfläche unten öffnen Sie Ihren nächsten Kursschritt. Für spätere Lektionen kann ein Kurskauf nötig sein.'),
};

// `hasActivity` is true only when the view said so; false and unknown (null /
// undefined, a failed read) both take the neutral wording.
function templateFor(kind, { hasActivity = null } = {}) {
  const tpl = TEMPLATES[kind];
  if (kind !== 'trial_ended') return tpl;
  const german = lateTrialEnabled();
  if (hasActivity === true) return german ? { ...tpl, ...GERMAN_TRIAL_ENDED } : tpl;
  return german
    ? { ...tpl, ...GERMAN_TRIAL_ENDED, ...GERMAN_NEUTRAL_TRIAL_ENDED }
    : { ...tpl, ...NEUTRAL_TRIAL_ENDED };
}

// Every link into the site carries the lifecycle UTM tags, so a click reaches
// dm_attribution as source "email" instead of untracked or a webmail host
// (docs/tracking-links.md, "Our own email"). The campaign is the kind with
// hyphens (trial_day6 -> trial-day6); utm_content names the link. The
// unsubscribe link is never tagged. A `nextStep` button is the signed continue
// link to `nextPath` (the learner's next step, FIRST_STEP_PATH without one),
// tagged the same way; `now` fixes its expiry for tests. Exported for
// tests/lifecycle-links.test.mjs.
export function renderHtml(kind, userId, { nextPath = FIRST_STEP_PATH, now = Date.now(), hasActivity = null } = {}) {
  const tpl = templateFor(kind, { hasActivity });
  const tags = { medium: 'lifecycle', campaign: kind.replaceAll('_', '-') };
  return SHELL({
    heading: tpl.subject,
    lang: tpl.lang,
    body: typeof tpl.body === 'function' ? tpl.body(now) : tpl.body,
    ctaHref: tpl.nextStep
      ? continueUrl(userId, nextPath, { ...tags, content: 'cta' }, { now })
      : tagEmailLink(tpl.ctaHref, { ...tags, content: 'cta' }),
    ctaLabel: tpl.ctaLabel,
    footerHref: tagEmailLink(`${BASE_URL}/`, { ...tags, content: 'footer' }),
    unsubUrl: unsubscribeUrl(userId),
  });
}

/** One Resend item. The List-Unsubscribe headers carry the footer's own link. */
export function mailItem(kind, recipient, { now = Date.now() } = {}) {
  const html = renderHtml(kind, recipient.id, { nextPath: recipient.nextPath || FIRST_STEP_PATH, now, hasActivity: recipient.hasActivity });
  return {
    from: FROM_ADDRESS,
    to: [recipient.email],
    reply_to: 'zaid@deutsch-meister.de',
    subject: templateFor(kind, { hasActivity: recipient.hasActivity }).subject,
    html,
    text: htmlToText(html),
    headers: unsubscribeHeaders(unsubscribeUrl(recipient.id)),
  };
}

/** The kinds whose button opens the learner's own next step. */
export const NEXT_STEP_KINDS = Object.freeze(Object.keys(TEMPLATES).filter((kind) => TEMPLATES[kind].nextStep));

/**
 * `recipients` with each one's next step as `nextPath`, for a next-step kind;
 * unchanged for the others. Runs BEFORE the claim: a failed read throws, the
 * kind sends nothing and claims nothing, and the next run tries again.
 */
export async function withNextPaths(kind, recipients, client = supabase) {
  if (!NEXT_STEP_KINDS.includes(kind) || recipients.length === 0) return recipients;
  const paths = await resolveNextPaths(client, recipients.map((r) => r.id));
  return recipients.map((r) => ({ ...r, nextPath: paths.get(r.id) || FIRST_STEP_PATH }));
}

/**
 * trial_ended only: each recipient with `hasActivity`, from the funnel's one
 * definition (lifecycle_customer_state.has_lesson_activity). This read only
 * chooses the wording: if it fails or a row is missing, `hasActivity` stays
 * null (neutral wording) and the recipient list is returned whole, so the mail
 * is never skipped and the audience never changes.
 */
export async function withLessonActivity(kind, recipients, client = supabase) {
  if (kind !== 'trial_ended' || recipients.length === 0) return recipients;
  const active = new Map();
  try {
    for (let i = 0; i < recipients.length; i += 200) {
      const { data, error } = await client
        .from('lifecycle_customer_state')
        .select('user_id, has_lesson_activity')
        .in('user_id', recipients.slice(i, i + 200).map((r) => r.id));
      if (error) throw new Error(error.message);
      for (const row of data || []) active.set(row.user_id, row.has_lesson_activity);
    }
  } catch (err) {
    console.error('[trial-lifecycle] lesson-activity read failed, neutral wording:', err.message);
    return recipients.map((r) => ({ ...r, hasActivity: null }));
  }
  return recipients.map((r) => ({ ...r, hasActivity: typeof active.get(r.id) === 'boolean' ? active.get(r.id) : null }));
}

// ─── selection ───────────────────────────────────────────────────────────────

export const TRIAL_KINDS = ['trial_day3', 'trial_day6', 'trial_ended'];

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * 00:00 UTC of the day `t` (ms) falls on: the ONE reference both signup-day
 * sequences measure from (activation-lifecycle.mjs imports it).
 *
 * Why (2026-10-25, review X-097): this job runs at 08:00 and activation at
 * 09:30, and each measured its windows from its own run. trial_day3 selected
 * signups 3-4 days before 08:00 and activation_d4 signups 4-5 days before 09:30,
 * so everyone whose trial began between 08:00 and 09:30 UTC got both mails on
 * the same morning; the windows were disjoint only on paper. Measured from the
 * start of the run's UTC day, both jobs see the same "day N since signup" for
 * every learner, and windows that are disjoint in days are disjoint in practice.
 * tests/lifecycle.test.mjs replays the real 08:00 and 09:30 runs.
 */
export const utcDayStart = (t) => Math.floor(Number(t) / DAY_MS) * DAY_MS;

// Each window is expressed directly as [lower, upper) offsets in days from the
// run, because the sign conventions are easy to get backwards: day 6 and the
// post-trial mail look FORWARD and BACKWARD from the run respectively.
// `fromDayStart`: the window counts from 00:00 UTC of the run's day (above), not
// from the run itself. Only the signup-relative window does: day 6 announces an
// end within 24 hours, and from midnight a trial ending at 07:00 would be told
// "ends tomorrow" an hour after it ended.
export const TRIAL_WINDOWS = {
  // Day 3 of a 7-day trial: it started on the UTC day four days before the run's.
  trial_day3: { col: 'trial_started_at', lowerDays: -4, upperDays: -3, fromDayStart: true },
  // The day before it ends: trial_ends_at falls within the next 24 hours.
  trial_day6: { col: 'trial_ends_at', lowerDays: 0, upperDays: 1 },
  // The day after it ended: trial_ends_at was 1-2 days ago.
  trial_ended: { col: 'trial_ends_at', lowerDays: -2, upperDays: -1 },
};

/**
 * The [lower, upper) bounds (ISO) of one kind's window for the run at `now`, or
 * over a sentinel `span` = { first, last } of run times.
 */
export function trialWindowBounds(kind, { span = null, now = Date.now() } = {}) {
  const w = TRIAL_WINDOWS[kind];
  const ref = w.fromDayStart ? utcDayStart : (t) => t;
  return {
    col: w.col,
    lower: new Date(ref(span ? span.first : now) + w.lowerDays * DAY_MS).toISOString(),
    upper: new Date(ref(span ? span.last : now) + w.upperDays * DAY_MS).toISOString(),
  };
}

/**
 * The earliest instant a run can select a row whose window column is `at` (ms):
 * just after at - upper for a run-relative window, and the first midnight after
 * that for a day-start window (the run comes later that day). Over a span, an
 * address confirmed by then was confirmed at the run that selected it.
 */
export function trialWindowOpens(kind, at) {
  const w = TRIAL_WINDOWS[kind];
  const opens = at - w.upperDays * DAY_MS;
  return w.fromDayStart ? utcDayStart(opens) + DAY_MS : opens;
}

// Users whose trial day matches, who haven't already had this message, aren't
// paying, and haven't opted out.
//
// ONE definition of "who is due", read by this job and by the sentinel
// (sentinel.mjs asks it whether a quiet day was really quiet). The job passes
// nothing and gets today's run (`now` lets a test replay a run). The sentinel
// passes `span` = { first, last }, the scheduled runs since the job's last
// ledger row: the window then covers every one of those runs ([first + lower,
// last + upper), each end measured the way trialWindowBounds measures it), and
// a user counts only if their address was confirmed by the time their window
// opened — so nobody who became due (or confirmed) after a run is counted as
// missed; the next run mails them.
export async function selectRecipients(kind, { client = supabase, span = null, now = Date.now() } = {}) {
  const windows = TRIAL_WINDOWS[kind];
  const { lower, upper } = trialWindowBounds(kind, { span, now });

  const { data: profiles, error } = await client
    .from('profiles')
    .select('id, email_daily_sentence, is_subscribed, trial_started_at, trial_ends_at')
    .gte(windows.col, lower)
    .lt(windows.col, upper);
  if (error) throw new Error(`profiles query failed: ${error.message}`);

  const candidates = (profiles || []).filter((p) => p.is_subscribed !== true && p.email_daily_sentence !== false);
  if (candidates.length === 0) return [];

  // A failed ledger read must stop the run: read as "nobody was mailed", it
  // would re-send to everyone already mailed (the claim upsert ignores
  // duplicates, the send does not).
  const ids = candidates.map((p) => p.id);
  const { data: already, error: ledgerError } = await client
    .from('lifecycle_emails')
    .select('user_id')
    .eq('kind', kind)
    .in('user_id', ids);
  if (ledgerError) throw new Error(`ledger read failed: ${ledgerError.message}`);
  const sentAlready = new Set((already || []).map((r) => r.user_id));
  if (process.env.LIFECYCLE_RETRY_ENABLED === 'true') {
    const retryable = await retryableLifecycleUsers(client, kind, [...sentAlready], now);
    for (const id of retryable) sentAlready.delete(id);
  }

  // Resolve addresses, and only mail confirmed ones.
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
  // user comes after their window opens (trialWindowOpens), so an address
  // confirmed by then was confirmed at that run. Without a span (the job) this
  // is moot.
  const confirmedInTime = (p) => !span || confirmedAt.get(p.id) <= trialWindowOpens(kind, Date.parse(p[windows.col]));

  return candidates
    .filter((p) => !sentAlready.has(p.id) && emails.has(p.id) && confirmedInTime(p))
    .map((p) => ({ id: p.id, email: emails.get(p.id) }));
}

async function sendBatch(resendKey, items) {
  const res = await fetch('https://api.resend.com/emails/batch', {
    method: 'POST',
    headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(items),
  });
  if (!res.ok) throw new Error(`Resend batch ${res.status}: ${(await res.text()).slice(0, 300)}`);
}

async function sendKind(resendKey, kind, { dry = false, canary = new Set() } = {}) {
  const retryEnabled = process.env.LIFECYCLE_RETRY_ENABLED === 'true';
  let recipients = (await selectRecipients(kind)).filter((r) => !retryEnabled || !canary.size || canary.has(r.email));
  if (dry) return { kind, wouldSend: recipients.length, sent: 0, failed: 0 };
  recipients = await withNextPaths(kind, recipients);
  recipients = await withLessonActivity(kind, recipients);
  if (process.env.LIFECYCLE_RETRY_ENABLED === 'true') {
    let sent = 0, failed = 0;
    for (const r of recipients) {
      const result = await sendRetryableMail({ client: supabase, resendKey,
        key: `lifecycle:${r.id}:${kind}`, scope: `lifecycle:${r.id}:${kind}`,
        kind, userId: r.id, message: mailItem(kind, r) });
      if (result.status === 'accepted') sent++;
      else if (['retryable', 'needs_review'].includes(result.status)) failed++;
    }
    return { kind, sent, failed };
  }
  if (recipients.length === 0) return { kind, sent: 0, failed: 0 };

  let sent = 0;
  let failed = 0;

  for (let i = 0; i < recipients.length; i += BATCH_SIZE) {
    const slice = recipients.slice(i, i + BATCH_SIZE);

    // Claim first: the unique key means a concurrent or repeated run can't
    // re-send, and a failure after this point costs at most a missed email.
    const { data: claims, error: claimError } = await supabase
      .from('lifecycle_emails')
      .upsert(slice.map((r) => ({ user_id: r.id, kind })), { onConflict: 'user_id,kind', ignoreDuplicates: true })
      .select('user_id');
    if (claimError) {
      console.error(`[trial-lifecycle] ${kind}: could not claim batch, skipping:`, claimError.message);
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
      console.error(`[trial-lifecycle] ${kind} batch failed:`, err.message);
      await recordMailFailure(supabase, { job: 'trial-lifecycle', kind, claimed: claimed.length, error: err });
    }
  }

  return { kind, sent, failed };
}

// ─── course-window expiry sweep ──────────────────────────────────────────────

// A course purchase grants an included Pro window as a subscriptions row with
// plan_type 'course' (see lemonsqueezy-webhook.mjs handleCourseOrder). Lemon
// Squeezy never emits a subscription_expired for it — one-time orders have no
// subscription — so this daily run sweeps the expired ones. A recurring row
// can remain while a purchase supplies Pro; those purchase windows need the
// same expiry check, preserving any other current purchase or paid period.
//
// Admin Pro-day grants (admin-actions grant_pro_days) are the other rows no
// provider event ever ends: a 'monthly' row with no Lemon Squeezy id. Until
// 2026-10-25 nothing here ended them either, so after subscription_end the
// profile kept is_subscribed / tier 'pro': speaking, writing and X-Ray kept Pro
// allowances and Astro opened every level until someone pressed Verify (review
// X-007). A grant still 'active' past its end is now reconciled with the rest
// and marked 'expired' only after every reconcile succeeded, so a failed
// profile write leaves it 'active' and the next run finds it again.
export async function expireCourseWindows(client = supabase, now = Date.now()) {
  const nowIso = new Date(now).toISOString();
  const { data: expired, error } = await client
    .from('subscriptions')
    .update({ status: 'expired', updated_at: nowIso })
    .eq('plan_type', 'course')
    .eq('status', 'active')
    .lt('subscription_end', nowIso)
    .select('user_id');
  if (error) throw new Error(`course-window sweep failed: ${error.message}`);

  // A manual grant past its end: no provider id (a Lemon Squeezy row is the
  // webhook's to end), not a course window, still 'active'.
  const lapsedGrants = (query) => query
    .is('lemonsqueezy_subscription_id', null)
    .neq('plan_type', 'course')
    .eq('status', 'active')
    .lte('subscription_end', nowIso);

  const users = new Set((expired || []).map((row) => row.user_id));
  const candidates = [
    () => client.from('purchases').select('user_id').lte('access_until', nowIso).eq('status', 'active').order('id'),
    () => client.from('subscriptions').select('user_id').lte('subscription_end', nowIso).eq('plan_type', 'course').order('id'),
    () => client.from('subscriptions').select('user_id').in('status', ['past_due', 'paused', 'unpaid']).order('id'),
    () => lapsedGrants(client.from('subscriptions').select('user_id')).order('id'),
  ];
  for (const query of candidates) {
    // Revisit expired rows too: a prior profile write may have failed after
    // the subscription status committed. Page through lifetime purchases.
    for (let from = 0; ; from += 1000) {
      const { data, error: readError } = await query().range(from, from + 999);
      if (readError) throw new Error(`course-window candidates failed: ${readError.message}`);
      for (const row of data || []) users.add(row.user_id);
      if (!data || data.length < 1000) break;
    }
  }
  for (const userId of users) await reconcileUserEntitlement(client, userId, now);

  // Every owner is reconciled (a reconcile that throws stops the run before
  // this line); only now may the lapsed grants leave 'active'.
  const { data: grants, error: grantError } = await lapsedGrants(
    client.from('subscriptions').update({ status: 'expired', updated_at: nowIso }),
  ).select('user_id');
  if (grantError) throw new Error(`manual-grant expiry failed: ${grantError.message}`);
  return { swept: expired?.length || 0, grantsExpired: grants?.length || 0, reconciled: users.size };
}

// ─── handler ─────────────────────────────────────────────────────────────────

const innerHandler = async (event) => {
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) return { statusCode: 500, body: 'RESEND_API_KEY not set' };
  if (!supabaseKey) return { statusCode: 500, body: 'SUPABASE_SERVICE_ROLE_KEY not set' };
  if (!UNSUB_SECRET) return { statusCode: 500, body: 'UNSUB_SECRET / CAMPAIGN_SECRET not set' };

  // Same auth shape as daily-sentence: scheduler invocations carry next_run;
  // manual runs need the campaign secret. Never publicly triggerable.
  const qs = event.queryStringParameters || {};
  let bodyPayload = {};
  try { bodyPayload = JSON.parse(event.body || '{}'); } catch { /* ignore */ }
  const isScheduled = typeof bodyPayload.next_run === 'string';
  const secretOk = Boolean(CAMPAIGN_SECRET) && qs.secret === CAMPAIGN_SECRET;
  // SEC-001: next_run is forgeable, so it never unlocks dry/preview output; that needs the real secret.
  const wantsDiagnostics = qs.dry !== undefined || qs.preview !== undefined;
  if (!secretOk && (!isScheduled || wantsDiagnostics)) {
    console.warn('[trial-lifecycle] rejected unauthenticated invocation');
    return { statusCode: 401, body: JSON.stringify({ error: 'Unauthorized' }) };
  }

  const dry = qs.dry === '1';
  const canary = new Set((process.env.LIFECYCLE_TEST_RECIPIENTS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean));
  const results = [];
  for (const kind of TRIAL_KINDS) {
    try {
      results.push(await sendKind(resendKey, kind, { dry, canary }));
    } catch (err) {
      console.error(`[trial-lifecycle] ${kind} failed:`, err.message);
      results.push({ kind, sent: 0, failed: 0, error: err.message });
    }
  }

  let lateTrial;
  try {
    lateTrial = await runLateTrial({ client: supabase, resendKey, dry, canary });
  } catch (err) {
    lateTrial = { error: err.message };
  }
  let courseSweep = null;
  try {
    if (!dry) courseSweep = await expireCourseWindows();
  } catch (err) {
    console.error('[trial-lifecycle] course-window sweep failed:', err.message);
    courseSweep = { error: err.message };
  }

  console.log('[trial-lifecycle]', JSON.stringify({ results, courseSweep, lateTrial, dry }));
  return { statusCode: 200, body: JSON.stringify({ results, courseSweep, lateTrial, dry }) };
};

// 08:00 UTC — an hour after the daily sentence, so the two never collide.
export const handler = schedule('0 8 * * *', innerHandler);
