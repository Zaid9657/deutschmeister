#!/usr/bin/env node
// No personal PostHog key in the public files. Runs on the finished dist/, last
// step before it is published.
//
// PostHog has a public project key (phc_…), made to stand in a web page, and
// keys that open the account: personal (phx_…), feature-flag secret (phs_…) and
// OAuth tokens (pha_…, phr_…). VITE_POSTHOG_KEY is copied into the browser files
// by Vite, whatever it holds, and it has held a personal key
// (docs/SCORECARD.md, work order 0).
//
// What it does with such a key: it takes it OUT of every file, says loudly how
// many files were cleaned, and lets the build go on. It does not stop the build:
// the wrong key is set in production today, so stopping would stop every
// publication. src/lib/analytics.js then finds no key and runs without PostHog.
// Only a file that still holds a key afterwards ends with an error, because that
// file would make the key public.
//
// It never prints a key, nor a part of one, nor its length.
//
// This does not make an exposed key safe again: only revoking it in PostHog does.
//
//   node scripts/check-bundle-secrets.mjs [dist]

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** A PostHog key that is not the public one. Real ones are over 40 characters long. */
const PRIVATE_POSTHOG_KEY = /ph[xsar]_[A-Za-z0-9_-]{16,}/g;

function* filesIn(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) yield* filesIn(path);
    else if (entry.isFile()) yield path;
  }
}

// latin1 maps every byte to one character and back, so text in any encoding and
// binary files survive the round trip unchanged apart from the key itself.
const load = (path) => readFileSync(path, 'latin1');
const holdsKey = (text) => text.search(PRIVATE_POSTHOG_KEY) !== -1;

/** Takes the keys out. Returns the cleaned and the still dirty files, never a key. */
export function cleanBundle(directory) {
  const cleaned = [];
  const dirty = [];
  let checked = 0;
  for (const path of filesIn(directory)) {
    checked += 1;
    const text = load(path);
    if (!holdsKey(text)) continue;
    const name = relative(directory, path);
    try {
      writeFileSync(path, text.replace(PRIVATE_POSTHOG_KEY, ''), 'latin1');
    } catch {
      // Judged by the file on disk, below.
    }
    (holdsKey(load(path)) ? dirty : cleaned).push(name);
  }
  return { checked, cleaned, dirty };
}

export function main(directory = 'dist', { log = console.log, warn = console.error } = {}) {
  const { checked, cleaned, dirty } = cleanBundle(resolve(directory));
  if (checked === 0) {
    warn(`check-bundle-secrets: ${directory} holds no files, so nothing was checked.`);
    return 1;
  }
  if (cleaned.length === 0 && dirty.length === 0) {
    log(`check-bundle-secrets: ${checked} files checked, no private PostHog key.`);
    return 0;
  }
  const line = '!'.repeat(72);
  warn(line);
  warn('WARNING: a PRIVATE PostHog key was in the public files.');
  warn(`It was removed from ${cleaned.length} file(s): ${cleaned.join(', ') || 'none'}`);
  if (dirty.length) warn(`It could NOT be removed from: ${dirty.join(', ')}. Do not publish this build.`);
  else warn('The build goes on. The website works, but without PostHog.');
  warn('To do: revoke that key in PostHog (Settings, Personal API keys). Then set');
  warn('VITE_POSTHOG_KEY to the project key that starts with phc_, or delete it.');
  warn(line);
  return dirty.length ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv[2]);
}
