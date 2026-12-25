// The hand-over between DeutschMeister and its sister site step1germany.com, both ways, and the two
// link faults of the Arabic pages repaired with it (2026-12-24).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import {
  STEP1_BLOCK, STEP1_EXAM_PAGES, STEP1_FOOTER, STEP1_GUIDES, STEP1_GUIDE_PAGES, STEP1_SOURCE,
  STEP1_WELCOME, isBuyingPage, step1Guide, step1Home,
} from '../astro-site/src/data/step1germany.js';
import { arabicHref } from '../astro-site/arabic-links.mjs';
import { EXAM_HUBS } from '../astro-site/src/data/exams/index.js';
import { GUIDES, guideLang } from '../astro-site/src/data/guides/index.js';
import { stationFor } from '../astro-site/src/data/offers.js';
import { OFFER_PRODUCTS, examsForProduct, isProductOnSale } from '../src/data/pricing.js';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const layout = read('astro-site/src/layouts/Layout.astro');
const block = read('astro-site/src/components/Step1Handover.astro');
const hub = read('astro-site/src/pages/pruefung/[slug].astro');
const guidePage = read('astro-site/src/pages/leitfaden/[slug].astro');
const arabic = JSON.parse(read('translations/step1germany.json'));

test('every exam page and every guide has exactly one guide of the sister site, and no entry is stale', () => {
  assert.deepEqual(Object.keys(STEP1_EXAM_PAGES).sort(), EXAM_HUBS.map((h) => h.slug).sort());
  assert.deepEqual(Object.keys(STEP1_GUIDE_PAGES).sort(), GUIDES.map((g) => g.slug).sort());
  const used = new Set([...Object.values(STEP1_EXAM_PAGES), ...Object.values(STEP1_GUIDE_PAGES)]);
  assert.deepEqual([...used].sort(), Object.keys(STEP1_GUIDES).sort());
  assert.throws(() => step1Guide('exam_page', 'unknown'), /no guide chosen/);
});

test('the addresses name the English guide, and carry this site, the kind of page and the page', () => {
  assert.equal(step1Guide('exam_page', 'start-deutsch-1').href,
    'https://step1germany.com/en/articles/german-levels-a1-c1/?utm_source=deutschmeister&utm_medium=exam_page&utm_campaign=start-deutsch-1');
  assert.equal(step1Guide('guide', 'dtz-brief-vermieter').href,
    'https://step1germany.com/en/articles/dtz-leben-in-deutschland/?utm_source=deutschmeister&utm_medium=guide&utm_campaign=dtz-brief-vermieter');
  assert.equal(step1Home('de'), 'https://step1germany.com/en/?utm_source=deutschmeister&utm_medium=footer');
  assert.equal(step1Home('ar'), 'https://step1germany.com/ar/?utm_source=deutschmeister&utm_medium=footer');
});

test('the block stands below the exam facts and the page\'s own next step, on exam pages and guides only', () => {
  const order = (source, ...marks) => {
    const at = marks.map((m) => source.indexOf(m));
    assert.ok(at.every((i) => i > 0), marks.filter((m, i) => at[i] < 0).join(', '));
    assert.deepEqual(at, [...at].sort((a, b) => a - b));
  };
  order(hub, 'id="exam-reference"', 'Ihr Weg zur Prüfung', 'Einstufungstest starten', '<Step1Handover medium="exam_page" slug={hub.slug} />', 'Andere Prüfungen');
  order(guidePage, 'guide.sections.map', 'id="faq"', 'guide.cta.heading', '<Step1Handover medium="guide" slug={guide.slug} lang={lang} />', 'id="more-h"');
  const users = readdirSync(new URL('../astro-site/src/', import.meta.url), { recursive: true })
    .map((f) => String(f).replaceAll('\\', '/')).filter((f) => f.endsWith('.astro') && /<Step1Handover\b/.test(read('astro-site/src/' + f)));
  assert.deepEqual(users.sort(), ['pages/leitfaden/[slug].astro', 'pages/pruefung/[slug].astro']);
  assert.match(block, /<a href=\{guide\.href\} target="_blank" rel="noopener"/);
});

test('German says Sie and names the language of the guide; no text states a price or a promise', () => {
  const german = [...Object.values(STEP1_BLOCK.de), STEP1_FOOTER.de, ...Object.values(STEP1_WELCOME.de), ...Object.values(STEP1_GUIDES).map((g) => g.de)].join(' ');
  assert.doesNotMatch(german, /\b(?:du|dich|dir|dein\w*)\b/i);
  assert.equal(STEP1_BLOCK.de.language, '(auf Englisch)');
  assert.match(STEP1_FOOTER.de, /auf Englisch/);
  assert.ok(GUIDES.every((g) => STEP1_BLOCK[guideLang(g)] && Object.values(STEP1_GUIDES).every((s) => s[guideLang(g)])));
  const all = JSON.stringify([STEP1_BLOCK, STEP1_FOOTER, STEP1_WELCOME, STEP1_GUIDES, arabic]);
  assert.doesNotMatch(all, /€|\d+ ?%|garantier|guarantee|bestehen Sie|you will pass/i);
});

test('one footer line in the page\'s language, on no page that sells something', () => {
  assert.match(layout, /const sisterLine = isBuyingPage\(Astro\.url\.pathname\) \? null : STEP1_FOOTER\[lang\] \?\? STEP1_FOOTER\.en;/);
  assert.equal((layout.match(/\{sisterLine && /g) || []).length, 1);
  assert.match(layout, /<p class="c4-wrap c4-footer-sister" lang=\{lang\}[^\n]* data-ui-text><a href=\{step1Home\(lang\)\} target="_blank" rel="noopener">/);
  for (const path of ['/pricing/', '/courses/', '/courses/a1-1/', '/courses/a1-exam-pack/', '/telc-b1-komplettvorbereitung/']) assert.equal(isBuyingPage(path), true, path);
  for (const path of ['/', '/ar/', '/grammar/a1.1/', '/pruefung/telc-b1/', '/leitfaden/dtz/', '/vergleich/babbel/']) assert.equal(isBuyingPage(path), false, path);
});

const welcomeScript = () => {
  const script = [...layout.matchAll(/<script is:inline>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((s) => s.includes('data-step1-welcome'));
  assert.ok(script);
  return script;
};

test('the welcome line shows for readers with the sister site\'s label and for nobody else, and stores nothing', () => {
  const display = (search) => {
    const line = { style: { display: 'none' } };
    // No storage and no cookie exist in this world: touching one would throw.
    vm.runInNewContext(welcomeScript(), { URLSearchParams, location: { search }, document: { querySelector: (s) => (s === '[data-step1-welcome]' ? line : null) } });
    return line.style.display;
  };
  assert.equal(display('?utm_source=step1germany&utm_medium=article_practice&utm_campaign=ar-german-levels-a1-c1'), '');
  for (const search of ['', '?utm_source=google', '?utm_source=step1germany2', '?ref=step1germany']) assert.equal(display(search), 'none', search);
  assert.ok(welcomeScript().includes(`=== '${STEP1_SOURCE}'`));
  assert.doesNotMatch(welcomeScript(), /Storage|cookie|dmAttribution/);
});

test('the welcome line takes no room while hidden and is decided before the page below it is drawn', () => {
  assert.match(layout, /<div data-step1-welcome style="display:none"/);
  const line = layout.indexOf('<div data-step1-welcome');
  const script = layout.indexOf("document.querySelector('[data-step1-welcome]')");
  const slot = layout.indexOf('<slot />');
  assert.ok(layout.indexOf('<main id="main"') < line && line < script && script < slot);
});

test('the welcome line leads to the level test and Lektion 1, in Arabic on Arabic pages', () => {
  const markup = layout.slice(layout.indexOf('<div data-step1-welcome'), layout.indexOf("document.querySelector('[data-step1-welcome]')"));
  assert.match(markup, /href=\{`\/level-test\/\$\{welcomeUi\}`\}/);
  assert.match(markup, /href=\{`\/course\/a1\.1\/l\/1\$\{welcomeUi\}`\}/);
  assert.match(layout, /const welcomeUi = lang === 'ar' \? '\?ui=ar' : '';/);
  const routes = new Set(['/', '/pricing/']);
  assert.equal(arabicHref('/level-test/', routes), '/level-test/?ui=ar');
  assert.equal(arabicHref('/course/a1.1/l/1', routes), '/course/a1.1/l/1?ui=ar');
  // The number is the test's own.
  assert.match(read('src/components/LevelTest/LevelTestLanding.jsx'), /40 multiple choice questions/);
  for (const text of Object.values(STEP1_WELCOME)) assert.match(text.test, /40/);
});

test('every new sentence has its Arabic, and the hand-written Arabic page says the same', () => {
  const { de, en, ar } = STEP1_WELCOME;
  const pairs = [[STEP1_FOOTER.de, STEP1_FOOTER.ar], [STEP1_FOOTER.en, STEP1_FOOTER.ar],
    ...Object.keys(ar).flatMap((k) => [[de[k], ar[k]], [en[k], ar[k]]])];
  for (const [source, target] of pairs) assert.equal(arabic[source], target, source);
  for (const source of [...Object.values(STEP1_BLOCK).flatMap(Object.values), ...Object.values(STEP1_GUIDES).flatMap(Object.values)]) {
    assert.match(arabic[source] || '', /[ء-ي]/, source);
  }
  const exams = JSON.parse(read('translations/exams.json'));
  assert.match(exams['Zum A1 Exam Pack'], /[ء-ي]/);
  assert.ok(Object.keys(exams).some((k) => k.endsWith('Der Plan ist im A1.2-Kurs und im A1 Exam Pack enthalten.')));
});

test('an Arabic page keeps its reader in Arabic, also where the original spells its address in full', () => {
  const routes = new Set(['/', '/pricing/', '/grammar/a1.1/']);
  const cases = {
    // The two faults: "Home" of the grammar breadcrumb, "See prices" of the comparison pages.
    'https://deutsch-meister.de/': '/ar/',
    'https://deutsch-meister.de': '/ar/',
    'https://deutsch-meister.de/pricing/': '/ar/pricing/',
    'https://deutsch-meister.de/signup': '/signup?ui=ar',
    '/': '/ar/',
    '/#free-library': '/ar/#free-library',
    '/grammar/a1.1/': '/ar/grammar/a1.1/',
    '/ar/': '/ar/',
    '#faq': '#faq',
    'https://deutsch-meister.de.example/': 'https://deutsch-meister.de.example/',
    'https://www.goethe.de/en/': 'https://www.goethe.de/en/',
    'mailto:x@example.org': 'mailto:x@example.org',
  };
  for (const [from, to] of Object.entries(cases)) assert.equal(arabicHref(from, routes), to, from);
  assert.equal(arabicHref(undefined, routes), undefined);
  assert.equal(arabicHref(step1Guide('exam_page', 'dtz').href, routes),
    'https://step1germany.com/ar/articles/dtz-leben-in-deutschland/?utm_source=deutschmeister&utm_medium=exam_page&utm_campaign=dtz');
  assert.equal(arabicHref(step1Home('de'), routes), step1Home('ar'));
  const build = read('astro-site/build-arabic.mjs');
  assert.match(build, /set\(n,'href',arabicHref\(attr\(n,'href'\),routes\)\)/);
  assert.match(build, /attr\(n,'data-ui-text'\) !== undefined/);
});

test('the Start Deutsch 1 page names both products its 4-week plan belongs to and links the A1 Exam Pack', () => {
  const pack = OFFER_PRODUCTS.a1_exam_pack;
  const plan = EXAM_HUBS.find((h) => h.slug === 'start-deutsch-1');
  // What the plan belongs to, from the code that opens it: the pack's home is the plan, and the route
  // lets in owners of A1.2 and of the exam programme.
  assert.equal(pack.home, plan.courseHref);
  assert.ok(isProductOnSale(pack.key) && examsForProduct(pack.key).includes(plan.slug));
  assert.match(read('src/App.jsx'), /path="\/start-deutsch-1-kurs"[\s\S]*?<LevelSubscriptionGuard level="a1\.2" programme="start-deutsch-1">/);
  assert.equal(stationFor(plan.sublevels.at(-1)).code, 'A1.2');
  assert.ok(existsSync(new URL(`../astro-site/src/pages/courses/${pack.slug}.astro`, import.meta.url)));
  assert.match(hub, /p\.home === hub\.courseHref && isProductOnSale\(p\.key\)/);
  assert.match(hub, /-Kurs\$\{planPack \? ` und im \$\{planPack\.name\}` : ''\} enthalten\./);
  assert.match(hub, /<a href=\{`\/courses\/\$\{planPack\.slug\}\/`\} class=\{BTN_SECONDARY\}>\s*Zum \{planPack\.name\}/);
  // No other exam page may claim the pack.
  assert.deepEqual(EXAM_HUBS.filter((h) => h.courseHref === pack.home).map((h) => h.slug), ['start-deutsch-1']);
});
