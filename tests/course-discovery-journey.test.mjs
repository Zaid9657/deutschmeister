import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CURRICULUM_A11 } from '../src/data/curricula/a11.js';
import { courseGuide } from '../src/data/courseGuide.js';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const catalogue = read('astro-site/src/pages/courses/index.astro');
const detail = read('astro-site/src/pages/courses/[level].astro');
const pricing = read('astro-site/src/pages/pricing.astro');

test('every goal is distinct and opens its course, with a genuine A1.2 preview', () => {
  const goals = Object.values(courseGuide).map(g => g.title);
  assert.equal(new Set(goals.filter(Boolean)).size, 8);
  assert.match(catalogue, /goal-picker[\s\S]*?id=\{r.slug\}[\s\S]*?<a class="guide" href=\{r.href\} data-details>[\s\S]*?r.guide.title/);
  assert.doesNotMatch(catalogue, /href=\{['"]#['"]|class="syllabus"|class="panels"/);
  const script = read('astro-site/src/lib/courseCatalogue.js');
  assert.doesNotMatch(script, /preventDefault|pushState|\.hidden\s*=/, 'never intercept a click on a level');
  assert.match(script, /!snapshot\?\.verified[\s\S]*?levelOpen\(snapshot, level\)[\s\S]*?courseDestination\(level, snapshot.courseSeat\)/);
  assert.match(catalogue, /'a1\.2' && <a href=\{r.href \+ '#lesson-preview'\}/);
  assert.match(detail, /id="lesson-preview"/);
});

test('A1.1 samples match Ana’s actual first two dialogues and only link to lesson 1', () => {
  const section = detail.match(/\{isFree && <section class="c4-wrap lesson-bridge"[\s\S]*?<\/section>/)[0];
  const examples = [...section.matchAll(/<bdi lang="de"[^>]*>([^<]+)<\/bdi>/g)];
  assert.equal(examples.length, 2);
  examples.forEach(([, sentence], i) => {
    assert.ok(CURRICULUM_A11.lektionen[i].dialog.lines.some(line => line.speaker === 'Ana' && line.de.includes(sentence)));
  });
  assert.match(section, /<details>\s*<summary>Check your answer/);
  assert.deepEqual([...section.matchAll(/href="([^"]*)"/g)].map(m => m[1]), ['/course/a1.1/l/1']);
  assert.match(pricing, /href="\/course\/a1\.1\/l\/1"[^>]*>Try lesson 1 free/);
});

test('Arabic discovery translations map to actual text nodes', () => {
  const messages = JSON.parse(read('translations/discover-journey.json'));
  for (const [en, ar] of Object.entries(messages)) {
    assert.ok((catalogue + detail + pricing).includes('>' + en + '<'), en);
    assert.match(ar, /\p{Script=Arabic}/u);
  }
});
