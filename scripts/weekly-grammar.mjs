// The network and build run without write access. Only the separate publish job
// can push, using the exact candidate from the successful build.
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const cache = 'grammar-content-cache.json';
const generated = [
  cache, 'public/llms.txt', 'public/llms-full.txt', 'src/data/lessonPools/a11.json',
  'src/data/lessonPools/a12.json', 'src/data/courseWords.js', 'netlify/functions/_shared/ruleCards.mjs',
];
const json = (file) => JSON.parse(readFileSync(file, 'utf8'));
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }).replace(/\n$/, '');
const run = (script, ...args) => execFileSync(process.execPath, ['scripts/' + script, ...args], { stdio: 'inherit' });

export function classify(previous, next, replay = false) {
  const { dumpedAt: oldDate, ...oldContent } = previous;
  const { dumpedAt: date, ...content } = next;
  // The actual time of the export is useful for same-day release verification.
  // It must never turn a routine freshness check into a content deployment.
  delete oldContent.exportedAt;
  delete content.exportedAt;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < oldDate) throw new Error('Invalid snapshot date');
  const topics = new Set();
  for (const table of ['topics', 'rules', 'examples', 'exercises']) {
    const rows = content[table];
    if (!Array.isArray(rows) || !rows.length) throw new Error('Missing published ' + table);
    const fields = Object.keys(oldContent[table][0]).sort();
    const seen = new Set();
    for (const row of rows) {
      // Do not leak newly added internal columns into a public Git repository.
      if (!isDeepStrictEqual(Object.keys(row).sort(), fields)) throw new Error('Review schema change in ' + table);
      if (!row.id || seen.has(row.id)) throw new Error('Invalid or duplicate ID in ' + table);
      seen.add(row.id);
      if (table === 'topics') {
        if (row.is_published !== true) throw new Error('Unpublished topic');
        topics.add(row.id);
      } else if (!topics.has(row.topic_id)) throw new Error('Orphan row in ' + table);
    }
  }
  if (!isDeepStrictEqual(oldContent, content)) return 'content';
  if (replay) {
    if (!next.exportedAt?.startsWith(date + 'T') || !Number.isFinite(Date.parse(next.exportedAt)) ||
        (previous.exportedAt && next.exportedAt <= previous.exportedAt))
      throw new Error('Redeploy requires a fresh export');
    return 'replay';
  }
  return date === oldDate ? 'current' : 'date';
}

const manualReplay = () => process.env.GITHUB_EVENT_NAME === 'workflow_dispatch' && process.env.REPUBLISH === 'true';

async function prepare() {
  if (git('status', '--porcelain', '--untracked-files=no')) throw new Error('Expected a clean checkout');
  const { supabaseUrl, supabaseAnonKey } = await import('../src/utils/supabase.js');
  const tmp = mkdtempSync(join(tmpdir(), 'grammar-'));
  const out = join(tmp, 'published.json');
  const previous = json(cache);
  let snapshot;
  try {
    execFileSync(process.execPath, ['scripts/dump-grammar-cache.mjs', out, '--verify-counts'], {
      env: { SUPABASE_URL: supabaseUrl, SUPABASE_ANON_KEY: supabaseAnonKey }, stdio: 'inherit',
    });
    snapshot = json(out);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  const kind = classify(previous, snapshot, manualReplay());
  if (kind === 'content' || kind === 'replay') {
    writeFileSync(cache, JSON.stringify(snapshot));
    run('build-llms.mjs');
    for (const level of ['a1.1', 'a1.2']) run('build-lesson-pool.mjs', level);
  } else if (kind === 'date') {
    // Preserve object key order when the REST API serializes the same rows differently.
    writeFileSync(cache, JSON.stringify({ ...previous, dumpedAt: snapshot.dumpedAt, exportedAt: snapshot.exportedAt }));
  }
  for (const level of ['a1.1', 'a1.2']) run('validate-curriculum.mjs', level);
  git('add', '--', ...generated);
  if (git('diff', '--name-only')) throw new Error('Unexpected edits outside the generated files');
  const tree = git('write-tree');
  if (kind !== 'current') {
    const patch = git('diff', '--cached', '--binary', '--full-index', '--no-color');
    writeFileSync(join(process.env.RUNNER_TEMP, 'weekly.patch'), patch + '\n');
  }
  appendFileSync(process.env.GITHUB_OUTPUT, 'kind=' + kind + '\ntree=' + tree + '\n');
  console.log('Grammar export:', kind, snapshot.dumpedAt);
}

export function publish(dir, kind, expectedTree, base) {
  if (!['date', 'content', 'replay'].includes(kind) || git('rev-parse', 'HEAD') !== base)
    throw new Error('Invalid candidate or base revision');
  git('apply', '--index', '--whitespace=nowarn', join(dir, 'weekly.patch'));
  const paths = git('diff', '--cached', '--name-only').split('\n');
  if (!paths.includes(cache) || paths.some((path) => !generated.includes(path)) ||
      git('diff', '--cached', '--summary') || git('write-tree') !== expectedTree)
    throw new Error('Unexpected files or mismatch with the tested tree');
  const previous = JSON.parse(git('show', 'HEAD:' + cache));
  if (classify(previous, json(cache), manualReplay()) !== kind || (kind === 'date' && paths.length !== 1))
    throw new Error('Unexpected refresh type');
  const subject = kind === 'date' ? 'Verify weekly grammar freshness [skip netlify]' : 'Refresh verified weekly grammar';
  git('-c', 'user.name=github-actions[bot]', '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com', 'commit', '-m', subject);
  if (git('rev-parse', 'HEAD^{tree}') !== expectedTree || git('ls-remote', 'origin', 'refs/heads/main').split('\t')[0] !== base)
    throw new Error('The tested revision changed. Run the workflow again on main.');
  // A concurrent main update is rejected by a normal, non-forced push.
  git('push', 'origin', 'HEAD:refs/heads/main');
  console.log(subject, git('rev-parse', 'HEAD'));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === 'prepare') await prepare();
  else if (process.argv[2] === 'publish' && process.env.GITHUB_REF === 'refs/heads/main')
    publish(process.env.RUNNER_TEMP, process.env.REFRESH_KIND, process.env.TESTED_TREE, process.env.GITHUB_SHA);
  else throw new Error('Expected prepare or a verified main release');
}
