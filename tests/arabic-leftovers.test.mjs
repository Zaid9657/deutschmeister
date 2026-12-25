// No English is left inside the Arabic pages.
//
// Until 2026-12-25 fifteen grammar pages had sentences like "«بسببي» هي BECAUSE OF me":
// the page prints a word in capitals bold, the translation went piece by piece, and a
// piece without an entry stayed English. On thirty pages the lists of common mistakes
// were English from start to end, because the page marks them as German.
// astro-site/arabic-leftovers.mjs finds both. Here it reads the catalogues and the
// committed snapshot, so a new half-translated sentence fails before anything is built;
// astro-site/check-arabic.mjs reads the built pages with the same functions.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { emphasis, englishNote, englishWords, fold, germanMarked, leftoverEnglish } from '../astro-site/arabic-leftovers.mjs';

const load = (path) => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const snapshot = load('grammar-content-cache.json');
const sentences = load('translations/snapshot/sentences.json');
const german = load('translations/snapshot/german-marked.json');

test('the finder tells English words from German ones', () => {
  assert.deepEqual(englishWords('Always use die for plurals'), ['Always', 'use', 'for']);
  assert.deepEqual(englishWords('Ich war so müde, also bin ich nach Hause gegangen.'), []);
  // German words that look English, and English words written like German nouns.
  assert.deepEqual(englishWords('Die Person ist in Not. Sie hat das Formular im Plural, will also an der Position warten.'), []);
  assert.deepEqual(englishWords('W-word, was, die, hat, man, am, an'), []);
});

test('the finder sees a word nobody translated, not a word that is quoted on purpose', () => {
  assert.deepEqual(leftoverEnglish('تعني meinetwegen because of me'), ['because', 'of']);
  assert.deepEqual(leftoverEnglish('ضع الفعل always في الموقع الثاني'), ['always']);
  assert.deepEqual(leftoverEnglish('تعني meinetwegen «بسببي»، مثل Meinetwegen kannst du gehen.'), []);
  for (const cited of ['«because of»', '"because of"', '(because of)', '\u2066because of\u2069']) {
    assert.deepEqual(leftoverEnglish('يقابل wegen بالإنجليزية ' + cited + '.'), [], cited);
  }
  assert.deepEqual(leftoverEnglish('بقي {from} من {to} في أداة Sentence X-Ray'), []);
  assert.deepEqual(englishNote('Deutsch vs. Englisch: "The"'), []);
});

test('no Arabic text in any catalogue has English left inside', () => {
  const found = [];
  const read = (file, value, key) => {
    if (typeof value === 'string') {
      const words = leftoverEnglish(value);
      if (words.length) found.push(file + ' [' + words.join(', ') + '] ' + key.slice(0, 80));
    } else if (value && typeof value === 'object') for (const [k, item] of Object.entries(value)) read(file, item, k);
  };
  for (const folder of ['translations/', 'translations/snapshot/']) {
    for (const file of readdirSync(new URL('../' + folder, import.meta.url))) if (file.endsWith('.json')) read(file, load(folder + file), '');
  }
  assert.deepEqual(found, []);
});

// Printed letter for letter, without bold words (RuleContent.astro), or not printed at all.
const PLAIN = /^(formal_note_en|content\.(rows|masculine_meanings|exchanges|lines)\.|content\.steps\.\d+\.title_en|content\.groups\.\d+\.verbs\.)/;

test('every sentence that the page prints with a bold word has one whole Arabic sentence', () => {
  const known = new Set(Object.keys(sentences).map(fold));
  const missing = new Set();
  let bold = 0;
  const walk = (value, key, where) => {
    if (typeof value === 'string') {
      if (/(^|_)de$|^(wrong|correct|german)$/.test(key) || PLAIN.test(where) || !emphasis(value).length) return;
      bold++;
      if (!known.has(fold(value))) missing.add(where + ' [' + emphasis(value).join(', ') + '] ' + value.slice(0, 90));
    } else if (Array.isArray(value)) value.forEach((item, i) => walk(item, key, where + '.' + i));
    else if (value && typeof value === 'object') for (const [k, item] of Object.entries(value)) walk(item, k, where ? where + '.' + k : k);
  };
  for (const rule of snapshot.rules) walk(rule, '', '');
  assert.deepEqual([...missing], []);
  assert.ok(bold > 100, 'the walk reads the rules: ' + bold);
});

test('every English line that the page marks as German has its Arabic', () => {
  const known = new Set(Object.keys(german).map(fold));
  const lines = germanMarked(snapshot).filter((line) => englishNote(line.text).length);
  assert.ok(lines.length > 80, 'the walk reads the marked lines: ' + lines.length);
  assert.deepEqual([...new Set(lines.filter((line) => !known.has(fold(line.text))).map((line) => line.where + ' ' + line.text.slice(0, 90)))], []);
});

test('the two lists hold nothing but translated English', () => {
  // A purely German line must not be in here: the page would lose its German example.
  for (const [key, value] of Object.entries(german)) {
    assert.ok(englishWords(key).length > 0 || /\(formal( passive)?\)$/.test(key), 'purely German: ' + key);
    assert.match(value, /[ء-ي]/, key);
  }
  for (const [key, value] of Object.entries(sentences)) assert.match(value, /[ء-ي]/, key);
});
