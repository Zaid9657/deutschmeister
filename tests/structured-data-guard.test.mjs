// Guard suite for scripts/structured-data-guard.mjs, which check-built-html
// runs over every built page. Each case is a sound block with one thing broken;
// the sound blocks must pass, so a guard that rejects everything cannot hide.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { itemProblems, arabicItemProblems, pageProblems, checkStructuredData } from '../scripts/structured-data-guard.mjs';

const origin = 'https://deutsch-meister.de';
const org = { '@type': 'Organization', name: 'DeutschMeister', url: origin };
const faq = () => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [
  { '@type': 'Question', name: 'Frage?', acceptedAnswer: { '@type': 'Answer', text: 'Antwort.' } },
] });
const crumbs = () => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
  { '@type': 'ListItem', position: 1, name: 'Start', item: `${origin}/` },
  { '@type': 'ListItem', position: 2, name: 'Seite' },
] });
const article = () => ({ '@context': 'https://schema.org', '@type': ['Article', 'LearningResource'], headline: 'Titel', datePublished: '2026-08-22', dateModified: '2026-12-24', author: org, publisher: org, url: `${origin}/x/` });
const script = (json) => `<script type="application/ld+json">${typeof json === 'string' ? json : JSON.stringify(json)}</script>`;

test('sound blocks pass', () => {
  for (const item of [faq(), crumbs(), article(), { '@type': 'Course', name: 'Kurs', description: 'Text', provider: org }]) {
    assert.deepEqual(itemProblems(item), []);
  }
  assert.deepEqual(pageProblems(script(faq()) + script(crumbs()) + script(article()), 'x/index.html'), []);
});

test('a block that does not parse is named', () => {
  assert.match(pageProblems(script('{"@type": '), 'x/index.html')[0], /does not parse/);
});

test('a block without schema.org as its context is named', () => {
  assert.match(pageProblems(script({ '@type': 'WebPage', name: 'x' }), 'x/index.html')[0], /@context/);
});

test('a FAQ with an empty answer or no question fails', () => {
  const empty = faq(); empty.mainEntity[0].acceptedAnswer.text = ' ';
  assert.match(itemProblems(empty)[0], /question 1 has no answer text/);
  assert.match(itemProblems({ '@type': 'FAQPage', mainEntity: [] })[0], /no question/);
});

test('a breadcrumb needs position, name and an absolute address, except on its last crumb', () => {
  const relative = crumbs(); relative.itemListElement[0].item = '/';
  assert.match(itemProblems(relative)[0], /crumb 1 has no absolute address/);
  const unnamed = crumbs(); delete unnamed.itemListElement[1].name;
  assert.match(itemProblems(unnamed)[0], /crumb 2 has no name/);
  const unplaced = crumbs(); delete unplaced.itemListElement[0].position;
  assert.match(itemProblems(unplaced)[0], /crumb 1 has no position/);
});

test('an article needs a headline, an author and real dates', () => {
  const a = article(); delete a.headline;
  assert.match(itemProblems(a)[0], /no headline/);
  const b = article(); b.dateModified = '24.12.2026';
  assert.match(itemProblems(b)[0], /dateModified is not an ISO date/);
  const c = article(); delete c.author;
  assert.match(itemProblems(c)[0], /no author name/);
});

test('a relative url fails on any item', () => {
  const a = article(); a.url = '/x/';
  assert.match(itemProblems(a)[0], /url is not absolute/);
});

test('an Arabic page must speak Arabic and point at Arabic addresses', () => {
  const has = (p) => p === '/' || p === '/x/';
  const german = article();
  const problems = arabicItemProblems({ ...german, inLanguage: 'de' }, has);
  assert.ok(problems.some((p) => /inLanguage is "de"/.test(p)));
  assert.ok(problems.some((p) => /has an Arabic counterpart/.test(p)));
  assert.ok(problems.some((p) => /neither name nor headline is in Arabic/.test(p)));
  assert.ok(arabicItemProblems(faq(), has).some((p) => /question 1 is not in Arabic/.test(p)));
  const arabic = { ...german, headline: 'عنوان', inLanguage: 'ar', url: `${origin}/ar/x/` };
  assert.deepEqual(arabicItemProblems(arabic, has), []);
  // The site itself is described the same way in every language.
  assert.deepEqual(arabicItemProblems({ '@type': 'WebSite', name: 'DeutschMeister', url: `${origin}/`, inLanguage: ['en', 'de'] }, has), []);
});

test('the walk reads every page of a built folder and counts Arabic pages with data', () => {
  const dist = mkdtempSync(join(tmpdir(), 'sd-guard-'));
  try {
    const put = (path, html) => { mkdirSync(join(dist, path), { recursive: true }); writeFileSync(join(dist, path, 'index.html'), html); };
    put('x', script(article()));
    put('ar/x', script({ ...article(), headline: 'عنوان', inLanguage: 'ar', url: `${origin}/ar/x/` }));
    put('broken', script('{'));
    put('_astro/skip', script('{'));
    const result = checkStructuredData(dist);
    assert.equal(result.pages, 3);
    assert.equal(result.arabicPagesWithData, 1);
    assert.deepEqual(result.fail, ['broken/index.html: structured data: JSON-LD block 1 does not parse']);
  } finally {
    rmSync(dist, { recursive: true, force: true });
  }
});
