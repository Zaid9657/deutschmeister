import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { STATIONS, FREE_COURSE_HREF } from '../src/data/offers.js';
import { FOOTER_GROUPS, SOCIAL_LINKS } from '../src/data/navigation.js';

const source = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const page = path => source('astro-site/src/' + path + '.astro');

test('course menus and the tram lead to the guides, independently of pricing, skill practice and account purchases', () => {
  assert.equal(STATIONS.length, 8);
  for (const station of STATIONS) assert.equal(station.coursePage, '/courses/' + station.level.replace('.', '-') + '/');
  for (const nav of [page('layouts/Layout'), source('src/components/Navbar.jsx')]) {
    const picker = nav.split('c4-dropdown-panel course-picker">')[1].split('</details>')[0];
    assert.match(picker, /href="\/courses\/"/);
    assert.match(picker, /STATIONS\.map[\s\S]+href=\{st\.coursePage\}/);
    assert.doesNotMatch(picker, /NAV_GROUPS|navItems|\/subscription|\/listening|\/reading/);
    assert.match(nav, /const PROMOTED = \['pricing', 'pruefung'\]/);
  }
  assert.ok(FOOTER_GROUPS.every(group => !group.items.some(i => i.href === '/subscription')));
  assert.match(page('pages/courses/index'), /<RouteBand hero \/>/);
  assert.match(page('components/concept/RouteBand'), /\/courses\/\$\{levelToSlug\(level\)\}\//);
});

test('the Ana lesson, guide and map are distinct destinations with the same trial entry', () => {
  assert.equal(FREE_COURSE_HREF, '/course/a1.1');
  const story = page('components/story/AnaLine');
  assert.match(story, /'\/course\/a1\.1\/l\/1\?ui=ar' : '\/course\/a1\.1\/l\/1'/);
  assert.ok(story.includes(STATIONS[0].coursePage));
  for (const path of ['pages/index', 'pages/pricing']) assert.match(page(path), /href="\/course\/a1\.1\/l\/1"[^>]*>Try lesson 1 free/);
  assert.match(page('pages/pricing'), /href=\{FREE_COURSE_HREF\}[^>]*>View A1\.1 course map/);
});

test('library gives guests a level test, skill pickers and a sentence tool; social links use the registry', () => {
  const library = page('pages/library');
  for (const href of ['/level-test/', '/grammar/', '/listening/', '/reading/', '/vocabulary', '/analyze/', '/speaking/', '/schreiben']) assert.ok(library.includes(href));
  assert.doesNotMatch(library, /\/(?:listening|reading|level)\/a1\.1/);
  assert.doesNotMatch(page('pages/index'), /<SocialRow/);
  const footer = page('layouts/Layout').split('<footer')[1].split('</footer>')[0];
  assert.match(footer, /class="c4-footer-socials">\{SOCIAL_LINKS\.map/);
  assert.match(footer, /href=\{item\.href\} target="_blank" rel="noopener noreferrer" aria-label=\{item\.labelEn\}/);
  assert.match(page('components/concept/SocialRow'), /SOCIAL_LINKS\.map/);
  for (const {key} of SOCIAL_LINKS) assert.ok(page('components/concept/SocialRow').includes('.'+key));
});
