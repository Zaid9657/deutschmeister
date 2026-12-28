import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readyOffer, wantsReturn, offerBetween } from '../astro-site/src/lib/courseOfferState.js'

test('the mobile save suggestion needs a viewed offer, scroll past it and a deliberate return',()=>{
  const journey={seen:true,passed:true,last:1200,peak:1400}
  assert.equal(wantsReturn(journey,900,165,844),true)
  for(const [changes,y,top] of [[{seen:false},900,165],[{passed:false},900,165],[{},1201,165],[{},1190,165],[{},900,-60],[{},900,800]]){
    assert.equal(wantsReturn({...journey,...changes},y,top,844),false)
  }
})
test('the sticky purchase control is only between the two real offers',()=>{
  for(const [bottom,top,expected] of [[65,1300,false],[60,1300,true],[-400,800,true],[-400,680,false],[-1200,-130,false]]){
    assert.equal(offerBetween({bottom},{top},800),expected)
  }
})
test('a removed, missing, hidden, disabled or unpriced checkout is not ready',t=>{
  globalThis.getComputedStyle=node=>node
  t.after(()=>delete globalThis.getComputedStyle)
  const base={visibility:'visible',getClientRects:()=>[{}],closest:()=>null,dataset:{courseVariant:'configured'}}
  const check=(button,price={...base,querySelector:()=>null})=>readyOffer({querySelector:sel=>sel.startsWith('button')?button:price})
  assert.equal(check(base),true)
  for(const door of [null,{...base,dataset:{}},{...base,disabled:true},{...base,closest:()=>({})},{...base,getClientRects:()=>[]},{...base,visibility:'hidden'}])assert.equal(check(door),false)
  assert.equal(check(base,null),false)
  assert.equal(check(base,{...base,querySelector:()=>({})}),false)
})
test('only a guest can see the one-click bookmark, never a new checkout or navigation trap',()=>{
  const code=readFileSync(new URL('../astro-site/src/lib/discovery.js',import.meta.url),'utf8').split('function offerBookmark(root)')[1].split('function showPrices(root)')[0]
  assert.match(code,/\[data-anon-only\]\[data-buy-next\]/)
  assert.match(code,/\.jd-wrong/)
  assert.match(code,/readSavedCourse\(\)/)
  assert.equal(code.match(/claimBremenPrompt\('exit'\)/g)?.length,1)
  assert.match(code,/saveCourse\(level\)/)
  assert.doesNotMatch(code,/beforeunload|popstate|preventDefault|pushState|dm_buy_intent|location\.href|fetch\(/)
})
