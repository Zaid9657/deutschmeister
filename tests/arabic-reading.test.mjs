import test from 'node:test';
import assert from 'node:assert/strict';
import { readingHandler } from '../netlify/functions/_shared/readingArabic.mjs';
import { hasExamPracticeAccess } from '../netlify/functions/_shared/pricing.mjs';
const id = '00000000-0000-0000-0000-000000000001';
const level = 'a1.2';
const lesson = { level, terms:{sample:'للمراجعة'} };
const event = {httpMethod:'GET',queryStringParameters:{id,level:'a1.1',user_id:'ignored'}};
const make = (rights, actor='reader',row={id,level}) => readingHandler({
  lessons:async key => key === id ? lesson : null, identify:async()=>actor,
  account:async (_,user) => {
    assert.equal(user,'reader');
    return {purchases:[],seat:async()=>false,...rights};
  },
  db:{from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:row})})})})},
});
const purchase = (product_key,status='active') => ({purchases:[{product_key,status,created_at:'2027-01-01'}]});
const sub = (start,end='2099-01-01') => ({subscription:{status:'active',subscription_start:start,subscription_end:end}});
for (const [scenario,rights,status] of [
  ['free user',{},403],['AI trial',{profile:{trial_ends_at:'2099-01-01'}},403],
  ['different course',purchase('course_b1_2'),403],['refunded',purchase('course_a1_2','refunded'),403],
  ['course owner',purchase('course_a1_2'),200],['legacy subscription',sub('2026-01-01'),200],
  ['AI-only',sub('2027-01-01'),403],['expired',sub('2020-01-01','2021-01-01'),403],
  ['verified seat',{seat:async()=>true},200],['premium',{profile:{subscription_tier:'premium'}},200],
  ['verification unavailable',{seat:async()=>{throw Error();}},503],
]) test('Arabic reading: '+scenario, async()=>{
  const res=await make(rights)(event);
  assert.equal(res.statusCode,status);
  assert.match(res.headers['Cache-Control'],/no-store/);
  assert.equal(res.body.includes('للمراجعة'),status===200);
});
test('Arabic reading requires verified identity, matching current level and GET',async()=>{
  assert.equal((await make({},null)(event)).statusCode,401);
  assert.equal((await make(purchase('course_a1_2'),'reader',{id,level:'b1.2'})(event)).statusCode,404);
  assert.equal((await make({})({...event,httpMethod:'POST'})).statusCode,405);
  assert.equal((await make({})({...event,queryStringParameters:{}})).statusCode,400);
  assert.equal(hasExamPracticeAccess([],level),false);
});
