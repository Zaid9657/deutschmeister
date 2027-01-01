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

test('the final success offers a single manual download without an automatic prompt or signup', () => {
  const view = source('Conversation.astro');
  assert.match(view, /data-success hidden>[^]*?i \+ 1 === turns.length && \(\s*<a data-gift-inline download/);
  assert.equal(view.match(/<a data-gift-inline/g).length, 1);
  assert.match(view, /initGift\(conversation\)/);
  assert.doesNotMatch(view + source('conversation.js') + source('gift.js'),
    /<dialog|showModal|claimBremenPrompt|offerGift|setTimeout|<input|<form|mailto:|fetch\(|\.setItem\(|\.gtag\(/);
});

for (const lang of ['en', 'ar']) {
  test(lang + ' keeps the localized PDF available without storage, focus changes or downloads after 1050 ms', t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const label = {};
    let clicks = 0;
    const link = {
      querySelector(key) { assert.equal(key, 'span'); return label; },
      click() { clicks++; },
    };
    const root = { querySelector(key) { assert.equal(key, '[data-gift-inline]'); return link; } };
    const focus = {};
    globalThis.document = { documentElement: { lang }, activeElement: focus };
    globalThis.window = {
      get sessionStorage() { throw new Error('Do not consume the exit prompt'); },
      get localStorage() { throw new Error('Download does not need account or consent information'); },
    };
    t.after(() => { delete globalThis.window; delete globalThis.document; });
    assert.equal(initGift(root), undefined);
    const expected = '/bremen/guides/phrases-' + lang + '.pdf';
    assert.equal(link.href, expected);
    assert.match(label.textContent, lang === 'ar' ? /نزّل.*PDF/ : /Download.*PDF/);
    t.mock.timers.tick(2000);
    assert.equal(link.href, expected);
    assert.equal(clicks, 0);
    assert.equal(document.activeElement, focus);
  });
}
