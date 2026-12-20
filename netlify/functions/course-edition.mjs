import { createHash, randomBytes } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { getAuthenticatedUserId } from './_shared/auth.mjs';
import { supabase, supabaseKey } from './_shared/supabase.mjs';

const manifest = '22f3efe40a88033a4ac552962ddca0a6f2a75383107a7f18d1f530898b4555c6';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const releases = Object.freeze({
  'a21': '16f7239c9975b50a0e0813e37e8cfefc3b1a28ea86426ac6f5cefe6f895dfb02',
  'a22': 'b0e06f0c10cca97f177c09c842fe931f4bbb38b9e1bf910d0e6abc8c00f0340d',
  'b11': 'aa4dc92d6427857a0c6f4cc24106c8a7d282f649cf4ba265b42301cbbcf9329b',
  'b12': '8be6dc3b9c8664b10a4c39868311bb46a01df5d66b5b68623b914acb693ff302',
  'b21': 'ae14822edbeaf4bc64e75890482a49d5460ab82719e866fc9bc12311b0039aac',
  'b22': 'b87bab59bc9da6d772f061fb0701eaefd5fbae6346f34d5279205475689df073'
});
const origin = 'https://deutsch-meister.de';
const bucket = 'dm-learner-edition';
const base = {
  'Cache-Control': 'private, no-store', 'Netlify-CDN-Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff', 'Cross-Origin-Resource-Policy': 'same-origin',
  'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex, nofollow',
  Vary: 'Cookie, Authorization, Origin'
};
const response = (statusCode, data = null, extra = {}) => ({
  statusCode, headers: { ...base, 'Content-Type': 'application/json', ...extra },
  body: JSON.stringify(data)
});
const ticketCookie = (cookieName, folder, value) => `${cookieName}=${value}; Max-Age=${value ? 480 : 0}; Path=/lesson-files/${folder}; Secure; HttpOnly; SameSite=Strict`;
const media = { js: 'text/javascript', css: 'text/css', webp: 'image/webp', png: 'image/png', svg: 'image/svg+xml', m4a: 'audio/mp4', jpg: 'image/jpeg' };

async function control(args) {
  const { data, error } = await supabase.rpc(args.course ? 'dm_level_control' : 'dm_edition_control', args);
  if (error) throw new Error('Membership unavailable');
  return data;
}

async function object(file, start, length) {
  if (!/^[a-f0-9]{64}\.bin$/.test(file)) throw new Error('Invalid object');
  const headers = { apikey: supabaseKey, Authorization: 'Bearer ' + supabaseKey };
  if (length) headers.Range = `bytes=${start}-${start + length - 1}`;
  const url = supabase.supabaseUrl + '/storage/v1/object/authenticated/' + bucket + '/' + file;
  const r = await fetch(url, { headers, redirect: 'error', signal: AbortSignal.timeout(8500) });
  if (!r.ok) throw new Error('Storage unavailable');
  const bytes = Buffer.from(await r.arrayBuffer());
  return length && r.status === 200 ? bytes.subarray(start, start + length) : bytes;
}

export function editionHandler({ identify = getAuthenticatedUserId, permit = control, read = object, version = manifest, course = '' } = {}) {
  const folder = course ? course + '/' : '';
  const cookieName = '__Secure-dm_edition' + (course ? '_' + course : '');
  const sessionCookie = value => ticketCookie(cookieName, folder, value);
  const authorize = args => permit(course ? { ...args, course, edition: version } : args);
  let index;
  async function asset(name) {
    if (!index) {
      const file = await read(version + '.bin');
      if (sha(file) !== version) throw new Error('Edition mismatch');
      index = JSON.parse(gunzipSync(file, { maxOutputLength: 5000000 }).toString());
    }
    if (!Object.hasOwn(index, name)) return null;
    const [part, offset, length, digest] = index[name];
    const bytes = await read(part, offset, length);
    if (bytes.length !== length || sha(bytes) !== digest) throw new Error('Invalid lesson file');
    return bytes;
  }
  return async event => {
    const headers = Object.fromEntries(Object.entries(event.headers || {}).map(([k, v]) => [k.toLowerCase(), v]));
    const path = event.path || '';
    const prefix = ['/lesson-files/', '/.netlify/functions/course-edition/'].find(p => path.startsWith(p));
    if (!prefix) return response(404);
    if (!path.startsWith(prefix + folder)) return response(404);
    const name = path.slice(prefix.length + folder.length);
    const cookie = (headers.cookie || '').split(/;\s*/).find(v => v.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
    const proof = /^[a-f0-9]{64}$/.test(cookie || '') ? sha(cookie) : null;
    try {
      if (headers.origin && headers.origin !== origin) return response(403);
      if (event.httpMethod === 'POST' && name === 'session') {
        if (headers.origin !== origin || !/^application\/json\b/i.test(headers['content-type'] || '')) return response(403);
        if (!event.body || Buffer.byteLength(event.body) > 65536) return response(400);
        let input;
        try { input = JSON.parse(event.body); } catch { return response(400); }
        const op = input?.op;
        if (op === 'close') {
          if (proof) await authorize({ op, proof });
          return response(200, true, { 'Set-Cookie': sessionCookie('') });
        }
        if (!['check', 'open', 'renew', 'save'].includes(op)) return response(400);
        const actor = await identify(event);
        if (!actor) return response(401);
        // Only decode the session id of the very same token verified above.
        const token = (event.headers?.authorization || event.headers?.Authorization || '').slice(7);
        let sid;
        try { sid = JSON.parse(Buffer.from(token.split('.')[1], 'base64url')).session_id; } catch { return response(401); }
        if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(sid || '')) return response(401);
        const issue = op === 'open' || op === 'renew';
        const value = issue ? randomBytes(32).toString('hex') : '';
        const data = await authorize({ op, actor, session_key: sid, ...(issue && { proof: sha(value) }),
          ...(op === 'save' && { changes: input.changes }) });
        if (op === 'check') return response(200, data === true);
        if (!data) return response(403);
        return response(200, data, issue ? { 'Set-Cookie': sessionCookie(value) } : {});
      }
      if (!['GET', 'HEAD'].includes(event.httpMethod)) return response(405);
      const ext = name.split('.').pop();
      if (!/^(engine|__course_audio|__course_art|art|extra-art)\/[a-zA-Z0-9_/.~-]+$/.test(name) ||
          name.includes('..') || !Object.hasOwn(media, ext)) return response(404);
      if (!proof || (await authorize({ op: 'asset', proof })) !== true) return response(403);
      let bytes = await asset(name);
      if (!bytes) return response(404);
      const extra = { 'Content-Type': media[ext] };
      let statusCode = 200;
      if (name.startsWith('engine/')) extra['Content-Encoding'] = 'gzip';
      if (ext === 'm4a') {
        extra['Accept-Ranges'] = 'bytes';
        const size = bytes.length;
        if (headers.range) {
          const m = /^bytes=(\d*)-(\d*)$/.exec(headers.range);
          const start = m?.[1] ? Number(m[1]) : Math.max(0, size - Number(m?.[2]));
          const end = m?.[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
          if (!Number.isInteger(start) || start > end) return response(416, null, { 'Content-Range': 'bytes */' + size });
          extra['Content-Range'] = `bytes ${start}-${end}/${size}`;
          bytes = bytes.subarray(start, end + 1);
          statusCode = 206;
        }
      }
      return { statusCode, headers: { ...base, ...extra, 'Content-Length': String(bytes.length) },
        isBase64Encoded: true, body: event.httpMethod === 'HEAD' ? '' : bytes.toString('base64') };
    } catch { return response(503); }
  };
}
// The reviewer handler is never selected by an unrecognised course path.
// Each level has its own immutable manifest, allow-list, cookie and database ticket.
export function courseRouter(options = {}, versions = releases) {
  const reviewer = editionHandler(options);
  const players = new Map(Object.entries(versions).map(([course, version]) => [
    course, editionHandler({ ...options, course, version })
  ]));
  return event => {
    const part = /^\/(?:lesson-files|\.netlify\/functions\/course-edition)\/([^/]+)/.exec(event.path || '')?.[1];
    if (players.has(part)) return players.get(part)(event);
    if (!['session','engine','__course_audio','__course_art','art','extra-art'].includes(part)) return response(404);
    return reviewer(event);
  };
}
export const handler = courseRouter();
