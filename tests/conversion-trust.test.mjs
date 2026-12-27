import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(join(root, path), 'utf8');

test('desktop navigation uses accessible native disclosures in both renderers', () => {
  const spa = read('src/components/Navbar.jsx'); const astro = read('astro-site/src/layouts/Layout.astro');
  for (const source of [spa, astro]) {
    assert.match(source, /c4-nav-dropdown/); assert.match(source, /<summary>/);
    assert.match(source, /NAV_GROUPS/);
  }
  // English text says "lesson". One label for the header's main button on static and app pages, in the row and in the
  // phone menu, and it opens the lesson itself.
  assert.equal((astro.match(/<a href="\/course\/a1\.1\/l\/1" data-anon-only class="c4-button"[^>]*>Try lesson 1 free<\/a>/g) || []).length, 2); assert.doesNotMatch(astro, /Lektion 1/);
  assert.equal((spa.match(/<Link to="\/course\/a1\.1\/l\/1" className="c4-button"(?: onClick=\{\(\) => setIsOpen\(false\)\})?>\{isGerman \? 'Lektion 1 kostenlos testen' : 'Try lesson 1 free'\}/g) || []).length, 2, 'the bar and the phone menu');
  assert.doesNotMatch(spa.replace(/'[^']*Lektion 1 (?:gratis|kostenlos testen)'/g, ''), /Lektion/, 'the German word only in the German labels');
  assert.match(spa, /aria-expanded=\{isOpen\}/); assert.match(astro, /<details class="c4-mobile-menu"/);
});

test('pricing separates the free lesson, paid course and preserved billing', () => {
  const pricing = read('astro-site/src/pages/pricing.astro');
  assert.match(pricing, /The first A1\.1 lesson is free, with no account needed/);
  // The button beside that sentence opens the lesson itself, not the course's home.
  assert.match(pricing, /<a href="\/course\/a1\.1\/l\/1" class="c4-button c4-button-outline">Try lesson 1 free /);
  assert.match(pricing, /Each purchase opens that course only/);
  assert.match(pricing, /Older AI Practice subscription\? <a href=\{BILLING_PORTAL_URL\}>Manage or cancel it here<\/a>/);
  assert.doesNotMatch(pricing, /pro-btn|PLANS/);
});
test('signup describes the trial without presenting A1.1 as account-gated', () => {
  const signup = read('src/pages/SignupPage.jsx');

  // The headline gives the true reasons for an account; the free lesson needs none, so the
  // headline must not offer it (it has its own door under the form).
  assert.match(signup, /Save your lesson progress\. Try AI Practice for \{TRIAL_DAYS\} days/);
  assert.doesNotMatch(signup, /every device|jedem Gerät|كل أجهزتك/i);
  assert.doesNotMatch(signup, /Try A1\.1 Lektion 1 free\. Try AI Practice/);
  assert.doesNotMatch(signup, /All \$\{LEVEL_COUNT\} levels/);
  assert.match(signup, /Buy each course separately/);
  // The way out opens the free course itself (tests/free-door.test.mjs).
  assert.match(signup, /Start the \{FREE_LEVEL_LABEL\} course without an account/);
  assert.match(signup, /no automatic charge when the trial ends/);
});

test('learner stories require explicit permission and are never auto-published', () => {
  const form = read('astro-site/src/pages/share-your-story/index.astro');
  // The page's words are data since 2026-12-26; the page must render the door, and the data must name it.
  const aboutPage = read('src/pages/UeberUnsPage.jsx');
  const about = read('src/data/aboutPage.js');
  const navigation = read('src/data/navigation.js');

  assert.match(form, /name="learner-story"/);
  assert.match(form, /data-netlify="true"/);
  assert.match(form, /name="publication-consent"[^>]*required/);
  assert.match(form, /never published automatically/i);
  assert.match(form, /name="email"[^>]*required/);
  assert.match(about, /story: \{ href: '\/share-your-story\/', en: 'Share your experience'/);
  assert.match(aboutPage, /<Button href=\{actions\.story\.href\}[^>]*>\{t\(actions\.story\)\}<\/Button>/);
  assert.match(navigation, /href: '\/share-your-story\/'/);
});
