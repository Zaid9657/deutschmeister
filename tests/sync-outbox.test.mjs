// A finished Lektion is never lost and never counted twice (2026-10 review, "saving and recovery").
//
// The recap used to fire three writes without awaiting them; a failed one was a console line and
// the learner was told nothing. The contract pinned here (src/lib/course/syncOutbox.js,
// src/services/lessonService.js, src/lib/course/localProgress.js):
//   - the run is stored on the device BEFORE the network is touched;
//   - each of the three writes is retried until it succeeds, and a step that succeeded is never
//     run again (a lost response must not become a second "completed run");
//   - a guest merge clears the guest store only when every write succeeded;
//   - a weaker repeat never takes a Gold away, signed in or out;
//   - explain and read-aloud rows are not completed runs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

const map = new Map();
globalThis.window = {
  localStorage: {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  },
};

const { OUTBOX_KEY, OUTBOX_MAX_AGE_DAYS, enqueueRun, flushOutbox, pendingRuns } = await import('../src/lib/course/syncOutbox.js');
const { LOCAL_KEY, mergeLocalProgress, readLocalProgress, recordLocalLesson } = await import('../src/lib/course/localProgress.js');
const { countCompletedRuns, logAttempts } = await import('../src/services/lessonService.js');

const STAMP = new Date().toISOString();
const run = (over = {}) => ({
  userId: 'u1', level: 'A1.1', lektionId: 'a1.1-l01', createdAt: STAMP, accuracy: 0.9, status: 'gold',
  attempts: [{ itemId: 'p1', stage: 'practice', pass: 'first', correct: true, errorTag: null, result: 'correct', typed: 'Hallo' }],
  ...over,
});

/** Writers that succeed or fail on cue, and count their calls. */
function writers(plan = {}) {
  const calls = { attempts: 0, progress: 0, cards: 0 };
  const outcome = (step) => {
    calls[step] += 1;
    const v = plan[step];
    if (typeof v === 'function') return v(calls[step]);
    return v === undefined ? true : v;
  };
  return {
    calls,
    deps: {
      logAttempts: async () => outcome('attempts'),
      completeLesson: async () => outcome('progress'),
      seedCards: async () => outcome('cards'),
    },
  };
}

const reset = () => map.clear();

test('the run is on the device before any write, and holds no learner text', () => {
  reset();
  const entry = enqueueRun(run());
  assert.equal(pendingRuns('u1').length, 1);
  assert.equal(entry.level, 'a1.1', 'levels are lower-cased at the boundary');
  assert.doesNotMatch(map.get(OUTBOX_KEY), /Hallo|typed/, 'only ids, stages and correctness are stored');
  assert.equal(enqueueRun(run()).key, entry.key, 'a second enqueue of the same run is a no-op');
  assert.equal(pendingRuns('u1').length, 1);
});

test('all three writes succeed → synced, and the outbox is empty', async () => {
  reset();
  enqueueRun(run());
  const { deps, calls } = writers();
  assert.deepEqual(await flushOutbox('u1', deps), { state: 'synced', failed: [] });
  assert.deepEqual(calls, { attempts: 1, progress: 1, cards: 1 });
  assert.equal(pendingRuns('u1').length, 0);
  assert.deepEqual(await flushOutbox('u1', deps), { state: 'idle', failed: [] }, 'nothing left to send');
});

test('a partial failure keeps the run with only the missing step; the retry never repeats a step that landed', async () => {
  reset();
  enqueueRun(run());
  const { deps, calls } = writers({ progress: (n) => n > 1 }); // the progress write fails once
  const first = await flushOutbox('u1', deps);
  assert.equal(first.state, 'failed');
  assert.deepEqual(first.failed[0].steps, ['progress']);
  assert.equal(pendingRuns('u1').length, 1, 'kept on this device');
  const second = await flushOutbox('u1', deps);
  assert.equal(second.state, 'synced');
  assert.deepEqual(calls, { attempts: 1, progress: 2, cards: 1 }, 'attempts and cards were written once');
});

test('a writer that throws is a failure to retry, not a crash and not a success', async () => {
  reset();
  enqueueRun(run());
  const { deps } = writers({ cards: () => { throw new Error('network'); } });
  const r = await flushOutbox('u1', deps);
  assert.deepEqual(r.failed[0].steps, ['cards']);
});

test('an entry belongs to its account and expires', async () => {
  reset();
  enqueueRun(run({ userId: 'u2' }));
  enqueueRun(run({ lektionId: 'a1.1-l02', createdAt: new Date(Date.now() - (OUTBOX_MAX_AGE_DAYS + 1) * 86400000).toISOString() }));
  const { deps, calls } = writers();
  assert.equal((await flushOutbox('u1', deps)).state, 'idle', "u1 neither sends u2's run nor an expired one");
  assert.equal(calls.attempts, 0);
  assert.equal(pendingRuns('u2').length, 1, "u2's run waits for u2");
  assert.equal((await flushOutbox(null, deps)).state, 'idle', 'signed out: nothing is sent');
});

test('two flushes at once share one pass — no step runs twice', async () => {
  reset();
  enqueueRun(run());
  const { deps, calls } = writers();
  const [a, b] = await Promise.all([flushOutbox('u1', deps), flushOutbox('u1', deps)]);
  assert.deepEqual(a, b);
  assert.deepEqual(calls, { attempts: 1, progress: 1, cards: 1 });
});

/** A Supabase stand-in for lesson_attempts: insert appends, select().eq()… filters. */
function fakeSupabase() {
  const rows = [];
  return {
    rows,
    from() {
      const q = {
        insert: async (batch) => { rows.push(...batch.map((r) => ({ ...r, created_at: r.created_at || new Date().toISOString() }))); return { error: null }; },
        select: () => q,
        eq: (col, val) => { q._f = [...(q._f || []), [col, val]]; return q; },
      };
      q.then = (resolve) => resolve({ data: rows.filter((r) => (q._f || []).every(([c, v]) => r[c] === v)), error: null });
      return q;
    },
  };
}

test('a stamped attempt batch is written once however often it is retried', async () => {
  const db = fakeSupabase();
  const opts = { level: 'a1.1', lektionId: 'a1.1-l01', createdAt: STAMP };
  const batch = [{ itemId: 'p1', stage: 'practice', correct: true }];
  assert.equal(await logAttempts('u1', opts, batch, db), true);
  assert.equal(await logAttempts('u1', opts, batch, db), true, 'the retry after a lost response reports success');
  assert.equal(db.rows.length, 1, 'and writes nothing');
  assert.equal(await countCompletedRuns('u1', { level: 'a1.1', lektionId: 'a1.1-l01' }, db), 1);
});

test('explain and read-aloud rows are not completed runs', async () => {
  const db = fakeSupabase();
  await logAttempts('u1', { level: 'a1.1', lektionId: 'a1.1-l01', createdAt: STAMP }, [{ itemId: 'p1', stage: 'practice', correct: true }], db);
  db.rows.push(
    { user_id: 'u1', level: 'a1.1', lektion_id: 'a1.1-l01', item_id: 'p2', stage: 'explain', created_at: '2026-10-06T10:00:00.000Z' },
    { user_id: 'u1', level: 'a1.1', lektion_id: 'a1.1-l01', item_id: 'l3', stage: 'readaloud', created_at: '2026-10-06T10:01:00.000Z' },
  );
  assert.equal(await countCompletedRuns('u1', { level: 'a1.1', lektionId: 'a1.1-l01' }, db), 1, 'one finished run, not three');
});

test('a guest merge with any failed write keeps the guest store; a clean merge clears it', async () => {
  map.delete(LOCAL_KEY);
  recordLocalLesson({ level: 'a1.1', lektionId: 'a1.1-l01', accuracy: 0.9, status: 'gold', attempts: [{ itemId: 'p1', stage: 'practice', correct: true }] });
  assert.equal(await mergeLocalProgress('u1', { completeLesson: async () => false, logAttempts: async () => true, seedCards: async () => true }), 0);
  assert.equal(readLocalProgress().level, 'a1.1', 'the progress row failed: nothing is thrown away');
  assert.equal(await mergeLocalProgress('u1', { completeLesson: async () => true, logAttempts: async () => false, seedCards: async () => true }), 0);
  assert.equal(readLocalProgress().level, 'a1.1', 'the attempt batch failed: nothing is thrown away');
  assert.equal(await mergeLocalProgress('u1', { completeLesson: async () => true, logAttempts: async () => true, seedCards: async () => true }), 1);
  assert.equal(readLocalProgress().level, null, 'cleared once everything landed');
});

test('a weaker repeat never takes a Gold away — on the device or in the account', () => {
  map.delete(LOCAL_KEY);
  recordLocalLesson({ level: 'a1.1', lektionId: 'a1.1-l01', accuracy: 0.9, status: 'gold' });
  recordLocalLesson({ level: 'a1.1', lektionId: 'a1.1-l01', accuracy: 0.5, status: 'complete' });
  const row = readLocalProgress().lektionen['a1.1-l01'];
  assert.deepEqual([row.status, row.accuracy, row.runs], ['gold', 0.9, 2], 'the better run is kept, the run still counted');
  const svc = read('src/services/lessonService.js');
  assert.match(svc, /const kept = betterRun\(stored, \{ status, accuracy \}\);/, 'completeLesson keeps the better run');
});

test('the recap stores the run before sending it, says where it is saved, and the course home sends what is waiting', () => {
  const player = read('src/pages/lesson/LessonPlayerPage.jsx');
  const enq = player.indexOf('enqueueRun({ userId: user.id');
  assert.ok(enq > 0 && enq < player.indexOf('flush();', enq), 'enqueue first, then flush');
  assert.doesNotMatch(player, /\blogAttempts\(|\bcompleteLesson\(|seedCardsForLektion\(/, 'no fire-and-forget write is left in the player');
  assert.match(player, /window\.addEventListener\('online', flush\)/, 'back online after a failure: sent again');
  const recap = read('src/components/lesson/RecapStage.jsx');
  assert.match(recap, /role="status"[\s\S]{0,300}t\(`sync\.\$\{sync\}`, lang\)/, 'the save state is announced in words');
  assert.match(read('src/pages/CurriculumHomePage.jsx'), /\.then\(\(\) => flushOutbox\(user\.id\)\)/, 'the course home sends waiting runs');
});

// ── Regressions found by the Codex review (2026-10-07), each reproduced before the fix ──────────

test('storage that refuses the write does not lose the run: it is still sent, and only "synced" when it was', async () => {
  reset();
  const ls = globalThis.window.localStorage;
  const realSet = ls.setItem;
  ls.setItem = () => { throw new Error('QuotaExceededError'); };
  try {
    const entry = enqueueRun(run({ createdAt: new Date().toISOString() }));
    assert.ok(entry, 'the run is accepted');
    assert.equal(pendingRuns('u1').length, 1, 'kept in memory when storage refuses it');
    const { deps, calls } = writers({ progress: (n) => n > 1 });
    assert.equal((await flushOutbox('u1', deps)).state, 'failed', 'a failed step is reported, not "saved"');
    assert.equal((await flushOutbox('u1', deps)).state, 'synced');
    assert.deepEqual(calls, { attempts: 1, progress: 2, cards: 1 }, 'every step reached the server');
  } finally {
    ls.setItem = realSet;
  }
});

test('a run finished while another flush is running is sent before its caller hears "synced"', async () => {
  reset();
  enqueueRun(run({ lektionId: 'a1.1-l01', createdAt: new Date(Date.now() - 5 * 60000).toISOString() }));
  let release;
  const gate = new Promise((r) => { release = r; });
  const sent = [];
  const deps = {
    logAttempts: async (_u, r) => { sent.push(r.lektionId); if (r.lektionId === 'a1.1-l01') await gate; return true; },
    completeLesson: async () => true,
    seedCards: async () => true,
  };
  const first = flushOutbox('u1', deps);
  enqueueRun(run({ lektionId: 'a1.1-l02', createdAt: new Date().toISOString() }));
  const second = flushOutbox('u1', deps);
  release();
  const [a, b] = await Promise.all([first, second]);
  assert.equal(a.state, 'synced');
  assert.equal(b.state, 'synced');
  assert.ok(sent.includes('a1.1-l02'), 'the second Lektion was written');
  assert.equal(pendingRuns('u1').length, 0, 'nothing left behind');
});

test('a stamped insert that committed but lost its response is not written a second time', async () => {
  const db = fakeSupabase();
  const realFrom = db.from.bind(db);
  let failOnce = true;
  db.from = (t) => {
    const q = realFrom(t);
    const insert = q.insert;
    q.insert = async (batch) => { await insert(batch); if (failOnce) { failOnce = false; return { error: { message: 'network reset after commit' } }; } return { error: null }; };
    return q;
  };
  const ok = await logAttempts('u1', { level: 'a1.1', lektionId: 'a1.1-l03', createdAt: STAMP }, [{ itemId: 'p1', stage: 'practice', correct: true }], db);
  assert.equal(ok, true, 'the committed batch is recognised');
  assert.equal(db.rows.length, 1, 'no unstamped duplicate');
  assert.equal(await countCompletedRuns('u1', { level: 'a1.1', lektionId: 'a1.1-l03' }, db), 1);
});

test('a failed read of the stored run never overwrites it — the outbox keeps the run and retries', async () => {
  const { completeLesson } = await import('../src/services/lessonService.js');
  let wrote = false;
  const client = {
    from() {
      const q = {
        select: () => q, eq: () => q,
        maybeSingle: async () => ({ data: null, error: { message: 'timeout' } }),
        upsert: async () => { wrote = true; return { error: null }; },
      };
      return q;
    },
  };
  assert.equal(await completeLesson('u1', { level: 'a1.1', lektionId: 'a1.1-l01', accuracy: 0.4, status: 'complete' }, client), false);
  assert.equal(wrote, false, 'a weaker repeat cannot replace a Gold it could not see');
});

test('listening credit needs sound that played; a passing attempt of another exam completes nothing', () => {
  const dictation = read('src/components/lesson/DictationItem.jsx');
  assert.match(dictation, /listened: heard && !readInstead/);
  assert.match(dictation, /onHeard=\{setHeard\}/);
  const listen = read('src/components/lesson/ListenSelectItem.jsx');
  assert.match(listen, /listened: heard \}\)/);
  assert.match(listen, /onHeard=\{setHeard\}/);
  const result = read('src/pages/Modelltest/ModelltestResult.jsx');
  assert.match(result, /const attemptIsThisTest = !!resolved && !!attempt && attempt\.exam_key === resolved\.key;/);
  assert.match(result, /if \(!attemptIsThisTest\) return;\s*const curriculum = curriculumForTestSlug\(examSlug\);/);
});

// ── Second Codex review (2026-10-07): code review + adversarial review, reproduced before the fix ──

test('storage that cannot even be opened is a failed write — the run stays in memory and is still sent', async () => {
  const { safeSet } = await import('../src/utils/safeStorage.js');
  const { outboxIsDurable } = await import('../src/lib/course/syncOutbox.js');
  reset();
  const realWindow = globalThis.window;
  globalThis.window = Object.defineProperty({}, 'localStorage', { get() { throw new Error('SecurityError'); } });
  try {
    assert.equal(safeSet('k', 'v'), false, 'no storage object is not a successful no-op');
    enqueueRun(run({ lektionId: 'a1.1-l05', createdAt: new Date().toISOString() }));
    assert.equal(outboxIsDurable(), false, 'the recap must not promise "kept on this device"');
    assert.equal(pendingRuns('u1').length, 1);
    const { deps, calls } = writers();
    assert.equal((await flushOutbox('u1', deps)).state, 'synced');
    assert.deepEqual(calls, { attempts: 1, progress: 1, cards: 1 });
  } finally {
    globalThis.window = realWindow;
  }
});

test('a stamped insert that failed before committing is retried with the SAME stamp — one run, never two', async () => {
  const db = fakeSupabase();
  const realFrom = db.from.bind(db);
  let failNext = true;
  db.from = (t) => {
    const q = realFrom(t);
    const insert = q.insert;
    q.insert = async (batch) => (failNext ? ((failNext = false), { error: { message: 'network down before commit' } }) : insert(batch));
    return q;
  };
  const opts = { level: 'a1.1', lektionId: 'a1.1-l04', createdAt: STAMP };
  const batch = [{ itemId: 'p1', stage: 'practice', correct: true }];
  assert.equal(await logAttempts('u1', opts, batch, db), false, 'a failure is reported, not papered over with a server timestamp');
  assert.equal(db.rows.length, 0, 'no unstamped batch');
  assert.equal(await logAttempts('u1', opts, batch, db), true, 'the outbox retry lands');
  assert.equal(await logAttempts('u1', opts, batch, db), true, 'and a replay after reload is a no-op');
  assert.equal(await countCompletedRuns('u1', { level: 'a1.1', lektionId: 'a1.1-l04' }, db), 1);
});

test('a pass whose completion write failed is completed from the saved attempt when the final test is the only open step', async () => {
  const { onlyFinalTestOpen, reconcileLevelTest } = await import('../src/lib/course/levelTestReconcile.js');
  const { CURRICULUM_A11 } = await import('../src/data/curricula/a11.js');
  const { curriculumPath, levelTestNodeId } = await import('../src/data/curricula/index.js');
  const path = curriculumPath(CURRICULUM_A11);
  const allButTest = new Set(path.filter((n) => n.kind !== 'leveltest').map((n) => n.id));
  assert.equal(onlyFinalTestOpen(path, allButTest, CURRICULUM_A11), true);
  assert.equal(onlyFinalTestOpen(path, new Set([...allButTest].slice(1)), CURRICULUM_A11), false, 'not while other steps are open');
  const completed = [];
  const deps = (attempts) => ({
    resolveModelltest: () => ({ key: 'abschlusstest_a1_1', mock: { passPercent: 60 } }),
    listAttempts: async () => attempts,
    verdictFor: (pct, pass) => (pct >= pass ? 'knapp' : 'nicht-bereit'),
    completeLevelTest: async (_u, level, node) => { completed.push([level, node]); return true; },
  });
  assert.equal(await reconcileLevelTest('u1', CURRICULUM_A11, deps([{ status: 'completed', score: 40, max_score: 100 }])), false, 'a fail completes nothing');
  assert.equal(await reconcileLevelTest('u1', CURRICULUM_A11, deps([{ status: 'started', score: 90, max_score: 100 }])), false, 'an unfinished attempt completes nothing');
  assert.equal(await reconcileLevelTest('u1', CURRICULUM_A11, deps([{ status: 'completed', score: 70, max_score: 100 }])), true);
  assert.deepEqual(completed, [['a1.1', levelTestNodeId(CURRICULUM_A11)]]);
});

// Reconnecting on the course home (2026-10-25 cross-check, LSN-15). The only 'online' listener belonged
// to the lesson player and left with it; the course home flushed once on mount, so a Lektion finished
// offline stayed queued — and the next Lektion locked — until another navigation or a reload. The
// course home's own signed-in effect is run here, its services stubbed.
test('the course home sends what is waiting when the connection comes back, and stops listening when it unmounts', async () => {
  const { default: vm } = await import('node:vm');
  const src = read('src/pages/CurriculumHomePage.jsx');
  const start = src.lastIndexOf('useEffect(() => {', src.indexOf('// Signed out: the only progress that can exist is local'));
  const end = src.indexOf('}, [user, programKey, level, curriculum, path, scope]);', start);
  assert.ok(start > 0 && end > start, 'the signed-in effect of the course home');
  // The effect's two on-demand imports load stubs here (a vm script has no module loader).
  const body = src.slice(start + 'useEffect('.length, end + 1).replace(/\bimport\(/g, '__import(');
  const listeners = new Map();
  const flushed = [];
  const loaded = [];
  const context = vm.createContext({
    user: { id: 'u1' }, level: 'a1.1', programKey: 'a11_course', path: [], curriculum: { checkpoints: [], lektionen: [] },
    window: {
      addEventListener: (type, fn) => listeners.set(type, fn),
      removeEventListener: (type, fn) => { if (listeners.get(type) === fn) listeners.delete(type); },
    },
    hasLocalProgress: () => false,
    mergeLocalProgress: async () => 0,
    flushOutbox: async (userId) => { flushed.push(userId); return { state: 'synced', failed: [] }; },
    getProgramProgress: async () => new Set(['a1.1-l01']),
    onlyFinalTestOpen: () => false,
    reconcileLevelTest: async () => false,
    levelTestNodeId: () => 'x',
    loadDashboardStats: async () => null,
    __import: async () => ({ fetchReviewCounts: async () => ({ due: 0 }), reconcileCheckpoints: async () => [] }),
    localDoneIds: () => new Set(),
    scope: 'a1.1/u1',
    setDone: (set) => loaded.push(set),
    setStats: () => {},
    setReviews: () => {},
    Promise,
    Set,
  });
  const settle = () => new Promise((r) => setTimeout(r, 10));
  const cleanup = vm.runInContext(`(${body})()`, context);
  await settle();
  assert.deepEqual(flushed, ['u1'], 'mount: one flush');
  assert.equal(loaded.length, 1, 'then the path is read');
  assert.equal(loaded[0].scope, 'a1.1/u1');
  assert.ok(loaded[0].ids.has('a1.1-l01'));
  assert.equal(typeof listeners.get('online'), 'function', 'the home listens for the connection');
  listeners.get('online')();
  await settle();
  assert.deepEqual(flushed, ['u1', 'u1'], 'back online: the waiting run is sent again');
  assert.equal(loaded.length, 2, 'and the path re-read, so the next Lektion unlocks');
  cleanup();
  assert.equal(listeners.has('online'), false, 'unmounted: no listener left behind');
});
