import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { campaignEntry, initCampaign, scenes } from '../astro-site/src/components/bremen/Campaign.js';
import { turns } from '../astro-site/src/components/bremen/conversation-turns.js';
import { levelToSlug } from '../astro-site/src/data/courseContents.js';
import { arabicHref } from '../astro-site/arabic-links.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('ordinary referrals retain the homepage, an explicit campaign wins and only recognized inputs can select a scene', () => {
  const never = () => assert.fail('Unexpected random assignment');
  for (const search of ['', '?ref=partner&utm_content=hero', '?variant=c', '?scene=constructor', '?utm_content=coffee@example.org']) {
    assert.equal(campaignEntry(search, true, never).scene, null);
  }
  for (const scene of scenes) {
    for (const key of ['scene', 'utm_content']) {
      const search = '?ref=partner&' + key + '=' + scene.id;
      assert.deepEqual(campaignEntry(search, false, never), { scene, variant: 'b' });
      assert.deepEqual(campaignEntry(search, true, () => .49), { scene, variant: 'a' });
      assert.deepEqual(campaignEntry(search, true, () => .5), { scene, variant: 'b' });
      for (const variant of ['a','b']) {
        assert.deepEqual(campaignEntry(search + '&variant=' + variant, true, never), { scene, variant });
      }
    }
  }
  assert.equal(campaignEntry('?scene=work&utm_content=cafe').scene.id, 'work');
  assert.equal(campaignEntry('?scene=unknown&utm_content=START').scene.id, 'start');
  assert.deepEqual(campaignEntry('?variant=a', false, never), { scene: scenes[0], variant: 'a' });
});

test('localized, usable links remain before enhancement, with the original exercise, actual lesson and live course price component', () => {
  const home = read('astro-site/src/pages/index.astro');
  const view = read('astro-site/src/components/bremen/Campaign.astro');
  const translations = JSON.parse(read('translations/bremen-campaign.json'));
  assert.match(home, /<Conversation>[^]*?<Campaign \/>[^]*?<AnaLine \/>/);
  assert.match(view, /data-campaign-panel hidden/);
  assert.match(view, /<a class="route" href=\{href\} data-campaign-scene=\{id\}/);
  assert.match(view, /<CoursePrice level=\{level\} amount/);
  assert.match(view, /href="\/course\/a1\.1\/l\/1" data-start-only/);
  assert.match(view, /data-auth-only data-continue-course/);
  assert.deepEqual(scenes.map(({ id, level, answer }) => [id, level, answer]), [
    ['cafe', 'a1.1', 0], ['work', 'b1.1', 1], ['start', 'a1.1', 1],
  ]);
  for (const scene of scenes) {
    assert.ok(translations[scene.title]);
    assert.equal(new Set(scene.choices).size, 2);
    for (const key of ['head','focus','caption','alt','intro','prompt','correct','wrong','why']) {
      assert.match(scene.ar[key], /\p{Script=Arabic}/u);
      assert.match(scene.en[key], /[a-z]/i);
    }
  }
  const start = scenes.find(scene => scene.id === 'start');
  assert.equal(start.question, turns[0].question);
  assert.equal(start.choices[start.answer], turns[0].answer);
});

// Exercise the real handlers and analytics gateway with only synthetic choices.
function fixture(t, search, { arabic = false, accepted = false, hash = '' } = {}) {
  const events = [];
  const elements = new Map();
  function element(selector) {
    if (!elements.has(selector)) elements.set(selector, {
      dataset: {}, listeners: {},
      querySelector: child => element(selector + ' ' + child),
      getAttribute(key) { return this[key]; },
      setAttribute(key, value) { this[key] = value; },
      removeAttribute(key) { delete this[key]; },
      addEventListener(type, handler) { this.listeners[type] = handler; },
      click() { return this.listeners.click({ preventDefault() {} }); },
      focus() { this.focused = true; },
      scrollIntoView() {},
    });
    return elements.get(selector);
  }
  function many(selector, items) {
    return items.map((dataset, i) => Object.assign(element(selector + i), { dataset }));
  }
  const options = many('opt', [{}, {}]);
  const cards = many('card', scenes.map(s => ({ campaignScene: s.id })));
  const links = many('course', scenes.map(s => ({ campaignCourse: s.id })));
  const cta = element('cta');
  const ask = element('try');
  const panel = element('[data-campaign-panel]');
  panel.hidden = true;
  const original = element('.bremen-intro');
  const language = element('.c4-language-link[hreflang]');
  language.href = arabic ? '/' : '/ar/';
  scenes.forEach(({ id, level, title }, i) => {
    const path = '/courses/' + levelToSlug(level) + '/';
    const href = path + '?goal=' + id;
    links[i].querySelector('a').href = arabic ? arabicHref(href, new Set([path])) : href;
    element('[data-campaign-scene="' + id + '"] strong').textContent = title;
  });
  const groups = {
    '[data-campaign-option]': options, '[data-campaign-scene]': cards, '[data-campaign-course]': links,
    '[data-campaign-cta]': [cta], '[data-course-link]': [cta], '[data-campaign-try]': [ask],
    '[data-copy]': many('copy', [{ copy: 'head' }]),
  };
  const root = { querySelector: element, querySelectorAll: selector => groups[selector] || [] };
  globalThis.document = { querySelector: element, documentElement: { lang: arabic ? 'ar' : 'en' } };
  globalThis.window = {
    location: { search, hash, pathname: arabic ? '/ar/' : '/' },
    localStorage: { getItem(key) { return accepted && key === 'dm_cookie_consent' ? 'accepted' : null; } },
    addEventListener() {},
    gtag: (_, event, data) => events.push([event, data]),
  };
  t.after(() => { delete globalThis.window; delete globalThis.document; });
  initCampaign(root);
  return { element, events, options, panel, original, cards, links, cta, ask, language };
}

test('wrong answers remove the recommendation, a retry succeeds, reset and back restore the right surface in Arabic', t => {
  const { element, events, options, panel, original, cards, links, cta, ask, language } = fixture(t, '?ref=partner', { arabic: true });
  assert.equal(panel.hidden, true);
  scenes.forEach((s, i) => {
    cards[i].click();
    assert.equal(original.hidden, true);
    assert.equal(panel.dataset.stage, 'question');
    assert.equal(panel.dataset.scene, s.id);
    assert.equal(element('[data-campaign-prompt]').textContent, s.ar.prompt);
    assert.equal(element('[data-campaign-art]').alt, s.ar.alt);
    assert.equal(language.href, '/?scene=' + s.id + '&variant=b');
    assert.equal(element('[data-german-prompt]').textContent, s.question);
    assert.deepEqual(options.map(o => o.querySelector('span').textContent), s.choices);
    options[1 - s.answer].click();
    assert.equal(panel.dataset.stage, 'wrong');
    for (const key of ['explain','recommendation','success']) assert.equal(element('[data-campaign-' + key + ']').hidden, true);
    assert.equal(element('[data-campaign-feedback]').textContent, s.ar.wrong);
    options[s.answer].click();
    assert.equal(panel.dataset.stage, 'correct');
    assert.equal(element('[data-campaign-feedback]').textContent, s.ar.correct);
    assert.equal(element('[data-campaign-success]').hidden, false);
    assert.equal(element('[data-campaign-recommendation]').hidden, false);
    assert.deepEqual(links.filter(l => !l.hidden), [links[i]]);
    assert.equal(cta.href, '/ar/courses/' + levelToSlug(s.level) + '/?goal=' + s.id);
    cta.click();
    ask.click();
    assert.equal(panel.dataset.stage, 'question');
    assert.equal(element('[data-campaign-feedback]').textContent, '');
    assert.ok(options.every(option => option['aria-pressed'] === 'false'));
  });
  element('[data-campaign-back]').click();
  assert.equal(panel.hidden, true);
  assert.equal(original.hidden, false);
  assert.equal(language.href, '/');
  assert.deepEqual(events, []);
});

test('explanation first can turn into an interactive question, with only safe scene and variant measurements after consent', t => {
  const { panel, options, events, ask, cta, element } = fixture(t, '?utm_content=work&variant=a&ref=not-for-analytics', { accepted: true });
  assert.equal(panel.dataset.stage, 'explain');
  assert.equal(element('[data-campaign-question]').hidden, true);
  assert.equal(cta.href, '/courses/b1-1/?goal=work');
  ask.click();
  assert.equal(element('[data-campaign-question]').hidden, false);
  options[0].click();
  options[1].click();
  cta.click();
  assert.deepEqual(events.map(([event]) => event), ['demo_started', 'demo_completed', 'course_selected']);
  for (const [, data] of events) {
    assert.equal(data.surface, 'campaign_work');
    assert.equal(data.variant, 'a');
    assert.doesNotMatch(JSON.stringify(data), /not-for-analytics|treffen|sparen/);
  }
  assert.equal(events[1][1].result, 'wrong');
});

test('a direct link to the original word-order demo still lands there', t => {
  const { panel } = fixture(t, '?scene=cafe', { hash: '#first-stop' });
  assert.equal(panel.hidden, true);
});
