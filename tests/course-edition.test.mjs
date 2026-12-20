import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { editionHandler } from '../netlify/functions/course-edition.mjs';
import { bookmark, editionStore } from '../src/lib/course/edition.js';

const sha = value => createHash('sha256').update(value).digest('hex');
const origin = 'https://deutsch-meister.de';
const file = '__course_audio/test.m4a';
const bytes = Buffer.from('0123456789');
const manifest = gzipSync(JSON.stringify({ [file]: ['part', 1, bytes.length, sha(bytes)] }));
const sid = '00000000-0000-4000-8000-000000000001';
const token = 'Bearer unit-test.' + Buffer.from(JSON.stringify({ session_id:sid })).toString('base64url') + '.fixture';
function fixture() {
  let allowed = true, digest = null, reads = 0;
  const handler = editionHandler({
    version: sha(manifest),
    identify: async e => e.headers.authorization === token ? 'member' : null,
    permit: async args => {
      if (!allowed) return null;
      if (args.op === 'asset') return digest && args.proof === digest;
      if (args.op === 'close') { digest = null; return true; }
      assert.equal(args.actor,'member'); assert.equal(args.session_key,sid);
      if (args.op === 'open') { digest = args.proof; return {}; }
      return true;
    },
    read: async f => { reads++; return f === 'part' ? bytes : manifest; }
  });
  const post = (body, headers = {}) => handler({ httpMethod:'POST', path:'/lesson-files/session', body:JSON.stringify(body),
    headers:{origin, 'content-type':'application/json', authorization:token, ...headers} });
  const get = (cookie, name=file, headers={}) => handler({httpMethod:'GET',path:'/lesson-files/'+name,headers:{cookie,...headers}});
  return { get,post,reads:()=>reads,revoke:()=>{allowed=false;} };
}

test('membership comes from the authenticated session alone and never from the body',async()=>{
  const f=fixture();
  assert.equal((await f.post({op:'open',actor:'member'},{authorization:''})).statusCode,401);
  assert.equal((await f.post({op:'open'},{origin:'https://example.invalid'})).statusCode,403);
  assert.equal((await f.post({op:'asset'})).statusCode,400);
  assert.equal((await f.post({op:'check',actor:'different'})).body,'true');
  f.revoke();
  for(const op of ['open','save','renew'])assert.equal((await f.post({op})).statusCode,403);
  assert.equal((await f.post({op:'check'})).body,'false');
});
test('signed-out callers cannot read course files, even by exact path',async()=>{
  const f=fixture();
  for(const name of ['engine/main.js',file,'__course_art/x.webp','engine/entry.css','engine/recordings.js']){
    const r=await f.get('',name);
    assert.equal(r.statusCode,403);
    assert.match(r.headers['Cache-Control'],/no-store/);
  }
  assert.equal(f.reads(),0);
});
test('partial playback, invalid paths, cookie attributes, sign-out and live revocation',async()=>{
  const f=fixture();
  const ticket=async()=>{
    const r=await f.post({op:'open'});
    const set=r.headers['Set-Cookie'];
    assert.match(set,/Path=\/lesson-files\/; Secure; HttpOnly; SameSite=Strict/);
    return set.split(';')[0];
  };
  const cookie=await ticket();
  assert.equal((await f.get(cookie,'engine/../main.js')).statusCode,404);
  assert.equal((await f.get(cookie,'engine/absent.js')).statusCode,404);
  const clip=await f.get(cookie,file,{range:'bytes=2-5'});
  assert.equal(clip.statusCode,206);
  assert.equal(clip.headers['Content-Range'],'bytes 2-5/10');
  assert.equal(Buffer.from(clip.body,'base64').toString(),'2345');
  assert.equal((await f.get(cookie,file,{range:'bytes=99-'})).statusCode,416);
  await f.post({op:'close'},{cookie});
  assert.equal((await f.get(cookie)).statusCode,403);
  const second=await ticket(); f.revoke();
  assert.equal((await f.get(second)).statusCode,403);
});
test('only position and completion markers sync. Notes, recordings and answers stay out',()=>{
  const k='dm_lesson_run:dm-journey-v1-a1.1:a11-03';
  const position={v:1,savedAt:100,stageKey:'scene',itemIndex:2,stageIndex:5,flow:'guided'};
  assert.deepEqual(JSON.parse(bookmark(k,JSON.stringify({...position,blocks:['private'],voice:'data:audio/x'}))),position);
  assert.equal(bookmark('voice','x'),undefined);
  assert.equal(bookmark('recent','https://example.org'),undefined);
  const a=editionStore({},()=>{}),b=editionStore({},()=>{});
  a.setItem(k,'one');
  assert.equal(b.getItem(k),null);
  a.removeItem(k); assert.equal(a.getItem(k),null);
});
