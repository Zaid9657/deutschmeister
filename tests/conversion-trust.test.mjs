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
  // English text says "lesson"; the app's menu may still carry the German word.
  assert.match(astro, /Try A1\.1 lesson 1 free/); assert.doesNotMatch(astro, /Lektion 1/);
  assert.match(spa, /Try A1\.1 (?:Lektion|lesson) 1 free/);
  assert.match(spa, /aria-expanded=\{isOpen\}/); assert.match(astro, /<details class="c4-mobile-menu"/);
});

test('pricing separates the free lesson, paid course and preserved billing', () => {
  const pricing = read('astro-site/src/pages/pricing.astro');
  assert.match(pricing, /The first A1\.1 lesson is free, with no account needed/);
  assert.match(pricing, /FREE_COURSE_HREF/);
  assert.match(pricing, /Each purchase opens that course only/);
  assert.match(pricing, /Manage or cancel your subscription/);
  assert.doesNotMatch(pricing, /pro-btn|PLANS/);
});
test('signup describes the trial without presenting A1.1 as account-gated', () => {
  const signup = read('src/pages/SignupPage.jsx');

  // The headline gives the true reasons for an account; the free lesson needs none, so the
  // headline must not offer it (it has its own door under the form).
  assert.match(signup, /Keep your progress on every device\. Try AI Practice for \{TRIAL_DAYS\} days/);
  assert.doesNotMatch(signup, /Try A1\.1 Lektion 1 free\. Try AI Practice/);
  assert.doesNotMatch(signup, /All \$\{LEVEL_COUNT\} levels/);
  assert.match(signup, /Buy each course separately/);
  // The way out opens the free course itself (tests/free-door.test.mjs).
  assert.match(signup, /Start the \{FREE_LEVEL_LABEL\} course without an account/);
  assert.match(signup, /no automatic charge when the trial ends/);
});

test('learner stories require explicit permission and are never auto-published', () => {
  const form = read('astro-site/src/pages/share-your-story/index.astro');
  const about = read('src/pages/UeberUnsPage.jsx');
  const navigation = read('src/data/navigation.js');

  assert.match(form, /name="learner-story"/);
  assert.match(form, /data-netlify="true"/);
  assert.match(form, /name="publication-consent"[^>]*required/);
  assert.match(form, /never published automatically/i);
  assert.match(form, /name="email"[^>]*required/);
  assert.match(about, /Share your experience/);
  assert.match(navigation, /href: '\/share-your-story\/'/);
});
