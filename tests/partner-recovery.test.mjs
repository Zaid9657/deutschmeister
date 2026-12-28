import test from 'node:test'
import assert from 'node:assert/strict'
import { recoveryDraft } from '../src/lib/recoveryDraft.js'

const now=Date.parse('2026-12-28T13:00Z')
const at=now-90000000
const snapshot={marketingOptIn:true,unsubscribed:false,order:'none',hasAccess:false,events:[{type:'saved',at}],previous:[],level:'a1.1',locale:'ar'}
test('only an explicitly permitted reminder draft is returned, with no email address',()=>{
  const result=recoveryDraft(snapshot,now)
  assert.equal(result.type,'saved')
  assert.equal(result.destination,'/ar/courses/a1-1/')
  assert.equal(result.requiresSuppressionCheck,true)
  assert.equal(result.email,undefined)
  for(const key of Object.keys(snapshot))assert.equal(recoveryDraft({...snapshot,[key]:undefined},now),null)
  for(const patch of [{order:'paid'},{hasAccess:true},{order:'pending'},{unsubscribed:true},{marketingOptIn:false},{events:[]},{events:[{type:'checkout',at:now}]},{events:[{type:'viewed',at:now-8*86400000}]},{previous:[{at}]},{previous:[{type:'saved',level:'a1.1',at:now-9*86400000}]}])assert.equal(recoveryDraft({...snapshot,...patch},now),null)
})
test('overlapping signals produce one draft and recent activity postpones it',()=>{
  const events=['viewed','saved','checkout'].map(type=>({type,at}))
  assert.equal(recoveryDraft({...snapshot,events},now).type,'checkout')
  assert.equal(recoveryDraft({...snapshot,events:events.concat({type:'viewed',at:now})},now),null)
})
