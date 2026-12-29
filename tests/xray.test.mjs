// Guard suite for Sentence X-Ray acquisition (docs/SCORECARD.md work order #3).
//
// Measured 2026-09-27: anonymous analyses went from 5–13/day to 150–350/day on
// 2026-09-14 with one anonymous id per analysis. Not an id-reset bug — 98% of
// them were our own grammar examples, rendered by a crawler through the
// /analyze/?s=… links added that day. This suite pins what came out of that:
//
//   1. the anonymous id persists (one per browser, not per call), and a
//      storage-blocked browser still gets an id the function accepts;
//   2. crawlers never auto-run an analysis and are refused server-side, with
//      ONE crawler pattern on both sides;
//   3. the coarse source is PII-free, survives the server's sanitiser, and is
//      logged/stored by the function;
//   4. a signed-out visitor sees one conversion offer under the result and at
//      the daily limit, whose links attribute to ?ref=xray.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';
import { createHash as realCreateHash } from 'node:crypto';

import {
  ANON_ID_KEY, getOrCreateAnonId, CRAWLER_UA as CLIENT_CRAWLER_UA, isLikelyCrawler,
  referrerLabel, xraySource, XRAY_OFFER,
} from '../src/lib/xray.js';
import { reserveUsage, validAnonymousId } from '../netlify/functions/_shared/aiReservation.mjs';
import { isMissingSchema, logMigrationPending } from '../netlify/functions/_shared/migrationPending.mjs';
import {
  CRAWLER_UA as SERVER_CRAWLER_UA, isCrawlerUA, uaClass, cleanSource,
} from '../netlify/functions/_shared/xraySource.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const page = read('src/pages/SentenceXRay.jsx');

const memoryStorage = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), map: m };
};

const UA = {
  chrome: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
  safari: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  cubot: 'Mozilla/5.0 (Linux; Android 11; CUBOT X50) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
  googlebotRender: 'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  bingbot: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm) Chrome/116.0.1938.76 Safari/537.36',
  ahrefsAudit: 'Mozilla/5.0 (compatible; AhrefsSiteAudit/6.1; +http://ahrefs.com/robot/site-audit)',
  headless: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/128.0.0.0 Safari/537.36',
  lighthouse: 'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Mobile Safari/537.36 Chrome-Lighthouse',
  inspection: 'Mozilla/5.0 (compatible; Google-InspectionTool/1.0;)',
};

// ---------------------------------------------------------------------------
// 1. Anonymous id
// ---------------------------------------------------------------------------

test('the anonymous id is created once and read back on every later call and visit', () => {
  const storage = memoryStorage();
  const first = getOrCreateAnonId(storage);
  assert.ok(first.length >= 8, 'the function rejects ids shorter than 8 characters');
  assert.equal(storage.map.get(ANON_ID_KEY), first, 'stored under dm_xray_anon_id');
  for (let i = 0; i < 5; i++) assert.equal(getOrCreateAnonId(storage), first, 'a second call minted a new id');
  // An id already in storage (yesterday's visit) is reused, not replaced.
  const returning = memoryStorage();
  returning.setItem(ANON_ID_KEY, 'existing-anon-id-123');
  assert.equal(getOrCreateAnonId(returning), 'existing-anon-id-123');
});

test('blocked storage still yields one stable, server-acceptable id per tab (never "unknown")', () => {
  const blocked = { getItem: () => { throw new Error('SecurityError'); }, setItem: () => { throw new Error('SecurityError'); } };
  const a = getOrCreateAnonId(blocked);
  const b = getOrCreateAnonId(null);
  assert.notEqual(a, 'unknown');
  assert.ok(a.length >= 8, `"${a}" would fail the function's identity gate (length >= 8)`);
  assert.equal(a, b, 'the in-memory fallback must be stable within the tab');
});

test('the page takes its id from the shared helper, once per mount', () => {
  assert.match(page, /import \{[^}]*getOrCreateAnonId[^}]*\} from '\.\.\/lib\/xray\.js'/);
  assert.match(page, /const \[anonId\] = useState\(\(\) => getOrCreateAnonId\(\)\)/);
  assert.ok(!/localStorage\.(get|set)Item\(/.test(page), 'the page re-implements anon-id storage');
  assert.ok(!/'unknown'/.test(page));
  assert.match(page, /anonymousId: user\?\.id \? null : anonId/);
});

// ---------------------------------------------------------------------------
// 2. Crawlers
// ---------------------------------------------------------------------------

test('one crawler pattern on both sides of the wire', () => {
  assert.equal(CLIENT_CRAWLER_UA.source, SERVER_CRAWLER_UA.source);
  assert.equal(CLIENT_CRAWLER_UA.flags, SERVER_CRAWLER_UA.flags);
  // Lookbehind would be a SyntaxError in older Safari and take the chunk down.
  assert.ok(!/\(\?<[=!]/.test(CLIENT_CRAWLER_UA.source));
});

test('crawlers and headless renderers are recognised; real browsers are not', () => {
  for (const k of ['googlebotRender', 'bingbot', 'ahrefsAudit', 'headless', 'lighthouse', 'inspection']) {
    assert.equal(isCrawlerUA(UA[k]), true, k);
    assert.equal(uaClass(UA[k]), 'crawler', k);
    assert.equal(isLikelyCrawler({ userAgent: UA[k] }), true, k);
  }
  for (const k of ['chrome', 'safari', 'cubot']) {
    assert.equal(isCrawlerUA(UA[k]), false, k);
    assert.equal(uaClass(UA[k]), 'browser', k);
    assert.equal(isLikelyCrawler({ userAgent: UA[k] }), false, k);
  }
  assert.equal(isLikelyCrawler({ userAgent: UA.chrome, webdriver: true }), true, 'automation-driven browser');
  assert.equal(isLikelyCrawler(undefined), false);
  assert.equal(uaClass('curl/8.5.0'), 'script');
  assert.equal(uaClass('python-requests/2.32'), 'script');
  assert.equal(uaClass(''), 'none');
  assert.equal(uaClass(undefined), 'none');
});

test('prefilled links and examples require explicit submission, including for ordinary browsers', () => {
  assert.doesNotMatch(page, /analyze\((?:prefill|ex)|useEffect\(/);
  assert.match(page, /!embedded && prefill\.trim\(\) \? 'link' : 'typed'/);
  assert.match(page, /prepare\(ex, 'example'\)/);
  assert.match(page, /onClick=\{analyze\}/);
});

test('robots.txt keeps rendering crawlers off the paid endpoint', () => {
  const robots = read('public/robots.txt');
  assert.match(robots, /^Disallow: \/\.netlify\/functions\/analyze-sentence$/m);
});

// ---------------------------------------------------------------------------
// 3. Coarse source
// ---------------------------------------------------------------------------

test('the referrer is reduced to a host or a site section — never a URL or query', () => {
  assert.equal(referrerLabel(''), 'none');
  assert.equal(referrerLabel('not a url'), 'none');
  assert.equal(referrerLabel('https://www.google.com/search?q=dativ+erkl%C3%A4rung'), 'google.com');
  assert.equal(referrerLabel('https://deutsch-meister.de/grammar/a1.1/dative-case/?x=1#ex'), 'site:/grammar');
  assert.equal(referrerLabel('https://www.deutsch-meister.de/'), 'site:/');
  assert.equal(referrerLabel('https://t.me/deutschmeister'), 't.me');
});

test('the client source passes the server sanitiser unchanged; junk does not', () => {
  const src = xraySource({
    referrer: 'https://deutsch-meister.de/grammar/b1.1/relative-clauses/',
    attribution: { first: { source: 'google' }, last: { source: 'Telegram' } },
    entry: 'link',
  });
  assert.deepEqual(src, { ref: 'site:/grammar', first: 'google', last: 'telegram', entry: 'link' });
  assert.deepEqual(cleanSource(src), src);
  assert.deepEqual(xraySource(), { ref: 'none', first: null, last: null, entry: 'typed' });
  assert.equal(xraySource({ entry: 'bogus' }).entry, 'typed');

  assert.equal(cleanSource(null), null);
  assert.equal(cleanSource('ref=google'), null);
  assert.equal(cleanSource([]), null);
  const hostile = cleanSource({ ref: 'https://evil.example/?email=a@b.c', first: 'x'.repeat(61), last: '<script>', entry: 'admin' });
  assert.equal(hostile, null, 'nothing usable must come back as null, not as an empty-ish object');
});

test('the page sends the coarse source with every request', () => {
  assert.match(page, /source:\s+xraySource\(\{ referrer: document\.referrer, attribution: getAttribution\(\), entry \}\)/);
});

// ---------------------------------------------------------------------------
// 3b. The function: crawler refusal, source logging (behavioural)
// ---------------------------------------------------------------------------

// Run the actual handler with an isolated usage store and provider. No live
// credentials or network calls are available to this context.
async function callFunction({ ua, body }) {
  const fetchCalls = [];
  const logs = [];
  const db = { rpc: async () => ({ data: { allowed: true, id: 'usage-1', used: 0 } }) };
  const context = vm.createContext({
    process: { env: { ANTHROPIC_API_KEY: 'test-key', SUPABASE_SERVICE_ROLE_KEY: 'test-service-key' } },
    createClient: () => db,
    createHash: () => { throw new Error('No IP hash expected without a configured salt'); },
    getAuthenticatedUserId: async () => null,
    uaClass, cleanSource, reserveUsage, validAnonymousId,
    console: { log: (...args) => logs.push(args.join(' ')), error: () => {} },
    fetch: async (url, init) => {
      fetchCalls.push({ url, init });
      return { ok: true, json: async () => ({ content: [{ type: 'text', text: '{"words":[],"insight":null,"fullTranslation":"x"}' }] }) };
    },
  });
  const source = read('netlify/functions/analyze-sentence.mjs').replace(/^import .*;\n/gm, '').replace(/^export /gm, '');
  const handler = vm.runInContext(`${source}\nhandler;`, context);
  const res = await handler({
    httpMethod: 'POST',
    headers: { origin: 'https://deutsch-meister.de', 'user-agent': ua },
    body: JSON.stringify(body),
  });
  return { res, fetchCalls, logs };
}

test('an anonymous crawler is refused before any model call', async () => {
  const { res, fetchCalls, logs } = await callFunction({
    ua: UA.googlebotRender,
    body: { sentence: 'Ich helfe dem Kollegen.', anonymousId: 'a-fresh-uuid-per-render', source: { ref: 'none', entry: 'link' } },
  });
  assert.equal(res.statusCode, 403);
  assert.equal(JSON.parse(res.body).code, 'crawler');
  assert.equal(fetchCalls.length, 0, 'the model was called for a crawler');
  assert.ok(logs.some((l) => l.includes('[xray] crawler refused')));
});

test('a browser analysis still runs and logs its coarse source', async () => {
  const { res, fetchCalls, logs } = await callFunction({
    ua: UA.chrome,
    body: { sentence: 'Ich helfe dem Kollegen.', anonymousId: 'browser-anon-id-1', source: { ref: 'site:/grammar', first: 'google', entry: 'link' } },
  });
  assert.equal(res.statusCode, 200);
  assert.equal(fetchCalls.length, 1);
  const line = logs.find((l) => l.startsWith('[xray] analysis'));
  assert.ok(line, 'no per-analysis source log line');
  const logged = JSON.parse(line.slice('[xray] analysis '.length));
  assert.deepEqual(logged, { tier: 'anonymous', ref: 'site:/grammar', first: 'google', last: null, entry: 'link', ua: 'browser' });
});

// ---------------------------------------------------------------------------
// 3c. Every undelivered analysis is given back; only a renderable one is a 200
//     (cross-check 2026-10-25, AI-19 / X-024 and AI-20 / X-025)
// ---------------------------------------------------------------------------

/**
 * One anonymous visitor's day on the real handler: reserve_xray_usage keeps a
 * row per analysis up to the limit (1 for anonymous), the refund deletes it.
 * `providers` answer the model calls in turn.
 */
function meteredDay(providers, { throwOnLog = false } = {}) {
  const rows = [];
  const refunds = [];
  let ids = 0;
  const db = {
    rpc: async (name, args) => {
      assert.equal(name, 'reserve_xray_usage');
      if (rows.length >= args.p_limit) return { data: { allowed: false, used: rows.length } };
      const id = `usage-${++ids}`;
      rows.push(id);
      return { data: { allowed: true, id, used: rows.length - 1 } };
    },
    from: (table) => ({
      delete: () => ({
        eq: async (column, id) => {
          assert.equal(table, 'xray_usage');
          assert.equal(column, 'id');
          refunds.push(id);
          if (rows.includes(id)) rows.splice(rows.indexOf(id), 1);
          return { error: null };
        },
      }),
    }),
  };
  let calls = 0;
  const context = vm.createContext({
    process: { env: { ANTHROPIC_API_KEY: 'test-key', SUPABASE_SERVICE_ROLE_KEY: 'test-service-key' } },
    createClient: () => db, createHash: realCreateHash,
    getAuthenticatedUserId: async () => null,
    uaClass, cleanSource, reserveUsage, validAnonymousId, isMissingSchema, logMigrationPending,
    console: {
      log: (line) => { if (throwOnLog && String(line).startsWith('[xray] analysis')) throw new Error('log sink down'); },
      error: () => {}, warn: () => {},
    },
    fetch: async () => providers[Math.min(calls++, providers.length - 1)](),
  });
  const source = read('netlify/functions/analyze-sentence.mjs').replace(/^import .*;\n/gm, '').replace(/^export /gm, '');
  const handler = vm.runInContext(`${source}\nhandler;`, context);
  const request = () => handler({
    httpMethod: 'POST',
    headers: { origin: 'https://deutsch-meister.de', 'user-agent': UA.chrome },
    body: JSON.stringify({ sentence: 'Ich helfe dem Kollegen.', anonymousId: 'browser-anon-id-1', source: { ref: 'none', entry: 'typed' } }),
  });
  return { request, rows, refunds, providerCalls: () => calls };
}

const answer = (text) => async () => ({ ok: true, json: async () => ({ content: [{ type: 'text', text }] }) });
const GOOD = answer('{"words":[{"text":"Ich","role":"subject","case":"nominative"}],"insight":null,"fullTranslation":"I help the colleague."}');

test('a connection that never answers gives the analysis back, so the retry is not "limit reached"', async () => {
  const day = meteredDay([async () => { throw new TypeError('fetch failed'); }, GOOD]);
  const failed = await day.request();
  assert.equal(failed.statusCode, 502);
  assert.equal(JSON.parse(failed.body).code, 'upstream_unreachable', 'the page shows "this one is on us"');
  assert.deepEqual(day.refunds, ['usage-1']);
  assert.deepEqual(day.rows, [], 'the failed analysis no longer counts');
  const retry = await day.request();
  assert.equal(retry.statusCode, 200, `the anonymous visitor's one analysis was spent on a failure: ${retry.body}`);
  assert.equal(JSON.parse(retry.body).usage.usedToday, 1);
  assert.equal((await day.request()).statusCode, 429, 'the meter itself still holds');
});

test('an unreadable body and any later throw give the analysis back too', async () => {
  const unreadable = meteredDay([async () => ({ ok: true, json: async () => { throw new SyntaxError('Unexpected end of JSON input'); } }), GOOD]);
  const failed = await unreadable.request();
  assert.equal(failed.statusCode, 500);
  assert.equal(JSON.parse(failed.body).error, 'Failed to parse analysis response');
  assert.deepEqual(unreadable.refunds, ['usage-1']);
  assert.equal((await unreadable.request()).statusCode, 200);

  // A throw between the reservation and the answer lands in the outer catch.
  const thrown = meteredDay([GOOD], { throwOnLog: true });
  assert.equal((await thrown.request()).statusCode, 500);
  assert.deepEqual(thrown.refunds, ['usage-1']);
  assert.deepEqual(thrown.rows, []);
  assert.equal(thrown.providerCalls(), 0);
});

test('valid JSON without a renderable word list is a failed analysis, refunded — never a 200', async () => {
  for (const text of ['{"error":"x"}', '{"words":"Ich helfe"}', '{"words":["Ich","helfe"]}', '{"words":[{"role":"subject"}]}', '{"words":[null]}']) {
    const day = meteredDay([answer(text), GOOD]);
    const res = await day.request();
    assert.equal(res.statusCode, 500, `${text} came back as a result`);
    assert.equal(JSON.parse(res.body).error, 'Failed to parse analysis response');
    assert.deepEqual(day.refunds, ['usage-1'], text);
    assert.equal((await day.request()).statusCode, 200, `${text}: the retry was refused`);
  }
  // What the page renders, including an empty list, is still a result.
  for (const text of ['{"words":[],"insight":null,"fullTranslation":"x"}', '{"words":[{"text":"Ich"}]}']) {
    const day = meteredDay([answer(text)]);
    assert.equal((await day.request()).statusCode, 200, text);
    assert.deepEqual(day.refunds, [], `${text} was refunded although it was delivered`);
  }
});

test('the usage row carries the source, and the meter survives a database without the column', () => {
  const fn = read('netlify/functions/analyze-sentence.mjs');
  assert.match(fn, /reserveUsage\(supabase, 'reserve_xray_usage'/);
  assert.match(fn, /p_source: source/);
  const reservation = read('migrations/2026-10-22-ai-usage-reservations.sql');
  assert.match(reservation, /IF EXISTS \(SELECT 1 FROM pg_attribute[\s\S]*?attname = 'source'/);
  assert.match(reservation, /ELSE\s+INSERT INTO public\.xray_usage\(user_id, anonymous_id, sentence, ip_hash\)/);
  const migration = read('migrations/2026-09-27-xray-usage-source.sql');
  assert.match(migration, /ADD COLUMN IF NOT EXISTS source jsonb/);
});

// ---------------------------------------------------------------------------
// 4. The conversion offer
// ---------------------------------------------------------------------------

/** Run public/attribution.js as-is (the one classifier) on a landing. */
function land(href, stored = null) {
  const url = new URL(href, 'https://deutsch-meister.de');
  const store = new Map();
  if (stored) store.set('dm_attribution', JSON.stringify(stored));
  const window = {
    localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) },
    location: { search: url.search, pathname: url.pathname },
  };
  const ctx = { window, document: { referrer: 'https://deutsch-meister.de/analyze/' }, URL, URLSearchParams, Date, JSON };
  vm.createContext(ctx);
  vm.runInContext(read('public/attribution.js'), ctx);
  return JSON.parse(store.get('dm_attribution') || 'null');
}

test('offer links attribute to xray, on-site, without overwriting an earlier first touch', () => {
  assert.equal(new URL(XRAY_OFFER.signupHref, 'https://x.test').pathname, '/signup', 'SPA route: no trailing slash');
  assert.equal(new URL(XRAY_OFFER.courseHref, 'https://x.test').pathname, '/course/a1.1', 'the free course home');
  for (const href of [XRAY_OFFER.signupHref, XRAY_OFFER.courseHref]) {
    const fresh = land(href);
    assert.equal(fresh.first.source, 'xray', href);
    assert.equal(fresh.first.medium, 'onsite', `${href} must not fall back to the "social" default of a bare ?ref=`);
    assert.equal(fresh.first.referrer, null, 'our own host is never a referrer');
    const googler = land(href, { first: { source: 'google', medium: 'organic' }, last: { source: 'google', medium: 'organic' } });
    assert.equal(googler.first.source, 'google', 'first touch is never overwritten');
    assert.equal(googler.last.source, 'xray');
  }
});

test('signed-out visitors get the offer under every result and at the daily limit', () => {
  assert.match(page, /\{!user && \(\s*<div className="mb-6">\s*<XRayOffer \/>\s*<\/div>\s*\)\}/, 'offer missing under the result');
  // It sits inside the result block, after the insight, before "Analyze another".
  const resultBlock = page.slice(page.indexOf('{/* Results */}'));
  assert.ok(resultBlock.indexOf('<XRayOffer />') > resultBlock.indexOf('Key Insight'), 'offer must follow the result');
  assert.ok(resultBlock.indexOf('<XRayOffer />') < resultBlock.indexOf('Analyze another sentence'));
  assert.match(page, /\{user \? \(\s*<LimitReachedBanner limit=\{limitReached\.limit\} \/>\s*\) : \(\s*<XRayOffer atLimit \/>\s*\)\}/, 'offer missing at the anonymous limit');
});

test('the offer is one card built from ui/Button and ui/Card, with attributed page-load links', () => {
  const offer = page.slice(page.indexOf('function XRayOffer'), page.indexOf('// ─── main page'));
  assert.ok(offer.length > 0, 'XRayOffer not found');
  assert.equal((offer.match(/<Card\b/g) || []).length, 1, 'exactly one card');
  assert.match(offer, /<Button href=\{XRAY_OFFER\.signupHref\}>/);
  assert.match(offer, /<Button variant="secondary" href=\{XRAY_OFFER\.courseHref\}>/);
  assert.ok(!/\bto=/.test(offer), 'a router <Link> would drop ?ref=xray (attribution.js runs on page load)');
  assert.ok(!/\b(modal|dialog|popup|fixed inset)\b/i.test(offer), 'no popup');
  assert.match(offer, /Create a free account/);
  assert.match(offer, /Start \{FREE_LEVEL_LABEL\}: \{FREE_LEKTION_LABEL\} free/);
  // Figures come from marketing.js, never typed.
  assert.match(offer, /\{TRIAL_DAILY_LIMIT\}/);
  assert.match(offer, /\{TRIAL_DAYS\}/);
  assert.ok(!/\b\d+ (Sentence X-Ray )?analyses\b/.test(offer), 'a retyped limit figure');
  assert.match(page, /import Button from '\.\.\/components\/ui\/Button\.jsx'/);
  assert.match(page, /import Card from '\.\.\/components\/ui\/Card\.jsx'/);
});
