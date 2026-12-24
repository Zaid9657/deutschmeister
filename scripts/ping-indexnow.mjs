import { readFileSync, existsSync } from 'node:fs';
import { changedUrls, sitemapEntries } from './lib/indexnow-changed.mjs';

const HOST = 'deutsch-meister.de';
const BATCH_SIZE = 10_000;
const INDEXNOW_API = 'https://api.indexnow.org/IndexNow';

// Production deploys only. netlify.toml runs this script at the end of EVERY
// build, and Netlify sets CONTEXT per build: deploy previews and branch deploys
// used to submit every production URL for changes that were not live, and
// IndexNow de-prioritises hosts that resubmit unchanged URLs (2026-10-25).
// A manual run sets CONTEXT=production explicitly.
if (process.env.CONTEXT !== 'production') {
  console.log(`IndexNow: skipped — CONTEXT is "${process.env.CONTEXT || 'unset'}", only production deploys submit URLs.`);
  process.exit(0);
}

const key = process.env.INDEXNOW_KEY;
if (!key) {
  console.error('ERROR: INDEXNOW_KEY env var is not set.');
  process.exit(1);
}

// The PAGE sitemaps, not the index. public/sitemap.xml is a <sitemapindex> whose
// only two <loc> values are the two child sitemaps — reading it first meant this
// script would have submitted those two sitemap URLs to IndexNow and never a
// single page. The bug was invisible because INDEXNOW_KEY is unset, so the script
// exits before reaching here.
const sitemapPaths = ['dist/sitemap-0.xml', 'dist/sitemap-spa.xml'];
const present = sitemapPaths.filter((p) => existsSync(p));
if (present.length === 0) {
  console.error(`ERROR: No page sitemap found. Tried: ${sitemapPaths.join(', ')}`);
  process.exit(1);
}

const built = present.map((p) => readFileSync(p, 'utf-8'));
const allUrls = [...new Set(built.flatMap((xml) => [...sitemapEntries(xml).keys()]))];

if (allUrls.length === 0) {
  console.error('ERROR: No <loc> URLs found in sitemap.');
  process.exit(1);
}

// Only what this deploy changed (scripts/lib/indexnow-changed.mjs). The site
// that is live while this build runs is the previous deploy: its sitemaps are
// the "before". INDEXNOW_ALL=1 submits every URL, for a manual first run.
let urls = allUrls;
if (process.env.INDEXNOW_ALL !== '1') {
  const live = [];
  for (const p of present) {
    const url = `https://${HOST}/${p.replace(/^dist\//, '')}`;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
      if (res.ok) live.push(await res.text());
      else console.log(`IndexNow: ${url} answered ${res.status}.`);
    } catch (err) {
      console.log(`IndexNow: could not read ${url} (${err.message}).`);
    }
  }
  if (live.length !== present.length) {
    console.log('IndexNow: skipped — the live sitemaps could not be read, so what changed is unknown.');
    process.exit(0);
  }
  urls = changedUrls(built, live);
  if (urls.length === 0) {
    console.log(`IndexNow: no URL is new or carries a new lastmod (${allUrls.length} checked). Nothing submitted.`);
    process.exit(0);
  }
}

console.log(`Found ${urls.length} changed URLs of ${allUrls.length} to submit.\n`);

const keyLocation = `https://${HOST}/${key}.txt`;

for (let i = 0; i < urls.length; i += BATCH_SIZE) {
  const batch = urls.slice(i, i + BATCH_SIZE);
  const batchNum = Math.floor(i / BATCH_SIZE) + 1;
  const totalBatches = Math.ceil(urls.length / BATCH_SIZE);

  const payload = { host: HOST, key, keyLocation, urlList: batch };

  console.log(`Submitting batch ${batchNum}/${totalBatches} (${batch.length} URLs)...`);

  try {
    const res = await fetch(INDEXNOW_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload),
    });

    if (res.ok || res.status === 202) {
      console.log(`  OK (${res.status})`);
    } else {
      const body = await res.text().catch(() => '');
      console.error(`  FAIL (${res.status}): ${body}`);
    }
  } catch (err) {
    console.error(`  FAIL: ${err.message}`);
  }
}

console.log('\nDone.');
