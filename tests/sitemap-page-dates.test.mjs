// The built sitemap dates a URL with the date its own page states, or not at all.
//
// astro.config.mjs builds sitemap-0.xml without <lastmod> because stamping the
// build time told crawlers on every deploy that all pages had changed.
// scripts/sitemap-lastmod.mjs brings the field back from the one honest source:
// the dateModified each built page carries in its JSON-LD. These tests hold the
// three properties that make the field worth trusting: it equals the page's own
// date, it is absent where the page states none, and it is never in the future.
// The IndexNow half (scripts/lib/indexnow-changed.mjs) then submits only the
// URLs whose date moved, instead of every URL on every deploy.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { pageDateModified, stampSitemap, withLastmod, SITE } from '../scripts/sitemap-lastmod.mjs';
import { changedUrls, sitemapEntries } from '../scripts/lib/indexnow-changed.mjs';

const ld = (...nodes) => nodes.map((n) => `<script type="application/ld+json">${JSON.stringify(n)}</script>`).join('');
const page = (...nodes) => `<!doctype html><html><head>${ld(...nodes)}</head><body></body></html>`;
const urlset = (...entries) =>
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries
    .map(([loc, lastmod]) => `<url><loc>${SITE}${loc}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`)
    .join('')}</urlset>`;

test('a page\'s date is the newest dateModified in its JSON-LD, as a plain day', () => {
  assert.equal(pageDateModified(page({ '@type': 'Article', dateModified: '2026-09-03' })), '2026-09-03');
  assert.equal(pageDateModified(page({ '@type': 'Article', dateModified: '2026-09-03T10:11:12.000Z' })), '2026-09-03');
  assert.equal(
    pageDateModified(page({ '@type': 'BreadcrumbList' }, { '@graph': [{ dateModified: '2026-08-17' }, { hasPart: { dateModified: '2026-10-26' } }] })),
    '2026-10-26',
    'nested nodes and several blocks are read, the newest date wins',
  );
});

test('a page that states no usable date has none', () => {
  assert.equal(pageDateModified(page({ '@type': 'WebPage', datePublished: '2026-01-21' })), null, 'datePublished is not a change date');
  assert.equal(pageDateModified(page({ dateModified: 'gestern' })), null);
  assert.equal(pageDateModified('<html><head><script type="application/ld+json">{ not json</script></head></html>'), null);
  assert.equal(pageDateModified('<html></html>'), null);
});

test('the sitemap takes each URL\'s lastmod from its page and leaves the others bare', () => {
  const pages = {
    '/grammar/a1.1/nouns-gender/': page({ '@type': 'Article', dateModified: '2026-09-03' }),
    '/pricing/': page({ '@type': 'FAQPage' }),
  };
  const { xml, stamped } = withLastmod(urlset(['/'], ['/grammar/a1.1/nouns-gender/'], ['/pricing/'], ['/gone/']), (p) => pages[p] ?? null, '2026-12-23');
  assert.equal(stamped, 1);
  assert.deepEqual([...sitemapEntries(xml)], [
    [`${SITE}/`, ''],
    [`${SITE}/grammar/a1.1/nouns-gender/`, '2026-09-03'],
    [`${SITE}/pricing/`, ''],
    [`${SITE}/gone/`, ''],
  ]);
});

test('an Arabic page without its own date takes its counterpart\'s, never a newer one', () => {
  const pages = {
    '/leitfaden/telc-b2/': page({ '@type': 'Article', dateModified: '2026-08-22' }),
    '/ar/leitfaden/telc-b2/': '<html><head></head></html>',
    '/ar/grammar/a1.1/x/': page({ '@type': 'Article', dateModified: '2026-11-02' }),
    '/grammar/a1.1/x/': page({ '@type': 'Article', dateModified: '2026-09-01' }),
  };
  const { xml } = withLastmod(urlset(['/ar/leitfaden/telc-b2/'], ['/ar/grammar/a1.1/x/'], ['/ar/']), (p) => pages[p] ?? null, '2026-12-23');
  assert.deepEqual([...sitemapEntries(xml).values()], ['2026-08-22', '2026-11-02', '']);
});

test('a date in the future is left out, and an old lastmod is replaced, not doubled', () => {
  const pages = { '/a/': page({ dateModified: '2027-03-01' }), '/b/': page({ dateModified: '2026-10-26' }) };
  const { xml, stamped } = withLastmod(urlset(['/a/', '2026-12-01'], ['/b/', '2026-01-01']), (p) => pages[p] ?? null, '2026-12-23');
  assert.equal(stamped, 1);
  assert.deepEqual([...sitemapEntries(xml).values()], ['', '2026-10-26']);
  assert.equal((xml.match(/<lastmod>/g) || []).length, 1);
});

test('stampSitemap rewrites dist/sitemap-0.xml from the built pages and is safe to run twice', () => {
  const dist = mkdtempSync(join(tmpdir(), 'sitemap-dates-'));
  try {
    const put = (file, text) => {
      mkdirSync(dirname(join(dist, file)), { recursive: true });
      writeFileSync(join(dist, file), text);
    };
    put('sitemap-0.xml', urlset(['/'], ['/vergleich/babbel/']));
    put('index.html', page({ '@type': 'WebSite' }));
    put('vergleich/babbel/index.html', page({ '@type': 'Article', dateModified: '2026-05-28' }));
    assert.deepEqual(stampSitemap(dist), { stamped: 1, total: 2, skipped: false });
    const once = readFileSync(join(dist, 'sitemap-0.xml'), 'utf8');
    assert.deepEqual(stampSitemap(dist), { stamped: 1, total: 2, skipped: false });
    assert.equal(readFileSync(join(dist, 'sitemap-0.xml'), 'utf8'), once);
    assert.equal(sitemapEntries(once).get(`${SITE}/vergleich/babbel/`), '2026-05-28');
  } finally {
    rmSync(dist, { recursive: true, force: true });
  }
  assert.deepEqual(stampSitemap(join(tmpdir(), 'no-such-dist-folder')), { stamped: 0, total: 0, skipped: true });
});

test('the guide hub dates itself by its guides, not by the build', () => {
  const hub = readFileSync(new URL('../astro-site/src/pages/leitfaden/index.astro', import.meta.url), 'utf8');
  assert.doesNotMatch(hub, /BUILD_DATE/, 'the hub must not stamp the build date as dateModified');
  assert.match(hub, /dateModified: GUIDES\.map\(\(guide\) => guide\.factsCheckedOn\)\.sort\(\)\.at\(-1\)/);
});

test('the Arabic build, the last writer of the sitemap, stamps the dates', () => {
  const build = readFileSync(new URL('../astro-site/build-arabic.mjs', import.meta.url), 'utf8');
  const lastSave = build.lastIndexOf("save('dist/sitemap-0.xml'");
  assert.ok(lastSave > 0 && build.indexOf("stampSitemap('dist')") > lastSave, 'stampSitemap must run after the Arabic URLs are added');
});

test('IndexNow hears only about URLs that are new or carry a new lastmod', () => {
  const live = [urlset(['/', ''], ['/grammar/a/', '2026-08-17'], ['/grammar/b/', '2026-08-17'], ['/pricing/'])];
  const built = [urlset(['/', ''], ['/grammar/a/', '2026-08-17'], ['/grammar/b/', '2026-12-20'], ['/pricing/'], ['/leitfaden/neu/', '2026-12-20'], ['/courses/neu/'])];
  assert.deepEqual(changedUrls(built, live), [`${SITE}/grammar/b/`, `${SITE}/leitfaden/neu/`, `${SITE}/courses/neu/`]);
  assert.deepEqual(changedUrls(live, live), [], 'an unchanged deploy submits nothing');
  assert.deepEqual(changedUrls(built, []), [], 'unknown live state submits nothing');
  assert.deepEqual(changedUrls(built, ['<html>not a sitemap</html>']), []);
});

test('the IndexNow script selects changed URLs before it submits', () => {
  const script = readFileSync(new URL('../scripts/ping-indexnow.mjs', import.meta.url), 'utf8');
  assert.match(script, /urls = changedUrls\(built, live\)/);
  assert.ok(script.indexOf('changedUrls(built, live)') < script.indexOf('fetch(INDEXNOW_API'), 'selection happens before the submission');
  assert.match(script, /INDEXNOW_ALL !== '1'/, 'a manual full submission stays possible');
});
