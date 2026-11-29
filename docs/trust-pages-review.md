# Track B — trust pages: owner and lawyer handoff

This is an uncommitted implementation for review. No operator identity, address, legal status, biography, reseller contracting entity or review evidence has been invented. All fact strings remain empty, decisions remain undecided, the people list is empty, and ownerReleased is false.

## Built by request point

1. The canonical facts now live in src/data/legal.js. Its declared byte-identical twins are astro-site/src/data/legal.js and netlify/functions/_shared/legal.mjs, registered in scripts/shared-files.mjs. legalReleaseStatus reports operator completeness, all-facts completeness, review completeness, explicit owner approval, effective release and missing fields. Only the canonical source should be edited. Copies were maintained with file operations; no sync script was invoked.
2. All four legal URLs remain built, but while blocked they return an honest unavailable notice and a support link. Their legal bodies are excluded from the output, rather than displayed with blank identity fields. They remain noindex and outside the sitemap. This preserves reachable old URLs and a contact path while avoiding the suggestion that an unfinished draft is the operative policy. This notice does not supply the missing legally required information. Existing privacy/imprint footer links remain reachable. Sale-policy links are withheld. LegalUnavailable.astro, LegalPage.astro, both existing pages, sitemapFilter.js, check-built-html.mjs, legal-built-checks.mjs and check-legal-release.mjs implement the gate. The discovery MANIFEST is retained and its REQUIRED inputs now include all four legal pages; no existing check or required route was removed.
3. Added German draft sources at /widerruf/ and /verkaufsbedingungen/, with English navigation labels explicitly marked DE and German document language. The withdrawal draft covers the ordinary withdrawal period, declaration, consequences, digital-content early expiry conditions, and a model declaration. It makes no claim that merely buying or logging in forfeits rights. The terms distinguish the operator from the actual Lemon Squeezy reseller, one-time course purchase from the separate subscription, and describe account association and order/refund processing. There are no retyped prices or new guarantees. PRICE_TAX_NOTE_DE comes from pricing.js. New links enter the shared footer registry only after release. SaleLegalLinks.jsx is on SubscriptionPage; CourseCheckout.astro inserts the same links beside static purchase buttons only after release. The new routes are Astro files, not SPA routes: static files are discovered by merge-site-builds, require trailing slashes, and must not get SPA rewrites or React routes. No draft URL was added to public/sitemap-spa.xml.
4. src/data/people.js holds the empty PEOPLE list. peopleBlockHtml in src/lib/peopleBlock.js escapes owner-supplied values and is used by PeopleBlock.jsx and the About prerender. The prior anonymous block headed “Who is behind DeutschMeister” is replaced with this conditional block. Nothing from it appears with an empty list. Existing marketing claims elsewhere were left unchanged.
5. netlify/functions/_shared/senderFooter.mjs adds escaped name/legal form and full postal address only when all applicable operator facts are complete. This does not require publication of the legal pages or reseller/privacy evidence. It returns the empty string for incomplete operator facts. It is called in the existing footers of trial-lifecycle.mjs, course-reminder.mjs, activation-lifecycle.mjs, send-welcome-email.mjs, send-campaign.mjs and daily-sentence.mjs. Existing callers of welcomeHtml also inherit it. Bodies, subjects, sending audiences, schedules, flags, auth, unsubscribe logic and v1 handlers are unchanged.
6. Pricing and marketing claim sources were searched and left unchanged. Exact source lines and rendering references are below.

## Owner form — enter each fact once

Use src/data/legal.js for items 1–13. Examples describe formats, not real people or businesses. A conditional detail can stay empty after its applicability decision is explicitly false.

1. Operator type and full legal name: individual or legal-entity; full given/family names or the entity's exact registered name. Appears in imprint, privacy, terms and mail footer; an About entry can reference LEGAL.operator.name.
2. Entity legal form and representative, if an entity: exact registered form and representative's full name. Appears in imprint; legal form also appears in terms and mail.
3. Postal address: separate street/house number, postal code, city and written-out country. Appears in imprint, privacy, terms and mail.
4. Contact: a monitored email in local-part@domain format; optional phone as +country-code number. Email appears in imprint/privacy/terms, phone in imprint.
5. Register: explicitly true/false for registration; if true, register/court or authority name and exact register number. Appears in imprint.
6. VAT identification: explicitly true/false; if true, the VAT ID in the issuing country's format. Do not enter a personal tax number. Appears in imprint.
7. Licensed activity: explicitly true/false; if true, full supervisory-authority details. Appears in imprint.
8. Regulated profession: explicitly true/false; if true, chamber, exact title, country awarding that title, and HTTPS URL of the applicable professional rules. Appears in imprint.
9. Responsible editor: explicitly true/false; if true, full name and a true/false decision about using the operator address, plus full alternative address if different. Appears in imprint.
10. Dispute resolution: a lawyer-approved sentence on participation/obligation and the relevant body, plus YYYY-MM-DD for verification of prior year-end employee-count conditions. The sentence appears in imprint; the date is release evidence.
11. Actual reseller: legal entity name and full postal address from this store's checkout/receipt, verified withdrawal recipient email, HTTPS withdrawal-function URL and HTTPS applicable terms URL. Appears in withdrawal/terms. The brand “Lemon Squeezy” does not identify the contracting entity sufficiently to fill these automatically.
12. Privacy decisions, as approved plain-language text: account/learning legal basis, AI legal basis, payment legal basis, email legal bases; hosting/log retention and locations; AI/audio/transcript retention; account/learning deletion periods; payment/accounting retention; analytics retention; provider-by-provider regions/DPAs/transfer safeguards; competent data-protection authority name/contact details. These eleven fields appear in the matching privacy sections.
13. Evidence and approval: YYYY-MM-DD for operator-record verification, production privacy verification, actual checkout/withdrawal verification, and completion of review of all four final texts. Set ownerReleased to the boolean true only following explicit owner approval. These control release; the final review date also appears in privacy. Filling dates is not a substitute for doing the review or fixing the checkout.
14. Optional About people, in src/data/people.js: each person's full display name, role, one or two factual biography sentences, optional local photo path such as /images/<file>.webp, and optional German role/biography (roleDe/bioDe). For the operator, reference LEGAL.operator.name instead of retyping it. Confirm publication/photo permission. Appears only in the About block. Leaving PEOPLE empty is valid.

## Lawyer review and unresolved external facts

Every sentence of all four legal texts, their legal headings/metadata, the owner-written privacy fields and dispute statement requires final review. The full paragraph/list-item inventory below quotes the actual source, with field interpolations retained so no missing facts look real. It includes unchanged privacy assertions: they are draft assertions, not newly verified legal conclusions.

In particular, review digital-content versus digital-service classification for each offer; who the actual seller/withdrawal recipient is; contract-formation information and how these site terms interact with reseller terms; statutory withdrawal wording and model declaration; all early-expiry conditions, separate express consent and durable contract confirmation; and the live reseller withdrawal function. The code change does not configure Lemon Squeezy's hosted checkout or implement a new withdrawal endpoint. Do not record checkoutWithdrawalVerifiedAt without confirming the actual flow.

Reference material checked during drafting: [BGB §356](https://www.gesetze-im-internet.de/bgb/__356.html), [BGB §312f](https://www.gesetze-im-internet.juris.de/bgb/__312f.html), [BGB §357](https://www.gesetze-im-internet.de/bgb/__357.html), [BGB §356a](https://www.gesetze-im-internet.de/bgb/__356a.html), and [EGBGB model withdrawal information](https://www.gesetze-im-internet.de/bgbeg/art_253anlage_1.html). These are drafting references for counsel, not an assertion that this implementation is legally sufficient.

Review the unchanged price-saving reference prices/time window, “best” and “10 times” statements, and accompanying comparisons/speed assertions in the inventory below. No evidence supporting these advertising claims was added in this task.

## Verification boundary

Tests were added in tests/trust-pages.test.mjs and existing consent/navigation/index-budget tests updated. The cases cover incomplete and complete facts, conditional disclosures, explicit approval, malformed dates/URLs, escaped sender/people output, all six footer call sites, static/prerender people wiring, gated checkout links, required built routes, leaked draft output, and sitemap behavior before and after release. Fixtures allow the real operator data and PEOPLE list to be filled later.

No tests, builds, repository scripts, sync generators or browser rendering were run, per the task restriction. No mail was sent, dashboard changed, production state claimed or commit created. Runtime, visual and CI verification remains pending outside this sandbox. The current code cannot supply the unknown operator facts or prove the reseller's actual checkout behavior.

Source investigation distinguished three alternatives: missing legal source pages (excluded: both existed), noindex hiding the draft from people (excluded: it only affects indexing and both pages rendered their bodies), and completeness amounting to approval (excluded: there was no explicit owner-release flag). The supported source-level chain was empty facts → publicly rendered draft bodies, with noindex only limiting indexing; an unconditional imprint draft banner would also survive filling the old facts. No live reproduction was performed under the execution restriction.

## Exact claim source lines

The savings wording is generated: A1.1 selects 80; the other known levels select 50. There is no separate literal “save 80%” in a page. The claim includes reference-price/date text from the unchanged coursePriceLine template. Function-local pricing copies contain the same producer even where not directly rendered by a mailer. The annual-saving metadata and validated-coupon saving text are included for completeness and distinguished from the headline launch claim.

### src/data/pricing.js

~~~text
src/data/pricing.js:14 — // "€0.33/day", "€0.22/day", "€6.67/month" and "Save 33%" were typed by hand in
~~~


~~~text
src/data/pricing.js:79 — export const YEARLY_SAVING_PERCENT = Math.floor(
~~~


~~~text
src/data/pricing.js:143 — export const launchDiscountPercent = (level) => regularPrice(level) == null ? 0 : String(level).toLowerCase() === 'a1.1' ? 80 : 50;
~~~


~~~text
src/data/pricing.js:154 — ? `${money(currentPrice(level, now))} · Einführungspreis bis 31. Januar 2027 · danach ${money(regularPrice(level))} ab 1. Februar 2027 (${launchDiscountPercent(level)} % gespart)`
~~~


~~~text
src/data/pricing.js:155 — : `${money(currentPrice(level, now))} · launch price until 31 January 2027 · then ${money(regularPrice(level))} from 1 February 2027 (save ${launchDiscountPercent(level)}%)`;
~~~


~~~text
src/data/pricing.js:304 — savingPercent: YEARLY_SAVING_PERCENT,
~~~

### astro-site/src/data/pricing.js

~~~text
astro-site/src/data/pricing.js:14 — // "€0.33/day", "€0.22/day", "€6.67/month" and "Save 33%" were typed by hand in
~~~


~~~text
astro-site/src/data/pricing.js:79 — export const YEARLY_SAVING_PERCENT = Math.floor(
~~~


~~~text
astro-site/src/data/pricing.js:143 — export const launchDiscountPercent = (level) => regularPrice(level) == null ? 0 : String(level).toLowerCase() === 'a1.1' ? 80 : 50;
~~~


~~~text
astro-site/src/data/pricing.js:154 — ? `${money(currentPrice(level, now))} · Einführungspreis bis 31. Januar 2027 · danach ${money(regularPrice(level))} ab 1. Februar 2027 (${launchDiscountPercent(level)} % gespart)`
~~~


~~~text
astro-site/src/data/pricing.js:155 — : `${money(currentPrice(level, now))} · launch price until 31 January 2027 · then ${money(regularPrice(level))} from 1 February 2027 (save ${launchDiscountPercent(level)}%)`;
~~~


~~~text
astro-site/src/data/pricing.js:304 — savingPercent: YEARLY_SAVING_PERCENT,
~~~

### netlify/functions/_shared/pricing.mjs

~~~text
netlify/functions/_shared/pricing.mjs:14 — // "€0.33/day", "€0.22/day", "€6.67/month" and "Save 33%" were typed by hand in
~~~


~~~text
netlify/functions/_shared/pricing.mjs:79 — export const YEARLY_SAVING_PERCENT = Math.floor(
~~~


~~~text
netlify/functions/_shared/pricing.mjs:143 — export const launchDiscountPercent = (level) => regularPrice(level) == null ? 0 : String(level).toLowerCase() === 'a1.1' ? 80 : 50;
~~~


~~~text
netlify/functions/_shared/pricing.mjs:154 — ? `${money(currentPrice(level, now))} · Einführungspreis bis 31. Januar 2027 · danach ${money(regularPrice(level))} ab 1. Februar 2027 (${launchDiscountPercent(level)} % gespart)`
~~~


~~~text
netlify/functions/_shared/pricing.mjs:155 — : `${money(currentPrice(level, now))} · launch price until 31 January 2027 · then ${money(regularPrice(level))} from 1 February 2027 (save ${launchDiscountPercent(level)}%)`;
~~~


~~~text
netlify/functions/_shared/pricing.mjs:304 — savingPercent: YEARLY_SAVING_PERCENT,
~~~

### netlify/functions/_shared/data/pricing.js

~~~text
netlify/functions/_shared/data/pricing.js:14 — // "€0.33/day", "€0.22/day", "€6.67/month" and "Save 33%" were typed by hand in
~~~


~~~text
netlify/functions/_shared/data/pricing.js:79 — export const YEARLY_SAVING_PERCENT = Math.floor(
~~~


~~~text
netlify/functions/_shared/data/pricing.js:143 — export const launchDiscountPercent = (level) => regularPrice(level) == null ? 0 : String(level).toLowerCase() === 'a1.1' ? 80 : 50;
~~~


~~~text
netlify/functions/_shared/data/pricing.js:154 — ? `${money(currentPrice(level, now))} · Einführungspreis bis 31. Januar 2027 · danach ${money(regularPrice(level))} ab 1. Februar 2027 (${launchDiscountPercent(level)} % gespart)`
~~~


~~~text
netlify/functions/_shared/data/pricing.js:155 — : `${money(currentPrice(level, now))} · launch price until 31 January 2027 · then ${money(regularPrice(level))} from 1 February 2027 (save ${launchDiscountPercent(level)}%)`;
~~~


~~~text
netlify/functions/_shared/data/pricing.js:304 — savingPercent: YEARLY_SAVING_PERCENT,
~~~

### src/data/marketing.js

~~~text
src/data/marketing.js:272 — export const PROMISE_LINE = 'The best online German courses. 10 times more efficient.';
~~~


~~~text
src/data/marketing.js:274 — 'In a group class you wait for your turn. Here every minute is yours: you write and speak, and each answer is checked in seconds.';
~~~


~~~text
src/data/marketing.js:276 — export const PROMISE_START_AR = 'وعدنا تعلّم أكثر كفاءة عبر الإنترنت، فكل دقيقة لك للكتابة والتحدّث مع التحقّق من كل إجابة خلال ثوانٍ.';
~~~

### astro-site/src/data/marketing.js

~~~text
astro-site/src/data/marketing.js:272 — export const PROMISE_LINE = 'The best online German courses. 10 times more efficient.';
~~~


~~~text
astro-site/src/data/marketing.js:274 — 'In a group class you wait for your turn. Here every minute is yours: you write and speak, and each answer is checked in seconds.';
~~~


~~~text
astro-site/src/data/marketing.js:276 — export const PROMISE_START_AR = 'وعدنا تعلّم أكثر كفاءة عبر الإنترنت، فكل دقيقة لك للكتابة والتحدّث مع التحقّق من كل إجابة خلال ثوانٍ.';
~~~

### src/config/lemonsqueezy.js

~~~text
src/config/lemonsqueezy.js:34 — savings: `${PLANS.yearly.savingPercent}%`,
~~~

### src/components/CouponField.jsx

~~~text
src/components/CouponField.jsx:22 — ? `✓ ${label}: Sie sparen ${money(result.discount)}, Preis im Checkout ${money(result.final)}`
~~~


~~~text
src/components/CouponField.jsx:23 — : `✓ ${label}: you save ${money(result.discount)}, price at checkout ${money(result.final)}`;
~~~

## Claim rendering sites (exact source references)

~~~text
astro-site/src\lib\coursePriceDisplay.js:1:import { coursePriceLine, courseOffer, LAUNCH_ENDS_AT } from '../data/pricing.js';
~~~


~~~text
astro-site/src\lib\coursePriceDisplay.js:9:      node.textContent = coursePriceLine(node.dataset.coursePriceDisplay, Date.now(), node.dataset.priceLanguage);
~~~


~~~text
src\config\lemonsqueezy.js:34:      savings: `${PLANS.yearly.savingPercent}%`,
~~~


~~~text
astro-site/src\components\concept\Ladder.astro:15:      <h2>{course.code} course</h2><p class="c4-price"><strong><CoursePrice level={level} /></strong><span>pay once</span></p>
~~~


~~~text
astro-site/src\data\pricing.js:148:export const coursePriceLine = (level, now = Date.now(), language = 'en') => {
~~~


~~~text
astro-site/src\data\pricing.js:149:  if (language === 'ar') return coursePriceLineAr(level, now);
~~~


~~~text
astro-site/src\data\pricing.js:158:export const coursePriceLineAr = (level, now = Date.now()) => {
~~~


~~~text
astro-site/src\data\offers.js:21:  COURSES as EXAM_COURSES, eur, productKeyForLevel, currentPrice, coursePriceLine,
~~~


~~~text
astro-site/src\data\offers.js:58:    get priceLabel() { return course ? coursePriceLine(level) : null; },
~~~


~~~text
astro-site/src\components\concept\Offers.astro:5:<Ladder illustrated={illustrated} />
~~~


~~~text
astro-site/src\components\CoursePrice.astro:2:import { regularPrice, eur, deEur, coursePriceLine, LAUNCH_ENDS_AT } from '../data/pricing.js';
~~~


~~~text
astro-site/src\components\CoursePrice.astro:8:  <span data-price-fallback>{language === 'ar' ? coursePriceLine(level, Date.parse(LAUNCH_ENDS_AT) + 1000, language) : <>{fallback} ? {language === 'de' ? 'ab 1. Februar 2027' : 'from 1 February 2027'}</>}</span>
~~~


~~~text
astro-site/src\components\CoursePrice.astro:9:  <template data-build-price>{coursePriceLine(level, Date.now(), language)}</template>
~~~


~~~text
astro-site/src\data\marketing.js:272:export const PROMISE_LINE = 'The best online German courses. 10 times more efficient.';
~~~


~~~text
astro-site/src\data\marketing.js:276:export const PROMISE_START_AR = 'وعدنا تعلّم أكثر كفاءة عبر الإنترنت، فكل دقيقة لك للكتابة والتحدّث مع التحقّق من كل إجابة خلال ثوانٍ.';
~~~


~~~text
astro-site/src\components\concept\OfferPage.astro:41:    <PromiseBand />
~~~


~~~text
astro-site/src\components\concept\PromiseBand.astro:3:import { PROMISE_LABEL, PROMISE_LINE, PROMISE_REASON } from '../../data/marketing.js';
~~~


~~~text
astro-site/src\components\concept\PromiseBand.astro:8:    <h2 id="promise-h">{PROMISE_LINE}</h2>
~~~


~~~text
astro-site/src\pages\index.astro:9:import { PROMISE_LINE, PROMISE_REASON } from '../data/marketing.js';
~~~


~~~text
astro-site/src\pages\index.astro:37:        <p class="c4-promise-line"><strong>{PROMISE_LINE}</strong> {PROMISE_REASON}</p>
~~~


~~~text
astro-site/src\pages\pricing.astro:20:  <PromiseBand />
~~~


~~~text
astro-site/src\pages\pricing.astro:23:    <section aria-label="Course prices"><Ladder illustrated /></section>
~~~


~~~text
astro-site/src\pages\courses\[level].astro:56:      <aside class="c4-level-price" aria-label="Course purchase"><p class="c4-price"><strong><CoursePrice level={level} /></strong></p><ul class="c4-checks"><li>Pay once for this course only</li><li>Yours to keep</li><li>{COURSE_PRO_MONTHS} months of AI tools included</li></ul>{isFree && <p>Lektion 1 is free, with no account needed. <a href="/course/a1.1">Try Lektion 1 ?</a></p>}<PurchaseDoor level={level} surface="level_hero" /><p class="c4-small c4-tax-note">{PRICE_TAX_NOTE}</p></aside>
~~~


~~~text
astro-site/src\pages\ar\index.astro:5:import { FREE_LEKTION_LABEL, FREE_LEVEL_LABEL, PROMISE_START_AR, COURSE_PAYMENT_REASSURANCE_AR } from '../../data/marketing.js';
~~~


~~~text
astro-site/src\pages\ar\index.astro:16:    <p class="c4-promise-line">{PROMISE_START_AR}</p>
~~~


~~~text
astro-site/src\pages\ar\index.astro:26:        <p><CoursePrice level="a1.1" language="ar" /></p>
~~~


~~~text
astro-site/src\pages\courses\index.astro:25:          : <><p>{r.level === 'a1.1' ? 'Say your name, talk about yourself, and start simple conversations.' : 'Find your way, look for a flat, make plans, and handle typical daily life in German.'}</p><p class="c4-card-price"><strong><CoursePrice level={r.level} /></strong> once</p><a href={r.href} class="c4-button c4-button-outline">See the course →</a>{r.level === 'a1.1' && <a href="/course/a1.1" class="c4-text-link">Try Lektion 1 free →</a>}</>}
~~~


~~~text
src\components\CoursePrice.jsx:2:import { coursePriceLine, LAUNCH_ENDS_AT } from '../data/pricing.js';
~~~


~~~text
src\components\CoursePrice.jsx:28:  return <span data-launch-ends-at={LAUNCH_ENDS_AT}>{coursePriceLine(level, now, language)}</span>;
~~~


~~~text
astro-site/src\pages\courses\a1-exam-pack.astro:4:<OfferPage productKey="a1_exam_pack" />
~~~


~~~text
src\components\LockedContentOverlay.jsx:34:        <p className="my-4"><CoursePrice level={level} language={i18n.language} /></p>
~~~


~~~text
src\components\CouponField.jsx:22:    ? `✓ ${label}: Sie sparen ${money(result.discount)}, Preis im Checkout ${money(result.final)}`
~~~


~~~text
src\components\course\CourseOfferCard.jsx:26:    <p className="mt-4 font-bold text-ink"><CoursePrice level={level} language={lang} /></p>
~~~


~~~text
src\components\LevelTest\LevelTestResults.jsx:17:import { coursePriceLine, PRICE_TAX_NOTE } from '../../data/pricing.js';
~~~


~~~text
src\components\LevelTest\LevelTestResults.jsx:96:    ticketLine: `Your stop: ${station.code} · ${coursePriceLine(station.level, priceNow)} · ${stationStatusLine(station)}`,
~~~


~~~text
src\components\speaking\SpeakingLimitOffer.jsx:18:    {course ? <><p>{course.name}: <CoursePrice level={offer.level} /></p><p data-price-tax-note>{PRICE_TAX_NOTE}</p><p>{course.proMonths} months of AI tools included, with {SPEAKING_LINE}.</p><Button to={offer.courseHref} className="mt-4">Get the {course.code} course</Button></>
~~~


~~~text
src\data\marketing.js:272:export const PROMISE_LINE = 'The best online German courses. 10 times more efficient.';
~~~


~~~text
src\data\marketing.js:276:export const PROMISE_START_AR = 'وعدنا تعلّم أكثر كفاءة عبر الإنترنت، فكل دقيقة لك للكتابة والتحدّث مع التحقّق من كل إجابة خلال ثوانٍ.';
~~~


~~~text
src\data\offers.js:21:  COURSES as EXAM_COURSES, eur, productKeyForLevel, currentPrice, coursePriceLine,
~~~


~~~text
src\data\offers.js:58:    get priceLabel() { return course ? coursePriceLine(level) : null; },
~~~


~~~text
src\pages\CourseCompletePage.jsx:210:                    {step.station && <p className="mt-2 font-data text-[0.75rem] text-graphite">{de ? `${nextCode} ist verfügbar.` : stationStatusLine(step.station)} · <CoursePrice level={step.station.level} language={de ? 'de' : 'en'} /></p>}
~~~


~~~text
src\pages\CurriculumHomePage.jsx:278:                  {' '}<CoursePrice level={level} language={lang} />
~~~


~~~text
src\data\pricing.js:148:export const coursePriceLine = (level, now = Date.now(), language = 'en') => {
~~~


~~~text
src\data\pricing.js:149:  if (language === 'ar') return coursePriceLineAr(level, now);
~~~


~~~text
src\data\pricing.js:158:export const coursePriceLineAr = (level, now = Date.now()) => {
~~~


~~~text
src\pages\SignupPage.jsx:33:import { COURSES, PLANS, LEVEL_COURSES, courseForProduct, currentPrice, coursePriceLine, eur } from '../data/pricing.js';
~~~


~~~text
src\pages\SignupPage.jsx:47:    return { label: course.name, price, priceLine: level ? coursePriceLine(level, now) : eur(price), once: true };
~~~


~~~text
src\pages\SignupPage.jsx:252:                Then your checkout for <strong>{purchase.label}</strong> — {purchase.priceLine}
~~~


~~~text
src\pages\SubscriptionPage.jsx:460:                {' '}<CoursePrice level={leadCourse.levels[0]} language={i18n.language} />
~~~


~~~text
src\pages\SubscriptionPage.jsx:484:                      <CoursePrice level={firstLevel} language={i18n.language} />
~~~

## Legal text inventory — every sentence in these blocks requires review
### astro-site/src/pages/impressum.astro
- Line 38: {LEGAL.operator.name} {LEGAL.operator.legalForm && `, ${LEGAL.operator.legalForm}`} {LEGAL.operator.representative && <>Vertreten durch: {LEGAL.operator.representative} } {LEGAL.operator.street} {[LEGAL.operator.postalCode, LEGAL.operator.city].join(' ')} {LEGAL.operator.country}
- Line 50: E-Mail: {LEGAL.operator.email} {LEGAL.operator.phone && <> Telefon: {LEGAL.operator.phone} }
- Line 59: {LEGAL.operator.registerName && <>Register: {LEGAL.operator.registerName} } {LEGAL.operator.registerNumber && <>Registernummer: {LEGAL.operator.registerNumber} } {LEGAL.operator.vatId && <>Umsatzsteuer-ID: {LEGAL.operator.vatId} }
- Line 70: {LEGAL.operator.supervisoryAuthority}
- Line 77: Kammer: {LEGAL.operator.chamber} Berufsbezeichnung: {LEGAL.operator.professionalTitle} Verliehen in: {LEGAL.operator.professionalTitleCountry} Berufsrechtliche Regelungen: {LEGAL.operator.professionalRulesUrl}
- Line 89: {LEGAL.editorial.responsibleName} {LEGAL.editorial.sameAddressAsOperator ? operatorAddress : LEGAL.editorial.address}
- Line 97: {LEGAL.disputeResolution.statement}
### astro-site/src/pages/privacy.astro
- Line 28: Applies to deutsch-meister.de
- Line 37: Controller: {LEGAL.operator.name} Address: {controllerAddress} Privacy email: {LEGAL.operator.email}
- Line 42: DeutschMeister is an online German-learning platform at deutsch-meister.de .
- Line 53: Email, authentication identifiers, progress, answers, and saved learning state to provide the service.
- Line 54: Basis: {LEGAL.privacy.accountBasis}
- Line 58: Sentences, transcripts, and task context to return analysis, speaking, writing, or answer feedback.
- Line 59: Basis: {LEGAL.privacy.aiBasis}
- Line 63: Online identifiers and usage events to understand and improve the product.
- Line 64: Basis: consent; optional analytics are not loaded before acceptance.
- Line 68: Order, customer, and entitlement metadata to process purchases and unlock access.
- Line 69: Basis: {LEGAL.privacy.paymentBasis}
- Line 73: Email address and delivery events for account messages and opted-in learning emails.
- Line 74: Basis: {LEGAL.privacy.emailBasis}
- Line 81: The website and server functions are delivered through Netlify. Hosting providers necessarily process technical request data such as IP address, time, requested URL, browser information, and error/security logs so the site can be delivered and protected. {LEGAL.privacy.hostingRetention}
- Line 91: Supabase provides authentication and database services. We process the email address and authentication identifiers associated with an account, plus learning progress, submitted answers, saved vocabulary, and access status generated while the service is used. Read Supabase’s privacy information .
- Line 102: When you actively use Sentence X-Ray, AI speaking, writing evaluation, or AI answer explanations, the text you submit and the context needed to answer it are sent from our servers to the relevant AI provider. The repository currently integrates Anthropic for language feedback and OpenAI for speech processing. Account passwords and card details are not part of these requests. Speaking audio is processed to create a transcript; the product is designed to keep the transcript and evaluation, not the audio file.
- Line 111: Do not enter sensitive personal information into learning prompts. {LEGAL.privacy.aiRetention}
- Line 118: Google Analytics 4 and PostHog are optional. Their scripts load only after you choose “Accept” in the consent banner. If you decline, the product does not initialize those analytics tools. The preference itself is saved in your browser’s local storage as dm_cookie_consent so the site can remember your choice.
- Line 132: 
- Line 137: Lemon Squeezy acts as merchant of record for paid access. Payment details are entered with Lemon Squeezy; DeutschMeister receives order, customer, subscription, and entitlement metadata needed to grant or remove access. Read Lemon Squeezy’s privacy information .
- Line 147: Resend delivers account and service messages and, where requested, learning emails. Optional messages include an unsubscribe path. Read Resend’s privacy information .
- Line 156: The service is designed to send the named providers only the information needed for their role. Some providers operate from or use infrastructure outside the European Economic Area. {LEGAL.privacy.internationalTransfers}
- Line 165: {LEGAL.privacy.accountRetention} {LEGAL.privacy.paymentRetention} {LEGAL.privacy.analyticsRetention}
- Line 172: Depending on the circumstances, you may request access, correction, deletion, restriction, or portability of your personal data, and object to certain processing. You may withdraw consent at any time without affecting processing that was lawful before withdrawal. Email {LEGAL.operator.email} . We respond without undue delay and normally within one month; identity may need to be confirmed before account data is disclosed or deleted.
- Line 181: You also have the right to complain to a competent data-protection supervisory authority. {LEGAL.privacy.supervisoryAuthority}
- Line 189: This notice will be updated when data uses, providers, or legal requirements change. Material changes will be communicated in an appropriate way. Last reviewed: {LEGAL.verification.legalReviewCompletedAt}.
### astro-site/src/pages/widerruf.astro
- Line 15: Als Verbraucher können Sie Ihre Vertragserklärung zum Kauf digitaler Kursinhalte innerhalb von vierzehn Tagen ohne Begründung widerrufen.
- Line 16: Die Frist beginnt mit dem Vertragsschluss, jedoch nicht vor der vorgeschriebenen Belehrung über Ihr Widerrufsrecht.
- Line 17: Richten Sie Ihren Widerruf als eindeutige Erklärung, etwa per E-Mail oder Brief, an den im Checkout genannten Verkäufer: {LEGAL.reseller.name}, {LEGAL.reseller.address}, E-Mail: {LEGAL.reseller.withdrawalEmail} .
- Line 18: Für die Fristwahrung genügt es, die Erklärung vor Fristablauf abzusenden.
- Line 19: Das folgende Formular ist eine mögliche Vorlage; seine Verwendung ist freiwillig.
- Line 20: Die elektronische Widerrufsfunktion des Verkäufers erreichen Sie hier: Vertrag widerrufen .
- Line 24: Bei einem wirksamen Widerruf erstattet der Verkäufer die erhaltenen Zahlungen unverzüglich, spätestens binnen vierzehn Tagen nach Eingang Ihrer Erklärung.
- Line 25: Die Erstattung erfolgt über das ursprüngliche Zahlungsmittel, sofern Sie keiner anderen kostenfreien Rückzahlung ausdrücklich zugestimmt haben.
- Line 26: Nach dem Widerruf dürfen Sie die betroffenen digitalen Inhalte nicht weiter nutzen oder Dritten bereitstellen.
- Line 30: Bei kostenpflichtigen digitalen Inhalten ohne körperlichen Datenträger kann Ihr Widerrufsrecht vorzeitig erlöschen, wenn der Verkäufer mit der Bereitstellung begonnen hat, nachdem Sie dem Beginn vor Ablauf der Widerrufsfrist ausdrücklich zugestimmt und bestätigt haben, dass Sie dadurch mit Beginn der Vertragserfüllung Ihr Widerrufsrecht verlieren, und Ihnen die Vertragsbestätigung nach § 312f BGB zur Verfügung gestellt wurde.
- Line 31: Ein Kauf oder ein erster Login allein ersetzt diese Voraussetzungen nicht.
- Line 35: Wenn Sie widerrufen möchten, können Sie folgende Angaben an {LEGAL.reseller.name}, {LEGAL.reseller.address}, {LEGAL.reseller.withdrawalEmail} senden:
- Line 37: Hiermit widerrufe ich den von mir abgeschlossenen Vertrag über den Kauf folgender digitaler Inhalte: …
- Line 38: Bestellt am: … / Bestellnummer (falls vorhanden): …
- Line 39: Name und Anschrift des Verbrauchers: …
- Line 40: Datum: … / Unterschrift (nur bei einer Mitteilung auf Papier): …
### astro-site/src/pages/verkaufsbedingungen.astro
- Line 14: DeutschMeister wird von {LEGAL.operator.name}{LEGAL.operator.legalForm && `, ${LEGAL.operator.legalForm}`} betrieben, erreichbar unter {LEGAL.operator.street}, {LEGAL.operator.postalCode} {LEGAL.operator.city}, {LEGAL.operator.country}, {LEGAL.operator.email} .
- Line 15: Die Zahlung für einmalige Kurskäufe wird über Lemon Squeezy als Wiederverkäufer und Merchant of Record abgewickelt.
- Line 16: Verkäufer im Checkout ist {LEGAL.reseller.name}, {LEGAL.reseller.address}; dessen Verkaufsbedingungen sind dort zu beachten.
- Line 20: Diese Informationen betreffen einmalige Käufe digitaler Kursinhalte; das gesonderte KI-Abonnement ist davon zu unterscheiden.
- Line 21: Inhalte, enthaltene Funktionen und die jeweilige Zugangsdauer ergeben sich aus der Beschreibung des ausgewählten Produkts und der Bestellübersicht.
- Line 22: Die Preise finden Sie auf der Preisseite und im Checkout.
- Line 23: {PRICE_TAX_NOTE_DE}
- Line 27: Melden Sie sich vor dem Kauf in Ihrem DeutschMeister-Konto an; der Checkout wird diesem Konto zugeordnet.
- Line 28: Die Zahlungsdaten geben Sie bei Lemon Squeezy ein.
- Line 29: DeutschMeister verarbeitet die Bestellbestätigung von Lemon Squeezy und ordnet den gekauften Zugang dem Konto zu.
- Line 30: Bei einer gemeldeten Rückerstattung wird der Zugang aus dem betroffenen Kauf entzogen.
- Line 34: Hinweise zum gesetzlichen Widerruf finden Sie in der Widerrufsbelehrung .
- Line 35: Bei Fragen zum Kurszugang erreichen Sie den Betreiber unter {LEGAL.operator.email} .
### astro-site/src/components/LegalUnavailable.astro
- Line 5: {english ? 'This legal notice is not yet available.' : 'Diese rechtlichen Angaben sind noch nicht verfügbar.'}
- Line 6: {english ? 'The operator has not yet approved the required information. An approved legal notice is currently unavailable at this address.' : 'Die erforderlichen Angaben wurden vom Betreiber noch nicht freigegeben. Unter dieser Adresse ist derzeit keine freigegebene rechtliche Information verfügbar.'}

## Further transitive and server-side claim call sites

The support agent knowledge snapshot also produces the unchanged launch price line. These references include parent surfaces which render the shared components or station price labels; no sentence is retyped at those sites.

~~~text
astro-site/src\data\offers.js:58:    get priceLabel() { return course ? coursePriceLine(level) : null; },
~~~

~~~text
src\components\ExamSubscriptionGuard.jsx:82:    return <LockedContentOverlay level={resolved?.gateLevel} />;
~~~

~~~text
astro-site/src\pages\index.astro:57:      <Offers />
~~~

~~~text
netlify/functions/_shared\supportAgentLib.mjs:280:        level, ...price(currentPrice(level, Number(now))), terms_en: coursePriceLine(level, Number(now)), terms_de: coursePriceLine(level, Number(now), 'de'), buyable_now: !COMING_SOON_LEVELS.includes(level), url: courseUrl(level),
~~~

~~~text
src\data\offers.js:58:    get priceLabel() { return course ? coursePriceLine(level) : null; },
~~~

~~~text
src\components\LevelSubscriptionGuard.jsx:43:    return <LockedContentOverlay level={level} />;
~~~

~~~text
src\components\LevelSubscriptionGuard.jsx:49:    return <LockedContentOverlay level={level} />;
~~~

~~~text
src\pages\SpeakingPage.jsx:806:          <SpeakingLimitOffer offer={limitOffer} moment={limitMoment} />
~~~

~~~text
src\components\lesson\RecapStage.jsx:192:      {showOffer && <CourseOfferCard level={level} lektion={lektion} lang={lang} />}
~~~

## Static inspection evidence

SHA-256 matched across src/data/legal.js, astro-site/src/data/legal.js and netlify/functions/_shared/legal.mjs; SHA-256 also matched the two navigation files. git diff --check reported no whitespace errors. Diff inspection found no changes to the canonical pricing/marketing files or their existing twins. These are source checks only, not executed tests or rendered-output verification.

The newly referenced German tax-note sentence is imported from src/data/pricing.js; counsel must also review that source sentence:
~~~text
src/data/pricing.js:59 — export const PRICE_TAX_NOTE_DE = 'Alle Preise inkl. MwSt.';
~~~