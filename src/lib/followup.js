// Only server-verified accounts with a separate, current opt-in can store signals.
// No pending intentions or consent choices are retained on the device.
export const FOLLOWUP_NOTICE = 'course-followup-v1';
export const FOLLOWUP_ENDPOINT = '/.netlify/functions/followup-preference';

export async function followupRequest(client, body, expectedUser) {
  const { data, error } = await client.auth.getSession();
  const session = data?.session;
  if (error || !session?.access_token || (expectedUser && session.user?.id !== expectedUser)) {
    throw new Error('No matching session');
  }
  const response = await fetch(FOLLOWUP_ENDPOINT, {
    method: 'POST', credentials: 'omit', cache: 'no-store', redirect: 'error',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
    body: JSON.stringify(body), keepalive: true,
  });
  if (!response.ok) throw new Error('Reminder preference unavailable');
  return response.json();
}

export async function recordFollowupIntent(client, type, level, expectedUser) {
  if (!['viewed', 'saved', 'checkout', 'cancelled'].includes(type) || !/^[ab][12]\.[12]$/.test(level)) return false;
  try {
    return (await followupRequest(client, { action: type, level }, expectedUser))?.recorded === true;
  } catch {
    // Missing sessions, deployment flags and network failures never block a lesson or checkout.
    return false;
  }
}
