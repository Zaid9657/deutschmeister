// Guard suite for acquisition attribution (which link brought each customer).
//
//   1. public/attribution.js — the ONE classifier, run as-is under node:vm:
//      utm_* wins, ?ref= is the short form, social referrers map to a source,
//      our own hosts never attribute, click ids are never stored, first touch
//      is never overwritten.
//   2. Both front ends load the script (SPA index.html and Layout.astro), and
//      it is served with the same cache posture as consent.js.
//   3. Signup sends the record as user metadata and the migration copies every
//      key the client sends into a profiles.acquisition_* column.
//   4. The weekly truth mail renders the acquisition line.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

/** Run public/attribution.js against a fake window and return its API + storage. */
function load({ search = '', referrer = '', path = '/', stored = null } = {}) {
  const store = new Map();
  if (stored) store.set('dm_attribution', JSON.stringify(stored));
  const localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  const window = { localStorage, location: { search, pathname: path } };
  const document = { referrer };
  const ctx = { window, document, URL, URLSearchParams, Date, JSON };
  vm.createContext(ctx);
  vm.runInContext(read('public/attribution.js'), ctx);
  return { api: window.dmAttribution, stored: () => JSON.parse(store.get('dm_attribution') || 'null') };
}

test('utm parameters attribute the landing and only campaign labels are kept', () => {
  const { stored } = load({ search: '?utm_source=Telegram&utm_medium=social&utm_campaign=A11-Launch&utm_content=pin&fbclid=FBCLIDSENTINEL&gclid=GCLIDSENTINEL', referrer: 'https://t.me/deutschmeister', path: '/courses/a1-1/' });
  const s = stored();
  assert.equal(s.first.source, 'telegram');
  assert.equal(s.first.medium, 'social');
  assert.equal(s.first.campaign, 'a11-launch');
  assert.equal(s.first.content, 'pin');
  assert.equal(s.first.referrer, 't.me');
  assert.equal(s.first.landing, '/courses/a1-1/');
  assert.ok(!JSON.stringify(s).includes('FBCLIDSENTINEL') && !JSON.stringify(s).includes('GCLIDSENTINEL'), 'click ids must never be stored');
  assert.deepEqual(s.last, s.first);
});

test('?ref= is the short form and defaults the medium to social', () => {
  const { stored } = load({ search: '?ref=instagram', path: '/' });
  assert.equal(stored().first.source, 'instagram');
  assert.equal(stored().first.medium, 'social');
});

test('social referrers classify without any parameter; search and unknown hosts get their own medium', () => {
  const { api } = load();
  // Objects come from the vm realm, so compare plain copies rather than prototypes.
  const c = (u) => ({ ...api.classifyReferrer(u) });
  assert.deepEqual(c('https://l.instagram.com/?u=x'), { source: 'instagram', medium: 'social' });
  assert.deepEqual(c('https://t.me/s/deutschmeister'), { source: 'telegram', medium: 'social' });
  assert.deepEqual(c('https://www.youtube.com/watch?v=1'), { source: 'youtube', medium: 'social' });
  assert.deepEqual(c('https://lm.facebook.com/l.php'), { source: 'facebook', medium: 'social' });
  assert.deepEqual(c('https://www.linkedin.com/feed/'), { source: 'linkedin', medium: 'social' });
  assert.deepEqual(c('https://www.google.de/'), { source: 'google', medium: 'organic' });
  assert.deepEqual(c('https://www.example-blog.org/post'), { source: 'example-blog.org', medium: 'referral' });
});

test('search country domains record canonical sources in both first and last touch', () => {
  const searches = [
    ['www.google.co.uk', 'google'], ['www.google.com.au', 'google'], ['google.de', 'google'],
    ['search.yahoo.co.jp', 'yahoo'], ['yahoo.com.au', 'yahoo'], ['search.yahoo.com', 'yahoo'],
    ['www.bing.com', 'bing'], ['cn.bing.com', 'bing'],
    ['duckduckgo.com', 'duckduckgo'], ['www.ecosia.org', 'ecosia'],
    ['yandex.ru', 'yandex'], ['yandex.com.tr', 'yandex'],
  ];
  for (const [host, source] of searches) {
    const { stored } = load({ referrer: `https://${host}/search?q=german` });
    const record = stored();
    assert.equal(record.first.source, source, host);
    assert.equal(record.first.medium, 'organic', host);
    assert.equal(record.last.source, source, host);
    const returning = load({ search: '?ref=telegram', stored: record }).stored();
    assert.equal(returning.first.source, source, 'the canonical first source survives later landings');
    assert.equal(returning.last.source, 'telegram');
  }
});

test('search classification matches host boundaries instead of domain substrings', () => {
  const { api } = load();
  for (const host of ['notgoogle.de', 'google.com.example.org', 'bing.com.example.org', 'notyahoo.co.jp', 'duckduckgo.com.example.org', 'ecosia.org.example.org', 'yandex.ru.example.org']) {
    assert.deepEqual({ ...api.classifyReferrer(`https://${host}/`) }, { source: host, medium: 'referral' }, host);
  }
});

test('Android app referrers are reversed package names and classify by the app, never as source "android"', () => {
  const { api } = load();
  const c = (u) => ({ ...api.classifyReferrer(u) });
  // Measured 2026-10-01: 3 of the 24 tracked signups since 2026-09-21 had last-touch
  // source "android" (referrer com.google.android.googlequicksearchbox, the Google app).
  assert.deepEqual(c('android-app://com.google.android.googlequicksearchbox/'), { source: 'google', medium: 'organic' });
  assert.deepEqual(c('android-app://com.google.android.apps.searchlite'), { source: 'google', medium: 'organic' });
  assert.deepEqual(c('android-app://com.google.android.youtube/'), { source: 'youtube', medium: 'social' });
  assert.deepEqual(c('android-app://com.google.android.gm/'), { source: 'gmail', medium: 'email' });
  assert.deepEqual(c('android-app://org.telegram.messenger/'), { source: 'telegram', medium: 'social' });
  assert.deepEqual(c('android-app://com.instagram.android/'), { source: 'instagram', medium: 'social' });
  assert.deepEqual(c('android-app://com.facebook.katana/'), { source: 'facebook', medium: 'social' });
  assert.deepEqual(c('android-app://com.linkedin.android/'), { source: 'linkedin', medium: 'social' });
  assert.deepEqual(c('android-app://com.whatsapp/'), { source: 'whatsapp', medium: 'social' });
  assert.deepEqual(c('android-app://com.duckduckgo.mobile.android/'), { source: 'duckduckgo', medium: 'organic' });
  // Any other app, Google's included, is a referral named by its package.
  assert.deepEqual(c('android-app://com.google.android.apps.messaging/'), { source: 'com.google.android.apps.messaging', medium: 'referral' });
  assert.deepEqual(c('android-app://org.example.reader/'), { source: 'org.example.reader', medium: 'referral' });
  // The rule, not the list: no package in Google's namespace reads as source "android".
  for (const p of ['googlequicksearchbox', 'gm', 'youtube', 'apps.maps', 'apps.docs', 'apps.photos']) {
    assert.notEqual(api.classifyReferrer(`android-app://com.google.android.${p}/`).source, 'android', p);
  }
  // The stored referrer stays the package, exactly as before.
  const t = api.parse('', 'android-app://com.google.android.googlequicksearchbox/', '/');
  assert.equal(t.source, 'google');
  assert.equal(t.medium, 'organic');
  assert.equal(t.referrer, 'com.google.android.googlequicksearchbox');
  // A tag still beats the referrer.
  assert.equal(api.parse('?utm_source=instagram&utm_medium=bio', 'android-app://com.instagram.android/', '/').medium, 'bio');
});

test('our own site, empty referrers and direct visits never attribute', () => {
  const { api, stored } = load({ referrer: 'https://deutsch-meister.de/pricing/', path: '/signup' });
  assert.equal(stored(), null, 'an internal navigation must not write a record');
  assert.equal(api.classifyReferrer(''), null);
  assert.equal(api.classifyReferrer('https://www.deutsch-meister.de/'), null);
  assert.equal(api.classifyReferrer('https://deutschmeister-zaid.netlify.app/'), null);
  assert.equal(api.classifyReferrer('https://deploy-preview-1--deutschmeister-zaid.netlify.app/'), null);
  assert.equal(api.classifyReferrer('https://main--deutschmeister-zaid.netlify.app/pricing/'), null);
  // Another site on netlify.app is not ours: it is a referral like any other host.
  assert.deepEqual({ ...api.classifyReferrer('https://some-blog.netlify.app/post') }, { source: 'some-blog.netlify.app', medium: 'referral' });
  assert.deepEqual({ ...api.classifyReferrer('https://xdeutschmeister-zaid.netlify.app/') }, { source: 'xdeutschmeister-zaid.netlify.app', medium: 'referral' });
  assert.equal(api.parse('', '', '/'), null);
  assert.equal(api.parse('?utm_medium=social', '', '/'), null, 'a medium without a source is not an attribution');
});

test('first touch is never overwritten; last touch refreshes', () => {
  const first = { source: 'telegram', medium: 'social', campaign: 'a11-launch', at: '2026-09-20T10:00:00.000Z' };
  const { stored } = load({ search: '?utm_source=instagram&utm_campaign=reel-3', stored: { first, last: first } });
  assert.equal(stored().first.source, 'telegram');
  assert.equal(stored().first.campaign, 'a11-launch');
  assert.equal(stored().last.source, 'instagram');
  assert.equal(stored().last.campaign, 'reel-3');
});

test('values are bounded and sanitised so nothing hostile reaches the profile', () => {
  const { api } = load();
  const t = api.parse('?utm_source=' + encodeURIComponent('<script>' + 'x'.repeat(500)), '', '/');
  assert.equal(t.source, 'scriptx'.slice(0, 7) + 'x'.repeat(93));
  assert.equal(t.source.length, 100);
});

test('both front ends load /attribution.js and it is cached like consent.js', () => {
  assert.ok(read('index.html').includes('<script src="/attribution.js" defer></script>'), 'SPA shell');
  assert.ok(read('astro-site/src/layouts/Layout.astro').includes('<script src="/attribution.js" defer></script>'), 'Astro layout');
  const toml = read('netlify.toml');
  assert.ok(/for = "\/attribution\.js"\s*\n\s*\[headers\.values\]\s*\n\s*Cache-Control = "public, max-age=86400"/.test(toml), 'cache header');
});

test('signup sends the record as user metadata and the trigger copies every key', async () => {
  const auth = read('src/contexts/AuthContext.jsx');
  assert.ok(auth.includes('data: signupAttributionMetadata()'), 'auth.signUp must carry options.data');
  const sql = read('migrations/2026-09-20-acquisition-attribution.sql');
  const lib = read('src/lib/attribution.js');
  const keys = [...lib.matchAll(/^\s+(acquisition_[a-z_]+):/gm)].map((m) => m[1]);
  assert.ok(keys.length >= 8, 'the metadata payload lists its keys');
  for (const k of keys) {
    assert.ok(sql.includes(`ADD COLUMN IF NOT EXISTS ${k}`), `${k} column missing in the migration`);
    assert.ok(sql.includes(`m->>'${k}'`), `${k} is not copied by handle_new_user`);
  }
  assert.ok(/SECURITY DEFINER/.test(sql));
  assert.ok(/REVOKE EXECUTE ON FUNCTION public\.handle_new_user\(\) FROM anon, authenticated, public/.test(sql));
  assert.ok(!/gclid|fbclid/.test(lib), 'click ids never travel to the profile');
});

test('the weekly truth mail renders the acquisition line and tolerates its absence', async () => {
  const { renderSummary } = await import('../netlify/functions/weekly-truth.mjs');
  const base = { measured_at: '2026-09-21T06:00:00Z', users: {}, subscriptions: {}, purchases: {}, grammar: {}, webhooks_7d: { total_7d: 0, failed_7d: 0 }, ai_7d: {} };
  const withAq = renderSummary({ ...base, acquisition: { signups_by_source_7d: { telegram: 12, untracked: 3 }, purchases_by_source_30d: { telegram: 2 } } }, null);
  assert.ok(withAq.includes('Acquisition (first-touch source): signups 7d {"telegram":12,"untracked":3}'));
  assert.ok(withAq.includes('course sales 30d {"telegram":2}'));
  assert.ok(!renderSummary(base, null).includes('Acquisition'));
});

// SEO-005 (website programme, 2026-12): the Google host regex matched every
// subdomain, so a return from "Continue with Google" (accounts.google.com) or
// from webmail (mail.google.com) was recorded as Google organic search.
test('Google sign-in and Gmail returns are not Google organic search', () => {
  const { api } = load();
  const c = (u) => api.classifyReferrer(u) && { ...api.classifyReferrer(u) };
  assert.equal(c('https://accounts.google.com/'), null, 'a sign-in return is no acquisition touch at all');
  assert.deepEqual(c('https://mail.google.com/'), { source: 'gmail', medium: 'email' });
  for (const host of ['docs.google.com', 'drive.google.com', 'classroom.google.com']) {
    assert.deepEqual(c(`https://${host}/`), { source: host, medium: 'referral' }, host);
  }
  // Real search hosts are unchanged.
  for (const host of ['www.google.com', 'google.de', 'www.google.co.uk', 'encrypted.google.com']) {
    assert.deepEqual(c(`https://${host}/`), { source: 'google', medium: 'organic' }, host);
  }
  // A first visit that arrives from the Google sign-in screen stores no source.
  assert.equal(load({ referrer: 'https://accounts.google.com/', path: '/login' }).stored(), null);
  const mail = load({ referrer: 'https://mail.google.com/', path: '/' }).stored();
  assert.equal(mail.first.source, 'gmail');
  assert.equal(mail.first.medium, 'email');
  assert.ok(!/gclid|fbclid/i.test(JSON.stringify(mail)), 'no click ids');
});

// SEO-005 review: close the class with a rule, not two host ids. A sign-in
// return from any accounts.<search host> is no touch; webmail on a search-engine
// domain (mail.<search host>) is email, never organic search.
test('accounts.* and mail.* subdomains of the search hosts are never organic search', () => {
  const { api } = load();
  const c = (u) => (api.classifyReferrer(u) ? { ...api.classifyReferrer(u) } : null);
  for (const u of ['https://accounts.google.de/', 'https://accounts.google.co.uk/signin', 'https://ACCOUNTS.GOOGLE.COM/o/oauth2', 'https://accounts.google.com.au/']) {
    assert.equal(c(u), null, u);
  }
  assert.deepEqual(c('https://mail.google.de/'), { source: 'gmail', medium: 'email' });
  assert.deepEqual(c('https://mail.google.com/mail/u/0/'), { source: 'gmail', medium: 'email' });
  assert.deepEqual(c('https://mail.yahoo.com/d/folders/1'), { source: 'yahoo-mail', medium: 'email' });
  assert.deepEqual(c('https://mail.yahoo.co.jp/'), { source: 'yahoo-mail', medium: 'email' });
  assert.deepEqual(c('https://mail.yandex.ru/'), { source: 'yandex-mail', medium: 'email' });
  // Real search hosts stay organic.
  for (const [u, source] of [['https://www.google.de/', 'google'], ['https://search.yahoo.com/search', 'yahoo'], ['https://yandex.ru/search', 'yandex'], ['https://www.bing.com/', 'bing'], ['https://duckduckgo.com/', 'duckduckgo']]) {
    assert.deepEqual(c(u), { source, medium: 'organic' }, u);
  }
  // Look-alikes are plain referrals, not engines.
  assert.deepEqual(c('https://accounts.google.com.evil.example/'), { source: 'accounts.google.com.evil.example', medium: 'referral' });
  assert.deepEqual(c('https://mail.google.com.evil.example/'), { source: 'mail.google.com.evil.example', medium: 'referral' });
});

test('a Google sign-in return never overwrites an existing first or last touch', () => {
  const stored = { first: { source: 'telegram', medium: 'social', at: '2026-12-01T00:00:00.000Z' }, last: { source: 'telegram', medium: 'social', at: '2026-12-01T00:00:00.000Z' } };
  const after = load({ referrer: 'https://accounts.google.de/', path: '/login', stored }).stored();
  assert.equal(after.first.source, 'telegram');
  assert.equal(after.last.source, 'telegram');
});

// AN-004 (round 2): a ref without a medium that is followed on our own site is an
// on-site door (medium onsite), not a social channel. Everything else is as before.
test('own-site referrer + a bare ref is filed as medium onsite, with the label as source', () => {
  const s = load({ search: '?ref=level-test', referrer: 'https://deutsch-meister.de/dashboard', path: '/signup' }).stored();
  assert.equal(s.first.source, 'level-test');
  assert.equal(s.first.medium, 'onsite');
  assert.equal(s.first.referrer, null);
  assert.equal(load({ search: '?ref=save-progress-first', referrer: 'https://www.deutsch-meister.de/course/a1.1' }).stored().first.medium, 'onsite');
});

test('an explicit utm_medium always wins, on our site or off it', () => {
  const s = load({ search: '?ref=grammar&utm_medium=onsite&utm_content=modal-verbs', referrer: 'https://deutsch-meister.de/grammar/a1.2/modal-verbs/' }).stored();
  assert.equal(s.first.source, 'grammar');
  assert.equal(s.first.medium, 'onsite');
  assert.equal(s.first.content, 'modal-verbs');
  assert.equal(load({ search: '?ref=telegram&utm_medium=email', referrer: 'https://deutsch-meister.de/x' }).stored().first.medium, 'email');
});

test('a ref from outside or with no referrer keeps the social default', () => {
  assert.equal(load({ search: '?ref=telegram', referrer: 'https://t.me/x' }).stored().first.medium, 'social');
  assert.equal(load({ search: '?ref=telegram' }).stored().first.medium, 'social');
});

test('an on-site door never overwrites the first touch; it refreshes last as before', () => {
  const touch = { source: 'google', medium: 'organic', at: '2026-12-01T00:00:00.000Z' };
  const after = load({ search: '?ref=level-test', referrer: 'https://deutsch-meister.de/x', stored: { first: touch, last: touch } }).stored();
  assert.equal(after.first.source, 'google');
  assert.equal(after.last.source, 'level-test');
  assert.equal(after.last.medium, 'onsite');
});
