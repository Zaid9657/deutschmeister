// The cookie bar (public/consent.js): how it looks and how much of a phone it covers. What it decides
// is pinned by tests/consent.test.mjs and tests/b4-privacy-navigation.test.mjs, which did not change.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { color, font } from '../src/data/design-tokens.js';

const source = readFileSync(new URL('../public/consent.js', import.meta.url), 'utf8');

function open({ lang = 'en', arabic = false, choice = null, height = 101 } = {}) {
  const store = new Map(choice ? [['dm_cookie_consent', choice]] : []);
  const nodes = [];
  const vars = {};
  const classes = new Set();
  const element = (tag) => ({
    tag, style: {}, children: [], on: {}, attributes: {}, offsetHeight: height,
    setAttribute(name, value) { this.attributes[name] = value; }, addEventListener(name, fn) { this.on[name] = fn; },
    appendChild(child) { this.children.push(child); child.parentNode = this; if (child.id) nodes.push(child); },
    removeChild(child) { child.parentNode = null; nodes.splice(nodes.indexOf(child), 1); },
  });
  const document = {
    readyState: 'complete', createElement: element, head: element('head'), body: element('body'),
    getElementById: (id) => nodes.find((node) => node.id === id) || null,
    documentElement: { lang, style: { setProperty: (name, value) => { vars[name] = value; } }, classList: { toggle: (name, on) => { if (on) classes.add(name); else classes.delete(name); } } },
  };
  const window = {
    localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) },
    addEventListener() {}, dispatchEvent() {}, ...(arabic ? { dmReviewLanguage: 'ar' } : {}),
  };
  vm.runInNewContext(source, { window, document, CustomEvent: class { constructor(type) { this.type = type; } } });
  const bar = document.getElementById('dm-cookie-banner');
  const keys = bar?.children[0].children[1].children;
  return { window, store, vars, classes, bar, keys, text: bar?.children[0].children[0].innerHTML, css: document.getElementById('dm-cookie-style')?.textContent };
}

test('the page keeps the bar\'s height free while it is open, and only then', () => {
  const { vars, classes, keys, css, store } = open();
  assert.equal(vars['--dm-consent-h'], '101px');
  assert.ok(classes.has('dm-cookie-open'));
  assert.match(css, /html\.dm-cookie-open body\{padding-bottom:var\(--dm-consent-h,0px\)\}/);
  keys[0].on.click();
  assert.equal(store.get('dm_cookie_consent'), 'declined');
  assert.equal(vars['--dm-consent-h'], '0px');
  assert.ok(!classes.has('dm-cookie-open'));
  assert.equal(open({ choice: 'declined' }).bar, null, 'a visitor who has decided is not asked again');
});

test('Accept and Decline are the same key: one rule for both, no style of their own, 44 px high', () => {
  const { keys, css } = open();
  assert.equal(keys.length, 2);
  for (const key of keys) {
    assert.equal(key.tag, 'button');
    assert.deepEqual(key.style, {});
    assert.equal(key.className, undefined);
  }
  assert.match(css, /#dm-cookie-banner button\{flex:1 1 0;[^}]*min-height:44px/);
  assert.doesNotMatch(css, /nth-child|first-child|last-child/);
});

test('the site\'s own colours and face, nothing else', () => {
  const { css } = open();
  const allowed = [color.siegel, color.siegelDeep, color.siegelWash, color.paper].map((hex) => hex.toUpperCase());
  for (const [hex] of css.matchAll(/#[0-9a-fA-F]{6}\b/g)) assert.ok(allowed.includes(hex.toUpperCase()), hex);
  assert.ok(css.includes(font.body.replace(/, /g, ',')), 'the face of design-tokens.js');
});

test('the same facts in three languages, in the page\'s own', () => {
  const said = { en: open(), de: open({ lang: 'de' }), ar: open({ arabic: true }) };
  assert.match(said.en.text, /They load only if you accept\./);
  assert.match(said.de.text, /Sie laden nur, wenn Sie zustimmen\./);
  assert.match(said.ar.text, /ولا تُحمَّل إلا إذا وافقت/);
  for (const { text } of Object.values(said)) {
    assert.match(text, /Google Analytics/);
    assert.match(text, /PostHog/);
    assert.match(text, /<a href="\/privacy\/">/);
  }
  assert.deepEqual([...said.en.keys].map((k) => k.textContent), ['Decline', 'Accept']);
  assert.deepEqual([...said.de.keys].map((k) => k.textContent), ['Ablehnen', 'Zustimmen']);
  assert.deepEqual([...said.ar.keys].map((k) => k.textContent), ['رفض', 'قبول']);
  assert.match(open({ lang: 'ar' }).text, /ملفات/, 'the static Arabic pages carry lang="ar"');
  assert.match(open({ lang: '' }).text, /Analytics cookies/);
});
