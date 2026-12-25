// The grammar lessons do not teach the wrong rules found on 2026-12-24.
//
// "Ich mag DIE Musik" was shown as the German for "I like music", and "-ung = always
// feminine. No exceptions!" was a rule (der Sprung, der Schwung). Reading every other
// "always", "never" and "no exceptions" line turned up more of the same kind:
// migrations/2026-12-25-grammar-wrong-rules.sql lists them with the German that proves it.
// The text lives in the database. This guards the committed snapshot, the migration and
// the Arabic catalogues, so a later dump that brings an old claim back fails here.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fold } from '../astro-site/arabic-leftovers.mjs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const cache = JSON.parse(read('grammar-content-cache.json'));
const topicId = (level, slug) => cache.topics.find((t) => t.sub_level === level && t.slug === slug).id;
const lesson = (level, slug) => {
  const id = topicId(level, slug);
  return JSON.stringify([cache.rules, cache.examples, cache.exercises].map((rows) => rows.filter((r) => r.topic_id === id)));
};

const LESSONS = [
  ['A1.1', 'definite-articles',
    [/Ich mag DIE Musik/i, /German adds \\"the\\" to general statements/, /-chen and -lein always trigger/, /-ung ending = always feminine/, /Female people are always feminine/, /etwas bestimmtes/],
    [/Ich mag Musik/, /im Sommer/, /der Sprung/, /etwas Bestimmtes/]],
  ['A1.1', 'nouns-gender', [/female people always take die/, /-ung[^"]{0,40}no exceptions/i], [/words for women normally take die/, /der Sprung/]],
  ['A1.2', 'basic-sentence-structure', [/no exceptions/i], [/Kommst du\?/]],
  ['A2.2', 'simple-past-sein-haben', [/es war is always singular/, /ist immer Singular, nie waren/], [/The sentence is about the weather/]],
  ['B1.1', 'relative-clauses-nom-acc', [/brauchen kommas/], [/brauchen Kommas/]],
  ['B1.2', 'verbs-with-prepositions', [/ALWAYS accusative: auf, für/, /auf\/für\/über\/um = Akkusativ/], [/bestehen auf \+ dative/]],
  ['B1.2', 'passive-voice-present', [/DEM LEHRER/], [/von wem\. Das Buch wird von dem Lehrer gelesen/]],
  ['B2.2', 'review-integration', [/realitätsstatus/], [/ob etwas wirklich ist/]],
  ['B2.2', 'modal-particles', [/never at the very beginning or end/], [/They never open a sentence/]],
];

test('the wrong rules are gone from the snapshot and the right ones are there', () => {
  for (const [level, slug, gone, present] of LESSONS) {
    const text = lesson(level, slug);
    for (const claim of gone) assert.equal(claim.test(text), false, slug + ' still says ' + claim);
    for (const rule of present) assert.equal(rule.test(text), true, slug + ' does not say ' + rule);
  }
});

const sql = read('migrations/2026-12-25-grammar-wrong-rules.sql');
const updates = sql.split(/\n(?=update grammar_)/).slice(1);
const unquote = (s) => s.replace(/''/g, "'");

test('the migration writes exactly the text of the snapshot, and only over the old text', () => {
  assert.equal(updates.length, 21);
  for (const update of updates) {
    const table = update.match(/^update grammar_(rules|examples|exercises)\n/)[1];
    const id = update.match(/\nwhere id = '([0-9a-f-]{36})'/)[1];
    const row = cache[table].find((r) => r.id === id);
    const [set, where] = update.split('\nwhere id = ');
    const now = JSON.stringify(row);
    const written = [
      ...set.matchAll(/to_jsonb\('((?:[^']|'')*)'::text\)/g),
      ...set.matchAll(/^(?:set | {4})(?:title|explanation|memory_trick|key_insight|formal_note|why_correct)_\w+ = '((?:[^']|'')*)'/gm),
    ].map((m) => unquote(m[1]));
    const guards = [...where.matchAll(/\n {2}and .+? = '((?:[^']|'')*)'/g)].map((m) => unquote(m[1]));
    assert.ok(written.length > 0, id);
    assert.equal(guards.length, written.length, id + ': every changed text is guarded by its old value');
    for (const text of written) assert.ok(now.includes(JSON.stringify(text).slice(1, -1)), id + ' snapshot lacks: ' + text.slice(0, 80));
    for (const text of guards) assert.ok(!written.includes(text), id + ' changes nothing: ' + text.slice(0, 80));
  }
  // Text only: no answer, option, access rule or price is touched.
  assert.equal(/correct_answer|options|is_free|is_premium|price|delete |insert |alter |drop /i.test(sql.replace(/^--.*$/gm, '')), false);
});

test('the Arabic page is right before and after the migration', () => {
  const catalogue = new Map();
  const names = [...readdirSync(new URL('../translations/', import.meta.url)).filter((f) => f.endsWith('.json')), 'snapshot/sentences.json', 'snapshot/german-marked.json'];
  for (const name of names) for (const [key, value] of Object.entries(JSON.parse(read('translations/' + name)))) catalogue.set(fold(key), value);
  for (const update of updates) {
    const [set, where] = update.split('\nwhere id = ');
    // The mistakes list puts a brain in front of its memory trick.
  const arabicOf = (text) => catalogue.get(fold(text)) || catalogue.get(fold('🧠 ' + text)) || '';
    // Paths and columns that end in _en are the English a visitor reads; no page prints these two.
    const texts = (part, pattern) => [...part.matchAll(pattern)].filter((m) => /_en$/.test(m[1]) && !/formal_note|why_correct/.test(m[1])).map((m) => unquote(m[2]));
    const now = [
      ...texts(set, /'\{([\w,]+)\}', to_jsonb\('((?:[^']|'')*)'::text\)/g),
      ...texts(set, /^(?:set | {4})(\w+) = '((?:[^']|'')*)'/gm),
    ];
    const before = [
      ...texts(where, /and content #>> '\{([\w,]+)\}' = '((?:[^']|'')*)'/g),
      ...texts(where, /and (\w+) = '((?:[^']|'')*)'/g),
    ];
    for (const text of [...now, ...before]) assert.match(arabicOf(text), /[ء-ي]/, 'no Arabic for: ' + text.slice(0, 100));
  }
  // The Arabic of an old wrong sentence is the corrected one.
  assert.doesNotMatch(catalogue.get(fold('-ung ending = always feminine. No exceptions!')), /بلا استثناء/);
});
