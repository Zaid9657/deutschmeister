// Safari on the iPhone zooms the page when a field with text under 16 px gets the focus. Every field a
// learner can type into, or choose from, is at least 16 px. The admin pages are not for learners.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const root = new URL('../src/', import.meta.url);
const files = readdirSync(root, { recursive: true }).map(String).filter((f) => f.endsWith('.jsx') && !/(^|\/)admin\/|Admin/.test(f));
const NOT_TYPED = /type="(checkbox|radio|file|hidden|range)"/;

/** The opening tag at `start`, braces and quotes respected. */
function tagAt(source, start) {
  let depth = 0;
  for (let i = start; i < source.length; i++) {
    if (source[i] === '{') depth += 1;
    else if (source[i] === '}') depth -= 1;
    else if (source[i] === '>' && depth === 0) return source.slice(start, i + 1);
  }
  return source.slice(start);
}

const pixels = (classes) => [...classes.matchAll(/(?:^|[\s"'`])((?:[a-z]+:)*)text-(xs|sm|\[(\d*\.?\d+)(rem|px)\])(?=[\s"'`])/g)]
  .map(([, , name, number, unit]) => (name === 'xs' ? 12 : name === 'sm' ? 14 : Number(number) * (unit === 'rem' ? 16 : 1)));

test('no field a learner types into is smaller than 16 px', () => {
  const small = [];
  let seen = 0;
  for (const file of files) {
    const source = readFileSync(new URL(file, root), 'utf8');
    for (const match of source.matchAll(/<(input|textarea|select)\b/g)) {
      const tag = tagAt(source, match.index);
      if (NOT_TYPED.test(tag)) continue;
      seen += 1;
      // A shared class constant counts with the tag that uses it.
      const shared = [...tag.matchAll(/\b([A-Za-z]*(?:FIELD|INPUT|Cls))\b/g)].map(([, name]) => new RegExp(`const ${name} =\\s*[\`']([^\`']*)[\`']`).exec(source)?.[1] || '').join(' ');
      if (pixels(`${tag} ${shared} `).some((px) => px < 16)) small.push(`${file}: ${tag.replace(/\s+/g, ' ').slice(0, 90)}`);
      // A field inside a small label inherits its size unless it says its own.
      const label = source.lastIndexOf('<label', match.index);
      const labelled = label >= 0 && source.indexOf('</label>', label) > match.index ? tagAt(source, label) : '';
      if (pixels(labelled).some((px) => px < 16) && !/text-(base|lg|xl|2xl|\[1(\.\d+)?rem\])/.test(`${tag} ${shared}`)) small.push(`${file}: inherits a small label`);
    }
  }
  assert.ok(seen > 15, `only ${seen} fields found`);
  assert.deepEqual(small, []);
});
