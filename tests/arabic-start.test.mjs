import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { coursePriceLine, currentPrice, regularPrice, eur, LAUNCH_ENDS_AT } from '../src/data/pricing.js';
import { onsiteHref, ONSITE_SOURCES, surfaceForPath } from '../astro-site/src/lib/onsiteLinks.js';
import { sitemapFilter, SITE } from '../astro-site/src/lib/sitemapFilter.js';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const page = read('astro-site/src/pages/ar/index.astro');
const layout = read('astro-site/src/layouts/Layout.astro');
const home = read('astro-site/src/pages/index.astro');

test('the Arabic start page declares Arabic RTL and a self canonical', () => {
  assert.match(page, /<Layout\b[^>]*lang="ar"[^>]*dir="rtl"/);
  assert.match(page, /canonical="https:\/\/deutsch-meister\.de\/ar\/"/);
  assert.match(layout, /<html lang=\{lang\} dir=\{dir\}/);
  assert.match(page, /<h1\b/);
  assert.equal((page.match(/<li>/g) || []).length, 3);
  assert.match(page, /<ol\b/);
  assert.match(page, /<bdi dir="ltr">\{FREE_LEKTION_LABEL\}<\/bdi>/);
  assert.match(page, /<bdi dir="ltr">\{FREE_LEVEL_LABEL\}<\/bdi>/);
  assert.match(page, /href="\/"[^>]*lang="en"[^>]*>English<\/a>/);
});

test('Arabic copy derives prices, dates and percentages instead of typing them', () => {
  assert.doesNotMatch(page, /€\s*\d|\d[\d.,]*\s*€|%\s*\d|\d\s*[%٪]|\b(?:19|20)\d{2}\b/);
  assert.doesNotMatch(page, /\b(?:January|February|March|April|May|June|July|August|September|October|November|December|Januar|Februar|März|Mai|Juni|Juli|Oktober|Dezember)\b|يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر/i);
  assert.match(page, /<CoursePrice level="a1\.1" language="ar"\s*\/>/);
  assert.doesNotMatch(page, /#[\da-f]{3,8}\b/i);
});

test('English and Arabic start pages opt into the same reciprocal, unstamped alternates', () => {
  for (const source of [home, page]) assert.match(source, /<Layout\b[^>]*\bstartAlternates(?:\s|>)/);
  const alternates = layout.match(/\{startAlternates && <>[\s\S]*?<\/>\}/)?.[0];
  assert.ok(alternates);
  for (const [language, href] of [['ar', SITE + '/ar/'], ['en', SITE + '/'], ['x-default', SITE + '/']]) {
    assert.ok(alternates.includes('<link rel="alternate" hreflang="' + language + '" href="' + href + '" />'));
  }
  assert.doesNotMatch(alternates, /data-rh/);
});

test('the shared header visibly links to Arabic and keeps English chrome LTR', () => {
  const nav = layout.match(/<nav\b[\s\S]*?<\/nav>/)?.[0];
  assert.match(nav, /<a href="\/ar\/" lang="ar" hreflang="ar"[^>]*>العربية<\/a>/);
  assert.match(nav, /lang="en" dir="ltr"/);
  assert.match(layout, /<footer[^>]*lang="en" dir="ltr"/);
  const css = read('astro-site/src/styles/concept4.css');
  assert.match(css, /\[lang='ar'\][\s\S]*?font-family: theme\('fontFamily\.body'\)/);
  for (const rule of ['letter-spacing: normal', 'text-transform: none', 'font-style: normal']) assert.ok(css.includes(rule));
});

test('the free lesson button uses the homepage event with the Arabic surface', () => {
  const heroButton = /<a\b[^>]*data-track-surface="(?:ar-)?hero"[^>]*>/;
  const required = ['href="/course/a1.1/l/1"', 'data-anon-only', 'data-track="course_selected"', 'data-track-level="a1.1"'];
  for (const source of [home, page]) {
    const button = source.match(heroButton)?.[0];
    assert.ok(button);
    assert.match(source, /href="\/course\/a1\.1"[^>]*data-auth-only data-continue-course/);
    for (const attribute of required) assert.ok(button.includes(attribute), attribute);
  }
  assert.match(page, /data-track-surface="ar-hero"/);
});

test('Arabic start is required in built output, admitted to the sitemap and listed by both catalogues', () => {
  const checker = read('scripts/check-built-html.mjs');
  assert.match(checker.match(/const REQUIRED = \[[\s\S]*?\];/)?.[0], /'ar\/index\.html'/);
  assert.equal(sitemapFilter(SITE + '/ar/'), true);
  assert.equal(sitemapFilter(SITE + '/ar/unknown/'), false);
  const generator = read('scripts/build-llms.mjs');
  assert.equal((generator.match(/\$\{SITE\}\/ar\//g) || []).length, 2);
  assert.match(read('scripts/merge-site-builds.mjs'), /readdirSync\(astroDist, \{ withFileTypes: true \}\)/);
});

test('the Arabic signup door is registered, documented and preserves the real first touch', () => {
  assert.ok(ONSITE_SOURCES.includes('ar-home'));
  assert.equal(surfaceForPath('/ar/'), 'ar-home');
  assert.match(page, /onsiteHref\('signup', 'ar-home', 'steps'\)/);
  assert.match(page, /<a href=\{signupHref\}/);
  assert.match(read('docs/tracking-links.md'), /\| \x60ar-home\x60 \|/);
  const href = onsiteHref('signup', 'ar-home', 'steps');
  assert.equal(href, '/signup?ref=ar-home&utm_medium=onsite&utm_content=steps');
  const window = {};
  vm.runInNewContext(read('public/attribution.js'), { window, URL, URLSearchParams, Date });
  const touch = window.dmAttribution.parse(new URL(href, SITE).search, SITE + '/ar/', '/signup');
  assert.equal(touch.source, 'ar-home');
  assert.equal(touch.medium, 'onsite');
  assert.equal(touch.content, 'steps');
  assert.equal(touch.referrer, null);
  assert.equal(window.dmAttribution.merge(null, touch).first.source, 'ar-home');
  const merged = window.dmAttribution.merge({ first: { source: 'google' } }, touch);
  assert.equal(merged.first.source, 'google');
  assert.equal(merged.last.source, 'ar-home');
});

test('Arabic prices use Western digits and expire at the same boundary as checkout', () => {
  const deadline = Date.parse(LAUNCH_ENDS_AT);
  const before = coursePriceLine('a1.1', deadline, 'ar');
  assert.ok(before.includes(eur(currentPrice('a1.1', deadline))));
  assert.ok(before.includes(eur(regularPrice('a1.1'))));
  assert.match(before, /بسعر الإطلاق حتى/);
  assert.ok(before.includes(String(new Date(LAUNCH_ENDS_AT).getUTCFullYear())));
  assert.match(before, /\u2066€[\d.]+\u2069/);
  assert.doesNotMatch(before, /[\u0660-\u0669\u06f0-\u06f9]/);
  // End is inclusive through its final second, then the launch copy disappears.
  assert.equal(coursePriceLine('a1.1', deadline + 999, 'ar'), before);
  const after = coursePriceLine('a1.1', deadline + 1000, 'ar');
  assert.equal(after, 'السعر العادي: \u2066' + eur(regularPrice('a1.1')) + '\u2069.');
  assert.doesNotMatch(after, /الإطلاق|حتى/);
  const component = read('astro-site/src/components/CoursePrice.astro');
  assert.match(component, /const fallback = coursePriceFallback\(level, language\);/);
  assert.match(component, /data-price-language=\{language\}/);
  const buildPrice = component.match(/<template data-build-price>\{([^}]+)\}<\/template>/);
  assert.ok(buildPrice, 'the build price comes from the canonical localized formatter');
  for (const now of [deadline, deadline + 1000]) {
    assert.equal(vm.runInNewContext(buildPrice[1], {
      coursePriceLine, level: 'a1.1', language: 'ar', Date: { now: () => now },
    }), coursePriceLine('a1.1', now, 'ar'));
  }
  assert.match(read('astro-site/src/lib/coursePriceDisplay.js'), /coursePriceLine\(node.dataset.coursePriceDisplay, Date.now\(\), node.dataset.priceLanguage\)/);
});

test('shared Arabic copy and pricing keep their Astro twins byte-identical', () => {
  for (const name of ['pricing', 'marketing']) {
    assert.deepEqual(readFileSync(new URL('../src/data/' + name + '.js', import.meta.url)),
      readFileSync(new URL('../astro-site/src/data/' + name + '.js', import.meta.url)));
  }
});
