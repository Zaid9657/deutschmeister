// Which URLs of a new build IndexNow should hear about: the ones that changed.
//
// scripts/ping-indexnow.mjs used to submit every URL of both sitemaps on every
// production deploy, whatever the deploy changed. IndexNow is a "this URL
// changed" signal; a host that keeps resubmitting unchanged URLs gets its
// submissions discounted. While the build runs, the site that is live is still
// the previous deploy, so its sitemaps are the "before" and dist/ is the
// "after". A URL is submitted when it is new, or when its <lastmod> is not the
// one the live sitemap carries. A URL without a <lastmod> on both sides states
// no change and is not submitted.

/** Map of <loc> → <lastmod> ('' when the entry has none) for one sitemap. */
export function sitemapEntries(xml) {
  const entries = new Map();
  for (const [, inner] of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = inner.match(/<loc>([^<]+)<\/loc>/)?.[1]?.trim();
    if (loc) entries.set(loc, inner.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1]?.trim() ?? '');
  }
  return entries;
}

/**
 * The URLs to submit, in sitemap order. `built` and `live` are arrays of sitemap XML.
 * `live` empty or unreadable means "we do not know what is live": nothing is
 * submitted, which is the safe side of a change signal.
 */
export function changedUrls(built, live) {
  const before = new Map(live.flatMap((xml) => [...sitemapEntries(xml)]));
  if (before.size === 0) return [];
  const changed = [];
  for (const [loc, lastmod] of new Map(built.flatMap((xml) => [...sitemapEntries(xml)]))) {
    if (!before.has(loc) || (lastmod && lastmod !== before.get(loc))) changed.push(loc);
  }
  return changed;
}
