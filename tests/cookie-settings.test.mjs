// PRIV-008 wiring: a "Cookie settings" control in both footers reopens the
// existing consent choice, and a decline removes the _ga* cookies. public/consent.js
// runs as-is under node:vm against a stubbed window/document.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

function load({ stored = null, cookies = [] } = {}) {
  const store = new Map(stored ? [['dm_cookie_consent', stored]] : []);
  const jar = new Map(cookies.map((c) => [c, '1']));
  const events = [];
  const appended = [];
  const el = () => ({ style: {}, setAttribute() {}, appendChild(c) { this.child = c; }, addEventListener() {}, set innerHTML(v) {}, parentNode: null });
  const doc = {
    readyState: 'complete',
    documentElement: { style: { setProperty() {} } },
    body: { appendChild: (n) => appended.push(n) },
    head: { appendChild() {} },
    getElementById: () => null,
    createElement: el,
    addEventListener() {},
    get cookie() { return [...jar.keys()].map((k) => `${k}=1`).join('; '); },
    set cookie(v) {
      const [pair, ...attrs] = v.split(';').map((s) => s.trim());
      const name = pair.split('=')[0];
      if (attrs.some((a) => /^expires=Thu, 01 Jan 1970/i.test(a) || /^max-age=0/i.test(a))) jar.delete(name);
      else jar.set(name, '1');
    },
  };
  const win = {
    localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) },
    addEventListener() {},
    dispatchEvent: (e) => events.push(e.type),
    location: { hostname: 'www.deutsch-meister.de' },
  };
  const ctx = { window: win, document: doc, CustomEvent: class { constructor(type) { this.type = type; } }, console };
  vm.createContext(ctx);
  vm.runInContext(read('public/consent.js'), ctx);
  return { win, jar, events, appended, store };
}

test('declining removes _ga* cookies and announces the decline (which stops PostHog)', () => {
  const { win, jar, events } = load({ stored: 'accepted', cookies: ['_ga', '_ga_RXNM5897FC', '_gid', 'dm_other'] });
  win.dmCookieConsent.decline();
  assert.deepEqual([...jar.keys()], ['dm_other'], 'only non-GA cookies remain');
  assert.ok(events.includes('dm-consent-declined'), 'dm-consent-declined drives withdrawAnalytics() (main.jsx)');
});

test('the footer control calls manage(): choice cleared, banner shown again, GA cookies gone', () => {
  const { win, jar, store, appended } = load({ stored: 'accepted', cookies: ['_ga', '_ga_X'] });
  win.dmCookieConsent.manage();
  assert.equal(store.get('dm_cookie_consent'), undefined, 'the stored choice is cleared');
  assert.equal(jar.size, 0, 'no _ga cookie while the choice is open');
  assert.equal(appended.length, 1, 'the existing banner is shown');
});

test('both footers carry a Cookie settings control wired to dmCookieConsent.manage()', () => {
  const spa = read('src/components/Footer.jsx');
  assert.match(spa, /Cookie settings/);
  assert.match(spa, /dmCookieConsent\??\.manage\(\)/);
  const layout = read('astro-site/src/layouts/Layout.astro');
  const footer = layout.slice(layout.indexOf('<footer class="c4-site-footer"'));
  assert.match(footer, /id="dm-cookie-settings"/);
  assert.match(layout, /dm-cookie-settings[\s\S]{0,200}dmCookieConsent\?\.manage\(\)/);
});
