import { createHash, randomBytes } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { getAuthenticatedUserId } from './_shared/auth.mjs';
import { supabase, supabaseKey } from './_shared/supabase.mjs';

const manifest = '7c7d7acaf109da745fae8ea085639dab4d36d6447e4cfd2c30e34199ccf7f665';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const releases = Object.freeze({
  'a21': '3e5adce167fd3f1d2f58197b2949f5c9f2ce79ff139a877358c993a95a3d8a31',
  'a22': '1b92c8c9565ce22c3a822e194b41cdccab0edf0ffc3a54b3d30d0a999e22692a',
  'b11': 'd793d845fa8f3dd14808e30d1bff6ed842e6e29402bccac1b75d58fd3ca353d2',
  'b12': '3beeb34f9e61c262aeefad394c1218ad8135d14e9969ac25e3b7f692acf76503',
  'b21': 'd1d6d862fd2e76c18bef493cc218a82f394f5ac65504a47c04b0a361818ee14d',
  'b22': '9b9eb2141e1dcbda2a3218731b791d526ae88fc3017901021f268c42f5ab1cb3'
});
// The first part of each of these courses (about 15 minutes of chapter 1) is open to everybody, without an account
// (owner decision 2026-12-25). It is a package of its own: these manifests name no other lesson of the course.
// Built and searched for paid texts by release/first-lesson/build in the course workspace.
const firstParts = Object.freeze({
  'a21': '020ea14bb88b0763c78b78052cf64be1d4d91c49a94df823d8eceb7bdda21a5c',
  'a22': '29d1d170e413b79b157afacf755a1ee76cea1dc1e9ad524b8cea3e6a08a7b26d',
  'b11': '6d9f47bc970b6f50487e7af3c688696ab46705e7f8ff36497a1548459526f52b',
  'b12': 'ebfa47e61362f55c8b6cabcb9957a10ca73ff86c40d850974ab770bbfbcf15c8',
  'b21': '13e02fcb6797c0d2f773aecf54072370281e9afd99d3e20ff453cee11fb6a4c8',
  'b22': '3729488286d0899293fd6eb5c46902dd8dc02633494970b8f42b418f37b79fff'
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

const lessonFile = /^(engine|__course_audio|__course_art|art|extra-art)\/[a-zA-Z0-9_/.~-]+$/;
const extension = name => name.split('.').pop();
/** Only the folders and file types a lesson has. */
const allowed = name => lessonFile.test(name) && !name.includes('..') && Object.hasOwn(media, extension(name));

/** Reads files of one immutable manifest. Every file is checked against the digest the manifest states. */
function shelf(read, version) {
  let index;
  return async name => {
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
  };
}

/** One lesson file as an answer; a recording also in pieces, as phones ask for it. */
function fileResponse(name, bytes, headers, method, common) {
  const extra = { 'Content-Type': media[extension(name)] };
  let statusCode = 200;
  if (name.startsWith('engine/')) extra['Content-Encoding'] = 'gzip';
  if (extension(name) === 'm4a') {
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
  return { statusCode, headers: { ...common, ...extra, 'Content-Length': String(bytes.length) },
    isBase64Encoded: true, body: method === 'HEAD' ? '' : bytes.toString('base64') };
}

const prefixes = ['/lesson-files/', '/.netlify/functions/course-edition/'];
const lowerCase = headers => Object.fromEntries(Object.entries(headers || {}).map(([k, v]) => [k.toLowerCase(), v]));

/**
 * The free first part. It only reads, from its own manifest: no account, no cookie, no ticket, no database.
 * The answer is the same for everybody, so browsers and the CDN may keep it for an hour (a new release clears the CDN).
 */
export function firstPartHandler({ read = object, course, version }) {
  const asset = shelf(read, version);
  const common = {
    'Cache-Control': 'public, max-age=3600', 'Netlify-CDN-Cache-Control': 'public, max-age=3600',
    'X-Content-Type-Options': 'nosniff', 'Cross-Origin-Resource-Policy': 'same-origin',
    'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex, nofollow'
  };
  return async event => {
    const prefix = prefixes.map(p => p + course + '-first/').find(p => (event.path || '').startsWith(p));
    if (!prefix) return response(404);
    if (!['GET', 'HEAD'].includes(event.httpMethod)) return response(405);
    const name = event.path.slice(prefix.length);
    if (!allowed(name)) return response(404);
    try {
      const bytes = await asset(name);
      if (!bytes) return response(404);
      const headers = lowerCase(event.headers);
      const answer = fileResponse(name, bytes, headers, event.httpMethod, common);
      // A piece of a recording is never kept as if it were the whole file.
      if (headers.range) answer.headers['Netlify-CDN-Cache-Control'] = 'no-store';
      return answer;
    } catch { return response(503); }
  };
}

export function editionHandler({ identify = getAuthenticatedUserId, permit = control, read = object, version = manifest, course = '' } = {}) {
  const folder = course ? course + '/' : '';
  const cookieName = '__Secure-dm_edition' + (course ? '_' + course : '');
  const sessionCookie = value => ticketCookie(cookieName, folder, value);
  const authorize = args => permit(course ? { ...args, course, edition: version } : args);
  const asset = shelf(read, version);
  return async event => {
    const headers = lowerCase(event.headers);
    const path = event.path || '';
    const prefix = prefixes.find(p => path.startsWith(p));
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
      if (!allowed(name)) return response(404);
      if (!proof || (await authorize({ op: 'asset', proof })) !== true) return response(403);
      const bytes = await asset(name);
      if (!bytes) return response(404);
      return fileResponse(name, bytes, headers, event.httpMethod, base);
    } catch { return response(503); }
  };
}
// The reviewer handler is never selected by an unrecognised course path.
// Each level has its own immutable manifest, allow-list, cookie and database ticket.
export function courseRouter(options = {}, versions = releases, first = firstParts) {
  const reviewer = editionHandler(options);
  const players = new Map(Object.entries(versions).map(([course, version]) => [
    course, editionHandler({ ...options, course, version })
  ]));
  // `a21-first` is a folder of its own beside `a21`: neither handler can reach the other's files.
  const open = new Map(Object.entries(first).map(([course, version]) => [
    course + '-first', firstPartHandler({ ...(options.read && { read: options.read }), course, version })
  ]));
  return event => {
    const part = /^\/(?:lesson-files|\.netlify\/functions\/course-edition)\/([^/]+)/.exec(event.path || '')?.[1];
    if (open.has(part)) return open.get(part)(event);
    if (players.has(part)) return players.get(part)(event);
    if (!['session','engine','__course_audio','__course_art','art','extra-art'].includes(part)) return response(404);
    return reviewer(event);
  };
}
export const handler = courseRouter();
