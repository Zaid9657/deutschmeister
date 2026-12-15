import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../astro-site/src/pages/vergleich/[slug].astro', import.meta.url), 'utf8');

test('the desktop comparison grid carries table semantics and names its symbols', () => {
  assert.match(page, /role="table" aria-labelledby="cmp-table-h"/);
  assert.equal((page.match(/role="columnheader"/g) || []).length, 3);
  assert.ok((page.match(/role="row"/g) || []).length >= 2);
  assert.match(page, /role="rowheader"/);
  assert.equal((page.match(/role="cell"/g) || []).length, 2);
  // glyphs are decoration; the word is spoken
  assert.ok(!/<span class=\{`\$\{statusColor/.test(page), 'every status glyph span is aria-hidden');
  assert.match(page, /statusWord\(row\.us\)/);
  assert.match(page, /statusWord\(row\.them\)/);
});
