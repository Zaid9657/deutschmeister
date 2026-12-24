// Truthful <lastmod> for dist/sitemap-0.xml, taken from the pages themselves.
//
// astro.config.mjs builds this sitemap without lastmod on purpose: stamping the
// build time told crawlers on every deploy that all pages had changed. Its
// comment asks for "a real per-URL date map" before the field comes back. That
// map already exists in the build output: every grammar topic, guide and
// comparison page states its own dateModified in its JSON-LD (the database's
// updated_at, a guide's `updated`). This script copies that date into the
// sitemap, so the two can never disagree, and a page that states no date gets
// no lastmod at all.
//
// An Arabic page (/ar/…) is its counterpart's content in translation. It takes
// its own dateModified when it states one, else the counterpart's: the date the
// underlying content last changed, which never claims more freshness than the
// page has.
//
// Run by astro-site/build-arabic.mjs, the last step that writes the sitemap, so
// Netlify, CI and local builds all get it without a change to the build command.
//   node scripts/sitemap-lastmod.mjs [dist]

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const SITE = 'https://deutsch-meister.de';
const ISO_DAY = /^\d{4}-\d{2}-\d{2}/;

/** The newest dateModified a built page states in its JSON-LD (YYYY-MM-DD), or null. */
export function pageDateModified(html) {
  const days = [];
  const collect = (node) => {
    if (Array.isArray(node)) node.forEach(collect);
    else if (node && typeof node === 'object') {
      const value = node.dateModified;
      if (typeof value === 'string' && ISO_DAY.test(value)) days.push(value.slice(0, 10));
      Object.values(node).forEach(collect);
    }
  };
  for (const [, body] of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      collect(JSON.parse(body));
    } catch {
      // A block that does not parse states no date. check-built-html.mjs is what fails on it.
    }
  }
  return days.length ? days.sort().at(-1) : null;
}

/**
 * The sitemap with a <lastmod> on every URL whose page states a dateModified.
 * `readPage(path)` returns the built HTML of a site path ('/grammar/a1.1/x/') or null.
 * A date after `today` is left out: a sitemap must not date a page in the future.
 */
export function withLastmod(xml, readPage, today = new Date().toISOString().slice(0, 10)) {
  let stamped = 0;
  const out = xml.replace(/<url>([\s\S]*?)<\/url>/g, (whole, inner) => {
    const loc = inner.match(/<loc>([^<]+)<\/loc>/)?.[1]?.trim();
    const rest = inner.replace(/\s*<lastmod>[^<]*<\/lastmod>/g, '');
    if (!loc?.startsWith(`${SITE}/`)) return `<url>${rest}</url>`;
    const path = loc.slice(SITE.length);
    const own = readPage(path);
    let day = own ? pageDateModified(own) : null;
    if (!day && path.startsWith('/ar/')) {
      const source = readPage(path.slice(3));
      day = source ? pageDateModified(source) : null;
    }
    if (!day || day > today) return `<url>${rest}</url>`;
    stamped += 1;
    return `<url>${rest.replace(/(<loc>[^<]+<\/loc>)/, `$1<lastmod>${day}</lastmod>`)}</url>`;
  });
  return { xml: out, stamped };
}

/** Stamp <dist>/sitemap-0.xml in place. Returns how many URLs got a date. */
export function stampSitemap(dist = 'dist') {
  const file = join(dist, 'sitemap-0.xml');
  if (!existsSync(file)) return { stamped: 0, total: 0, skipped: true };
  const readPage = (path) => {
    const page = join(dist, path, 'index.html');
    return existsSync(page) ? readFileSync(page, 'utf8') : null;
  };
  const before = readFileSync(file, 'utf8');
  const { xml, stamped } = withLastmod(before, readPage);
  writeFileSync(file, xml);
  return { stamped, total: (before.match(/<url>/g) || []).length, skipped: false };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { stamped, total, skipped } = stampSitemap(process.argv[2] || 'dist');
  console.log(skipped ? 'sitemap-0.xml not found: nothing stamped' : `sitemap-0.xml: lastmod on ${stamped} of ${total} URLs (the pages that state a dateModified)`);
}
