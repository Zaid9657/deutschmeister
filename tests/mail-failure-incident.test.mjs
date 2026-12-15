// OPS-004: a mail batch the provider refuses AFTER the recipients were claimed is recorded in the
// existing incident ledger (agent_incidents), without changing who is mailed. The helper is tested
// behaviourally with a fake database; the four jobs' call sites are pinned at source level (their
// send paths need a whole recipient selection to run, which the existing suites do not stub).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { recordMailFailure, mailFailureKey, MAIL_FAILURE_CHECK_ID } from '../netlify/functions/_shared/mailFailure.mjs';
import { OWNER_AGENTS, SEVERITIES } from '../netlify/functions/_shared/sentinelLib.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const NOW = new Date('2026-12-10T08:00:03Z');

function fakeDb({ writeError = null, throws = false } = {}) {
  const rows = [];
  return {
    rows,
    from(table) {
      assert.equal(table, 'agent_incidents', 'the only table touched');
      return {
        upsert(row, opts) {
          if (throws) throw new Error('db exploded');
          assert.deepEqual(opts, { onConflict: 'key', ignoreDuplicates: true });
          if (writeError) return Promise.resolve({ error: { message: writeError } });
          if (!rows.some((r) => r.key === row.key)) rows.push(row);
          return Promise.resolve({ error: null });
        },
      };
    },
  };
}

test('a refused batch writes one incident row in the existing schema, keyed per job, kind and day', async () => {
  const db = fakeDb();
  const err = new Error('Resend batch 403: {"message":"domain not verified"}\nsecond line must not appear');
  assert.equal(await recordMailFailure(db, { job: 'trial-lifecycle', kind: 'trial_day3', claimed: 40, error: err, now: NOW }), true);
  const [r] = db.rows;
  assert.equal(r.key, 'mail-failed:trial-lifecycle:trial_day3:2026-12-10');
  assert.equal(r.check_id, MAIL_FAILURE_CHECK_ID);
  assert.ok(OWNER_AGENTS.includes(r.owner_agent), 'owner passes the table CHECK');
  assert.ok(SEVERITIES.includes(r.severity), 'severity passes the table CHECK');
  assert.equal(r.detail.claimed, 40);
  assert.match(r.detail.reason, /^Resend batch 403/);
  assert.doesNotMatch(JSON.stringify(r), /second line/);
  assert.equal(r.notified_at, undefined, 'the job mails nobody');
  // the same batch again the same day does not add a row; another day does
  await recordMailFailure(db, { job: 'trial-lifecycle', kind: 'trial_day3', claimed: 40, error: err, now: NOW });
  assert.equal(db.rows.length, 1);
  await recordMailFailure(db, { job: 'trial-lifecycle', kind: 'trial_day3', claimed: 40, error: err, now: new Date(NOW.getTime() + 86400000) });
  assert.equal(db.rows.length, 2);
});

test('recording never throws and never blocks the job: a failing or missing database is only logged', async () => {
  assert.equal(await recordMailFailure(fakeDb({ writeError: 'relation does not exist' }), { job: 'j', kind: 'k', claimed: 1, error: 'x' }), false);
  assert.equal(await recordMailFailure(fakeDb({ throws: true }), { job: 'j', kind: 'k', claimed: 1, error: 'x' }), false);
  assert.equal(await recordMailFailure(null, { job: 'j', kind: 'k', claimed: 1, error: 'x' }), false);
  assert.equal(mailFailureKey('a', 'b', NOW), 'mail-failed:a:b:2026-12-10');
});

test('each mail job records a refused batch right after its claim, and releases nothing', () => {
  for (const job of ['trial-lifecycle', 'activation-lifecycle', 'course-reminder', 'confirmation-nudge']) {
    const src = readFileSync(join(ROOT, `netlify/functions/${job}.mjs`), 'utf8');
    assert.match(src, /from '\.\/_shared\/mailFailure\.mjs'/, job);
    assert.match(src, /batch failed:[^\n]*\n\s*await recordMailFailure\(supabase, \{ job: '/, `${job}: recorded in the catch that follows the claim`);
    assert.doesNotMatch(src, /lifecycle_emails'\)\s*\.delete\(/, `${job}: the claim is never released (who is mailed is unchanged)`);
  }
});
