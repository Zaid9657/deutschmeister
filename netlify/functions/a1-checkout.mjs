import { getAuthenticatedUserId, unauthorizedResponse } from './_shared/auth.mjs';
import { supabase } from './_shared/supabase.mjs';
import { a1Quote, createA1Checkout, launchConfig } from './_shared/a1Launch.mjs';
import { isLaunchActive } from './_shared/pricing.mjs';

const origins = ['https://deutsch-meister.de', 'https://www.deutsch-meister.de'];

export async function handler(event) {
  const origin = event.headers?.origin || event.headers?.Origin;
  const headers = {
    'Access-Control-Allow-Origin': origins.includes(origin) ? origin : origins[0],
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', Vary: 'Origin',
    'Cache-Control': 'private, no-store', 'Content-Type': 'application/json',
  };
  const reply = (statusCode, body) => ({ statusCode, headers, body: JSON.stringify(body) });
  if (event.httpMethod === 'GET' && (!origin || origins.includes(origin))) {
    return reply(200, { available: Boolean(launchConfig() && isLaunchActive() && supabase) });
  }
  if (!origins.includes(origin)) return reply(403, { error: 'origin' });
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers, body: '' };
  if (event.httpMethod !== 'POST') return reply(405, { error: 'method' });
  if (!/^application\/json(?:\s*;|$)/i.test(event.headers['content-type'] || event.headers['Content-Type'] || '')
      || !event.body || Buffer.byteLength(event.body) > 1024) return reply(400, { error: 'request' });
  let input;
  try { input = JSON.parse(event.body); } catch { return reply(400, { error: 'request' }); }
  const { action, kind, locale = 'en' } = input || {};
  if (!['quote', 'checkout'].includes(action) || !['ar', 'de', 'en'].includes(locale)
    || ((kind !== undefined || action === 'checkout') && !['pair', 'upgrade'].includes(kind))
    || Object.keys(input).some(key => !['action', 'kind', 'locale'].includes(key))) return reply(400, { error: 'request' });

  if (!supabase) return reply(503, { available: false, reason: 'unavailable' });
  const userId = await getAuthenticatedUserId(event);
  if (!userId) return unauthorizedResponse(headers);
  const token = (event.headers.authorization || event.headers.Authorization).slice(7).trim();
  let session;
  try { session = JSON.parse(Buffer.from(token.split('.')[1], 'base64url')).session_id; }
  catch { return unauthorizedResponse(headers); }
  try {
    const config = launchConfig();
    const quote = await a1Quote(supabase, config, userId, session);
    if (!quote.available) return reply(action === 'quote' ? 200 : 409, quote);
    const { available, productKey, price, amountMinor, currency, expiresAt } = quote;
    const offer = { available, kind: quote.kind, productKey, price, amountMinor, currency, expiresAt };
    if (action === 'quote') return reply(200, offer);
    if (kind !== quote.kind) return reply(409, { available: false, reason: 'ineligible' });
    const checkout = await createA1Checkout(config, quote, locale);
    return reply(200, { ...offer, ...checkout });
  } catch {
    return reply(503, { available: false, reason: 'unavailable' });
  }
}
