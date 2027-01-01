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
    // The Arabic catalogue link is in a nested div. Read up to Ana's exercise.
    const actions = intro.split('class="bremen-actions"')[1].split('id="first-stop"')[0];
    const links = actions.match(/<a\b[^>]*>/g);
    const guestLinks = links.filter(link => !link.includes('data-auth-only'));
    assert.equal(guestLinks.length, prefix ? 3 : 2);
    assert.ok(guestLinks[0].includes('data-anon-only') && guestLinks[0].includes('href="/course/a1.1/l/1'));
    if (prefix) assert.ok(guestLinks[1].includes('href="/ar/courses/"'));
    assert.ok(guestLinks.at(-1).includes('href="/level-test/'));
    assert.ok(links.some(link => link.includes('data-auth-only') && link.includes('data-continue-course')));
    assert.ok(!intro.includes('href="#levels"'));
    const browse = html.indexOf('href="#levels"');
    assert.ok(browse > html.indexOf(intro) + intro.length && browse < html.indexOf('id="levels"'));
    const trust = html.split('id="trust-title"')[1].split('</section>')[0];
    assert.ok(trust.includes(prefix ? 'جرّب الدرس واحكم بنفسك.' : 'Try the lesson and decide for yourself.'));
    assert.ok(trust.includes('href="/course/a1.1/l/1') && trust.includes('data-continue-course'));
    assert.doesNotMatch(html, /No fake reviews|لا ننشر تقييمات وهمية/);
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
  assert.match(compare, /<table [^>]*aria-labelledby="compare-heading"/);
  assert.equal(compare.match(/<th scope="col"/g).length, 3);
  assert.match(compare, /scope="rowgroup" colspan="3"/);
  assert.match(compare, /href="#practice-lab"/);
  assert.match(compare, /href="\/ueber-uns\/"/);
  assert.match(compare, /has usage limits/);
  for (const file of ['components/bremen/Tour.astro', 'pages/pricing.astro']) {
    assert.match(readFileSync('astro-site/src/' + file, 'utf8'), /href="\/?#compare"/);
  }
});

for (const prefix of ['', 'ar/']) {
  const file = 'dist/' + prefix + 'index.html';
  if (!existsSync(file)) continue;
  test(file + ' compares the same three formats for each question on wide and narrow screens', () => {
    const section = readFileSync(file, 'utf8').split('id="compare"')[1].split('</section>')[0];
    const table = section.match(/<table\b[\s\S]*?<\/table>/)[0];
    const labels = [...table.matchAll(/<th\b[^>]*scope="col"[^>]*>(.*?)<\/th>/gs)]
      .map(([, label]) => label.replace(/<[^>]+>/g, '').trim());
    assert.deepEqual(labels.slice(1), prefix ? ['دورة حضورية', 'درس مسجّل', 'DeutschMeister'] : ['Group class', 'Recorded lesson', 'DeutschMeister']);
    const rows = [...table.matchAll(/<tbody\b[^>]*>(.*?)<\/tbody>/gs)];
    assert.equal(rows.length, 4);
    for (const [, row] of rows) {
      const questions = [...row.matchAll(/<th\b[^>]*scope="row(?:group)?"[^>]*>(.*?)<\/th>/gs)];
      assert.equal(questions.length, 2);
      assert.equal(questions[0][1], questions[1][1]);
      const answers = [...row.matchAll(/<td\b[^>]*>(.*?)<\/td>/gs)];
      assert.equal(answers.length, 3);
      for (const [, text] of [...questions, ...answers]) assert.match(text, prefix ? /[ء-ي]/ : /[a-z]/);
    }
    assert.match(section, /id="compare-limits"/);
  });
}
