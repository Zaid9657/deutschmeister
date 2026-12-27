import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { sayIn } from '../src/lib/uiLanguage.js';

const ui = lang => ({ default: () => ({ lang, say: sayIn(lang) }) });

test('every skill has a localised heading and an Astro library return path, only real pickers get links', async () => {
  const pickers = { vocabulary: '/vocabulary', reading: '/reading/', listening: '/listening/', podcasts: '/podcasts/' };
  for (const lang of ['ar', 'de', 'en']) {
    const { default: Intro } = await loadJsxModule('src/components/LibraryIntro.jsx', {
      'lucide-react': {}, 'react-router-dom': { Link: 'router-link' },
      '../hooks/useUiText.js': ui(lang), './ui/Button.jsx': { default: 'button' },
    });
    for (const skill of [...Object.keys(pickers), 'video', 'sentences', 'grammar']) {
      const section = Intro({ skill, level: skill === 'video' ? null : 'A1.1', lead: 'test' });
      const nodes = [];
      JSON.stringify(section, (k, v) => { if (v?.type) nodes.push(v); return v; });
      assert.equal(nodes.find(n => n.type === 'a').props.href, lang === 'ar' ? '/ar/#free-library' : '/#free-library');
      assert.equal(nodes.find(n => n.type === 'router-link')?.props.to, pickers[skill]);
      assert.equal(nodes.filter(n => n.type === 'h1').length, 1);
      if (lang === 'ar') assert.match(JSON.stringify(nodes.find(n => n.type === 'h1')), /[ء-ي]/u);
      const art = nodes.find(n => n.props.style?.backgroundImage).props.style.backgroundImage;
      assert.ok(existsSync(new URL('../public' + art.slice(4, -1), import.meta.url)), art);
      assert.ok(!nodes.some(n => n.type === 'button'), 'no guessed progress');
    }
  }
});

test('podcast failures offer a retry, then show a playable episode and its duration before the channel link', async () => {
  const state = [];
  let i, effects, failed = true;
  const query = {
    select() { return this; }, eq() { return this; },
    order() { return failed ? Promise.reject(new Error('offline')) : Promise.resolve({ data: [{ id: 'fixture', title_en: 'Fictional episode', duration_seconds: 92 }] }); },
  };
  const { default: Tab } = await loadJsxModule('src/components/level/PodcastsTab.jsx', {
    react: {
      useState(initial) {
        const slot = i++;
        if (!(slot in state)) state[slot] = initial;
        return [state[slot], next => { state[slot] = typeof next === 'function' ? next(state[slot]) : next; }];
      },
      useEffect(fn, deps) { effects.push({ fn, deps }); },
    },
    'react-router-dom': { useSearchParams: () => [new URLSearchParams()] },
    '../../utils/supabase': { supabase: { from: () => query } },
    '../../config/ownerSwitches.js': { shownPodcasts: items => items },
    '../../hooks/useUiText.js': ui('ar'), '../../lib/podcastDifficulty.js': {},
    '../../utils/withTimeout.js': { withTimeout: p => p },
    '../../data/navigation': { YOUTUBE_CHANNEL_URL: 'https://example.invalid/channel' },
    'lucide-react': {}, '../ui/Card.jsx': { default: 'card' }, '../ui/Chip.jsx': {},
    '../ui/Reveal.jsx': {}, '../DataState.jsx': { default: 'load-state' },
  });
  const render = () => { i = 0; effects = []; return Tab({ subLevel: 'A1.1' }); };
  assert.ok(render().props.loading);
  effects[0].fn();
  await new Promise(resolve => setImmediate(resolve));
  const error = render();
  assert.equal(error.type, 'load-state');
  assert.equal(error.props.error, true);
  const previous = effects[0].deps;
  failed = false;
  error.props.onRetry();
  render();
  assert.notDeepEqual(effects[0].deps, previous);
  effects[0].fn();
  await new Promise(resolve => setImmediate(resolve));
  const output = JSON.stringify(render());
  assert.match(output, /تشغيل.*1:32.*Fictional episode.*example.invalid\/channel/);
});
