import test from 'node:test';
import assert from 'node:assert/strict';
import { interfaceArabic as ar } from '../src/lib/course/playerArabic.js';

test('lesson labels preserve position, unit identifiers and spaces', () => {
  assert.equal(ar(' A2.1  / Unit 01A '), ' A2.1 · الوحدة 01A ');
  assert.equal(ar('Activity 3 / 12'), 'النشاط 3 من 12');
  assert.equal(ar('Part 1 of 3 · '), 'الجزء 1 من 3 · ');
  assert.equal(ar('Lesson 02'), 'الدرس 02');
  assert.equal(ar('About 42 minutes · 3 sessions'), 'نحو 42 دقيقة · 3 جلسات');
});
test('German learning material and unrecognised content stay intact', () => {
  for (const s of ['Wie heißen Sie?', 'A1.1', 'constructor', '  ', 'Hallo, ich bin …', 'Sam', '01:42', 'I study at home.']) assert.equal(ar(s),s);
});
test('navigation, speaking, and recap controls are Arabic', () => {
  for (const s of ['Listen','Words','Rule','Practise','Speak','Recap','Show answer','Continue','Activity position','Turn card','Start unit','Lesson checks submitted','Check submitted','Chapter 1']) assert.match(ar(s),/\p{Script=Arabic}/u,s);
});

test('an Arabic document does not exclude its English player, and cleanup restores the latest label', async t => {
  const { localizePlayer } = await import('../src/lib/course/playerArabic.js');
  let notify;
  const before = globalThis.MutationObserver;
  t.after(() => { if (before) globalThis.MutationObserver = before; else delete globalThis.MutationObserver; });
  globalThis.MutationObserver = class {
    constructor(fn) { notify = fn; }
    observe() {}
    disconnect() {}
  };
  const html = {};
  const root = { nodeType:1, dataset:{}, closest:()=>html, matches:()=>false,
    contains:n=>n!==html, getAttribute:()=>null, childNodes:[] };
  const text = {nodeType:3, data:'Listen', parentElement:root};
  const de = {...root,closest:()=>de};
  const protectedWord = {nodeType:3, data:'Start', parentElement:de};
  de.childNodes=[protectedWord];
  root.childNodes=[text,de];
  const undo = localizePlayer(root);
  assert.equal(text.data,'استمع');
  assert.equal(protectedWord.data,'Start');
  text.data='Speak';
  notify([{type:'characterData',target:text}]);
  assert.equal(text.data,'تحدّث');
  undo();
  assert.equal(text.data,'Speak');
  assert.equal(root.dataset.reading,undefined);
});
