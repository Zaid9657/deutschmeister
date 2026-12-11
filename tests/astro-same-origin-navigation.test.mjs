// Preview and staging builds must stay on their own origin: no Astro source
// navigates (href attribute, location assignment, href property) to an absolute
// https://deutsch-meister.de/ address. Absolute URLs stay where they are required
// and are not navigation: canonical, hreflang, Open Graph, JSON-LD, sitemap.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const walk = (dir, out = []) => {
  for (const name of readdirSync(join(ROOT, dir))) {
    const rel = join(dir, name);
    if (statSync(join(ROOT, rel)).isDirectory()) walk(rel, out);
    else out.push(rel);
  }
  return out;
};

const SITE = String.raw`https?:\/\/(?:www\.)?deutsch-meister\.de`;
// <a href="https://deutsch-meister.de/..."> (also href={'...'} and template literals)
const ATTR = new RegExp(String.raw`<a\b[^>]*\bhref=\{?["'\x60]${SITE}`, 'i');
// location.href = '…', location = '…', location.assign('…'), location.replace('…'), href: '…', .href = '…'
const ASSIGN = new RegExp(String.raw`(?:location(?:\.href)?\s*=|location\.(?:assign|replace)\(|\.href\s*=|\bhref:)\s*["'\x60]${SITE}`);
const HREF_CONST = new RegExp(String.raw`(?:SIGNUP_URL)\s*=\s*['"]${SITE}`);

test('no Astro source navigates to an absolute deutsch-meister.de address', () => {
  const files = walk('astro-site/src').filter((f) => /\.(astro|js|jsx)$/.test(f));
  const hits = [];
  for (const f of files) {
    read(f).split('\n').forEach((line, i) => {
      if (/rel="canonical"|hreflang|property="og:|<meta\b/.test(line)) return;
      if (ATTR.test(line) || ASSIGN.test(line) || HREF_CONST.test(line)) hits.push(`${f}:${i + 1}: ${line.trim()}`);
    });
  }
  assert.deepEqual(hits, [], 'use a root-relative path (/signup, /pricing/ …) with the right trailing-slash case');
});

test('the scanner flags each navigation form', () => {
  for (const bad of [
    `<a href="https://deutsch-meister.de/signup" class="x">`,
    `window.location.href = 'https://deutsch-meister.de/signup';`,
    `export const SIGNUP_URL = 'https://deutsch-meister.de/signup';`,
    "link.href = 'https://deutsch-meister.de/x'",
  ]) assert.ok(ATTR.test(bad) || ASSIGN.test(bad) || HREF_CONST.test(bad), bad);
  for (const ok of [
    `<link rel="canonical" href="https://deutsch-meister.de/">`,
    `item: 'https://deutsch-meister.de/grammar/'`,
    `<a href="/signup">`,
  ]) assert.ok(!(ATTR.test(ok) || ASSIGN.test(ok) || HREF_CONST.test(ok)), ok);
});

test('level doors open the app on the same origin (levelAccess SITE is empty)', () => {
  assert.match(read('astro-site/src/lib/levelAccess.js'), /^const SITE = '';$/m);
});

test('the sign-up navigations that were absolute are root-relative now', () => {
  assert.match(read('astro-site/src/components/CourseCheckout.astro'), /window\.location\.href = '\/signup';/);
  assert.match(read('astro-site/src/components/CourseCheckout.astro'), /window\.location\.href = '\/subscription\?buy=' \+/);
  assert.match(read('astro-site/src/lib/proCta.js'), /SIGNUP_URL = '\/signup'/);
  for (const f of ['astro-site/src/pages/vergleich/index.astro', 'astro-site/src/pages/vergleich/[slug].astro']) {
    assert.match(read(f), /href="\/signup"/, f);
  }
});
