import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = (file) => readFileSync(new URL('../astro-site/src/' + file, import.meta.url), 'utf8');

test('the public homepages share a reachable library without changing the lesson entry', () => {
  const home = source('pages/index.astro');
  const arabic = source('pages/ar/index.astro');
  assert.match(home, /<FirstStop\s*\/>[\s\S]*<FreeLibrary\s*\/>[\s\S]*<Offers\s*\/>/);
  assert.match(arabic, /<FreeLibrary arabic\s*\/>/);
  const library = source('components/concept/FreeLibrary.astro');
  assert.match(library, /id="free-library"/);
  assert.match(library, /aria-labelledby="free-library-heading"/);
  assert.match(library, /<h2 id="free-library-heading"/);
  assert.match(library, /FREE_LEVEL_LABEL\.toLowerCase\(\)/);
  for (const target of ['/grammar/', '/reading/${level}', '/listening/${level}', '/level/${level}?tab=vocabulary', '/level/${level}?tab=podcasts', '/video-library']) {
    assert.ok(library.includes(target), 'Missing library destination ' + target);
  }
  assert.doesNotMatch(library, /data-auth-only|\/signup|\/subscription/);
});
