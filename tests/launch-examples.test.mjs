import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const lab = read('astro-site/src/components/concept/PracticeLab.astro');
const en = JSON.parse(read('translations/learning-entry.json'));
const ar = { ...en, ...JSON.parse(read('translations/launch-examples.json')) };
const examples = ['speak', 'write', 'xray'];

test('the café preview is keyboard operable without JavaScript, account, recording or AI requests', () => {
  assert.doesNotMatch(lab, /<script|<form|fetch\(|getUserMedia|\.netlify\/functions/);
  assert.match(lab, /type="radio" name="practice-example"/);
  assert.match(lab, /checked=\{i === 0\}/);
  assert.match(lab, /input:focus-visible \+ label/);
  for (const id of examples) assert.ok(lab.includes('#choose-' + id + ':checked ~ #example-' + id));
  for (const [, label] of lab.matchAll(/(?:prompt|feedback|why|access|link): '([^']+)'/g)) {
    assert.match(ar[label] ?? '', /\p{Script=Arabic}/u, label);
  }
  assert.match(lab, /encodeURIComponent\(item.line\)/);
});

// A source-only checkout has no dist. CI builds both pages before running tests.
for (const path of ['dist/index.html', 'dist/ar/index.html']) {
  if (!existsSync(new URL('../' + path, import.meta.url))) continue;
  test(path + ' connects the example picker to three German samples and the matching practice tools', () => {
    const body = read(path).split('id="practice-lab"')[1].split('</section>')[0];
    for (const id of examples) {
      assert.ok(body.includes('for="choose-' + id + '"'));
      assert.ok(body.includes('aria-controls="example-' + id + '"'));
      assert.ok(body.includes('id="example-' + id + '"'));
    }
    assert.equal(body.match(/lang="de"/g).length, 6);
    assert.match(body, /href="\/speaking\//);
    assert.match(body, /href="\/schreiben\/start-deutsch-1/);
    const link = body.match(/href="(\/analyze\/\?[^"]+)"/)[1];
    assert.equal(new URL(link, 'https://deutsch-meister.de').searchParams.get('s'), 'Ana bringt dem Gast einen Kaffee.');
    assert.ok(body.includes(path.includes('/ar/') ? 'ردّك بعد التصحيح' : 'Corrected reply'));
  });
}
