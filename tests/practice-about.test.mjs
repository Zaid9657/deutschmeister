// The four practice pages say what they are — to a visitor and to a crawler alike.
//
// /listening/, /reading/, /speaking/ and /analyze/ are the app itself, so what a
// reader without JavaScript receives is the prerendered mirror. On 2026-12-23
// that mirror was 37, 48, 133 and 166 words: a search engine or an AI assistant
// could not tell what the tool does. The fix is a section of real text, and the
// rule this test holds is that it is ONE text: src/data/practiceAbout.js feeds
// both the React page (src/components/PracticeAbout.jsx) and the prerender
// script. A section added on one side only would be text for crawlers that no
// visitor sees — exactly what a search engine punishes.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { PRACTICE_ABOUT, LISTENING_MAX_PLAYS, practiceAbout } from '../src/data/practiceAbout.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const PAGES = {
  listening: 'src/pages/Listening/ListeningHome.jsx',
  reading: 'src/pages/ReadingSectionPage.jsx',
  speaking: 'src/pages/SpeakingPage.jsx',
  analyze: 'src/pages/SentenceXRay.jsx',
};
const words = (about) => [about.title, ...about.paragraphs, about.pointsTitle, ...about.points, about.faqTitle,
  ...about.faq.flatMap(({ q, a }) => [q, a])].join(' ').split(/\s+/).length;

test('every practice page renders its section in the app and in the prerendered mirror', () => {
  const prerender = read('scripts/prerender-spa-routes.mjs');
  for (const [page, file] of Object.entries(PAGES)) {
    assert.ok(PRACTICE_ABOUT[page], `${page}: no text in practiceAbout.js`);
    assert.match(read(file), new RegExp(`<PracticeAbout page="${page}"`), `${file} does not render <PracticeAbout page="${page}">`);
  }
  const list = prerender.match(/for \(const page of \[([^\]]+)\]\) \{\n {2}const route = ROUTES\.find/)?.[1] ?? '';
  const mirrored = [...list.matchAll(/'([a-z]+)'/g)].map((m) => m[1]).sort();
  assert.deepEqual(mirrored, Object.keys(PAGES).sort(), 'the prerender mirrors a different set of pages');
  assert.match(prerender, /route\.content = `\$\{route\.content\.slice\(0, -PAGE_END\.length\)\}\$\{aboutSection\(page\)\}/);
  assert.match(prerender, /route\.jsonLd = \[\.\.\.route\.jsonLd, faqPageSchema\(practiceAbout\(page, 'en'\)\.faq\)\]/);
  assert.deepEqual(Object.keys(PRACTICE_ABOUT).sort(), Object.keys(PAGES).sort());
});

test('each section is real text: two paragraphs, three points, three questions, at least 180 words', () => {
  for (const [page, langs] of Object.entries(PRACTICE_ABOUT)) {
    for (const [lang, about] of Object.entries(langs)) {
      const where = `${page}/${lang}`;
      assert.equal(about.paragraphs.length, 2, where);
      assert.equal(about.points.length, 3, where);
      assert.equal(about.faq.length, 3, where);
      assert.ok(words(about) >= 180, `${where}: only ${words(about)} words`);
      for (const { q, a } of about.faq) {
        assert.match(q, /\?$/, `${where}: "${q}" is not a question`);
        assert.ok(a.length >= 60, `${where}: the answer to "${q}" is too short to answer it`);
      }
    }
  }
});

test('the text carries no markup and no price: it is injected unparsed and prices live in pricing.js', () => {
  for (const [page, langs] of Object.entries(PRACTICE_ABOUT)) {
    for (const [lang, about] of Object.entries(langs)) {
      const all = JSON.stringify(about);
      assert.doesNotMatch(all, /<[a-z/]/i, `${page}/${lang} contains markup`);
      assert.doesNotMatch(all, /€|\bEUR\b|\d+[.,]\d{2}\b/, `${page}/${lang} states a price`);
    }
  }
});

test('the text never names a human speaker: no recording has one on record', () => {
  // Measured 2026-12-22: every listening exercise is stored as a computer voice.
  assert.doesNotMatch(JSON.stringify(PRACTICE_ABOUT), /native[- ]speaker|muttersprachler|authentic|authentisch/i);
});

test('a page without German text falls back to English instead of rendering nothing', () => {
  assert.equal(practiceAbout('speaking', 'de'), PRACTICE_ABOUT.speaking.en);
  assert.equal(practiceAbout('listening', 'de'), PRACTICE_ABOUT.listening.de);
});

test('the number of plays the text promises is the number the player allows', () => {
  const player = read('src/components/listening/AudioPlayer.jsx');
  const max = Number(player.match(/const MAX_PLAYS = (\d+);/)?.[1]);
  assert.equal(LISTENING_MAX_PLAYS, max);
});

test('an Arabic reader gets every sentence of these sections in Arabic', () => {
  const dir = new URL('../translations/', import.meta.url);
  const arabic = Object.assign({}, ...readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(new URL(f, dir), 'utf8'))));
  const sentences = (node) => (typeof node === 'string' ? [node] : Object.values(node).flatMap(sentences));
  for (const [page, { en }] of Object.entries(PRACTICE_ABOUT)) {
    assert.deepEqual(sentences(en).filter((s) => !/[ء-ي]/.test(arabic[s] || '')), [], `${page}: no Arabic (a changed figure changes the sentence)`);
  }
});
