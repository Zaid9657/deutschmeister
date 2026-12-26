import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import {
  LEVEL_COURSES, OFFER_PRODUCTS, COMING_SOON_LEVELS, RETIRED_PRODUCT_KEYS,
  COURSE_PRO_DAYS, LAUNCH_ENDS_AT, productKeyForLevel, coursePriceLine, coursePriceFallback, currentPrice, eur,
  isProductOnSale,
} from '../src/data/pricing.js';
import { BEGINNER_COURSE_COPY, PLACEMENT_TEST_MINUTES } from '../src/data/marketing.js';
import { purchaseStory } from '../src/lib/purchaseStory.js';
import { buyIntentFromSearch, peekBuyIntent, setBuyIntent, clearBuyIntent, postAuthPath } from '../src/lib/buyIntent.js';
import { safeConfirmationDestination, confirmationDestinationLabel } from '../src/lib/confirmationContinuity.js';
import { signupOutcome, signedInAs } from '../src/lib/signupConfirmation.js';
import { subscriptionHeadingCopy } from '../src/lib/subscriptionHeading.js';
import { ownsCheckoutProduct } from '../src/lib/checkoutAccess.js';
import { introCopy } from '../src/lib/introCopy.js';
import { onboardingGoalAction } from '../src/lib/firstRun.js';
import { EXAM_TRACKS } from '../src/data/examTracks.js';
import { renderCoursePrice } from '../astro-site/src/lib/coursePriceDisplay.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const level = Object.values(LEVEL_COURSES).find((course) => !course.comingSoon).levels[0];
const key = productKeyForLevel(level);
const end = Date.parse(LAUNCH_ENDS_AT);

test('every course auth screen uses the same named purchase and canonical price through expiry', () => {
  for (const product of [...Object.values(LEVEL_COURSES), ...Object.values(OFFER_PRODUCTS)].filter((p) => isProductOnSale(p.key))) {
    for (const now of [end, end + 1000]) {
      const story = purchaseStory(product.key, now);
      const courseLevel = LEVEL_COURSES[product.key]?.levels[0];
      assert.equal(story.name, product.name);
      assert.equal(story.priceLine, courseLevel ? coursePriceLine(courseLevel, now) : eur(product.price));
      assert.equal(story.proDays, product.proDays);
    }
  }
  for (const invalid of ['constructor', '__proto__', 'unknown', ...RETIRED_PRODUCT_KEYS, ...COMING_SOON_LEVELS.map(productKeyForLevel)]) {
    assert.equal(purchaseStory(invalid), null, invalid);
  }
  for (const screen of ['SignupPage', 'LoginPage', 'VerifyEmailPage']) {
    assert.match(read(`src/pages/${screen}.jsx`), /<PurchaseSummary purchase=\{purchase\}/);
  }
  const signup = read('src/pages/SignupPage.jsx');
  assert.match(signup, /sentTo \? 'Confirm your email to buy this course' : 'Create your account to buy this course'/);
  assert.match(signup, /purchase \? 'Check your inbox to continue your purchase'/);
  assert.match(signup, /!purchase && <section[^>]*aria-label="Trial allowances"/);
  assert.match(read('src/pages/LoginPage.jsx'), /purchase \? 'Log in to buy this course'/);
  assert.match(read('src/pages/VerifyEmailPage.jsx'), /purchase \? 'Confirm your email to buy this course'/);
  assert.match(read('src/components/PurchaseSummary.jsx'), /purchase\.name[\s\S]*purchase\.priceLine/);
});

test('a guest Buy survives signup, the inbox panel, confirmation in a new tab and login', (t) => {
  const previousWindow = globalThis.window;
  t.after(() => { if (previousWindow === undefined) delete globalThis.window; else globalThis.window = previousWindow; });
  const values = new Map();
  const localStorage = {
    getItem: (name) => values.get(name) ?? null,
    setItem: (name, value) => values.set(name, String(value)),
    removeItem: (name) => values.delete(name),
  };
  globalThis.window = { localStorage, location: { search: '' } };
  setBuyIntent(key);
  assert.equal(peekBuyIntent(), key, 'signup recognises the guest Buy');
  assert.equal(signupOutcome({ data: { user: { id: 'buyer' }, session: null }, error: null }), 'check-email');
  assert.equal(peekBuyIntent(), key, 'waiting for email does not consume the purchase');
  globalThis.window = { localStorage, location: { search: '' } };
  const session = { user: { id: 'buyer', email: 'buyer@example.test' } };
  assert.equal(signedInAs(session, session.user.email), true);
  assert.equal(postAuthPath(), `/subscription?buy=${key}`, 'confirmation /login resumes checkout');
  clearBuyIntent();
  assert.equal(peekBuyIntent(), null);

  for (const search of [`?buy=${key}`, `?next=/course/${level}&buy=${key}`]) {
    window.location.search = search;
    assert.equal(peekBuyIntent(), key);
    window.location.search = '';
    assert.equal(postAuthPath(), `/subscription?buy=${key}`, 'a buy parameter is kept for the email round trip');
  }
  assert.equal(buyIntentFromSearch(`?buy=${key}&buy=${key}`), null);
  for (const invalid of ['https://outside.test', 'constructor', ...COMING_SOON_LEVELS.map(productKeyForLevel)]) {
    assert.equal(buyIntentFromSearch(`?buy=${encodeURIComponent(invalid)}`), null);
  }
  const login = read('src/pages/LoginPage.jsx');
  assert.match(login, /peekBuyIntent\(location\.search \|\| location\.state\?\.from\?\.search\)/, 'direct protected checkout preserves its query through login');
  assert.match(login, /const from = purchase \? postAuthPath\(\)/, 'a saved course Buy takes priority over another page');
  assert.match(read('src/components/EmailVerificationGate.jsx'), /if \(user && !isEmailVerified\)[\s\S]*buy=\$\{encodeURIComponent\(buy\)\}/);
  for (const product of Object.values(OFFER_PRODUCTS).filter((p) => isProductOnSale(p.key))) {
    assert.equal(safeConfirmationDestination(`/subscription?buy=${product.key}`, true), `/subscription?buy=${product.key}`);
  }
});

test('resumption waits for billing, prevents repeat purchases, and keeps the checkout URL', () => {
  const page = read('src/pages/SubscriptionPage.jsx');
  const start = page.indexOf("    const key = searchParams.get('buy');");
  const stop = page.indexOf('    // eslint-disable-next-line react-hooks/exhaustive-deps', start);
  assert.ok(start >= 0 && stop > start);
  for (const state of [
    {}, { billingVerified: false }, { subLoading: true }, { user: null },
    { purchases: [{ product_key: key, status: 'active' }] }, { variantId: null },
  ]) {
    const calls = [];
    const cleared = [];
    const target = { ...LEVEL_COURSES[key], variantId: 'configured-checkout', ...('variantId' in state ? { variantId: state.variantId } : {}) };
    const context = {
      searchParams: new URLSearchParams({ buy: key }), autoBuyRef: { current: false },
      subLoading: false, billingVerified: true, courseSeat: false, user: { id: 'buyer' }, purchases: [],
      ...state, course: {}, LEMONSQUEEZY_CONFIG: { levelCourses: { [key]: target }, offerProducts: {} },
      isProductOnSale, ownsCheckoutProduct, hasProduct: () => false,
      startPurchase: (...args) => calls.push(args), clearBuyIntent: () => cleared.push(key),
    };
    const effect = `(() => { ${page.slice(start, stop)} })()`;
    vm.runInNewContext(effect, context);
    vm.runInNewContext(effect, context);
    const mayBuy = context.billingVerified && !context.subLoading && context.user && !context.purchases.length && target.variantId;
    assert.equal(calls.length, mayBuy ? 1 : 0);
    assert.equal(context.searchParams.get('buy'), key, 'payment keeps the chosen-course screen');
    if (!context.billingVerified || context.subLoading || !context.user || !target.variantId) assert.equal(cleared.length, 0);
  }
  assert.doesNotMatch(page, /setSearchParams\(\{\}/);
  assert.match(page, /title=\{checkout \? heading\.title : 'Courses and purchases'\}/);
  assert.match(page, /description=\{checkout \? heading\.lead : /);
  assert.match(page, /const checkoutAvailable = checkoutSeat \|\| Boolean\(checkout && ownsCheckoutProduct\(checkout.key, purchases\)\)/);
  assert.match(page, /data-course-checkout[\s\S]*!checkoutAvailable && \([\s\S]*checkout\.priceLine[\s\S]*COURSE_PAYMENT_REASSURANCE[\s\S]*<\/>/);
  assert.match(page, /data-course-checkout[\s\S]*checkout\.priceLine[\s\S]*Continue to payment/);
  assert.match(page, /disabled=\{subLoading \|\| verifying \|\| !billingVerified \|\| reloading\}/);
  assert.match(page, /!checkout && visibleLevelCourses\.length/);
  assert.match(page, /!checkout && <section[^>]*aria-label="Course and exam bundles"/);
});

test('the beginner FAQ and sales copy use the A1.1 branch', () => {
  const page = read('astro-site/src/pages/courses/[level].astro');
  const faqs = page.match(/const FAQS = ([\s\S]*?\n\]);/)[1];
  for (const isFree of [true, false]) {
    const result = vm.runInNewContext(faqs, { code: isFree ? 'A1.1' : 'A1.2', isFree, BEGINNER_COURSE_COPY, COURSE_PRO_DAYS });
    const prerequisite = result.find((faq) => faq.q.startsWith('Do I need'));
    if (isFree) assert.equal(prerequisite.a, BEGINNER_COURSE_COPY.prerequisiteAnswer);
    else assert.match(prerequisite.q, /complete A1\.1 first/);
  }
  for (const field of ['outcomes', 'close']) assert.ok(page.includes(`isFree ? BEGINNER_COURSE_COPY.${field}`));
});

class PriceNode {
  constructor(tag = 'span') { this.tag = tag; this.dataset = {}; this.attributes = {}; this.children = []; }
  setAttribute(name, value) { this.attributes[name] = value; }
  append(child) { this.children.push(child); }
  replaceChildren(...children) { this.children = children; }
  set textContent(text) { this.children = [text]; }
  get textContent() { return this.children.map((child) => typeof child === 'string' ? child : child.textContent).join(''); }
}

test('narrow price cards group the canonical price and dates without altering their text', (t) => {
  const previousDocument = globalThis.document;
  t.after(() => { if (previousDocument === undefined) delete globalThis.document; else globalThis.document = previousDocument; });
  globalThis.document = { createElement: (tag) => new PriceNode(tag) };
  for (const now of [end, end + 1000]) {
    const node = new PriceNode();
    node.dataset.priceLayout = 'stacked';
    const line = coursePriceLine(level, now);
    renderCoursePrice(node, line);
    assert.equal(node.textContent, line);
    assert.equal(node.children[0].tag, 'strong');
    // The dot between two clauses is an element of its own, so the styles can hide it and no line opens with it.
    const separators = node.children.filter((part) => Object.hasOwn(part.attributes, 'data-price-separator'));
    assert.equal(separators.length, line.split(' · ').length - 1);
    for (const part of node.children.filter((p) => !separators.includes(p))) assert.doesNotMatch(part.textContent, /^\s*·|·\s*$/);
    assert.equal(node.children[0].textContent, eur(currentPrice(level, now)));
    for (const date of node.children.flatMap((part) => part.children).filter((part) => typeof part !== 'string')) {
      assert.ok(Object.hasOwn(date.attributes, 'data-price-date'));
      assert.match(date.textContent, /^\d+ \p{L}+ \d{4}$/u);
    }
  }
  const css = read('astro-site/src/styles/concept4.css');
  assert.match(css, /\[data-price-date\][^}]*white-space: nowrap/);
  assert.match(css, /\[data-price-separator\] \{ display: none; \}/);
  const page = read('astro-site/src/pages/courses/[level].astro');
  assert.match(page, /<CoursePrice level=\{level\} stacked/);
  // The free try is one component since 2026-12-26; its arrow is an element of its own, never part of the words.
  assert.match(page, /<FreePart level=\{level\} surface="free_part_hero" \/>/);
  assert.match(read('astro-site/src/components/concept/FreePart.astro'), />Try lesson 1 free <span aria-hidden="true">→<\/span><\/a>/);
  assert.doesNotMatch(page, /Try (?:Lektion|lesson) 1 \?/);
  assert.match(read('astro-site/src/components/concept/Icon.astro'), /'arrow-right':/);
});

test('included AI durations use pricing days on every sales and account surface', () => {
  for (const path of [
    'src/data/offers.js', 'src/components/ui/AccountPreview.jsx', 'src/components/speaking/SpeakingLimitOffer.jsx',
    'src/pages/SubscriptionPage.jsx', 'src/pages/SubscriptionSuccessPage.jsx',
    'astro-site/src/pages/courses/[level].astro', 'astro-site/src/pages/telc-b1-komplettvorbereitung.astro',
    'astro-site/src/components/concept/Ladder.astro', 'astro-site/src/components/concept/OfferPage.astro',
  ]) {
    const source = read(path);
    assert.doesNotMatch(source, /\.proMonths|COURSE_PRO_MONTHS/, path);
    assert.match(source, /\.proDays|COURSE_PRO_DAYS/, path);
    assert.doesNotMatch(source, /\b\d+ (?:days|months) of AI/, 'durations must be derived');
  }
  for (const file of ['marketing', 'offers']) assert.equal(read(`src/data/${file}.js`), read(`astro-site/src/data/${file}.js`));
  assert.equal(purchaseStory(key).proDays, COURSE_PRO_DAYS);
});

test('every intro branch follows the interface language and retains its destination and what it says about it', () => {
  const en = introCopy('en');
  const de = introCopy('de-DE');
  assert.deepEqual(Object.keys(en), Object.keys(de));
  for (const field of Object.keys(en)) {
    assert.equal(typeof en[field], 'string');
    assert.ok(de[field].length);
  }
  assert.match(en.placement, new RegExp(String(PLACEMENT_TEST_MINUTES)));
  for (const track of EXAM_TRACKS) {
    for (const hasLevelAccess of [() => true, () => false]) {
      const english = onboardingGoalAction({ examTrack: track.key, hasLevelAccess, language: 'en' });
      const german = onboardingGoalAction({ examTrack: track.key, hasLevelAccess, language: 'de' });
      assert.equal(english.href, german.href);
      assert.ok(english.notes.length && english.notes.length === german.notes.length);
      english.notes.forEach((note, i) => assert.notEqual(note, german.notes[i]));
      assert.ok(!('locked' in english), 'no first step is locked');
      assert.match(english.label, /^Open /);
      assert.match(german.label, /öffnen$/);
      assert.match(confirmationDestinationLabel(english.href, 'de'), /öffnen$/);
      assert.match(confirmationDestinationLabel(english.href, 'en'), /^open /);
    }
  }
  const placed = onboardingGoalAction({ startingPoint: 'some', language: 'en' });
  assert.match(placed.label, /^Take the placement test/);
  const slides = read('src/components/onboarding/IntroSlides.jsx');
  assert.match(slides, /introCopy\(language\)/);
  assert.match(slides, /language,[\s\S]*examTrack:/);
  assert.match(slides, /copy\[slide\.headline\]/);
  for (const field of ['placementBody', 'taskBody', 'beginner', 'placement', 'dashboard', 'noExam']) assert.ok(slides.includes(`copy.${field}`));
  assert.match(slides, /goalAction\.notes\.map\(/, 'the card says what the account includes');
  assert.doesNotMatch(slides + read('src/lib/introCopy.js'), /\blocked\b/);
});

test('the purchase heading takes priority over trial and subscription copy', () => {
  const checkout = purchaseStory(key);
  for (const isSubscribed of [true, false]) {
    for (const inTrial of [true, false]) {
      const state = { checkout, isSubscribed, inTrial, daysLeft: COURSE_PRO_DAYS, canBuyLevel: true, paymentFailed: true };
      const en = subscriptionHeadingCopy(state, false);
      assert.equal(en.title, `Checkout: ${checkout.name}`);
      assert.equal(en.lead, 'Continue to payment for your chosen course.');
      assert.match(subscriptionHeadingCopy(state, true).title, /^Kasse:/);
      const available = { ...state, checkoutAvailable: true };
      assert.match(subscriptionHeadingCopy(available, false).lead, /No further payment is needed/);
      assert.match(subscriptionHeadingCopy(available, true).lead, /Eine weitere Zahlung ist nicht nötig/);
    }
  }
});

test('the durable price fallback keeps the future start date in the pricing authority', () => {
  for (const language of ['en', 'de']) {
    const fallback = coursePriceFallback(level, language);
    assert.doesNotMatch(fallback, /\?/);
    assert.ok(coursePriceLine(level, end, language).includes(fallback.replace(' · ', ' ')));
  }
  assert.equal(coursePriceFallback(level, 'ar'), coursePriceLine(level, end + 1000, 'ar'));
  const source = readFileSync(new URL('../src/data/pricing.js', import.meta.url));
  for (const twin of ['astro-site/src/data/pricing.js', 'netlify/functions/_shared/pricing.mjs', 'netlify/functions/_shared/data/pricing.js']) {
    assert.deepEqual(readFileSync(new URL(`../${twin}`, import.meta.url)), source, twin);
  }
});