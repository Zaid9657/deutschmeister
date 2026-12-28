import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
