import { A11_FIRST_STEPS } from './a11.firstSteps.mjs';
import { BRAND } from './brand.mjs';
import { coursePriceLine, productKeyForLevel } from './pricing.mjs';
import { fullCourseReason } from './lib/levelEntitlement.js';
import { isBlockedEmail } from './emailHygiene.mjs';
import { unsubscribeSecret } from './unsubscribe.mjs';
import { TRIAL_KINDS, trialWindowBounds, utcDayStart } from '../trial-lifecycle.mjs';
import { LATE_TRIAL_DAYS, lateTrialBounds, lateTrialEnabled } from './lateTrial.mjs';

export const LEKTION1_KIND = 'lektion1_done';
export const LEKTION1_ID = Object.keys(A11_FIRST_STEPS)[0];
const SECOND_LEKTION_ID = Object.keys(A11_FIRST_STEPS)[1];
const HOUR = 3600000;
const PAGE_SIZE = 1000;
const BATCH_SIZE = 100;
export const LEKTION1_WINDOW_HOURS = { min: 2, max: 48 };
export const lektion1Enabled = (env = process.env) => env.LIFECYCLE_LEKTION1_DONE_ENABLED === 'true';

const escapeHtml = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
const P = (text) => `<p style="margin:0 0 16px;font-size:16px;color:${BRAND.graphite};line-height:1.6;">${text}</p>`;

// English, like the neighbouring activation mails. Their language has no
// cohort/locale switch. The German late-trial branch belongs to trial_ended.
export function lektion1Template(now = Date.now()) {
  const canDos = A11_FIRST_STEPS[LEKTION1_ID].canDoEn.slice(0, 3)
    .map((line) => escapeHtml(line.replace(/^I can /, 'You can now ').replace(/\bmy\b/g, 'your')));
  const next = escapeHtml(A11_FIRST_STEPS[SECOND_LEKTION_ID].situationEn);
  return {
    subject: 'You finished Lektion 1 — here is your next step',
    ctaHref: `https://deutsch-meister.de/subscription?buy=${productKeyForLevel('a1.1')}`,
    ctaLabel: 'Continue with the A1.1 course →',
    body:
      P('Hi! You have finished Lektion 1 of A1.1. Here is what you can now do:') +
      P(canDos.join('<br>')) +
      P(`Your next step is Lektion 2: ${next}. It is part of the paid A1.1 course: ${coursePriceLine('a1.1', now)}. It is a one-time purchase. Continue when it suits you.`),
  };
}

async function readAll(query, label) {
  const rows = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await query().range(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(`Lektion 1 ${label}: ${error.message}`);
    rows.push(...(data || []));
    if (!data || data.length < PAGE_SIZE) return rows;
  }
}

// Trial runs at 08:00 UTC (pinned against its schedule in the tests). Reserve
// its whole sending day even if it has not run yet or made a claim. This
// avoids the 90-minute boundary mismatch between the two cron times.
export function isTrialMailDay(profile, now, env = process.env) {
  const trialRun = utcDayStart(now) + 8 * HOUR;
  for (const kind of TRIAL_KINDS) {
    const { col, lower, upper } = trialWindowBounds(kind, { now: trialRun });
    const at = Date.parse(profile[col]);
    if (at >= Date.parse(lower) && at < Date.parse(upper)) return true;
  }
  if (lateTrialEnabled(env)) {
    const at = Date.parse(profile.trial_ends_at);
    for (const kind of Object.keys(LATE_TRIAL_DAYS)) {
      const { lower, upper } = lateTrialBounds(kind, trialRun);
      if (at >= Math.max(Date.parse(lower), Date.parse(env.LIFECYCLE_LATE_TRIAL_COHORT_START)) && at < Date.parse(upper)) return true;
    }
  }
  return false;
}

// Completion is a fact from the course player, not a definition of inactivity.
// The shared funnel view remains authoritative for subscription/opt-out/activity.
// The optional ids limit is used by the same selection immediately before claim.
export async function selectLektion1Recipients(client, { now = Date.now(), env = process.env, ids = null } = {}) {
  const lower = new Date(now - LEKTION1_WINDOW_HOURS.max * HOUR).toISOString();
  const upper = new Date(now - LEKTION1_WINDOW_HOURS.min * HOUR).toISOString();
  const progress = await readAll(() => {
    let q = client.from('lesson_progress').select('user_id, level, lektion_id, status, completed_at')
      .ilike('level', 'a1.1').eq('lektion_id', LEKTION1_ID).in('status', ['complete', 'gold'])
      .gt('completed_at', lower).lte('completed_at', upper).order('user_id');
    if (ids) q = q.in('user_id', ids);
    return q;
  }, 'progress');
  const candidates = [...new Set(progress.map((r) => r.user_id))];
  const eligible = new Set();
  for (let i = 0; i < candidates.length; i += BATCH_SIZE) {
    const chunk = candidates.slice(i, i + BATCH_SIZE);
    const [states, profiles, subscriptions, purchases, ledger] = await Promise.all([
      readAll(() => client.from('lifecycle_customer_state').select('user_id, is_subscribed, email_opted_out, has_lesson_activity').in('user_id', chunk).order('user_id'), 'customer state'),
      readAll(() => client.from('profiles').select('id, created_at, trial_started_at, trial_ends_at, subscription_tier').in('id', chunk).order('id'), 'profiles'),
      readAll(() => client.from('subscriptions').select('user_id, status, plan_type, subscription_start, created_at, subscription_end').in('user_id', chunk).order('user_id'), 'subscriptions'),
      readAll(() => client.from('purchases').select('user_id, product_key, status, access_until, created_at').in('user_id', chunk).order('id'), 'purchases'),
      readAll(() => client.from('lifecycle_emails').select('user_id, kind, sent_at').in('user_id', chunk).order('id'), 'ledger'),
    ]);
    for (const id of chunk) {
      const state = states.find((r) => r.user_id === id);
      if (state?.is_subscribed !== false || state.email_opted_out !== false || state.has_lesson_activity !== true) continue;
      const profile = profiles.find((r) => r.id === id);
      // Missing access facts cannot be interpreted as "no access".
      if (!profile || !Number.isFinite(Date.parse(profile.created_at))) continue;
      const bought = purchases.filter((r) => r.user_id === id);
      // Same conversion-mail suppression as recheckLateRecipients: stop after
      // ANY purchase, including historical purchases and other courses.
      if (bought.length) continue;
      const subs = subscriptions.filter((r) => r.user_id === id);
      const account = { profile, purchases: bought };
      if (fullCourseReason(account, 'a1.1', now) || subs.some((subscription) => fullCourseReason({ ...account, subscription }, 'a1.1', now))) continue;
      if (isTrialMailDay(profile, now, env)) continue;
      // ANY prior claim for this kind is final, including a failed send. No
      // retry/outbox flag may turn this at-most-once mail into another send.
      if (ledger.some((r) => r.user_id === id && (r.kind === LEKTION1_KIND || Date.parse(r.sent_at) >= now - 24 * HOUR))) continue;
      eligible.add(id);
    }
  }
  if (!eligible.size) return [];
  const recipients = [];
  for (let page = 1; ; page++) {
    const { data, error } = await client.auth.admin.listUsers({ page, perPage: PAGE_SIZE });
    if (error) throw new Error(`Lektion 1 confirmed addresses: ${error.message}`);
    for (const user of data.users) {
      // Leave a full day after confirmation for the welcome, including when
      // its hourly job has not claimed yet. No unconfirmed/disposable mail.
      if (!eligible.has(user.id) || !user.email || !user.email_confirmed_at || Date.parse(user.email_confirmed_at) > now - 24 * HOUR || !Number.isFinite(Date.parse(user.email_confirmed_at))) continue;
      const email = user.email.trim().toLowerCase();
      if (!isBlockedEmail(email)) recipients.push({ id: user.id, email });
    }
    if (data.users.length < PAGE_SIZE) break;
  }
  return recipients;
}

export const ledgerLacksLektion1 = (error) => error?.code === '23514';

export async function runLektion1Done({ client, resendKey, makeItem, env = process.env, dry = false, canary = new Set(), now = Date.now(), fetchImpl = fetch }) {
  const kind = LEKTION1_KIND;
  if (!lektion1Enabled(env)) return { kind, enabled: false, sent: 0 };
  if (!resendKey || !unsubscribeSecret()) throw new Error('Lektion 1 mail secrets unavailable');
  const allowed = (r) => !canary.size || canary.has(r.email);
  const recipients = (await selectLektion1Recipients(client, { now, env })).filter(allowed);
  if (dry) return { kind, enabled: true, dry: true, wouldSend: recipients.length, sent: 0, failed: 0 };
  let sent = 0, failed = 0;
  for (let i = 0; i < recipients.length; i += BATCH_SIZE) {
    const slice = (await selectLektion1Recipients(client, { now, env, ids: recipients.slice(i, i + BATCH_SIZE).map((r) => r.id) })).filter(allowed);
    if (!slice.length) continue;
    const items = new Map(slice.map((r) => [r.id, makeItem(r, { now })]));
    // One atomic INSERT ... ON CONFLICT per slice. A CHECK violation rolls
    // back the entire statement: no partial claim and no unclaimed send.
    const { data: claims, error } = await client.from('lifecycle_emails')
      .upsert(slice.map((r) => ({ user_id: r.id, kind })), { onConflict: 'user_id,kind', ignoreDuplicates: true })
      .select('user_id');
    if (ledgerLacksLektion1(error)) {
      console.warn('[activation-lifecycle] lektion1_done skipped: apply 2026-11-29-lektion1-done.sql; ledger rejected kind.');
      return { kind, enabled: true, skipped: 'kind_not_migrated', sent, failed };
    }
    if (error) throw new Error(`Lektion 1 claim: ${error.message}`);
    const claimedIds = new Set((claims || []).map((r) => r.user_id));
    const claimed = slice.filter((r) => claimedIds.has(r.id));
    if (!claimed.length) continue;
    try {
      const res = await fetchImpl('https://api.resend.com/emails/batch', {
        method: 'POST', headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(claimed.map((r) => items.get(r.id))),
      });
      if (!res.ok) throw new Error(`Resend batch ${res.status}: ${(await res.text()).slice(0, 300)}`);
      sent += claimed.length;
    } catch (error) {
      failed += claimed.length;
      console.error('[activation-lifecycle] lektion1_done batch failed; claims retained:', error.message);
    }
  }
  return { kind, enabled: true, sent, failed };
}
