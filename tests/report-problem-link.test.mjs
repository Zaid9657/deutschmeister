// OPS-006: where an AI feature fails on our side, the screen offers one click to tell us.
// Source pins only (no React renderer in this repo); the demo build shows the rendered link.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('Sentence X-Ray: the link shows for our failures only, never for a sentence the learner can change', () => {
  const s = read('src/pages/SentenceXRay.jsx');
  assert.match(s, /import ReportProblemLink from '\.\.\/components\/ReportProblemLink\.jsx'/);
  assert.match(s, /\{error && errorOurs && \(\s*<p[^>]*><ReportProblemLink topic="technical" \/><\/p>/);
});

test('Writing: the link shows for a failed evaluation, not for a limit or an ended trial', () => {
  const s = read('src/pages/SchreibenPage.jsx');
  assert.match(s, /import ReportProblemLink from '\.\.\/components\/ReportProblemLink\.jsx'/);
  assert.match(s, /\{errorMsg && !paywallKind && \(\s*<p[^>]*><ReportProblemLink topic="technical" \/><\/p>/);
});
