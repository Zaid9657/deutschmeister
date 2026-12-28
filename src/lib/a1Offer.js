import { A1_LAUNCH_PRODUCTS, LAUNCH_ENDS_AT, isLaunchActive, launchPrice, eur, deEur } from '../data/pricing.js';

const endpoint = '/.netlify/functions/a1-checkout';
const options = { credentials: 'omit', cache: 'no-store', redirect: 'error' };
const pair = A1_LAUNCH_PRODUCTS.a1_launch_pair;
const upgrade = A1_LAUNCH_PRODUCTS.a1_launch_upgrade;
const deadline = Date.parse(LAUNCH_ENDS_AT) + 1000;
const unavailable = { available: false, reason: 'unavailable' };

// Use the same price and time source as delivery. A credit reduces the balance,
// never the comparison price or the original AI window.
export function a1Terms(lang) {
  const local = lang === 'ar' ? 'ar-EG-u-nu-latn' : lang === 'de' ? 'de-DE' : 'en-GB';
  const date = new Intl.DateTimeFormat(local, {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Berlin',
  }).format(new Date(deadline - 1));
  const price = n => lang === 'ar' ? '\u2066' + eur(n) + '\u2069' : lang === 'de' ? deEur(n) : eur(n);
  const separately = launchPrice('a1.1') + launchPrice('a1.2');
  return {
    date, days: pair.proDays, pair: price(pair.price), credit: price(launchPrice('a1.1')),
    upgrade: price(upgrade.price), separate: price(separately), saving: price(separately - pair.price),
  };
}

async function currentSession(client) {
  if (client === null) return null;
  const { data, error } = await client.auth.getSession();
  if (error) throw new Error('Session verification failed');
  return data?.session;
}

// Guest discovery is deliberately unpersonalised. A signed-in buyer always
// receives a fresh quote and must confirm it before any payment page opens.
export async function a1Offer(client, locale, { userId, checkout, allowGuest = false, signal } = {}) {
  if (!isLaunchActive()) return { available: false, reason: 'expired' };
  const session = await currentSession(client);
  if (!session && !userId && !checkout && allowGuest) {
    const response = await fetch(endpoint, { ...options, signal });
    if (!response.ok || (await response.json())?.available !== true || await currentSession(client) || !isLaunchActive()) return unavailable;
    return { available: true, guest: true, kind: 'pair', productKey: pair.key, price: pair.price };
  }
  if (!session?.access_token || !session.user?.id || (userId && userId !== session.user.id)
    || (checkout && (!userId || !['pair', 'upgrade'].includes(checkout)))) return unavailable;
  const response = await fetch(endpoint, {
    ...options, signal, method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
    body: JSON.stringify({ action: checkout ? 'checkout' : 'quote', kind: checkout, locale }),
  });
  if (!response.ok) return unavailable;
  const result = await response.json();
  if ((await currentSession(client))?.user?.id !== session.user.id || !isLaunchActive()) return unavailable;
  if (result?.available !== true) return { available: false, reason: result?.reason || 'unavailable' };
  const item = result.kind === 'pair' ? pair : result.kind === 'upgrade' ? upgrade : null;
  const expires = Date.parse(result.expiresAt);
  if (!item || item.key !== result.productKey || result.price !== item.price || result.currency !== 'EUR'
    || result.amountMinor !== Math.round(item.price * 100) || !(expires > Date.now() && expires <= deadline)) return unavailable;
  const verified = { available: true, kind: result.kind, productKey: item.key, price: item.price };
  if (!checkout) return verified;
  if (checkout !== result.kind || typeof result.url !== 'string') return unavailable;
  const url = new URL(result.url);
  if (url.origin !== 'https://deutsch-meister.lemonsqueezy.com' || url.username || url.password || url.hash
    || !/^\/checkout\/custom\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(url.pathname)
    || !url.searchParams.get('signature') || Number(url.searchParams.get('expires')) !== expires / 1000) return unavailable;
  return { ...verified, url: result.url };
}
