import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { checkoutEntitlementConfirmed, isRecurringProduct } from '../src/lib/checkoutAccess.js';
import { ownedPurchases, courseForProduct } from '../src/data/pricing.js';

const page = readFileSync(new URL('../src/pages/SubscriptionSuccessPage.jsx', import.meta.url), 'utf8');
test('unverified checkout offers a recheck without claiming money was received', () => {
  assert.doesNotMatch(page, /Payment received|payment went through|payment is already recorded/);
  assert.match(page, /Payment not yet confirmed[\s\S]*do not pay again[\s\S]*onClick=\{checkAgain\}/);
});

test('a matching old course opens the course without reporting a new purchase', () => {
  const body = page.slice(page.indexOf('  const RECENT_MS'), page.indexOf('  const firstLevel')) +
    page.slice(page.indexOf('  const verified ='), page.indexOf('  // The polling loop below'));
  const now = Date.now();
  for (const [key, age, status, expected] of [
    ['course_a1_2', 0, 'active', 'new'],
    ['course_a1_2', 7200000, 'active', 'existing'],
    ['course_a1_2', 0, 'refunded', 'waiting'],
    ['course_a2_1', 0, 'active', 'waiting'],
  ]) {
    const result = vm.runInNewContext(body + '\n;({previousAccess,verified,courseBought})', {
      pendingProduct: 'course_a1_2', purchases: [{ product_key: key, created_at: new Date(now - age).toISOString(), status }],
      ownedPurchases, courseForProduct, isRecurringProduct, checkoutEntitlementConfirmed, hasActiveSubscription: () => true,
    });
    assert.equal(result.verified ? result.previousAccess ? 'existing' : 'new' : 'waiting', expected);
    if (result.verified) assert.equal(result.courseBought.key, 'course_a1_2');
  }
  assert.match(page, /if \(previousAccess\) \{[\s\S]*?safeRemove\('dm_checkout_pending'[\s\S]*?return;\s*\}[\s\S]*?consumeCheckoutSuccess\(\)/);
});
