import { getAuthenticatedUserId } from './_shared/auth.mjs';
import { supabase } from './_shared/supabase.mjs';
import { NOTICE, VALID_LEVEL, result, verifiedAccount } from './_shared/followup.mjs';

const reply = (statusCode, body) => ({
  statusCode,
  headers: {
    'Content-Type': 'application/json', 'Cache-Control': 'private, no-store',
    'Cross-Origin-Resource-Policy': 'same-origin', 'X-Content-Type-Options': 'nosniff',
  },
  body: JSON.stringify(body),
});
const sources = ['profile', 'dashboard', 'signup'];
const signals = ['viewed', 'saved', 'checkout', 'cancelled'];

export function preferenceHandler({ db, identify, env }) {
  return async event => {
    if (event.httpMethod !== 'POST') return reply(405, {});
    if (!/^application\/json(?:;|$)/i.test(event.headers?.['content-type'] || event.headers?.['Content-Type'] || '')) return reply(415, {});
    if (!event.body || event.body.length > 512) return reply(400, {});
    let input;
    try { input = JSON.parse(event.body); } catch { return reply(400, {}); }
    const action = input?.action;
    const signal = signals.includes(action);
    const fields = action === 'opt-in' ? ['notice','source','locale'] : signal ? ['level'] : [];
    if ((!signal && !['status','opt-in','opt-out'].includes(action)) ||
        Object.keys(input).some(key => key !== 'action' && !fields.includes(key)) ||
        (signal && (typeof input.level !== 'string' || !VALID_LEVEL.test(input.level))) ||
        (action === 'opt-in' && (input.notice !== NOTICE || !sources.includes(input.source) || !['ar','en'].includes(input.locale)))) {
      return reply(400, {});
    }

    const available = env.FOLLOWUP_ENABLED === 'true';
    // Pausing delivery must never prevent revocation or cancellation.
    if (!available && !['status','opt-out','cancelled'].includes(action)) return reply(403, { available });
    try {
      const actor = await identify(event);
      if (!actor) return reply(401, {});
      const account = await verifiedAccount(db, actor);
      if (!account) return reply(403, {});
      const state = await result(db.rpc('dm_followup_record', {
        p_actor: actor, p_binding: account.binding, p_created: account.created, p_action: action,
        p_level: input.level ?? null, p_locale: input.locale ?? null, p_notice: input.notice ?? null,
        p_source: input.source ?? null,
      }));
      if (typeof state?.enabled !== 'boolean' || typeof state.blocked !== 'boolean') return reply(503, {});
      return reply(200, signal ? { recorded: state.recorded === true } : {
        available: available && (state.eligible === true || state.blocked || action === 'opt-out'),
        enabled: state.enabled, blocked: state.blocked, invite: state.invite === true,
      });
    } catch {
      return reply(503, {});
    }
  };
}

export const handler = preferenceHandler({ db: supabase, identify: getAuthenticatedUserId, env: process.env });
