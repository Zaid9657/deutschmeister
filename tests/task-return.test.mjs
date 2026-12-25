// A writing task or the practice tests, asked for without an account: the sign-up page names it and
// returns to it (src/lib/taskReturn.js). The practice tests' overview still sends a guest there
// (components/TaskSignupDoor.jsx); a writing task opens at once and its panel leads there
// (tests/writing-guest.test.mjs).
import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { memoryStorage } from './helpers/screenText.mjs';
import * as taskReturn from '../src/lib/taskReturn.js';
import { signupTask } from '../src/lib/taskSignupCopy.js';
import { clearBuyIntent, postAuthPath, setBuyIntent } from '../src/lib/buyIntent.js';
import { setReturnPath } from '../src/lib/returnPath.js';
import { onboardingExitPath } from '../src/lib/firstRun.js';
import { EXAM_TRACKS } from '../src/data/examTracks.js';
import { writingTasksForExam } from '../src/data/writingTasks.js';
import { TRIAL_DAYS } from '../src/data/marketing.js';
import { includedAssessments } from '../src/lib/writingCopy.js';
import { openDraft, saveDraft } from '../src/lib/writingDraft.js';

const { enterTaskDoor, peekTaskReturn, clearTaskReturn, safeTaskPath, taskDoor, taskOpenLabel } = taskReturn;
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const DAY = 24 * 60 * 60 * 1000;
const TASK = writingTasksForExam('telc_b1')[0];
const TASK_PATH = `/schreiben/telc-b1?task=${encodeURIComponent(TASK.taskKey)}`;
const at = (path) => { const [pathname, query] = path.split('?'); return { pathname, search: query ? `?${query}` : '' }; };

beforeEach(() => {
  globalThis.window = { localStorage: memoryStorage(), sessionStorage: memoryStorage(), location: { search: '' } };
  globalThis.localStorage = globalThis.window.localStorage;
  globalThis.sessionStorage = globalThis.window.sessionStorage;
});

test('every writing exam and task of the registries is a task door, with the exact address', () => {
  assert.equal(taskDoor(at('/modelltest/')).path, '/modelltest');
  assert.equal(taskDoor(at('/schreiben')).path, '/schreiben');
  for (const track of EXAM_TRACKS) {
    const door = taskDoor(at(`/schreiben/${track.slug}`));
    assert.equal(door?.path, `/schreiben/${track.slug}`, track.slug);
    // Goethe B1 and DTZ have no bank of their own: their address opens the telc B1 letters and nothing else.
    const own = writingTasksForExam(track.key);
    assert.equal(own.length > 0, track.hasWriting, track.slug);
    for (const task of own.length ? own : writingTasksForExam('telc_b1')) {
      const one = taskDoor(at(`/schreiben/${track.slug}?task=${task.taskKey}`));
      assert.equal(one.task.taskKey, task.taskKey);
      assert.equal(one.path, `/schreiben/${track.slug}?task=${task.taskKey}`);
    }
  }
  assert.equal(taskDoor(at('/schreiben/goethe-b1?task=beschwerde-kurs')).path, '/schreiben/goethe-b1', 'a telc B2 task is not a B1 letter');
});

test('nothing the visitor typed is ever stored or returned', () => {
  for (const path of ['/schreiben/no-exam', '/modelltest/goethe-b1', '/dashboard', '//evil.example', '/schreiben/../admin', 'https://evil.example/schreiben']) {
    assert.equal(taskDoor(at(path)), null, path);
    assert.equal(safeTaskPath(path), null, path);
  }
  // Unknown or doubled task keys fall back to the exam's own page.
  assert.equal(taskDoor(at('/schreiben/telc-b1?task=javascript:alert(1)')).path, '/schreiben/telc-b1');
  assert.equal(taskDoor(at(`/schreiben/telc-b1?task=${TASK.taskKey}&task=x`)).path, '/schreiben/telc-b1');
  assert.equal(safeTaskPath(`${TASK_PATH}&next=//evil.example`), null);
  localStorage.setItem('dm_task_return', JSON.stringify({ path: 'https://evil.example', at: Date.now() }));
  assert.equal(peekTaskReturn(), null);
  for (const odd of [null, undefined, {}, { pathname: 5 }]) assert.equal(taskDoor(odd), null);
});

test('after the confirmation the learner returns to the task; a purchase goes first; a newer course step wins', () => {
  enterTaskDoor(at(TASK_PATH), Date.now() - 1000);
  assert.equal(postAuthPath(), TASK_PATH);
  setBuyIntent('course_a1_2');
  assert.equal(postAuthPath(), '/subscription?buy=course_a1_2');
  clearBuyIntent();
  setReturnPath('/course/a1.1/l/1');
  assert.equal(postAuthPath(), '/course/a1.1/l/1');
  enterTaskDoor(at(TASK_PATH), Date.now() + 1000);
  assert.equal(postAuthPath(), TASK_PATH);
  clearTaskReturn();
  assert.equal(postAuthPath(), '/course/a1.1/l/1');
});

test('the memory lasts three days', () => {
  const now = Date.now();
  enterTaskDoor(at('/schreiben/telc-b1'), now);
  assert.equal(peekTaskReturn(now + 3 * DAY - 1), '/schreiben/telc-b1');
  assert.equal(peekTaskReturn(now + 3 * DAY + 1), null);
});

test('the intro cards offer the task by name and lead to it, and to nothing else', () => {
  assert.equal(onboardingExitPath('return-task', { returnTo: TASK_PATH }), TASK_PATH);
  assert.equal(onboardingExitPath('return-task', { returnTo: '/admin' }), '/dashboard');
  for (const lang of ['en', 'de', 'ar']) assert.ok(taskOpenLabel(TASK_PATH, lang));
  assert.equal(taskOpenLabel('/admin', 'en'), null);
  // A letter that waits in this browser is what they come back to.
  saveDraft({ examKey: TASK.examKey, taskKey: TASK.taskKey }, 'Sehr geehrte Damen und Herren');
  assert.equal(taskOpenLabel(TASK_PATH, 'de'), 'Zurück zu Ihrem Text');
  assert.equal(taskOpenLabel('/schreiben/telc-b1', 'de'), 'Schreibaufgaben öffnen', 'another address does not claim it');
});

test('the sign-up page names the task and promises only what the account opens', () => {
  assert.equal(signupTask({ pathname: '/course/a1.1' }, 'en'), null);
  for (const lang of ['en', 'de', 'ar']) {
    const one = signupTask(at(TASK_PATH), lang);
    assert.ok(one.name.includes(TASK.title));
    assert.equal(one.path, TASK_PATH);
    assert.equal(one.letter, false);
    assert.ok(one.lead.includes(includedAssessments(lang)), lang);
    const tests = signupTask(at('/modelltest'), lang);
    assert.ok(tests.lead.includes(String(TRIAL_DAYS)) && tests.title, lang);
  }
  // Writing opens without an account since 2026-12-25: the page may not sell the account as the way in.
  assert.match(signupTask(at(TASK_PATH), 'en').lead, /^You can write without an account\. The assessment needs one\./);
  assert.doesNotMatch(signupTask(at(TASK_PATH), 'en').title, /open/);
  // It says that a text waits only when one does.
  saveDraft({ examKey: TASK.examKey, taskKey: TASK.taskKey }, 'Sehr geehrte Damen und Herren');
  for (const lang of ['en', 'de', 'ar']) {
    const waiting = signupTask(at(TASK_PATH), lang);
    assert.equal(waiting.letter, true);
    assert.ok(waiting.lead.includes(includedAssessments(lang)), lang);
    assert.ok(!JSON.stringify(waiting).includes('Damen und Herren'), 'the text itself stays out of the page');
  }
  assert.equal(openDraft({ examKey: TASK.examKey, taskKey: TASK.taskKey }), 'Sehr geehrte Damen und Herren', 'reading the sign-up page takes nothing away');
  // The letter's own exam is named, not the one that borrows it.
  assert.match(signupTask(at(`/schreiben/goethe-b1?task=${TASK.taskKey}`), 'de').name, /telc Deutsch B1$/);
  // The mock tests need their course: the page must not say that the account opens them.
  assert.match(signupTask(at('/modelltest'), 'en').lead, /Each test opens with the course of its level/);
});

async function door({ user = null, loading = false, path }) {
  const calls = [];
  const effects = [];
  const { default: TaskSignupDoor } = await loadJsxModule('src/components/TaskSignupDoor.jsx', {
    react: { useEffect: (fn) => effects.push(fn), useRef: (current) => ({ current }) },
    'react-router-dom': { useLocation: () => at(path), useNavigate: () => (to, options) => calls.push([to, options]) },
    '../contexts/AuthContext': { useAuth: () => ({ user, loading }) },
    '../lib/buyIntent.js': { clearBuyIntent }, '../lib/taskReturn.js': taskReturn,
  });
  const out = TaskSignupDoor({ children: 'ROUTES' });
  if (typeof out?.type === 'function') { out.type(out.props); effects.forEach((fn) => fn()); }
  return { out, calls };
}

test('the door sends only a visitor without a session, only to the practice tests, and drops an older purchase', async () => {
  setBuyIntent('course_a1_2');
  const guest = await door({ path: '/modelltest' });
  assert.equal(guest.calls[0][0], '/signup');
  assert.equal(guest.calls[0][1].replace, true);
  assert.equal(guest.calls[0][1].state.from.pathname, '/modelltest');
  assert.equal(postAuthPath(), '/modelltest', 'the older purchase took the place of the task');
  assert.equal((await door({ path: '/modelltest', user: { id: 1 } })).out, 'ROUTES');
  assert.equal((await door({ path: '/modelltest', loading: true })).out, 'ROUTES');
  assert.equal((await door({ path: '/dashboard' })).out, 'ROUTES');
  // A writing task opens for a guest: nobody is sent away from it, and nothing is remembered for them.
  clearTaskReturn();
  for (const path of [TASK_PATH, '/schreiben', '/schreiben/goethe-b1']) {
    const writer = await door({ path });
    assert.equal(writer.out, 'ROUTES', path);
    assert.deepEqual(writer.calls, []);
  }
  assert.equal(peekTaskReturn(), null);
});

test('the door stands before the routes, and the guards behind it are the old ones', () => {
  const app = read('src/App.jsx');
  assert.match(app, /<TaskSignupDoor>\s*<Routes/);
  for (const guard of ['ProtectedRoute', 'SubscriptionGuard']) assert.match(read(`src/components/${guard}.jsx`), /to="\/login"[^>]*state=\{\{ from: location \}\}/, guard);
  // "Log in" stays on the sign-up page and carries the task.
  assert.match(read('src/pages/SignupPage.jsx'), /state=\{loginState\}/);
});
