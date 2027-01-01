import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { LEVEL_COUNT } from '../src/data/marketing.js';
import { ALL_LEVELS } from '../src/data/pricing.js';

const file = path => readFileSync(new URL('../' + path, import.meta.url));
const read = path => file(path).toString();
const home = read('astro-site/src/pages/index.astro');
const story = read('astro-site/src/components/story/AnaLine.astro');
const image = read('astro-site/src/components/bremen/StoryImage.astro');
const translations = JSON.parse(read('translations/bremen.json'));

test('Bremen uses the approved adult cast and localized descriptions, separate from the course artwork', () => {
  const assets = ['reception', 'registration', 'cafe', 'birthday'];
  assert.match(home, /<StoryImage scene="reception" alt="([^"]+)" hero/);
  assert.equal(translations[home.match(/<StoryImage scene="reception" alt="([^"]+)"/)[1]], 'تُعرّف آنا بنفسها لموظف الاستقبال في بريمن');
  const stops = [...story.matchAll(/scene:'([^']+)', title:'([^']+)', titleAr:'([^']+)', alt:'([^']+)', altAr:'([^']+)'/g)];
  assert.deepEqual(stops.map(m => m[1]), assets.slice(1));
  for (const [, , title, titleAr, alt, altAr] of stops) {
    assert.equal(translations[title], titleAr);
    assert.equal(translations[alt], altAr);
    assert.match(alt, /Ana/);
    assert.match(altAr, /آنا/);
  }
  for (const art of assets) for (const w of [640, 1168]) {
    const data = file('public/bremen/art/' + art + '-' + w + '.webp');
    assert.equal(data.subarray(8, 12).toString(), 'WEBP');
  }
  assert.match(image, /loading=\{hero \? 'eager' : 'lazy'\}/);
  assert.match(image, /fetchpriority=\{hero \? 'high' : 'auto'\}/);
  for (const source of [home, image, story, read('astro-site/src/components/story/AnaHero.astro'), read('astro-site/src/components/linie/FirstStop.astro'), read('astro-site/src/components/bremen/Conversation.astro'), read('astro-site/src/data/anaStory.js'), read('translations/ana-story.json'), JSON.stringify(translations)]) {
    assert.doesNotMatch(source, /otter|penguin|قضاعة|ثعلب الماء|بطريق|\/art\/a11\//i);
  }
});

test('the first screen offers the real lesson, course continuation and placement, and keeps writing available separately', () => {
  const hero = home.split('<AnaLine')[0];
  assert.match(hero, /href="\/course\/a1\.1\/l\/1" class="bremen-start" data-anon-only/);
  assert.match(hero, /data-auth-only data-continue-course style="display:none"/);
  assert.match(hero, /href="\/level-test\/"/);
  assert.match(home, /<details class="bremen-writing">[\s\S]*?<FirstStop \/>/);
  assert.match(home, /<PracticeLab \/>/);
  assert.match(home, /<CourseCheckout \/>/);
  assert.equal(translations['Your first'] + ' ' + translations['German chat'], 'محادثتك الأولى بالألمانية');
  const intro = ALL_LEVELS.length + ' courses from ' + ALL_LEVELS[0].toUpperCase() + ' to ' + ALL_LEVELS.at(-1).toUpperCase() + '. Pay once per course.';
  assert.ok(translations[intro]?.includes('مرة واحدة لكل دورة'));
});

test('fresh mobile practice is bilingual and reuses the tracked links without duplicating them', () => {
  const panel = read('astro-site/src/components/bremen/Conversation.astro');
  const css = read('astro-site/src/styles/bremen.css');
  const hero = home.split('<div class="bremen-intro">')[1].split('</section>')[0];
  const intro = hero.match(/<p class="practice-intro">([^<]+)<\/p>/)[1];
  const task = panel.match(/<span class="tap-task">([^<]+)<\/span>/)[1];
  assert.match(intro, /first sentence.*no sign-up/i);
  const title = hero.match(/<span class="direct-start">([^<]+)<\/span>/)[1];
  assert.equal(title, 'Start lesson 1 free');
  assert.equal(JSON.parse(read('translations/release.json'))[title], 'ابدأ الدرس الأول مجانًا');
  assert.equal(translations['No sign-up'], 'دون حساب');
  assert.match(home, /if \(direct\) destination.searchParams.set\('from', 'hero'\)/);
  assert.match(home, /if \(direct\) conversation.after\(placement\)/);
  assert.ok(hero.indexOf('class="bremen-start"') < hero.indexOf('<Conversation>'));
  assert.match(translations[intro], /دون حساب/);
  assert.match(task, /^Tap the words/);
  assert.match(translations[task], /اضغط.*الكلمات/);
  assert.equal((hero.match(/data-track-surface="hero"/g) || []).length, 1);
  assert.equal((hero.match(/href="\/level-test\/"/g) || []).length, 1);
  assert.match(css, /html\.js \[data-exercise-first\] \.bremen-actions \.bremen-start\[data-anon-only\]\s*\{[^}]*border-width:0 0 5px/);
  assert.match(css, /\.bremen-start\[data-anon-only\]:is\(:active,\[data-contact\]\)\s*\{[^}]*border-bottom-width:2px/);
  assert.match(panel, /\.bank button:enabled:active\s*\{[^}]*border-bottom-width: 2px/);
  assert.match(panel, /class="bank" dir="ltr" lang="de"/);
});

test('the Arabic hero offers the catalogue alongside the first lesson and preserves resume', {
  skip: !existsSync(new URL('../dist/ar/index.html', import.meta.url)) && 'no Arabic build here',
}, () => {
  const ar = read('dist/ar/index.html');
  assert.equal((ar.match(/class="lesson-range"/g) || []).length, 1);
  assert.ok(ar.includes(`<a class="lesson-range" href="/ar/courses/"><strong>تصفّح ${LEVEL_COUNT.toLocaleString('ar-EG')} دورات</strong>`));
  assert.match(ar, /class="bremen-start"[^>]+data-anon-only[^>]+href="\/course\/a1\.1\/l\/1\?ui=ar"/);
  assert.match(ar, /class="bremen-start"[^>]+data-auth-only[^>]+data-continue-course/);
  assert.match(ar, /class="lesson-invite"[^>]*>حابّ تجرّب؟/);
  assert.doesNotMatch(read('dist/index.html'), /class="lesson-range"/);
});
