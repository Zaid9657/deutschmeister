// Confirming an e-mail address with the code from the e-mail instead of its
// link (src/config/emailCode.js says when this may be switched on). The code
// signs the learner in here, in the browser that remembers a purchase or a
// task, so nothing has to be continued in another tab or on another device.
import { EMAIL_CODE_ENABLED } from '../config/emailCode.js';

const DIGITS = { '٠': 0, '١': 1, '٢': 2, '٣': 3, '٤': 4, '٥': 5, '٦': 6, '٧': 7, '٨': 8, '٩': 9 };

/** What was typed or pasted, as plain digits: spaces and hyphens go, Arabic digits become 0–9. */
export const cleanEmailCode = (value) => String(value ?? '')
  .replace(/[٠-٩]/g, (digit) => DIGITS[digit])
  .replace(/[\s\u200e\u200f\u2066-\u2069-]/g, '');

/** The length is a setting in the Supabase dashboard: 6 to 10 digits. */
export const isEmailCode = (value) => /^\d{6,10}$/.test(cleanEmailCode(value));

/**
 * @returns {Promise<'off'|'incomplete'|'confirmed'|'refused'|'wait'|'failed'>}
 *   refused = wrong, expired, or already used by the link (a mail scanner can do that);
 *   wait = too many tries; failed = no answer.
 */
export async function verifyEmailCode({ client, email, code, enabled = EMAIL_CODE_ENABLED }) {
  if (!enabled) return 'off';
  const address = String(email ?? '').trim();
  if (!address || !isEmailCode(code)) return 'incomplete';
  try {
    const { data, error } = await client.auth.verifyOtp({ email: address, token: cleanEmailCode(code), type: 'email' });
    if (error) return error.status === 429 ? 'wait' : 'refused';
    return data?.session ? 'confirmed' : 'refused';
  } catch {
    return 'failed';
  }
}
