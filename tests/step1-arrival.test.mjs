// A reader of an Arabic guide on step1germany.com arrives on the Arabic version of our page
// (astro-site/src/components/Step1Arrival.astro, 2026-12-26).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const component = read('astro-site/src/components/Step1Arrival.astro');
const layout = read('astro-site/src/layouts/Layout.astro');
const script = /<script is:inline>([\s\S]*?)<\/script>/.exec(component)[1];

const PHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const label = (content = 's1g_articles_ar', source = 'step1germany') => `?utm_source=${source}&utm_medium=article_practice&utm_campaign=ar-german-levels-a1-c1&utm_content=${content}`;

/** One page load. Storage can only be read here, and there is no cookie: writing either would throw. */
function arrive(path, search, { stored = {}, userAgent = PHONE, blocked = false, hash = '' } = {}) {
  const world = { to: null, timers: [], root: { style: {} } };
  vm.runInNewContext(script, {
    URLSearchParams,
    location: { pathname: path, search, hash, replace: (address) => { assert.equal(world.to, null, 'one switch'); world.to = address; } },
    navigator: { userAgent },
    localStorage: { getItem: (key) => { if (blocked) throw new Error('storage blocked'); return stored[key] ?? null; } },
    document: { documentElement: world.root },
    setTimeout: (fn, ms) => world.timers.push({ fn, ms }),
  });
  return world;
}

test('every kind of Arabic link of the sister site opens the Arabic version, with all its labels', () => {
  for (const content of ['s1g_articles_ar', 's1g_home_ar', 's1g_other_ar', 's1g_paths_ar', 's1g_pathway_ar']) {
    assert.equal(arrive('/', label(content)).to, '/ar/' + label(content), content);
  }
  assert.equal(arrive('/pruefung/dtz/', label()).to, '/ar/pruefung/dtz/' + label());
  assert.equal(arrive('/courses/', label(), { hash: '#all' }).to, '/ar/courses/' + label() + '#all');
});

test('it happens once: the Arabic page never switches, and no page without the Arabic label does', () => {
  const { to } = arrive('/', label());
  const second = new URL(to, 'https://deutsch-meister.de');
  assert.equal(arrive(second.pathname, second.search).to, null);
  for (const search of ['', label('s1g_articles_en'), label('s1g_articles_de'), label('s1g_articles_tr'), label('s1g_articles_ar', 'google'),
    label('s1g_articles_ar', 'step1germany2'), '?utm_source=step1germany', '?utm_source=step1germany&utm_campaign=ar-plan-b1-b2', '?ref=step1germany&utm_content=s1g_articles_ar', '?utm_source=step1germany&utm_content=ar']) {
    assert.equal(arrive('/', search).to, null, search);
  }
});

test('a language the visitor chose on our site wins, and nothing is written', () => {
  // dm_ui: the switch to and from Arabic. dm_lang: the English and German switch of the app, which
  // choosing Arabic also sets.
  assert.equal(arrive('/', label(), { stored: { dm_ui: 'original' } }).to, null);
  assert.equal(arrive('/', label(), { stored: { dm_ui: 'original', dm_lang: 'de' } }).to, null);
  assert.equal(arrive('/', label(), { stored: { dm_lang: 'en' } }).to, null);
  assert.equal(arrive('/', label(), { stored: { dm_ui: 'ar', dm_lang: 'en' } }).to, '/ar/' + label());
  assert.equal(arrive('/', label(), { blocked: true }).to, '/ar/' + label());
  assert.doesNotMatch(script, /setItem|removeItem|cookie|sessionStorage|fetch|sendBeacon/);
  assert.deepEqual([...script.matchAll(/getItem\('([^']+)'\)/g)].map((m) => m[1]), ['dm_ui', 'dm_lang']);
  assert.match(read('astro-site/arabic-entry.js'), /localStorage\.setItem\('dm_ui',lang === 'ar' \? 'ar' : 'original'\)/);
  assert.match(read('src/utils/i18n.js'), /LANG_STORAGE_KEY = 'dm_lang'/);
});

test('search engines stay where the link leads; a phone called Cubot is a phone', () => {
  for (const userAgent of [
    'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    'Mozilla/5.0 (compatible; Google-InspectionTool/1.0;)', 'GoogleOther', 'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
    'Mozilla/5.0 (compatible; YandexBot/3.0)', 'Mozilla/5.0 (compatible; Baiduspider/2.0)', 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2)', 'Mozilla/5.0 (Applebot/0.1)', 'Mozilla/5.0 (compatible; Yahoo! Slurp)',
  ]) assert.equal(arrive('/', label(), { userAgent }).to, null, userAgent);
  assert.ok(arrive('/', label(), { userAgent: 'Mozilla/5.0 (Linux; Android 13; CUBOT NOTE 50) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36' }).to);
});

test('nothing of the English page is drawn on the way, and it comes back if the Arabic one does not answer', () => {
  const { root, timers } = arrive('/', label());
  assert.equal(root.style.visibility, 'hidden');
  assert.equal(timers.length, 1);
  assert.ok(timers[0].ms <= 3000);
  timers[0].fn();
  assert.equal(root.style.visibility, '');
  assert.deepEqual(arrive('/', '').root.style, {});
  assert.deepEqual(arrive('/', label('s1g_articles_en')).root.style, {});
  // In <head>, before the attribution script, the title and every style sheet; not on the 404 page,
  // which answers for addresses that have no Arabic version.
  const at = layout.indexOf('<Step1Arrival />');
  assert.ok(at > layout.indexOf('<meta charset') && at < layout.indexOf('/attribution.js" defer') && at < layout.indexOf('<title>'));
  assert.match(component, /const switches = !\/\^\\\/\(\?:404\|ar\\\/\)\/\.test\(Astro\.url\.pathname\);/);
  assert.match(component, /\{switches && <script is:inline>/);
});

test('the visitor source is recorded on the Arabic page as it was on the English one', () => {
  const storage = new Map();
  const land = (address, referrer) => {
    const url = new URL(address, 'https://deutsch-meister.de');
    const window = { location: { search: url.search, pathname: url.pathname }, localStorage: { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v) } };
    vm.runInNewContext(read('public/attribution.js'), { window, document: { referrer }, URL, URLSearchParams, JSON, Date, console });
  };
  // The English page is left before its deferred scripts run: the referrer of the Arabic page is our own address.
  land(arrive('/', label()).to, 'https://deutsch-meister.de/' + label());
  const { first, last } = JSON.parse(storage.get('dm_attribution'));
  for (const touch of [first, last]) {
    assert.deepEqual([touch.source, touch.medium, touch.campaign, touch.content, touch.landing],
      ['step1germany', 'article_practice', 'ar-german-levels-a1-c1', 's1g_articles_ar', '/ar/']);
  }
  // The tap back to English carries no label and changes nothing in the record.
  land('/', 'https://deutsch-meister.de/ar/');
  assert.deepEqual(JSON.parse(storage.get('dm_attribution')).first, first);
});
