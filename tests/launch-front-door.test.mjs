import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { LEVEL_COUNT } from '../src/data/marketing.js';
import { sitemapFilter, SITE } from '../astro-site/src/lib/sitemapFilter.js';

test('the doctors route is discoverable and the tour has both timed text tracks', () => {
  assert.ok(sitemapFilter(SITE + '/doctors/'));
  for (const code of ['ar', 'en']) {
    const track = readFileSync('public/bremen/tour-' + code + '.vtt', 'utf8');
    assert.match(track, /^WEBVTT/);
    assert.equal(track.match(/-->/g).length, 6);
    assert.match(track, /00:00:48\.000/);
  }
});
for (const prefix of ['', 'ar/']) {
  const file = 'dist/' + prefix + 'index.html';
  if (!existsSync(file)) continue;
  test(file + ' gives beginners, returning learners and doctors distinct entry points', () => {
    const html = readFileSync(file, 'utf8');
    const intro = html.split('class="bremen-intro"')[1].split('</section>')[0];
    for (const path of ['/course/a1.1/l/1','/level-test/', '#levels']) assert.ok(intro.includes('href="' + path), path);
    assert.match(intro, /data-continue-course/);
    assert.ok(intro.includes(prefix ? 'تعلّم الألمانية' : 'Learn German'));
    assert.ok(html.includes('href="/' + prefix + 'doctors/"'));
    assert.ok(html.includes('id="levels"'));
    assert.equal((html.match(/data-level-tab="/g) || []).length * 2, LEVEL_COUNT);
    assert.match(html, /<video[^>]+preload="none"[^>]+tour\.mp4/);
    assert.doesNotMatch(html, /<video[^>]+autoplay/);
    assert.ok(html.indexOf('id="practice-lab"') < html.indexOf('id="levels"'));
  });
}

test('the founders’ experience has a full Arabic reading and the comparison is linked from both entry points', async () => {
  const { ABOUT } = await import('../src/data/aboutPage.js');
  const ar = JSON.parse(readFileSync('translations/launch-story.json', 'utf8'));
  for (const text of [ABOUT.title, ABOUT.why.title, ...ABOUT.why.body]) {
    assert.ok(text.de && text.en && /[ء-ي]/.test(ar[text.en]));
  }
  const compare = readFileSync('astro-site/src/components/bremen/Compare.astro', 'utf8');
  assert.equal(compare.match(/<article\b/g).length, 3);
  assert.match(compare, /href="\/ueber-uns\/"/);
  assert.match(compare, /has usage limits/);
  for (const file of ['components/bremen/Tour.astro', 'pages/pricing.astro']) {
    assert.match(readFileSync('astro-site/src/' + file, 'utf8'), /href="\/?#compare"/);
  }
});
