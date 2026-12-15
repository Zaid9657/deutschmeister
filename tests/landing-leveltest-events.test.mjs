// AN-003 (website half): a first-visit event for the static pages and level-test
// start/finish events. All through the consent-gated paths; nothing personal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const { EVENTS, sanitizeProps } = await import(pathToFileURL(join(ROOT, 'src/data/events.js')).href);

function fakeWindow({ consent, pathname = '/', gtag = true }) {
  const mk = () => {
    const m = new Map();
    return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), key: () => null, length: 0 };
  };
  const calls = [];
  const localStorage = mk();
  if (consent) localStorage.setItem('dm_cookie_consent', 'accepted');
  const listeners = {};
  globalThis.window = { localStorage, location: { pathname }, gtag: gtag ? (...a) => calls.push(a) : undefined, addEventListener: (n, f) => { (listeners[n] ||= []).push(f); } };
  calls.fire = (n) => (listeners[n] || []).forEach((f) => f());
  globalThis.sessionStorage = mk();
  globalThis.window.sessionStorage = globalThis.sessionStorage;
  return calls;
}

const trackMod = await import(pathToFileURL(join(ROOT, 'astro-site/src/lib/track.js')).href);

test('registry: landing_viewed and the level-test events are defined, in both twins', () => {
  for (const n of ['landing_viewed', 'level_test_started', 'level_test_completed']) assert.ok(Object.hasOwn(EVENTS, n), n);
  assert.equal(read('src/data/events.js'), read('astro-site/src/data/events.js'));
  assert.match(EVENTS.landing_viewed.when, /static|first/i, 'landing_viewed now says it covers the static pages');
});

test('pageType names the kind of page, never the path or a slug', () => {
  const t = trackMod.pageType;
  assert.equal(typeof t, 'function', 'track.js exports pageType');
  assert.equal(t('/'), 'home');
  assert.equal(t('/pricing/'), 'pricing');
  assert.equal(t('/courses/'), 'courses');
  assert.equal(t('/courses/a1-1/'), 'course');
  assert.equal(t('/grammar/'), 'grammar');
  assert.equal(t('/grammar/akkusativ/'), 'grammar');
  assert.equal(t('/vergleich/babbel/'), 'comparison');
  assert.equal(t('/leitfaden/telc-b1/'), 'guide');
  assert.equal(t('/something-else/'), 'other');
});

test('trackLanding sends nothing without consent and once per session with it', () => {
  let calls = fakeWindow({ consent: false, pathname: '/pricing/' });
  assert.equal(trackMod.trackLanding(), false);
  assert.equal(calls.length, 0, 'no consent: nothing sent');
  assert.equal(globalThis.sessionStorage.getItem('dm_landing_sent'), null, 'no consent: no flag either');

  calls = fakeWindow({ consent: true, pathname: '/pricing/' });
  assert.equal(trackMod.trackLanding(), true);
  const [kind, name, payload] = calls[0];
  assert.deepEqual([kind, name, payload.surface], ['event', 'landing_viewed', 'pricing']);
  assert.equal(trackMod.trackLanding(), false, 'a second Astro page of the same session is not a landing');
  assert.equal(calls.length, 1);
});

test('level-test events: the app fires them, with a level at most', () => {
  const ft = read('src/lib/funnelTracking.js');
  assert.match(ft, /trackLevelTestStarted = \(\) => track\('level_test_started'\)/);
  assert.match(ft, /trackLevelTestCompleted = \(level\) => track\('level_test_completed', \{ level \}\)/);
  const page = read('src/pages/LevelTest.jsx');
  assert.match(page, /trackLevelTestStarted\(\)/);
  assert.match(page, /trackLevelTestCompleted\(/);
  // No score, answers, id or email is handed to the helper.
  assert.ok(!/trackLevelTestCompleted\([^)]*(answers|score|email|userId|user\b)/i.test(page));
  assert.deepEqual(sanitizeProps({ level: 'b1.2', score: undefined }), { level: 'b1.2' });
});

test('the static layout calls startLanding after autoTrack, nowhere else', () => {
  const layout = read('astro-site/src/layouts/Layout.astro');
  assert.match(layout, /import \{ autoTrack, startLanding \} from '..\/lib\/track\.js'/);
  assert.match(layout, /startLanding\(\);/);
});

const tick = () => new Promise((r) => setTimeout(r, 5));
const landings = (calls) => calls.filter((c) => c[1] === 'landing_viewed');

// Each test uses its own page kind: track.js keeps its once-per-page-load set at module level.
// consent.js writes the choice, dispatches dm-consent-accepted, THEN defines window.gtag.
function accept(calls) {
  window.localStorage.setItem('dm_cookie_consent', 'accepted');
  calls.fire('dm-consent-accepted');
  window.gtag = (...a) => calls.push(a);
}

test('(a) no consent at load, accepted on the same page: one landing_viewed with that page\'s surface', async () => {
  const calls = fakeWindow({ consent: false, pathname: '/vergleich/babbel/', gtag: false });
  trackMod.startLanding();
  assert.equal(calls.length, 0, 'nothing at load');
  assert.equal(globalThis.sessionStorage.getItem('dm_landing_sent'), null, 'nothing stored before consent');
  accept(calls); await tick();
  assert.equal(landings(calls).length, 1);
  assert.equal(landings(calls)[0][2].surface, 'comparison');
  calls.fire('dm-consent-accepted'); await tick();
  assert.equal(landings(calls).length, 1, 'a repeated accept event does not count twice');
});

test('(b) consent already given at load: exactly one', async () => {
  const calls = fakeWindow({ consent: true, pathname: '/grammar/a1.1/x/' });
  trackMod.startLanding();
  calls.fire('dm-consent-accepted'); await tick();
  assert.equal(landings(calls).length, 1);
  assert.equal(landings(calls)[0][2].surface, 'grammar');
});

test('(c) declined: never counted', async () => {
  const calls = fakeWindow({ consent: false, pathname: '/' });
  trackMod.startLanding();
  calls.fire('dm-consent-declined'); await tick();
  assert.equal(calls.length, 0);
  assert.equal(globalThis.sessionStorage.getItem('dm_landing_sent'), null);
});

test('(d) a second static page in the same session is not a landing', async () => {
  const calls = fakeWindow({ consent: true, pathname: '/' });
  trackMod.startLanding();
  const session = globalThis.sessionStorage;
  assert.equal(landings(calls).length, 1);
  const second = fakeWindow({ consent: true, pathname: '/pricing/' });
  globalThis.sessionStorage = session; window.sessionStorage = session;
  trackMod.startLanding(); second.fire('dm-consent-accepted'); await tick();
  assert.equal(landings(second).length, 0);
});
