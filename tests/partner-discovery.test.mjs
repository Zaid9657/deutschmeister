import test from 'node:test'
import assert from 'node:assert/strict'
import { scenes, matchLevels, sceneFor, lessonExample, courseQuote, practiceCalendar } from '../src/lib/courseDiscovery.js'
import { ALL_LEVELS, regularPrice, launchPrice, LAUNCH_ENDS_AT } from '../src/data/pricing.js'
import { campaignUrl, funnelSteps } from '../src/lib/campaignTools.js'

test('each public scene offers a distinct answer in the matching course',()=>{
  for (const level of ALL_LEVELS){
    const goal=sceneFor(level,'__proto__')
    assert.equal(scenes[goal][0],level)
    const {question,reply}=lessonExample(goal)
    assert.ok(question&&reply&&question!==reply)
    const entry=practiceCalendar(level)
    assert.match(entry,/DTSTART:\d{8}T\d{6}Z/)
    assert.equal((entry.match(/BEGIN:VEVENT/g)||[]).length,1)
  }
  assert.equal(lessonExample('constructor'),null)
  assert.ok(practiceCalendar('a1.1',Date.now(),'cafe').includes('Einen Kaffee\\, bitte.'))
  assert.equal(practiceCalendar('a1.1\r\nEND:VEVENT'),null)
  assert.equal(sceneFor('b1.1','cafe'),'work')
  assert.equal(sceneFor('a1.1','cafe'),'cafe')
})
test('multilingual course search never broadens the chosen band or accepts markup',()=>{
  for(const [query,level] of [['مَوْعِد','a2.1'],['القهوة','a1.1'],['شغل','b1.1'],['Idee','b1.1'],['Café','a1.1'],['B2.2','b2.2']])assert.ok(matchLevels(query).includes(level),query)
  assert.deepEqual(matchLevels('تفاوض','a1'),[])
  assert.deepEqual(matchLevels('<script>'),[])
  assert.deepEqual(matchLevels('','b2'),['b2.1','b2.2'])
})
test('course quotes follow the authoritative Berlin cutoff, never create new products',()=>{
  const cutoff=Date.parse(LAUNCH_ENDS_AT)
  for(const level of ALL_LEVELS) {
    const before=courseQuote(level,cutoff+999),after=courseQuote(level,cutoff+1000)
    assert.equal(before.cost,launchPrice(level))
    assert.equal(after.cost,regularPrice(level))
    assert.equal(after.difference,0)
    assert.equal(before.difference,after.cost-before.cost)
    assert.equal(after.offer,false)
  }
  for(const id of ['a1_complete','a1_exam_pack','A1.1','course_a1_1','__proto__'])assert.equal(courseQuote(id),null)
})
test('creator links are labelled, same-site and have no customer or payment information',()=>{
  const args={origin:'http://127.0.0.1:47937',scene:'cafe',channel:'partner',campaign:'new-year',variant:'b'}
  const url=new URL(campaignUrl(args))
  assert.equal(url.origin,args.origin)
  assert.equal(url.pathname,'/ar/')
  assert.equal(url.searchParams.get('utm_campaign'),'new-year_cafe_b')
  assert.equal(url.searchParams.get('utm_medium'),'referral')
  for(const change of [{scene:'fake'},{variant:'z'},{campaign:'n@example.org'},{channel:'<a>'}])assert.equal(campaignUrl({...args,...change}),null)
})
test('funnel keeps every denominator explicit, rejects inconsistent counts',()=>{
  assert.equal(funnelSteps([100,50,5,1])[3].rate,.2)
  assert.equal(funnelSteps([100,50,5,1])[3].overall,.01)
  assert.equal(funnelSteps([0,0,0,0])[2].rate,null)
  for(const invalid of [[1,2,2,2],[5,4,0,-1],[5,4,2,1.1],[1],[]])assert.equal(funnelSteps(invalid),null)
})
