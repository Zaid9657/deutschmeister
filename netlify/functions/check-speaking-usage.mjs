import { practiceBalance } from './_shared/practiceBalance.mjs';
import { supabaseKey, supabase } from './_shared/supabase.mjs';
import { checkUsage } from './_shared/speakingUsage.mjs';
import { closeOutStaleSessions } from './_shared/speakingCloseout.mjs';
import { getAuthenticatedUserId, unauthorizedResponse } from './_shared/auth.mjs';
import { voiceSetUp } from './_shared/speakingAI.mjs';

export const handler = async (event) => {
  const allowedOrigins = [
    'https://deutsch-meister.de',
    'https://www.deutsch-meister.de',
  ];
  const origin = event.headers?.origin || '';
  const corsOrigin = allowedOrigins.includes(origin) ? origin : allowedOrigins[0];

  const headers = {
    'Cache-Control': 'private, no-store',
    'Access-Control-Allow-Origin': corsOrigin,
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  if (!supabaseKey || !supabase) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Server misconfigured' }) };
  }

  try {
    // Identity comes from the verified JWT, never from the request body.
    const authUserId = await getAuthenticatedUserId(event);
    if (!authUserId) {
      return unauthorizedResponse(headers);
    }

    // Viewing the dashboard must not settle sessions or change the wallet.
    const dashboard = event.queryStringParameters?.view === 'dashboard';
    if (!dashboard) {
      // Settle the caller's abandoned sessions first, so an allowance reserved by
      // a session that never got a learner turn is back before it is reported —
      // otherwise the setup screen shows "0 free left" and the Start button that
      // would release it is disabled. Never blocks the check.
      try {
        await closeOutStaleSessions(supabase, { userId: authUserId });
      } catch (err) {
        console.error('check-speaking-usage stale close-out threw:', err.message);
      }
    }

    const result = await checkUsage(authUserId);
    if (dashboard) result.practice = await practiceBalance(supabase, authUserId, result.tier);

    return {
      statusCode: 200,
      headers,
      // Without a teacher's voice the page offers no conversation that costs money.
      body: JSON.stringify({ ...result, teacherVoice: voiceSetUp() }),
    };
  } catch (error) {
    console.error('check-speaking-usage error:', error.message, error.stack);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Internal error' }) };
  }
};
