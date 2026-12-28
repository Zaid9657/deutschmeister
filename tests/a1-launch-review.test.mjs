import { test } from 'node:test';
import assert from 'node:assert/strict';
import { A1_LAUNCH_PRODUCTS, LAUNCH_ENDS_AT, isProductOnSale } from '../src/data/pricing.js';
import { a1Offer, a1Terms } from '../src/lib/a1Offer.js';
import { safeConfirmationDestination } from '../src/lib/confirmationContinuity.js';
import { buyIntentFromSearch } from '../src/lib/buyIntent.js';
import { purchaseStory } from '../src/lib/purchaseStory.js';
import { recordFollowupIntent } from '../src/lib/followup.js';

const end = Date.parse(LAUNCH_ENDS_AT) + 1000;
const clock = t => t.mock.method(Date, 'now', () => end - 120000);
const client = id => ({ auth: { getSession: async () => ({ data: { session: id ? { user: { id }, access_token: 'fixture' } : null } }) } });
const signed = client('A');
function response(kind = 'pair', changes = {}) {
  const product = A1_LAUNCH_PRODUCTS['a1_launch_' + kind];
  return { available: true, kind, productKey: product.key, price: product.price, amountMinor: product.price * 100,
    currency: 'EUR', expiresAt: new Date(end).toISOString(), ...changes };
}
const link = 'https://deutsch-meister.lemonsqueezy.com/checkout/custom/12345678-0000-4000-8000-000000000001?expires=' + end / 1000 + '&signature=fixture';

test('a guest can request review only, no generic launch checkout or forced credit', async t => {
  clock(t);
  const request = t.mock.method(globalThis, 'fetch', async (path, opts) => {
    assert.equal(path, '/.netlify/functions/a1-checkout');
    assert.equal(opts.credentials, 'omit');
    assert.equal(opts.headers, undefined);
    assert.equal(opts.body, undefined);
    return Response.json({ available: true });
  });
  assert.equal((await a1Offer(null, 'ar', { allowGuest: true })).guest, true);
  assert.equal((await a1Offer(null, 'ar', { checkout: 'pair', allowGuest: true })).available, false);
  assert.equal(request.mock.callCount(), 1);
  assert.equal(buyIntentFromSearch('?buy=a1_launch_pair'), 'a1_launch_pair');
  assert.equal(buyIntentFromSearch('?buy=a1_launch_upgrade'), null);
  assert.equal(buyIntentFromSearch('?buy=a1_launch_pair&buy=course_a1_1'), null);
  assert.equal(safeConfirmationDestination('/subscription?buy=a1_launch_pair', true), '/subscription?buy=a1_launch_pair');
  assert.equal(safeConfirmationDestination('/subscription?buy=a1_launch_upgrade', true), null);
  assert.equal(isProductOnSale('a1_launch_pair'), false);
  assert.equal(isProductOnSale('a1_launch_upgrade'), false);
  assert.equal(purchaseStory('a1_launch_pair').priceLine, '€60.00');
  assert.equal(purchaseStory('a1_launch_pair', end), null);
  assert.equal(purchaseStory('a1_launch_upgrade'), null);
  const amounts = a1Terms('en');
  assert.deepEqual([amounts.pair, amounts.saving, amounts.separate, amounts.credit, amounts.upgrade, amounts.days], ['€60.00','€10.00','€70.00','€20.00','€40.00',90]);
  assert.match(a1Terms('ar').date, /31.*2027/);
  assert.equal(a1Terms('de').upgrade, '40,00 €');
});

test('a quote never opens a payment, the explicit second request checks session, total, product, origin and deadline', async t => {
  clock(t);
  let result = response('upgrade', { url: link });
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (_, opts) => {
    assert.equal(opts.credentials, 'omit');
    assert.equal(opts.headers.Authorization, 'Bearer fixture');
    assert.equal(opts.redirect, 'error');
    calls.push(JSON.parse(opts.body));
    return Response.json(result);
  });
  const quote = await a1Offer(signed, 'ar', { userId: 'A' });
  assert.equal(quote.url, undefined);
  assert.equal(quote.kind, 'upgrade');
  const pay = () => a1Offer(signed, 'ar', { userId: 'A', checkout: 'upgrade' });
  assert.equal((await pay()).url, link);
  assert.deepEqual(calls, [{ action: 'quote', locale: 'ar' }, { action: 'checkout', kind: 'upgrade', locale: 'ar' }]);
  for (const changes of [{ url: link.replace('.com/', '.com.invalid/') }, { url: link.split('?')[0] },
    { url: link.replace('/custom/', '/buy/') }, { currency: 'USD' }, { amountMinor: 6000 }, { price: 60 },
    { productKey: 'course_a1_2' }, { expiresAt: new Date(end + 1).toISOString() }, { expiresAt: '2021-01-01' }, response('pair')]) {
    result = response('upgrade', { url: link, ...changes });
    assert.equal((await pay()).available, false);
  }
  result = response('upgrade', { url: link });
  let first = true;
  const changed = { auth: { getSession: () => { const id = first ? 'A' : 'B'; first = false; return client(id).auth.getSession(); } } };
  assert.equal((await a1Offer(changed, 'ar', { userId: 'A', checkout: 'upgrade' })).available, false);
  const before = calls.length;
  assert.equal(await recordFollowupIntent(client('B'), 'checkout', 'a1.2', 'A'), false);
  assert.equal(calls.length, before);
});

test('after the final Berlin second neither entry nor session attempts a checkout', async t => {
  t.mock.method(Date, 'now', () => end);
  t.mock.method(globalThis, 'fetch', () => assert.fail('expired'));
  assert.equal(buyIntentFromSearch('?buy=a1_launch_pair'), null);
  assert.equal((await a1Offer(signed, 'en', { userId: 'A', checkout: 'pair' })).reason, 'expired');
});
