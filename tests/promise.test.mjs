// The promise renders only from marketing.js, with its reason, and says something a visitor can check:
// the first lesson opens without an account or a payment. Until 2026-12-25 it read "The best online German
// courses. 10 times more efficient.", for which there is no source. The rule
// that no page pledges repayment is guarded by tests/refund-claims.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { PROMISE_LINE, PROMISE_REASON, PROMISE_START_AR } from '../src/data/marketing.js';
import { freeLektionen, isLevelFree } from '../src/config/freeTier.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const walk = (dir) => readdirSync(new URL(`../${dir}`, import.meta.url)).flatMap((name) => {
  const rel = `${dir}/${name}`;
  return statSync(new URL(`../${rel}`, import.meta.url)).isDirectory() ? walk(rel) : [rel];
});

// A superlative or a multiple nobody has measured.
const UNPROVEN = /\b(?:the best|number one|no\. ?1|world.class|most (?:efficient|effective))\b|\b\d+\s?(?:x|times) (?:more|faster|better)\b|\b(?:beste[nrs]? |Nummer 1\b)|الأفضل|أضعاف|مرات أكثر/i;

test('the promise can be checked by the visitor and carries its reason', () => {
  assert.equal(PROMISE_LINE, 'Try a full lesson before you pay. No account needed.');
  assert.ok(isLevelFree('a1.1') && freeLektionen('a1.1') >= 1, 'the promise rests on the free first lesson of A1.1');
  for (const root of ['src/data', 'astro-site/src/data']) {
    const said = read(`${root}/marketing.js`).split('\n').filter((l) => !/^\s*(?:\/\/|\/?\*)/.test(l)).join('\n');
    assert.doesNotMatch(said, UNPROVEN, `${root}/marketing.js: an unproven superlative`);
  }
  for (const line of [PROMISE_LINE, PROMISE_REASON, PROMISE_START_AR]) assert.doesNotMatch(line, UNPROVEN);
  assert.match(PROMISE_REASON, /every minute is yours/);
});

test('home, pricing and the offer pages render the promise from marketing.js, never a typed copy', () => {
  assert.match(read('astro-site/src/pages/index.astro'), /\{PROMISE_LINE\}<\/strong> \{PROMISE_REASON\}/);
  for (const page of ['astro-site/src/pages/pricing.astro', 'astro-site/src/components/concept/OfferPage.astro']) {
    assert.match(read(page), /<PromiseBand \/>/, page);
  }
  const band = read('astro-site/src/components/concept/PromiseBand.astro');
  assert.match(band, /\{PROMISE_LINE\}/);
  assert.match(band, /\{PROMISE_REASON\}/);
  for (const file of walk('astro-site/src').filter((f) => /\.(astro|jsx?)$/.test(f) && !f.endsWith('data/marketing.js'))) {
    assert.doesNotMatch(read(file), /10 times more efficient|10x (faster|better)|Try a full lesson before you pay/i, `${file} retypes the promise`);
  }
});
