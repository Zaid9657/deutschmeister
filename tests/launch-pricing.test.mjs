import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { LAUNCH_ENDS_AT, SELLABLE_LEVELS, eur, isLaunchActive, launchPrice, regularPrice } from '../src/data/pricing.js';
import { launchDates, launchRange, regularRange, remaining, saving } from '../astro-site/src/lib/launch.js';
import handle, { config, expireLaunch } from '../netlify/edge-functions/launch-pricing.js';

const end = Date.parse(LAUNCH_ENDS_AT);
const midnight = end + 1000;

test('Berlin clock includes the whole final second, and only the on-screen course earns its percentage', () => {
  assert.deepEqual(launchDates(), { until: '31 January 2027, 23:59 CET', from: '1 February 2027' });
  assert.match(launchDates(true).until, /31 يناير 2027، 23:59 بتوقيت برلين/);
  assert.deepEqual(remaining(midnight - 90061000), { seconds: 90061, days: 1, clock: '01:01:01' });
  assert.deepEqual(remaining(midnight - 1), { seconds: 1, days: 0, clock: '00:00:01' });
  for (const now of [midnight, midnight + 86400000]) assert.equal(remaining(now).seconds, 0);
  assert.equal(launchRange, '€20–€80');
  assert.equal(regularRange, '€100–€160');
  assert.deepEqual(SELLABLE_LEVELS.map(saving), [80, 50, 50, 50, 50, 50, 50, 50]);
});

test('the edge touches only the pricing pages, and preserves redirects, non-HTML and security headers', async () => {
  assert.deepEqual(config.path.filter(path => path.endsWith('/')), ['/pricing/', '/ar/pricing/']);
  for (const r of [Response.redirect('https://example.com/'), new Response('asset')]) {
    assert.equal(await handle(null, { next: () => r }), r);
  }
  const headers = { 'content-type': 'text/html', 'content-security-policy-report-only': 'default-src self', etag: 'pre', 'content-length': '2' };
  const page = await handle(null, { next: () => new Response('ok', { headers }) });
  assert.equal(page.headers.get('cache-control'), 'no-store');
  assert.equal(page.headers.get('content-security-policy-report-only'), 'default-src self');
  assert.equal(page.headers.has('etag'), false);
  assert.equal(page.headers.has('content-length'), false);
  assert.equal(await page.text(), 'ok');
});

for (const path of ['/pricing/', '/ar/pricing/']) {
  test(path + ' contains visible public prices, and a cached build expires even without scripts', () => {
    const file = new URL('../dist' + path + 'index.html', import.meta.url);
    const built = existsSync(file);
    const html = built ? readFileSync(file, 'utf8') : '<dm-deadline>clock</dm-deadline>' +
      SELLABLE_LEVELS.map(level => '<dm-launch-price data-level="' + level + '">intro</dm-launch-price>').join('');
    assert.equal(expireLaunch(html, midnight - 1), html);
    const after = expireLaunch(html, midnight);
    assert.doesNotMatch(after, /<dm-deadline|<dm-launch-price|data-countdown|<s dir="ltr"|data-build-price|data-price-fallback/);
    assert.equal(expireLaunch(after, midnight + 1), after);
    const amounts = source => [...source.matchAll(/<strong data-price-amount[^>]*>([^<]+)<\/strong>/g)].map(m => m[1]);
    assert.deepEqual(amounts(after), SELLABLE_LEVELS.map(level => eur(regularPrice(level))));
    if (!built || !isLaunchActive()) return;
    assert.equal((html.match(/<dm-deadline\b/g) || []).length, 1);
    assert.equal((html.match(/<time datetime="2027-01-31T22:59:59Z"/g) || []).length, 9);
    assert.doesNotMatch(html, /data-price-fallback|data-build-price/);
    assert.deepEqual(amounts(html), SELLABLE_LEVELS.map(level => eur(launchPrice(level))));
    const rows = [...html.matchAll(/<dm-launch-price\b[^>]*>([\s\S]*?)<\/dm-launch-price>/g)];
    assert.equal(rows.length, SELLABLE_LEVELS.length);
    for (const [index, level] of SELLABLE_LEVELS.entries()) {
      const row = rows[index][1].replace(/<[^>]+>/g, '');
      const dates = launchDates(path.startsWith('/ar'));
      assert.ok(row.includes(dates.from + ' · ' + eur(regularPrice(level))), level);
      assert.ok(row.includes(dates.until), level);
      assert.ok(row.includes((path.startsWith('/ar') ? 'وفّر ' : 'Save ') + saving(level) + '%'), level);
    }
  });
}
