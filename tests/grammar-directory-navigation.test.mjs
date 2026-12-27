import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { matchesGrammarTopic } from '../astro-site/src/lib/grammarSearch.js';

const source = name => readFileSync(new URL('../astro-site/src/pages/grammar/' + name + '.astro', import.meta.url), 'utf8');
const index = source('index');
const level = source('[level]');
const topic = source('[level]/[slug]');

test('each grammar choice opens its own level and all topic links remain in an explicit native disclosure', () => {
  assert.match(index, /href="\/library\/"/);
  assert.match(index, /href=\{`\/grammar\/\$\{level\}\/`\} data-grammar-level/);
  assert.match(index, /href="#grammar-topics"/);
  assert.match(index, /<details id="grammar-directory" [^>]*>\s*<summary/);
  assert.doesNotMatch(index, /<details id="grammar-directory"[^>]*\bopen\b/);
  assert.ok(index.indexOf('id="grammar-directory"') < index.indexOf('data-topic-card'));
  assert.ok(index.indexOf('data-topic-card') < index.indexOf('</details>'));
  assert.match(index, /href', `\$\{prefix\}\/grammar\//);
});

test('the rendered filter supports Arabic search, clearing, empty states and old bookmarked fragments', () => {
  const script = index.slice(index.indexOf('  const search = document.querySelector'), index.lastIndexOf('</script>'));
  const events = {};
  const element = key => ({ value: '', textContent: '', addEventListener: (ev, fn) => { events[key + ':' + ev] = fn; } });
  const cards = [['Articles الأسماء', 'a1.1'], ['Questions', 'b1.1']].map(([searchText, searchLevel]) => ({ dataset: { searchText, searchLevel } }));
  const sections = cards.map(card => ({ querySelector: () => !card.hidden && card, scrollIntoView() { this.scrolled = true; } }));
  const el = Object.fromEntries(['#grammar-search', '#grammar-level', '[data-search-empty]', '[data-search-status]', '.grammar-jumps', '#grammar-directory'].map(key => [key, element(key)]));
  const directory = el['#grammar-directory'];
  directory.querySelector = () => ({});
  directory.contains = target => sections.includes(target);
  const document = {
    querySelector: key => el[key], querySelectorAll: key => key === '[data-topic-card]' ? cards : sections,
    getElementById: id => id === 'topics-b1.1' ? sections[1] : null,
  };
  const location = { hash: '' };
  vm.runInNewContext(script, { document, location, window: element('window'), matchesGrammarTopic });
  el['#grammar-search'].value = 'الأسماء';
  events['#grammar-search:input']();
  assert.equal(directory.open, true);
  assert.deepEqual(cards.map(c => c.hidden), [false, true]);
  el['#grammar-level'].value = 'b1.1';
  events['#grammar-level:change']();
  assert.equal(el['[data-search-empty]'].hidden, false);
  directory.open = false;
  events['#grammar-directory:toggle']();
  assert.equal(el['#grammar-search'].value, '');
  assert.equal(el['.grammar-jumps'].hidden, false);
  location.hash = '#topics-b1.1';
  events['window:hashchange']();
  assert.equal(directory.open, true);
  assert.equal(sections[1].scrolled, true);
  assert.equal(sections[1].hidden, false);
});

test('level overview and lesson surface the relevant offer without moving the exercise gate', () => {
  assert.match(level, /level === FREE_LEVEL_LABEL\.toLowerCase\(\) \? 'Free practice' : 'Practice with course access'/);
  assert.ok(level.indexOf('<CourseLine level={level}') < level.indexOf('data-topic-card'));
  assert.match(level, /aria-current=\{l === level \? 'page'/);
  assert.match(topic, /href="#course-offer"/);
  assert.match(topic, /id="course-offer"/);
  assert.match(topic, /<ExercisePlayer[\s\S]*?level=\{level\}/);
});

test('the section rail precedes the summary, keeps the active section and mirrors the grid, not the German text', () => {
  assert.ok(topic.indexOf('data-topic-jump') < topic.indexOf('id="summary"'));
  assert.match(topic, /position:sticky/);
  assert.match(topic, /grid-template-areas:'toc heading' 'toc content'/);
  assert.match(topic, /html\[dir=rtl\][\s\S]*grid-template-areas:'heading toc' 'content toc'/);
  assert.match(topic, /setAttribute\('aria-current', 'location'\)/);
  assert.match(topic, /removeAttribute\('aria-current'\)/);
});
