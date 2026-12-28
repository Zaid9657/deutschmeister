// What two independent judges found on 25 December 2026 and was repaired the same day
// (site-check/2026-12-25-after). Each check holds one of the findings.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { inside } from '../astro-site/src/data/courseInside.js';
import { editionCourse } from '../src/lib/loginReturn.js';
import { ANA_TEXT } from '../astro-site/src/data/anaStory.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('the answers of a sample task can be tapped, and exactly one is right', () => {
  const story = read('astro-site/src/components/concept/CourseStory.astro');
  assert.match(story, /data-right=\{option === sample\.task\.answer/);
  assert.match(story, /createElement\('button'\)/);
  for (const [level, course] of Object.entries(inside)) {
    const { options, answer } = course.sample.task;
    assert.equal(options.filter((o) => o === answer).length, 1, level);
  }
});

test('the team stands wherever somebody decides about money', () => {
  for (const page of ['pages/pricing.astro', 'pages/courses/index.astro', 'components/concept/HomeDoors.astro']) assert.match(read(`astro-site/src/${page}`), /<TeamLine/, page);
  assert.equal(read('astro-site/src/pages/courses/[level].astro').match(/<TeamLine/g).length, 2, 'both kinds of course page');
});

test('the Arabic site does not call its Arabic exam pages German', () => {
  assert.doesNotMatch(read('astro-site/src/components/concept/HomeDoors.astro'), /صفحات الامتحانات بالألمانية/);
  for (const file of readdirSync(new URL('../translations', import.meta.url)).filter((name) => name.endsWith('.json'))) assert.doesNotMatch(read(`translations/${file}`), /صفحات الامتحانات (بالألمانية|باللغة الألمانية)/, file);
  for (const file of ['account', 'home', 'site-fixes']) {
    for (const [source, value] of Object.entries(JSON.parse(read(`translations/${file}.json`)))) {
      if (/· DE( →)?$/.test(source)) assert.doesNotMatch(value, /بالألمانية/, source);
    }
  }
});

test('the log-in page names the course whose lessons sent somebody there', () => {
  assert.equal(editionCourse({ pathname: '/course/edition', search: '?focus=b1.2' }), 'B1.2');
  assert.equal(editionCourse({ pathname: '/course/edition', search: '?focus=<b>' }), null);
  assert.equal(editionCourse({ pathname: '/dashboard', search: '?focus=b1.2' }), null);
  assert.equal(editionCourse(undefined), null);
});

test('all twelve story scenes are available through a named, keyboard-operable control in both languages', () => {
  const strip = read('astro-site/src/components/story/AnaLine.astro');
  assert.match(strip, /<details class="all-stops">\s*<summary>\{ar \? 'مواقف الدروس الاثني عشر' : 'All twelve lesson scenes'\}<\/summary>/);
  assert.match(strip, /ANA_STOPS\.map\(s => <li><span>\{ar \? s\.ar : s\.en\}/);
  const catalog = JSON.parse(read('translations/bremen.json'));
  assert.equal(catalog['All twelve lesson scenes'], 'مواقف الدروس الاثني عشر');
  assert.doesNotMatch(strip, /data-step=|overflow-x:\s*(scroll|auto)/);
  for (const lang of ['en', 'ar']) assert.ok(ANA_TEXT[lang].lead && ANA_TEXT[lang].course, lang);
});
