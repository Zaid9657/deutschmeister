import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { sayIn } from '../src/lib/uiLanguage.js';
import { grammarTopicLink } from '../src/lib/xrayTopics.js';
import { xraySource } from '../src/lib/xray.js';

const topics = JSON.parse(readFileSync(new URL('../grammar-content-cache.json', import.meta.url), 'utf8')).topics;

async function screen(lang, props = {}) {
  let cursor;
  const state = [];
  function useState(init) {
    const i = cursor++;
    if (!(i in state)) state[i] = typeof init === 'function' ? init() : init;
    return [state[i], (value) => { state[i] = value; }];
  }
  const calls = [];
  const focus = [];
  const { default: XRay } = await loadJsxModule('src/pages/SentenceXRay.jsx', {
    react: { useState, useRef: current => useState({ current })[0] },
    '../hooks/useUiText.js': { default: () => ({ lang, say: sayIn(lang) }) },
    'react-router-dom': { useSearchParams: () => [new URLSearchParams({ s: 'Das ist gut.' })] },
    'framer-motion': { motion: { div: 'div' }, AnimatePresence: 'animate' },
    'lucide-react': {},
    '../components/SEO': { default: 'SEO' },
    '../data/seoRoutes.js': { seoProps: () => ({}) },
    '../contexts/AuthContext': { useAuth: () => ({ user: null }) },
    '../utils/supabase': { getAuthHeaders: async () => ({}) },
    '../config/limits': { ANON_DAILY_LIMIT: 1 },
    '../data/marketing.js': {},
    '../data/pricing.js': {},
    '../lib/attribution': { getAttribution: () => null },
    '../lib/xray.js': { getOrCreateAnonId: () => 'anonymous-test', xraySource, XRAY_OFFER: {} },
    '../lib/xrayTopics.js': { grammarTopicLink },
    '../../grammar-content-cache.json': { topics },
    '../utils/withTimeout': { withTimeout: async (promise) => promise },
    '../components/PracticeAbout.jsx': {},
    ...Object.fromEntries(['Button', 'Card', 'Chip', 'SectionHeading', 'Reveal', 'Aurora'].map(name =>
      [`../components/ui/${name}.jsx`, { default: name }])),
  }, {
    document: { referrer: '', getElementById: id => ({ focus: () => focus.push(id), scrollIntoView() {} }) },
    fetch: async (_url, options) => {
      calls.push(JSON.parse(options.body));
      return { status: 200, ok: true, json: async () => ({
        words: [
          { text: 'Ich', role: 'subject', case: 'nominative', explanation: 'subject details' },
          { text: 'lerne', role: 'verb', grammarTopic: 'verb-conjugation', explanation: 'verb details' },
        ],
      }) };
    },
  });
  function render() {
    cursor = 0;
    const nodes = [];
    function visit(n) {
      if (Array.isArray(n)) return n.forEach(visit);
      if (!n || typeof n !== 'object') return;
      if (typeof n.type === 'function') return visit(n.type(n.props));
      nodes.push(n);
      visit(n.props.children);
    }
    visit(XRay(props));
    return {
      input: nodes.find(n => n.props.id === 'sentence-xray-input').props,
      submit: nodes.find(n => n.props['aria-describedby'] === 'xr-cost').props.onClick,
      example: nodes.find(n => n.type === 'Chip' && n.props.onClick)?.props.onClick,
      chips: nodes.filter(n => n.props['aria-controls']),
      links: nodes.filter(n => n.type === 'a').map(n => n.props),
      details: nodes.filter(n => n.type === 'p').flatMap(n => n.props.children),
    };
  }
  return { render, calls, focus };
}

test('links, examples and edits only send on submission, with the correct source and language', async () => {
  for (const mode of ['link', 'example', 'typed']) {
    const h = await screen('en');
    assert.equal(h.render().input.value, 'Das ist gut.');
    if (mode !== 'link') h.render().example();
    if (mode === 'typed') h.render().input.onChange({ target: { value: 'Ich lerne.' } });
    assert.equal(h.calls.length, 0);
    await h.render().submit();
    assert.equal(h.calls.length, 1);
    assert.equal(h.calls[0].source.entry, mode);
    assert.equal(h.calls[0].language, 'en');
  }
});

test('lesson selection stays private and each chip expands only the corresponding Arabic explanation', async () => {
  const h = await screen('ar', { lessonSentences: ['Guten Tag!', 'Ich lerne.'] });
  assert.equal(h.render().input.value, 'Guten Tag!');
  h.render().input.onChange({ target: { value: 'Ich lerne.' } });
  assert.equal(h.calls.length, 0);
  await h.render().submit();
  assert.equal(h.calls[0].sentence, 'Ich lerne.');
  assert.equal(h.calls[0].source.entry, 'typed');
  assert.equal(h.calls[0].language, 'ar');
  h.render().chips[1].props.onClick();
  assert.equal(h.focus.at(-1), 'xr-toggle-1');
  const view = h.render();
  assert.deepEqual(view.chips.map(n => n.props['aria-expanded']), [false, true]);
  assert.ok(view.details.includes('verb details'));
  assert.ok(!view.details.includes('subject details'));
  assert.equal(view.links[0].href, '/ar/grammar/a1.1/present-tense-regular/');
  assert.equal(view.links[0].target, '_blank');
  view.chips[0].props.onClick();
  assert.deepEqual(h.render().chips.map(n => n.props['aria-expanded']), [true, false]);
  h.render().chips[0].props.onClick();
  assert.ok(h.render().chips.every(n => !n.props['aria-expanded']));
  assert.equal(h.calls.length, 1);
});

test('the optional reading panel opens with useful selections across all 24 A1 lessons', async () => {
  const { default: buildLesson } = await import('../src/lib/lesson/buildLesson.js');
  const { CURRICULUM_A11: a11 } = await import('../src/data/curricula/a11.js');
  const { CURRICULUM_A12: a12 } = await import('../src/data/curricula/a12.js');
  let opened = false;
  const { default: ReadingXRay } = await loadJsxModule('src/components/lesson/ReadingXRay.jsx', {
    react: { lazy: () => 'XRay', Suspense: 'Suspense', useState: () => [opened, () => { opened = true; }] },
    '../../hooks/useUiText.js': { default: () => ({ say: sayIn('ar') }) },
    'lucide-react': {},
  });
  for (const [code, curriculum] of Object.entries({ a11, a12 })) {
    const pool = JSON.parse(readFileSync(new URL(`../src/data/lessonPools/${code}.json`, import.meta.url), 'utf8'));
    assert.equal(curriculum.lektionen.length, 12);
    for (const lektion of curriculum.lektionen) {
      const lesson = buildLesson({ curriculum, lektion, pool });
      const { text } = lesson.stages.find(s => s.kind === 'read');
      opened = false;
      const [toggle, hidden] = ReadingXRay({ text }).props.children;
      assert.equal(hidden.props.children[0], false);
      toggle.props.onClick();
      const panel = ReadingXRay({ text }).props.children[1];
      const { lessonSentences } = panel.props.children[0].props.children[0].props;
      assert.ok(lessonSentences.length > 0, lektion.id);
      for (const line of lessonSentences) {
        assert.ok(text.includes(line) && line.length <= 500, lektion.id);
        assert.match(line, /[.!?]$/);
      }
    }
  }
});
