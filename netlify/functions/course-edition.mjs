import { createHash, randomBytes } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { getAuthenticatedUserId } from './_shared/auth.mjs';
import { supabase, supabaseKey } from './_shared/supabase.mjs';

const manifest = '9cd8a83cb81fd025c2a84cfb50e200657837670ca669874813f17e1b308fea88';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const releases = Object.freeze({
  'a21': 'f1f18c84bbb25c7329f4507a771f461b14a34854a68548a36089ed43fa807539',
  'a22': '67927670d15a2c29ce02e2b638f94c1b3f53b295e31b85dabc5f07cda1cd6b0d',
  'b11': '31194cb195f27dd3f2273fb805b88ac3c91dae7c8cbedce8ede708b85e36f50c',
  'b12': 'dff185d3e5fba23e324323e84184b795bad03ac3aa4d8d64e000dc5e97ff2788',
  'b21': 'ee2ce31410b947165003c6d9c5817b2ee6e9e0ef0277b98bc7b9f10954a34358',
  'b22': 'eb1edb1aaa8810914ac592975fdf89b62a9f195cf7e8f393b282907f0c516df7'
});
// The first part of each of these courses (about 15 minutes of chapter 1) is open to everybody, without an account
// (owner decision 2026-12-25). It is a package of its own: these manifests name no other lesson of the course.
// Built and searched for paid texts by release/first-lesson/build in the course workspace.
const firstParts = Object.freeze({
  'a21': 'fffc740c8d314c21f132681c2a4b321d1f1c3c6db6f2b5f6063fc4d114f3c20a',
  'a22': '60af67263fe1b2401c79cd4ecf5c2c207f4654a8ebfb78a76bb454e076d84fe4',
  'b11': '1c3b2babc69977cb8bc31b75b2913b048d6fcb1bb6b6eaadd0e71ff8b73ae04d',
  'b12': '6ae7eeea791e7e46f318beab29a7a8138f0d401783e1f74dceae281c3758094b',
  'b21': '41fe06dcf10b6d67c4661ae98d0cc6cafe4ddc592704feed709aba6a3a87e8eb',
  'b22': '3a49c57f252c8336b9fa8a215a0ff5cf5b75e37cf15df837c3366edbea1cf027'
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
