import { test } from 'node:test'
import assert from 'node:assert/strict'
import { launchHint } from '../astro-site/src/lib/launchHint.js'
import { ALL_LEVELS, LAUNCH_ENDS_AT, launchDiscountCode } from '../src/data/pricing.js'

test('campaign links explain the existing code without stacking or reflecting query input', () => {
  const end = Date.parse(LAUNCH_ENDS_AT)
  for (const level of ALL_LEVELS) {
    assert.ok(launchDiscountCode(level, end + 999))
    assert.match(launchHint(level, '?utm_source=partner&coupon=free&price=0', false, end + 999), /don’t add a second discount/)
    assert.match(launchHint(level, '?ref=partner', true, end), /الشريك/)
    assert.equal(launchHint(level, '?utm_source=partner', true, end + 1000), '')
    assert.match(launchHint(level, '?ref=unknown', false, end), /No code needed/)
    assert.doesNotMatch(launchHint(level, '?ref=unknown', false, end), /unknown|partner/i)
  }
  assert.equal(launchHint('a1_complete', '?utm_source=partner', false, end), '')
})
