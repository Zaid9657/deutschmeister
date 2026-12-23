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

test('an active account alone is never evidence of a new payment on return', () => {
  const body = page.slice(page.indexOf('  const RECENT_MS'), page.indexOf('  const firstLevel')) +
    page.slice(page.indexOf('  const verified ='), page.indexOf('  // The polling loop below'));
  const now = Date.now();
  const iso = age => new Date(now - age).toISOString();
  const plan = { plan_type: 'monthly', status: 'active', subscription_start: iso(1000), lemonsqueezy_subscription_id: 'sub-test' };
  const order = { product_key: 'course_a1_2', status: 'active', created_at: iso(1000) };
  const oldPlan = { ...plan, subscription_start: iso(3600000) };
  const rows = [
    [null, null, [], false],
    [null, oldPlan, [], false],
    [null, oldPlan, [{ ...order, created_at: iso(3600000) }], false],
    [null, oldPlan, [{ ...order, status: 'refunded' }], false],
    [null, oldPlan, [{ ...order, created_at: iso(-3600000) }], false],
    [null, oldPlan, [{ ...order, product_key: 'unknown' }], false],
    [null, oldPlan, [order], true],
    [null, plan, [], true],
    ['monthly', plan, [], true],
    ['monthly', oldPlan, [order], false],
    ['yearly', plan, [], false],
    ['monthly', { ...plan, status: 'on_trial' }, [], false],
    ['monthly', { ...plan, plan_type: 'course' }, [order], false],
    ['monthly', { ...plan, lemonsqueezy_subscription_id: null }, [], false],
    ['monthly', { ...plan, lemonsqueezy_subscription_id: 7 }, [], false],
    ['course_a1_2', plan, [], false],
  ];
  for (const [pendingProduct, subscription, purchases, expected] of rows) {
    const verified = vm.runInNewContext(body + '\n;verified', {
      pendingProduct, subscription, purchases, ownedPurchases, courseForProduct,
      isRecurringProduct, checkoutEntitlementConfirmed, hasActiveSubscription: () => true,
    });
    assert.equal(verified, expected, JSON.stringify({ pendingProduct, subscription, purchases }));
  }
});
