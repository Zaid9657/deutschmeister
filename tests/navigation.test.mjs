// Guard suite for THE navigation registry (src/data/navigation.js).
//
// The three-place route rule and the trailing-slash classes (CLAUDE.md) were
// enforced by hand in three different navs until the renovation; this suite
// makes the registry the checked source of truth:
//
//   1. Every 'spa' href resolves to a real <Route> in src/App.jsx, and its
//      base path is rewritten to /app.html in netlify.toml (or it 404s in
//      production — the three-place rule).
//   2. Every 'static' href points into an Astro-served prefix and ends in '/'.
//   3. Prerendered SPA routes carry the trailing slash; plain SPA rewrites
//      don't (the three trailing-slash cases, in data instead of folklore).
//   4. Both renderers actually import the registry — a nav rebuilt from
//      hardcoded links would pass every other check while drifting.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { NAV_GROUPS, FOOTER_GROUPS, LEGAL_LINKS, ALL_NAV_ITEMS, SOCIAL_LINKS, YOUTUBE_CHANNEL_URL, INSTAGRAM_URL, FACEBOOK_URL, TELEGRAM_URL } from '../src/data/navigation.js';
import { ORGANIZATION_FULL } from '../src/data/organization.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const appSrc = readFileSync(join(root, 'src/App.jsx'), 'utf8');
const netlifyToml = readFileSync(join(root, 'netlify.toml'), 'utf8');
const navbarSrc = readFileSync(join(root, 'src/components/Navbar.jsx'), 'utf8');
const footerSrc = readFileSync(join(root, 'src/components/Footer.jsx'), 'utf8');
const layoutSrc = readFileSync(join(root, 'astro-site/src/layouts/Layout.astro'), 'utf8');
const prerenderSrc = readFileSync(join(root, 'scripts/prerender-spa-routes.mjs'), 'utf8');

// Routes the SPA serves, from App.jsx
const spaRoutes = [...appSrc.matchAll(/path="([^"]+)"/g)].map((m) => m[1]);

// Paths netlify.toml rewrites to the app shell
const appShellRewrites = new Set(
  [...netlifyToml.matchAll(/from = "([^"]+)"\s*\n\s*to = "\/app\.html"/g)].map((m) => m[1])
);

// The prerendered SPA routes (trailing-slash class 2), from the script itself
const prerendered = new Set(
  [...prerenderSrc.matchAll(/^\s*path:\s*'([^']+)'/gm)].map((m) => m[1])
);

// Prefixes served by the Astro build (trailing-slash class 1)
const ASTRO_PREFIXES = ['/courses', '/grammar', '/pricing', '/leitfaden', '/pruefung', '/vergleich', '/privacy', '/impressum', '/widerruf', '/verkaufsbedingungen', '/share-your-story'];

const spaItems = ALL_NAV_ITEMS.filter((i) => i.kind === 'spa');
const staticItems = ALL_NAV_ITEMS.filter((i) => i.kind === 'static');

test('registry items are well-formed', () => {
  for (const item of ALL_NAV_ITEMS) {
    assert.match(item.href, /^\//, `href must be root-relative: ${item.href}`);
    assert.ok(['spa', 'static'].includes(item.kind), `bad kind on ${item.href}`);
    assert.ok(item.labelEn && item.labelDe, `labels missing on ${item.href}`);
  }
  for (const item of NAV_GROUPS.flatMap((g) => g.items)) {
    assert.ok(['any', 'authed', 'anon'].includes(item.auth), `bad auth on ${item.href}`);
  }
});

test("every 'spa' href has a real route in App.jsx", () => {
  for (const item of spaItems) {
    const base = item.href.replace(/\/$/, '');
    assert.ok(
      spaRoutes.includes(base),
      `${item.href} has no <Route path="${base}"> in App.jsx`
    );
  }
});

test("every 'spa' href is in the netlify.toml app-shell allow-list (three-place rule)", () => {
  for (const item of spaItems) {
    const base = item.href.replace(/\/$/, '');
    const slashed = `${base}/`;
    assert.ok(
      appShellRewrites.has(base) || appShellRewrites.has(slashed) || prerendered.has(base),
      `${item.href} is neither rewritten to /app.html nor prerendered — hard 404 in production`
    );
  }
});

test('trailing slashes follow the three classes', () => {
  for (const item of staticItems) {
    assert.ok(item.href.endsWith('/'), `Astro-served ${item.href} must end in '/'`);
  }
  for (const item of spaItems) {
    const base = item.href.replace(/\/$/, '');
    if (prerendered.has(base)) {
      assert.ok(item.href.endsWith('/'), `prerendered ${item.href} must end in '/'`);
    } else {
      assert.ok(!item.href.endsWith('/'), `plain SPA route ${item.href} must NOT end in '/'`);
    }
  }
});

test("every 'static' href points into an Astro-served prefix", () => {
  for (const item of staticItems) {
    assert.ok(
      ASTRO_PREFIXES.some((p) => item.href === `${p}/` || item.href.startsWith(`${p}/`)),
      `${item.href} is marked 'static' but no Astro prefix serves it`
    );
  }
});

test('both renderers and the footer import the registry', () => {
  assert.match(navbarSrc, /from '\.\.\/data\/navigation'/, 'Navbar.jsx must render from the registry');
  assert.match(footerSrc, /from '\.\.\/data\/navigation'/, 'Footer.jsx must render from the registry');
  assert.match(layoutSrc, /from '\.\.\/data\/navigation\.js'/, 'Layout.astro must render from the registry');
});

test('the footer reaches the guides, FAQ and legal pages (the old orphans)', () => {
  const hrefs = [...FOOTER_GROUPS.flatMap((g) => g.items), ...LEGAL_LINKS].map((i) => i.href);
  for (const required of ['/leitfaden/', '/leitfaden/telc-b1/', '/vergleich/', '/faq/', '/ueber-uns/', '/privacy/', '/impressum/', '/vocabulary']) {
    assert.ok(hrefs.includes(required), `footer lost ${required}`);
  }
});

test('vocabulary is in the main nav (1,935 words were orphaned without it)', () => {
  const learnItems = NAV_GROUPS.find((g) => g.key === 'learn').items;
  assert.ok(learnItems.some((i) => i.href === '/vocabulary'), 'vocabulary missing from the learn group');
});

test('the SPA carries no grammar or vergleich routes (Astro owns those URLs)', () => {
  assert.ok(!spaRoutes.some((r) => r.startsWith('/grammar')), 'a /grammar route crept back into App.jsx');
  assert.ok(!spaRoutes.some((r) => r.startsWith('/vergleich')), 'a /vergleich route crept back into App.jsx');
});

// ─── Off-site channels ───────────────────────────────────────────────────────
// The YouTube URL was retyped at five call sites. A viewer sent to a dead
// handle is a subscriber lost, so the literal lives in the registry and these
// checks fail the build if a copy reappears or the URL drifts.

test('the YouTube channel URL is canonical and tracker-free', () => {
  assert.equal(YOUTUBE_CHANNEL_URL, 'https://www.youtube.com/@deutschmeister_de');
  assert.ok(!YOUTUBE_CHANNEL_URL.includes('?'), 'share links carry a ?si= tracker — strip it');
  assert.ok(!YOUTUBE_CHANNEL_URL.endsWith('/'), 'trailing slash makes YouTube 301-hop');
  const yt = SOCIAL_LINKS.find((i) => i.key === 'youtube');
  assert.ok(yt, 'SOCIAL_LINKS lost the YouTube channel');
  assert.equal(yt.href, YOUTUBE_CHANNEL_URL);
  assert.equal(yt.kind, 'external');
  assert.ok(yt.labelEn && yt.labelDe, 'YouTube link needs both labels');
});

test('Instagram and Facebook are listed, canonical and tracker-free', () => {
  assert.equal(INSTAGRAM_URL, 'https://www.instagram.com/deutschmeisterde/');
  assert.equal(FACEBOOK_URL, 'https://www.facebook.com/1232346926638010');
  for (const [key, url] of [['instagram', INSTAGRAM_URL], ['facebook', FACEBOOK_URL]]) {
    assert.ok(!url.includes('?'), `${key} URL carries a query string (igsh=/mibextid= trackers) — strip it`);
    const item = SOCIAL_LINKS.find((i) => i.key === key);
    assert.ok(item, `SOCIAL_LINKS lost ${key}`);
    assert.equal(item.href, url);
    assert.equal(item.kind, 'external');
    assert.ok(item.labelEn && item.labelDe, `${key} link needs both labels`);
  }
});

test('Telegram is the owner-confirmed channel, canonical and tracker-free', () => {
  // t.me/deutschmeister (no "de") is someone else's; ours is DeutschMeisterde.
  assert.equal(TELEGRAM_URL, 'https://t.me/DeutschMeisterde');
  const item = SOCIAL_LINKS.find((i) => i.key === 'telegram');
  assert.ok(item, 'SOCIAL_LINKS lost Telegram');
  assert.equal(item.href, TELEGRAM_URL);
  assert.equal(item.kind, 'external');
  assert.ok(item.labelEn && item.labelDe, 'Telegram link needs both labels');
});

test('every off-site channel has a footer icon on both front ends', () => {
  const iconsSrc = readFileSync(join(root, 'src/components/socialIcons.js'), 'utf8');
  assert.match(footerSrc, /SOCIAL_ICONS\[item\.key\]/, 'Footer.jsx draws the shared icon map');
  for (const { key } of SOCIAL_LINKS) {
    assert.match(iconsSrc, new RegExp(`\\b${key}:`), `socialIcons.js SOCIAL_ICONS has no icon for ${key}`);
    assert.match(layoutSrc, new RegExp(`item\\.key === '${key}'`), `Layout.astro draws no icon for ${key}`);
  }
});

test('the Organization sameAs lists every off-site channel', () => {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  for (const { href } of SOCIAL_LINKS) {
    assert.ok(ORGANIZATION_FULL.sameAs.includes(href), `organization.js sameAs is missing ${href}`);
    assert.ok(html.includes(`"${href}"`), `index.html Organization JSON-LD is missing ${href}`);
  }
});

test('SOCIAL_LINKS stays out of ALL_NAV_ITEMS (those are root-relative only)', () => {
  for (const item of ALL_NAV_ITEMS) {
    assert.ok(item.kind !== 'external', `external link ${item.href} must not be in ALL_NAV_ITEMS`);
  }
});

test('both footers render the off-site channels', () => {
  assert.match(footerSrc, /SOCIAL_LINKS/, 'SPA Footer.jsx must render SOCIAL_LINKS');
  assert.match(layoutSrc, /SOCIAL_LINKS/, 'Layout.astro must render SOCIAL_LINKS');
});

test('no source file retypes a channel URL (registry + index.html only)', () => {
  const scan = ['src', 'astro-site/src'];
  const allowed = new Set(['src/data/navigation.js', 'astro-site/src/data/navigation.js']);
  const offenders = [];
  const walk = (dir) => {
    for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
      const rel = `${dir}/${entry.name}`;
      if (entry.isDirectory()) { walk(rel); continue; }
      if (!/\.(js|jsx|astro|mjs|ts)$/.test(entry.name)) continue;
      if (allowed.has(rel)) continue;
      const src = readFileSync(join(root, rel), 'utf8');
      if (/youtube\.com\/@|instagram\.com\/deutschmeister|facebook\.com\/1232346926638010/.test(src)) offenders.push(rel);
    }
  };
  scan.forEach(walk);
  assert.deepEqual(offenders, [], `import the channel URL from navigation.js instead of retyping it: ${offenders.join(', ')}`);
});

// ─── The mobile bottom nav (Wave 0, the free A1.1 front door) ────────────────
// The Home tab pointed at /dashboard for everyone, and /dashboard sits behind
// SubscriptionGuard — a free learner's Home tab was a paywall, and no tab
// reached the guided course at all. The tab set is data-driven from the
// subscription state and the course target from src/lib/courseEntry.js.

const bottomNavSrc = readFileSync(join(root, 'src/components/BottomNav.jsx'), 'utf8');

test('the bottom nav has a Kurs tab and resolves Home from the subscription, never a bare /dashboard', () => {
  assert.match(bottomNavSrc, /label: 'Kurs'/, 'no Kurs tab');
  assert.match(bottomNavSrc, /from '\.\.\/lib\/courseEntry\.js'/, 'the Kurs target must come from courseEntry.js');
  assert.match(bottomNavSrc, /useSubscription\(\)/, 'the tab set must read the subscription');
  assert.match(bottomNavSrc, /hasAccess \? \[home, course\] : \[course\]/, 'Home is /dashboard only when the subscription opens it');
  // /dashboard must still be a real, rewritten route for the paying case.
  assert.ok(spaRoutes.includes('/dashboard'));
  assert.ok(appShellRewrites.has('/dashboard'));
});

test('courseHomeFor: the free course is the default, the placement level only when it has a course the learner may open', async () => {
  const { courseHomeFor, FREE_COURSE_HOME } = await import('../src/lib/courseEntry.js');
  assert.equal(FREE_COURSE_HOME, '/course/a1.1');
  assert.equal(courseHomeFor({}), '/course/a1.1', 'no profile → the free course');
  assert.equal(courseHomeFor({ level: null }), '/course/a1.1');
  assert.equal(courseHomeFor({ level: 'B1.1', hasLevelAccess: () => true }), '/course/a1.1', 'no course home exists for B1.1');
  assert.equal(courseHomeFor({ level: 'A2.1', hasLevelAccess: () => false }), '/course/a1.1', 'a level lock is never a tab target');
  assert.equal(courseHomeFor({ level: 'A2.1', hasLevelAccess: () => true }), '/course/a2.1', 'DB level is UPPERCASE, the URL lowercase');
  assert.equal(courseHomeFor({ level: 'a1.1', hasLevelAccess: () => false }), '/course/a1.1', 'a1.1 is free regardless');
});

// A bought course beats a missing or lower placement (cross-check 2026-10-25,
// SHL-17): current_level is written only by the placement test, so an A1.2
// buyer who never took it was sent to free A1.1 by "Continue learning" (SPA
// and Astro) and the Kurs tab, while the dashboard already continued A1.2.
test('courseHomeFor: a buyer continues the course they bought', async () => {
  const { courseHomeFor } = await import('../src/lib/courseEntry.js');
  const { productKeyForLevel, LEGACY_LEVEL_COURSES, levelsForProduct } = await import('../src/data/pricing.js');
  const bought = (level, extra = {}) => ({ product_key: productKeyForLevel(level), status: 'active', ...extra });
  const owns = (purchases) => (l) => l === 'a1.1' || purchases.some((p) => p.status === 'active' && levelsForProduct(p.product_key).includes(l));

  const a12 = [bought('a1.2')];
  assert.equal(courseHomeFor({ level: null, hasLevelAccess: owns(a12), purchases: a12 }), '/course/a1.2', 'no placement');
  assert.equal(courseHomeFor({ level: 'A1', hasLevelAccess: owns(a12), purchases: a12 }), '/course/a1.2', "the column's 'a1' default is no placement");
  assert.equal(courseHomeFor({ level: 'A1.1', hasLevelAccess: owns(a12), purchases: a12 }), '/course/a1.2', 'placed below the course they bought');
  assert.equal(courseHomeFor({ level: 'A2.1', hasLevelAccess: () => true, purchases: a12 }), '/course/a2.1', 'placed above it, with access (trial or Pro): the placement');
  assert.equal(courseHomeFor({ level: 'A2.1', hasLevelAccess: owns(a12), purchases: a12 }), '/course/a1.2', 'placed above it without access: still never a lock');
  assert.equal(courseHomeFor({ level: 'B1.1', hasLevelAccess: owns(a12), purchases: a12 }), '/course/a1.2', 'a placement with no course home');
  assert.equal(courseHomeFor({ level: null, hasLevelAccess: owns([]), purchases: [bought('a1.2', { status: 'refunded' })] }), '/course/a1.1', 'a refunded course is not owned');

  // Two courses: the newest purchase, like the dashboard's courseLevelFor.
  const two = [bought('a2.1', { created_at: '2026-10-01' }), bought('a1.2', { created_at: '2026-09-01' })];
  assert.equal(courseHomeFor({ level: null, hasLevelAccess: owns(two), purchases: two }), '/course/a2.1');
  const back = [bought('a2.1', { created_at: '2026-09-01' }), bought('a1.2', { created_at: '2026-10-01' })];
  assert.equal(courseHomeFor({ level: null, hasLevelAccess: owns(back), purchases: back }), '/course/a1.2');
  assert.equal(courseHomeFor({ level: 'A2.1', hasLevelAccess: owns(back), purchases: back }), '/course/a2.1', 'the newest owned course at or above the placement');

  // A retired bundle walks the ladder from its first level, then the placement.
  const bundle = [{ product_key: LEGACY_LEVEL_COURSES.course_alle.key, status: 'active' }];
  assert.equal(courseHomeFor({ level: null, hasLevelAccess: owns(bundle), purchases: bundle }), '/course/a1.1');
  assert.equal(courseHomeFor({ level: 'A2.1', hasLevelAccess: owns(bundle), purchases: bundle }), '/course/a2.1');
  // Callers without purchases keep the placement-only rule.
  assert.equal(courseHomeFor({ level: 'A2.1', hasLevelAccess: () => true }), '/course/a2.1');
});

test('courseHomeFor agrees with the dashboard for a buyer with no placement', async () => {
  const { courseHomeFor } = await import('../src/lib/courseEntry.js');
  const { courseLevelFor } = await import('../src/lib/courseNext.js');
  const { LEVEL_COURSES, LEGACY_LEVEL_COURSES } = await import('../src/data/pricing.js');
  for (const { key } of [...Object.values(LEVEL_COURSES), ...Object.values(LEGACY_LEVEL_COURSES)]) {
    const purchases = [{ product_key: key, status: 'active' }];
    const dashboard = courseLevelFor({ purchases, hasLevelAccess: () => true });
    if (!dashboard) continue; // a course with no guided course home yet (B1/B2)
    assert.equal(courseHomeFor({ level: null, hasLevelAccess: () => true, purchases }), `/course/${dashboard}`, key);
  }
});

test('both navs hand their purchases to courseHomeFor', () => {
  for (const src of [navbarSrc, bottomNavSrc]) {
    assert.match(src, /const \{[^}]*\bpurchases\b[^}]*\} = useSubscription\(\);/);
    assert.match(src, /courseHomeFor\(\{ level: profile\?\.current_level, hasLevelAccess, purchases \}\)/);
  }
  assert.match(layoutSrc, /purchases: activePurchases,/, 'the Astro continuation passes the active purchases');
});

test('the /course/* target of every tab is rewritten to /app.html (three-place rule)', () => {
  assert.ok(appShellRewrites.has('/course/*'), '/course/* must be in the netlify.toml allow-list');
});
