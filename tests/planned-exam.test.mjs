import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { arabicHref } from '../astro-site/arabic-links.mjs';
import { EXAM_HUBS } from '../astro-site/src/data/exams/index.js';
import { EXAM_TRACKS } from '../src/data/examTracks.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const picker = read('astro-site/src/pages/pruefung/index.astro');
const details = read('astro-site/src/pages/pruefung/[slug].astro');
const home = read('astro-site/src/components/concept/HomeDoors.astro');

test('ÖSD leads to one information panel, never a live training track or checkout', () => {
  for (const track of [...EXAM_TRACKS, ...EXAM_HUBS]) {
    assert.doesNotMatch([track.slug, track.key, track.nameDe].join(' '), /ÖSD|oesd/i);
  }
  assert.equal(picker.match(/id="oesd"/g)?.length, 1);
  const panel = picker.match(/<section id="oesd"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  assert.match(panel, /Coming soon/);
  assert.match(panel, /Anmeldung ist noch nicht geöffnet/);
  assert.doesNotMatch(panel, /<a\b|<button\b|<form\b|Checkout|PurchaseDoor|ProductDoor/i);
  assert.match(picker, /href="#oesd"[^>]*>ÖSD · Demnächst</);
  assert.match(details, /href="\/pruefung\/#oesd"[^>]*>ÖSD · Demnächst</);
  assert.match(home, /Prep courses coming soon/);
  assert.match(home, /دورات التحضير قريبًا/);
});

test('the planned exam notice and links stay in Arabic, including the section fragment', () => {
  const catalog = JSON.parse(read('translations/exams.json'));
  const url = '/pruefung/#oesd';
  assert.equal(arabicHref(url, new Set(['/pruefung/'])), '/ar' + url);
  assert.equal(arabicHref('#oesd', new Set(['/pruefung/'])), '#oesd');
  // The offline crawl runs before the Arabic build localises internal links.
  assert.ok(home.includes('href="' + url + '"'));
  assert.ok(!home.includes('href="/ar' + url + '"'));
  for (const key of ['Prep courses coming soon', 'ÖSD · Demnächst', 'ÖSD-Vorbereitungskurse', 'Coming soon']) {
    assert.match(catalog[key], /\p{Script=Arabic}/u);
  }
  const notice = picker.match(/>(Wir planen Kurse[^<]+)</)?.[1];
  assert.match(catalog[notice], /لم يُفتح التسجيل بعد/);
});
