import test from 'node:test';
import assert from 'node:assert/strict';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { isLevelFree } from '../src/config/freeTier.js';
import * as pricing from '../src/data/pricing.js';
import { sayIn } from '../src/lib/uiLanguage.js';
import { READING_LESSON_COUNTS_BY_LEVEL } from '../src/data/marketing.js';

const locale = { useTranslation: () => ({ i18n: { language: 'en' } }) };

test('practice badges show public access, wait for verification and match A1 exam practice rights', async () => {
  let auth = { user: null };
  const sub = { purchases: [], loading: true };
  let lang = 'en';
  const { default: Chip } = await loadJsxModule('src/components/PracticeAccessChip.jsx', {
    'lucide-react': { Lock: 'lock' },
    '../hooks/useUiText.js': { default: () => ({ lang, say: sayIn(lang) }) },
    '../contexts/AuthContext': { useAuth: () => auth },
    '../contexts/SubscriptionContext': { useSubscription: () => sub },
    '../config/freeTier': { isLevelFree },
    '../data/pricing.js': pricing,
    './ui/Chip.jsx': { default: 'chip' },
  });
  const label = (level, levelAccess = false, extra = {}) => { const c = Chip({ level, levelAccess, ...extra })?.props.children; return Array.isArray(c) ? c.at(-1) : c; };
  // A closed level names the course that opens it and today's price of that course, on every practice page.
  const locked = (level) => `${level} course · ${pricing.eur(pricing.currentPrice(level))}`;
  assert.equal(label('A1.1'), 'Free');
  assert.equal(label('A1.2'), undefined);
  sub.loading = false;
  assert.equal(label('A1.2'), locked('A1.2'));
  lang = 'de'; assert.equal(label('A1.2'), `Kurs A1.2 · ${pricing.deEur(pricing.currentPrice('a1.2'))}`);
  lang = 'ar'; assert.match(label('A1.2'), /^دورة A1\.2 · €\d/);
  lang = 'en';
  auth = { user: { id: 'fixture' } };
  assert.equal(label('A1.2'), undefined);
  sub.accountVerified = true;
  sub.purchases = [{ product_key: 'a1_exam_pack', status: 'active' }];
  assert.equal(label('A1.2'), 'Included');
  assert.equal(label('a1.2'), 'Included');
  assert.equal(label('a2.1'), locked('A2.1'));
  assert.equal(label('a1.2', false, { examPractice: false }), locked('A1.2'), 'the exam pack does not open the podcasts');
  assert.equal(label('a2.1', true), 'Included');
  sub.purchases[0].status = 'refunded';
  assert.equal(label('a1.2'), locked('A1.2'));
});

test('reading summary waits for complete data, and only appears after a first completion', async () => {
  let state;
  const { default: Reading } = await loadJsxModule('src/pages/ReadingSectionPage.jsx', {
    react: { useState: () => [state.shift()], useEffect: () => {} },
    'react-router-dom': { useNavigate: () => () => {} },
    'react-i18next': locale,
    'lucide-react': {},
    '../contexts/ProgressContext': { useProgress: () => ({ isItemLearned: (_, __, id) => id === 'done' }) },
    '../contexts/SubscriptionContext': { useSubscription: () => ({ hasLevelAccess: () => false }) },
    '../components/PracticeAccessChip.jsx': {},
    '../data/content': { levels: ['a1.1', 'a1.2'], mainLevels: ['A1'], getSubLevels: () => ['a1.1', 'a1.2'] },
    '../services/readingService': {},
    '../components/SEO': {},
    '../data/seoRoutes.js': { seoProps: () => ({}) },
    '../data/marketing': { READING_LESSON_COUNTS_BY_LEVEL },
    '../components/ui/Card.jsx': {},
    '../utils/listeningHelpers.js': {},
    '../components/ui/SectionHeading.jsx': {},
    '../components/ui/Reveal.jsx': {},
    '../components/ui/Aurora.jsx': {},
    '../components/PracticeAbout.jsx': {},
  });
  const render = lessons => {
    state = [{ 'a1.1': 1, 'a1.2': 1 }, lessons];
    return JSON.stringify(Reading());
  };
  assert.doesNotMatch(render({}), /Reading progress|Total Lessons/);
  assert.doesNotMatch(render({ 'a1.1': [{ id: 'done' }], 'a1.2': [] }), /Reading progress/);
  assert.doesNotMatch(render({ 'a1.1': [{ id: 'new' }], 'a1.2': [{ id: 'next' }] }), /Reading progress/);
  assert.match(render({ 'a1.1': [{ id: 'done' }], 'a1.2': [{ id: 'next' }] }), /Reading progress.*50%/);
});
