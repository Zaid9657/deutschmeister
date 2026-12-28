// The payment page that was closed (site check 2026-12-25, buyer report, change 1).
//
// The pay button used to stay off for about a minute after the payment page
// opened, with no word on what to do. It now comes back after ten seconds as
// "Open payment again". These tests run the real page: the button looks for a
// purchase that has arrived before it opens anything, a purchase that has
// arrived is never sold twice, and nothing opens by itself a second time.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { arabicTranslator, leftInLatin } from './helpers/arabicUi.mjs';
import { livePage, fakeClock } from './helpers/liveHooks.mjs';
import * as access from '../src/lib/checkoutAccess.js';
import * as pricing from '../src/data/pricing.js';
import * as marketing from '../src/data/marketing.js';
import { purchaseStory } from '../src/lib/purchaseStory.js';
import { subscriptionHeadingCopy } from '../src/lib/subscriptionHeading.js';

const KEY = 'course_a1_1';
const SENTENCE = 'Did you close the payment page? You can open it again. If you have already paid, please wait: your course opens by itself.';
const none = () => null;
const own = (key) => ({ product_key: key, status: 'active' });

/** The real page on a fake clock. `server.purchases` is what the next read returns. */
async function open({ buy = KEY, state = null, lang = 'en', opened = false } = {}) {
  const clock = fakeClock();
  const server = { purchases: [], fails: false, reads: 0 };
  const seen = { purchases: [], billingVerified: true };
  const payments = []; const memory = { key: null, forgotten: 0 }; const flag = { opened };
  const target = (key) => ({ key, levels: pricing.levelsForProduct?.(key) ?? ['a1.1'], variantId: `variant-${key}`, price: 1, name: key, features: [], code: 'A1.1' });
  const subscription = () => ({
    isInFreeTrial: () => false, getTrialDaysRemaining: () => 0, hasActiveSubscription: () => false,
    hasProduct: (key) => seen.purchases.some((p) => p.product_key === key), hasLevelAccess: () => false, hasFullCourse: () => false,
    courseSeat: false, purchases: seen.purchases, subscription: null, billingVerified: seen.billingVerified, loading: false,
    verifySubscription: async () => false,
    refreshSubscription: async () => {
      server.reads += 1;
      if (server.fails) { seen.billingVerified = false; return; }
      seen.billingVerified = true; seen.purchases = [...server.purchases];
    },
  });
  const events = [];
  const page = await livePage('src/pages/SubscriptionPage.jsx', {
    'react-router-dom': { useLocation: () => ({ state }), useSearchParams: () => [new URLSearchParams(buy ? { buy } : {})] },
    'react-i18next': { useTranslation: () => ({ i18n: { language: lang } }) },
    'lucide-react': { Crown: none, Clock: none, Shield: none, Loader2: none, RefreshCw: none, AlertCircle: none },
    '../contexts/AuthContext': { useAuth: () => ({ user: { id: 'learner', email: '' } }) },
    '../contexts/SubscriptionContext': { useSubscription: subscription },
    '../config/lemonsqueezy': { LEMONSQUEEZY_CONFIG: { courses: { telc_b1_komplett: target('telc_b1_komplett') }, offerProducts: {}, levelCourses: { [KEY]: target(KEY) }, getCheckoutUrl: (variant) => `pay:${variant}` } },
    '../components/SEO': { default: none },
    '../utils/openCheckout': { openCheckout: (url) => { payments.push(url); if (buy) flag.opened = true; }, checkoutAlreadyOpened: (key) => Boolean(key) && flag.opened },
    '../lib/buyIntent': { clearBuyIntent() {} },
    '../lib/billingPortal.js': { subscriptionPortalAction: () => null },
    '../lib/checkoutAccess.js': access,
    '../lib/courseEntry.js': { courseHomeFor: () => '/course/a1.1' },
    '../config/freeTier.js': { freeLektionen: () => 1 },
    '../components/TrialReturnCard.jsx': { default: none },
    '../lib/planStatus.js': { planStatusCopy: () => ({}) },
    '../lib/subscriptionHeading.js': { subscriptionHeadingCopy },
    '../lib/funnelTracking': { markCheckoutStarted() {}, consumeCheckoutSuccess() {}, trackPricingViewed: () => events.push('viewed'), trackCheckoutReopened: (key) => events.push(`reopened ${key}`) },
    '../lib/openPurchase.js': {
      rememberOpenPurchase: (user, key) => { memory.key = key; }, readOpenPurchase: () => memory.key,
      forgetOpenPurchase: () => { memory.key = null; memory.forgotten += 1; },
    },
    '../data/pricing.js': pricing, '../data/marketing.js': marketing,
    '../lib/purchaseStory.js': { purchaseStory },
    '../lib/shopSignals.js': { courseSignal: () => {} }, '../components/A1Checkout.jsx': { default: none },
    '../data/curricula/index.js': { curriculumFor: () => null },
    '../components/CheckoutChoice.jsx': { CourseQuestions: none, CourseReviewStyle: none, CourseSummaryFrame: ({ children }) => children, SaveCourseButton: none, SavedCourseOffer: none, useCourseChoice: () => ({}) },
    '../hooks/useUiText.js': { default: () => ({ lang, say: (en, de) => lang === 'de' ? de : en }) },
    '../components/CoursePrice.jsx': { default: none, usePriceNow: () => new Date('2026-12-25') },
    '../components/ui/Button.jsx': { default: 'Button' }, '../components/CouponField.jsx': { default: none }, '../components/ReportProblemLink.jsx': { default: none },
    '../components/ui/Card.jsx': { default: 'Card' }, '../components/ui/Chip.jsx': { default: 'Chip' }, '../components/ui/Reveal.jsx': { default: 'Reveal' },
    '../components/ui/Aurora.jsx': { default: none }, '../components/ui/SectionHeading.jsx': { default: none },
  }, { globals: { ...clock.globals, window: {} } });
  page.render();
  const pass = (seconds) => clock.pass(seconds * 1000, page.settle);
  const press = async (label) => {
    const button = page.button(label);
    assert.ok(button, `no button "${label}" in: ${page.text()}`);
    assert.ok(!button.props.disabled, `"${label}" is off`);
    button.props.onClick(); page.render(); await page.settle(); await page.settle();
  };
  return { page, pass, press, server, seen, payments, memory, events };
}

test('ten seconds after the payment page opened, the button comes back with the sentence', async () => {
  const t = await open();
  assert.deepEqual(t.payments, [`pay:variant-${KEY}`], 'the chosen course opens its payment page once');
  assert.equal(t.memory.key, KEY, 'remembered while the payment is open');
  await t.pass(9);
  assert.equal(t.page.button('Open payment again'), undefined);
  assert.equal(t.page.button('Continue to payment').props.disabled, true);
  await t.pass(1.5);
  assert.ok(t.page.text().includes(SENTENCE));
  assert.ok(!t.page.button('Open payment again').props.disabled);
  assert.equal(t.page.button('Continue to payment'), undefined, 'one pay button, not two');
  assert.equal(t.payments.length, 1, 'time alone never opens a payment page');
});

test('"Open payment again" first reads the purchases, then opens the same course', async () => {
  const t = await open();
  await t.pass(11);
  const before = t.server.reads;
  await t.press('Open payment again');
  assert.equal(t.server.reads, before + 1);
  assert.deepEqual(t.payments, [`pay:variant-${KEY}`, `pay:variant-${KEY}`]);
  assert.equal(t.page.button('Continue to payment').props.disabled, true, 'the ten seconds start again');
  await t.pass(11);
  assert.ok(t.page.button('Open payment again'));
  await t.pass(120);
  assert.equal(t.payments.length, 2, 'no third payment page without a press');
  assert.deepEqual(t.events, ['viewed', `reopened ${KEY}`], 'the visit and the one press are counted, each once');
});

test('a purchase that arrived meanwhile opens the course and never a second payment', async () => {
  const t = await open();
  await t.pass(11);
  t.server.purchases = [own(KEY)];
  await t.press('Open payment again');
  assert.equal(t.payments.length, 1);
  assert.ok(t.page.text().includes('Open your course'));
  assert.equal(t.page.button('Open payment again'), undefined);
  assert.equal(t.memory.key, null, 'and the start page forgets it');
});

test('a purchase seen by the waiting page itself ends the waiting', async () => {
  const t = await open();
  t.server.purchases = [own(KEY)];
  await t.pass(4);
  assert.ok(t.page.text().includes('Open your course'));
  assert.equal(t.memory.key, null);
  await t.pass(60);
  assert.equal(t.payments.length, 1);
});

test('when the check fails, nothing is sold', async () => {
  const t = await open();
  await t.pass(10.5);
  t.server.fails = true;
  await t.press('Open payment again');
  assert.equal(t.payments.length, 1);
  assert.equal(t.memory.key, KEY, 'an unread account proves neither a purchase nor its absence');
  t.server.fails = false;
  await t.pass(30);
  assert.equal(t.payments.length, 1, 'a later good read does not open the payment page on its own');
  await t.press('Try again');
  assert.equal(t.payments.length, 1, 'reading the account again opens nothing either');
  await t.press('Open payment again');
  assert.equal(t.payments.length, 2, 'and then the button works for the learner');
});

test('"Continue" on the start page shows the course and its price, and opens nothing by itself', async () => {
  const t = await open({ state: { paymentClosed: true } });
  await t.pass(20);
  assert.deepEqual(t.payments, []);
  await t.press('Continue to payment');
  assert.equal(t.payments.length, 1);
});

test('coming back with Back or a reload offers the button at once and opens nothing', async () => {
  const t = await open({ opened: true });
  await t.pass(20);
  assert.deepEqual(t.payments, []);
  assert.ok(t.page.text().includes(SENTENCE));
  await t.press('Open payment again');
  assert.equal(t.payments.length, 1);
});

test('the list of courses offers the same way back', async () => {
  const t = await open({ buy: null });
  assert.deepEqual(t.payments, []);
  const buy = t.page.nodes((n) => n.props?.onClick && /Buy|Get/.test(t.page.text(n)))[0];
  assert.ok(buy, t.page.text().slice(0, 600));
  buy.props.onClick(); t.page.render(); await t.page.settle();
  assert.equal(t.payments.length, 1);
  await t.pass(11);
  assert.ok(t.page.text().includes(SENTENCE));
  await t.press('Open payment again');
  assert.deepEqual(t.payments, [`pay:variant-${KEY}`, `pay:variant-${KEY}`]);
});

test('the Arabic page says it in Arabic', async () => {
  const translate = arabicTranslator('/subscription');
  const t = await open();
  assert.deepEqual(leftInLatin(t.page.tree, translate), [], 'while the payment page is open');
  await t.pass(11);
  assert.deepEqual(leftInLatin(t.page.tree, translate), [], 'after ten seconds');
});

test('the German page says it in German', async () => {
  const t = await open({ lang: 'de' });
  await t.pass(11);
  assert.ok(t.page.text().includes('Haben Sie die Zahlungsseite geschlossen? Sie können sie erneut öffnen. Wenn Sie schon bezahlt haben, warten Sie bitte: Ihr Kurs öffnet sich von selbst.'));
  assert.ok(t.page.button('Zahlung erneut öffnen'));
});
