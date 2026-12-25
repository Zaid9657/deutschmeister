// "Follow Ana" on the two home pages shows the course as it is: every sentence is spoken in that
// Lektion, by that person, and every picture is that Lektion's own scene.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { CURRICULUM_A11 } from '../src/data/curricula/a11.js';
import { A11_ART } from '../src/data/curricula/a11.art.js';
import { ANA_STOPS, ANA_TEXT, sceneSources } from '../astro-site/src/data/anaStory.js';

const pad = (n) => String(n).padStart(2, '0');

test('one stop per Lektion of A1.1, in order', () => {
  assert.deepEqual(ANA_STOPS.map((s) => s.nr), CURRICULUM_A11.lektionen.map((l) => l.nr));
});

test('every sentence is a line of that Lektion, said by the person named', () => {
  for (const stop of ANA_STOPS) {
    const lektion = CURRICULUM_A11.lektionen.find((l) => l.nr === stop.nr);
    const said = lektion.dialog.lines.filter((l) => l.speaker === stop.who).map((l) => l.de ?? l.text);
    assert.ok(said.some((line) => line.includes(stop.line)), `Lektion ${stop.nr}: ${stop.who} never says „${stop.line}“`);
    assert.match(stop.line, /[.?!]$/, `Lektion ${stop.nr}: a sentence, not a fragment`);
  }
});

test('every picture is the scene of its Lektion and ships in all three widths', () => {
  for (const { nr } of ANA_STOPS) {
    const { srcset } = sceneSources(A11_ART.situations[`a1.1-l${pad(nr)}`].src);
    const files = srcset.split(', ').map((part) => part.split(' ')[0]);
    assert.equal(files.length, 3);
    for (const file of files) assert.ok(existsSync(new URL(`../public${file}`, import.meta.url)), file);
  }
});

test('both languages are complete, and no text carries a price or a promise', () => {
  assert.deepEqual(Object.keys(ANA_TEXT.ar), Object.keys(ANA_TEXT.en));
  for (const s of ANA_STOPS) for (const key of ['en', 'place', 'ar', 'placeAr']) assert.ok(s[key], `${s.nr} ${key}`);
  for (const s of ANA_STOPS) assert.match(s.ar + s.placeAr, /^[^A-Za-z]+$/, `Lektion ${s.nr}: Latin letters in the Arabic`);
  assert.doesNotMatch(JSON.stringify([ANA_STOPS, ANA_TEXT]), /€|\d+\s?%|guarantee|fluent|fastest|best\b/i);
});

test('the story leads to the free Lektion first, then to the course, on both home pages', () => {
  const line = readFileSync(new URL('../astro-site/src/components/story/AnaLine.astro', import.meta.url), 'utf8');
  assert.ok(line.indexOf('href={lesson}') < line.indexOf('href={course}'));
  assert.match(line, /'\/course\/a1\.1\/l\/1\?ui=ar' : '\/course\/a1\.1\/l\/1'/);
  for (const page of ['index.astro', 'ar/index.astro']) {
    assert.match(readFileSync(new URL(`../astro-site/src/pages/${page}`, import.meta.url), 'utf8'), /<AnaLine/);
  }
});

test('the Arabic home page, built from the English one, has every sentence of the story', () => {
  const catalog = JSON.parse(readFileSync(new URL('../translations/ana-story.json', import.meta.url), 'utf8'));
  for (const s of ANA_STOPS) { assert.equal(catalog[s.en], s.ar); assert.equal(catalog[s.place], s.placeAr); }
  for (const key of Object.keys(ANA_TEXT.en)) {
    if (key === 'arrow') continue;
    [ANA_TEXT.en[key]].flat().forEach((text, i) => assert.equal(catalog[text], [ANA_TEXT.ar[key]].flat()[i], text));
  }
});
