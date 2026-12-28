import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { memoryStorage } from './helpers/screenText.mjs';
import * as pricing from '../src/data/pricing.js';
import { installPartnerReferral, approvedProgram } from '../src/lib/partnerReferral.js';
import { launchHint } from '../astro-site/src/lib/launchHint.js';

const end = Date.parse(pricing.LAUNCH_ENDS_AT);
const after = end + 1000;
const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const affiliate = 'SyntheticA';
const code = 'SYNTHETIC-DEAL';
const key = 'course_a1_1';
const consent = 'dm_cookie_consent';
const referralConsent = 'dm_partner_consent_v1';
const stored = 'dm_ls_a11_partner_v1';
const params = 'checkout[discount_code]';
const ledger = 'checkout[custom][coupon]';

function launch({ search = '?aff=' + affiliate, permission = 'accepted', referral = 'accepted', storage = memoryStorage() } = {}) {
  const page = Object.assign(new EventTarget(), {
    location: { search }, localStorage: storage, setTimeout: () => 1, clearTimeout() {},
  });
  if (permission) storage.setItem(consent, permission);
  if (referral) storage.setItem(referralConsent, referral);
  page.location.href = 'https://example.test/ar/' + search + '#sample';
  page.history = { state: { screen: 'first' }, replaceState(state, title, href) {
    assert.equal(state, this.state);
    page.location = new URL(href);
  } };
  vm.runInNewContext(read('public/partner-entry.js'), { window: page, URLSearchParams, URL });
  installPartnerReferral(page, 'SyntheticA,SyntheticB', code);
  return page;
}

function checkout(page, time) {
  const runtime = { ...pricing, URLSearchParams, Date, env: {},
    dmPartner: { quote: (level, at = time, coupon) => page.dmPartner?.quote(level, at, coupon) } };
  const entry = read('src/config/lemonsqueezy.js')
    .replace(/^import .*;\r?\n/gm, '').replace('export const', 'const').replaceAll('import.meta.env', 'env');
  const app = vm.runInNewContext(entry + '\nLEMONSQUEEZY_CONFIG;', runtime);
  const astro = read('astro-site/src/components/CourseCheckout.astro').match(/function checkoutUrl\([\s\S]*?\n {2}\}/)[0];
  const direct = vm.runInNewContext(astro + '\ncheckoutUrl;', {
    ...runtime, launchDiscountCode: level => pricing.launchDiscountCode(level, time),
  });
  return {
    astroUrl: (product = key) => new URL(direct('test-variant', '', 'test-user', product)),
    spaUrl: (coupon, product = key) => new URL(app.getCheckoutUrl('test-variant', '', 'test-user', coupon, product, time)),
    astro: (product = key) => new URL(direct('test-variant', '', 'test-user', product)).searchParams,
    spa: (coupon, product = key) => new URL(app.getCheckoutUrl('test-variant', '', 'test-user', coupon, product, time)).searchParams,
  };
}

test('no configuration or malformed provider configuration means no program', () => {
  for (const [ids, deal] of [[undefined,code],['',code],[affiliate,''],['a,,b',code],['a?b',code],[affiliate,'x&aff=other'],[affiliate,pricing.LAUNCH_CODES.a11],[affiliate,pricing.LAUNCH_CODES.a11Referral]]) {
    assert.equal(approvedProgram(ids, deal), null);
  }
  const blocked = Object.assign(new EventTarget(), { setTimeout() {}, clearTimeout() {}, location: {} });
  Object.defineProperty(blocked, 'localStorage', { get() { throw new Error('blocked'); } });
  installPartnerReferral(blocked, affiliate, code);
  assert.equal(blocked.dmPartner.quote('a1.1'), null);
});

test('labels, arbitrary affiliate codes and duplicate parameters grant neither a discount nor a referral', () => {
  for (const search of ['?ref=partner&utm_source=partner&coupon=' + code, '?aff_ref=' + affiliate,
    '?aff=synthetica', '?aff=other', '?aff=' + affiliate + '&aff=other', '?aff=constructor']) {
    const page = launch({ search });
    assert.equal(page.localStorage.getItem(stored), null);
    assert.equal(page.dmPartner.quote('a1.1', after), null);
    assert.equal(page.dmPartner.priceLine('a1.1', after), '');
    const { astro, spa } = checkout(page, after);
    for (const p of [astro(), spa()]) {
      assert.equal(p.has('aff'), false);
      assert.equal(p.has(params), false);
    }
  }
});

test('explicit consent and withdrawal gate capture, checkout and browser persistence', () => {
  for (const permission of [null, 'declined']) {
    const page = launch({ permission });
    const data = page.localStorage;
    assert.equal(data.getItem(stored), null);
    assert.equal(page.dmPartner.quote('a1.1', after), null);
    page.dispatchEvent(new Event('dm-consent-declined'));
    page.dispatchEvent(new Event('dm-consent-accepted'));
    assert.equal(data.getItem(stored), null, 'event cannot override the consent flag');
    data.setItem(consent, 'accepted');
    page.dispatchEvent(new Event('dm-consent-accepted'));
    if (permission === 'declined') {
      assert.equal(page.dmPartner.quote('a1.1', after), null, 'a rejected link must not be replayed');
      continue;
    }
    assert.deepEqual(Object.keys(JSON.parse(data.getItem(stored))).sort(), ['aff', 'at']);
    assert.equal(launch({ storage: data, search: '?buy=course_a1_1' }).dmPartner.quote('a1.1', after).affiliate, affiliate);
    data.setItem(consent, 'declined');
    page.dispatchEvent(new Event('dm-consent-declined'));
    assert.equal(data.getItem(stored), null);
    assert.equal(page.dmPartner.quote('a1.1', after), null);
    assert.equal(checkout(page, after).spa().has('aff'), false);
    data.setItem(consent, 'accepted');
    page.dispatchEvent(new Event('dm-consent-accepted'));
    assert.equal(page.dmPartner.quote('a1.1', after), null, 're-accepting cannot revive a previous referral');
  }
});

test('a previous analytics choice never approves referral storage or either checkout', () => {
  const storage = memoryStorage();
  storage.setItem(stored, JSON.stringify({ aff: affiliate, at: Date.now() }));
  const page = launch({ referral: null, storage });
  assert.equal(page.dmPartner.needsConsent(), true);
  page.dispatchEvent(new Event('dm-consent-accepted'));
  assert.equal(storage.getItem(stored), null);
  const { astro, spa } = checkout(page, after);
  for (const url of [astro(), spa()]) assert.equal(url.has('aff'), false);
  storage.setItem(referralConsent, 'accepted');
  page.dispatchEvent(new Event('dm-referral-choice'));
  for (const url of [astro(), spa()]) assert.equal(url.get('aff'), affiliate);
  storage.setItem(referralConsent, 'declined');
  page.dispatchEvent(Object.assign(new Event('storage'), { key: referralConsent }));
  assert.equal(storage.getItem(stored), null);
  assert.equal(storage.getItem(consent), 'accepted');
  for (const url of [astro(), spa()]) assert.equal(url.has('aff'), false);
  assert.equal(launch({ referral: null, search: '?aff=foreign' }).dmPartner.needsConsent(), false);
});

test('stale, invalid or removed partners cannot authorize a checkout', () => {
  const page = launch();
  const data = page.localStorage;
  for (const entry of ['{', JSON.stringify({aff:'removed',at:Date.now()}),
    JSON.stringify({aff:affiliate,at:Date.now()+10000}), JSON.stringify({aff:affiliate,at:Date.now()-30*86400000})]) {
    data.setItem(stored, entry);
    assert.equal(page.dmPartner.quote('a1.1', after), null);
    assert.equal(data.getItem(stored), null);
  }
});

test('one approved affiliate, one price across the Berlin cutoff, real checkout parameters and no coupon-ledger side effects', t => {
  const page = launch();
  globalThis.dmPartner = page.dmPartner;
  t.after(() => { delete globalThis.dmPartner; });
  for (const [instant, amount, discount] of [[end + 999, 20, 'A11REF80'], [after, 90, code]]) {
    const { astro, spa, astroUrl, spaUrl } = checkout(page, instant);
    for (const url of [astroUrl(), spaUrl()]) {
      assert.equal(url.pathname, '/checkout/buy/cd4125f4-1423-430d-9fd3-0b43d2ca1040');
    }
    for (const url of [astroUrl('course_a1_2'), spaUrl(null, 'course_a1_2'), checkout(launch({search:''}), instant).spaUrl()]) {
      assert.equal(url.pathname, '/checkout/buy/test-variant');
    }
    for (const p of [astro(), spa()]) {
      assert.deepEqual(p.getAll('aff'), [affiliate]);
      assert.deepEqual(p.getAll(params), [discount]);
      assert.equal(p.has(ledger), false);
      assert.equal(p.get('enabled'), '2399561');
      assert.notEqual(p.get('enabled'), String(pricing.LEVEL_COURSES[key].checkoutVariant));
      assert.equal(p.get('checkout[custom][user_id]'), 'test-user');
    }
    assert.equal(page.dmPartner.quote('a1.1', instant).amount, amount);
    for (const lang of ['en','ar','de']) {
      const shown = page.dmPartner.priceLine('a1.1', instant, lang);
      assert.ok(shown.includes((lang === 'de' ? pricing.deEur : pricing.eur)(amount)));
      assert.ok(shown.includes(page.dmPartner.hint('a1.1', instant, lang)));
      if (lang !== 'de') assert.equal(launchHint('a1.1','',lang==='ar',instant), page.dmPartner.hint('a1.1', instant, lang));
    }
    for (const product of ['course_a1_2','course_b2_2','a1_exam_pack']) {
      assert.equal(astro(product).has('aff'), false);
      assert.equal(spa(null, product).has('aff'), false);
    }
  }
});

test('only a better verified coupon for the same product replaces the automatic partner offer', () => {
  const page = launch();
  const { spa } = checkout(page, after);
  const valid = { productKey: key, code: 'TEST-MANUAL', final: 7500 };
  for (const coupon of [{...valid, final: 9500}, {...valid, final: undefined}, {...valid, productKey:'course_b2_2'}, {...valid, code: pricing.LAUNCH_CODES.a11}]) {
    assert.deepEqual(spa(coupon).getAll(params), [code]);
    assert.equal(spa(coupon).has(ledger), false);
  }
  assert.equal(page.dmPartner.quote('a1.1', after, valid).amount, 75);
  assert.deepEqual(spa(valid).getAll(params), [valid.code]);
  assert.equal(spa(valid).get(ledger), valid.code);
  assert.equal(spa(valid).has('aff'), false);
  assert.equal(checkout(page, after).spaUrl(valid).pathname, '/checkout/buy/test-variant');
  assert.equal(spa(valid).get('enabled'), String(pricing.LEVEL_COURSES[key].checkoutVariant));
  assert.equal(checkout(page, end).spa(valid).get(params), pricing.LAUNCH_CODES.a11Referral);
  assert.equal(checkout(launch({search:''}), after).spa(valid).get(ledger), valid.code);
});

test('both entries remove only referral parameters before consent or analytics and keep no pending code on window', () => {
  for (const file of ['index.html','astro-site/src/layouts/Layout.astro']) {
    const source = read(file);
    const entry = source.indexOf('/partner-entry.js');
    assert.ok(entry >= 0 && entry < source.indexOf('/consent.js') && entry < source.indexOf('/attribution.js'));
  }
  const page = launch({search:'?scene=cafe&aff=SyntheticA&ref=example%20text&ref=second'});
  assert.equal(page.location.href, 'https://example.test/ar/?scene=cafe&ref=example%20text&ref=second#sample');
  assert.equal(page.dmPartnerEntry, undefined);
  assert.equal(page.dmPartner.quote('a1.1', after).affiliate, affiliate);
  assert.equal(launch({search:'?aff=SyntheticA&aff_ref=fake'}).dmPartner.quote('a1.1', after), null);
});
