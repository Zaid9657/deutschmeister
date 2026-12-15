// CMP-006: react-helmet-async leaves the last title in place when a page unmounts, so a screen
// without its own <SEO> (the welcome cards on /dashboard) kept "Verify Your Email". The shell
// resets the tab title on every real navigation, before the next page sets its own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DEFAULT_TAB_TITLE, tabTitleAfterNavigation } from '../src/lib/chrome.js';
import { restoreScreenTitle, screenTitleOf } from '../src/lib/screenTitle.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('a real navigation resets the title; the same path does not', () => {
  assert.equal(tabTitleAfterNavigation('/verify-email', '/dashboard'), DEFAULT_TAB_TITLE);
  assert.equal(tabTitleAfterNavigation('/dashboard', '/dashboard'), null);
  assert.doesNotMatch(DEFAULT_TAB_TITLE, /Verify/i);
});

test('the default is the SEO component\'s own fallback title', () => {
  assert.match(read('src/components/SEO.jsx'), /`\$\{siteTitle\} - Learn German`/);
  assert.equal(DEFAULT_TAB_TITLE, 'DeutschMeister - Learn German');
});

test('the shell applies it in the layout effect, before any page effect or Helmet frame', () => {
  const app = read('src/App.jsx');
  assert.match(app, /useLayoutEffect\(\(\) => \{[\s\S]*?const tabTitle = tabTitleAfterNavigation\(from, pathname\);\s*if \(tabTitle\) document\.title = tabTitle;/);
});

test('the verify-email page still names itself; it is the reset that clears it, not its removal', () => {
  assert.match(read('src/pages/VerifyEmailPage.jsx'), /<SEO title="Verify Your Email"/);
});

// --- hardening: the two holes a reviewer found in the reset ---

test('a screen restores the earlier title only while its own title is still in the tab', () => {
  const doc = { title: 'Before' };
  const set = screenTitleOf('Lektion 1');
  doc.title = set;
  assert.equal(restoreScreenTitle(doc, set, 'Before'), true);
  assert.equal(doc.title, 'Before');
});

test('after the shell reset the neutral title stays; a stale "before" is not put back', () => {
  const doc = { title: 'Lektion 1: Hallo | DeutschMeister' };
  const set = doc.title;
  doc.title = DEFAULT_TAB_TITLE; // the shell's layout effect, run before the hook's passive cleanup
  assert.equal(restoreScreenTitle(doc, set, 'A stale title from two pages ago'), false);
  assert.equal(doc.title, DEFAULT_TAB_TITLE);
  doc.title = 'Another page | DeutschMeister'; // another page's own title wins as well
  assert.equal(restoreScreenTitle(doc, set, 'Stale'), false);
  assert.equal(doc.title, 'Another page | DeutschMeister');
});

// Hole 2: a route that keeps the same page mounted with an unchanged title never re-emits after the reset.
// Measured: /reading/:level (ReadingLessonsPage, constant title) and /modelltest/:examSlug/result/:attemptId
// (ModelltestResult, constant title) are such pages, so SEO re-asserts on every pathname change.
test('every parameterised route has a page that sets its title through SEO or useScreenTitle', () => {
  const app = read('src/App.jsx');
  const routes = [...app.matchAll(/path="([^"]*:[^"]*)"[\s\S]*?(?=<Route|<\/Routes>)/g)];
  assert.ok(routes.length >= 15, `found ${routes.length} parameterised routes`);
  const pages = new Set();
  for (const [block] of routes) {
    for (const m of block.matchAll(/<([A-Z][A-Za-z]+)\s*\/>/g)) pages.add(m[1]);
  }
  const notPages = new Set(['EmailVerificationGate', 'OnboardingGate']);
  const withTitle = [];
  const without = [];
  for (const name of pages) {
    if (notPages.has(name)) continue;
    const m = app.match(new RegExp(`import\\(['"]([^'"]*/${name})(?:\\.jsx)?['"]\\)`)) || app.match(new RegExp(`from ['"]([^'"]*/${name})(?:\\.jsx)?['"]`));
    if (!m) continue; // a guard component, not a page
    const file = m[1].replace(/^\.\//, 'src/') + '.jsx';
    let src = '';
    try { src = read(file); } catch { continue; }
    (/<SEO\b|useScreenTitle\(/.test(src) ? withTitle : without).push(name);
  }
  assert.ok(withTitle.includes('ReadingLessonsPage') && withTitle.includes('ModelltestResult'), `titled pages: ${withTitle.join(', ')}`);
  // Pages with no title of their own (the course home) keep the neutral title on purpose: nothing to re-assert.
  assert.ok(without.length < withTitle.length, `untitled: ${without.join(', ')}`);
});

test('SEO re-asserts on every pathname change (Helmet keyed by the pathname), under the Router only', () => {
  const seo = read('src/components/SEO.jsx');
  assert.match(seo, /const \{ pathname \} = useLocation\(\);/);
  assert.match(seo, /<Helmet key=\{pathname\}/);
  // SEO needs the Router context: it must not be rendered outside App.jsx's BrowserRouter.
  const outside = ['src/main.jsx', 'src/components/ErrorBoundary.jsx'].filter((f) => /<SEO\b/.test(read(f)));
  assert.deepEqual(outside, []);
});

test('a lock screen names itself in the tab: the title is the heading the card shows', () => {
  const lock = read('src/components/LockedContentOverlay.jsx');
  // One source for the visible heading and the tab title, for all three kinds of card.
  assert.match(lock, /useScreenTitle\(trialCopy\?\.title \|\| saleCopy\?\.title \|\| offerHeading\);/);
  assert.match(lock, /<h2 className="font-display text-2xl">\{offerHeading\}<\/h2>/);
  assert.match(lock, /<h2 className="font-display text-2xl">\{trialCopy\.title\}<\/h2>/);
  assert.match(lock, /<h2 className="font-display text-2xl">\{saleCopy\.title\}<\/h2>/);
  // No course, no title: the hook leaves the tab alone instead of writing "undefined course".
  assert.match(lock, /const offerHeading = course \? `\$\{course\.code\} \$\{isGerman \? 'Kurs' : 'course'\}` : null;/);
});
