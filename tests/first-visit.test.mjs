import test from 'node:test';
import assert from 'node:assert/strict';
import { guestFirstRun, guestResumeUntil, homeLessonEntry } from '../src/lib/lesson/firstVisit.js';
import { packRun, runKey, RUN_MAX_AGE_MS } from '../src/lib/lesson/runState.js';
import { CURRICULUM_A11 as curriculum } from '../src/data/curricula/a11.js';

const lektion = curriculum.lektionen[0];
const level = curriculum.level;
const now = 1800000000000;
const key = runKey(level, lektion.id);
const snapshot = packRun({ flow: 'guided', stageCounts: { pretest: 1 }, stageKey:'pretest', runId:'guest123', pretestRecall:true }, now);
function store(t, other = {}) {
  const values = { [key]: JSON.stringify(snapshot), ...other };
  const old = globalThis.window;
  globalThis.window = { localStorage: {
    getItem: k => values[k] ?? null, key: i => Object.keys(values)[i], get length() { return Object.keys(values).length; },
  } };
  t.after(() => { if (old) globalThis.window = old; else delete globalThis.window; });
  return values;
}

test('only a new guest entering A1.1 L1 from the conversation requests Start', () => {
  const opts = { level, lektion, search:'?from=conversation&ui=ar' };
  assert.equal(homeLessonEntry(opts), true);
  assert.equal(homeLessonEntry({ ...opts, search:'?from=conversation' }), true);
  for (const change of [{owner:'a'},{preview:true},{resumed:snapshot},{search:'?ui=ar'},{search:'?from=ad'},{level:'a1.2'},{lektion:curriculum.lektionen[1]}]) {
    assert.equal(homeLessonEntry({ ...opts, ...change }),false);
  }
});

test('the mobile hero requests a single free start without overriding an owner, resume or other lesson', () => {
  const opts = { level, lektion, search:'?ui=ar&from=hero' };
  assert.equal(homeLessonEntry(opts), true);
  assert.equal(homeLessonEntry({ ...opts, search:'?from=hero' }), true);
  for (const change of [{owner:'a'},{preview:true},{resumed:snapshot},{search:'?ui=ar'},{search:'?from=ad'},{level:'a1.2'},{lektion:curriculum.lektionen[1]},{lektion:{...lektion,pretest:null}}]) {
    assert.equal(homeLessonEntry({ ...opts, ...change }),false);
  }
});

test('same snapshot and age boundary for home and player, retaining recall', t => {
  store(t);
  const end = now + RUN_MAX_AGE_MS;
  assert.equal(guestResumeUntil(end),end);
  assert.equal(guestFirstRun(end).pretestRecall,true);
  assert.equal(guestFirstRun(end).runId,snapshot.runId);
  assert.equal(guestFirstRun(end+1),null);
  assert.equal(guestResumeUntil(end+1),0);
  assert.equal(guestResumeUntil(now - 60001),0);
});

test('never advertise an owner run or a guest run while the signed-in navigation is active', t => {
  const data = store(t, { 'sb-test-auth-token':'present', [runKey(level,lektion.id,'a')]: JSON.stringify(snapshot) });
  assert.equal(guestResumeUntil(now),0);
  delete data['sb-test-auth-token'];
  delete data[key];
  assert.equal(guestResumeUntil(now),0);
  assert.equal(guestFirstRun(now),null);
});

test('completion removes an orphaned run but retains a newer repeat', t => {
  const data = store(t, {dm_course_local:JSON.stringify({level,lektionen:{[lektion.id]:{status:'complete',completedAt:new Date(now).toISOString()}}})});
  assert.equal(guestResumeUntil(now),0);
  data[key] = JSON.stringify({...snapshot, savedAt:now+1, attempt:2});
  assert.equal(guestFirstRun(now+1).attempt,2);
});

test('broken storage, bad keys, invalid positions and recap degrade to a normal first visit', t => {
  const data=store(t);
  for (const change of [{v:2},{flow:'bogus'},{stageKey:'recap'},{stageKey:'what'},{stageKey:'practice'},{itemIndex:-1},{itemIndex:1},{stageIndex:'x'},{dueCards:[null]},{attempts:[null]},{runId:'Ich heiße Lina.'}]) {
    data[key]=JSON.stringify({...snapshot,...change});
    assert.equal(guestResumeUntil(now),0);
    assert.equal(guestFirstRun(now),null);
  }
  data[key]='{';
  assert.equal(guestResumeUntil(now),0);
  Object.defineProperty(globalThis.window,'localStorage',{get(){throw new Error('blocked');}});
  assert.equal(guestResumeUntil(now),0);
  assert.equal(guestFirstRun(now),null);
});
