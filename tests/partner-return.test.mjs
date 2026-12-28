import test from 'node:test';
import assert from 'node:assert/strict';
import { livePage } from './helpers/liveHooks.mjs';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { STATES, startPage } from './helpers/startPage.mjs';
import { sayIn } from '../src/lib/uiLanguage.js';
import { OFFER_PRODUCTS, SELLABLE_LEVELS, courseForLevel, eur, deEur } from '../src/data/pricing.js';
import { scenes } from '../astro-site/src/components/bremen/Campaign.js';

const ui = lang => ({ default: () => ({ lang, say: sayIn(lang) }) });
const inLanguage = lang => ({ '../../hooks/useUiText.js': ui(lang) });
const origin = 'http://localhost:4321';

test('a break brings back the last accessible question, without changing the saved course action', async () => {
  const learner = STATES['buyer of A1.1, lesson 2'];
  const warmup = page => page.nodes(n => n.props?.['data-practice-return']);
  const page = await startPage({ ...learner, stats: { streak: 0 } }, 'ar');
  assert.equal(warmup(page)[0].props['data-practice-return'], 1);
  assert.match(page.text(warmup(page)[0]), /الدرس 1/);
  assert.equal(page.nodes(n => n.props?.['data-dashboard-action'])[0].props.to, '/course/a1.1/l/2');
  assert.equal(page.nodes(n => n.props?.id === 'practice').length, 1);
  assert.equal(page.nodes(n => n.props?.lang === 'de' && page.text(n) === 'Hallo, ich ___ Lina.').length, 1);
  for (const state of [{ ...learner, stats: { streak: 1 } }, { ...learner, stats: { streak: 0, incomplete: true } },
    { ...learner, done: null, stats: { streak: 0 } }, { ...STATES['review due, one card'], stats: { streak: 0 } }]) {
    assert.equal(warmup(await startPage(state, 'en')).length, 0);
  }
});

async function friend(lang, navigator, search = '?scene=work&ref=private&email=hidden') {
  const page = await livePage('src/components/dashboard/FriendExercise.jsx', inLanguage(lang), {
    globals: { window: { location: { origin, search } }, navigator },
  });
  return page.render();
}

test('share or copy exactly the free public scene, only after an action and without account data', async () => {
  const sent = [];
  const page = await friend('ar', { clipboard: { writeText: value => sent.push(value) }, share: ({ url }) => sent.push(url) });
  const field = () => page.nodes(n => n.props?.readOnly)[0].props;
  assert.equal(field().value, origin + '/ar/?scene=work&ref=friend');
  assert.equal(sent.length, 0);
  for (const { id, art, question } of scenes) {
    page.nodes(n => n.props?.type === 'radio' && n.props.value === id)[0].props.onChange();
    page.render();
    assert.equal(page.nodes(n => n.type === 'img')[0].props.src, '/bremen/journey/' + art + '.webp');
    assert.equal(page.text(page.nodes(n => n.type === 'figcaption')[0]), question);
    const url = origin + '/ar/?scene=' + id + '&ref=friend';
    assert.equal(field().value, url);
    assert.equal(page.text(page.nodes(n => n.props?.role === 'status')[0]), '');
    await page.button('انسخ الرابط').props.onClick();
    page.render();
    assert.equal(sent.pop(), url);
    assert.match(page.text(), /نسخت الرابط/);
    await page.button('شارك').props.onClick();
    page.render();
    assert.equal(sent.pop(), url);
  }
});

test('clipboard denial leaves a selectable link, unknown scenes fall back, cancellation is quiet', async () => {
  const page = await friend('en', {}, '?scene=unknown&code=secret');
  assert.equal(page.button('Share'), undefined);
  assert.equal(page.nodes(n => n.props?.readOnly)[0].props.value, origin + '/?scene=cafe&ref=friend');
  await page.button('Copy link').props.onClick();
  page.render();
  assert.match(page.text(), /Select and copy/);
  assert.equal(page.button('Copy link').props.disabled, false);
  const cancelled = await friend('de', { share: async () => { throw { name: 'AbortError' }; } });
  await cancelled.button('Teilen').props.onClick();
  cancelled.render();
  assert.equal(cancelled.text(cancelled.nodes(n => n.props?.role === 'status')[0]), '');
});

const pack = OFFER_PRODUCTS.a1_exam_pack;
async function exam({ level = 'a1.2', complete = true, variantId = 'synthetic', owner, lang = 'en', accountVerified = true, active = true } = {}) {
  const page = await livePage('src/components/dashboard/ExamInterest.jsx', {
    ...inLanguage(lang),
    '../../contexts/SubscriptionContext': { useSubscription: () => ({
      purchases: owner ? [{ product_key: owner, status: 'active' }] : [], hasFullCourse: () => active, accountVerified,
    }) },
    '../../config/lemonsqueezy.js': { LEMONSQUEEZY_CONFIG: { offerProducts: { [pack.key]: { variantId } } } },
  }, { props: { level, complete } });
  return page.render();
}

test('only a verified A1.2 graduate with an available unowned pack can request details', async () => {
  for (const state of [{ level: 'a1.1' }, { level: 'b1.2' }, { complete: false }, { variantId: '' }, { accountVerified: false },
    { active: false }, { owner: pack.key }, { owner: 'a1_complete' }, { owner: 'all_access' }]) {
    assert.equal((await exam(state)).text(), '');
  }
  for (const lang of ['en', 'ar', 'de']) {
    const page = await exam({ lang });
    const links = () => page.nodes(n => n.props?.href);
    const toggle = open => {
      page.nodes(n => n.type === 'details')[0].props.onToggle({ currentTarget: { open } });
      page.render();
    };
    assert.equal(links().length, 0);
    assert.ok(!page.text().includes(String(pack.price)));
    toggle(true);
    assert.equal(links().length, 1);
    assert.equal(links()[0].props.href, (lang === 'ar' ? '/ar' : '') + '/courses/' + pack.slug + '/');
    assert.ok(page.text().includes((lang === 'de' ? deEur : eur)(pack.price)));
    assert.ok(page.text().includes(String(pack.proDays)));
    toggle(false);
    assert.equal(links().length, 0);
  }
});

async function receipt(key, lang, stale = false) {
  const purchases = [{ product_key: key, status: 'active', created_at: new Date(Date.now() - (stale ? 3600000 : 0)).toISOString() }];
  const globals = { document: { documentElement: { lang } }, window: { dmReviewLanguage: lang } };
  const page = await livePage('src/pages/SubscriptionSuccessPage.jsx', {
    '../lib/uiLanguage.js': await loadJsxModule('src/lib/uiLanguage.js', {}, globals),
    'react-router-dom': { useNavigate: () => () => {} },
    '../contexts/SubscriptionContext': { useSubscription: () => ({
      purchases, hasLevelAccess: () => true, hasActiveSubscription: () => false, refreshSubscription: async () => {},
    }) },
    '../lib/confetti.js': { default: () => {} },
    '../lib/funnelTracking': { consumeCheckoutSuccess() {} },
    '../lib/openPurchase.js': { forgetOpenPurchase() {} },
    '../utils/safeStorage': { safeGetJSON: () => ({ plan: key }), safeRemove() {} },
  }, { globals });
  return page.render();
}

test('the verified order opens the actual level or independent exam plan in one step', async () => {
  const button = page => page.nodes(n => n.type === 'Button' && n.props.to)[0];
  for (const level of SELLABLE_LEVELS) {
    const page = await receipt(courseForLevel(level).key, 'ar');
    const target = level.startsWith('a1.') ? '/course/' + level + '?ui=ar' : '/course/edition?level=' + level + '&ui=ar';
    assert.equal(button(page).props.to, target);
    assert.equal(page.text(button(page)), 'افتح ' + level.toUpperCase());
  }
  const older = await receipt(courseForLevel('a1.2').key, 'de', true);
  assert.equal(button(older).props.to, '/course/a1.2');
  assert.equal(older.text(button(older)), 'A1.2 öffnen');
  assert.doesNotMatch(older.text(), /Payment confirmed/);
  assert.equal(button(await receipt(pack.key, 'en')).props.to, pack.home);
});
