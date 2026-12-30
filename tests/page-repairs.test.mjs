// The repairs of the website check of 2026-12-24 on the static pages: doors, prices, words and
// accessibility. Each test pins the state a visitor needs, not the wording around it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { ALL_LEVELS, COURSE_PRO_DAYS, SELLABLE_LEVELS, deEur, launchPrice, regularPrice } from '../src/data/pricing.js';
import { NAV_GROUPS } from '../src/data/navigation.js';
import { EXAM_ROUTE } from '../src/data/offers.js';
import { EXAM_TRACKS } from '../src/data/examTracks.js';
import { resolveModelltestGate } from '../src/data/modelltestGate.js';
import { PLACEMENT_TEST_MINUTES, PROMISE_LINE } from '../src/data/marketing.js';
import comparisons from '../src/data/competitorComparisons.js';
import { salesCurriculum } from '../astro-site/src/data/salesCurriculum.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const files = readdirSync(new URL('../astro-site/src/', import.meta.url), { recursive: true })
  .map((f) => `astro-site/src/${String(f).replaceAll('\\', '/')}`).filter((f) => /\.(?:astro|jsx)$/.test(f));
/** Source without comments: a note may quote what the page no longer says. */
const said = (p) => read(p).replace(/\{?\/\*[\s\S]*?\*\/\}?/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*\/\/.*$/gm, '');
const css = read('astro-site/src/styles/concept4.css');
const layout = read('astro-site/src/layouts/Layout.astro');

test('the homepage offers the first course with its price and an exam door right after the free lesson', () => {
  const home = read('astro-site/src/pages/index.astro');
  const doors = read('astro-site/src/components/concept/HomeDoors.astro');
  const at = ['c4-home-hero', '<HomeDoors', '<RouteBand'].map((m) => home.indexOf(m, home.indexOf('<Layout')));
  assert.ok(at.every((i) => i > 0) && at[0] < at[1] && at[1] < at[2], 'first screen, doors, route');
  assert.match(doors, /<CoursePrice level=\{level\} compact \/>/, 'the price comes from pricing.js, without a savings claim');
  assert.match(doors, /data-course-cost[\s\S]*data-price-until[\s\S]*PRICE_TAX_NOTE/, 'with its launch terms and the VAT note');
  assert.match(doors, /href=\{`\/courses\/\$\{levelToSlug\(level\)\}\/`\} class="c4-button"/);
  assert.match(doors, /href="\/pruefung\/" class="c4-button c4-button-outline"/);
  assert.equal((doors.match(/class="c4-button"/g) || []).length, 1, 'one filled button');
});

test('exams are on the first level of the menu and the site\'s name is in the phone header', () => {
  const promoted = layout.match(/const PROMOTED = \[([^\]]*)\]/)[1];
  assert.match(promoted, /'pruefung'/);
  const exams = NAV_GROUPS.flatMap((g) => g.items).find((i) => i.key === 'pruefung');
  assert.equal(exams.href, '/pruefung/');
  assert.match(exams.labelEn, /^Exams/);
  const menu = layout.slice(layout.indexOf('c4-mobile-panel'));
  assert.ok(menu.indexOf('{promoted.map(') < menu.indexOf('More ways to learn'), 'before the nested list');
  assert.match(menu, /More ways to learn<\/summary>\{navItems\.filter\(\(item\) => !PROMOTED\.includes\(item\.key\)/);
  assert.doesNotMatch(css, /\.c4-site-nav \.c4-brand[^{]*span:last-child[^{]*\{[^}]*(?:display: none|clip)/, 'the name is not hidden on a phone');
});

test('telc B1 says the same thing on the exam page, in the guides and on the plan\'s own page', () => {
  const hub = said('astro-site/src/pages/pruefung/[slug].astro');
  const guide = said('astro-site/src/pages/leitfaden/[slug].astro');
  const plan = said('astro-site/src/pages/telc-b1-komplettvorbereitung.astro');
  for (const page of [hub, guide]) {
    assert.match(page, /telcPilotVariant\(\)/, 'the sale switch decides, not a typed state');
  }
  // The guide and the plan's own page say that the plan is closed. The exam page does not name it any more
  // (2026-12-26): a retired plan is no argument for a course. It sells the two courses that exist.
  assert.match(guide, /nicht mehr buchbar/);
  const closed = hub.slice(hub.indexOf('data-exam-courses>'), hub.indexOf('</section>', hub.indexOf('data-exam-courses>')));
  assert.match(closed, /Die passenden Kurse: \{levelCourses\.map/);
  assert.match(closed, /<CoursePrice level=\{course\.level\} language="de"/);
  assert.match(closed, /Ersten Teil kostenlos testen/);
  assert.doesNotMatch(hub, /nicht mehr buchbar/);
  assert.doesNotMatch(closed, /Tage-Plan|Komplettvorbereitung|Fahrplan/);
  assert.match(hub, /planClosed = ownPlanPage && !telcPilotVariant\(\)/);
  assert.match(hub, /!planClosed/, 'the plan card is gone while the plan is closed');
  // What exists instead: the two level courses, from the station data.
  assert.match(hub, /levelCourses = hub\.sublevels\.map\(stationFor\)\.filter\(\(s\) => s\?\.status === 'ticket'\)/);
  const top = plan.slice(plan.indexOf('<Layout'), plan.indexOf('<h1'));
  assert.match(top, /!variantId && <p[^>]*data-telc-availability>Der Kurs ist nicht mehr buchbar/, 'said before the headline');
  assert.match(top, /\/courses\/b1-1\//);
  assert.match(top, /\/courses\/b1-2\//);
  // No door of the shared offer copy leads to the closed plan.
  assert.ok(!EXAM_ROUTE.links.some((l) => l.href.includes('telc-b1-komplettvorbereitung')));
});

test('an exam without a plan of its own names the course that opens its practice test', () => {
  const hub = said('astro-site/src/pages/pruefung/[slug].astro');
  assert.match(hub, /sellsCourses = !hub\.courseHref \|\| planClosed/);
  const section = hub.slice(hub.indexOf('data-exam-courses>'), hub.indexOf('</section>', hub.indexOf('data-exam-courses>')));
  assert.match(section, /<CoursePrice level=\{course\.level\} language="de" compact \/>/);
  assert.match(section, /Sie sind keine Prüfungskurse\./);
  assert.match(section, /href=\{course\.coursePage\}/);
  assert.match(section, /mockStep && course\.level === planCourse\?\.level && <p[^>]*>Mit unserem kurzen Übungstest zu dieser Prüfung\.<\/p>/, 'the test is named at the course that opens it');
  assert.match(hub, /planCourse = [\s\S]{0,120}hub\.sublevels\?\.\[hub\.sublevels\.length - 1\]/, 'the top level, the one the test is gated on');
  const withoutPlan = EXAM_TRACKS.filter((t) => !t.courseHref);
  assert.deepEqual(withoutPlan.map((t) => [t.slug, resolveModelltestGate(t.slug).gateLevel]), [['goethe-b1', 'b1.2'], ['dtz', 'b1.1'], ['telc-b2', 'b2.2']]);
  for (const t of withoutPlan) assert.equal(t.sublevels.at(-1), resolveModelltestGate(t.slug).gateLevel);
});

test('a course page names exactly the practice tests its course opens, as ours', () => {
  const tests = said('astro-site/src/components/concept/ExamTests.astro');
  assert.match(tests, /EXAM_TRACKS\.filter\(\(track\) => resolveModelltestGate\(track\.slug\)\?\.gateLevel === level\)/, 'the app\'s own rule');
  assert.match(tests, /They are ours, not official papers\./);
  assert.match(tests, /It is ours, not an official paper\./);
  const page = said('astro-site/src/pages/courses/[level].astro');
  assert.equal((page.match(/<ExamTests level=\{level\} \/>/g) || []).length, 2, 'both kinds of course page');
  assert.ok(page.lastIndexOf('<ExamTests', page.indexOf('<Benefits')) > page.indexOf('coming ?'), 'never on a course that is not for sale');
});

test('the chooser opens the existing course guide and leaves checkout there', () => {
  const list = read('astro-site/src/pages/courses/index.astro');
  assert.doesNotMatch(list, /PurchaseDoor|CourseCheckout|data-course-door/);
  assert.match(list, /href=\{r.href\} data-details/);
  assert.match(read('astro-site/src/pages/courses/[level].astro'), /<PurchaseDoor level=\{level\} surface="level_hero"/);
});

test('only a dated future amount may be struck on pricing, and no price line opens with a dot', () => {
  const component = 'astro-site/src/components/CoursePrice.astro';
  assert.match(said(component), /From \{from\} · <s dir="ltr">\{eur\(regularPrice\(level\)\)\}<\/s>/);
  for (const file of files) if (file !== component) assert.doesNotMatch(said(file), /<s[ >]|<del[ >]|line-through[^'"`]*(?:price|Price)/, file);
  const display = read('astro-site/src/lib/coursePriceDisplay.js');
  assert.doesNotMatch(display, /createElement\('(?:s|del)'\)/);
  assert.match(css, /\[data-price-separator\] \{ display: none; \}/);
  assert.match(read('astro-site/src/pages/courses/index.astro'), /<bdi dir="ltr">\{r.code\}<\/bdi>\s*<strong>\{r.guide.title\}<\/strong>/, 'each course has a clear action');
});

test('buttons on the static pages share one shape', () => {
  assert.match(css, /\.c4-button \{[^}]*border-radius: (?:999px|9999px|theme\('borderRadius\.pill'\))/);
  for (const file of files) {
    for (const [, name, value] of said(file).matchAll(/const (BTN\w*)\s*=\s*(?:\n\s*)?['"`]([^'"`]*)/g)) {
      if (/\brounded-/.test(value)) assert.match(value, /\brounded-pill\b/, `${file}: ${name}`);
    }
  }
});

test('pricing leads with the free first lesson followed by the free level test', () => {
  const pricing = read('astro-site/src/pages/pricing.astro');
  assert.match(pricing, /<LaunchCard \/>[\s\S]*class="c4-button">Try lesson 1 free — no account<\/a>\s*<a href="\/level-test\/" class="c4-button c4-button-outline">Find your level — \{PLACEMENT_TEST_MINUTES\} minutes, free/);
});

test('a unit shows a picture of its own topic, or none', () => {
  for (const level of ['a1.1', 'a1.2']) {
    const { units } = salesCurriculum(level);
    const names = units.map((u) => u.picture?.name).filter(Boolean);
    assert.equal(new Set(names).size, names.length, `${level}: no picture stands for two topics`);
    for (const u of units.filter((x) => x.picture)) assert.ok(u.picture.alt.length > 10, `${level} unit ${u.checkpoint.nr}`);
  }
  const shopping = salesCurriculum('a1.1').units[1];
  assert.match(shopping.lessons[0].titleEn, /Shopping/);
  assert.equal(shopping.picture.name, 'cando-market');
  assert.doesNotMatch(JSON.stringify(salesCurriculum('a1.1').units.map((u) => u.picture)), /doctor/);
});

test('the lesson preview shows no raw asterisks', () => {
  const proof = read('astro-site/src/components/proof/CourseProof.astro') + read('astro-site/src/pages/courses/[level].astro');
  assert.match(proof, /replace(?:All)?\((?:'\*'|\/\\\*\/g|\/\\\*\+\/g)/);
});

test('the grammar page: readable fields, distinct table names, targets a thumb can hit', () => {
  const player = read('astro-site/src/components/ExercisePlayer.jsx');
  const inputs = [...player.matchAll(/<input[\s\S]*?\/>/g)].map(([tag]) => tag);
  assert.ok(inputs.length > 0);
  for (const tag of inputs.filter((x) => !/type="(?:radio|checkbox)"/.test(x))) assert.match(tag, /\btext-base\b/, 'below 16 px iOS zooms into the field');
  const rule = read('astro-site/src/components/RuleContent.astro');
  assert.doesNotMatch(rule, /<(?:p|li|td|div)\b[^>]*\btext-xs\b|text-\[1[0-3]px\]|text-\[0\.6/, 'no 12 px notes');
  assert.doesNotMatch(rule, /text-(?:graphite|ink)[\w-]*\/\d+/, 'no faded text colour');
  const regions = [...rule.matchAll(/<[^>]*role="region"[^>]*>/g)].map(([tag]) => tag);
  assert.ok(regions.length >= 2);
  for (const tag of regions) assert.match(tag, /aria-labelledby=\{tableName\}/, 'a table is named by its own title');
  for (const page of ['astro-site/src/pages/grammar/[level].astro', 'astro-site/src/pages/grammar/[level]/[slug].astro']) {
    assert.match(read(page), /const CRUMB = [`'"][^`'"]*min-h-(?:11|\[44px\])/, `${page}: path links are 44 px high`);
  }
});

test('comparison pages: our price is derived, our terms are true and nobody is belittled', () => {
  const all = Object.values(comparisons);
  const nb = (n) => deEur(n).replace(' ', '\u00a0');
  const launch = SELLABLE_LEVELS.map(launchPrice), later = SELLABLE_LEVELS.map(regularPrice);
  for (const page of all) {
    const text = JSON.stringify(page);
    assert.doesNotMatch(text, /Jederzeit kündbar|keine Vertragsbindung/, 'courses are bought once');
    assert.doesNotMatch(text, /50 XP|lobt/);
    const row = page.comparisonTable.find((f) => /^Preis/.test(f.feature));
    for (const n of [Math.min(...launch), Math.max(...launch), Math.min(...later), Math.max(...later)]) assert.ok(row.us.includes(nb(n)), `${row.us} names ${n}`);
    assert.match(row.us, /Einmal zahlen, kein Abo/);
    assert.ok(row.us.includes(`${COURSE_PRO_DAYS} Tage AI Practice`));
  }
});

test('the level test has one length on the static pages', () => {
  assert.equal(PLACEMENT_TEST_MINUTES, 20);
  for (const file of files) assert.doesNotMatch(said(file), /in wenigen Minuten|in a few minutes/i, file);
});

test('English page text says lesson, and the AI part has one name', () => {
  for (const file of ['astro-site/src/pages/index.astro', 'astro-site/src/pages/pricing.astro', 'astro-site/src/pages/courses/index.astro', 'astro-site/src/components/concept/HomeDoors.astro', 'astro-site/src/components/linie/FirstStop.astro', 'astro-site/src/layouts/Layout.astro', 'astro-site/src/pages/grammar/[level]/[slug].astro']) {
    const body = said(file).replace(/^(?:const|export const) (?:title|description)\b[\s\S]*?;$/gm, '').replace(/description="[^"]*"|description=\{`[^`]*`\}/g, '');
    assert.doesNotMatch(body, />[^<{]*\bLektion(?:en)? \d|\bAI tools\b/, file);
  }
});

test('every new sentence of these repairs has its Arabic, and none is a copy of the source', () => {
  const arabic = JSON.parse(read('translations/site-fixes.json'));
  assert.ok(Object.keys(arabic).length > 150);
  for (const [source, text] of Object.entries(arabic)) {
    assert.match(text, /[\u0600-\u06ff]/, source);
    assert.doesNotMatch(text, /\*/, source);
  }
  for (const needed of [PROMISE_LINE, 'Exams · DE', 'Plan and purchases', 'I have an exam', 'Choose your exam', 'Der Kurs ist nicht mehr buchbar.']) assert.ok(arabic[needed], needed);
  assert.equal(ALL_LEVELS.length, 8);
});

test('a wrong/correct line is marked German only when it is German', async () => {
  const { lineLang } = await import('../astro-site/src/lib/lineLanguage.js');
  const lines = new Set();
  const walk = (value, key) => {
    if (typeof value === 'string') { if (key === 'wrong' || key === 'correct') lines.add(value); }
    else if (Array.isArray(value)) value.forEach((v) => walk(v, key));
    else if (value && typeof value === 'object') Object.entries(value).forEach(([k, v]) => walk(v, k));
  };
  walk(JSON.parse(read('grammar-content-cache.json')).rules);
  const english = [...lines].filter((l) => !lineLang(l));
  assert.ok(lines.size > 600 && english.length > 40, `${english.length} of ${lines.size}`);
  // None of them starts like a German example sentence.
  for (const l of english) assert.doesNotMatch(l, /^(?:Ich|Du|Er|Wir|Ihr|Das|Der|Die|Es|Was|Wo|Wie) /, l);
  // Without the German mark the Arabic page looks such a line up like any other sentence.
  const arabic = JSON.parse(read('translations/site-fixes.json'));
  assert.deepEqual(english.filter((l) => !/[ء-ي]/.test(arabic[l.trim()] ?? '')), []);
  assert.equal(lineLang('Always learn der/die/das with the noun'), undefined);
  assert.equal(lineLang('mein Kinder (my children)'), 'de');
  assert.equal(lineLang('Ich gehe nach Hause.'), 'de');
  for (const file of ['astro-site/src/components/RuleContent.astro', 'astro-site/src/pages/grammar/[level]/[slug].astro']) {
    const source = read(file);
    assert.match(source, /lang=\{lineLang\(m\.wrong\)\}/); assert.match(source, /lang=\{lineLang\(m\.correct\)\}/);
    assert.doesNotMatch(source, /lang="de">\{(?:String\()?m\.(?:wrong|correct)/);
  }
});

test('bold words keep abbreviations and German nouns in their normal spelling', () => {
  // The frontmatter is plain JavaScript: run it with the text a page passes in.
  const [, code] = read('astro-site/src/components/RichText.astro').split(/^---$/m);
  const show = (text, lang) => new Function('Astro', `${code}\nreturn segs.map((s) => (s.b ? '*' + s.v + '*' : s.v)).join('');`)({ props: { text, lang } });
  assert.equal(show('Instead of watching TV, send an SMS with your ID.'), 'Instead of watching TV, send an SMS with your ID.');
  assert.equal(show('haben + PARTIZIP II'), 'haben + *Partizip* II');
  assert.equal(show('The VERB is ALWAYS second.'), 'The *verb* is *always* second.');
  assert.equal(show('Das VERB steht IMMER am ENDE.', 'de'), 'Das *Verb* steht *immer* am *Ende*.');
  assert.equal(show('MEANING: a label stays'), 'MEANING: a label stays');
});

test('the -ung answer names the words where -ung is part of the stem', () => {
  const topics = read('astro-site/src/lib/topicSeo.js');
  assert.doesNotMatch(topics, /Yes, without exception/);
  assert.match(topics, /In der Sprung or der Schwung, -ung is not an ending but part of the stem\./);
});
