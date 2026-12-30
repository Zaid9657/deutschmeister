import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { STATIONS } from '../src/data/offers.js';
import { arabicHref } from '../astro-site/arabic-links.mjs';

const read = path => readFileSync(path, 'utf8');

test('the doctors page offers a general German lesson and a level check before any handoff', () => {
  const source = read('astro-site/src/pages/doctors.astro');
  assert.match(source, /href="\/course\/a1\.1\/l\/1" data-anon-only/);
  assert.match(source, /href="\/level-test\/"/);
  assert.match(source, /href="https:\/\/medmeister\.eu\/" rel="noreferrer"/);
  assert.doesNotMatch(source, /\?buy=|<form|<script/);
  const notice = JSON.parse(read('translations/launch-doctors.json'));
  const scope = Object.keys(notice).find(key => key.includes('Fachsprachprüfung'));
  assert.ok(scope && source.includes(scope));
  assert.match(notice[scope], /غير مشمول/);
});

// CI builds both languages before this suite. Scope links to the page itself,
// so a course link in the global menu cannot hide a missing level in the page.
test('the built doctors pages lead to each course in the right language', {
  skip: !existsSync('dist/ar/index.html') && 'requires the merged bilingual build',
}, () => {
  const routes = new Set(['/pricing/', ...STATIONS.map(station => station.coursePage)]);
  for (const prefix of ['', 'ar/']) {
    const html = read('dist/' + prefix + 'doctors/index.html');
    const article = html.match(/<article\b[^>]*class="c4-wrap doctors"[^>]*>([\s\S]*?)<\/article>/)?.[1];
    assert.ok(article);
    const links = [...article.matchAll(/href="([^"]+)"/g)].map(m => m[1]);
    for (const path of [...routes, '/course/a1.1/l/1', '/level-test/', '/dashboard', 'https://medmeister.eu/']) {
      const expected = prefix ? arabicHref(path, routes) : path;
      assert.equal(links.filter(link => link === expected).length, 1, expected);
    }
    assert.ok(article.includes('Seit wann haben Sie Schmerzen?'));
    assert.ok(article.includes(prefix ? 'منذ متى تشعر بالألم؟' : 'How long have you been in pain?'));
  }
});

test('doctors have a distinct header link on desktop, a first-row menu entry, and an illustrated home route', {
  skip: !existsSync('dist/ar/index.html') && 'requires the merged bilingual build',
}, () => {
  for (const prefix of ['', 'ar/']) {
    const html = read('dist/' + prefix + 'index.html');
    const nav = html.split('<nav class="c4-site-nav"')[1].split('</nav>')[0];
    const path = 'href="/' + prefix + 'doctors/"';
    const [desktop, phone] = nav.split('class="c4-mobile-panel"');
    assert.ok(desktop.includes(path));
    assert.ok(phone.split('class="c4-mobile-levels"')[0].includes(path));
    assert.ok(nav.includes(prefix ? 'للأطباء' : 'For doctors'));
    const banner = html.split('class="doctor-door bremen-wrap"')[1].split('</a>')[0];
    assert.ok(banner.includes(path));
    assert.ok(banner.includes('scene-doctor-800.webp'));
    assert.ok(banner.includes(prefix ? 'الألمانية للأطباء' : 'German for doctors'));
    assert.ok(html.indexOf('doctor-door bremen-wrap') < html.indexOf('data-campaign-panel'));
  }
});
