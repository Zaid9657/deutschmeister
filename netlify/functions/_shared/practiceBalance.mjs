// Read-only dashboard snapshot. Reuse the evaluator's free-revision rules and
// report an unavailable counter rather than inventing a full allowance.
import { tierUsage, COURSE_TASK_KEY_LIKE, WRITING_LIMITS } from '../evaluate-writing.mjs';
import { DAILY_LIMITS, getUserTier } from '../analyze-sentence.mjs';

async function writing(client, uid, tier, now) {
  const limit = tier === 'premium' ? WRITING_LIMITS.pro : WRITING_LIMITS[tier];
  if (!limit) return limit === 0 ? { used: 0, limit } : null;
  const since = tier === 'free_trial' ? null
    : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
  let total = client.from('writing_submissions').select('id', { count: 'exact', head: true }).eq('user_id', uid);
  if (since) total = total.gte('created_at', since);
  const [all, course] = await Promise.all([total, client.from('writing_submissions')
    .select('task_key, created_at', { count: 'exact' }).eq('user_id', uid)
    .like('task_key', COURSE_TASK_KEY_LIKE).order('created_at', { ascending: true })]);
  if (all.error || course.error || !Number.isInteger(all.count) || !Array.isArray(course.data)
      || course.count !== course.data.length) return null;
  return { used: tierUsage(all.count, course.data, 'exam', since).used, limit };
}

async function xray(client, uid, tier, now) {
  // The legacy premium tier has distinct rules in the analyser.
  const limit = tier === 'premium' ? (await getUserTier(uid)).limit : DAILY_LIMITS[tier];
  const day = new Date(now);
  day.setUTCHours(0, 0, 0, 0);
  const { count, error } = await client.from('xray_usage').select('id', { count: 'exact', head: true })
    .eq('user_id', uid).gte('used_at', day.toISOString());
  return !error && Number.isInteger(count) && limit ? { used: count, limit } : null;
}

async function wallet(client, uid) {
  const { data, error } = await client.from('speaking_wallet').select('balance_cents').eq('user_id', uid).maybeSingle();
  if (error) return null;
  return data === null ? 0 : Number.isInteger(data?.balance_cents) ? data.balance_cents : null;
}

export async function practiceBalance(client, uid, tier, now = new Date()) {
  const [texts, analyses, walletCents] = await Promise.all([
    writing(client, uid, tier, now), xray(client, uid, tier, now), wallet(client, uid),
  ].map(p => p.catch(() => null)));
  return { writing: texts, xray: analyses, walletCents };
}
