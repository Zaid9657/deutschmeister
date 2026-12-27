import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { firstParts } from '../src/data/firstParts.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const home = read('astro-site/src/pages/index.astro');
const lab = read('astro-site/src/components/concept/PracticeLab.astro');
const library = read('astro-site/src/components/concept/FreeLibrary.astro');
const ar = JSON.parse(read('translations/learning-entry.json'));

test('the guest can enter lesson one directly, or inspect both kinds of practice', () => {
  assert.match(home, /href="\/course\/a1\.1\/l\/1"[^>]*data-anon-only/);
  for (const [id, component] of [['free-library', library], ['practice-lab', lab]]) {
    assert.ok(home.includes(id === 'free-library' ? 'href="/library/"' : 'href="#' + id + '"'));
    assert.ok(component.includes('id="' + id + '"'));
  }
  assert.equal(Object.values(firstParts).filter(p => p.open).length, 6);
  assert.match(library, /Object.entries\(firstParts\).*part.open/);
  assert.match(library, /firstPartHref\(code\)/);
});

test('the practice examples disclose their origin, isolate German and reuse trial limits', () => {
  for (const label of lab.matchAll(/(?:title|action|reason|link): '([^']+)'/g)) {
    assert.match(ar[label[1]] ?? '', /\p{Script=Arabic}/u, label[1]);
  }
  assert.match(lab, /examples are written in advance/);
  assert.equal(lab.match(/lang="de" dir="ltr" translate="no"/g).length, 2);
  for (const key of ['ANON_DAILY_LIMIT', 'TRIAL_DAYS', 'TRIAL_SPEAKING_SESSIONS', 'TRIAL_WRITING_EVALUATIONS']) {
    assert.ok(lab.includes('[' + key + ','));
  }
});

test('the Arabic audio control describes stopping playback', () => {
  const account = JSON.parse(read('translations/account.json'));
  assert.equal(account.Stop, 'إيقاف');
});
