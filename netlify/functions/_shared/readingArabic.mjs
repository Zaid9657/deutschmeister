import { courseAccessReason } from './lib/levelEntitlement.js';
import { hasExamPracticeAccess } from './pricing.mjs';

const reply = (statusCode, value = null) => ({
  statusCode,
  headers: {
    'Content-Type':'application/json; charset=utf-8',
    'Cache-Control':'private, no-store',
    'Netlify-CDN-Cache-Control':'no-store',
    'Cross-Origin-Resource-Policy':'same-origin',
    'X-Content-Type-Options':'nosniff',
    Vary:'Authorization',
  },
  body: JSON.stringify(value),
});

async function read(request) {
  const { data, error } = await request;
  if (error) throw new Error('Reading unavailable');
  return data;
}

export async function readingAccount(db, actor, event) {
  const [profile, subscription, purchases] = await Promise.all([
    read(db.from('profiles').select('subscription_tier').eq('id',actor).maybeSingle()),
    read(db.from('subscriptions').select('status,plan_type,subscription_start,subscription_end,created_at')
      .eq('user_id',actor).order('subscription_end',{ascending:false,nullsFirst:false}).limit(1).maybeSingle()),
    read(db.from('purchases').select('product_key,status,access_until,created_at').eq('user_id',actor).eq('status','active')),
  ]);
  return { profile, subscription, purchases, seat: async () => {
    // As in course-edition, read the session only from the already verified token.
    const token = event.headers.authorization || event.headers.Authorization;
    const sid = JSON.parse(Buffer.from(token.split('.')[1], 'base64url')).session_id;
    if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(sid || '')) return false;
    return (await read(db.rpc('dm_edition_control',{ op:'check', actor, session_key:sid }))) === true;
  }};
}

export function readingHandler({ identify, db, lessons, account = readingAccount }) {
  return async event => {
    if (event.httpMethod !== 'GET') return reply(405);
    const id = event.queryStringParameters?.id;
    if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id || '')) return reply(400);
    try {
      const actor = await identify(event);
      if (!actor) return reply(401);
      const item = await lessons(id);
      if (!item) return reply(404);
      const rights = await account(db,actor,event);
      if (!courseAccessReason(rights,item.level) && !hasExamPracticeAccess(rights.purchases,item.level)
          && !(await rights.seat())) return reply(403);
      const row = await read(db.from('reading_lessons').select('id,level').eq('id',id).maybeSingle());
      if (row?.id !== id || row.level !== item.level) return reply(404);
      return reply(200,{ id, level:item.level, terms:item.terms });
    } catch {
      return reply(503);
    }
  };
}
