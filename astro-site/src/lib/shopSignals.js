import { recordFollowupIntent } from '../../../src/lib/followup.js'

// Keep the auth library off anonymous pages. A key is just a hint to load
// the client. A valid session and server-side consent are both required.
export async function shopClient() {
  const hasSession = Object.keys(window.localStorage).some(key => /^sb-.*-auth-token$/.test(key))
  if (!hasSession) return null
  return (await import('./supabase.js')).supabase
}

export function courseSignal(type, level, userId) {
  void shopClient().then(client => client && recordFollowupIntent(client, type, level, userId)).catch(() => {})
}
