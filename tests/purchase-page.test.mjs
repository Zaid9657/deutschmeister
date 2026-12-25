// The buying page (sign-up with a purchase) and the sign-up page without one: what stands where, and
// that every sentence is true. Order: what is bought and its price, the three steps, the form, the notes.
import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadJsxModule } from './helpers/renderJsx.mjs';
import { elements, words } from './helpers/screenText.mjs';
import { freshBrowser, signupPage } from './helpers/signupPage.mjs';
import * as pricing from '../src/data/pricing.js';
import * as marketing from '../src/data/marketing.js';
import { packWords, purchaseContents, purchaseName, purchasePrice } from '../src/lib/purchaseContents.js';
import { ACCOUNT_WORDS_DE, accountWord } from '../src/lib/accountWords.js';
import { sayIn } from '../src/lib/uiLanguage.js';
import { FAQ_CATEGORIES, faqAnchor } from '../src/data/faqContent.js';
import { curriculumFor } from '../src/data/curricula/index.js';
import { FIRST_LESSON_HREF } from '../src/lib/firstRun.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const NOW = Date.parse('2026-12-25T10:00:00Z');
const A12 = { key: 'course_a1_2', levels: ['a1.2'], name: 'A1.2', priceLine: pricing.coursePriceLine('a1.2', NOW) };
const PACK = pricing.OFFER_PRODUCTS.a1_exam_pack;
beforeEach(() => freshBrowser());

const summary = async (lang, moves = []) => loadJsxModule('src/components/PurchaseSummary.jsx', {
  'react-router-dom': { useLocation: () => ({ search: '', state: null }), useNavigate: () => (...move) => moves.push(move) },
  '../lib/loginReturn.js': { nextPath: () => null, returnPath: () => null }, '../lib/buyIntent.js': { clearBuyIntent: () => moves.push(['cleared']) },
  '../lib/purchaseContents.js': { packWords, purchaseContents, purchaseName, purchasePrice }, '../data/pricing.js': pricing, '../data/marketing.js': marketing,
  '../hooks/useUiText.js': { default: () => ({ lang, say: sayIn(lang) }) }, './CoursePrice.jsx': { usePriceNow: () => NOW },
});

test('the page reads: summary, form, button, refund answer, log in, notes with the way out last', async () => {
  const all = elements((await signupPage({ purchase: 'course_a1_2' })).render());
  const at = (match) => { const i = all.findIndex(match); assert.ok(i >= 0, String(match)); return i; };
  const order = [
    at((e) => e.type === 'h1'), at((e) => e.type === 'PurchaseSummary'), at((e) => e.props.id === 'signup-field-1'),
    at((e) => e.type === 'Button' && e.props.type === 'submit'), at((e) => e.type === 'RefundLink'), at((e) => e.type === 'PurchaseNotes'),
  ];
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.ok(!all.some((e) => e.props['aria-label'] === 'Trial allowances'), 'the trial list is not for a buyer');
});

test('the summary: name, price, contents, tax note, then the three steps with the current one marked', async () => {
  for (const lang of ['en', 'de', 'ar']) {
    const { default: PurchaseSummary } = await summary(lang);
    const tree = PurchaseSummary({ purchase: A12 });
    const steps = elements(tree).filter((e) => e.type === 'li');
    assert.equal(steps.length, 3, lang);
    assert.deepEqual(steps.map((e) => e.props['aria-current']), ['step', undefined, undefined]);
    assert.deepEqual(elements(PurchaseSummary({ purchase: A12, confirming: true })).filter((e) => e.type === 'li').map((e) => e.props['aria-current']), [undefined, 'step', undefined]);
    assert.ok(words(tree).includes(purchaseContents(A12, lang)), lang);
    assert.equal(elements(PurchaseSummary({ purchase: A12, loggingIn: true })).filter((e) => e.type === 'li').length, 0, 'somebody who logs in has an account');
  }
  const { default: English } = await summary('en');
  assert.match(words(English({ purchase: A12 })), /1 Account 2 Confirm email 3 Pay/);
});

test('contents and prices are derived, for the course and for the exam pack', () => {
  const course = purchaseContents(A12, 'en');
  const curriculum = curriculumFor('a1.2');
  assert.ok(course.includes(`${curriculum.lektionen.length} lessons`) && course.includes(`${curriculum.checkpoints.length} checkpoints`));
  assert.ok(course.includes(String(pricing.courseForLevel('a1.2').proDays)));
  const pack = { key: PACK.key, levels: [], name: PACK.name, price: PACK.price, priceLine: pricing.eur(PACK.price) };
  assert.ok(purchaseContents(pack, 'de').includes(`${PACK.proDays} Tage`));
  assert.ok(purchasePrice(pack, 'de').includes(pricing.deEur(PACK.price)));
  assert.equal(purchasePrice(A12, 'en', NOW), A12.priceLine);
  for (const file of ['src/components/PurchaseSummary.jsx', 'src/lib/purchaseContents.js']) assert.doesNotMatch(read(file), /€|\d,\d\d/, file);
});

test('the exam pack is not called a course', async () => {
  for (const [lang, said] of [['en', /exam pack/], ['de', /Prüfungspaket/], ['ar', /باقة الامتحان/]]) {
    freshBrowser();
    const all = elements((await signupPage({ purchase: PACK.key, lang })).render());
    assert.match(words(all.find((e) => e.type === 'h1')), said);
    freshBrowser();
    assert.doesNotMatch(words(elements((await signupPage({ purchase: 'course_a1_2', lang })).render()).find((e) => e.type === 'h1')), said);
  }
  assert.match(read('src/pages/LoginPage.jsx'), /packWords\(purchase, lang\)\?\.login/);
});

test('the product is named in the language of the page, and the pack is never "this course"', async () => {
  assert.equal(purchaseName(A12, 'en'), A12.name);
  assert.equal(purchaseName(A12, 'de'), 'Kurs A1.2');
  assert.equal(purchaseName(A12, 'ar'), A12.name, 'the catalogue has the Arabic of the course names');
  assert.equal(purchaseName(PACK, 'de'), PACK.name);
  assert.equal(purchaseName(PACK, 'ar'), 'باقة امتحان A1');
  assert.equal(packWords(A12, 'en'), null);
  for (const lang of ['en', 'de', 'ar']) assert.doesNotMatch(Object.values(packWords(PACK, lang)).join(' '), /course|Kurs|دورة/);
});

test('the notes say what the code does when the link is opened elsewhere', async () => {
  const { PurchaseNotes } = await summary('en');
  const notes = words(PurchaseNotes({}));
  assert.match(notes, /Open the link in the email in this browser: your checkout then opens by itself/);
  assert.match(notes, /on another device it confirms your account and signs you in there, but your purchase stays here/);
  assert.match(notes, /Continue without buying$/);
  // Why it is true: the choice is in this browser's storage and the e-mail link opens /login.
  assert.match(read('src/lib/buyIntent.js'), /safeSet\(KEY, productKey\)/);
  assert.match(read('src/contexts/AuthContext.jsx'), /emailRedirectTo: `\$\{window\.location\.origin\}\/login`/);
  assert.doesNotMatch(words(PurchaseNotes({ confirming: true })), /Continue without buying/);
});

test('"Continue without buying" is a German and an Arabic key too, and does the same', async () => {
  for (const [lang, label] of [['de', 'Ohne Kauf fortfahren'], ['ar', 'المتابعة دون شراء']]) {
    const moves = [];
    const { PurchaseNotes } = await summary(lang, moves);
    const key = elements(PurchaseNotes({})).find((e) => e.type === 'button');
    assert.equal(words(key), label);
    key.props.onClick();
    assert.equal(moves[0][0], 'cleared');
    assert.equal(moves[1][0], '/signup?entry=free');
    assert.equal(moves[1][1].replace, true);
  }
});

test('the refund link opens the existing answer, in its own tab, and says nothing new', async () => {
  const { RefundLink } = await summary('en');
  const link = RefundLink();
  const [, anchor] = /^\/faq\/#([a-z0-9-]+)$/.exec(link.props.href);
  const questions = FAQ_CATEGORIES.flatMap((category) => category.items.map((item) => item.q));
  assert.equal(questions.find((q) => faqAnchor(q) === anchor), words(link), 'the link opens another question');
  assert.equal(new Set(questions.map(faqAnchor)).size, questions.length, 'two questions share one address');
  assert.equal(link.props.target, '_blank', 'typed text would be lost');
});

test('sign-up without a purchase gives the true reasons, and waiting is not a dead end', async () => {
  for (const lang of ['en', 'de', 'ar']) {
    const page = await signupPage({ lang });
    const headline = words(elements(page.render()).find((e) => e.type === 'h1'));
    assert.ok(headline.includes(String(marketing.TRIAL_DAYS)), lang);
    assert.doesNotMatch(headline, /Lektion 1|lesson 1/i, 'the free lesson needs no account');
  }
  const waiting = async (purchase) => {
    freshBrowser();
    const page = await signupPage({ purchase });
    const type = (kind, value) => elements(page.render()).find((e) => e.type === 'input' && e.props.type === kind).props.onChange({ target: { value } });
    type('email', 'learner@example.com'); type('password', 'test-only-secret');
    await elements(page.render()).find((e) => e.type === 'form').props.onSubmit({ preventDefault() {} });
    return elements(page.render());
  };
  assert.ok((await waiting(null)).some((e) => e.type === 'Button' && e.props.to === FIRST_LESSON_HREF && /while you wait/.test(words(e))));
  const buyer = await waiting('course_a1_2');
  assert.ok(!buyer.some((e) => e.props['data-while-waiting'] !== undefined), 'not for somebody who is buying');
  assert.ok(buyer.some((e) => e.type === 'PurchaseNotes' && e.props.confirming));
});

test('the course example link leads to a part of the A1.2 page that exists', () => {
  const [, page, anchor] = /href="(\/courses\/a1-2\/)#([a-z-]+)"/.exec(read('src/components/ui/AccountPreview.jsx'));
  assert.equal(page, '/courses/a1-2/');
  const sources = ['astro-site/src/components/course/LessonPreview.astro', 'astro-site/src/pages/courses/[level].astro', 'astro-site/src/components/LessonPreview.astro', 'astro-site/src/pages/courses/a1-2.astro']
    .map((file) => { try { return read(file); } catch { return ''; } }).join('');
  assert.ok(sources.includes(`id="${anchor}"`), `#${anchor} is not on the course page`);
});

test('German wording: every key is a sentence one of the two pages really shows', () => {
  const pages = ['src/pages/SignupPage.jsx', 'src/pages/LoginPage.jsx'].map(read).join('\n');
  for (const [english, german] of Object.entries(ACCOUNT_WORDS_DE)) {
    assert.ok(pages.includes(english), `unused or reworded: ${english}`);
    assert.doesNotMatch(german, /\b(du|dein|deine|dir|dich)\b/i, german);
  }
  assert.equal(accountWord('ar', 'Check your inbox'), 'Check your inbox', 'the Arabic catalogue matches the English sentence');
});

test('one word for each: "Log in" and "Create account"', () => {
  const words = read('src/utils/i18n.js');
  assert.match(words, /login: 'Log in'/);
  assert.match(words, /signup: 'Create account'/);
  const files = ['Navbar', 'BottomNav', 'Footer'].map((n) => `src/components/${n}.jsx`)
    .concat(['SignupPage', 'LoginPage', 'SupportPage', 'PodcastsPage', 'VocabularySectionPage', 'SpeakingPage', 'SentenceXRay', 'CourseCertificatePage'].map((n) => `src/pages/${n}.jsx`),
      ['src/lib/lesson/strings.js', 'src/components/LevelTest/LevelTestResults.jsx']);
  for (const file of files) {
    let source;
    try { source = read(file); } catch { continue; }
    const shown = source.replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/[^\n]*/g, ' ');
    assert.doesNotMatch(shown, /Sign Up|Sign up free|Sign up for more|\bLogin\b(?=[\s<'"]*(?:<|'))|Sign in to |Sign in so |>\s*Sign in\s*</, file);
  }
});
