// The first button of an exam page keeps its promise (visitors of step1germany.com, 2026-12-26). We have no letters of
// our own for the DTZ and Goethe B1: their page used to open with „Schreibtraining öffnen", and the page behind the
// button began with „noch keine eigenen Schreibaufgaben". There the free guide to the exam comes first now.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EXAM_HUBS } from '../astro-site/src/data/exams/index.js';
import { examTrackByKey } from '../src/data/examTracks.js';
import { WRITING_STAND_IN } from '../src/lib/writingStandIn.js';

const page = readFileSync(new URL('../astro-site/src/pages/pruefung/[slug].astro', import.meta.url), 'utf8');
const lines = /^const ownGuide = .*\nconst firstPractice = .*$/m.exec(page)[0];
const firstButton = new Function('hub', 'WRITING_STAND_IN', `${lines}\nreturn firstPractice;`);

test('an exam with letters of its own opens them, one without opens its free guide', () => {
  assert.ok(EXAM_HUBS.length >= 6);
  for (const hub of EXAM_HUBS) {
    const button = firstButton(hub, WRITING_STAND_IN);
    assert.equal(button.href, examTrackByKey(hub.key).hasWriting ? `/schreiben/${hub.slug}` : `/leitfaden/${hub.guideSlug}/`, hub.slug);
  }
  assert.deepEqual(Object.keys(WRITING_STAND_IN).map((key) => firstButton(EXAM_HUBS.find((h) => h.key === key), WRITING_STAND_IN).linkLabel), ['Leitfaden lesen', 'Leitfaden lesen']);
});

test('the letters of another exam stay in the path, where the text says whose they are', () => {
  for (const key of Object.keys(WRITING_STAND_IN)) {
    const step = EXAM_HUBS.find((h) => h.key === key).path.find((s) => s.href.startsWith('/schreiben/'));
    assert.match(step.body, /haben wir noch nicht\. Sie üben mit Briefen im Stil von telc Deutsch B1/, key);
  }
});

test('the button has its Arabic words', () => {
  const words = JSON.parse(readFileSync(new URL('../translations/exams.json', import.meta.url), 'utf8'));
  assert.match(words['Leitfaden lesen'] ?? '', /[\u0600-\u06ff]/);
});
