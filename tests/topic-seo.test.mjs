// The search titles and descriptions a grammar topic may carry
// (astro-site/src/lib/topicSeo.js) end up in <title> and the meta description.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TOPIC_SEO } from '../astro-site/src/lib/topicSeo.js';

const withMeta = Object.entries(TOPIC_SEO).filter(([, t]) => t.metaTitle || t.metaDescription);

test('some topics carry their own search title', () => {
  assert.ok(withMeta.length >= 7);
});

test('a search title comes with a description, and both fit the result page', () => {
  for (const [key, t] of withMeta) {
    assert.ok(t.metaTitle && t.metaDescription, `${key}: title and description go together`);
    assert.ok(t.metaTitle.length <= 60, `${key}: title is ${t.metaTitle.length} characters`);
    assert.ok(t.metaTitle.length >= 30, `${key}: title is too short to say anything`);
    assert.ok(t.metaDescription.length <= 155, `${key}: description is ${t.metaDescription.length} characters`);
    assert.ok(t.metaDescription.length >= 90, `${key}: description is too short`);
  }
});

test('no two topics share a search title or description', () => {
  const titles = withMeta.map(([, t]) => t.metaTitle);
  const descs = withMeta.map(([, t]) => t.metaDescription);
  assert.equal(new Set(titles).size, titles.length);
  assert.equal(new Set(descs).size, descs.length);
});

test('a search title makes no promise and names no price', () => {
  for (const [key, t] of withMeta) {
    const text = `${t.metaTitle} ${t.metaDescription}`;
    assert.doesNotMatch(text, /guarantee|best|#1|fastest|€|\$|\bfree\b/i, key);
  }
});

test('every search title and description has its Arabic entry', () => {
  const arabic = JSON.parse(readFileSync(new URL('../translations/grammar-ui.json', import.meta.url), 'utf8'));
  for (const [key, t] of withMeta) {
    assert.ok(arabic[t.metaTitle], `${key}: title missing in translations/grammar-ui.json`);
    assert.ok(arabic[t.metaDescription], `${key}: description missing in translations/grammar-ui.json`);
  }
});

test('the grammar page uses them', () => {
  const page = readFileSync(new URL('../astro-site/src/pages/grammar/[level]/[slug].astro', import.meta.url), 'utf8');
  assert.match(page, /seoExtra\?\.metaTitle \?\?/);
  assert.match(page, /seoExtra\?\.metaDescription \?\?/);
});
