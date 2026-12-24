// Structured-data guard: every JSON-LD block of every built page, read the way
// a search engine reads it.
//
// Why it exists. The built pages carry about 340 JSON-LD items (breadcrumbs,
// FAQ pages, articles, courses) and from 2026-12-24 the Arabic counterparts
// carry rewritten copies. Until then nothing in CI read any of it: a block that
// did not parse, a FAQ whose answer was empty, a breadcrumb without an address
// would have shipped silently, and the weekly health check would have found it
// on the live website a week later. Rich results are withheld for exactly these
// defects, without an error anywhere.
//
// What it checks is the part of Google's structured-data requirements that can
// be decided from the file alone: the block parses, names schema.org, and each
// item has the properties its type cannot do without. It is deliberately not a
// full validator and needs no package.
//
// For a page under /ar/ it also holds the rule of astro-site/arabic-jsonld.mjs:
// markup in Arabic, addresses pointing at the Arabic counterpart.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const SITE = 'https://deutsch-meister.de';
const text = (v) => typeof v === 'string' && v.trim().length > 0;
const absolute = (v) => typeof v === 'string' && /^https:\/\/[^\s]+$/.test(v);
const isoDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}(T[\d:.]+(Z|[+-]\d{2}:\d{2})?)?$/.test(v);
const typesOf = (item) => [].concat(item?.['@type'] ?? []);
const hasArabic = (s) => typeof s === 'string' && /[\u0600-\u06FF]/.test(s);

/** The JSON-LD blocks of a page: [{ raw, json | null }]. */
export function jsonLdBlocks(html) {
  return [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => {
    try { return { raw: m[1], json: JSON.parse(m[1]) }; } catch { return { raw: m[1], json: null }; }
  });
}

/** Top-level items of a block: an array, a @graph, or one item. */
export function itemsOf(json) {
  if (Array.isArray(json)) return json;
  if (json && Array.isArray(json['@graph'])) return json['@graph'];
  return json ? [json] : [];
}

/** Problems of one item, as short sentences. Empty when the item is sound. */
export function itemProblems(item) {
  const problems = [];
  const types = typesOf(item);
  if (types.length === 0) return ['an item has no @type'];
  const label = types.join('+');
  const need = (ok, what) => { if (!ok) problems.push(`${label}: ${what}`); };

  if (types.includes('FAQPage')) {
    const questions = [].concat(item.mainEntity ?? []);
    need(questions.length > 0, 'no question in mainEntity');
    questions.forEach((q, i) => {
      need(text(q?.name), `question ${i + 1} has no name`);
      need(text(q?.acceptedAnswer?.text), `question ${i + 1} has no answer text`);
    });
  }
  if (types.includes('BreadcrumbList')) {
    const crumbs = [].concat(item.itemListElement ?? []);
    need(crumbs.length > 0, 'no itemListElement');
    crumbs.forEach((c, i) => {
      need(Number.isInteger(c?.position), `crumb ${i + 1} has no position`);
      const address = typeof c?.item === 'string' ? c.item : c?.item?.['@id'];
      const name = c?.name ?? c?.item?.name;
      need(text(name), `crumb ${i + 1} has no name`);
      // Only the last crumb (the page itself) may omit its address.
      if (i < crumbs.length - 1 || address !== undefined) need(absolute(address), `crumb ${i + 1} has no absolute address`);
    });
  }
  if (types.includes('Article')) {
    need(text(item.headline), 'no headline');
    for (const key of ['datePublished', 'dateModified']) {
      if (key in item) need(isoDate(item[key]), `${key} is not an ISO date (${JSON.stringify(item[key])})`);
    }
    need(text([].concat(item.author ?? [])[0]?.name), 'no author name');
  }
  if (types.includes('Course')) {
    need(text(item.name), 'no name');
    need(text(item.description), 'no description');
    need(text(item.provider?.name), 'no provider name');
  }
  if (types.includes('Product')) {
    need(text(item.name), 'no name');
    for (const offer of [].concat(item.offers ?? [])) {
      need(offer?.price !== undefined && offer?.price !== '', 'an offer has no price');
      need(text(offer?.priceCurrency), 'an offer has no priceCurrency');
    }
  }
  if (types.includes('Organization') || types.includes('WebSite')) {
    need(text(item.name), 'no name');
    need(absolute(item.url), 'no absolute url');
  }
  if (types.includes('WebPage') || types.includes('CollectionPage')) need(text(item.name), 'no name');
  if ('url' in item) need(absolute(item.url), `url is not absolute (${JSON.stringify(item.url)})`);
  return problems;
}

/** Problems that apply only to a page under /ar/. `hasArabicPage(path)` says whether /ar + path exists. */
export function arabicItemProblems(item, hasArabicPage) {
  const problems = [];
  const types = typesOf(item);
  const label = types.join('+');
  if (types.includes('WebSite') || types.includes('Organization')) return problems;
  if ('inLanguage' in item && item.inLanguage !== 'ar') problems.push(`${label}: inLanguage is ${JSON.stringify(item.inLanguage)} on an Arabic page`);
  const addresses = [];
  if (typeof item.url === 'string') addresses.push(item.url);
  for (const crumb of [].concat(item.itemListElement ?? [])) if (typeof crumb?.item === 'string') addresses.push(crumb.item);
  for (const address of addresses) {
    if (!address.startsWith(SITE + '/')) continue;
    const path = new URL(address).pathname;
    if (!path.startsWith('/ar/') && hasArabicPage(path)) problems.push(`${label}: ${address} has an Arabic counterpart but the markup points at the original`);
  }
  if (types.includes('FAQPage')) {
    [].concat(item.mainEntity ?? []).forEach((q, i) => {
      if (!hasArabic(q?.name) || !hasArabic(q?.acceptedAnswer?.text)) problems.push(`${label}: question ${i + 1} is not in Arabic`);
    });
  }
  if (types.some((t) => ['Article', 'LearningResource', 'WebPage', 'CollectionPage', 'Course', 'Product'].includes(t))) {
    if (!hasArabic(item.name) && !hasArabic(item.headline)) problems.push(`${label}: neither name nor headline is in Arabic`);
  }
  return problems;
}

/** Problems of one built page. `page` is its path inside dist ('ar/grammar/index.html'). */
export function pageProblems(html, page, hasArabicPage = () => false) {
  const problems = [];
  const arabic = page.startsWith('ar/');
  jsonLdBlocks(html).forEach((block, i) => {
    if (block.json === null) { problems.push(`JSON-LD block ${i + 1} does not parse`); return; }
    const context = Array.isArray(block.json) ? block.json[0]?.['@context'] : block.json['@context'];
    if (!/^https?:\/\/schema\.org\/?$/.test(context ?? '')) problems.push(`JSON-LD block ${i + 1} does not name schema.org as its @context`);
    for (const item of itemsOf(block.json)) {
      problems.push(...itemProblems(item));
      if (arabic) problems.push(...arabicItemProblems(item, hasArabicPage));
    }
  });
  return problems;
}

/** Every *.html under dist. Returns { pages, blocks, arabicPagesWithData, fail }. */
export function checkStructuredData(dist) {
  const fail = [];
  let pages = 0;
  let blocks = 0;
  let arabicPagesWithData = 0;
  const hasArabicPage = (path) => existsSync(join(dist, 'ar', path, 'index.html'));
  const walk = (dir) => {
    for (const entry of readdirSync(join(dist, dir), { withFileTypes: true })) {
      const rel = dir ? `${dir}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        if (rel === '_astro' || rel === 'assets') continue;
        walk(rel);
      } else if (entry.name.endsWith('.html')) {
        const html = readFileSync(join(dist, rel), 'utf8');
        const count = jsonLdBlocks(html).length;
        pages += 1;
        blocks += count;
        if (count && rel.startsWith('ar/')) arabicPagesWithData += 1;
        for (const problem of pageProblems(html, rel, hasArabicPage)) fail.push(`${rel}: structured data: ${problem}`);
      }
    }
  };
  walk('');
  return { pages, blocks, arabicPagesWithData, fail };
}
