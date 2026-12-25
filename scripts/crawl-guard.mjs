// Crawl and index guard for the BUILT site: can Google reach and index every URL
// we advertise?
//
// WHY THIS EXISTS. scripts/check-built-html.mjs checks that each page HAS a
// title, a description and an absolute canonical. It never checked that a page
// stays INDEXABLE. Any one of these would have shipped green until 2026-10-04:
//   - a noindex meta on the 125 sitemap-0.xml pages (only sitemap-spa.xml's 8
//     URLs were checked for noindex);
//   - every canonical pointing at "/" (a canonical only had to exist and start
//     with https://), which hands every deep page's ranking to the homepage;
//   - "Disallow: /" in robots.txt, or a Sitemap: line that names a missing file;
//   - an X-Robots-Tag: noindex header rule in netlify.toml matching real pages
//     (the one that exists, on /app.html, is correct: the shell is a duplicate).
// Each is a deindexing regression that no reviewer sees in a diff and no user
// sees on the page. The question was asked by hand on 2026-10-04 after signups
// went quiet ("did a release add a noindex, change a canonical, break robots.txt
// or the sitemap?"); the answer was no, and this module makes it a CI answer.
// (The 125 above is the 2026-10-04 count. The page count is not fixed: the
// built sitemap-0.xml is the measure, read it from the build, never from here.)
//
// The rule it enforces: every URL in every sitemap the robots.txt points at
// (1) is a built page, (2) carries no robots noindex, (3) names itself as its
// canonical, (4) is not disallowed for Googlebot or Bingbot, and (5) is not
// matched by a noindex header rule. tests/crawl-guard.test.mjs pins each case.
//
// Pure functions plus one entry point, checkCrawlability(), which
// check-built-html.mjs calls; nothing here writes to disk.

import { readFileSync, existsSync } from 'node:fs';
import { readdirSync, realpathSync, statSync } from 'node:fs';
import { join } from 'node:path';

export const SITE = 'https://deutsch-meister.de';

/** The crawlers whose robots.txt group is evaluated for every sitemap URL. */
export const CRAWLERS = ['Googlebot', 'Bingbot'];

const stripComments = (html) => html.replace(/<!--[\s\S]*?-->/g, ' ');

/** All <loc> values of a sitemap or sitemap index. */
export function sitemapLocs(xml) {
  return [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
}

/**
 * Parse robots.txt into groups (RFC 9309): consecutive user-agent lines open a
 * group, the allow/disallow lines after them belong to it. Sitemap lines are
 * global and collected separately.
 */
export function parseRobots(txt) {
  const groups = [];
  const sitemaps = [];
  let current = null;
  let lastWasAgent = false;
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, '').trim();
    const m = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const key = m[1].toLowerCase();
    const value = m[2].trim();
    if (key === 'sitemap') {
      sitemaps.push(value);
      continue;
    }
    if (key === 'user-agent') {
      if (!lastWasAgent) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (current && (key === 'allow' || key === 'disallow')) current.rules.push({ allow: key === 'allow', path: value });
  }
  return { groups, sitemaps };
}

function robotsPatternToRegExp(pattern) {
  const anchored = pattern.endsWith('$');
  const body = (anchored ? pattern.slice(0, -1) : pattern)
    .split('*')
    .map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*');
  return new RegExp(`^${body}${anchored ? '$' : ''}`);
}

/**
 * RFC 9309 evaluation: the crawler obeys the group naming it (product token,
 * case-insensitive), else the "*" group. Within the group the longest matching
 * rule wins and Allow wins a tie. An empty Disallow matches nothing.
 */
export function isDisallowed(robots, crawler, path) {
  const token = crawler.toLowerCase();
  const group =
    robots.groups.find((g) => g.agents.includes(token)) || robots.groups.find((g) => g.agents.includes('*'));
  if (!group) return false;
  let best = null;
  for (const rule of group.rules) {
    if (!rule.path) continue;
    if (!robotsPatternToRegExp(rule.path).test(path)) continue;
    const len = rule.path.length;
    if (!best || len > best.len || (len === best.len && rule.allow)) best = { len, allow: rule.allow };
  }
  return best ? !best.allow : false;
}

/**
 * Header rules (netlify.toml [[headers]] blocks and a dist/_headers file) that
 * send X-Robots-Tag with noindex or none, as { for, value } pairs.
 */
export function noindexHeaderRules(tomlText = '', headersFile = '') {
  const rules = [];
  for (const block of tomlText.split(/^\s*\[\[headers\]\]\s*$/m).slice(1)) {
    const body = block.split(/^\s*\[\[/m)[0];
    const forMatch = body.match(/^\s*for\s*=\s*"([^"]+)"/m);
    const tag = body.match(/^\s*X-Robots-Tag\s*=\s*"([^"]*)"/im);
    if (forMatch && tag && /noindex|none/i.test(tag[1])) rules.push({ for: forMatch[1], value: tag[1] });
  }
  let path = null;
  for (const raw of headersFile.split(/\r?\n/)) {
    if (!raw.trim() || raw.trim().startsWith('#')) continue;
    if (!/^\s/.test(raw)) {
      path = raw.trim();
      continue;
    }
    const m = raw.trim().match(/^X-Robots-Tag\s*:\s*(.*)$/i);
    if (path && m && /noindex|none/i.test(m[1])) rules.push({ for: path, value: m[1].trim() });
  }
  return rules;
}

/** Netlify path matching for header rules: "*" is a splat, ":name" one segment. */
export function headerPathMatches(pattern, path) {
  const body = pattern
    .split('*')
    .map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/:[A-Za-z_]\w*/g, '[^/]+'))
    .join('.*');
  return new RegExp(`^${body}$`).test(path);
}

/** The canonical hrefs and robots directives in a page's <head>. */
export function headSignals(html) {
  const head = stripComments(html).split(/<\/head>/i)[0];
  const tags = [...head.matchAll(/<(meta|link)\b[^>]*>/gi)].map((m) => m[0]);
  const attr = (tag, name) => {
    const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i'));
    return m ? (m[2] ?? m[3]) : null;
  };
  const canonicals = tags
    .filter((t) => /^<link/i.test(t) && (attr(t, 'rel') || '').toLowerCase() === 'canonical')
    .map((t) => attr(t, 'href') || '');
  const robots = tags
    .filter((t) => /^<meta/i.test(t) && /^(robots|googlebot|bingbot)$/i.test(attr(t, 'name') || ''))
    .map((t) => attr(t, 'content') || '');
  return { canonicals, robots };
}

// --- internal links (2026-10-07) ---------------------------------------------
// The sitemap half above asks whether Google can index every URL we advertise.
// The links half asks whether every same-site <a href> on every built page
// reaches a page WITHOUT a hop. CLAUDE.md's trailing-slash rule ("get them
// right or every link 301-hops") and its three-place route rule (a SPA route
// missing from the netlify.toml allow-list "returns a hard 404 in production")
// were pinned only for the guide registry (tests/guides.test.mjs) and the nav
// (tests/navigation.test.mjs); a link in a grammar lesson, a comparison page,
// the footer or a prerendered SPA page could 301 or 404 and ship green.
// Measured on the built dist of d7a70b04 (2026-10-07): 13,612 same-site links
// on 140 pages, 0 hops, 0 dead ends, so this is a rule at zero, not a list.
//
// Only real anchors count: <script> and <template> bodies are dropped before
// matching, because inline scripts build markup in strings (Layout.astro's
// course return bar writes '<a href="/course/' + level + '"…' on 130 pages),
// and such a fragment is not a link a crawler or a visitor follows.
//
// A link is resolved the way Netlify serves it: a built file first (also
// "/x" for a built x.html; a slashless link to a built directory is Netlify's
// pretty-URL 301), then the first netlify.toml [[redirects]] rule that matches
// (a 200 rewrite serves; a 301 or 302 is a hop; the 404 catch-all or no rule
// is a dead end). Paths under /.netlify/ (functions, Netlify's own endpoints)
// are not files in the build and are out of scope. Rules are matched leniently
// (trailing slash optional, ":name" one segment, "*" any rest, query
// conditions ignored), so an exotic rule can be missed. Known gap, left as is:
// an absolute link to http:// or www.deutsch-meister.de is checked by its path
// only, so the host hop (www -> apex, http -> https) itself is not reported.

/** netlify.toml [[redirects]] rules in file order, without host-qualified ones. */
export function redirectRules(tomlText = '') {
  const rules = [];
  for (const block of tomlText.split(/^\s*\[\[redirects\]\]\s*$/m).slice(1)) {
    const body = block.split(/^\s*\[\[?[a-z]/im)[0];
    const from = body.match(/^\s*from\s*=\s*"([^"]+)"/m)?.[1];
    const to = body.match(/^\s*to\s*=\s*"([^"]+)"/m)?.[1] || '';
    const status = Number(body.match(/^\s*status\s*=\s*(\d+)/m)?.[1] || 301);
    if (from && from.startsWith('/')) rules.push({ from, to, status });
  }
  return rules;
}

/** Netlify redirect matching: "*" is the rest of the path, ":name" one segment, trailing slash optional. */
export function redirectMatches(from, path) {
  const trimmed = from.length > 1 ? from.replace(/\/$/, '') : from;
  const body = trimmed
    .split('*')
    .map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/:[A-Za-z_]\w*/g, '[^/]+'))
    .join('.*');
  const splat = trimmed.endsWith('/*') ? `|^${body.slice(0, -('/.*'.length))}/?$` : '';
  return new RegExp(`^${body}/?$${splat}`).test(path);
}

/** A page without comments and without <script>/<template> bodies: what is left is markup a browser renders as is. */
const stripInert = (html) =>
  stripComments(html)
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, ' ')
    .replace(/<template\b[^>]*>[\s\S]*?<\/template\s*>/gi, ' ');

/** Same-site paths of every <a href> in a page (comments, scripts and templates ignored), resolved against the page's own path. */
export function linkPaths(html, pagePath = '/') {
  const out = [];
  for (const m of stripInert(html).matchAll(/<a\b[^>]*?\shref\s*=\s*("([^"]*)"|'([^']*)')/gi)) {
    const href = (m[2] ?? m[3] ?? '').replace(/&amp;/g, '&').trim();
    if (!href || /^(#|mailto:|tel:|javascript:|data:|sms:)/i.test(href)) continue;
    let url;
    try {
      url = new URL(href, `${SITE}${pagePath}`);
    } catch {
      continue;
    }
    if (url.hostname !== 'deutsch-meister.de' && url.hostname !== 'www.deutsch-meister.de') continue;
    let path = url.pathname;
    try {
      path = decodeURI(path);
    } catch {
      // keep the encoded form
    }
    out.push(path);
  }
  return out;
}

/**
 * How Netlify answers a same-site path: { ok: true, via } when it serves a page
 * without a hop, else { ok: false, why }.
 */
export function resolveLink(dist, rules, path) {
  const isFile = (rel) => {
    try {
      const file = join(dist, rel);
      // Netlify tells A1.1 from a1.1; the disk of a Mac does not. Compare the name on
      // disk, so that a link in the wrong case fails here as it does in production.
      return statSync(file).isFile() && realpathSync.native(file) === join(realpathSync.native(dist), rel);
    } catch {
      return false;
    }
  };
  if (path.startsWith('/.netlify/')) return { ok: true, via: 'netlify (out of scope)' };
  if (path === '/' || path.endsWith('/')) {
    if (isFile(join(path, 'index.html'))) return { ok: true, via: 'page' };
  } else {
    if (isFile(path)) return { ok: true, via: 'file' };
    if (isFile(`${path}.html`)) return { ok: true, via: 'file (.html)' };
    if (isFile(join(path, 'index.html'))) return { ok: false, why: `301-hops to ${path}/ (a built page needs its trailing slash)` };
  }
  const rule = rules.find((r) => redirectMatches(r.from, path));
  if (!rule) return { ok: false, why: 'is served by nothing (no built page, no netlify.toml rule)' };
  if (rule.status === 200) return { ok: true, via: `rewrite ${rule.from}` };
  if (rule.status === 404) return { ok: false, why: `is a 404 (netlify.toml ${rule.from} -> ${rule.to})` };
  return { ok: false, why: `${rule.status}-hops to ${rule.to} (netlify.toml ${rule.from})` };
}

/** Every HTML file under dist, as paths relative to it. */
function htmlFiles(dist, rel = '') {
  let entries = [];
  try {
    entries = readdirSync(join(dist, rel), { withFileTypes: true });
  } catch {
    return [];
  }
  return entries.flatMap((e) => {
    const child = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) return htmlFiles(dist, child);
    return e.name.endsWith('.html') ? [child] : [];
  });
}

/**
 * Check every same-site link on every built page. Returns
 * { fail: string[], pages, links } — one failure per distinct (target, reason),
 * naming up to three pages that carry it.
 */
export function checkInternalLinks(dist, { tomlText = '' } = {}) {
  const rules = redirectRules(tomlText);
  const verdicts = new Map();
  const bad = new Map();
  let links = 0;
  const pages = htmlFiles(dist);
  for (const rel of pages) {
    const pagePath = rel === 'index.html' ? '/' : `/${rel.replace(/(^|\/)index\.html$/, '$1')}`;
    for (const path of linkPaths(readFileSync(join(dist, rel), 'utf8'), pagePath)) {
      links += 1;
      if (!verdicts.has(path)) verdicts.set(path, resolveLink(dist, rules, path));
      const v = verdicts.get(path);
      if (v.ok) continue;
      if (!bad.has(path)) bad.set(path, { why: v.why, on: new Set() });
      bad.get(path).on.add(pagePath);
    }
  }
  const fail = [...bad.entries()].map(([path, { why, on }]) => {
    const list = [...on];
    const more = list.length > 3 ? ` and ${list.length - 3} more` : '';
    return `internal link ${path} ${why}; linked from ${list.slice(0, 3).join(', ')}${more}`;
  });
  return { fail, pages: pages.length, links };
}

/** dist file for a same-site URL ("/a/" -> a/index.html, "/" -> index.html). */
export function fileForUrl(dist, url) {
  const path = url.slice(SITE.length) || '/';
  if (path.endsWith('/')) return join(dist, path, 'index.html');
  return join(dist, path);
}

/**
 * The urlsets of every sitemap robots.txt names, sitemap indexes expanded into
 * their children, as [{ name, locs }]. A sitemap off-site or missing from the
 * build is reported through `note(where, msg)`.
 */
export function sitemapUrlsets(dist, robots, note = () => {}) {
  const urlsets = [];
  const queue = robots.sitemaps.map((s) => ({ loc: s, from: 'robots.txt' }));
  const seen = new Set();
  while (queue.length) {
    const { loc, from } = queue.shift();
    if (seen.has(loc)) continue;
    seen.add(loc);
    if (!loc.startsWith(`${SITE}/`)) {
      note(from, `sitemap ${loc} is not on ${SITE}`);
      continue;
    }
    const file = fileForUrl(dist, loc);
    if (!existsSync(file)) {
      note(from, `sitemap ${loc} is not in the build`);
      continue;
    }
    const xml = readFileSync(file, 'utf8');
    const name = loc.slice(SITE.length + 1);
    if (/<sitemapindex[\s>]/i.test(xml)) {
      for (const child of sitemapLocs(xml)) queue.push({ loc: child, from: name });
    } else {
      urlsets.push({ name, locs: sitemapLocs(xml) });
    }
  }
  return urlsets;
}

/**
 * Check a built dist. Returns { fail: string[], checked: number }, where
 * `checked` is the number of sitemap URLs evaluated.
 */
export function checkCrawlability(dist, { tomlText = '' } = {}) {
  const fail = [];
  const note = (where, msg) => fail.push(`${where}: ${msg}`);

  const robotsFile = join(dist, 'robots.txt');
  if (!existsSync(robotsFile)) {
    note('robots.txt', 'missing from the build');
    return { fail, checked: 0 };
  }
  const robots = parseRobots(readFileSync(robotsFile, 'utf8'));
  if (robots.sitemaps.length === 0) note('robots.txt', 'names no Sitemap:');

  const headersFile = existsSync(join(dist, '_headers')) ? readFileSync(join(dist, '_headers'), 'utf8') : '';
  const headerRules = noindexHeaderRules(tomlText, headersFile);

  const urlsets = sitemapUrlsets(dist, robots, note);

  let checked = 0;
  for (const { name, locs } of urlsets) {
    for (const loc of locs) {
      checked += 1;
      if (!loc.startsWith(SITE)) {
        note(name, `${loc} is not on ${SITE}`);
        continue;
      }
      const path = loc.slice(SITE.length) || '/';
      for (const crawler of CRAWLERS) {
        if (isDisallowed(robots, crawler, path)) note(name, `${loc} is disallowed for ${crawler} by robots.txt`);
      }
      for (const rule of headerRules) {
        if (headerPathMatches(rule.for, path)) note(name, `${loc} gets X-Robots-Tag "${rule.value}" from the header rule for ${rule.for}`);
      }
      const file = fileForUrl(dist, loc);
      if (!existsSync(file)) {
        note(name, `${loc} has no built page`);
        continue;
      }
      const { canonicals, robots: directives } = headSignals(readFileSync(file, 'utf8'));
      const blocking = directives.find((d) => /noindex|none/i.test(d));
      if (blocking) note(name, `${loc} is listed but its robots meta says "${blocking}"`);
      if (canonicals.length !== 1) note(name, `${loc} has ${canonicals.length} canonical links, expected 1`);
      else if (canonicals[0] !== loc) note(name, `${loc} names ${canonicals[0]} as its canonical, expected itself`);
    }
  }
  if (urlsets.length && checked === 0) note('sitemaps', 'list no URLs');
  // Every same-site link on every built page reaches a page without a hop (above).
  for (const msg of checkInternalLinks(dist, { tomlText }).fail) fail.push(msg);
  return { fail, checked };
}

// --- index budget (2026-11-15) -----------------------------------------------
// Search Console (read 2026-11-11): 33 pages indexed, 96 "discovered – currently
// not indexed", 27 "crawled – currently not indexed". The causes this half pins:
//   1. parameter copies of real pages: about 800 /analyze/?s=<sentence> links
//      from the grammar examples, and ?ref=…&utm_* on every on-site door.
//      robots.txt disallows those shapes; the X-Ray sentence links are nofollow.
//   2. six thin, near-identical "Coming next" course pages: noindex, and out of
//      every sitemap (astro-site/src/lib/sitemapFilter.js).
//   3. grammar exercises that lived only in a React island (client:visible,
//      locked above A1.1 at build time): the first questions of each set are
//      plain HTML in the served page, marked data-static-exercise.
// tests/index-budget.test.mjs pins each case.

/** Path + query shapes our own links emit; robots.txt must disallow every one. */
export const PARAMETER_SAMPLES = [
  '/analyze/?s=Ich%20bin%20m%C3%BCde.',
  '/analyze?s=Hallo',
  '/signup?ref=grammar&utm_medium=onsite&utm_content=nouns-gender',
  '/course/a1.1?ref=xray&utm_medium=onsite',
  '/pricing/?ref=leitfaden&utm_medium=onsite&utm_content=telc-b1',
  '/?utm_source=telegram&utm_medium=social&utm_campaign=a11-free',
  '/pricing/?plan=pro&utm_source=email&utm_medium=lifecycle',
  '/course/a1.1/l/4?next=1&ref=level-lock',
];

/** The value of attribute `name` in one start tag, or null. */
function tagAttr(tag, name) {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i'));
  return m ? (m[2] ?? m[3]) : null;
}

const XRAY_SENTENCE_HREF = /^(?:https?:\/\/(?:www\.)?deutsch-meister\.de)?\/analyze\/?\?s=/i;
const GRAMMAR_TOPIC_PAGE = /^grammar\/[^/]+\/[^/]+\/index\.html$/;

/**
 * Check a built dist against the three causes above. `comingSoonCoursePaths`
 * are site paths ("/courses/a2-1/") of the levels in COMING_SOON_LEVELS.
 * Returns { fail, xrayLinks, grammarPages, previewed }.
 */
export function checkIndexBudget(dist, { comingSoonCoursePaths = [] } = {}) {
  const fail = [];
  const note = (where, msg) => fail.push(`${where}: ${msg}`);

  const robotsFile = join(dist, 'robots.txt');
  const robots = existsSync(robotsFile) ? parseRobots(readFileSync(robotsFile, 'utf8')) : null;
  if (!robots) note('robots.txt', 'missing from the build');
  for (const sample of robots ? PARAMETER_SAMPLES : []) {
    for (const crawler of CRAWLERS) {
      if (!isDisallowed(robots, crawler, sample)) note('robots.txt', `${sample} is crawlable for ${crawler}; parameter copies of real pages must be disallowed`);
    }
  }

  let xrayLinks = 0;
  let grammarPages = 0;
  let previewed = 0;
  for (const rel of htmlFiles(dist)) {
    const html = stripInert(readFileSync(join(dist, rel), 'utf8'));
    for (const [tag] of html.matchAll(/<a\b[^>]*>/gi)) {
      const href = (tagAttr(tag, 'href') || '').replace(/&amp;/g, '&');
      if (!XRAY_SENTENCE_HREF.test(href)) continue;
      xrayLinks += 1;
      if (!/(^|\s)nofollow(\s|$)/i.test(tagAttr(tag, 'rel') || '')) note(rel, `links ${href.slice(0, 60)} without rel="nofollow"`);
    }
    if (!GRAMMAR_TOPIC_PAGE.test(rel) || !/\sid="practice"/.test(html)) continue;
    grammarPages += 1;
    if (/<[a-z]+\b[^>]*\sdata-static-exercise[\s>=]/i.test(html)) previewed += 1;
    else note(rel, 'has practice exercises but none of them in the static HTML (data-static-exercise)');
  }

  const listed = new Set();
  if (robots) for (const { locs } of sitemapUrlsets(dist, robots)) for (const loc of locs) listed.add(loc);
  for (const path of comingSoonCoursePaths) {
    const file = fileForUrl(dist, `${SITE}${path}`);
    if (!existsSync(file)) {
      note(path, 'coming-soon course page is missing from the build');
      continue;
    }
    const { robots: directives } = headSignals(readFileSync(file, 'utf8'));
    if (!directives.some((d) => /noindex/i.test(d))) note(path, 'coming-soon course page is indexable; it must be noindex until the level leaves COMING_SOON_LEVELS');
    if (listed.has(`${SITE}${path}`)) note(path, 'coming-soon course page is listed in a sitemap');
  }
  return { fail, xrayLinks, grammarPages, previewed };
}
