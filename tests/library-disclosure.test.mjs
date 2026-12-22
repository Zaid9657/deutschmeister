import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

test('the free library jump targets a named, focusable section without adding a tab stop', () => {
  const library = read('astro-site/src/components/concept/FreeLibrary.astro');
  assert.match(library, /id="free-library" tabindex="-1" aria-labelledby="free-library-heading"/);
  assert.match(library, /focus-visible:bg-siegel-wash/);
  assert.match(library, /arabic \? 'rotate-180'[\s\S]*name="arrow-right"/);
});

test('both desktop menus close on SPA navigation and mobile Escape restores trigger focus', () => {
  const nav = read('src/components/Navbar.jsx');
  assert.equal(nav.match(/className="c4-nav-dropdown" ref=\{libraryRef\}/g)?.length, 2);
  assert.match(nav, /libraryRef\.current\.open = false;\s*\}, \[location\.key\]/);
  assert.match(nav, /toggle\.focus\(\);\s*setIsOpen\(false\)/);
  assert.match(nav, /mobileRef\.current\?\.contains\(event.target\)/);
  assert.match(nav, /document.addEventListener\('focusin', close\)/);
});
