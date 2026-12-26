// The hand-over between DeutschMeister and its sister site step1germany.com, both ways, and the two
// link faults of the Arabic pages repaired with it (2026-12-24).
import { WRITTEN_QUESTIONS, levelTestSteps } from '../src/data/levelTestPage.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import {
  STEP1_BLOCK, STEP1_EXAM_PAGES, STEP1_FOOTER, STEP1_GUIDES, STEP1_GUIDE_PAGES, STEP1_READERS, STEP1_SOURCE,
  STEP1_WELCOME, isBuyingPage, step1Guide, step1Home, step1Lines,
} from '../astro-site/src/data/step1germany.js';
import { arabicHref } from '../astro-site/arabic-links.mjs';
import { EXAM_HUBS } from '../astro-site/src/data/exams/index.js';
import { GUIDES, guideLang } from '../astro-site/src/data/guides/index.js';
import { stationFor } from '../astro-site/src/data/offers.js';
import { ALL_LEVELS, OFFER_PRODUCTS, examsForProduct, isProductOnSale } from '../src/data/pricing.js';
import { firstParts } from '../src/data/firstParts.js';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const layout = read('astro-site/src/layouts/Layout.astro');
const block = read('astro-site/src/components/Step1Handover.astro');
const welcome = read('astro-site/src/components/Step1Welcome.astro');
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
  const script = [...welcome.matchAll(/<script is:inline>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((s) => s.includes('data-step1-welcome'));
  assert.ok(script);
  return script;
};
const labels = (campaign, content) => `?utm_source=step1germany&utm_medium=article_practice&utm_campaign=${campaign}&utm_content=${content}`;
const say = ({ parts }) => parts.map((p) => (p.href ? ' ' : '') + p.text).join('') + (parts.at(-1).href ? '.' : '');
const links = (line) => line.parts.filter((p) => p.href).map((p) => p.href);

/** What the welcome script shows of a page: the line, or null; and where the link to the other language leads, or null. */
function welcomed(search, path = '/', lang = 'en') {
  const hidden = () => ({ style: { display: 'none' } });
  const lines = step1Lines(path, lang).map((line) => ({ ...hidden(), line }));
  const language = { ...hidden(), ...(path.startsWith('/ar/') ? { hreflang: 'en', href: path.slice(3) } : { hreflang: 'ar', href: '/ar/' }) };
  const box = { ...hidden(), querySelector: (selector) => {
    if (selector === '[data-step1-language]') return language;
    if (selector === 'p') return lines[0];
    if (selector === 'p[lang]') return lines.find((l) => l.line.lang) || null;
    const guide = /^\[data-step1-guides~="([a-z0-9-]+)"\]$/.exec(selector);
    assert.ok(guide, selector);
    return lines.find((l) => l.line.guides?.includes(guide[1])) || null;
  } };
  // No storage and no cookie exist in this world: touching one would throw.
  vm.runInNewContext(welcomeScript(), { URLSearchParams, location: { search, pathname: path }, document: { querySelector: (s) => (s === '[data-step1-welcome]' ? box : null) } });
  const shown = lines.filter((l) => l.style.display === '');
  assert.equal(shown.length, box.style.display === '' ? 1 : 0, 'one line, or none');
  return { line: shown[0]?.line ?? null, language: language.style.display === '' ? language.href : null };
}

test('the welcome line shows for readers with the sister site\'s label and for nobody else, and stores nothing', () => {
  assert.ok(welcomed('?utm_source=step1germany&utm_medium=article_practice&utm_campaign=ar-german-levels-a1-c1').line);
  for (const search of ['', '?utm_source=google', '?utm_source=step1germany2', '?ref=step1germany', '?utm_campaign=en-plan-b1-b2&utm_content=s1g_articles_ar']) {
    assert.deepEqual(welcomed(search), { line: null, language: null }, search);
  }
  assert.ok(welcomeScript().includes(`!== '${STEP1_SOURCE}'`));
  assert.doesNotMatch(welcomeScript(), /Storage|cookie|dmAttribution/);
});

test('the welcome line takes no room while hidden and is decided before the page below it is drawn', () => {
  assert.match(welcome, /<div data-step1-welcome style="display:none"/);
  assert.match(welcome, /<p class="[^"]*" style="display:none" data-step1-guides/);
  assert.match(welcome, /<a data-step1-language style="display:none"/);
  assert.ok(welcome.indexOf('<div data-step1-welcome') < welcome.indexOf("document.querySelector('[data-step1-welcome]')"));
  const line = layout.indexOf('<Step1Welcome lang={lang} />');
  assert.ok(line > 0 && layout.indexOf('<main id="main"') < line && line < layout.indexOf('<slot />'));
  assert.equal((layout.match(/<Step1Welcome/g) || []).length, 1);
});

test('on the home page the line follows the guide the reader comes from', () => {
  const readers = {
    'german-levels-a1-c1': ['Coming from Step 1 Germany? Find your level in 40 questions, no account needed.', ['/level-test/']],
    'plan-b1-b2': ['Coming from Step 1 Germany? Find your level in 40 questions, or see all eight courses.', ['/level-test/', '/courses/']],
    'german-language-exams': ['Coming from Step 1 Germany? See what each exam asks for: Goethe, telc and DTZ (in German).', ['/pruefung/']],
    'dtz-leben-in-deutschland': ['Coming from Step 1 Germany? See what the DTZ asks for, with practice (in German).', ['/pruefung/dtz/']],
    integrationskurs: ['Coming from Step 1 Germany? See what the DTZ asks for, with practice (in German).', ['/pruefung/dtz/']],
    'german-phone-calls': ['Coming from Step 1 Germany? Find your level in 40 questions, or start with lesson 1.', ['/level-test/', '/course/a1.1/l/1']],
  };
  for (const [guide, [text, hrefs]] of Object.entries(readers)) {
    for (const language of ['en', 'tr', 'de']) {
      const { line } = welcomed(labels(`${language}-${guide}`, `s1g_articles_${language}`));
      assert.equal(say(line), text, guide);
      assert.deepEqual(links(line), hrefs, guide);
    }
    // The Arabic page has the same lines in the same order.
    const arabicLine = welcomed(labels(`ar-${guide}`, 's1g_articles_ar'), '/ar/', 'ar').line;
    assert.deepEqual(links(arabicLine), hrefs, guide);
    assert.doesNotMatch(say(arabicLine).replace(/Step 1 Germany|Goethe|telc|DTZ/g, ''), /[a-z]/i, guide);
  }
  // Every name in the table is a guide or a result page of the sister site, and stands there once.
  const named = Object.values(STEP1_READERS).flat();
  assert.equal(new Set(named).size, named.length);
  assert.ok(named.every((guide) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(guide)));
  // Links without a guide, and labels nobody has written, get the usual line.
  for (const search of [labels('team_band', 's1g_home_en'), labels('partners-page', 's1g_other_en'), labels('hub-language', 's1g_paths_ar'), labels('en-"]', 's1g_articles_en'), '?utm_source=step1germany']) {
    assert.deepEqual(links(welcomed(search).line), ['/level-test/', '/course/a1.1/l/1'], search);
  }
});

test('elsewhere the line follows the page: no lesson 1 beside an exam or a higher level', () => {
  const own = (path, lang) => step1Lines(path, lang).map(links);
  for (const [level, part] of Object.entries(firstParts)) {
    assert.ok(part.open, level);
    const path = `/courses/${level.replace('.', '-')}/`;
    assert.deepEqual(own(path), [[`/course/first?level=${level}`, '/level-test/']], path);
    assert.equal(say(step1Lines(path)[0]), 'Coming from Step 1 Germany? Try the first part of this course free, or find your level first.');
  }
  for (const path of ['/courses/', '/courses/a1-2/', '/courses/a1-exam-pack/', '/grammar/a1.2/', '/grammar/b2.1/passive/']) assert.deepEqual(own(path), [['/level-test/']], path);
  for (const path of ['/pruefung/', '/pruefung/dtz/', '/leitfaden/telc-b2/', '/telc-b1-komplettvorbereitung/']) assert.deepEqual(own(path, 'de'), [['/level-test/'], ['/level-test/']], path);
  for (const path of ['/courses/a1-1/', '/grammar/', '/grammar/a1.1/nouns-gender/', '/pricing/']) assert.deepEqual(own(path), [['/level-test/', '/course/a1.1/l/1']], path);
  // The page decides, whatever guide the reader comes from.
  assert.deepEqual(links(welcomed(labels('en-german-phone-calls', 's1g_articles_en'), '/courses/b2-1/').line), ['/course/first?level=b2.1', '/level-test/']);
});

test('on a German page the line is German for readers of a German guide and English for everybody else', () => {
  const text = (language) => say(welcomed(labels(`${language}-german-language-exams`, `s1g_articles_${language}`), '/pruefung/', 'de').line);
  assert.equal(text('de'), 'Sie kommen von Step 1 Germany? Finden Sie Ihr Niveau mit 40 Fragen, ohne Konto.');
  for (const language of ['en', 'tr', 'ru', 'es', 'ar']) assert.equal(text(language), 'Coming from Step 1 Germany? Find your level in 40 questions, no account needed.', language);
  // Without a language in the label the page's own.
  assert.match(say(welcomed('?utm_source=step1germany', '/pruefung/', 'de').line), /^Sie kommen/);
  // A sentence in the other language says so to a screen reader; no line has a word missing.
  assert.match(welcome, /<p [^\n]*lang=\{reader\}>/);
  for (const [path, lang] of [['/', 'en'], ['/ar/', 'ar'], ['/pruefung/', 'de'], ['/vergleich/', 'de'], ['/courses/b1-1/', 'en']]) {
    for (const line of step1Lines(path, lang)) assert.ok(line.parts.every((p) => p.text), path);
  }
});

test('the welcome line leads to the level test and Lektion 1, in Arabic on Arabic pages', () => {
  assert.match(welcome, /const to = \(href\) => \(lang === 'ar' \? arabicHref\(href, new Set\(\)\) : href\);/);
  assert.match(welcome, /<a href=\{to\(href\)\}>\{text\}<\/a>/);
  const routes = new Set(['/', '/pricing/', '/pruefung/', '/pruefung/dtz/', '/courses/']);
  assert.equal(arabicHref('/level-test/', routes), '/level-test/?ui=ar');
  assert.equal(arabicHref('/course/a1.1/l/1', routes), '/course/a1.1/l/1?ui=ar');
  assert.equal(arabicHref('/course/first?level=b2.1', routes), '/course/first?level=b2.1&ui=ar');
  const pages = step1Lines('/').flatMap(links).filter((href) => !/^\/(?:level-test|course)\//.test(href));
  assert.deepEqual([...new Set(pages)].sort(), ['/courses/', '/pruefung/', '/pruefung/dtz/']);
  for (const page of pages) assert.equal(arabicHref(page, routes), '/ar' + page);
  // The number is the test's own: counted from the bands it draws, and the start page says it.
  assert.equal(WRITTEN_QUESTIONS, 40);
  assert.match(levelTestSteps(false)[0].body, /^40 multiple-choice questions/);
  assert.match(read('src/components/LevelTest/LevelTestLanding.jsx'), /levelTestSteps\(signedIn\)/);
  for (const text of Object.values(STEP1_WELCOME)) assert.match(text.test, /40/);
  assert.equal(ALL_LEVELS.length, 8);
  assert.match(STEP1_WELCOME.en.courses, /\beight\b/);
});

test('readers of an Arabic guide have one tap to the other language, and it cannot send them back', () => {
  for (const language of ['en', 'de', 'tr']) assert.equal(welcomed(labels(`${language}-plan-b1-b2`, `s1g_articles_${language}`)).language, null);
  // The address carries no label, so nothing on the page it opens switches the language again, also
  // where the browser refuses to store the choice.
  for (const content of ['s1g_articles_ar', 's1g_home_ar', 's1g_other_ar', 's1g_paths_ar', 's1g_pathway_ar']) {
    assert.equal(welcomed(labels('ar-plan-b1-b2', content), '/ar/', 'ar').language, '/', content);
    // Somebody who had chosen English or German on our site stays there, with the Arabic page one tap away.
    assert.equal(welcomed(labels('ar-plan-b1-b2', content), '/courses/').language, '/ar/courses/', content);
  }
  assert.match(welcome, /\{ href: '\/', lang: 'en', name: 'English' \} : \{ href: '\/ar\/', lang: 'ar', name: 'العربية' \}/);
  // The generated Arabic pages turn this link round, and a tap on it is remembered as the choice.
  assert.match(welcome, /href=\{other\.href\} hreflang=\{other\.lang\} lang=\{other\.lang\}/);
  assert.match(read('astro-site/build-arabic.mjs'), /tag === 'a' && attr\(n,'hreflang'\) === 'ar'\) \{\s*set\(n,'href',path\)/);
  assert.match(read('astro-site/arabic.js'), /if \(a && a\.hreflang !== 'ar'\) remember\('original'\);/);
});

test('every new sentence has its Arabic, and the hand-written Arabic page says the same', () => {
  const { de, en, ar } = STEP1_WELCOME;
  const pairs = [[STEP1_FOOTER.de, STEP1_FOOTER.ar], [STEP1_FOOTER.en, STEP1_FOOTER.ar],
    ...Object.keys(ar).flatMap((k) => [...(de[k] ? [[de[k], ar[k]]] : []), [en[k], ar[k]]])];
  assert.deepEqual(Object.keys(en), Object.keys(ar));
  assert.deepEqual(Object.keys(de).filter((k) => !ar[k]), []);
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

test('the About page names the sister site once, with the addresses and the label of its own module', async () => {
  const { ABOUT } = await import('../src/data/aboutPage.js');
  assert.equal(ABOUT.actions.sister.href, step1Home('en').replace('utm_medium=footer', 'utm_medium=about'));
  assert.equal(ABOUT.actions.sister.hrefAr, step1Home('ar').replace('utm_medium=footer', 'utm_medium=about'));
});
