import { createHash } from 'node:crypto';
import { isBlockedEmail } from './emailHygiene.mjs';

export const NOTICE = 'course-followup-v1';
export const VALID_LEVEL = /^[ab][12]\.[12]$/;

export async function result(request) {
  const { data, error } = await request;
  if (error) throw new Error('Reminder data unavailable');
  return data;
}

// Use Auth's current verified address, never profile metadata or an email
// supplied in a client request. A changed address needs a fresh grant.
export async function verifiedAccount(db, actor, now = Date.now()) {
  const user = (await result(db.auth.admin.getUserById(actor)))?.user;
  const email = user?.email?.trim().toLowerCase();
  if (!actor || user?.id !== actor || user.deleted_at || user.is_anonymous ||
      !(Date.parse(user.email_confirmed_at) <= now) || !(Date.parse(user.created_at) <= now) ||
      Date.parse(user.banned_until) > now || user.new_email || isBlockedEmail(email) ||
      !/^[^\s@]+@[^\s@]+$/.test(email)) return null;
  return {
    email, created: user.created_at,
    binding: createHash('sha256').update(email).digest('hex'),
  };
}
