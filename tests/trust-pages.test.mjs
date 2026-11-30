import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LEGAL, legalReleaseStatus, SALE_LEGAL_LINKS } from '../src/data/legal.js';
import { senderFooterLine } from '../netlify/functions/_shared/senderFooter.mjs';
import { PEOPLE } from '../src/data/people.js';
import { peopleBlockHtml } from '../src/lib/peopleBlock.js';
import { checkLegalHtml, LEGAL_PAGE_PATHS } from '../scripts/legal-built-checks.mjs';
import { makeSitemapFilter, SITE } from '../astro-site/src/lib/sitemapFilter.js';
import { SHARED_FILES } from '../scripts/shared-files.mjs';
import { FakeElement, buyButton, runCourseCheckout } from './helpers/courseCheckoutHarness.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

const emptyFacts = () => {
  const facts = structuredClone(LEGAL);
  const clear = (value) => {
    for (const [key, item] of Object.entries(value)) {
      if (item && typeof item === 'object') clear(item);
      else value[key] = typeof item === 'string' ? '' : null;
    }
  };
  clear(facts);
  facts.ownerReleased = false;
  return facts;
};
// Deliberately synthetic test markers: no operator identity is asserted here.
const completedFacts = () => {
  const facts = emptyFacts();
  const fill = (value) => {
    for (const [key, item] of Object.entries(value)) {
      if (item && typeof item === 'object') fill(item);
      else if (item === '') value[key] = 'TEST_VALUE';
    }
  };
  fill(facts);
  Object.assign(facts.operator, { kind: 'individual', email: 'operator@example.invalid' });
  for (const key of ['registerApplies', 'vatIdApplies', 'licensedActivityApplies', 'regulatedProfessionApplies']) facts.operator[key] = false;
  facts.editorial.applies = false;
  facts.disputeResolution.employeeCountVerifiedAt = '2026-01-01';
  facts.reseller.withdrawalEmail = 'withdrawal@example.invalid';
  facts.reseller.withdrawalUrl = 'https://example.invalid/withdrawal';
  facts.reseller.termsUrl = 'https://example.invalid/terms';
  for (const key of Object.keys(facts.verification)) facts.verification[key] = '2026-01-01';
  return facts;
};

test('empty facts and an early release flag both fail closed; complete facts still need owner release', () => {
  assert.equal(emptyFacts().ownerReleased, false);
  assert.equal(legalReleaseStatus(emptyFacts()).released, false);
  assert.equal(legalReleaseStatus({ ...emptyFacts(), ownerReleased: true }).released, false);
  const facts = completedFacts();
  assert.equal(legalReleaseStatus(facts).complete, true);
  assert.equal(legalReleaseStatus(facts).ownerReleased, false);
  assert.equal(legalReleaseStatus(facts).released, false);
  facts.ownerReleased = true;
  assert.equal(legalReleaseStatus(facts).released, true);
  facts.ownerReleased = 'true';
  assert.equal(legalReleaseStatus(facts).released, false);
  assert.equal(legalReleaseStatus(null).released, false);
});

test('required identity, decision, review, privacy and reseller facts cannot be bypassed', () => {
  const fixture = completedFacts();
  fixture.ownerReleased = true;
  const required = [
    ...['kind', 'name', 'street', 'postalCode', 'city', 'country', 'email', 'registerApplies', 'vatIdApplies', 'licensedActivityApplies', 'regulatedProfessionApplies'].map((key) => ['operator', key]),
    ['editorial', 'applies'],
    ...Object.keys(fixture.privacy).map((key) => ['privacy', key]),
    ...Object.keys(fixture.reseller).map((key) => ['reseller', key]),
    ...Object.keys(fixture.verification).map((key) => ['verification', key]),
    ['disputeResolution', 'statement'], ['disputeResolution', 'employeeCountVerifiedAt'],
  ];
  for (const [section, key] of required) {
    const facts = structuredClone(fixture);
    facts[section][key] = null;
    assert.equal(legalReleaseStatus(facts).released, false, `${section}.${key}`);
    assert.ok(legalReleaseStatus(facts).missing.includes(`${section}.${key}`));
  }
});

test('entity, register, VAT, regulated profession and editorial branches require their details', () => {
  const cases = [
    ['operator', { kind: 'legal-entity' }, ['legalForm', 'representative']],
    ['operator', { registerApplies: true }, ['registerName', 'registerNumber']],
    ['operator', { vatIdApplies: true }, ['vatId']],
    ['operator', { licensedActivityApplies: true }, ['supervisoryAuthority']],
    ['operator', { regulatedProfessionApplies: true, professionalRulesUrl: 'https://example.invalid/rules' }, ['chamber', 'professionalTitle', 'professionalTitleCountry', 'professionalRulesUrl']],
    ['editorial', { applies: true, sameAddressAsOperator: false }, ['responsibleName', 'address']],
  ];
  for (const [section, branch, keys] of cases) {
    for (const key of keys) {
      const facts = completedFacts();
      facts.ownerReleased = true;
      Object.assign(facts[section], branch);
      facts[section][key] = ' ';
      assert.ok(legalReleaseStatus(facts).missing.includes(`${section}.${key}`));
    }
  }
  const facts = completedFacts();
  Object.assign(facts.editorial, { applies: true, sameAddressAsOperator: null });
  assert.ok(legalReleaseStatus(facts).missing.includes('editorial.sameAddressAsOperator'));
});

test('review evidence must be calendar dates; contacts and policy links must have the right formats', () => {
  for (const value of ['2026-02-30', 'approved', '2026-1-1']) {
    const facts = completedFacts();
    facts.verification.legalReviewCompletedAt = value;
    assert.equal(legalReleaseStatus(facts).complete, false);
  }
  for (const value of ['javascript:alert(1)', 'http://example.invalid', 'https://user:password@example.invalid']) {
    const facts = completedFacts();
    facts.reseller.withdrawalUrl = value;
    assert.equal(legalReleaseStatus(facts).complete, false);
  }
});

test('mail footer requires complete operator facts, escapes every value, and does not depend on publication', () => {
  assert.equal(senderFooterLine(emptyFacts()), '');
  const facts = completedFacts();
  facts.operator.name = 'TEST <NAME> & "NAME"';
  facts.operator.street = "TEST 'STREET' <script>";
  const html = senderFooterLine(facts);
  assert.ok(html.includes('TEST &lt;NAME&gt; &amp; &quot;NAME&quot;'));
  assert.ok(html.includes('TEST &#39;STREET&#39; &lt;script&gt;'));
  assert.ok(!html.includes('<script>'));
  assert.ok(!html.includes('href=') && !html.includes('style='));
  for (const key of ['name', 'street', 'postalCode', 'city', 'country', 'email']) {
    const incomplete = structuredClone(facts);
    incomplete.operator[key] = '';
    assert.equal(senderFooterLine(incomplete), '', key);
  }
  for (const mailer of ['trial-lifecycle', 'course-reminder', 'activation-lifecycle', 'send-welcome-email', 'send-campaign', 'daily-sentence']) {
    const source = read(`netlify/functions/${mailer}.mjs`);
    assert.match(source, /import \{ senderFooterLine \} from '\.\/_shared\/senderFooter\.mjs'/);
    assert.equal((source.match(/\$\{senderFooterLine\(\)\}/g) || []).length, 1, mailer);
    assert.match(source, /export const handler\b/);
  }
});

test('About has no invented people and its shared renderer escapes biographies and photo attributes', () => {
  assert.equal(peopleBlockHtml(), peopleBlockHtml(PEOPLE));
  assert.equal(peopleBlockHtml([]), '');
  assert.equal(peopleBlockHtml([{ name: 'TEST_NAME', role: '', bio: '' }]), '');
  const person = { name: '<TEST_NAME>', role: 'TEST_ROLE', bio: '<script>TEST_BIO</script>', roleDe: 'TEST_ROLLE', bioDe: 'TEST_BESCHREIBUNG', photoPath: '/images/test".jpg' };
  const html = peopleBlockHtml([person]);
  assert.ok(html.includes('&lt;TEST_NAME&gt;'));
  assert.ok(html.includes('&lt;script&gt;TEST_BIO&lt;/script&gt;'));
  assert.ok(html.includes('src="/images/test&quot;.jpg"'));
  assert.ok(peopleBlockHtml([person], 'de').includes('TEST_BESCHREIBUNG'));
  assert.ok(!peopleBlockHtml([{ ...person, photoPath: '//example.invalid/photo' }]).includes('<img'));
  assert.match(read('src/pages/UeberUnsPage.jsx'), /<PeopleBlock \/>/);
  assert.match(read('scripts/prerender-spa-routes.mjs'), /\$\{peopleBlockHtml\(\)\}/);
});

test('all four legal pages are required built output, and legal links are gated on both checkout surfaces', () => {
  const checker = read('scripts/check-built-html.mjs');
  assert.match(checker, /\.\.\.LEGAL_PAGE_PATHS/);
  assert.match(checker, /checkLegalHtml\(page, html, legalReleaseStatus\(\)\.released\)/);
  for (const path of LEGAL_PAGE_PATHS) {
    const route = path.replace('/index.html', '');
    assert.ok(read(`astro-site/src/pages/${route}.astro`).length);
  }
  for (const item of SALE_LEGAL_LINKS) {
    assert.equal(item.kind, 'static');
    assert.ok(item.href.endsWith('/'));
    assert.ok(!read('src/App.jsx').includes(`path="${item.href.slice(0, -1)}"`));
  }
  assert.match(read('src/data/navigation.js'), /isLegalReleaseReady \? SALE_LEGAL_LINKS : \[\]/);
  assert.match(read('src/components/SaleLegalLinks.jsx'), /if \(!isLegalReleaseReady\) return null/);
  assert.match(read('src/pages/SubscriptionPage.jsx'), /<SaleLegalLinks \/>/);
  assert.match(read('astro-site/src/components/CourseCheckout.astro'), /if \(isLegalReleaseReady\)/);
});

test('built-output guards reject leaked drafts and premature links, and require real released text', () => {
  for (const path of LEGAL_PAGE_PATHS) {
    const canonical = `<link rel="canonical" href="https://deutsch-meister.de/${path.replace('index.html', '')}">`;
    const blocked = `${canonical}<meta name="robots" content="noindex,follow"><div data-legal-unavailable>Unavailable</div>`;
    const released = `${canonical}<div data-legal-content>Approved text</div>`;
    assert.deepEqual(checkLegalHtml(path, blocked, false), []);
    assert.deepEqual(checkLegalHtml(path, released, true), []);
    assert.ok(checkLegalHtml(path, released, false).length > 0);
    assert.ok(checkLegalHtml(path, blocked, true).length > 0);
    assert.ok(checkLegalHtml(path, blocked.replace('noindex', 'index'), false).length > 0);
    assert.ok(checkLegalHtml(path, blocked + '<div data-legal-content>draft</div>', false).length > 0);
  }
  assert.ok(checkLegalHtml('index.html', '<a href="/widerruf/">policy</a>', false).length > 0);
  assert.ok(checkLegalHtml('index.html', '<a href="/verkaufsbedingungen/">policy</a>', false).length > 0);
  for (const item of SALE_LEGAL_LINKS) {
    for (const href of [item.href, `https://deutsch-meister.de${item.href}?from=checkout#policy`]) {
      const html = `<A class="policy" HREF = '${href}'>policy</A>`;
      assert.deepEqual(checkLegalHtml('index.html', html, false), ['sale legal links must stay hidden until owner release']);
      assert.deepEqual(checkLegalHtml('index.html', html, true), []);
    }
  }
});

test('static checkout inserts the registry links beside Buy only after legal release', () => {
  for (const legalReleased of [false, true]) {
    const buy = buyButton('test-product');
    const body = new FakeElement('body', {}, [buy]);
    runCourseCheckout({ body, signedIn: false, legalReleased });
    const navs = body.querySelectorAll('[aria-label="Purchase information"]');
    assert.equal(navs.length, legalReleased ? 1 : 0);
    if (legalReleased) {
      assert.equal(body.children[1], navs[0], 'purchase information follows its Buy button');
      assert.deepEqual(navs[0].children.map((link) => ({ href: link.href, label: link.textContent })),
        SALE_LEGAL_LINKS.map((item) => ({ href: item.href, label: item.labelEn })));
    }
  }
});

test('sitemaps exclude every unreleased legal page and include them only after release', () => {
  for (const path of LEGAL_PAGE_PATHS) {
    const url = `${SITE}/${path.replace('index.html', '')}`;
    assert.equal(makeSitemapFilter([], false)(url), false);
    assert.equal(makeSitemapFilter([], true)(url), true);
  }
});

test('operator facts are declared, byte-identical package copies', () => {
  const source = 'src/data/legal.js';
  for (const destination of ['astro-site/src/data/legal.js', 'netlify/functions/_shared/legal.mjs']) {
    assert.ok(SHARED_FILES.some(([from, to]) => from === source && to === destination));
    assert.equal(read(destination), read(source));
  }
});
