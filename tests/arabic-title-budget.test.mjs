import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

test('Arabic grammar titles preserve the level and fit the search title budget', () => {
  const entries = JSON.parse(readFileSync('translations/grammar-ui.json', 'utf8'));
  const titles = Object.entries(entries).filter(([key]) => / — [AB][12]\.[12] Grammar( \| DeutschMeister)?$/.test(key));
  assert.ok(titles.length >= 80);
  for (const [source, title] of titles) {
    assert.ok(title.includes(source.match(/[AB][12]\.[12]/)[0]), source);
    assert.ok(title.length <= 60, title);
  }
});
