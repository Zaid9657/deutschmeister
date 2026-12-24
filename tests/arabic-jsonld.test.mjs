// Structured data on the Arabic counterparts: astro-site/arabic-jsonld.mjs.
//
// The rule under test: an Arabic page states in its markup only what it also
// shows in Arabic, and its addresses point at the Arabic counterpart. Before
// 2026-12-24 the Arabic build deleted every JSON-LD block, so 136 indexable
// pages carried none.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { arabicJsonLd, readJsonLd, scriptJson } from '../astro-site/arabic-jsonld.mjs';
import { pageProblems } from '../scripts/structured-data-guard.mjs';

const origin = 'https://deutsch-meister.de';
const routes = new Set(['/', '/leitfaden/', '/leitfaden/dtz/', '/grammar/']);
const catalogue = {
  'Was ist der DTZ?': 'ما اختبار DTZ؟',
  'Der DTZ ist die Abschlussprüfung.': 'اختبار DTZ هو الامتحان الختامي.',
  Leitfäden: 'الأدلّة',
  Start: 'ابدأ',
};
const lookup = (s) => catalogue[s.trim()] ?? null;
const run = (blocks, extra = {}) => arabicJsonLd(blocks, { origin, routes, lookup, ...extra });

const publisher = { '@type': 'Organization', '@id': `${origin}/#organization`, name: 'DeutschMeister', url: origin };

test('a FAQ keeps only the entries whose question and answer are both translated', () => {
  const [faq] = run([{
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: [
      { '@type': 'Question', name: 'Was ist der DTZ?', acceptedAnswer: { '@type': 'Answer', text: 'Der DTZ ist die Abschlussprüfung.' } },
      { '@type': 'Question', name: 'Was ist der DTZ?', acceptedAnswer: { '@type': 'Answer', text: 'Eine Antwort ohne Übersetzung.' } },
      { '@type': 'Question', name: 'Eine Frage ohne Übersetzung?', acceptedAnswer: { '@type': 'Answer', text: 'Der DTZ ist die Abschlussprüfung.' } },
    ],
  }]);
  assert.equal(faq.mainEntity.length, 1);
  assert.equal(faq.mainEntity[0].name, 'ما اختبار DTZ؟');
  assert.equal(faq.mainEntity[0].acceptedAnswer.text, 'اختبار DTZ هو الامتحان الختامي.');
});

test('a FAQ with no translated entry is dropped, not published in German', () => {
  const out = run([{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [
    { '@type': 'Question', name: 'Unübersetzt?', acceptedAnswer: { '@type': 'Answer', text: 'Auch unübersetzt.' } },
  ] }]);
  assert.deepEqual(out, []);
});

test('breadcrumbs are translated and point at the Arabic counterparts', () => {
  const [crumbs] = run([{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Start', item: `${origin}/` },
    { '@type': 'ListItem', position: 2, name: 'Leitfäden', item: `${origin}/leitfaden/` },
    { '@type': 'ListItem', position: 3, name: 'A1.1', item: `${origin}/faq/` },
  ] }]);
  assert.deepEqual(crumbs.itemListElement.map((c) => c.name), ['ابدأ', 'الأدلّة', 'A1.1']);
  assert.deepEqual(crumbs.itemListElement.map((c) => c.item), [`${origin}/ar/`, `${origin}/ar/leitfaden/`, `${origin}/faq/`]);
});

test('an article takes the page title when its headline has no catalogue entry, and says it is Arabic', () => {
  const [article] = run([{
    '@context': 'https://schema.org', '@type': 'Article', headline: 'DTZ: Ablauf und Vorbereitung',
    description: 'Eine Beschreibung ohne Übersetzung.', inLanguage: 'de', url: `${origin}/leitfaden/dtz/`,
    dateModified: '2026-12-24', author: publisher, publisher,
  }], { title: 'سير اختبار DTZ', description: 'وصف الصفحة بالعربية' });
  assert.equal(article.headline, 'سير اختبار DTZ');
  assert.equal(article.description, 'وصف الصفحة بالعربية');
  assert.equal(article.inLanguage, 'ar');
  assert.equal(article.url, `${origin}/ar/leitfaden/dtz/`);
  assert.equal(article.dateModified, '2026-12-24');
});

test('who publishes the site does not change with the language', () => {
  const [article] = run([{ '@context': 'https://schema.org', '@type': 'Article', headline: 'Was ist der DTZ?', author: publisher, publisher }]);
  assert.deepEqual(article.publisher, publisher);
  assert.deepEqual(article.author, publisher);
  const site = { '@context': 'https://schema.org', '@type': 'WebSite', name: 'DeutschMeister', url: `${origin}/`, inLanguage: ['en', 'de'] };
  assert.deepEqual(run([site]), [site]);
});

test('a page-level item without any Arabic name is dropped', () => {
  const out = run([{ '@context': 'https://schema.org', '@type': 'WebPage', name: 'Ohne Übersetzung', url: `${origin}/leitfaden/` }]);
  assert.deepEqual(out, []);
});

test('an untranslated description is removed when the page has no Arabic one either', () => {
  const [page] = run([{ '@context': 'https://schema.org', '@type': 'WebPage', name: 'Leitfäden', description: 'Ohne Übersetzung.' }]);
  assert.equal(page.name, 'الأدلّة');
  assert.equal('description' in page, false);
});

test('arrays and @graph blocks keep their shape', () => {
  const item = { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Leitfäden' };
  assert.ok(Array.isArray(run([[item]])[0]));
  assert.equal(run([{ '@context': 'https://schema.org', '@graph': [item] }])[0]['@graph'][0].name, 'الأدلّة');
});

test('what the module writes passes the structured-data guard for an Arabic page', () => {
  const blocks = run([
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Start', item: `${origin}/` },
      { '@type': 'ListItem', position: 2, name: 'Leitfäden', item: `${origin}/leitfaden/` },
    ] },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [
      { '@type': 'Question', name: 'Was ist der DTZ?', acceptedAnswer: { '@type': 'Answer', text: 'Der DTZ ist die Abschlussprüfung.' } },
    ] },
  ]);
  const html = blocks.map((b) => `<script type="application/ld+json">${scriptJson(b)}</script>`).join('');
  assert.deepEqual(pageProblems(html, 'ar/leitfaden/index.html', (p) => routes.has(p)), []);
  assert.equal(readJsonLd(html).length, 2);
});

test('the script text cannot close its own element', () => {
  assert.equal(scriptJson({ text: '</script><b>' }).includes('</script>'), false);
  assert.deepEqual(JSON.parse(scriptJson({ text: '</script><b>' })), { text: '</script><b>' });
});
