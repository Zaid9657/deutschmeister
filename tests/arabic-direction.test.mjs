// German inside an Arabic sentence reads in its own direction (2026-12-26).
//
// An Arabic line runs from right to left. Without a border around a German phrase the browser
// guesses at its edges, and a lesson line on /ar/courses/a1-1/ came out scrambled. The rule is
// astro-site/arabic-direction.mjs; build-arabic.mjs applies it to every page, check-arabic.mjs reads
// every built page back. Here are the rule's own cases, and the built pages when there are any.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { directionProblems, germanRuns, isolateGerman } from '../astro-site/arabic-direction.mjs';

// The page parser belongs to the Astro build. GitHub runs these tests before it installs that build, so there the
// cases that need a parsed page are skipped; later in the same run check-arabic.mjs reads every built Arabic page
// with the same rule and stops the release on a fault.
const parser = await (async () => {
  try { return await import(createRequire(new URL('../astro-site/package.json', import.meta.url)).resolve('parse5')); }
  catch (error) { if (error.code === 'MODULE_NOT_FOUND') return null; throw error; }
})();
const { parse, serialize } = parser ?? {};
const PAGES = { skip: !parser && 'the Astro build is not installed here' };

const pieces = (line) => germanRuns(line).map(([a, b]) => line.slice(a, b));
const page = (body) => parse(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><title>x</title></head><body>${body}</body></html>`);
const bodyOf = (doc) => serialize(doc).match(/<body>([\s\S]*)<\/body>/)[1];
const built = (body) => { const doc = page(body); isolateGerman(doc); return bodyOf(doc); };
const DE = (text) => `<bdi dir="ltr">${text}</bdi>`;
const PART = (text) => `<bdi dir="ltr" data-word-part="">${text}</bdi>`;

test('a German phrase takes its own signs and numbers with it', () => {
  for (const [line, expected] of [
    ['اللاحقة -chen تجعل الكلمة محايدة', ['-chen']],
    ['الكلمة Wasser (water) محايدة', ['Wasser (water)']],
    ['مدة الدرس 30 Minuten تقريبًا', ['30 Minuten']],
    ['السؤال Wie geht\'s? شائع', ['Wie geht\'s?']],
    ['أدوات مثل wo(r)- تسبق الحرف', ['wo(r)-']],
    ['البادئة ge- في الماضي', ['ge-']],
    ['الجملة „Ich komme aus Syrien.“ صحيحة', ['„Ich komme aus Syrien.“']],
    ['تبدأ بعبارة „Hallo Leute“، ثم', ['„Hallo Leute“']],
    ['شهادة telc Deutsch B1 مطلوبة', ['telc Deutsch B1']],
    ['der للمذكّر وdie للمؤنّث', ['der', 'die']],
  ]) assert.deepEqual(pieces(line), expected, line);
});

test('the Arabic sentence keeps its own signs', () => {
  // The full stop ends the Arabic sentence, not the German word.
  assert.deepEqual(pieces('استخدم أداة التعريف das.'), ['das']);
  // The list is Arabic: its commas separate two German words, each with its own border.
  assert.deepEqual(pieces('مثل aufstehen، einkaufen وغيرهما'), ['aufstehen', 'einkaufen']);
  // Brackets around the whole phrase, or with one half beside an Arabic word, are the Arabic
  // sentence's own: the browser mirrors them, so "[ge:]" reads as "[ge:]" either way.
  assert.deepEqual(pieces('المفرد (das Fenster للمفرد)'), ['das Fenster']);
  assert.deepEqual(pieces('يُنطق الحرف G هكذا [ge:] دائمًا'), ['G', 'ge:']);
  assert.deepEqual(pieces('تعني «Hallo» مرحبًا'), ['Hallo']);
});

test('an all-Arabic line is left alone, an all-German line is one piece', () => {
  assert.deepEqual(pieces('هذا نص عربي فقط (30 دقيقة).'), []);
  assert.deepEqual(pieces('  Der Mann ist groß.  '), ['Der Mann ist groß.']);
});

test('the page gets an isolate around every German phrase', PAGES, () => {
  assert.equal(built('<p>اللاحقة -chen تجعل الكلمة محايدة</p>'), `<p>اللاحقة ${PART('-chen')} تجعل الكلمة محايدة</p>`);
  // An ending or a prefix is held on one line; a phrase may still wrap between its words.
  assert.equal(built('<p>البادئة ge- في الماضي</p>'), `<p>البادئة ${PART('ge-')} في الماضي</p>`);
  assert.match(readFileSync(new URL('../astro-site/arabic.css', import.meta.url), 'utf8'), /bdi\[data-word-part\] \{ white-space:nowrap; \}/);
  // The phrase goes over a bold word: one border around all of it.
  assert.equal(built('<p>الجملة der <strong>Mann</strong> ist groß صحيحة</p>'), `<p>الجملة ${DE('der <strong>Mann</strong> ist groß')} صحيحة</p>`);
  // A second run changes nothing.
  const doc = page('<p>مثل der Tisch وdie Lampe.</p>');
  assert.equal(isolateGerman(doc).count, 2);
  const once = bodyOf(doc);
  assert.equal(isolateGerman(doc).count, 0);
  assert.equal(bodyOf(doc), once);
});

test('a link that lays out its parts side by side stays one box, so no space is lost', PAGES, () => {
  assert.equal(built('<a class="flex gap-2">قواعد المستوى A1.1</a>'), `<a class="flex gap-2"><bdi dir="rtl">قواعد المستوى ${DE('A1.1')}</bdi></a>`);
});

test('text that has its own direction, and code, is not touched', PAGES, () => {
  for (const body of ['<p dir="ltr" lang="de">Der Mann ist groß.</p>', '<script>const a = "der Mann";</script>', '<p>مثل \u2066der Tisch\u2069 هنا</p>']) {
    assert.equal(built(body), body);
  }
});

test('an arrow points where the line goes, and inside a German phrase it stays', PAGES, () => {
  assert.equal(built('<p>افتح الدرس →</p>'), '<p>افتح الدرس ←</p>');
  assert.equal(built('<p>مثل der Mann → die Männer هنا</p>'), `<p>مثل ${DE('der Mann → die Männer')} هنا</p>`);
});

test('the reader finds each fault', PAGES, () => {
  assert.equal(directionProblems(page('<p>اللاحقة -chen تجعل</p>')).problems.length > 0, true);
  assert.equal(directionProblems(page(`<p>اللاحقة -${DE('chen')} تجعل</p>`)).problems[0][0], 'a sign cut off its German word');
  assert.equal(directionProblems(page(`<p>قل „${DE('Hallo')}“ الآن</p>`)).problems[0][0], 'German quotation marks outside the German');
  assert.equal(directionProblems(page('<p>افتح الدرس →</p>')).problems[0][0], 'an arrow against the reading direction');
  assert.deepEqual(directionProblems(page(built('<p>اللاحقة -chen تجعل الكلمة das Mädchen محايدة.</p>'))), { problems: [], isolates: 2 });
});

test('build and check both use the rule', () => {
  const read = (path) => readFileSync(new URL('../astro-site/' + path, import.meta.url), 'utf8');
  assert.match(read('build-arabic.mjs'), /isolateGerman\(doc\)/);
  assert.match(read('check-arabic.mjs'), /directionProblems\(/);
  // The script that translates the live exercise must not go into a finished German phrase.
  assert.match(read('arabic.js'), /bdi\[dir=ltr\]/);
});

const arabic = new URL('../dist/ar/', import.meta.url);
test('every built Arabic page reads in the right order', { skip: PAGES.skip || (!existsSync(arabic) && 'no build here') }, () => {
  const files = readdirSync(arabic, { recursive: true }).filter((f) => f.endsWith('.html'));
  assert.ok(files.length >= 141, `only ${files.length} Arabic pages`);
  const found = [];
  let isolates = 0;
  for (const file of files) {
    const result = directionProblems(parse(readFileSync(new URL(file, arabic), 'utf8')));
    isolates += result.isolates;
    for (const [kind, line] of result.problems) found.push(`${file}: ${kind}: ${line.slice(0, 120)}`);
  }
  assert.deepEqual(found.slice(0, 20), []);
  assert.ok(isolates > 20000, `only ${isolates} German phrases with a border of their own`);
});

test('an arrow is turned for Arabic in one place only: arabic.css', () => {
  const css = readFileSync(new URL('../astro-site/arabic.css', import.meta.url), 'utf8');
  for (const d of ['m12 5 7 7-7 7', 'm12 19-7-7 7-7', 'm9 18 6-6-6-6', 'm15 18-6-6 6-6']) assert.ok(css.includes(`[d="${d}"]`), `${d} is mirrored`);
  const src = new URL('../src/', import.meta.url);
  const twice = readdirSync(src, { recursive: true }).filter((f) => f.endsWith('.jsx'))
    .filter((f) => /<(?:Arrow|Chevron)(?:Right|Left)\b[^>]*rtl:/.test(readFileSync(new URL(f, src), 'utf8')));
  assert.deepEqual(twice, [], 'a class of its own would turn the arrow back');
});
