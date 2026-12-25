// Guard suite for the links inside the trial and activation lifecycle emails.
// Run with `npm test`.
//
// Until 2026-10-04 only the daily sentence tagged its links (#176). The five
// lifecycle mails (trial_day3, trial_day6, trial_ended, activation_d1,
// activation_d4) linked to /analyze/, /pricing/, /level-test/ and the homepage
// untagged, so a click reached the site as "no referrer" or as a webmail host,
// and a trial reader who opened /pricing/ from the day-6 mail looked like
// untracked traffic. These tests pin, for every lifecycle kind:
//   1. every link into the site carries utm_source=email, utm_medium=lifecycle,
//      utm_campaign=<the kind, hyphenated> and its own utm_content;
//   2. the unsubscribe link is untouched: no tag, same function path, same
//      signed token;
//   3. every link opens the page this table names (a prerendered route with
//      its trailing slash, the course route without one) and the footer opens
//      the homepage. activation_d1's button opens Lektion 1 of the free course
//      since 2026-10-25 (the level test became a text link), and that path is
//      pinned to the SPA's own FIRST_LESSON_HREF. Since 2026-11-15 the buttons
//      of trial_day3, trial_ended and activation_d4 (they opened /analyze/ and
//      /pricing/) are signed continue links (continue.mjs): the page one opens
//      is its `dest`, the learner's next step, and Lektion 1 without one
//      (tests/continue-link.test.mjs runs the click);
//   4. the labels follow the naming rule and are fixed strings (no id, address
//      or date), so the same mail renders the same bytes;
//   5. public/attribution.js (the one classifier, run as-is under node:vm) reads
//      the tags back as source "email" without losing a label.
//
// Addresses and ids here are synthetic; no real recipient appears.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createHmac } from 'node:crypto';
import vm from 'node:vm';
import { coursePriceLine, LAUNCH_ENDS_AT } from '../src/data/pricing.js';
import { COURSE_PAYMENT_REASSURANCE } from '../src/data/marketing.js';

// The mailers read their secrets at import time and fail closed without them.
process.env.UNSUB_SECRET = 'test-only-unsub-secret';
delete process.env.SUPABASE_SERVICE_ROLE_KEY; // no live client in tests
delete process.env.LIFECYCLE_LATE_TRIAL_ENABLED;
const trial = await import('../netlify/functions/trial-lifecycle.mjs');
const activation = await import('../netlify/functions/activation-lifecycle.mjs');
const { EMAIL_LABEL, tagEmailLink } = await import('../netlify/functions/_shared/emailLinks.mjs');
const { isSocialHref } = await import('../netlify/functions/_shared/socialLinks.mjs');
const { FIRST_LESSON_HREF } = await import('../src/lib/firstRun.js');
const { EXAM_TRACKS } = await import('../src/data/examTracks.js');

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const SITE = 'https://deutsch-meister.de';
const USER_ID = '00000000-0000-4000-8000-000000000001';
const NOW = Date.UTC(2026, 10, 15, 8);
const CONTINUE = '/.netlify/functions/continue';
const { verifyContinue } = await import('../netlify/functions/continue.mjs');

// The expected campaign and the page behind each link (by utm_content) per
// kind, written out rather than derived, so a renamed kind or a moved link fails
// here instead of passing silently. `next: true`: the button is a signed
// continue link, and the page it opens is the link's signed destination.
const EXPECTED = {
  trial_day3: { render: trial.renderHtml, campaign: 'trial-day3', next: true, links: { cta: '/course/a1.1/l/1', footer: '/' } },
  trial_day6: { render: trial.renderHtml, campaign: 'trial-day6', links: { cta: '/subscription', footer: '/' } },
  trial_ended: { render: trial.renderHtml, campaign: 'trial-ended', next: true, links: { cta: '/course/a1.1/l/1', footer: '/' } },
  activation_d1: { render: activation.renderHtml, campaign: 'activation-d1', links: { cta: '/course/a1.1/l/1', 'level-test': '/level-test/', footer: '/' } },
  activation_d4: { render: activation.renderHtml, campaign: 'activation-d4', next: true, links: { cta: '/course/a1.1/l/1', footer: '/' } },
};

/** The page a link opens: a continue link's signed destination, else its own path. */
const opens = (url) => (url.pathname === CONTINUE ? url.searchParams.get('dest') : url.pathname);

// Social-channel links leave the site, so they carry no utm_* tags; they are
// pinned separately in tests/email-social.test.mjs and skipped here.
const hrefs = (html) => [...html.matchAll(/href="([^"]*)"/g)].map((m) => m[1]).filter((h) => !isSocialHref(h));
const isUnsubscribe = (href) => new URL(href).pathname === '/.netlify/functions/unsubscribe';

/** public/attribution.js run against a fake window, as tests/attribution.test.mjs does. */
function attribution() {
  const window = { localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, location: { search: '', pathname: '/' } };
  const ctx = { window, document: { referrer: '' }, URL, URLSearchParams, Date, JSON };
  vm.createContext(ctx);
  vm.runInContext(read('public/attribution.js'), ctx);
  return window.dmAttribution;
}

test('the table above covers every lifecycle kind the two mailers send', () => {
  const kinds = [...trial.TRIAL_KINDS, ...Object.keys(activation.TEMPLATES)].sort();
  assert.deepEqual(kinds, Object.keys(EXPECTED).sort());
});

test('every link into the site carries the lifecycle UTM tags, one utm_content per link', () => {
  for (const [kind, { render, campaign, links: expected }] of Object.entries(EXPECTED)) {
    const links = hrefs(render(kind, USER_ID)).filter((h) => !isUnsubscribe(h));
    assert.equal(links.length, Object.keys(expected).length, `${kind}: ${Object.keys(expected).join(', ')}`);
    for (const href of links) {
      assert.ok(href.startsWith(`${SITE}/`), `${kind}: site link ${href}`);
      const p = new URL(href).searchParams;
      assert.equal(p.get('utm_source'), 'email', href);
      assert.equal(p.get('utm_medium'), 'lifecycle', href);
      assert.equal(p.get('utm_campaign'), campaign, href);
    }
    const contents = links.map((h) => new URL(h).searchParams.get('utm_content')).sort();
    assert.deepEqual(contents, Object.keys(expected).sort(), `${kind}: each link names itself`);
  }
});

test('the unsubscribe link is untouched: no tag, same path, same signed token', () => {
  const token = createHmac('sha256', process.env.UNSUB_SECRET).update(USER_ID).digest('hex');
  for (const [kind, { render }] of Object.entries(EXPECTED)) {
    const unsub = hrefs(render(kind, USER_ID)).filter(isUnsubscribe);
    assert.equal(unsub.length, 1, kind);
    assert.equal(unsub[0], `${SITE}/.netlify/functions/unsubscribe?uid=${USER_ID}&token=${token}`, kind);
    assert.ok(!unsub[0].includes('utm_'), kind);
  }
});

test('every link opens its page: prerendered routes with their slash, the course route without; the footer opens the homepage', () => {
  for (const [kind, { render, links }] of Object.entries(EXPECTED)) {
    const byContent = Object.fromEntries(
      hrefs(render(kind, USER_ID)).filter((h) => !isUnsubscribe(h)).map((h) => [new URL(h).searchParams.get('utm_content'), new URL(h)]),
    );
    for (const [content, path] of Object.entries(links)) {
      assert.equal(byContent[content].origin, SITE, `${kind} ${content}`);
      assert.equal(opens(byContent[content]), path, `${kind} ${content}: CLAUDE.md trailing slashes (case 2 prerendered, case 3 SPA)`);
    }
    assert.equal(byContent.footer.pathname, '/', kind);
    for (const url of Object.values(byContent)) assert.equal(url.hash, '', kind);
  }
});

test('the next-step buttons are signed continue links to the learner’s own step; the others are not', () => {
  for (const [kind, { render, next }] of Object.entries(EXPECTED)) {
    const cta = new URL(hrefs(render(kind, USER_ID, { nextPath: '/course/a1.2/checkpoint/2', now: NOW })).find((h) => new URL(h).searchParams.get('utm_content') === 'cta'));
    if (!next) {
      assert.notEqual(cta.pathname, CONTINUE, `${kind}: its button was not part of the change`);
      continue;
    }
    assert.equal(cta.pathname, CONTINUE, kind);
    const p = Object.fromEntries(cta.searchParams);
    assert.equal(p.uid, USER_ID, kind);
    assert.equal(p.dest, '/course/a1.2/checkpoint/2', `${kind}: the button opens the step it was given`);
    assert.equal(Number(p.exp), Math.floor(NOW / 1000) + 7 * 24 * 3600, `${kind}: valid seven days`);
    assert.ok(verifyContinue(p, { now: NOW }), `${kind}: the signature verifies`);
    assert.ok(!verifyContinue({ ...p, dest: '/course/a1.2/l/1' }, { now: NOW }), `${kind}: the destination is signed`);
  }
  assert.deepEqual([...trial.NEXT_STEP_KINDS, ...activation.NEXT_STEP_KINDS].sort(), Object.keys(EXPECTED).filter((k) => EXPECTED[k].next).sort());
});

test('every trial mail has one working, tagged button and no retired sales pitch', () => {
  for (const kind of trial.TRIAL_KINDS) {
    const html = trial.renderHtml(kind, USER_ID, { now: NOW });
    const visible = html.replace(/<[^>]+>/g, ' ');
    assert.doesNotMatch(html, /\bpro\b|\/month|restore access/i, kind);
    assert.doesNotMatch(visible, /\bsubscription\b/i, kind);
    const buttons = [...html.matchAll(/<a href="([^"]+)"[^>]*>([^<]+)<\/a>/g)]
      .filter((m) => new URL(m[1]).searchParams.get('utm_content') === 'cta');
    assert.equal(buttons.length, 1, `${kind}: the button must be a real anchor`);
    const url = new URL(buttons[0][1]);
    assert.equal(url.origin, SITE, kind);
    assert.equal(url.searchParams.get('utm_source'), 'email', kind);
    assert.equal(url.searchParams.get('utm_medium'), 'lifecycle', kind);
    assert.equal(url.searchParams.get('utm_campaign'), kind.replaceAll('_', '-'), kind);
    if (kind === 'trial_day6') {
      assert.equal(url.pathname, '/subscription');
      assert.equal(url.searchParams.get('buy'), 'course_a1_1');
      assert.equal(buttons[0][2], 'Buy the A1.1 course →');
    } else {
      assert.equal(url.searchParams.get('dest'), FIRST_LESSON_HREF);
      assert.equal(buttons[0][2], 'Open your next course step →');
      assert.match(visible, /later lessons may ask you to buy the course/i);
    }
    const body = html.split('<td style="padding:36px 32px 28px;">')[1].split('<table cellpadding=')[0];
    assert.ok([...body.matchAll(/<p\b/g)].length <= 3, `${kind}: at most three short paragraphs`);
  }
});

test('trial prices come from pricing.js at send time, across the launch deadline', () => {
  const source = read('netlify/functions/trial-lifecycle.mjs');
  const templates = source.slice(source.indexOf('const TEMPLATES ='), source.indexOf('// Every link'));
  assert.doesNotMatch(templates, /[€$]\s*\d|\d[\d.,]*\s*(?:€|\bEUR\b)|\b\d+[.,]\d{2}\b|\b(?:eur|deEur|num|deNum)\(\s*\d|\b\d+(?:[.,]\d+)?\s*%|\b\d{4}-\d{2}-\d{2}\b/, 'no typed prices, discounts or dates');
  // This is the same purchase model as the canonical reassurance, in shorter words.
  assert.match(COURSE_PAYMENT_REASSURANCE, /one-time purchase, with no subscription/);
  for (const now of [Date.parse(LAUNCH_ENDS_AT) - 1, Date.parse(LAUNCH_ENDS_AT) + 1000]) {
    for (const kind of trial.TRIAL_KINDS) {
      const item = trial.mailItem(kind, { id: USER_ID, email: 'learner@example.test' }, { now });
      const prices = item.html.match(/€\d+\.\d{2}/g) || [];
      assert.deepEqual(prices, kind === 'trial_day6' ? coursePriceLine('a1.1', now).match(/€\d+\.\d{2}/g) : [], kind);
      if (kind === 'trial_day6') {
        assert.ok(item.html.includes(coursePriceLine('a1.1', now)), 'the entire canonical price line is shown');
        assert.match(item.html, /It is a one-time purchase\./);
      }
    }
  }
});

test('the late-trial ended branch speaks Sie and keeps only Lektion 1 free', () => {
  const priorEnabled = process.env.LIFECYCLE_LATE_TRIAL_ENABLED;
  const priorCohort = process.env.LIFECYCLE_LATE_TRIAL_COHORT_START;
  try {
    process.env.LIFECYCLE_LATE_TRIAL_ENABLED = 'true';
    process.env.LIFECYCLE_LATE_TRIAL_COHORT_START = '2026-11-01T00:00:00Z';
    const item = trial.mailItem('trial_ended', { id: USER_ID, email: 'learner@example.test', nextPath: '/course/a1.1/l/2' }, { now: NOW });
    assert.equal(item.subject, 'Ihr Lernfortschritt bleibt gespeichert');
    assert.ok(item.html.includes(`<title>${item.subject}</title>`));
    assert.match(item.html, /lang="de"/);
    assert.match(item.html, /Lektion 1 von A1\.1 bleibt kostenlos\./);
    assert.match(item.html, /für spätere Lektionen kann ein Kurskauf nötig sein/);
    assert.match(item.html, />Nächsten Kursschritt öffnen →<\/a>/);
    assert.doesNotMatch(item.html, /kostenlosen Einstiegskurs|\bdu\b|\bdein\w*\b|\bpro\b|\/month|restore access/i);
    const cta = new URL(hrefs(item.html).find((h) => new URL(h).searchParams.get('utm_content') === 'cta'));
    assert.equal(cta.searchParams.get('dest'), '/course/a1.1/l/2');
    assert.equal(cta.searchParams.get('utm_source'), 'email');
    assert.equal(cta.searchParams.get('utm_medium'), 'lifecycle');
    assert.equal(cta.searchParams.get('utm_campaign'), 'trial-ended');
    assert.ok(verifyContinue(Object.fromEntries(cta.searchParams), { now: NOW }));
    for (const kind of ['trial_day3', 'trial_day6']) {
      assert.match(trial.renderHtml(kind, USER_ID, { now: NOW }), /lang="en"/);
    }
  } finally {
    if (priorEnabled === undefined) delete process.env.LIFECYCLE_LATE_TRIAL_ENABLED;
    else process.env.LIFECYCLE_LATE_TRIAL_ENABLED = priorEnabled;
    if (priorCohort === undefined) delete process.env.LIFECYCLE_LATE_TRIAL_COHORT_START;
    else process.env.LIFECYCLE_LATE_TRIAL_COHORT_START = priorCohort;
  }
});

test('activation_d1 opens Lektion 1 where the SPA first run opens it (review 2026-10-25)', () => {
  // A first lesson row is the activation event; the placement test is not one.
  assert.equal(EXPECTED.activation_d1.links.cta, FIRST_LESSON_HREF);
  assert.equal(new URL(activation.TEMPLATES.activation_d1.ctaHref).pathname, FIRST_LESSON_HREF);
  assert.equal(activation.TEMPLATES.activation_d1.ctaLabel, 'Start Lektion 1 →');
});

// 2026-12-25: whoever chose an A2, B1 or B2 exam was sent to A1.1's first "Hallo".
test('the first mail opens the free guide of an A2, B1 or B2 exam goal, and Lektion 1 for everyone else', async () => {
  const learner = { id: USER_ID, email: 'learner@example.test' };
  const plain = activation.mailItem('activation_d1', learner, { now: NOW });
  const guides = new Set((await import('../astro-site/src/data/guides/index.js')).GUIDES.map((g) => g.slug));
  // Written out, so a renamed exam or a moved guide fails here.
  const GOALS = { goethe_a2: 'goethe-a2', telc_b1: 'telc-b1', goethe_b1: 'goethe-b1', dtz: 'dtz', telc_b2: 'telc-b2' };
  assert.deepEqual(Object.keys(GOALS).sort(), EXAM_TRACKS.filter((t) => t.level !== 'A1').map((t) => t.key).sort(), 'every exam above A1');
  for (const [key, slug] of Object.entries(GOALS)) {
    const track = EXAM_TRACKS.find((t) => t.key === key);
    assert.equal(track.guideSlug, slug, `${key}: the guide the exam registry names`);
    assert.ok(guides.has(slug), `${key}: /leitfaden/${slug}/ exists`);
    const item = activation.mailItem('activation_d1', { ...learner, examTrack: key }, { now: NOW });
    const text = item.html.replace(/<title>[\s\S]*?<\/title>/, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    assert.equal(item.subject, `Your free exam guide: ${track.nameDe}`);
    assert.ok(text.includes(`You chose ${track.nameDe} . Start with the free exam guide. It shows you every part of the exam.`), text);
    assert.ok(text.includes(`Sie haben ${track.nameDe} gewählt. Beginnen Sie mit dem kostenlosen Prüfungsguide. Er zeigt Ihnen alle Teile der Prüfung.`), text);
    const links = hrefs(item.html).filter((h) => !isUnsubscribe(h)).map((h) => new URL(h));
    assert.deepEqual(Object.fromEntries(links.map((u) => [u.searchParams.get('utm_content'), u.pathname])), { 'exam-guide': `/leitfaden/${slug}/`, 'level-test': '/level-test/', footer: '/' });
    for (const u of links) assert.deepEqual(['utm_source', 'utm_medium', 'utm_campaign'].map((k) => u.searchParams.get(k)), ['email', 'lifecycle', 'activation-d1']);
    // No offer, no Lektion 1, no price, no minutes, no promise; same unsubscribe as before.
    assert.doesNotMatch(`${item.subject} ${text}`, /Lektion 1|Hallo|\bcourses?\b|\bKurse?\b|€|\bprice|Preis|\bbuy\b|kaufen|offer|Angebot|minutes?|Minuten|pass the exam|bestehen|prepares/i);
    assert.deepEqual(item.headers, plain.headers);
    assert.equal(hrefs(item.html).filter(isUnsubscribe).length, 1);
  }
  for (const examTrack of ['goethe_a1', 'none', null, undefined, '', 'unknown_exam']) {
    assert.deepEqual(activation.mailItem('activation_d1', { ...learner, examTrack }, { now: NOW }), plain, `${examTrack}: unchanged`);
  }
  // Only the first mail: day 4 is the same for everyone.
  assert.deepEqual(activation.mailItem('activation_d4', { ...learner, examTrack: 'telc_b1' }, { now: NOW }), activation.mailItem('activation_d4', learner, { now: NOW }));
});

test('the exam goal is read before the claim, for the first mail only, and a failed read sends the ordinary mail', async () => {
  const people = ['b1', 'a1', 'none', 'b2'].map((id) => ({ id, email: `${id}@example.test` }));
  const profiles = [{ id: 'b1', exam_track: 'telc_b1' }, { id: 'a1', exam_track: 'goethe_a1' }, { id: 'none', exam_track: 'none' }, { id: 'b2', exam_track: 'telc_b2' }];
  const reads = [];
  const db = (error = null) => ({ from: (table) => ({ select: (columns) => ({ in: async (column, ids) => { reads.push([table, columns, column, ids]); return error ? { data: null, error } : { data: profiles, error: null }; } }) }) });
  const got = await activation.withNextPaths('activation_d1', people, db());
  assert.deepEqual(got.map((r) => [r.id, r.examTrack]), [['b1', 'telc_b1'], ['a1', undefined], ['none', undefined], ['b2', 'telc_b2']]);
  assert.deepEqual(reads, [['profiles', 'id, exam_track', 'id', ['b1', 'a1', 'none', 'b2']]]);
  assert.equal(await activation.withNextPaths('activation_d1', people, db({ message: 'down' })), people);
  assert.deepEqual(await activation.withNextPaths('activation_d1', [], db()), []);
  // sendKind resolves it once, before the re-read, the claim and the send (order pinned in tests/continue-link.test.mjs).
  const src = read('netlify/functions/activation-lifecycle.mjs');
  assert.ok(!src.slice(src.indexOf('export async function selectCandidates('), src.indexOf('async function sendKind(')).includes('exam_track'), 'who is due does not depend on the exam');
});

test('labels follow the naming rule and are fixed strings, so a mail renders the same bytes', () => {
  for (const [kind, { render }] of Object.entries(EXPECTED)) {
    const html = render(kind, USER_ID, { now: NOW });
    assert.equal(html, render(kind, USER_ID, { now: NOW }), `${kind}: deterministic`);
    for (const href of hrefs(html).filter((h) => !isUnsubscribe(h))) {
      for (const [key, value] of new URL(href).searchParams) {
        if (!key.startsWith('utm_')) continue;
        assert.match(value, EMAIL_LABEL, `${kind}: ${key}=${value}`);
        assert.ok(!/\d{4}-\d{2}-\d{2}/.test(value), `${kind}: no date in ${key}`);
        assert.ok(!value.includes(USER_ID) && !value.includes('@'), `${kind}: no id or address in ${key}`);
      }
    }
  }
  // The helper appends with "&" when the link already has a query.
  const tags = { medium: 'lifecycle', campaign: 'x', content: 'y' };
  assert.equal(
    tagEmailLink(`${SITE}/analyze/?s=Hallo`, tags),
    `${SITE}/analyze/?s=Hallo&utm_source=email&utm_medium=lifecycle&utm_campaign=x&utm_content=y`,
  );
  // A fragment stays last, so the tags still reach the page (review of c7bcea03).
  assert.equal(
    tagEmailLink(`${SITE}/pricing/#plans`, tags),
    `${SITE}/pricing/?utm_source=email&utm_medium=lifecycle&utm_campaign=x&utm_content=y#plans`,
  );
  // A link that already carries a utm_ key gets the mail's value once, not twice.
  const retagged = new URL(tagEmailLink(`${SITE}/?utm_source=old&utm_content=old`, tags));
  assert.deepEqual(retagged.searchParams.getAll('utm_source'), ['email']);
  assert.deepEqual(retagged.searchParams.getAll('utm_content'), ['y']);
});

test('the classifier reads the tags back without losing a label', () => {
  const { parse } = attribution();
  for (const [kind, { render, campaign, links }] of Object.entries(EXPECTED)) {
    const href = hrefs(render(kind, USER_ID)).find((h) => !isUnsubscribe(h) && opens(new URL(h)) === (links.cta || links.footer));
    const url = new URL(href);
    const touch = parse(url.search, '', url.pathname, Date.UTC(2026, 9, 4));
    assert.equal(touch.source, 'email', kind);
    assert.equal(touch.medium, 'lifecycle', kind);
    assert.equal(touch.campaign, campaign, kind);
    assert.equal(touch.content, links.cta ? 'cta' : 'footer', kind);
  }
});
