// The noun-gender page states the Duden's count, not the old unsourced one.
//
// Until 2026-12-24 the rule "Quick Gender Reference" taught 40 / 35 / 25 % with
// masculine first and "guess der". The Duden counts the opposite: 45.2 % of the
// nouns with one article take "die", 33.6 % "der", 21.2 % "das"
// (duden.de, "Die Verteilung der Artikel (Genusangabe) im Rechtschreibduden").
// The text lives in the database; this guards the committed snapshot, so a
// later dump that brings the old claim back fails here.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const cache = JSON.parse(readFileSync(new URL('../grammar-content-cache.json', import.meta.url), 'utf8'));
const topic = cache.topics.find((t) => t.slug === 'nouns-gender');
const rules = cache.rules.filter((r) => r.topic_id === topic.id);
const table = rules.find((r) => r.title_en === 'Quick Gender Reference');

test('the three gender shares are the Duden ones and add up to 100', () => {
  const share = Object.fromEntries(table.content.rows.slice(0, 3).map((row) => [row[1], Number(row[3].replace(/[^\d]/g, ''))]));
  assert.deepEqual(share, { der: 34, die: 45, das: 21 });
  assert.equal(share.der + share.die + share.das, 100);
});

test('no rule of the topic calls masculine the most common gender or says to guess der', () => {
  const text = JSON.stringify(rules);
  assert.doesNotMatch(text, /Masculine is the most common|Maskulinum ist das häufigste|guess \\"der\\"|\\"der\\" raten/);
  assert.match(table.key_insight_en, /Duden/, 'the share names its source');
});
