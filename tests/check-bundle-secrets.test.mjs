// A private PostHog key must never reach the public files again (2026-12-25).
//
// scripts/check-bundle-secrets.mjs takes it out of the finished dist/ and warns;
// src/lib/analytics.js refuses to use one and works without PostHog. Every key
// here is made up, and is put together at run time so that no text in the
// repository has the shape of a key.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const { cleanBundle, main } = await import('../scripts/check-bundle-secrets.mjs');
const SCRIPT = fileURLToPath(new URL('../scripts/check-bundle-secrets.mjs', import.meta.url));
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

const BODY = 'MadeUpForThisTest0123456789abcdefghijKLMNOP';
const fake = (kind) => `ph${kind}_${BODY}`;

function folder(files) {
  const dir = mkdtempSync(join(tmpdir(), 'dm-bundle-'));
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(join(dir, name, '..'), { recursive: true });
    writeFileSync(join(dir, name), content);
  }
  return dir;
}

test('a private key is taken out of every file, the build goes on, and no part of the key is printed', () => {
  const binary = Buffer.from([0, 255, 128, 10, 13, 0xc3, 0x28, 200]);
  const dir = folder({
    'assets/index-a.js': `const s="für Grüße – ä";const k=u("${fake('x')}"),h="https://eu.example.test";`,
    'assets/env-b.js': `const e={VITE_POSTHOG_KEY:"${fake('x')}",VITE_OTHER:"stays"};`,
    'deep/er/page.html': `<script>window.k='${fake('s')}'</script><p>Übung</p>`,
    'assets/public.js': `const k="${fake('c')}";`,
    'assets/words.js': 'const re=/^ph(?!c_)[a-z]_/;const t="phx_ keys are private";',
    'picture.webp': binary,
  });
  try {
    const run = spawnSync(process.execPath, [SCRIPT, dir], { encoding: 'utf8' });
    const said = run.stdout + run.stderr;
    assert.equal(run.status, 0, 'it warns and does not stop the publication');
    assert.match(run.stderr, /WARNING: a PRIVATE PostHog key was in the public files\./);
    assert.match(run.stderr, /removed from 3 file\(s\)/);
    assert.match(run.stderr, /revoke that key in PostHog/);
    // Not the key, not any six characters of it in a row, not its length.
    for (let i = 0; i + 6 <= BODY.length; i += 1) assert.ok(!said.includes(BODY.slice(i, i + 6)), 'a part of the key was printed');
    assert.ok(!said.includes(String(fake('x').length)));

    const text = (name) => readFileSync(join(dir, name), 'utf8');
    assert.equal(text('assets/index-a.js'), 'const s="für Grüße – ä";const k=u(""),h="https://eu.example.test";', 'the rest of the file, umlauts included, is untouched');
    assert.equal(text('assets/env-b.js'), 'const e={VITE_POSTHOG_KEY:"",VITE_OTHER:"stays"};');
    assert.equal(text('deep/er/page.html'), "<script>window.k=''</script><p>Übung</p>");
    assert.ok(text('assets/public.js').includes(fake('c')), 'the public project key stays');
    assert.ok(text('assets/words.js').includes('phx_ keys are private'), 'a word is not a key');
    assert.deepEqual(readFileSync(join(dir, 'picture.webp')), binary, 'binary files are untouched');

    const again = spawnSync(process.execPath, [SCRIPT, dir], { encoding: 'utf8' });
    assert.equal(again.status, 0);
    assert.match(again.stdout, /6 files checked, no private PostHog key\./);
    assert.equal(again.stderr, '');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('every private kind is caught, the public kind never', () => {
  for (const kind of ['x', 's', 'a', 'r']) {
    const dir = folder({ 'a.js': `x="${fake(kind)}"` });
    try { assert.deepEqual(cleanBundle(dir), { checked: 1, cleaned: ['a.js'], dirty: [] }, kind); } finally { rmSync(dir, { recursive: true, force: true }); }
  }
  const dir = folder({ 'a.js': `x="${fake('c')}"` });
  try { assert.deepEqual(cleanBundle(dir), { checked: 1, cleaned: [], dirty: [] }); } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('an empty folder is an error: a check that saw nothing must not look green', () => {
  const dir = folder({});
  const said = [];
  try { assert.equal(main(dir, { log: (s) => said.push(s), warn: (s) => said.push(s) }), 1); } finally { rmSync(dir, { recursive: true, force: true }); }
  assert.match(said.join(' '), /nothing was checked/);
});

/** src/lib/analytics.js as the browser runs it, with this text where the build puts the setting. */
function analyticsWith(setting) {
  const calls = [];
  let loads = 0;
  const posthog = Object.fromEntries(['init', 'register', 'identify', 'capture', 'reset', 'opt_in_capturing', 'opt_out_capturing'].map((m) => [m, (...args) => calls.push([m, ...args])]));
  const gtag = [];
  const source = read('src/lib/analytics.js')
    .replace(/^import .*;\r?\n/gm, '')
    .replaceAll('import.meta.env.VITE_POSTHOG_KEY', setting === undefined ? 'undefined' : JSON.stringify(setting))
    .replaceAll('import.meta.env.VITE_POSTHOG_HOST', 'undefined')
    .replace("import('posthog-js')", 'loadPosthog()')
    .replace(/^export /gm, '');
  const context = vm.createContext({
    window: { localStorage: { getItem: () => 'accepted' }, location: { pathname: '/dashboard' }, gtag: (...args) => gtag.push(args) },
    getAttribution: () => null, isFunnelEvent: () => true, sanitizeProps: (props) => props, GA4_STANDARD_EVENTS: {}, console,
    loadPosthog: async () => { loads += 1; return { default: posthog }; },
  });
  vm.runInContext(source, context);
  return { api: context, calls, gtag, loads: () => loads };
}

test('without a proper public key the app runs without PostHog: nothing is loaded, nothing breaks, GA4 still counts', async () => {
  // '' is what the script leaves behind, undefined is a build without the setting.
  for (const setting of [undefined, '', '   ', fake('x'), fake('s'), ` ${fake('x')}`]) {
    const { api, calls, gtag, loads } = analyticsWith(setting);
    await api.initAnalytics();
    api.identify('learner', { level: 'a1.1' });
    api.track('lesson_started', { level: 'a1.1' });
    api.resetAnalytics();
    api.withdrawAnalytics();
    assert.equal(loads(), 0, 'the PostHog file is not even downloaded');
    assert.deepEqual(calls, []);
    assert.equal(gtag.length, 1, 'the event still reaches GA4');
    assert.equal(gtag[0][1], 'lesson_started');
  }
});

test('with the public project key PostHog starts as before', async () => {
  const { api, calls } = analyticsWith(fake('c'));
  await api.initAnalytics();
  api.track('lesson_started', { level: 'a1.1' });
  assert.deepEqual(calls.map(([m]) => m), ['init', 'capture']);
  assert.equal(calls[0][1], fake('c'));
});
