// The app's first language (src/lib/visitLanguage.js). A visitor who came from a German exam page
// met an English payment box, because the app knew only the language switch.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ENGLISH_GUIDES, langFromReferrer, langFromSearch, startLanguage } from '../src/lib/visitLanguage.js';
import { sayIn, uiLanguage } from '../src/lib/uiLanguage.js';
import { GUIDES } from '../astro-site/src/data/guides/index.js';

const HERE = 'https://deutsch-meister.de';
const from = (path) => `${HERE}${path}`;

test('the list of English guides is exactly the guides written in English', () => {
  assert.deepEqual([...ENGLISH_GUIDES].sort(), GUIDES.filter((g) => g.lang === 'en').map((g) => g.slug).sort());
});

test('exam pages and German guides open the app in German, every other page leaves it in English', () => {
  for (const path of ['/pruefung/', '/pruefung/goethe-a1/', '/pruefung/telc-b1']) assert.equal(langFromReferrer(from(path), HERE), 'de', path);
  for (const guide of GUIDES) {
    assert.equal(langFromReferrer(from(`/leitfaden/${guide.slug}/`), HERE), guide.lang === 'en' ? 'en' : 'de', guide.slug);
  }
  for (const path of ['/', '/pricing/', '/courses/a1-2/', '/leitfaden/', '/grammar/a1.1/']) assert.equal(langFromReferrer(from(path), HERE), null, path);
});

test('another site, a broken address and an unknown language are ignored', () => {
  assert.equal(langFromReferrer('https://example.com/pruefung/goethe-a1/', HERE), null);
  assert.equal(langFromReferrer('not an address', HERE), null);
  assert.equal(langFromReferrer('', HERE), null);
  assert.equal(langFromSearch('?lang=de'), 'de');
  for (const search of ['', '?lang=fr', '?lang=', '?lang=de&lang=en', '?lang=DE']) assert.equal(langFromSearch(search), null, search);
});

test('the switch wins, then the link, then this visit, then the page before; nothing known is English', () => {
  const referrer = from('/pruefung/goethe-a1/');
  assert.deepEqual(startLanguage({ stored: 'en', search: '?lang=de', visit: 'de', referrer, origin: HERE }), { lang: 'en', visit: null });
  assert.deepEqual(startLanguage({ search: '?lang=en', visit: 'de', referrer, origin: HERE }), { lang: 'en', visit: 'en' });
  assert.deepEqual(startLanguage({ visit: 'en', referrer, origin: HERE }), { lang: 'en', visit: 'en' });
  assert.deepEqual(startLanguage({ referrer, origin: HERE }), { lang: 'de', visit: 'de' });
  assert.deepEqual(startLanguage({ stored: 'junk', visit: 'junk' }), { lang: 'en', visit: null });
  // The Arabic layer translates from English, whatever the link says.
  assert.deepEqual(startLanguage({ search: '?lang=de', referrer, origin: HERE, arabic: true }), { lang: 'en', visit: null });
});

test('the visit language is kept for the session only and never written as the visitor\'s own choice', () => {
  const source = readFileSync(new URL('../src/utils/i18n.js', import.meta.url), 'utf8');
  assert.match(source, /VISIT_LANG_KEY/);
  assert.doesNotMatch(readFileSync(new URL('../src/lib/visitLanguage.js', import.meta.url), 'utf8'), /localStorage|setItem/);
});

test('a sentence without its own German or Arabic falls back to the English one', () => {
  assert.equal(sayIn('ar')('Hello'), 'Hello');
  assert.equal(sayIn('ar')('Hello', 'Hallo', 'مرحبًا'), 'مرحبًا');
  assert.equal(sayIn('de')('Hello', 'Hallo', 'مرحبًا'), 'Hallo');
  assert.equal(sayIn('en')('Hello', 'Hallo', 'مرحبًا'), 'Hello');
  assert.equal(uiLanguage('de-DE'), 'de');
  assert.equal(uiLanguage(undefined), 'en');
});
