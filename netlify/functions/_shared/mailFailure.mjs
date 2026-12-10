// OPS-004: a mail job claims its recipients in lifecycle_emails BEFORE it sends (the unique key is the
// dedup), so a batch the provider refuses leaves rows that look sent. This records the refusal in the
// existing incident ledger (public.agent_incidents), one row per job, kind and UTC day, owned by retention,
// so an agent reading its open incidents sees "claimed but not delivered". It changes nothing about who
// is mailed (no claim is released, nothing is retried) and it never throws: a failed write is logged and
// the job carries on exactly as before. Rows are resolved by hand or by an agent; the sentinel does not
// mail them (it mails only rows it inserts itself).

export const MAIL_FAILURE_CHECK_ID = 'mail:send-failed';

export const mailFailureKey = (job, kind, now = new Date()) => `mail-failed:${job}:${kind}:${now.toISOString().slice(0, 10)}`;

export async function recordMailFailure(db, { job, kind, claimed, error, now = new Date() }) {
  try {
    if (!db) return false;
    const reason = String(error?.message ?? error ?? 'unknown').split('\n')[0].replace(/\S+@\S+/g, '[address]').slice(0, 200);
    const { error: writeError } = await db.from('agent_incidents').upsert({
      key: mailFailureKey(job, kind, now),
      check_id: MAIL_FAILURE_CHECK_ID,
      owner_agent: 'retention',
      severity: 'high',
      title: `${job} ${kind}: at least ${claimed} claimed recipient(s) not mailed — the send was refused`,
      detail: {
        job, kind, claimed, reason,
        what_to_check: 'Resend dashboard and API key, the sending domain, rate limits; the ledger rows for this kind and day are claimed but were not delivered and are never retried by the job.',
      },
      first_seen_at: now.toISOString(),
      last_seen_at: now.toISOString(),
      seen_count: 1,
      mailed_elsewhere: false,
    }, { onConflict: 'key', ignoreDuplicates: true });
    if (writeError) { console.error(`[${job}] could not record the mail failure:`, writeError.message); return false; }
    return true;
  } catch (e) {
    console.error(`[${job}] could not record the mail failure:`, e?.message);
    return false;
  }
}
