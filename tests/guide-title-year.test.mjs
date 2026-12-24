// A year in a guide's title is a claim about its facts, not decoration.
//
// Five guide titles said "Leitfaden 2026". On 23 December 2026 their facts were
// read against the examining bodies' own documents for the first time since
// August/September, and every one of the five held a statement the official
// source contradicts (a wrong writing task, a wrong repeat rule, a listening
// part that plays once, a law paragraph that does not say what the guide said)
// while two of them linked to official pages that no longer exist. The year in
// the title had been promising a check that had not happened.
//
// The rule that closes the class: a title may name a year only if the guide's
// facts were checked in that year — or in the last three months of the year
// before, when the examining bodies have published what applies to the new
// year. So the year cannot be moved forward without moving `factsCheckedOn`,
// and `factsCheckedOn` is the date somebody read the sources.
//
// This test is deliberately clock-free: it never compares with today, so it
// cannot start failing on 1 January by itself. The clock-based half ("a title
// names a year that is over") is the weekly SEO health check's job.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GUIDES } from '../astro-site/src/data/guides/index.js';

const YEAR = /\b(20\d{2})\b/g;

export function titleYearProblem(guide) {
  const years = [...guide.title.matchAll(YEAR)].map((m) => Number(m[1]));
  if (years.length === 0) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(guide.factsCheckedOn ?? '')) {
    return `${guide.slug}: the title names ${years.join(', ')} but the guide has no factsCheckedOn`;
  }
  const checkedYear = Number(guide.factsCheckedOn.slice(0, 4));
  const checkedMonth = Number(guide.factsCheckedOn.slice(5, 7));
  const allowed = new Set([checkedYear]);
  if (checkedMonth >= 10) allowed.add(checkedYear + 1);
  const wrong = years.filter((y) => !allowed.has(y));
  if (wrong.length === 0) return null;
  return `${guide.slug}: the title names ${wrong.join(', ')} but its facts were checked on ${guide.factsCheckedOn}; re-check the sources, then move factsCheckedOn — never the year alone`;
}

test('a year in a guide title is backed by a fact check for that year', () => {
  const problems = GUIDES.map(titleYearProblem).filter(Boolean);
  assert.deepEqual(problems, [], `title year without a matching fact check:\n  ${problems.join('\n  ')}`);
});

test('the rule accepts a check in the year itself and in the last quarter before it', () => {
  const guide = (title, factsCheckedOn) => ({ slug: 'x', title, factsCheckedOn });
  assert.equal(titleYearProblem(guide('Leitfaden 2027', '2027-03-01')), null);
  assert.equal(titleYearProblem(guide('Leitfaden 2027', '2026-10-01')), null);
  assert.equal(titleYearProblem(guide('Leitfaden 2027', '2026-12-23')), null);
  assert.equal(titleYearProblem(guide('Leitfaden ohne Jahr', '2020-01-01')), null);
});

test('the rule rejects a year the facts were not checked for', () => {
  const guide = (title, factsCheckedOn) => ({ slug: 'x', title, factsCheckedOn });
  assert.match(titleYearProblem(guide('Leitfaden 2027', '2026-09-30')), /names 2027/);
  assert.match(titleYearProblem(guide('Leitfaden 2026', '2027-01-05')), /names 2026/);
  assert.match(titleYearProblem(guide('Leitfaden 2027', undefined)), /no factsCheckedOn/);
});

// Widened on 2026-12-24 from "guides with a year in the title" to every guide:
// the three that still cited only telc.net, goethe.de, bamf.de and gast.de were
// read against the documents that day, and the DTZ guide turned out to lack the
// rule that decides the certificate, while two others gave a word count no
// examining body states. A homepage cannot be checked against; a document can.
test('no guide cites a bare homepage as the source of its facts', () => {
  const problems = [];
  for (const g of GUIDES) {
    for (const s of g.sources ?? []) {
      const path = new URL(s.url).pathname;
      if (path === '/' || path === '') problems.push(`${g.slug}: source "${s.label}" is only a homepage (${s.url})`);
    }
  }
  assert.deepEqual(problems, [], `a guide must cite the page or document that carries its facts:\n  ${problems.join('\n  ')}`);
});
