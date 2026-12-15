import { createClient } from '@supabase/supabase-js';
import { unsubscribeSecret, unsubscribeUrl, unsubscribeHeaders } from './_shared/unsubscribe.mjs';
import { BRAND } from './_shared/brand.mjs';
import { htmlToText } from './_shared/plainText.mjs';

const supabaseUrl = process.env.SUPABASE_URL || 'https://omqyueddktqeyrrqvnyq.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const UNSUB_SECRET = unsubscribeSecret();
const BASE_URL = 'https://deutsch-meister.de';

let supabase;
try {
  supabase = supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;
} catch (e) {
  console.error('Failed to initialize Supabase client:', e.message);
}

const FROM_ADDRESS = 'DeutschMeister <zaid@deutsch-meister.de>';
const TEST_EMAIL   = 'zaid199660@gmail.com';

// Disposable-domain hygiene — shared with confirmation-nudge.mjs.
import { isBlockedEmail } from './_shared/emailHygiene.mjs';
import { fetchOptedOutIds, withoutOptedOut } from './_shared/emailOptOut.mjs';

// The footer link and the List-Unsubscribe headers carry the same signed
// function URL (_shared/unsubscribe.mjs). Until 2026-10-25 this footer pointed at
// the /unsubscribe rewrite; the rewrite still serves links already delivered.
function unsubscribeFooter(unsubUrl) {
  return `
<p style="margin:24px 0 0;font-size:12px;color:${BRAND.graphite};text-align:center;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  You're receiving this because you signed up at <a href="${BASE_URL}" style="color:${BRAND.graphite};">deutsch-meister.de</a>.<br>
  <a href="${unsubUrl}" style="color:${BRAND.graphite};">Unsubscribe from DeutschMeister emails</a>
</p>`;
}

/** One batch's Resend items: the operator's subject and body, a per-recipient footer and headers. */
export function campaignItems(recipients, subject, body) {
  return recipients.map(({ id, email }) => {
    const unsubUrl = unsubscribeUrl(id);
    const html = body.trim() + unsubscribeFooter(unsubUrl);
    return {
      from: FROM_ADDRESS,
      to: [email],
      subject: subject.trim(),
      html,
      text: htmlToText(html),
      headers: unsubscribeHeaders(unsubUrl),
    };
  });
}

// Optional audience exclusions, so a launch sequence never mails "last chance"
// to someone who already bought on day 1. Supported values in the request
// body's `exclude` array:
//   'subscribed' — users with a live paid period (subscription_end > now)
//   'purchased'  — users with any active one-time purchase (purchases table);
//                  'purchased:<product_key>' narrows to one product
async function excludedUserIds(exclude) {
  const out = new Set();
  if (!Array.isArray(exclude) || exclude.length === 0) return out;

  if (exclude.includes('subscribed')) {
    const { data, error } = await supabase
      .from('subscriptions')
      .select('user_id')
      .gt('subscription_end', new Date().toISOString());
    if (error) throw new Error(`exclude subscribed query failed: ${error.message}`);
    for (const row of data || []) out.add(row.user_id);
  }

  const purchasedRules = exclude.filter((e) => typeof e === 'string' && e.startsWith('purchased'));
  if (purchasedRules.length > 0) {
    let q = supabase.from('purchases').select('user_id, product_key').eq('status', 'active');
    const keys = purchasedRules
      .map((r) => r.split(':')[1])
      .filter(Boolean);
    if (keys.length > 0 && !purchasedRules.includes('purchased')) {
      q = q.in('product_key', keys);
    }
    const { data, error } = await q;
    if (error) throw new Error(`exclude purchased query failed: ${error.message}`);
    for (const row of data || []) out.add(row.user_id);
  }

  return out;
}

/**
 * Every confirmed, non-disposable account that has not opted out. Throws when
 * the opt-out list cannot be read, and the handler then sends nothing: until
 * 2026-09-28 a failed read mailed everyone (see _shared/emailOptOut.mjs).
 */
export async function fetchAllUserEmails(client = supabase) {
  // auth.admin.listUsers paginates — fetch all pages
  const users = [];
  let page = 1;
  const perPage = 1000;

  while (true) {
    const { data, error } = await client.auth.admin.listUsers({ page, perPage });
    if (error) throw new Error(`Failed to fetch users: ${error.message}`);

    for (const user of data.users) {
      const email = user.email?.trim().toLowerCase();
      // Confirmed addresses only — unverified ones are disproportionately
      // typos and spam traps, and bounces cost the sending domain dearly.
      if (email && user.email_confirmed_at && !isBlockedEmail(email)) {
        users.push({ id: user.id, email, confirmedAt: user.email_confirmed_at });
      }
    }

    // Supabase returns fewer than perPage when we've reached the last page
    if (data.users.length < perPage) break;
    page++;
  }

  if (users.length === 0) return [];

  // Honor opt-outs. profiles.email_daily_sentence doubles as the global email
  // opt-out flag (the unsubscribe footer below writes it). The shared reader
  // throws when it cannot read the list, so a campaign never falls back to
  // mailing everyone.
  const optedOut = await fetchOptedOutIds(client);
  const eligible = withoutOptedOut(users, optedOut);
  console.log(`Opt-outs: ${users.length - eligible.length} of ${users.length} confirmed accounts excluded`);
  return eligible;
}

const BATCH_SIZE = 100;

// Resend's batch endpoint: ~1,000 recipients in ~10 requests instead of ~1,000
// requests spaced a second apart, which never finished inside the function
// budget and left the operator with no idea who had received the campaign.
//
// Every live batch carries a Resend Idempotency-Key built from the operator's
// campaignId and the batch index (the pattern of daily-sentence.mjs). If the
// request times out after some batches were accepted and the operator posts the
// same campaign again, Resend answers the accepted batches from its cache (24 h)
// and sends nothing for them. Recipients are put in id order so a retry rebuilds
// the same batches; a batch whose members changed meanwhile is refused with 409
// and counted as a conflict, never re-sent. Test sends carry no key.
const CAMPAIGN_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{2,63}$/;

/** True for a usable campaign id: 3-64 characters, letters, digits, dot, underscore, hyphen. */
export const isCampaignId = (value) => typeof value === 'string' && CAMPAIGN_ID_RE.test(value);

/**
 * Confirmation time ascending, then id (as daily-sentence.mjs): a new
 * confirmation joins the END of the list, so every earlier batch keeps its
 * members and a retry rebuilds it byte-identical. Returns a new array.
 */
export function orderRecipients(list) {
  return [...list].sort((a, b) => {
    const ta = Date.parse(a.confirmedAt) || 0;
    const tb = Date.parse(b.confirmedAt) || 0;
    if (ta !== tb) return ta - tb;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}

/** Resend Idempotency-Key for one live batch of one campaign. Stable across retries. */
export function campaignBatchKey(campaignId, batchIndex) {
  if (!isCampaignId(campaignId)) throw new Error(`bad campaign id: ${campaignId}`);
  if (!Number.isInteger(batchIndex) || batchIndex < 0) throw new Error(`bad batch index: ${batchIndex}`);
  return `campaign/${campaignId}/batch-${batchIndex}`;
}

export async function sendBatch(resendKey, items, idempotencyKey, fetchImpl = fetch) {
  const headers = {
    'Authorization': `Bearer ${resendKey}`,
    'Content-Type': 'application/json',
  };
  if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
  const res = await fetchImpl('https://api.resend.com/emails/batch', {
    method: 'POST',
    headers,
    body: JSON.stringify(items),
  });

  if (res.status === 409 && idempotencyKey) return 'conflict';
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Resend batch ${res.status}: ${text.slice(0, 300)}`);
  }
  return 'accepted';
}

export const handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
  };

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  // --- Auth ---
  const campaignSecret = process.env.CAMPAIGN_SECRET;
  if (!campaignSecret) {
    console.error('CAMPAIGN_SECRET is not set');
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Server misconfigured' }) };
  }

  const providedSecret = event.headers?.['x-campaign-secret'] || event.headers?.['X-Campaign-Secret'];
  if (providedSecret !== campaignSecret) {
    return { statusCode: 401, headers, body: JSON.stringify({ error: 'Unauthorized' }) };
  }

  // --- Env checks ---
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'RESEND_API_KEY not set' }) };
  }
  if (!supabaseKey || !supabase) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'SUPABASE_SERVICE_ROLE_KEY not set' }) };
  }

  // --- Parse body ---
  let subject, body, testMode, exclude, campaignId;
  try {
    ({ subject, body, testMode = false, exclude = [], campaignId } = JSON.parse(event.body || '{}'));
  } catch {
    return { statusCode: 400, headers, body: JSON.stringify({ error: 'Invalid JSON body' }) };
  }

  if (!subject || typeof subject !== 'string' || !subject.trim()) {
    return { statusCode: 400, headers, body: JSON.stringify({ error: 'subject is required' }) };
  }
  if (!body || typeof body !== 'string' || !body.trim()) {
    return { statusCode: 400, headers, body: JSON.stringify({ error: 'body is required' }) };
  }

  // A live send needs a campaign id: it keys every batch, so a repeat within
  // 24 h does not re-send the batches Resend already accepted. After 24 h the
  // keys expire and a repeat mails the whole list again: check Resend first.
  // Checked before the audience is read; nothing is sent on a 400.
  if (!testMode && !isCampaignId(campaignId)) {
    return { statusCode: 400, headers, body: JSON.stringify({ error: 'campaignId is required for a live send (3-64 characters: letters, digits, . _ -)' }) };
  }

  if (!UNSUB_SECRET) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'UNSUB_SECRET / CAMPAIGN_SECRET not set' }) };
  }

  // --- Determine recipient list ---
  let recipients;
  if (testMode) {
    recipients = [{ id: 'test-user', email: TEST_EMAIL }];
    console.log('Test mode: sending only to', TEST_EMAIL);
  } else {
    try {
      recipients = await fetchAllUserEmails();
      const excluded = await excludedUserIds(exclude);
      if (excluded.size > 0) {
        const before = recipients.length;
        recipients = recipients.filter((r) => !excluded.has(r.id));
        console.log(`Excluded ${before - recipients.length} recipients (${JSON.stringify(exclude)})`);
      }
      recipients = orderRecipients(recipients);
      console.log(`Fetched ${recipients.length} eligible recipients`);
    } catch (err) {
      console.error('Failed to fetch recipients:', err.message);
      console.error('send-campaign: recipient fetch failed:', err.message);
      return { statusCode: 500, headers, body: JSON.stringify({ error: 'Internal error' }) };
    }
  }

  if (recipients.length === 0) {
    return { statusCode: 200, headers, body: JSON.stringify({ sent: 0, failed: 0, conflicts: 0, errors: [] }) };
  }

  // --- Send ---
  let sent = 0;
  let failed = 0;
  let conflicts = 0;
  const errors = [];

  for (let i = 0; i < recipients.length; i += BATCH_SIZE) {
    const slice = recipients.slice(i, i + BATCH_SIZE);
    const items = campaignItems(slice, subject, body);
    const key = testMode ? undefined : campaignBatchKey(campaignId, Math.floor(i / BATCH_SIZE));
    try {
      const outcome = await sendBatch(resendKey, items, key);
      if (outcome === 'conflict') {
        conflicts += slice.length;
        console.warn(`Batch ${Math.floor(i / BATCH_SIZE) + 1}: key ${key} already used with other members, not re-sent`);
        continue;
      }
      sent += slice.length;
      console.log(`Batch ${Math.floor(i / BATCH_SIZE) + 1}: ${sent}/${recipients.length}`);
    } catch (err) {
      failed += slice.length;
      errors.push({ batch: Math.floor(i / BATCH_SIZE) + 1, error: err.message });
      console.error(`Batch ${Math.floor(i / BATCH_SIZE) + 1} failed:`, err.message);
    }
  }

  console.log(`Campaign complete — sent: ${sent}, failed: ${failed}, conflicts: ${conflicts}`);

  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({ sent, failed, conflicts, errors }),
  };
};
