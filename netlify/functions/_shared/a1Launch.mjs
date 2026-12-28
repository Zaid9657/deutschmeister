import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { A11_PARTNER_CHECKOUT, A1_LAUNCH_PRODUCTS, CURRENCY, LAUNCH_ENDS_AT, LEVEL_COURSES, isLaunchActive, launchPrice } from './pricing.mjs';
import { fullCourseReason } from './lib/levelEntitlement.js';
import { courseAccessUntil, reconcileUserEntitlement } from './subscriptionEntitlement.mjs';

const STORE = '309512';
const END = Date.parse(LAUNCH_ENDS_AT) + 1000;
const LIFETIME = 20 * 60 * 1000;
const CREDIT = launchPrice('a1.1');
const emailOf = value => String(value || '').trim().toLowerCase();
const minor = price => Math.round(price * 100);
const uuid = value => typeof value === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(value);
const id = value => /^[1-9]\d*$/.test(String(value)) && Number.isSafeInteger(Number(value));
const product = kind => kind === 'pair' ? A1_LAUNCH_PRODUCTS.a1_launch_pair
  : kind === 'upgrade' ? A1_LAUNCH_PRODUCTS.a1_launch_upgrade : null;

export function launchConfig(env = process.env) {
  const variant = env.LEMONSQUEEZY_A1_LAUNCH_PAIR_VARIANT_ID?.trim();
  const apiKey = env.LEMONSQUEEZY_API_KEY?.trim();
  const secret = env.LEMONSQUEEZY_WEBHOOK_SECRET;
  const sourceVariant = env.LEMONSQUEEZY_COURSE_A1_1_VARIANT_ID?.trim();
  const collision = Object.entries(env).some(([key, value]) => key !== 'LEMONSQUEEZY_A1_LAUNCH_PAIR_VARIANT_ID'
    && /^LEMONSQUEEZY_.*_VARIANT_ID$/.test(key) && value.trim() === variant)
    || String(A11_PARTNER_CHECKOUT.variant) === variant
    || Object.values(LEVEL_COURSES).some(item => String(item.checkoutVariant) === variant)
    || (env.LEMONSQUEEZY_PRO_VARIANT_IDS || '').split(',').some(value => value.trim() === variant);
  if (!id(variant) || !id(sourceVariant) || collision || !apiKey || !secret?.trim()
    || (env.LEMONSQUEEZY_STORE_ID && env.LEMONSQUEEZY_STORE_ID !== STORE)) return null;
  // The provider signature covers the webhook, not the buyer-editable fields.
  const signingKey = createHmac('sha256', secret).update('deutschmeister/a1-checkout/v1').digest();
  return { variant, sourceVariant, apiKey, signingKey };
}

export function isLaunchOrder(data, meta, env = process.env) {
  const variant = env.LEMONSQUEEZY_A1_LAUNCH_PAIR_VARIANT_ID?.trim();
  return meta?.custom_data?.dm_a1 != null || Boolean(variant && String(data?.attributes?.first_order_item?.variant_id) === variant);
}

// A hosted checkout can use a different receipt address. Bind the actual
// entitlement to the authenticated account, never to editable billing data.
function stamp(config, userId, body, amount) {
  return createHmac('sha256', config.signingKey).update(JSON.stringify([
    STORE, config.variant, CURRENCY, amount, userId, body,
  ])).digest('hex');
}

async function provider(config, resource, payload) {
  const mime = 'application/vnd.api+json';
  const response = await fetch('https://api.lemonsqueezy.com/v1/' + resource, {
    method: payload ? 'POST' : 'GET', redirect: 'error', signal: AbortSignal.timeout(4500),
    headers: { Accept: mime, 'Content-Type': mime, Authorization: 'Bearer ' + config.apiKey },
    ...(payload ? { body: JSON.stringify(payload) } : {}),
  });
  if (!response.ok) throw new Error('Order verification unavailable');
  return (await response.json()).data;
}

// The original launch discount is legitimate on A1.1. On the two launch
// orders themselves no discount, partial refund or extra quantity may apply.
function paid(order, orderId, variant, email, amount, source = false) {
  const a = order?.attributes;
  const item = a?.first_order_item;
  return order?.type === 'orders' && id(orderId) && String(order.id) === orderId
    && String(a?.store_id) === STORE && a.test_mode === false && a.status === 'paid' && a.refunded === false
    && !a.refunded_at && (a.refunded_amount ?? 0) === 0 && a.currency === CURRENCY && a.total === amount
    && email && emailOf(a.user_email) === email && Number.isFinite(Date.parse(a.created_at))
    && String(item?.order_id) === orderId && String(item.variant_id) === variant && item.test_mode === false
    // Gross total is authoritative with tax-inclusive pricing. Item price
    // and subtotal are not reliable substitutes for the captured amount.
    && (item.quantity ?? 1) === 1 && (source || a.discount_total === 0);
}

async function checked(read) {
  const { data, error } = await read;
  if (error) throw new Error('Account verification unavailable');
  return data;
}

async function verifiedEmail(db, userId) {
  const { user } = await checked(db.auth.admin.getUserById(userId));
  if (user?.id !== userId || !user.email_confirmed_at || !user.email) throw new Error('Account not confirmed');
  return emailOf(user.email);
}

// Only provider fields count. In particular custom_data is buyer-controlled.
export function isTestOrder(data, meta) {
  return meta?.test_mode === true || data?.attributes?.test_mode === true
    || data?.attributes?.first_order_item?.test_mode === true;
}

// Old logs can mix signed test and live refunds under one order ID. Inspect
// every matching refund without changing the audit trail. Missing flags on
// historical events do not invalidate refund evidence. If a PostgREST row
// limit hides any evidence, fail closed instead of granting a refunded order.
export async function hasLiveOrderRefund(db, orderId) {
  const { data: rows, count, error } = await db.from('webhook_logs')
    .select('id,payload', { count: 'exact' }).eq('event_type', 'order_refunded')
    .eq('payload->data->>id', orderId);
  if (error || !Array.isArray(rows)) throw new Error('Order refund log lookup failed');
  if (rows.some(row => !isTestOrder(row.payload?.data, row.payload?.meta))) return true;
  if ((rows.length || count != null) && count !== rows.length) throw new Error('Incomplete refund log lookup');
  return false;
}

async function verifiedSource(db, config, email, row, userId) {
  const orderId = row?.lemonsqueezy_order_id;
  if (!id(orderId) || row.user_id !== userId || row.product_key !== 'course_a1_1'
    || row.status !== 'active' || Number(row.price_paid) !== CREDIT || await hasLiveOrderRefund(db, orderId)) return false;
  const order = await provider(config, 'orders/' + orderId);
  const verifiedVariant = String(order?.attributes?.first_order_item?.variant_id);
  if (verifiedVariant !== config.sourceVariant && verifiedVariant !== String(A11_PARTNER_CHECKOUT.variant)) return false;
  return paid(order, orderId, verifiedVariant, email, minor(CREDIT), true);
}

export async function a1Quote(db, config, userId, sessionId, now = Date.now()) {
  if (!isLaunchActive(now)) return { available: false, reason: 'expired' };
  if (!config || !uuid(userId) || !uuid(sessionId)) return { available: false, reason: 'unavailable' };
  const [email, seat, profile, subscription, purchases] = await Promise.all([
    verifiedEmail(db, userId),
    checked(db.rpc('dm_a1_seat', { actor: userId })),
    checked(db.from('profiles').select('created_at,subscription_tier').eq('id', userId).maybeSingle()),
    checked(db.from('subscriptions').select('*').eq('user_id', userId).maybeSingle()),
    checked(db.from('purchases').select('user_id,product_key,status,price_paid,lemonsqueezy_order_id,access_until,created_at,a1_checkout_nonce')
      .eq('user_id', userId).eq('status', 'active')),
  ]);
  if (typeof seat !== 'boolean' || !Number.isFinite(Date.parse(profile?.created_at)) || !Array.isArray(purchases)) {
    throw new Error('Account verification unavailable');
  }
  const account = { profile, subscription, purchases };
  if (seat || fullCourseReason(account, 'a1.2', now)) return { available: false, reason: 'owned' };
  const kind = fullCourseReason(account, 'a1.1', now) ? 'upgrade' : 'pair';
  const source = purchases.find(row => row.product_key === 'course_a1_1' && Number(row.price_paid) === CREDIT && id(row.lemonsqueezy_order_id));
  if (kind === 'upgrade' && !await verifiedSource(db, config, email, source, userId)) {
    return { available: false, reason: 'ineligible' };
  }
  const item = product(kind);
  return {
    available: true, kind, productKey: item.key, price: item.price, amountMinor: minor(item.price),
    currency: CURRENCY, expiresAt: new Date(END).toISOString(),
    // Private fields are only used to assemble a new checkout. Never return them to the client.
    private: { email, userId, original: kind === 'upgrade' ? source.lemonsqueezy_order_id : '0' },
  };
}

export async function createA1Checkout(config, quote, locale, now = Date.now()) {
  const { email, userId, original } = quote.private;
  const { amountMinor, kind } = quote;
  const issued = Math.floor(now / 1000) * 1000;
  const expires = Math.min(issued + LIFETIME, END);
  if (expires <= now) throw new Error('Launch ended');
  const body = [kind, original, issued, expires, randomUUID()].join('.');
  const proof = body + '.' + stamp(config, userId, body, amountMinor);
  const attributes = {
    ...(kind === 'upgrade' ? { custom_price: amountMinor } : {}),
    product_options: {
      enabled_variants: [Number(config.variant)],
      redirect_url: 'https://deutsch-meister.de/subscription/success' + (locale === 'ar' ? '?ui=ar' : ''),
    },
    checkout_options: { discount: false },
    checkout_data: { email, custom: { user_id: userId, dm_a1: proof } },
    expires_at: new Date(expires).toISOString(), preview: true, test_mode: false,
  };
  const checkout = await provider(config, 'checkouts', { data: {
    type: 'checkouts', attributes, relationships: {
      store: { data: { type: 'stores', id: STORE } },
      variant: { data: { type: 'variants', id: config.variant } },
    },
  } });
  const a = checkout?.attributes;
  const url = new URL(a?.url);
  if (checkout.type !== 'checkouts' || !uuid(checkout.id) || a.test_mode !== false
    || String(a.store_id) !== STORE || String(a.variant_id) !== config.variant
    || a.checkout_options?.discount !== false || a.preview?.currency !== CURRENCY
    || a.preview.total !== amountMinor || a.preview.discount_total !== 0 || Date.parse(a.expires_at) !== expires || expires <= Date.now()
    || (kind === 'upgrade' && a.custom_price !== amountMinor)
    || url.origin !== 'https://deutsch-meister.lemonsqueezy.com' || url.pathname !== '/checkout/custom/' + checkout.id
    || !url.searchParams.get('signature') || Number(url.searchParams.get('expires')) !== expires / 1000) {
    throw new Error('Unexpected checkout response');
  }
  return { url: a.url, expiresAt: a.expires_at };
}

// Use the order's creation time, not the webhook arrival time: a delayed
// delivery of a purchase within the offer must still be fulfilled.
function launchOrder(data, meta, config, now) {
  const { dm_a1: proof, user_id: userId, coupon } = meta?.custom_data || {};
  const orderId = String(data?.id || '');
  const a = data?.attributes;
  const email = emailOf(a?.user_email);
  if (!config || !uuid(userId) || typeof proof !== 'string' || proof.length > 200 || coupon || meta?.test_mode === true) return null;
  const parts = proof.split('.');
  const [kind, original, issued, expiry, nonce, signature] = parts;
  const item = product(kind);
  const created = Date.parse(a?.created_at);
  if (!item || parts.length !== 6 || !uuid(nonce) || !/^[a-f0-9]{64}$/.test(signature)
    || !/^\d{13}$/.test(issued) || !/^\d{13}$/.test(expiry)
    || Number(expiry) !== Math.min(Number(issued) + LIFETIME, END)
    || created < Number(issued) || created >= Number(expiry) || created > now + 30000
    || (kind === 'upgrade' ? !id(original) || original === orderId : original !== '0')
    || !paid(data, orderId, config.variant, email, minor(item.price))) return null;
  const expected = stamp(config, userId, parts.slice(0, -1).join('.'), minor(item.price));
  if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  return { item, userId, email, orderId, nonce, original: original === '0' ? null : original };
}

export async function fulfilA1Order(db, data, meta, now = Date.now()) {
  const config = launchConfig();
  const attributes = data?.attributes;
  if (meta?.test_mode === true || attributes?.test_mode === true || attributes?.refunded === true
    || ['failed', 'refunded', 'partial_refund', 'fraudulent'].includes(attributes?.status)) return;
  const verified = launchOrder(data, meta, config, now);
  if (!verified) throw new Error('Unverified A1 launch order, review required');
  const { item, userId, email, orderId, nonce, original } = verified;
  const purchase = key => checked(db.from('purchases').select('*').eq('lemonsqueezy_order_id', key).maybeSingle());
  const prior = await purchase(orderId);
  if (prior?.status === 'refunded' || await hasLiveOrderRefund(db, orderId)) return;
  if (prior) {
    if (prior.user_id !== userId || prior.product_key !== item.key || prior.a1_checkout_nonce !== nonce
      || prior.a1_source_order_id !== original || prior.status !== 'active') throw new Error('A1 launch order conflict');
    // A previous attempt can have inserted the purchase and failed during
    // reconciliation. Resume only that step, without restarting the AI window.
    await reconcileUserEntitlement(db, userId, now);
    return;
  }
  const [owner, snapshot, source, seat] = await Promise.all([
    verifiedEmail(db, userId), provider(config, 'orders/' + orderId), original ? purchase(original) : null,
    checked(db.rpc('dm_a1_seat', { actor: userId })),
  ]);
  if (seat !== false || !paid(snapshot, orderId, config.variant, email, minor(item.price))
    || Date.parse(snapshot.attributes.created_at) !== Date.parse(attributes.created_at)) {
    throw new Error('A1 launch payment verification failed');
  }
  if (original && !await verifiedSource(db, config, owner, source, userId)) {
    throw new Error('A1.1 payment credit verification failed');
  }
  // The unique nonce protects against a second order replaying the same
  // checkout. The database checks active ownership again in the INSERT.
  const { error } = await db.from('purchases').insert({
    user_id: userId, product_key: item.key, lemonsqueezy_order_id: orderId,
    a1_checkout_nonce: nonce, a1_source_order_id: original,
    price_paid: item.price, status: 'active', created_at: new Date(attributes.created_at).toISOString(),
    // A zero-day upgrade is closed at its purchase timestamp. NULL means a
    // legacy window still needs recovery and would incorrectly add 90 days.
    access_until: courseAccessUntil(null, attributes, item.proDays, now),
    updated_at: new Date(now).toISOString(),
  });
  if (error) throw new Error('A1 launch order not recorded, review required');
  await reconcileUserEntitlement(db, userId, now);
}

// Called only after provider signature verification. The database atomically
// records even a refund that arrives before order_created. A retry reconciles
// the same user again if the first profile write failed.
export async function refundA1Order(db, data, meta, now = Date.now()) {
  const a = data?.attributes;
  const orderId = String(data?.id || '');
  if (isTestOrder(data, meta)) return;
  if (!id(orderId) || data?.type !== 'orders' || String(a?.store_id) !== STORE || a.test_mode !== false
    || !['refunded', 'partial_refund'].includes(a.status) || String(a.first_order_item?.order_id) !== orderId
    || String(a.first_order_item.variant_id) !== process.env.LEMONSQUEEZY_A1_LAUNCH_PAIR_VARIANT_ID?.trim()) {
    throw new Error('Unverified A1 refund, review required');
  }
  const buyer = await checked(db.rpc('dm_a1_refund', { order_key: orderId }));
  if (buyer) await reconcileUserEntitlement(db, buyer, now);
}
