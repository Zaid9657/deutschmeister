// One quiet reminder of a payment page that was opened and left, on this device
// only (src/lib/openPurchase.js), and no "Watch Intro" pill where people pay.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadJsxModule, oneRenderHooks } from './helpers/renderJsx.mjs';
import * as access from '../src/lib/checkoutAccess.js';
import * as freeTier from '../src/config/freeTier.js';
import * as uiLanguage from '../src/lib/uiLanguage.js';

const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
globalThis.window = { localStorage: globalThis.localStorage };
const lib = await import('../src/lib/openPurchase.js');
const DAY = 86400000;
beforeEach(() => store.clear());

test('a payment left open is remembered for 30 days, for this account, and holds no price and no address', () => {
  lib.rememberOpenPurchase('me', 'course_a1_1', 1000);
  assert.equal(lib.readOpenPurchase('me', 1000 + 29 * DAY), 'course_a1_1');
  assert.equal(lib.readOpenPurchase('me', 1000 + 30 * DAY), null);
  assert.equal(lib.readOpenPurchase('me', 999), null, 'a clock set back proves nothing');
  assert.equal(lib.readOpenPurchase('somebody else', 2000), null);
  assert.equal(lib.readOpenPurchase(undefined, 2000), null);
  assert.deepEqual([...store.keys()], ['dm_open_purchase']);
  assert.deepEqual(Object.keys(JSON.parse(store.get('dm_open_purchase'))).sort(), ['at', 'key', 'user']);
  lib.forgetOpenPurchase();
  assert.equal(lib.readOpenPurchase('me', 2000), null);
});

test('nobody signed in and a product off sale are not remembered', () => {
  lib.rememberOpenPurchase(null, 'course_a1_1');
  lib.rememberOpenPurchase('me', 'monthly');
  lib.rememberOpenPurchase('me', 'not-a-product');
  assert.equal(store.size, 0);
  for (const broken of ['', '{', '[]', 'null', '{"user":"me","key":"course_a1_1"}', '{"user":"me","key":"monthly","at":1}']) {
    store.set('dm_open_purchase', broken);
    assert.equal(lib.readOpenPurchase('me', 2), null, broken);
  }
});

test('an owned product is not offered again, and neither is a course to somebody with a free seat', () => {
  const offer = (over) => lib.openPurchaseOffer({ key: 'course_a1_1', purchases: [], ...over });
  assert.deepEqual(offer(), { key: 'course_a1_1', code: 'A1.1', isCourse: true, href: '/subscription?buy=course_a1_1' });
  for (const key of ['course_a1_1', 'course_a1', 'course_alle']) assert.equal(offer({ purchases: [{ product_key: key, status: 'active' }] }), null, key);
  assert.ok(offer({ purchases: [{ product_key: 'course_a1_2', status: 'active' }] }));
  assert.equal(offer({ courseSeat: true }), null);
  assert.equal(offer({ key: null }), null);
});

const followed = [];
const line = async ({ key = 'course_a1_1', purchases = [], billingVerified = true, courseSeat = false, de = false } = {}) => {
  if (key) lib.rememberOpenPurchase('me', key);
  const hooks = oneRenderHooks();
  const { default: Line } = await loadJsxModule('src/components/course/OpenPurchaseLine.jsx', {
    react: hooks.react, 'react-router-dom': { Link: 'Link' }, '../../lib/openPurchase.js': lib, '../../lib/uiLanguage.js': uiLanguage,
    '../../lib/funnelTracking.js': { trackOpenPurchaseContinued: (product) => followed.push(product) },
    '../../contexts/SubscriptionContext': { useSubscription: () => ({ purchases, billingVerified, courseSeat }) },
  });
  const tree = Line({ userId: 'me', de });
  hooks.runEffects();
  const read = (x) => Array.isArray(x) ? x.map(read).join(' ') : x?.props ? read(x.props.children) : typeof x === 'string' ? x : '';
  const find = (type, x = tree) => Array.isArray(x) ? x.map((y) => find(type, y)).find(Boolean) : !x?.props ? null : x.type === type ? x : find(type, x.props.children);
  return { tree, text: read(tree).replace(/\s+/g, ' ').trim(), link: find('Link'), remove: find('button') };
};

test('the start page says it in one line, with Continue and Remove', async () => {
  const { text, link, remove } = await line();
  assert.equal(text, 'You were about to buy the A1.1 course. Continue Remove');
  assert.equal(link.props.to, '/subscription?buy=course_a1_1');
  assert.deepEqual({ ...link.props.state }, { paymentClosed: true }, 'the payment page is not opened by itself');
  link.props.onClick();
  assert.deepEqual(followed, ['course_a1_1'], 'following the line is counted with the product key, nothing else');
  remove.props.onClick();
  assert.equal(store.size, 0);
  assert.equal((await line({ de: true })).text, 'Sie wollten den Kurs A1.1 kaufen. Weiter Entfernen');
});

test('a pack has its article in German, and the Arabic reading keeps the line it knows', async () => {
  const pack = { key: 'a1_exam_pack', de: true };
  assert.equal((await line(pack)).text, 'Sie wollten das A1 Exam Pack kaufen. Weiter Entfernen');
  globalThis.window.dmReviewLanguage = 'ar';
  try {
    const known = 'Sie wollten A1 Exam Pack kaufen.';
    assert.equal((await line(pack)).text, `${known} Weiter Entfernen`);
    assert.ok(JSON.parse(readFileSync(new URL('../translations/buying.json', import.meta.url), 'utf8'))[known], 'this line has its Arabic');
  } finally { delete globalThis.window.dmReviewLanguage; }
});

test('the line is gone, and forgotten, once the course is there; an unread account shows and forgets nothing', async () => {
  const owned = await line({ purchases: [{ product_key: 'course_a1_1', status: 'active' }] });
  assert.equal(owned.tree, null);
  assert.equal(store.size, 0);
  assert.equal((await line({ billingVerified: false })).tree, null);
  assert.equal(store.size, 1);
  store.clear();
  assert.equal((await line({ key: null })).tree, null);
});

test('"Watch Intro" never lies on a screen where somebody pays, signs in or meets a lock', async () => {
  const { introPillHidden } = await loadJsxModule('src/components/FloatingIntroButton.jsx', {
    react: oneRenderHooks().react, 'react-router-dom': {}, 'framer-motion': {}, 'lucide-react': {},
    '../lib/checkoutAccess.js': access, '../config/freeTier.js': freeTier, '../config/ownerSwitches.js': await import('../src/config/ownerSwitches.js'),
  });
  for (const path of ['/subscription', '/subscription/success', '/signup', '/login', '/reset-password', '/update-password', '/verify-email',
    '/level/a1.2', '/level/A2.1', '/reading/b1.1', '/reading/b1.1/some-text', '/listening/b2.2', '/course/a1.1', '/course/a1.2/l/3',
    '/start-deutsch-1-kurs', '/goethe-a2-kurs', '/a1-2-phase', '/a2-1-phase', '/a2-2-phase', '/telc-b1-kurs', '/modelltest/goethe-b1', '/dashboard']) {
    assert.equal(introPillHidden(path), true, path);
  }
  // Nor on the practice pages, where it lay over the text and the answer buttons (2026-12-26).
  for (const path of ['/reading/', '/reading/a1.1', '/listening/', '/listening/a1.1/3', '/podcasts/', '/level/a1.1', '/vocabulary', '/grammar/x']) assert.equal(introPillHidden(path), true, path);
  for (const path of ['/', '/profile']) assert.equal(introPillHidden(path), false, path);
});

// The free level (a1.1) has no lock.
test('every route that can show a lock is covered, so a new one cannot be forgotten', () => {
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  const button = readFileSync(new URL('../src/components/FloatingIntroButton.jsx', import.meta.url), 'utf8');
  const listed = [...button.split('SUPPRESSED_ROUTES = [')[1].split('];')[0].matchAll(/'(\/[^']+)'/g)].map((m) => m[1]);
  const covered = (path) => listed.some((r) => path === r || path.startsWith(`${r}/`)) || /^\/(level|reading|listening|course)\/:/.test(path);
  const guarded = [...app.matchAll(/<Route\s+path="([^"]+)"[\s\S]*?(?=<Route\s|<\/Routes>)/g)]
    .filter(([block]) => /LevelSubscriptionGuard|PurchaseGuard|LockedContentOverlay/.test(block) && !/level="a1\.1"/.test(block)).map((m) => m[1]);
  assert.ok(guarded.length >= 5, `found ${guarded.length} guarded routes`);
  for (const path of guarded) assert.ok(covered(path) || /admin/.test(path), path);
});
