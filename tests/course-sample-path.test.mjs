import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { STATIONS } from '../src/data/offers.js';
const read = path => readFileSync(path, 'utf8');
const built = {skip: !existsSync('dist/ar/index.html') && 'needs bilingual build'};

test('A1.2 highlights its own practice and keeps the full A1.1 lesson separately', () => {
  const free = read('astro-site/src/components/concept/FreePart.astro');
  const sample = free.indexOf('#practise-a12');
  assert.ok(sample >= 0 && sample < free.lastIndexOf('Try A1.1 lesson 1 free'));
  assert.doesNotMatch(free, /\/course\/a1\.2\/l\//);
});

test('each language has the matching course, price impression and 84 topic links', built, () => {
  for (const prefix of ['', '/ar']) {
    const doctors = read('dist' + prefix + '/doctors/index.html');
    assert.equal(doctors.split('data-track-surface="doctors_trial"').length, 2);
    const pricing = read('dist' + prefix + '/pricing/index.html');
    assert.ok(pricing.includes('href="' + prefix + '/courses/a1-2/#practise-a12"'));
    const topics = new Set();
    for (const {level,coursePage} of STATIONS) {
      const html = read('dist' + prefix + coursePage + 'index.html');
      assert.ok(doctors.includes('data-track-level="' + level + '" data-track-surface="doctors_levels"'));
      assert.equal(html.split('data-track-view="course_price"').length, 2);
      assert.ok(html.includes('data-track-view="course_price" data-track-level="' + level + '"'));
      const grammar = html.split('class="c4-wrap c4-course-grammar"')[1].split('</section>')[0];
      assert.ok(grammar.includes('href="' + prefix + '/courses/"'));
      const base = prefix + '/grammar/' + level + '/';
      assert.ok(grammar.includes('href="' + base + '"'));
      for (const [,href] of grammar.matchAll(/<li[^>]*><a [^>]*href="([^"]+)"/g)) {
        assert.ok(href.startsWith(base) && href !== base);
        assert.ok(existsSync('dist' + href + 'index.html'),href);
        topics.add(href);
      }
      if (level !== 'a1.2') continue;
      assert.equal(html.split('id="practise-a12"').length,2);
      assert.equal(html.split('href="#practise-a12"').length,3);
      assert.ok(html.includes(prefix ? 'جرّب تمارين <bdi dir="ltr">A1.2</bdi> مجانًا' : 'Practise A1.2 for free'));
      assert.ok(html.includes('Die Wohnung hat zwei Zimmer und ist ab Mai frei.'));
      assert.ok(html.includes(prefix ? 'من أي شهر' : 'Which month'));
      assert.ok(html.includes('data-track-level="a1.1" data-track-surface="free_part_hero"'));
    }
    assert.equal(topics.size,84);
  }
});

test('a price impression and doctor links use the existing consent and once-per-page rules', async t => {
  const calls = [];
  let consent = 'declined';
  const before = globalThis.window;
  t.after(() => { if (before === undefined) delete globalThis.window; else globalThis.window = before; });
  globalThis.window = {
    location: { pathname: '/ar/courses/a1-2/' },
    localStorage: { getItem: key => key === 'dm_cookie_consent' ? consent : null },
    gtag: (...args) => calls.push(args),
  };
  const { track } = await import('../astro-site/src/lib/track.js');
  const shown = { surface: 'course_price', level: 'a1.2' };
  assert.equal(track('offer_viewed', shown), false);
  assert.equal(track('course_selected', {surface:'doctors_trial',level:'a1.1'}), false);
  assert.equal(calls.length,0);
  consent = 'accepted';
  assert.equal(track('offer_viewed', shown), true);
  assert.equal(track('offer_viewed', shown), false);
  assert.equal(calls.length,1);
  assert.equal(calls[0][2].level,'a1.2');
  assert.equal(calls[0][2].surface,'course_price');
  window.location.pathname = '/ar/doctors/';
  assert.equal(track('course_selected', { surface:'doctors_levels',level:'a2.1' }), true);
  assert.equal(calls[1][2].entry_page, '/ar/doctors/');
});
