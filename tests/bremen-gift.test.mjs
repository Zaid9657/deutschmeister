import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initGift, guides } from '../astro-site/src/components/bremen/gift.js';
import { claimBremenPrompt } from '../src/lib/bremenPrompt.js';

const source = name => readFileSync(new URL('../astro-site/src/components/bremen/' + name, import.meta.url), 'utf8');

test('both local PDFs are available and the exit and gift prompts share one budget', t => {
  for (const { pdf } of Object.values(guides)) {
    const bytes = readFileSync(new URL('../public' + pdf, import.meta.url));
    assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
    assert.match(bytes.subarray(-128).toString(), /%%EOF/);
  }
  globalThis.window = {};
  t.after(() => { delete globalThis.window; });
  assert.equal(claimBremenPrompt('gift'), false);
  for (const first of ['exit','gift']) {
    const data = new Map();
    window.sessionStorage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
    assert.equal(claimBremenPrompt(first), true);
    assert.equal(claimBremenPrompt('gift'), false);
    assert.equal(claimBremenPrompt('exit'), false);
  }
});

test('only the final success has a permanent download and can request the shared automatic prompt', () => {
  const view = source('Conversation.astro');
  assert.match(view, /i \+ 1 === turns.length && \(\s*<a data-gift-inline download/);
  assert.match(view, /<a data-gift-download download/);
  assert.match(view, /<dialog data-bremen-gift aria-labelledby="gift-title" aria-describedby="gift-description"/);
  assert.match(view, /initGift\(conversation, gift, claimBremenPrompt\)/);
  const check = source('conversation.js');
  assert.match(check, /verdict.result !== 'correct'[\s\S]*?return;[\s\S]*?if \(index \+ 1 === steps.length\) \{[^]*?offerGift\?\.\(success\);/);
  assert.equal(check.match(/offerGift\?\./g).length, 1);
  assert.doesNotMatch(view + source('gift.js'), /<input|<form|mailto:|fetch\(|\.setItem\(|\.gtag\(/);
});

function fixture(t, { lang = 'en', claimed = false, native = true } = {}) {
  const nodes = new Map();
  function node(selector) {
    if (!nodes.has(selector)) nodes.set(selector, Object.assign(new EventTarget(), {
      style: { display: 'none' }, hidden: true, querySelector: node, querySelectorAll: () => [],
      setAttribute(key, value) { this[key] = value; }, focus() { this.focused = true; },
      getBoundingClientRect: () => ({ top: 50, bottom: 200, height: 150 }), closest: () => null,
    }));
    return nodes.get(selector);
  }
  const dialog = node('dialog');
  if (native) dialog.showModal = () => { dialog.open = true; };
  dialog.close = () => { dialog.open = false; };
  const claims = [];
  globalThis.document = { documentElement: { lang }, activeElement: node('p'), querySelector: () => null };
  globalThis.window = Object.assign(new EventTarget(), { innerHeight: 650, localStorage: { length: 0 } });
  t.after(() => { delete globalThis.window; delete globalThis.document; });
  const root = { querySelector: key => key.startsWith('[data-say]') ? null : node(key) };
  const offer = initGift(root, dialog, kind => { claims.push(kind); return !claimed; });
  return { node, dialog, claims, complete: () => offer?.(node('success')) };
}

for (const lang of ['en', 'ar']) {
  test(lang + ' opens once, links to the correct guide and offers practice only after the learner requests the PDF', t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { node, dialog, claims, complete } = fixture(t, { lang });
    const link = node('[data-gift-download]');
    const practice = node('[data-gift-practice]');
    assert.equal(link.href, '/bremen/guides/phrases-' + lang + '.pdf');
    assert.equal(node('[data-gift-inline]').href, link.href);
    complete();
    t.mock.timers.tick(1000);
    assert.deepEqual(claims, []);
    t.mock.timers.tick(50);
    assert.ok(dialog.open);
    assert.ok(node('#gift-title').focused);
    assert.equal(practice.hidden, true);
    link.dispatchEvent(new Event('click'));
    assert.equal(node('[data-gift-status]').textContent, guides[lang].status);
    assert.equal(practice.hidden, false);
    practice.dispatchEvent(new Event('click'));
    assert.equal(dialog.open, false);
    complete();
    t.mock.timers.tick(2000);
    assert.deepEqual(claims, ['gift']);
  });
}

test('a busy, hidden or signed-in learner never consumes the prompt budget', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const reason of ['pointerdown','keydown','blur','hidden','auth','storage','banner','restarted']) {
    const { node, claims, complete, dialog } = fixture(t);
    complete();
    if (reason === 'hidden') document.hidden = true;
    else if (reason === 'auth') node('[data-auth-only]').style.display = '';
    else if (reason === 'storage') window.localStorage = { length: 1, key: () => 'sb-synthetic-auth-token' };
    else if (reason === 'banner') document.querySelector = () => true;
    else if (reason === 'restarted') node('success').closest = () => true;
    else window.dispatchEvent(new Event(reason));
    t.mock.timers.tick(1500);
    assert.deepEqual(claims, [], reason);
    assert.ok(!dialog.open);
  }
});

test('a used budget or unsupported dialog still leaves the manual download available', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const native of [true, false]) {
    const { node, complete, dialog } = fixture(t, { native, claimed: true });
    complete();
    t.mock.timers.tick(1500);
    assert.ok(!dialog.open);
    assert.equal(node('[data-gift-inline]').href, guides.en.pdf);
  }
});
