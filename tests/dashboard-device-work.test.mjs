// DASH-003: the dashboard counts the course work this device holds, as the course home does.
//
// A guest's finished Lektion (localProgress.js) and a signed-in run still in the sync outbox
// (syncOutbox.js) are the learner's own work. The course home merges and flushes them before it
// reads; the dashboard read the server alone and offered the finished Lektion again. The course
// programme's modules are used as they are (their exports, never edited here).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const map = new Map();
globalThis.window = {
  localStorage: {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  },
};

const { enqueueRun } = await import('../src/lib/course/syncOutbox.js');
const { recordLocalLesson } = await import('../src/lib/course/localProgress.js');
const { withDeviceWork, sendDeviceWork } = await import('../src/lib/deviceCourseWork.js');
const { dashboardPlan } = await import('../src/lib/dashboardPlan.js');
const { courseAccessReason, fullCourseReason } = await import('../src/lib/levelEntitlement.js');
const { curriculumFor, curriculumPath } = await import('../src/data/curricula/index.js');
const { deriveCurrent } = await import('../src/services/currentPosition.js');

const path = curriculumPath(curriculumFor('a1.1'));
const ids = (count) => new Set(path.slice(0, count).map((n) => n.id));
const lektion = (nr) => path.find((n) => n.kind === 'lektion' && n.nr === nr).id;
const owner = () => {
  const account = { purchases: [{ product_key: 'course_a1_1', status: 'active', created_at: '2026-12-02T10:00:00Z' }],
    profile: { current_level: 'a1', created_at: '2026-12-01T10:00:00Z' } };
  const cur = deriveCurrent({}, 'a1');
  return { ...account, cur, walkLevel: cur.level, lessonActivity: true, examActivity: false,
    hasLevelAccess: (l) => Boolean(courseAccessReason(account, l)), hasFullCourse: (l) => Boolean(fullCourseReason(account, l)) };
};

test('a run waiting in the outbox counts as done: the hero moves past it', () => {
  map.clear();
  enqueueRun({ userId: 'u1', level: 'A1.1', lektionId: lektion(3), createdAt: new Date().toISOString(), accuracy: 0.9 });
  const server = ids(2); // Lektion 1 and 2 landed, Lektion 3 is queued on this device
  const done = withDeviceWork(server, 'a1.1', 'u1');
  const action = dashboardPlan({ ...owner(), doneByLevel: { 'a1.1': done } });
  assert.equal(action.kind, 'checkpoint', 'Lektion 3 is not offered again');
  assert.equal(action.href, '/course/a1.1/checkpoint/1');
  // Another account's queued run is not this learner's work.
  assert.equal(withDeviceWork(server, 'a1.1', 'someone-else').has(lektion(3)), false);
});

test('a guest Lektion on this device counts after sign-in, and a failed read stays unknown', () => {
  map.clear();
  recordLocalLesson({ level: 'a1.1', lektionId: lektion(1), status: 'complete', accuracy: 0.8 });
  const done = withDeviceWork(new Set(), 'a1.1', 'u1');
  assert.equal(dashboardPlan({ ...owner(), doneByLevel: { 'a1.1': done } }).href, '/course/a1.1/l/2');
  assert.equal(withDeviceWork(null, 'a1.1', 'u1'), null, 'unknown is never "nothing done"');
});

test('sending device work never blocks or breaks the dashboard', async () => {
  map.clear();
  assert.equal(await sendDeviceWork(null, ['a1.1']), null);
});

test('the dashboard sends and counts device work before it decides, and again when back online', () => {
  const dash = readFileSync(new URL('../src/pages/DashboardPage.jsx', import.meta.url), 'utf8');
  assert.match(dash, /sendDeviceWork\(user\.id, levels\)/);
  assert.match(dash, /withDeviceWork\(/);
  assert.match(dash, /addEventListener\('online'/);
});
