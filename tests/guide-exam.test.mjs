// Every exam guide leads back to its exam's page (site check of 24 December 2026: the exam circle).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GUIDES } from '../astro-site/src/data/guides/index.js';
import { EXAM_HUBS } from '../astro-site/src/data/exams/index.js';
import { EXAM_TRACKS } from '../astro-site/src/data/examTracks.js';
import { GUIDE_EXAM_TEXT, MANY_EXAMS, guideExam } from '../astro-site/src/data/guideExam.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('every guide names a real exam page, and an exam guide its own', () => {
  const pages = new Set(['/pruefung/', ...EXAM_HUBS.map((h) => `/pruefung/${h.slug}/`)]);
  for (const g of GUIDES) assert.ok(pages.has(guideExam(g.slug).href), g.slug);
  for (const t of EXAM_TRACKS) assert.equal(guideExam(t.guideSlug).href, `/pruefung/${t.slug}/`);
  assert.throws(() => guideExam('something-new'), /no exam/, 'a new guide must be given its exam');
  for (const slug of MANY_EXAMS) assert.ok(GUIDES.some((g) => g.slug === slug), slug);
});

test('the line stands on the guide page, with an Arabic text for each sentence', () => {
  assert.match(read('astro-site/src/pages/leitfaden/[slug].astro'), /<GuideExamLine slug=\{guide\.slug\} lang=\{lang\} \/>/);
  const ar = JSON.parse(read('translations/guide-exam.json'));
  for (const t of Object.values(GUIDE_EXAM_TEXT)) for (const s of Object.values(t)) assert.ok(ar[s], s);
});
