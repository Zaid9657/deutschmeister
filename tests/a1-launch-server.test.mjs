import { test, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { A1_LAUNCH_PRODUCTS, COURSE_PRO_DAYS, LAUNCH_ENDS_AT, levelsForProduct, ownsProduct } from '../src/data/pricing.js';
import { checkoutEntitlementConfirmed, checkoutProductKey } from '../src/lib/checkoutAccess.js';
import { fullCourseReason } from '../src/lib/levelEntitlement.js';

// Local, synthetic provider and PostgREST. Both actual handlers run, including
// JWT validation, request signing, webhook verification and reconciliation.
const env = {
  SUPABASE_URL: 'http://a1.stub', SUPABASE_SERVICE_ROLE_KEY: 'synthetic-service',
  LEMONSQUEEZY_WEBHOOK_SECRET: 'synthetic-webhook-secret', LEMONSQUEEZY_API_KEY: 'synthetic-api',
  LEMONSQUEEZY_A1_LAUNCH_PAIR_VARIANT_ID: '8700001', LEMONSQUEEZY_COURSE_A1_1_VARIANT_ID: '2390323',
};
Object.assign(process.env, env);
const buyer = '00000000-0000-4000-8000-000000000001';
const session = '00000000-0000-4000-8000-000000000002';
const email = 'learner@example.test';
const token = 'Bearer x.' + Buffer.from(JSON.stringify({ session_id: session })).toString('base64url') + '.x';
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const RealDate = Date;
const realFetch = globalThis.fetch;
let now, tables, orders, submitted, seat, badPreview;
globalThis.Date = class extends RealDate {
  constructor(...args) { super(...(args.length ? args : [now])); }
  static now() { return now; }
};

globalThis.fetch = async (url, init = {}) => {
  const u = new URL(String(url));
  const body = init.body && JSON.parse(init.body);
  const headers = new Headers(init.headers);
  if (u.hostname === 'api.lemonsqueezy.com') {
    assert.equal(headers.get('Authorization'), 'Bearer ' + env.LEMONSQUEEZY_API_KEY);
    if (u.pathname.startsWith('/v1/orders/')) return json({ data: orders.get(u.pathname.split('/').pop()) });
    assert.equal(u.pathname, '/v1/checkouts');
    submitted = body.data;
    const a = submitted.attributes;
    const id = '12345678-1000-4000-8000-000000000001';
    const expires = Date.parse(a.expires_at) / 1000;
    return json({ data: { id, type: 'checkouts', attributes: {
      ...a, store_id: 309512, variant_id: 8700001,
      url: 'https://deutsch-meister.lemonsqueezy.com/checkout/custom/' + id + '?expires=' + expires + '&signature=synthetic',
      preview: { total: badPreview ? 1 : a.custom_price || 6000, currency: 'EUR', discount_total: 0 },
    } } });
  }
  assert.equal(u.hostname, 'a1.stub');
  if (u.pathname === '/auth/v1/user') return json({ id: buyer, email });
  if (u.pathname === '/auth/v1/admin/users/' + buyer) return json({ id: buyer, email, email_confirmed_at: '2026-12-01T10:00:00Z' });
  if (u.pathname === '/rest/v1/rpc/dm_a1_seat') {
    assert.deepEqual(body, { actor: buyer });
    return json(seat);
  }
  if (u.pathname === '/rest/v1/rpc/dm_a1_refund') {
    const row = tables.purchases.find(r => r.lemonsqueezy_order_id === body.order_key && r.product_key.startsWith('a1_launch_'));
    if (row) row.status = 'refunded';
    return json(row?.user_id || null);
  }
  const table = u.pathname.split('/').pop();
  const rows = tables[table];
  assert.ok(rows, 'unexpected table ' + table);
  const match = row => [...u.searchParams].every(([key, filter]) => {
    if (['order', 'select', 'limit', 'on_conflict', 'or'].includes(key)) return true;
    const value = key.split(/->>?/).reduce((target, field) => target?.[field], row);
    return filter === 'eq.' + value;
  });
  const method = init.method || 'GET';
  if (method === 'GET') {
    const matches = rows.filter(match);
    const response = json(matches);
    if (headers.get('prefer')?.includes('count=exact')) {
      response.headers.set('content-range', `${matches.length ? '0-' + (matches.length - 1) : '*'}/${matches.length}`);
    }
    return response;
  }
  if (method === 'POST' && table === 'purchases' && rows.some(r => r.a1_checkout_nonce === body.a1_checkout_nonce
      || (r.status === 'active' && r.product_key.startsWith('a1_launch_')))) {
    return json({ code: '23505', message: 'duplicate' }, 409);
  }
  const key = u.searchParams.get('on_conflict');
  const changed = method === 'PATCH' ? rows.filter(match) : key ? rows.filter(row => row[key] === body[key]) : [];
  changed.forEach(row => Object.assign(row, body));
  if (!changed.length && method === 'POST') { rows.push(body); changed.push(body); }
  return headers.get('prefer')?.includes('return=representation') ? json(changed) : new Response(null, { status: 204 });
};

const { handler: checkout } = await import('../netlify/functions/a1-checkout.mjs');
const { handler: webhook } = await import('../netlify/functions/lemonsqueezy-webhook.mjs');
beforeEach(() => {
  Object.assign(process.env, env);
  now = Date.parse('2026-12-28T15:00:00Z');
  tables = { profiles: [{ id: buyer, created_at: '2026-12-01T10:00:00Z' }], subscriptions: [], purchases: [], webhook_logs: [] };
  orders = new Map();
  submitted = null;
  seat = badPreview = false;
});
after(() => { globalThis.Date = RealDate; globalThis.fetch = realFetch; });

async function request(action = 'quote', kind = 'pair', extra = {}, headers = {}) {
  const response = await checkout({
    httpMethod: 'POST', headers: { authorization: token, origin: 'https://deutsch-meister.de', 'content-type': 'application/json', ...headers },
    body: JSON.stringify({ action, kind, locale: 'ar', ...extra }),
  });
  return { status: response.statusCode, ...JSON.parse(response.body) };
}
function order(number = 201, total = 6000, variant = 8700001) {
  const data = {
    type: 'orders', id: String(number), attributes: {
      user_email: email, store_id: 309512, currency: 'EUR', total, status: 'paid',
      test_mode: false, refunded: false, refunded_amount: 0, discount_total: 0, created_at: new Date().toISOString(),
      first_order_item: { order_id: number, price: total, variant_id: variant, test_mode: false },
    },
  };
  orders.set(data.id, structuredClone(data));
  return data;
}
function originalOrder() {
  const row = { user_id: buyer, product_key: 'course_a1_1', lemonsqueezy_order_id: '101', price_paid: 20,
    status: 'active', created_at: '2026-12-02T00:00:00Z', access_until: '2027-03-02T00:00:00Z' };
  tables.purchases.push(row);
  order(101, 2000, 2390323);
  const original = orders.get('101').attributes;
  original.discount_total = 8000;
  original.first_order_item.price = 10000;
  original.created_at = row.created_at;
  return row;
}
async function deliver(data, event = 'order_created', custom = submitted?.attributes.checkout_data.custom, meta = {}) {
  if (event === 'order_refunded') data = { ...data, attributes: { ...data.attributes, status: 'refunded', refunded: true } };
  const body = JSON.stringify({ data, meta: { event_name: event, custom_data: custom, ...meta } });
  const signature = createHmac('sha256', env.LEMONSQUEEZY_WEBHOOK_SECRET).update(body).digest('hex');
  return (await webhook({ httpMethod: 'POST', headers: { 'x-signature': signature }, body })).statusCode;
}

test('public GET returns a single non-cacheable flag without identity or configuration details', async () => {
  const read = async () => {
    const result = await checkout({ httpMethod: 'GET' });
    assert.equal(result.statusCode, 200);
    assert.match(result.headers['Cache-Control'], /no-store/);
    return JSON.parse(result.body);
  };
  assert.deepEqual(await read(), { available: true });
  for (const name of Object.keys(env).filter(key => key.startsWith('LEMONSQUEEZY_'))) {
    delete process.env[name];
    assert.deepEqual(await read(), { available: false });
    process.env[name] = env[name];
  }
  now = Date.parse(LAUNCH_ENDS_AT) + 1000;
  assert.deepEqual(await read(), { available: false });
  assert.equal((await checkout({ httpMethod: 'POST' })).statusCode, 403);
  assert.equal((await checkout({ httpMethod: 'GET', headers: { origin: 'https://example.test' } })).statusCode, 403);
  assert.equal(submitted, null);
});

test('checkout refuses unverified or client-selected identities, injected fields, absent config, stale offers and seats', async () => {
  assert.equal((await request('checkout', 'pair', {}, { authorization: '' })).status, 401);
  assert.equal((await request('checkout', 'pair', {}, { origin: 'https://example.test' })).status, 403);
  for (const extra of [{ user_id: buyer }, { coupon: 'ANY' }, { price: 4 }, { custom_price: 4000 }]) {
    assert.equal((await request('checkout', 'pair', extra)).status, 400);
  }
  assert.equal((await request('checkout', 'upgrade')).status, 409);
  seat = true;
  assert.equal((await request()).reason, 'owned');
  seat = null;
  assert.equal((await request()).status, 503);
  seat = false;
  delete process.env.LEMONSQUEEZY_API_KEY;
  assert.equal((await request()).available, false);
  Object.assign(process.env, env);
  now = Date.parse(LAUNCH_ENDS_AT) + 1000;
  assert.equal((await request()).reason, 'expired');
  assert.equal(submitted, null);
});

test('a seat assigned between checkout and delivery prevents the grant; unknown seat status also fails closed', async () => {
  assert.equal((await request('checkout')).status, 200);
  const event = order();
  for (const result of [true, null]) {
    seat = result;
    assert.equal(await deliver(event), 500);
    assert.equal(tables.purchases.length, 0);
  }
});

test('pair signs provider checkout, provisions both levels and only one original AI window, and respects refunds', async () => {
  const quote = await request();
  assert.equal(quote.productKey, 'a1_launch_pair');
  assert.equal(quote.amountMinor, 6000);
  assert.equal(quote.private, undefined);
  assert.equal(submitted, null);
  assert.equal((await request('checkout')).status, 200);
  assert.equal(submitted.attributes.custom_price, undefined);
  assert.equal(submitted.attributes.checkout_options.discount, false);
  assert.deepEqual(submitted.attributes.product_options.enabled_variants, [8700001]);
  const event = order();
  assert.equal(await deliver(event), 200);
  const [row] = tables.purchases;
  assert.equal(row.product_key, 'a1_launch_pair');
  assert.equal(Date.parse(row.access_until) - now, COURSE_PRO_DAYS * 86400000);
  now += 45 * 86400000;
  assert.equal(await deliver(event), 200);
  assert.equal(tables.purchases.length, 1);
  assert.equal(Date.parse(row.access_until) - Date.parse(row.created_at), 90 * 86400000);
  for (const level of ['a1.1', 'a1.2']) assert.equal(fullCourseReason({ purchases: [row] }, level, now + 365 * 86400000), 'owned');
  assert.equal(await deliver(event, 'order_refunded'), 200);
  assert.equal(row.status, 'refunded');
  assert.equal(await deliver(event), 200);
  assert.equal(row.status, 'refunded');
});

test('only an eligible A1.1 order from the dedicated partner product can also earn the original credit', async () => {
  originalOrder();
  const original = orders.get('101').attributes;
  original.first_order_item.variant_id = 2088893;
  assert.equal((await request()).available, false);
  original.first_order_item.variant_id = 2399561;
  assert.equal((await request()).kind, 'upgrade');
  assert.equal((await request('checkout', 'upgrade')).status, 200);
  assert.equal(submitted.attributes.custom_price, 4000);
  assert.equal(await deliver(order(201, 4000)), 200);
  assert.equal(tables.purchases[1].a1_source_order_id, '101');
  assert.equal(tables.purchases[1].access_until, tables.purchases[1].created_at);
});

test('verified A1.1 owner receives only the balance and no new AI days; refund of upgrade leaves A1.1 intact', async () => {
  const source = originalOrder();
  const before = structuredClone(source);
  assert.equal((await request()).kind, 'upgrade');
  assert.equal((await request('checkout', 'pair')).status, 409);
  assert.equal((await request('checkout', 'upgrade')).status, 200);
  assert.equal(submitted.attributes.custom_price, 4000);
  const event = order(201, 4000);
  assert.equal(await deliver(event), 200);
  const upgrade = tables.purchases[1];
  assert.equal(upgrade.product_key, 'a1_launch_upgrade');
  assert.equal(upgrade.a1_source_order_id, '101');
  assert.equal(upgrade.access_until, upgrade.created_at);
  assert.equal(tables.subscriptions[0].subscription_end, source.access_until);
  assert.equal((await request()).reason, 'owned');
  assert.equal(await deliver(event, 'order_refunded'), 200);
  assert.deepEqual(tables.purchases[0], before);
  assert.equal(upgrade.status, 'refunded');
  assert.equal(ownsProduct('course_a1_2', tables.purchases), false);
});

test('a different receipt address and split VAT cannot retarget or block a correctly charged checkout', async () => {
  assert.equal((await request('checkout')).status, 200);
  const data = order();
  Object.assign(data.attributes, { tax_inclusive: true, subtotal: 5042, tax: 958, user_email: 'invoice@example.test' });
  data.attributes.first_order_item.price = 5042;
  orders.set(data.id, structuredClone(data));
  assert.equal(await deliver(data), 200);
  assert.equal(tables.purchases[0].user_id, buyer);
  assert.equal(tables.purchases[0].price_paid, 60);
});

test('credit cannot come from an incorrect, refunded or test order, even after issuance', async () => {
  const row = originalOrder();
  const original = orders.get('101');
  for (const patch of [{ status: 'partial_refund' }, { refunded_amount: 1 }, { test_mode: true }, { total: 1999 }, { user_email: 'other@example.test' }]) {
    orders.set('101', { ...original, attributes: { ...original.attributes, ...patch } });
    assert.equal((await request()).reason, 'ineligible');
  }
  orders.set('101', original);
  assert.equal((await request('checkout', 'upgrade')).status, 200);
  row.status = 'refunded';
  assert.equal(await deliver(order(201, 4000)), 500);
  assert.equal(tables.purchases.length, 1);
});

test('a later A1.1 refund revokes its AI days but preserves the independently paid A1.2 upgrade', async () => {
  const source = originalOrder();
  await request('checkout', 'upgrade');
  assert.equal(await deliver(order(209, 4000)), 200);
  assert.equal(await deliver(orders.get('101'), 'order_refunded', { user_id: buyer }), 200);
  assert.equal(source.status, 'refunded');
  assert.equal(tables.purchases[1].status, 'active');
  assert.equal(ownsProduct('course_a1_1', tables.purchases), false);
  assert.equal(ownsProduct('course_a1_2', tables.purchases), true);
  assert.equal(tables.subscriptions[0].status, 'expired');
});

test('a refund-first delivery is recorded and defeats a late paid callback', async () => {
  await request('checkout');
  const valid = order();
  assert.equal(await deliver(valid, 'order_refunded'), 200);
  assert.equal(await deliver(valid), 200);
  assert.equal(tables.purchases.length, 0);
  assert.ok(tables.webhook_logs.every(r => !r.payload.meta.custom_data.dm_a1));
});

test('a test-mode refund is never evidence against a real order and cannot revoke its access', async () => {
  await request('checkout');
  const valid = order();
  assert.equal(await deliver(valid, 'order_refunded', undefined, { test_mode: true }), 200);
  assert.equal(await deliver(valid), 200);
  assert.equal(await deliver(valid, 'order_refunded', undefined, { test_mode: true }), 200);
  assert.equal(tables.purchases[0].status, 'active');
});

test('the checkout ends at Berlin midnight; a timely payment survives late delivery', async () => {
  now = Date.parse(LAUNCH_ENDS_AT) - 60000;
  const response = await request('checkout');
  assert.equal(Date.parse(response.expiresAt), Date.parse(LAUNCH_ENDS_AT) + 1000);
  now = Date.parse(LAUNCH_ENDS_AT) + 999;
  const timely = order();
  now += 1;
  assert.equal((await request()).available, false);
  assert.equal(await deliver(order(202)), 500);
  assert.equal(await deliver(timely), 200);
  assert.equal(tables.purchases[0].lemonsqueezy_order_id, timely.id);
});

test('forged custom fields, mismatched totals, test and discount orders, expiry and replay never result in a new grant', async () => {
  badPreview = true;
  assert.equal((await request('checkout')).status, 503);
  badPreview = false;
  assert.equal((await request('checkout')).status, 200);
  const custom = submitted.attributes.checkout_data.custom;
  for (const patch of [{ user_id: session }, { dm_a1: custom.dm_a1 + 'a' }, { dm_a1: undefined }, { coupon: 'CODE' }]) {
    assert.equal(await deliver(order(), 'order_created', { ...custom, ...patch }), 500);
  }
  for (const patch of [{ store_id: 123 }, { currency: 'USD' }, { total: 4000 }, { user_email: 'other@example.test' },
    { test_mode: true }, { refunded_amount: 20 }, { status: 'partial_refund' }, { discount_total: 1 }]) {
    const bad = order();
    Object.assign(bad.attributes, patch);
    await deliver(bad);
  }
  const valid = order();
  const replay = order(202);
  now += 21 * 60000;
  assert.equal(await deliver(order(203)), 500);
  assert.equal(tables.purchases.length, 0);
  assert.equal(await deliver(valid), 200, 'a delayed delivery of a timely order remains valid');
  assert.equal(await deliver(replay), 500);
  assert.equal(tables.purchases.length, 1);
});

test('matching level access alone is not proof of a launch checkout', () => {
  for (const item of Object.values(A1_LAUNCH_PRODUCTS)) {
    assert.equal(checkoutProductKey(item.key), item.key);
    assert.deepEqual(levelsForProduct(item.key), item.levels);
    assert.equal(checkoutEntitlementConfirmed(item.key, { purchases: [{ product_key: 'course_a1', status: 'active' }] }), false);
    assert.equal(checkoutEntitlementConfirmed(item.key, { purchases: [{ product_key: item.key, status: 'active' }] }), true);
  }
});

for (const flag of ['meta', 'order', 'item']) {
  test(`signed ${flag} test refund is isolated both before and after standalone A1.1 and pair delivery`, async () => {
    await request('checkout');
    const valid = order();
    const source = order(101, 2000, 2390323);
    const events = [
      [source, { user_id: buyer }, 'course_a1_1'],
      [valid, submitted.attributes.checkout_data.custom, 'a1_launch_pair'],
    ];
    for (const [data, custom, key] of events) {
      // Reset ownership so each route receives this buyer's first purchase.
      tables.purchases.length = tables.subscriptions.length = 0;
      const testData = structuredClone(data);
      const meta = { test_mode: flag === 'meta' };
      testData.attributes.test_mode = flag === 'order';
      testData.attributes.first_order_item.test_mode = flag === 'item';
      assert.equal(await deliver(testData, 'order_refunded', custom, meta), 200);
      assert.equal(tables.webhook_logs.at(-1).event_type, 'test_order_refunded');
      assert.equal(await deliver(data, 'order_created', custom), 200);
      assert.equal(tables.purchases[0]?.product_key, key);
      const before = structuredClone([tables.purchases, tables.profiles, tables.subscriptions]);
      assert.equal(await deliver(testData, 'order_refunded', custom, meta), 200);
      assert.deepEqual([tables.purchases, tables.profiles, tables.subscriptions], before);
      assert.equal(tables.webhook_logs.at(-1).event_type, 'test_order_refunded');
      assert.equal(await deliver(data, 'order_refunded', { ...custom, test_mode: true }), 200);
      assert.equal(tables.purchases[0].status, 'refunded');
      assert.equal(tables.webhook_logs.at(-1).event_type, 'order_refunded');
    }
    assert.ok(tables.webhook_logs.every(r => !r.payload.meta.custom_data.dm_a1));
  });
}

test('historical test refunds cannot deny quote, original credit or purchase in the handler, genuine refunds still do', async () => {
  originalOrder();
  const logged = (id, flag) => ({ event_type: 'order_refunded', payload: {
    meta: { test_mode: flag === 'meta' },
    data: { id, attributes: { test_mode: flag === 'order', first_order_item: { test_mode: flag === 'item' } } },
  } });
  tables.webhook_logs.push(logged('101', 'meta'), logged('101', 'order'), logged('201', 'item'));
  assert.equal((await request()).kind, 'upgrade');
  tables.webhook_logs.push(logged('101', 'live'));
  assert.equal((await request()).reason, 'ineligible');
  tables.webhook_logs.pop();
  assert.equal((await request('checkout', 'upgrade')).status, 200);
  const event = order(201, 4000);
  tables.webhook_logs.push(logged('201', 'live'));
  assert.equal(await deliver(event), 200);
  assert.equal(tables.purchases.length, 1);
  tables.webhook_logs.splice(3, 1);
  assert.equal(await deliver(event), 200);
  assert.equal(tables.purchases[1]?.product_key, 'a1_launch_upgrade');
});

test('standalone A1.1 with only the item test flag does not create access', async () => {
  const source = order(101, 2000, 2390323);
  source.attributes.first_order_item.test_mode = true;
  assert.equal(await deliver(source, 'order_created', { user_id: buyer }), 200);
  assert.deepEqual(tables.purchases, []);
});
