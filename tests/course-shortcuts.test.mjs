import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { STATIONS } from '../src/data/offers.js';

const read = path => readFileSync(path, 'utf8');
const built = { skip: !existsSync('dist/ar/index.html') && 'requires bilingual build' };

test('both mobile menus put login and the free library before the level list', () => {
  for (const [path, marker] of [
    ['astro-site/src/layouts/Layout.astro', 'class="c4-mobile-panel"'],
    ['src/components/Navbar.jsx', 'id="app-mobile-menu"'],
  ]) {
    const panel = read(path).split(marker)[1];
    const first = panel.split('c4-mobile-levels')[0];
    assert.match(first, /c4-library-item/);
    assert.match(first, /(?:href|to)="\/login"/);
    assert.equal(panel.match(/(?:href|to)="\/login"/g)?.length, 1);
  }
});

test('all eight mobile course guides have one localized jump to the actual offer without starting checkout', built, () => {
  for (const {coursePage} of STATIONS) for (const prefix of ['', '/ar']) {
    const html = read('dist' + prefix + coursePage + 'index.html');
    const link = html.match(/<a [^>]*href="#course-offer"[^>]*>([^<]+)<\/a>/g) || [];
    assert.equal(link.length, 1, prefix + coursePage);
    assert.ok(link[0].includes(prefix ? 'السعر والمزايا' : 'Price and benefits'));
    assert.match(link[0], /data-buyer-only/);
    assert.equal(html.split('id="course-offer"').length, 2);
    assert.match(html, /<aside [^>]*id="course-offer"[^>]*data-buy-start/);
    assert.ok(html.indexOf(link[0]) < html.indexOf('id="course-offer"'));
  }
});
