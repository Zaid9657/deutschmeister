// PRIV-007: the sales copy that says "certificate" carries the existing
// disclaimer of CourseCertificatePage, and the homepage path names the guided
// courses that are on sale (derived from pricing.js), not the whole A1.1-B2.2 ladder.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

test('the certificate disclaimer is the one CourseCertificatePage already shows, and every "certificate" sales line carries it', async () => {
  const sentence = read('src/pages/CourseCertificatePage.jsx').match(/A DeutschMeister course certificate: not an official exam result and not a CEFR certificate\./);
  assert.ok(sentence, 'the existing disclaimer sentence on the certificate page');
  for (const root of ['src', 'astro-site/src']) {
    const { CERTIFICATE_DISCLAIMER, OFFER_FAQ } = await import(`../${root}/data/offers.js`);
    assert.equal(CERTIFICATE_DISCLAIMER, sentence[0], `${root}/data/offers.js reuses the sentence verbatim`);
    assert.ok(OFFER_FAQ.some((f) => /certificate/.test(f.a) && f.a.includes(CERTIFICATE_DISCLAIMER)), `${root}: the FAQ answer that sells the certificate carries the disclaimer`);
  }
  for (const file of ['astro-site/src/pages/pricing.astro', 'astro-site/src/components/concept/Ladder.astro']) {
    const src = read(file);
    assert.match(src, /review and certificate/, `${file} still sells the certificate`);
    assert.match(src, /CERTIFICATE_DISCLAIMER/, `${file} renders the disclaimer beside it`);
  }
});

test('the homepage path says which guided courses are on sale, derived from pricing.js', () => {
  const home = read('astro-site/src/pages/index.astro');
  const path = home.match(/id="path-h">([\s\S]*?)<\/section>/)[1];
  assert.match(path, /\{onSale\}/, 'the path sentence renders the on-sale levels');
  assert.match(home, /onSale = new Intl\.ListFormat[^;]*SELLABLE_LEVELS\.map/, 'on-sale levels come from pricing.js');
  assert.doesNotMatch(path, /A1\.1 to B2\.2/, 'the path heading no longer promises the whole ladder as courses');
  assert.doesNotMatch(read('astro-site/src/components/concept/Benefits.astro'), /A clear path from A1\.1 to B2\.2/);
});

test('the on-sale list reads correctly for one, two and three levels, and never says "on sale"', () => {
  const home = read('astro-site/src/pages/index.astro');
  assert.match(home, /new Intl\.ListFormat\('en', \{ type: 'conjunction' \}\)/, 'the level list is built with Intl.ListFormat');
  assert.match(home, /Guided courses are available for \{onSale\} now\. The grammar library already covers every level from \{LEVELS\[0\]\.code\} to \{LEVELS\.at\(-1\)\.code\}\./);
  assert.doesNotMatch(home, /later levels are coming next/);
  assert.doesNotMatch(home, /on sale/i, 'no sentence that can read as a discount');
  const list = (levels) => new Intl.ListFormat('en', { type: 'conjunction' }).format(levels.map((l) => l.toUpperCase()));
  assert.equal(list(['a1.1']), 'A1.1');
  assert.equal(list(['a1.1', 'a1.2']), 'A1.1 and A1.2');
  assert.equal(list(['a1.1', 'a1.2', 'a2.1']), 'A1.1, A1.2, and A2.1');
});
