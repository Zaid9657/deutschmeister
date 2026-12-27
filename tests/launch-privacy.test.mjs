import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('the public draft uses contact links, no template fields or unverified operator facts', () => {
  for (const [page, gate] of [['privacy', 'isPrivacyReleaseReady'], ['impressum', 'isLegalReleaseReady']]) {
    const source = readFileSync(new URL('../astro-site/src/pages/' + page + '.astro', import.meta.url), 'utf8');
    const body = source.slice(source.indexOf('<Layout'));
    assert.ok(body.includes('noindex={!'+gate+'}'));
    assert.ok(body.includes('{!'+gate+' && ('));
    assert.ok(body.includes('href={SUPPORT_LINK.href}'));
    assert.doesNotMatch(body, /fact\(|\[(?:full legal|Straße|Anschrift|Die Voraussetzungen)/);
    const gateIndex = body.indexOf('{'+gate+' &&');
    assert.ok(gateIndex > 0 && gateIndex < body.indexOf('LEGAL.operator.name'));
    assert.equal(body.match(/mailto:/g).length, 1);
  }
});
