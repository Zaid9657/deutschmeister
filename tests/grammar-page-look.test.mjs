// The look of the grammar pages, the exam pages and the guides (2026-12-26).
//
// The 84 topic pages looked like another product: tables and labels in a typewriter face, text of
// 10 and 11 px, pink and orange mistake boxes, emoji as bullets, "der / Mann" broken in the middle
// of a table cell, and 19,000 px to scroll on a phone. These tests hold the repair in the sources
// and run the two table rules (astro-site/src/lib/tableColumns.js) over every table of the snapshot.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { germanCell, germanColumns, unbrokenColumns } from '../astro-site/src/lib/tableColumns.js';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const snapshot = JSON.parse(read('grammar-content-cache.json'));

const TOPIC = 'astro-site/src/pages/grammar/[level]/[slug].astro';
const RULE = 'astro-site/src/components/RuleContent.astro';
const PLAYER = 'astro-site/src/components/ExercisePlayer.jsx';
const GRAMMAR = [TOPIC, 'astro-site/src/pages/grammar/[level].astro', 'astro-site/src/pages/grammar/index.astro', RULE, PLAYER];
const EXAMS = [
  'astro-site/src/pages/pruefung/index.astro', 'astro-site/src/pages/pruefung/[slug].astro',
  'astro-site/src/pages/leitfaden/index.astro', 'astro-site/src/pages/leitfaden/[slug].astro',
  'astro-site/src/components/LanguageNotice.astro',
];
/** The file without its comments: they may name what was removed. */
const code = (path) => read(path).replace(/\{\/\*[\s\S]*?\*\/\}|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, '').replace(/(^|\s)\/\/ .*$/gm, '$1');

test('grammar cards contain the oversized highlight with room for keyboard focus', () => {
  for (const file of [TOPIC, 'astro-site/src/pages/grammar/index.astro']) {
    assert.match(code(file), /atropos-inner !overflow-clip \[overflow-clip-margin:8px\]/, file);
  }
});

test('no typewriter face in the grammar pages, the exam pages and the guides', () => {
  for (const file of [...GRAMMAR, ...EXAMS]) assert.doesNotMatch(code(file), /\bfont-(?:data|accent|mono)\b/, file);
});

test('no text under 12 px in the grammar pages, the exam pages and the guides', () => {
  for (const file of [...GRAMMAR, ...EXAMS]) {
    for (const [size, value, unit] of code(file).matchAll(/text-\[(\d*\.?\d+)(rem|px)\]/g)) {
      assert.ok(Number(value) * (unit === 'rem' ? 16 : 1) >= 12, `${file}: ${size}`);
    }
  }
});

test('mistakes stand in the neutral wash: struck through in ink, no pink, no orange', () => {
  const source = code(RULE);
  const box = source.slice(source.indexOf("arrType === 'mistakes' && ("), source.indexOf("arrType === 'dialogue' && ("));
  assert.ok(box.length > 200, 'the mistakes block was not found');
  assert.match(box, /border border-rule bg-paper-sunk/);
  assert.match(box, /line-through/);
  for (const file of [RULE, TOPIC]) {
    assert.doesNotMatch(code(file), /\b(?:bg|text|border|from|to)-(?:red|rose|pink|orange|amber|yellow|limette|fehler|warn)[a-z-]*\b/, file);
  }
});

test('no emoji as a bullet, a label or an icon', () => {
  for (const file of GRAMMAR) {
    assert.deepEqual(code(file).match(/\p{Emoji_Presentation}|\uFE0F|\u{1F9E0}/gu) ?? [], [], file);
  }
});

test('the colours of the four cases are never decoration here', () => {
  for (const file of [...GRAMMAR, ...EXAMS]) assert.doesNotMatch(code(file), /\bkasus-/, file);
});

// ---------------------------------------------------------------- the long page

test('later rule cards fold on a phone, and their text is in the HTML and open without a script', () => {
  const source = code(TOPIC);
  const folds = [...source.matchAll(/<details\b[^>]*data-fold=[^>]*>/g)].map((m) => m[0]);
  assert.equal(folds.length, 2, 'the rule cards and the word tables');
  for (const fold of folds) assert.match(fold, /^<details open /, 'open in the HTML: nothing is hidden from a reader without a script or a search engine');
  // Only the script closes them, only on a phone, and a link to a rule opens its card again.
  assert.match(source, /matchMedia\('\(max-width: ?639px\)'\)/);
  assert.match(source, /details\[data-fold/);
  assert.match(source, /card\.open = true/);
  assert.match(source, /'hashchange', openTarget/);
  assert.match(source, /beforeprint/);
  // The heading of a card stands in its summary, with the anchor that the list on top links to.
  assert.match(source, /<summary[\s\S]{0,300}<h3 id=\{`rule-\$\{ri \+ 1\}`\}/);
  assert.match(source, /href=\{`#rule-\$\{ri \+ 1\}`\}/);
  assert.match(source, /id="contents-h"[^>]*>On this page</);
});

test('one next step: the free door first, then the course with its derived price', () => {
  const source = code(TOPIC);
  assert.equal(source.match(/>Your next step</g)?.length, 1);
  const from = source.indexOf('>Your next step<');
  const card = source.slice(from, source.indexOf('</section>', from));
  const places = ["onsiteHref('freeCourse', 'grammar', slug)", '<FreePart level={level}', 'href={courseOffer.href}', '<CoursePrice level={level}', '{courseOffer.terms}'].map((part) => card.indexOf(part));
  assert.ok(places.every((at) => at > 0), `a part of the card is missing: ${places}`);
  assert.deepEqual([...places].sort((a, b) => a - b), places, 'free first, then the course, then the price');
  assert.doesNotMatch(card, /[€$]\s?\d|\d\s?€/, 'no typed price');
  assert.doesNotMatch(card, /onsiteHref\('signup'/, 'the account is not the next step');
});

// ---------------------------------------------------------------- the tables

const humanize = (key) => key.replace(/_(en|de)$/, '').replace(/_/g, ' ');
/** Every table a rule card prints: { headers, rows } and lists of flat records. */
function* tablesOf(node, topic) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    const flat = node.length > 0 && node.every((o) => o && typeof o === 'object' && !Array.isArray(o) && Object.values(o).every((v) => v === null || typeof v !== 'object'));
    if (flat && !node.some((o) => ['wrong', 'correct', 'speaker', 'step'].some((k) => k in o))) {
      const keys = [...new Set(node.flatMap(Object.keys))];
      yield { topic, heads: keys.map(humanize), rows: node.map((o) => keys.map((k) => o[k])) };
    }
    for (const item of node) yield* tablesOf(item, topic);
    return;
  }
  if (Array.isArray(node.headers) && Array.isArray(node.rows) && node.headers.length && node.rows.length) {
    yield { topic, heads: node.headers, rows: node.rows.map((r) => (Array.isArray(r) ? r : [r])) };
  }
  for (const value of Object.values(node)) yield* tablesOf(value, topic);
}
const tables = [...tablesOf(snapshot, 'snapshot')];

test('a German cell is told from an English one', () => {
  for (const german of ['der Mann', 'Ich helfe dir.', 'gut (good)', 'dem/einem', 'was']) assert.equal(germanCell(german), true, german);
  for (const english of ['the man', 'to help', 'I help you.', 'Table is masculine', '', '—', '12']) assert.equal(germanCell(english), false, english);
});

test('bold is the German column, never the explanation and never the whole table', () => {
  assert.deepEqual(germanColumns(['English', 'German', 'Why Different'], [['the table', 'der Tisch', 'Table is masculine']]), [false, true, false]);
  assert.deepEqual(germanColumns(['Gender', 'Nominative', 'Dative'], [['Masculine', 'der', 'dem'], ['Feminine', 'die', 'der']]), [false, true, true]);
  // The form is bold, not the example sentence beside it.
  assert.deepEqual(germanColumns(['Verb', 'Meaning', 'Example'], [['helfen', 'to help', 'Ich helfe dir.']]), [true, false, false]);
  assert.ok(tables.length > 300, `only ${tables.length} tables found in the snapshot`);
  let marked = 0;
  for (const { heads, rows } of tables) {
    const german = germanColumns(heads, rows);
    assert.equal(german.length, heads.length);
    if (heads.length > 1) assert.ok(!german.every(Boolean), `every column bold: ${heads}`);
    german.forEach((yes, c) => { if (yes) assert.doesNotMatch(String(heads[c]).trim(), /^(?:english|meaning|translation|note|gender|case|person)$/i); });
    if (german.some(Boolean)) marked++;
  }
  assert.ok(marked / tables.length > 0.6, `a German column in only ${marked} of ${tables.length} tables`);
});

test('a short form stays on one line, a sentence may wrap', () => {
  const heads = ['Gender', 'Example', 'Meaning'];
  const rows = [['Masculine', 'der Mann', 'the man'], ['Feminine', 'die Frau', 'the woman']];
  assert.equal(unbrokenColumns(heads, rows, [false, true, false])[1], true, '"der Mann" does not become "der / Mann"');
  assert.equal(unbrokenColumns(['Verb', 'Example'], [['helfen', 'Ich helfe meiner Mutter gern im Garten.']], [true, false])[1], false);
  for (const { heads, rows } of tables) {
    unbrokenColumns(heads, rows, germanColumns(heads, rows)).forEach((whole, c) => {
      if (whole) for (const row of rows) assert.ok(String(row[c] ?? '').length <= 18, `a sentence held on one line: ${row[c]}`);
    });
  }
});

test('the template uses both rules for every table', () => {
  const source = code(RULE);
  assert.match(source, /cols\.german\[c\] && 'font-bold'/);
  assert.match(source, /cols\.whole\[c\] && 'whitespace-nowrap'/);
  assert.equal(source.match(/<table\b/g).length, source.match(/class:list=\{tdClass\(/g).length);
  assert.doesNotMatch(source, /break-all|break-words|\[overflow-wrap|hyphens-/, 'no word is cut in the middle');
});

// ---------------------------------------------------------------- the built pages, when there are any

const built = new URL('../astro-site/dist/grammar/', import.meta.url);
test('built topic pages: all rules in the HTML, folds open, one next step', { skip: !existsSync(built) && 'no build here' }, () => {
  const pages = readdirSync(built, { recursive: true }).filter((f) => /^[ab]\d\.\d\/[^/]+\/index\.html$/.test(f));
  assert.equal(pages.length, 84);
  for (const page of pages) {
    const html = readFileSync(new URL(page, built), 'utf8');
    const folds = html.match(/<details\b[^>]*data-fold[^>]*>/g) ?? [];
    for (const fold of folds) assert.match(fold, /\sopen(?=[\s>=])/, `${page}: a fold is closed in the HTML`);
    assert.equal(html.match(/>Your next step</g)?.length, 1, page);
    const anchors = [...html.matchAll(/href="#(rule-\d+)"/g)].map((m) => m[1]);
    for (const id of anchors) assert.ok(html.includes(`id="${id}"`), `${page}: #${id} leads nowhere`);
  }
});
