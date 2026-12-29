import test from 'node:test';
import assert from 'node:assert/strict';
import { livePage } from './helpers/liveHooks.mjs';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { productKeyForLevel } from '../src/data/pricing.js';
import { PRO_DAILY_LIMIT, PRO_SPEAKING_SESSIONS_PER_MONTH, PRO_WRITING_EVALUATIONS_PER_MONTH } from '../src/data/marketing.js';

const lesson = { kind: 'lektion', state: 'current', href: '/course/a1.1/l/2' };
async function target(items, overrides = {}) {
  const location = { pathname: '/course/a1.1', search: '?ui=ar', state: { openPurchasedLesson: 'a1.1' }, ...overrides };
  const page = await livePage('src/components/course/PurchaseEntry.jsx', {
    'react-router-dom': { Navigate: 'Navigate', useLocation: () => location },
  }, { props: { level: 'a1.1', language: 'ar', items } });
  return page.render().tree?.props;
}

test('a receipt uses the first current lesson or a real open resume, retaining the Arabic edition', async () => {
  assert.equal((await target([lesson])).to, lesson.href + '?ui=ar');
  const prior = { ...lesson, state: 'open', resume: true, href: '/course/a1.1/l/1' };
  assert.equal((await target([prior, lesson])).to, prior.href + '?ui=ar');
  assert.equal((await target([{ ...prior, state: 'locked' }, lesson])).to, lesson.href + '?ui=ar');
  assert.equal((await target([{ ...lesson, kind: 'checkpoint' }])).to, '/course/a1.1?ui=ar');
  assert.equal((await target([lesson])).replace, true);
});

test('a normal visit, another room, a section or tab never auto-starts', async () => {
  for (const override of [{ state: null }, { state: { openPurchasedLesson: 'a1.2' } }, { hash: '#review' }, { search: '?tab=review' }]) {
    assert.equal(await target([lesson], override), undefined);
  }
});

test('allowances use the plan limits in each edition', async () => {
  for (const lang of ['en', 'de', 'ar']) {
    const page = await livePage('src/components/course/PracticeAllowance.jsx', {}, { props: { lang } });
    page.render();
    assert.equal(page.tree.props.dir, lang === 'ar' ? 'rtl' : 'ltr');
    assert.deepEqual(page.nodes(n => n.type === 'strong').map(n => Number(page.text(n))),
      [PRO_SPEAKING_SESSIONS_PER_MONTH, PRO_WRITING_EVALUATIONS_PER_MONTH, PRO_DAILY_LIMIT]);
  }
});
async function confirmation({ owner, verified = true, seat = false, age = 0, lang = 'ar', key = productKeyForLevel('a1.1') } = {}) {
  const purchases = [{ product_key: key, status: 'active', created_at: new Date(Date.now() - age).toISOString() }];
  if (owner) purchases.push({ product_key: owner, status: 'active' });
  const globals = { document: { documentElement: { lang } }, window: { dmReviewLanguage: lang } };
  const page = await livePage('src/pages/SubscriptionSuccessPage.jsx', {
    '../lib/uiLanguage.js': await loadJsxModule('src/lib/uiLanguage.js', {}, globals),
    'react-router-dom': { useNavigate: () => () => {} },
    '../contexts/SubscriptionContext': { useSubscription: () => ({
      purchases, hasLevelAccess: () => true, hasFullCourse: level => level === 'a1.1', hasActiveSubscription: () => false,
      refreshSubscription: async () => {}, accountVerified: verified, billingVerified: verified, courseSeat: seat,
    }) },
    '../lib/confetti.js': { default: () => {} },
    '../lib/funnelTracking': { consumeCheckoutSuccess() {} },
    '../lib/openPurchase.js': { forgetOpenPurchase() {} },
    '../utils/safeStorage': { safeGetJSON: () => ({ plan: key }), safeRemove() {} },
  }, { globals });
  return page.render();
}

test('only verified fresh single-course purchases offer direct entry', async () => {
  const state = async opts => (await confirmation(opts)).nodes(n => n.type === 'Button')[0]?.props.state;
  for (const lang of ['ar', 'en', 'de']) assert.equal((await state({ lang }))?.openPurchasedLesson, 'a1.1');
  for (const opts of [{ verified: false }, { seat: true }, { age: 86400000 }]) assert.equal(await state(opts), undefined);
});
