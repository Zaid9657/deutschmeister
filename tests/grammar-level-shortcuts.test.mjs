import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

test('grammar level shortcuts reveal filtered sections before the browser follows the anchor', async () => {
  const { matchesGrammarTopic } = await import('../astro-site/src/lib/grammarSearch.js');
  const hub = readFileSync(new URL('../astro-site/src/pages/grammar/index.astro', import.meta.url), 'utf8');
  assert.match(hub, /href=\{`#topics-\$\{level\}`\} data-grammar-level-link/);
  const script = hub.match(/<script>\s+import \{ matchesGrammarTopic \}[^\n]+\n([\s\S]*?)<\/script>/);
  assert.ok(script, 'the grammar filter script is available');
  const listeners = {};
  const control = (name) => ({
    value: '',
    addEventListener: (event, callback) => { listeners[name + event] = callback; },
  });
  const search = control('search');
  const level = control('level');
  const link = { ...control('link'), getAttribute: () => '#topics-a2.1' };
  const cards = ['a1.1', 'a2.1'].map((key) => ({ dataset: { searchText: 'Word order', searchLevel: key } }));
  let scrolledTo;
  const sections = cards.map((card) => ({
    dataset: { levelSection: card.dataset.searchLevel },
    querySelector: () => card.hidden ? null : card,
    scrollIntoView: () => { scrolledTo = card.dataset.searchLevel; },
  }));
  const status = {};
  const empty = {};
  const document = {
    getElementById: (id) => id === 'topics-a2.1' ? sections[1] : null,
    querySelector: (selector) => ({
      '#grammar-search': search, '#grammar-level': level, '[data-search-status]': status, '[data-search-empty]': empty,
    }[selector]),
    querySelectorAll: (selector) => ({
      '[data-topic-card]': cards, '[data-level-section]': sections, '[data-grammar-level-link]': [link],
    }[selector]),
  };
  const window = { ...control('window'), location: { hash: '#topics-a2.1' } };
  runInNewContext(script[1], { document, window, matchesGrammarTopic });
  const click = (modifiers = {}) => listeners.linkclick({ button: 0, ...modifiers });

  search.value = 'word order';
  level.value = 'a1.1';
  listeners.levelchange();
  assert.equal(sections[1].hidden, true);
  click({ ctrlKey: true });
  assert.equal(level.value, 'a1.1');
  click();
  assert.equal(sections[1].hidden, false);
  assert.equal(level.value, 'a2.1');
  assert.equal(search.value, 'word order');

  search.value = 'no matching phrase';
  listeners.searchinput();
  assert.equal(empty.hidden, false);
  click();
  assert.equal(search.value, '');
  assert.equal(sections[1].hidden, false);
  assert.equal(empty.hidden, true);
  assert.equal(status.textContent, '1 matching topics');

  level.value = 'a1.1';
  listeners.levelchange();
  listeners.windowhashchange();
  assert.equal(level.value, 'a2.1');
  assert.equal(sections[1].hidden, false);
  assert.equal(scrolledTo, 'a2.1');
});
