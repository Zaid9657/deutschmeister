// telc B1: the plan /telc-b1-kurs is a retired product. Buyers keep it; everybody else reads that it
// cannot be booked and what there is instead, never a price or a checkout for it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { elements, words } from './helpers/screenText.mjs';
import * as pricing from '../src/data/pricing.js';
import { EXAM_TRACKS } from '../src/data/examTracks.js';
import { levelToSlug } from '../src/data/courseContents.js';
import { courseContentsLine } from '../src/lib/examDoorCopy.js';
import { sayIn } from '../src/lib/uiLanguage.js';
import { examFeedbackOffer } from '../src/lib/examFeedbackOffer.js';

const KEY = 'telc_b1_komplett';
const location = { pathname: '/telc-b1-kurs' };

async function guard({ user = { id: 'u1' }, owned = false, loading = false, accountVerified = true, productKey = KEY }) {
  const { default: PurchaseGuard } = await loadJsxModule('src/components/PurchaseGuard.jsx', {
    react: { useEffect: () => {} }, 'react-router-dom': { Navigate: 'Navigate', useLocation: () => location },
    '../contexts/AuthContext': { useAuth: () => ({ user, loading }) },
    '../contexts/SubscriptionContext': { useSubscription: () => ({ hasProduct: (key) => owned && key === productKey, loading: false, accountVerified }) },
    'react-i18next': { useTranslation: () => ({ t: (k) => k }) }, '../lib/funnelTracking': { trackPaywallShown: () => {} },
    '../data/pricing.js': pricing, './CourseAccessRetry.jsx': { default: 'CourseAccessRetry' }, './RetiredPlanNotice.jsx': { default: 'RetiredPlanNotice' },
  });
  return PurchaseGuard({ productKey, children: 'THE PLAN' });
}

test('who bought the plan opens it, exactly as before', async () => {
  assert.equal(await guard({ owned: true }), 'THE PLAN');
});

test('who did not buy it reads the notice; an account that could not be read is never told so', async () => {
  assert.equal(pricing.isProductOnSale(KEY), false);
  assert.equal((await guard({})).type, 'RetiredPlanNotice');
  assert.equal((await guard({ user: null })).type, 'RetiredPlanNotice');
  assert.equal((await guard({ accountVerified: false })).type, 'CourseAccessRetry');
  assert.notEqual(await guard({}), 'THE PLAN');
});

test('a product that is on sale keeps the old way: log in, then the buying page', async () => {
  const productKey = pricing.OFFER_PRODUCTS.a1_exam_pack.key;
  const guest = await guard({ user: null, productKey });
  assert.deepEqual([guest.type, guest.props.to, guest.props.state.from], ['Navigate', '/login', location]);
  assert.equal((await guard({ productKey })).props.to, '/subscription');
});

async function notice(lang, user) {
  const { default: Notice } = await loadJsxModule('src/components/RetiredPlanNotice.jsx', {
    'react-router-dom': { useLocation: () => location }, '../contexts/AuthContext': { useAuth: () => ({ user }) },
    '../data/examTracks.js': { EXAM_TRACKS }, '../data/pricing.js': pricing, '../data/courseContents.js': { levelToSlug },
    '../lib/examDoorCopy.js': { courseContentsLine }, '../hooks/useUiText.js': { default: () => ({ lang, say: sayIn(lang) }) },
    './CoursePrice.jsx': { default: 'CoursePrice' }, './ui/Button.jsx': { default: 'Button' }, './ui/Card.jsx': { default: 'Card' },
  });
  return Notice({});
}

test('the notice says "not bookable" and offers the two courses and the practice', async () => {
  for (const [lang, said] of [['en', /can no longer be booked/], ['de', /nicht mehr buchbar/], ['ar', /لم تعد متاحة للحجز/]]) {
    const all = elements(await notice(lang, null));
    assert.match(words(all.find((e) => e.type === 'h1')), said);
    assert.deepEqual(all.filter((e) => e.type === 'CoursePrice').map((e) => e.props.level), ['b1.1', 'b1.2']);
    const hrefs = all.map((e) => e.props.href).filter(Boolean);
    assert.deepEqual(hrefs, ['/courses/b1-1/', '/courses/b1-2/', '/modelltest/telc-b1', '/schreiben/telc-b1', all.map((e) => e.props.href).find((h) => h?.startsWith('/leitfaden/')), '/pruefung/telc-b1/']);
    assert.ok(!all.some((e) => /telc-b1-komplett|buy=/.test(`${e.props.href || ''}${e.props.to || ''}`)), 'no door to the retired product');
    const login = all.find((e) => e.type === 'Button' && e.props.to === '/login');
    assert.equal(login.props.state.from, location, 'a buyer who logs in comes back to the plan');
  }
  assert.ok(!elements(await notice('en', { id: 'u1' })).some((e) => e.props.to === '/login'));
});

test('the exam feedback offers the course, not the retired plan', () => {
  assert.equal(examFeedbackOffer({ examKey: 'telc_b1', hasPaidAccess: () => false, hasProduct: () => false }).href, '/courses/b1-2/');
});
