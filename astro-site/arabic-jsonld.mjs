// Structured data for the Arabic counterparts (/ar/…).
//
// Until 2026-12-24 build-arabic.mjs deleted every JSON-LD block from an Arabic
// page: the blocks held German or English text and German URLs, and a page
// whose markup contradicts what it shows is worse than a page with none. The
// cost was that 136 indexable pages told a search engine nothing about what
// they are (no breadcrumb, no article, no FAQ).
//
// This module rewrites the blocks instead, with one rule: an Arabic page states
// in its markup only what it also shows in Arabic.
//
//   - text is taken from the same catalogue that translates the visible page
//     (`lookup`), so markup and page cannot drift apart;
//   - a FAQ entry is kept only when its question AND its answer are translated;
//     a FAQPage with no such entry is dropped;
//   - a page-level item (Article, LearningResource, WebPage, CollectionPage,
//     Course, Product) must end up with an Arabic name or headline, taken from
//     the catalogue or else from the page's own translated <title>; otherwise
//     it is dropped;
//   - URLs that have an Arabic counterpart point to it, and inLanguage is "ar";
//   - who publishes the site does not change with the language: WebSite and
//     Organization items and nested publisher/provider/author objects pass
//     through untouched.
//
// Pure and dependency-free, so tests/arabic-jsonld.test.mjs can exercise it
// without a build.

const TEXT_KEYS = new Set(['name', 'headline', 'description', 'text', 'alternateName']);
// Subtrees that describe the publisher, not the page. Never translated, never re-addressed.
const FIXED_KEYS = new Set(['publisher', 'provider', 'author', 'founder', 'contactPoint', 'offers', 'logo', 'image', 'sameAs', '@id', '@context']);
const SITE_TYPES = new Set(['WebSite', 'Organization']);
const PAGE_TYPES = new Set(['Article', 'LearningResource', 'WebPage', 'CollectionPage', 'Course', 'Product']);

const hasArabic = (s) => typeof s === 'string' && /[\u0600-\u06FF]/.test(s);
const hasLatinWord = (s) => typeof s === 'string' && /[A-Za-zÄÖÜäöüß]{3}/.test(s);
const typesOf = (item) => [].concat(item?.['@type'] ?? []);

/** JSON for a <script> element: "<" may not appear literally. */
export const scriptJson = (value) => JSON.stringify(value).replace(/</g, '\\u003c');

/** The JSON-LD blocks of a built page, parsed. A block that does not parse is skipped. */
export function readJsonLd(html) {
  const out = [];
  for (const m of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    try { out.push(JSON.parse(m[1])); } catch { /* the German page's own check reports it */ }
  }
  return out;
}

/**
 * @param blocks  parsed JSON-LD blocks of the German/English page
 * @param opts.origin       'https://deutsch-meister.de'
 * @param opts.routes       Set of paths that have an Arabic counterpart ('/grammar/a1.1/x/')
 * @param opts.lookup       (string) => Arabic string or null; must not count as "untranslated"
 * @param opts.title        the Arabic page's own <title> (used when a name has no catalogue entry)
 * @param opts.description  the Arabic page's own meta description
 * @returns the blocks to embed in the Arabic page (possibly none)
 */
export function arabicJsonLd(blocks, { origin, routes, lookup, title = '', description = '' }) {
  const address = (value) => {
    if (typeof value !== 'string' || !value.startsWith(origin + '/')) return value;
    let url;
    try { url = new URL(value); } catch { return value; }
    if (url.pathname.startsWith('/ar/') || !routes.has(url.pathname)) return value;
    return origin + '/ar' + url.pathname + url.search + url.hash;
  };
  // Arabic from the catalogue, else the original when it holds no word to translate ("A1.1").
  const strict = (s) => (typeof s === 'string' ? lookup(s) || (hasLatinWord(s) ? null : s) : null);

  const deep = (value, key) => {
    if (FIXED_KEYS.has(key)) return value;
    if (key === 'inLanguage') return 'ar';
    if (typeof value === 'string') return TEXT_KEYS.has(key) ? lookup(value) || value : address(value);
    if (Array.isArray(value)) return value.map((v) => deep(v, key));
    if (value && typeof value === 'object') {
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, deep(v, k)]));
    }
    return value;
  };

  const faq = (item) => {
    const kept = [].concat(item.mainEntity ?? []).map((q) => {
      const name = strict(q?.name);
      const text = strict(q?.acceptedAnswer?.text);
      return name && text ? { ...q, name, acceptedAnswer: { ...q.acceptedAnswer, text } } : null;
    }).filter(Boolean);
    return kept.length ? { ...item, mainEntity: kept } : null;
  };

  const convert = (item) => {
    if (!item || typeof item !== 'object') return null;
    const types = typesOf(item);
    if (types.some((t) => SITE_TYPES.has(t))) return item;
    if (types.includes('FAQPage')) return faq(item);
    const out = deep(item, '');
    if (types.some((t) => PAGE_TYPES.has(t))) {
      for (const key of ['name', 'headline']) {
        if (key in out && !hasArabic(out[key]) && hasLatinWord(out[key]) && hasArabic(title)) out[key] = title;
      }
      if ('description' in out && !hasArabic(out.description) && hasLatinWord(out.description)) {
        if (hasArabic(description)) out.description = description; else delete out.description;
      }
      if (!hasArabic(out.name) && !hasArabic(out.headline)) return null;
    }
    return out;
  };

  const result = [];
  for (const block of blocks) {
    if (Array.isArray(block)) {
      const items = block.map(convert).filter(Boolean);
      if (items.length) result.push(items);
    } else if (block && Array.isArray(block['@graph'])) {
      const items = block['@graph'].map(convert).filter(Boolean);
      if (items.length) result.push({ ...block, '@graph': items });
    } else {
      const item = convert(block);
      if (item) result.push(item);
    }
  }
  return result;
}
