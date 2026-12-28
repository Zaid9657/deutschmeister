// Scheduled only. Netlify does not expose a URL for scheduled functions.
// Auth, the opt-in receipt, suppression, access and the claim are checked again
// after selection. No addresses, messages or unsubscribe tokens enter logs.
import { schedule } from '@netlify/functions';
import { supabase } from './_shared/supabase.mjs';
import { BRAND, emailHeader, ctaCell } from './_shared/brand.mjs';
import { tagEmailLink } from './_shared/emailLinks.mjs';
import { unsubscribeSecret, unsubscribeUrl, unsubscribeHeaders } from './_shared/unsubscribe.mjs';
import { fullCourseReason } from './_shared/lib/levelEntitlement.js';
import { VALID_LEVEL, result, verifiedAccount } from './_shared/followup.mjs';
import { recoveryDraft } from '../../src/lib/recoveryDraft.js';

const FROM = 'Zaid from DeutschMeister <zaid@deutsch-meister.de>';
const ORIGIN = 'https://deutsch-meister.de';
const UUID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const valid = row => row && UUID.test(row.user_id) && UUID.test(row.consent_id) &&
  VALID_LEVEL.test(row.level) && Number.isFinite(Date.parse(row.profile_created_at)) &&
  Number.isFinite(Date.parse(row.latest_at)) && Array.isArray(row.signals);

// The SQL predicate evaluates purchases, staff/seat status, opt-out and prior
// claims. Also preserve the app's whole-course legacy free-access rule.
export function draftForRow(row, now = Date.now()) {
  if (!valid(row)) return null;
  const profile = { created_at: row.profile_created_at };
  if (fullCourseReason({ profile }, row.level, now)) return null;
  const draft = recoveryDraft({
    marketingOptIn: true, unsubscribed: false, order: 'none', hasAccess: false,
    locale: row.locale, level: row.level, events: row.signals, previous: [],
  }, now);
  return draft && draft.type === row.kind ? draft : null;
}

export function followupItem(row, email, draft) {
  const ar = row.locale === 'ar';
  const unsub = unsubscribeUrl(row.user_id, { lang: row.locale });
  const href = tagEmailLink(ORIGIN + draft.destination, {
    medium: 'lifecycle', campaign: 'followup-' + draft.type, content: 'next',
  });
  const level = draft.level.toUpperCase();
  const cta = draft.type === 'signup'
    ? (ar ? 'جرّب المحادثة' : 'Try the conversation')
    : (ar ? 'راجع دورة ' : 'Review course ') + level;
  const reason = ar ? 'استلمت هذه الرسالة لأنك اخترت تذكيرات الدورات من دويتش مايستر.'
    : 'You asked DeutschMeister to send you course reminders.';
  const stop = ar ? 'إلغاء الاشتراك برسائل دويتش مايستر' : 'Unsubscribe from DeutschMeister emails';
  const html = `<!doctype html><html lang="${row.locale}" dir="${ar ? 'rtl' : 'ltr'}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${draft.subject}</title></head>
<body style="margin:0;padding:24px 12px;background:${BRAND.paper};font-family:Arial,sans-serif;color:${BRAND.ink}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;margin:auto;background:${BRAND.white};border:1px solid ${BRAND.rule}">
<tr>${emailHeader()}</tr><tr><td style="padding:28px;line-height:1.75">
<h1 style="font-size:22px;margin:0 0 16px">${draft.subject}</h1><p style="font-size:17px">${draft.copy}</p>
<table role="presentation" cellpadding="0" cellspacing="0"><tr>${ctaCell(href, cta)}</tr></table></td></tr>
<tr><td style="border-top:1px solid ${BRAND.rule};padding:20px;text-align:center;font-size:13px;line-height:1.7;color:${BRAND.graphite}">
${reason}<br><a href="${unsub}" style="color:${BRAND.siegelLift}">${stop}</a></td></tr></table></body></html>`;
  return {
    from: FROM, to: [email], subject: draft.subject, html,
    text: [draft.subject, draft.copy, cta + ' ' + href, reason, stop + ' ' + unsub].join('\n\n'),
    headers: unsubscribeHeaders(unsub),
  };
}

async function submit(item, claim, apiKey, send) {
  try {
    const response = await send('https://api.resend.com/emails', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(5500),
      headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json', 'Idempotency-Key': 'followup/' + claim },
      body: JSON.stringify(item),
    });
    if (!response.ok) return { status: response.status >= 500 ? 'unknown' : 'failed' };
    const id = (await response.json())?.id;
    return typeof id === 'string' && id ? { status: 'accepted', provider_id: id, accepted_at: new Date().toISOString() }
      : { status: 'unknown' };
  } catch {
    // Network failures are ambiguous. Never automatically delete/replay a claim.
    return { status: 'unknown' };
  }
}

function allowlist(env) {
  const configured = env.FOLLOWUP_TEST_RECIPIENTS?.trim() || env.LIFECYCLE_TEST_RECIPIENTS?.trim();
  if (!configured) return null;
  return new Set(configured.split(',').map(s => s.trim().toLowerCase()).filter(Boolean));
}

async function eligibleAddress(db, row, only) {
  const user = await verifiedAccount(db, row.user_id);
  if (!user || user.binding !== row.address_binding || (only && !only.has(user.email))) return null;
  return user.email;
}

async function dispatch(db, row, claim, env, send, only) {
  const email = await eligibleAddress(db, row, only);
  if (!email || env.FOLLOWUP_ENABLED !== 'true' || env.FOLLOWUP_DRY_RUN === 'true') return { status: 'skipped' };
  // Final authoritative read after claim and address verification. The database
  // exempts only this pending claim and repeats ALL the ordinary suppressions.
  const due = await result(db.rpc('dm_followup_due', { p_actor: row.user_id, p_claim: claim }));
  const current = due?.length === 1 && due[0];
  const draft = draftForRow(current);
  if (!draft || ['user_id','consent_id','address_binding','locale','kind','level','latest_at'].some(key => current[key] !== row[key])) {
    return { status: 'skipped' };
  }
  return submit(followupItem(current, email, draft), claim, env.RESEND_API_KEY, send);
}

export async function runFollowups({ db, env, dry, send = fetch, pause = ms => new Promise(resolve => setTimeout(resolve, ms)) }) {
  const counts = { dry, eligible: 0, claimed: 0, accepted: 0, skipped: 0, failed: 0, unknown: 0, errors: 0 };
  const only = allowlist(env);
  const started = Date.now();
  let after = null;
  // Bound each scheduled job. The next run skips existing claims instead of
  // resuming a possibly accepted request after a serverless timeout.
  for (let page = 0; page < 10; page++) {
    const rows = await result(db.rpc('dm_followup_due', { p_after: after, p_limit: 50 }));
    if (!Array.isArray(rows)) throw new Error('Invalid reminder selection');
    for (const row of rows) {
      if (Date.now() - started > 19000 || counts.claimed >= 10) return { ...counts, limited: true };
      if (!draftForRow(row)) continue;
      try {
        if (!await eligibleAddress(db, row, only)) continue;
        counts.eligible++;
        if (dry) continue;
        const claim = await result(db.rpc('dm_followup_claim', {
          p_actor: row.user_id, p_consent: row.consent_id, p_kind: row.kind, p_level: row.level, p_latest: row.latest_at,
        }));
        if (!claim || !UUID.test(claim)) continue;
        counts.claimed++;
        let receipt;
        try {
          receipt = await dispatch(db, row, claim, env, send, only);
        } catch {
          receipt = { status: 'skipped' };
          counts.errors++;
        }
        counts[receipt.status]++;
        await result(db.from('followup_claims').update({
          status: receipt.status, accepted_at: receipt.accepted_at ?? null, provider_id: receipt.provider_id ?? null,
        }).eq('id', claim).eq('status', 'claimed').select('id').single());
        if (receipt.status !== 'skipped') await pause(550);
      } catch {
        counts.errors++;
      }
    }
    if (rows.length < 50) return counts;
    after = rows.at(-1).user_id;
  }
  return { ...counts, limited: true };
}

const report = (statusCode, body) => ({ statusCode, body: JSON.stringify(body) });
export function reminderHandler({ db, env, send, pause }) {
  return async event => {
    if (env.FOLLOWUP_ENABLED !== 'true') return report(200, { enabled: false });
    // These optional legacy jobs use an independent claim table. Do not mix
    // either of them with this sequence without a shared suppression rule.
    if (env.LIFECYCLE_RETRY_ENABLED === 'true' || env.LIFECYCLE_LATE_TRIAL_ENABLED === 'true') {
      return report(503, { error: 'Overlapping lifecycle ledger enabled' });
    }
    let schedulePayload;
    try { schedulePayload = JSON.parse(event.body || '{}'); } catch { return report(400, {}); }
    const scheduled = typeof schedulePayload?.next_run === 'string' && Number.isFinite(Date.parse(schedulePayload.next_run));
    const manualDry = env.CAMPAIGN_SECRET && event.headers?.['x-campaign-secret'] === env.CAMPAIGN_SECRET;
    if (!scheduled && !manualDry) return report(401, {});
    const dry = Boolean(!scheduled || env.NETLIFY_DEV === 'true' || (env.CONTEXT && env.CONTEXT !== 'production') ||
      env.FOLLOWUP_DRY_RUN === 'true' || event.queryStringParameters?.dry === '1');
    if (!db || (!dry && (!env.RESEND_API_KEY?.trim() || !unsubscribeSecret(env)?.trim()))) return report(503, { error: 'Reminder configuration missing' });
    try {
      const counts = await runFollowups({ db, env, dry, send, pause });
      return report(counts.errors || counts.failed || counts.unknown ? 503 : 200, counts);
    } catch {
      return report(503, { error: 'Reminder selection unavailable' });
    }
  };
}

export const handler = schedule('17 * * * *', reminderHandler({ db: supabase, env: process.env }));
