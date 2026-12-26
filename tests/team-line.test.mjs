// Who makes DeutschMeister: a team of doctors. The pages name no country (the owner's decision of 2026-12-26).
//
// WHY. The line is written in three languages and in many guides, so a new page copied from an old text
// would bring a place back that the owner took out everywhere.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FOUNDER_LINE_DE, FOUNDER_LINE_EN } from '../src/data/marketing.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
function* walk(dir) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* walk(path);
    else if (/\.(js|jsx|mjs|astro|json|txt|html)$/.test(name)) yield path;
  }
}

test('the team line says who made the site, in English, German and Arabic', () => {
  assert.equal(FOUNDER_LINE_EN, 'Built by a team of doctors who know this learning path from experience.');
  assert.equal(FOUNDER_LINE_DE, 'Entwickelt von einem Team von Ärzten, die den Lernweg aus eigener Erfahrung kennen.');
  const arabic = JSON.parse(readFileSync(join(ROOT, 'translations/account.json'), 'utf8'));
  for (const line of [FOUNDER_LINE_EN, FOUNDER_LINE_DE]) assert.match(arabic[line], /فريق من الأطباء الذين/);
});

test('no page, guide or translation places the team in a country', () => {
  const hits = [];
  for (const root of ['src', 'astro-site/src', 'translations', 'public', 'scripts']) {
    for (const file of walk(join(ROOT, root))) {
      if (/(team of )?doctors in [A-Z]|Ärzten? in [A-ZÄÖÜ]|أطباء في (ألمانيا|الأردن)/.test(readFileSync(file, 'utf8'))) hits.push(relative(ROOT, file));
    }
  }
  assert.deepEqual(hits, []);
});
