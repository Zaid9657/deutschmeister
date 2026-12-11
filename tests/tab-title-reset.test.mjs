// CMP-006: react-helmet-async leaves the last title in place when a page unmounts, so a screen
// without its own <SEO> (the welcome cards on /dashboard) kept "Verify Your Email". The shell
// resets the tab title on every real navigation, before the next page sets its own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DEFAULT_TAB_TITLE, tabTitleAfterNavigation } from '../src/lib/chrome.js';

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
