import { test } from 'node:test'
import assert from 'node:assert/strict'
import { claimBremenPrompt } from '../src/lib/bremenPrompt.js'

test('only one automatic prompt per tab, in either order', t => {
  t.after(() => { delete globalThis.window })
  for (const [first, second] of [['gift', 'exit'], ['exit', 'gift']]) {
    const values = new Map()
    globalThis.window = { sessionStorage: {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
    } }
    assert.equal(claimBremenPrompt('other'), false)
    assert.equal(claimBremenPrompt(first), true)
    assert.equal(claimBremenPrompt(first), false)
    assert.equal(claimBremenPrompt(second), false)
    assert.deepEqual([...values], [['dm_bremen_prompt_v1', first]])
  }
})

test('no automatic prompt on server, blocked storage or silently discarded write', t => {
  t.after(() => { delete globalThis.window })
  assert.equal(claimBremenPrompt('gift'), false)
  globalThis.window = { get sessionStorage() { throw new Error('disabled') } }
  assert.equal(claimBremenPrompt('exit'), false)
  globalThis.window = { sessionStorage: { getItem: () => null, setItem: () => {} } }
  assert.equal(claimBremenPrompt('gift'), false)
})
