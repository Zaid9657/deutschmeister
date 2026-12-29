import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { load } from 'js-yaml';
import { classify } from '../scripts/weekly-grammar.mjs';

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const example = () => ({
  dumpedAt: '2026-12-21',
  topics: [{ id: 'public', is_published: true, title_en: 'Past' }],
  rules: [{ id: 'r', topic_id: 'public' }],
  examples: [{ id: 'e', topic_id: 'public' }],
  exercises: [{ id: 'x', topic_id: 'public' }],
});

test('the Berlin schedule calls the full read-only CI before any publish permission', () => {
  const flow = load(read('.github/workflows/weekly-grammar.yml'));
  const ci = load(read('.github/workflows/ci.yml'));
  assert.deepEqual(flow.on.schedule, [{ cron: '17 5 * * 1', timezone: 'Europe/Berlin' }]);
  assert.equal(flow.on.workflow_dispatch.inputs.publish.default, false);
  assert.equal(flow.permissions.contents, 'read');
  assert.equal(ci.permissions.contents, 'read');
  assert.equal(flow.jobs.verify.uses, './.github/workflows/ci.yml');
  assert.equal(flow.jobs.verify.with.refresh_grammar, true);
  assert.equal(flow.jobs.publish.permissions.contents, 'write');
  assert.equal(flow.jobs.publish.needs, 'verify');
  assert.match(flow.jobs.publish.if, /needs.verify.result == 'success'/);
  assert.match(flow.jobs.publish.if, /'schedule' \|\| \(github.event_name == 'workflow_dispatch' && inputs.publish\)/);
  assert.match(flow.jobs.publish.if, /outputs.kind == 'content'.*outputs.kind == 'date'/);
  const steps = ci.jobs.build.steps;
  const before = steps.findIndex((step) => step.id === 'grammar');
  const tests = steps.findIndex((step) => step.run?.includes('# skipped 0'));
  const saved = steps.findIndex((step) => step.id === 'candidate');
  assert.ok(before > 0 && before < tests && tests < saved && saved === steps.length - 1);
  assert.match(steps.slice(tests, saved).map((step) => step.run).join(' '), /git write-tree/);
});

test('freshness is independent of row key order and real text changes', () => {
  const old = example();
  const next = example();
  next.topics = [{ title_en: 'Past', is_published: true, id: 'public' }];
  assert.equal(classify(old, next), 'current');
  next.dumpedAt = '2026-12-28';
  assert.equal(classify(old, next), 'date');
  next.topics[0].title_en = 'Simple past';
  assert.equal(classify(old, next), 'content');
});

test('reject old, unpublished, incomplete, duplicate, orphaned or newly private data', () => {
  for (const change of [
    (s) => { s.dumpedAt = '2026-12-20'; },
    (s) => { s.topics[0].is_published = false; },
    (s) => { s.exercises = []; },
    (s) => { s.rules.push(s.rules[0]); },
    (s) => { s.rules[0].topic_id = 'missing'; },
    (s) => { s.examples[0].internal = true; },
  ]) {
    const next = example();
    change(next);
    assert.throws(() => classify(example(), next));
  }
});

// Run the actual publisher against a disposable, file-only Git remote.
function localCandidate(t, kind, extraFile = false) {
  const dir = mkdtempSync(join(tmpdir(), 'weekly-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const env = {
    PATH: process.env.PATH, HOME: dir, GIT_CONFIG_NOSYSTEM: '1', GIT_ALLOW_PROTOCOL: 'file',
    RUNNER_TEMP: dir, GITHUB_REF: 'refs/heads/main', REFRESH_KIND: kind,
  };
  const git = (...args) => execFileSync('git', args, { cwd: dir, env, encoding: 'utf8' }).trim();
  const write = (file, value) => writeFileSync(join(dir, file), value);
  const cache = 'grammar-content-cache.json';
  git('init', '-q', '-b', 'main');
  git('config', 'user.email', 'verify@example.invalid');
  git('config', 'user.name', 'Test');
  git('init', '--bare', '-q', '-b', 'main', 'remote.git');
  git('remote', 'add', 'origin', './remote.git');
  const data = example();
  write(cache, JSON.stringify(data));
  write('other.txt', 'original');
  git('add', cache, 'other.txt');
  git('commit', '-qm', 'previous');
  git('push', '-q', 'origin', 'main');
  env.GITHUB_SHA = git('rev-parse', 'HEAD');
  data.dumpedAt = '2026-12-28';
  if (kind === 'content') data.topics[0].title_en = 'New';
  write(cache, JSON.stringify(data));
  if (extraFile) write('other.txt', 'unexpected');
  git('add', cache, 'other.txt');
  env.TESTED_TREE = git('write-tree');
  write('weekly.patch', git('diff', '--cached', '--binary', '--full-index') + '\n');
  git('restore', '--staged', '--worktree', cache, 'other.txt');
  const run = () => spawnSync(process.execPath, [
    fileURLToPath(new URL('../scripts/weekly-grammar.mjs', import.meta.url)), 'publish',
  ], { cwd: dir, env, encoding: 'utf8' });
  const remote = (format) => git('--git-dir=remote.git', 'log', '-1', '--format=' + format);
  return { run, git, remote, env };
}

test('date-only updates skip Netlify while content releases pin the approved snapshot', (t) => {
  for (const kind of ['date', 'content']) {
    const { run, remote, env } = localCandidate(t, kind);
    const result = run();
    assert.equal(result.status, 0, result.stderr);
    assert.equal(remote('%T'), env.TESTED_TREE);
    if (kind === 'date') assert.match(remote('%s'), /\[skip netlify\]/);
    else {
      const command = read('netlify.toml').split("command = '''")[1].split("'''")[0];
      assert.ok(command.includes('= "' + remote('%s') + '"'));
      assert.match(command, /export GRAMMAR_CONTENT_CACHE="\$PWD\/grammar-content-cache.json"/);
      assert.match(command, /export GRAMMAR_CONTENT_CACHE_REQUIRED=true/);
    }
  }
});

test('no push if the tested tree, refresh type, branch or allowed file set differs', (t) => {
  for (const reason of ['tree', 'type', 'branch', 'extra']) {
    const { run, remote, env } = localCandidate(t, 'content', reason === 'extra');
    if (reason === 'tree') env.TESTED_TREE = env.GITHUB_SHA;
    if (reason === 'type') env.REFRESH_KIND = 'date';
    if (reason === 'branch') env.GITHUB_REF = 'refs/heads/feature';
    assert.notEqual(run().status, 0);
    assert.equal(remote('%H'), env.GITHUB_SHA);
  }
});

test('a concurrent update to main survives a stale weekly release', (t) => {
  const { run, git, remote, env } = localCandidate(t, 'content');
  git('commit', '-q', '--allow-empty', '-m', 'concurrent release');
  git('push', '-q', 'origin', 'main');
  git('checkout', '-q', '--detach', env.GITHUB_SHA);
  const result = run();
  assert.match(result.stderr, /tested revision changed/);
  assert.equal(remote('%s'), 'concurrent release');
});
