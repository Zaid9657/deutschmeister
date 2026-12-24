// The DTZ certificate rule, as g.a.s.t. states it (DTZ-Übungssatz 1, October
// 2026, page 49 "Zertifikat A2 oder Zertifikat B1?", and the page "Der DTZ auf
// einen Blick"):
//
//   three part results: Hören und Lesen (together), Schreiben, Sprechen
//   B1 from 33 of 45 / 15 of 20 / 75 of 100; A2 from 20 / 7 / 35
//   certificate B1 = Sprechen B1 + at least one other part B1 + the third >= A2
//   certificate A2 = Sprechen >= A2 + one other part >= A2
//   Sprechen below A2 = no certificate
//
// Until 2026-12-24 the DTZ guide said there was no failing, that "Hören" had a
// result of its own, and sent the reader elsewhere for the rule. The rule is
// the one thing a DTZ candidate searches for, so it is pinned here: the numbers
// on the page must be these, and the sentences that contradicted the rule must
// not come back.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dtz } from '../astro-site/src/data/guides/dtz.js';
import { modelltestDeutschB1 } from '../astro-site/src/data/guides/modelltest-deutsch-b1.js';
import { briefSchreibenB1 } from '../astro-site/src/data/guides/brief-schreiben-b1.js';

const text = (guide) => JSON.stringify(guide);

// The rule itself, so a reader of this test can see which combinations pass.
export function dtzCertificate({ hoerenLesen, schreiben, sprechen }) {
  const rank = { 'unter A2': 0, A2: 1, B1: 2 };
  const s = rank[sprechen];
  const others = [rank[hoerenLesen], rank[schreiben]];
  if (s === 2 && Math.max(...others) === 2 && Math.min(...others) >= 1) return 'B1';
  if (s >= 1 && Math.max(...others) >= 1) return 'A2';
  return null;
}

test('the rule gives B1 in exactly the three combinations the practice set lists', () => {
  const levels = ['unter A2', 'A2', 'B1'];
  const b1 = [];
  for (const hoerenLesen of levels) for (const schreiben of levels) for (const sprechen of levels) {
    if (dtzCertificate({ hoerenLesen, schreiben, sprechen }) === 'B1') b1.push(`${hoerenLesen}/${schreiben}/${sprechen}`);
  }
  assert.deepEqual(b1.sort(), ['A2/B1/B1', 'B1/A2/B1', 'B1/B1/B1']);
  assert.equal(dtzCertificate({ hoerenLesen: 'B1', schreiben: 'B1', sprechen: 'A2' }), 'A2');
  assert.equal(dtzCertificate({ hoerenLesen: 'B1', schreiben: 'B1', sprechen: 'unter A2' }), null);
  assert.equal(dtzCertificate({ hoerenLesen: 'unter A2', schreiben: 'unter A2', sprechen: 'B1' }), null);
});

test('the DTZ guide shows the point ranges of the three part results', () => {
  const table = dtz.sections.flatMap((s) => s.blocks).find((b) => b.type === 'table' && b.head.includes('unter A2'));
  assert.ok(table, 'the DTZ guide has no table of part results');
  assert.deepEqual(table.rows.map((r) => r.slice(1)), [
    ['33–45 Punkte', '20–32 Punkte', '0–19 Punkte'],
    ['15–20 Punkte', '7–14 Punkte', '0–6 Punkte'],
    ['75–100 Punkte', '35–74,5 Punkte', '0–34,5 Punkte'],
  ]);
});

test('the direct answer of the DTZ guide states the certificate rule', () => {
  assert.match(dtz.answer, /Zertifikat B1/);
  assert.match(dtz.answer, /im Sprechen und in mindestens einem der beiden anderen Teile B1/);
  assert.match(dtz.answer, /mindestens A2/);
  assert.match(dtz.answer, /kein Zertifikat/);
});

test('no guide says the DTZ cannot be failed or gives listening a result of its own', () => {
  for (const guide of [dtz, modelltestDeutschB1, briefSchreibenB1]) {
    const t = text(guide);
    assert.doesNotMatch(t, /kein „durchgefallen/, `${guide.slug}: "kein durchgefallen" contradicts "no certificate below A2 in Sprechen"`);
    assert.doesNotMatch(t, /im Hören B1 erreichen/, `${guide.slug}: Hören and Lesen share one result`);
    assert.doesNotMatch(t, /Modelltest über das BAMF/, `${guide.slug}: the practice sets are published by g.a.s.t.`);
  }
});

test('the letter guide gives no word count that no examining body states', () => {
  assert.doesNotMatch(text(briefSchreibenB1), /80 bis 120 Wörter/);
});
