import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

const introButton = read('src/components/FloatingIntroButton.jsx');
const signup = read('src/pages/SignupPage.jsx');
const levelTest = read('src/pages/LevelTest.jsx');
const sentenceXray = read('src/pages/SentenceXRay.jsx');
const navbar = read('src/components/Navbar.jsx');
const button = read('src/components/ui/Button.jsx');
const astroLayout = read('astro-site/src/layouts/Layout.astro');
const pricing = read('astro-site/src/pages/pricing.astro');
const exercisePlayer = read('astro-site/src/components/ExercisePlayer.jsx');
const grammarIndex = read('astro-site/src/pages/grammar/index.astro');
const grammarLevel = read('astro-site/src/pages/grammar/[level].astro');
const dashboard = read('src/pages/DashboardPage.jsx');
const courseComplete = read('src/pages/CourseCompletePage.jsx');
const homepage = read('astro-site/src/pages/index.astro');
const examHub = read('astro-site/src/pages/pruefung/[slug].astro');
const completePrep = read('astro-site/src/pages/telc-b1-komplettvorbereitung.astro');

test('the floating intro prompt stays off conversion and assessment routes', () => {
  for (const route of ['/signup', '/login', '/level-test', '/analyze']) {
    assert.ok(introButton.includes(`'${route}'`), `${route} must suppress the floating intro prompt`);
  }
});

test('floating prompt controls meet the 44px touch-target minimum', () => {
  assert.match(introButton, /min-w-11 min-h-11/);
});

test('signup fields expose browser and assistive-technology semantics', () => {
  assert.match(signup, /name="email"[\s\S]*autoComplete="email"/);
  assert.match(signup, /name="password"[\s\S]*autoComplete="new-password"/);
  // No confirm-password field since 2026-10-11 (one field fewer between a
  // visitor and an account); the show-password toggle below catches typos.
  assert.doesNotMatch(signup, /name="confirmPassword"/);
  assert.match(signup, /aria-label=\{tr\(showPassword \? 'Hide password' : 'Show password'\)\}/, 'in the language of the page');
  assert.match(signup, /No credit card required · Cancel anytime/);
});

test('starting and advancing the level test restores the assessment viewport and focus', () => {
  assert.match(levelTest, /assessmentRef = useRef\(null\)/);
  assert.match(levelTest, /window\.scrollTo\(\{ top: 0, behavior: 'auto' \}\)/);
  assert.match(levelTest, /assessmentRef\.current\?\.focus\(\{ preventScroll: true \}\)/);
});

test('Sentence X-Ray has a programmatic label and enforces its displayed limit', () => {
  assert.match(sentenceXray, /<label htmlFor="sentence-xray-input"/);
  assert.match(sentenceXray, /id="sentence-xray-input"/);
  assert.match(sentenceXray, /maxLength=\{500\}/);
});

test('Sentence X-Ray distinguishes preparing an example from using a daily analysis', () => {
  assert.match(sentenceXray, /Choosing an example is free\. Only pressing Analyze or Enter uses one daily analysis\./);
});

test('the SPA navigation exposes 44px controls and a scrollable mobile menu', () => {
  const css = read('astro-site/src/styles/concept4.css');
  assert.match(navbar, /aria-expanded=\{isOpen\}/);
  assert.match(navbar, /aria-controls="app-mobile-menu"/);
  // One language control (2026-12-26), beside the menu button on every width; its three languages are named in
  // their own words, and the control says what it is.
  assert.match(navbar, /<LanguageMenu \/>\s*<div className="c4-nav-account">/);
  assert.doesNotMatch(navbar, /dmSelectLanguage|changeLanguage|Globe/, 'no second one');
  const language = read('src/components/LanguageMenu.jsx');
  assert.match(language, /aria-expanded=\{open\}/);
  assert.match(language, /<span className="sr-only">, \{name\}<\/span>/);
  assert.match(language, /\['en', 'English'\], \['de', 'Deutsch'\], \.\.\.\(reading \? \[\['ar', 'العربية'\]\] : \[\]\)/);
  assert.equal((language.match(/min-h-11/g) || []).length, 2, 'the control and each language are 44px high');
  assert.match(css, /\.c4-language-button, \.c4-menu-toggle \{[^}]*min-width: 44px; min-height: 44px/);
  assert.match(css, /max-height: calc\(100svh - 64px\); overflow: auto/);
  assert.match(button, /rounded-pill min-h-11/);
});

test('the full Astro navigation has a keyboard-operable mobile disclosure', () => {
  assert.match(astroLayout, /<details class="c4-mobile-menu"><summary aria-label="Menu">/);
  const css = read('astro-site/src/styles/concept4.css');
  assert.match(css, /@media \(max-width: 900px\)/);
  assert.match(css, /\.c4-mobile-menu > summary \{[^}]*width: 44px; height: 44px/);
});

test('pricing distinguishes each purchased course and included AI tools without recurring checkout', () => {
  assert.match(pricing, /Pay once for/); assert.match(pricing, /Each purchase opens that course only/);
  assert.match(pricing, /COURSE_PRO_DAYS/); assert.match(pricing, /<CourseCheckout/);
  assert.doesNotMatch(pricing, /pro-btn|PLANS/);
});
test('AI-facing platform facts use the current measured counts and level-test duration', () => {
  for (const file of ['public/llms.txt', 'public/llms-full.txt']) {
    const body = read(file);
    assert.ok(body.includes('2,561'), `${file} does not quote the current vocabulary count`);
    assert.ok(body.includes('20'), `${file} does not quote the tested 15–20 minute duration`);
    assert.ok(!body.includes('2,215'), `${file} still quotes the stale vocabulary count`);
    assert.ok(!body.includes('~15'), `${file} still quotes the stale test duration`);
  }
  const full = read('public/llms-full.txt');
  for (const count of ['672 rule explanations', '933 worked examples', '1614 interactive exercises']) {
    assert.ok(full.includes(count), `llms-full.txt does not quote ${count}`);
  }
});

test('bright accent chips use dark ink instead of low-contrast white glyphs', () => {
  assert.doesNotMatch(exercisePlayer, /bg-accent-(?:limette|himbeer)[^"'`]*text-white/);
  assert.doesNotMatch(grammarIndex, /bg-accent-limette[^"']*text-white/);
  assert.doesNotMatch(grammarLevel, /classList\.add\('bg-accent-limette', 'text-white'\)/);
  assert.doesNotMatch(dashboard, /bg-accent-aprikose text-white/);
  assert.doesNotMatch(courseComplete, /bg-accent-himbeer text-white/);
  assert.doesNotMatch(button, /bg-accent-himbeer text-white/);
  // The homepage and telc programme now use neutral surfaces. Keep the colour
  // contrast rule on both; requiring retired accent chips would restore them.
  for (const source of [homepage, completePrep]) {
    assert.doesNotMatch(source, /bg-accent-(?:himbeer|aprikose|limette)[^"`]*text-white/);
  }
  for (const source of [examHub, completePrep]) {
    assert.doesNotMatch(source, /\$\{(?:s\.accent|w\.accent|ACCENTS\[[^}]+\])\}[^"`]*text-white/);
  }
  assert.match(examHub, /bg-siegel-wash text-siegel-deep/);
  assert.doesNotMatch(examHub, /bg-accent-(?:himbeer|aprikose|limette)[^"`]*text-white/);
});
