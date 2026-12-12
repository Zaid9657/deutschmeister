import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { showTrialReturn, hideReturnBanner, loadSavedWork, returnOffer, returnDismissed, dismissReturn, RETURN_DISMISS_MS, freeReturnOption } from '../src/lib/trialReturn.js';
import { savedWork } from '../src/lib/trialSavedWork.js';
import { LEVEL_COURSES } from '../src/data/pricing.js';
import { CURRICULA } from '../src/data/curricula/index.js';
import { FREE_COURSE_HREF } from '../src/data/offers.js';

const now = Date.parse('2026-11-01T12:00:00Z');
const eligible = { userId: 'a', profile: { trial_ends_at: new Date(now).toISOString(), is_subscribed: false }, purchases: [], subscription: null, loading: false, billingVerified: true, subscribed: false };
test('only a verified nonbuyer whose real trial ended sees the return surface', () => {
  assert.equal(showTrialReturn(eligible, now), true);
  for (const patch of [{ userId: null }, { profile: null }, { purchases: null }, { purchases: [{ status: 'active' }] }, { loading: true }, { billingVerified: false }, { subscribed: true }, { subscription: { lemonsqueezy_subscription_id: '1', status: 'past_due' } }]) {
    assert.equal(showTrialReturn({ ...eligible, ...patch }, now), false, JSON.stringify(patch));
  }
  for (const patch of [{ trial_ends_at: null }, { trial_ends_at: 'bad' }, { trial_ends_at: new Date(now + 1).toISOString() }, { is_subscribed: true }, { subscription_tier: 'pro' }]) {
    assert.equal(showTrialReturn({ ...eligible, profile: { ...eligible.profile, ...patch } }, now), false);
  }
});
test('banner is absent on all billing routes; expiry card has its own seven-day per-account dismissal', () => {
  for (const path of ['/subscription', '/subscription/', '/subscription/success', '/pricing/']) assert.ok(hideReturnBanner(path));
  assert.equal(hideReturnBanner('/course/a1.1'), false);
  const values = new Map();
  globalThis.window = { localStorage: { getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, v) } };
  dismissReturn('a', now);
  assert.equal(returnDismissed('a', now + RETURN_DISMISS_MS - 1), true);
  assert.equal(returnDismissed('a', now + RETURN_DISMISS_MS), false);
  assert.equal(returnDismissed('b', now), false);
  assert.equal(returnDismissed('a', now - 1), false);
  globalThis.window = { get localStorage() { throw new Error('blocked'); } };
  assert.equal(dismissReturn('a', now), false);
  assert.equal(returnDismissed('a', now), false);
  delete globalThis.window;
});
test('the expired-trial banner keeps its space from the first paint instead of pushing the page down (LEARN-012)', async () => {
  const { reservedReturnSlot, rememberReturnSlot, forgetReturnSlot, RETURN_SLOT_MIN, RETURN_SLOT_MAX } = await import('../src/lib/trialReturn.js');
  const values = new Map();
  globalThis.window = { localStorage: { getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, String(v)), removeItem: (k) => values.delete(k) } };
  assert.equal(reservedReturnSlot('a', now), 0, 'nothing kept: nothing reserved');
  rememberReturnSlot('a', 287.6);
  assert.equal(reservedReturnSlot('a', now), 288);
  assert.equal(reservedReturnSlot('b', now), 0, 'kept per account');
  assert.equal(reservedReturnSlot(null, now), 0);
  for (const h of [RETURN_SLOT_MIN - 1, RETURN_SLOT_MAX + 1, 'x', 0]) { rememberReturnSlot('c', h); assert.equal(reservedReturnSlot('c', now), 0, String(h)); }
  values.set('dm_trial_return_slot:d', '5000');
  assert.equal(reservedReturnSlot('d', now), 0, 'an out-of-range stored value reserves nothing');
  dismissReturn('a', now);
  assert.equal(reservedReturnSlot('a', now), 0, 'hiding the card releases its space');
  rememberReturnSlot('e', 300); forgetReturnSlot('e');
  assert.equal(reservedReturnSlot('e', now), 0);
  // Before the sign-in check answers, the space belongs to the last learner who saw the card on this device.
  const { lastReturnSlotUser, syncLastReturnSlot } = await import('../src/lib/trialReturn.js');
  rememberReturnSlot('f', 315);
  assert.equal(lastReturnSlotUser(now), 'f');
  syncLastReturnSlot('g', now);
  assert.equal(lastReturnSlotUser(now), null, 'another learner without a kept space clears the pointer');
  syncLastReturnSlot('f', now);
  assert.equal(lastReturnSlotUser(now), 'f', 'the learner with a kept space takes it back');
  syncLastReturnSlot(null, now);
  assert.equal(lastReturnSlotUser(now), null, 'a signed-out visitor gets no space');
  syncLastReturnSlot('f', now); forgetReturnSlot('f');
  assert.equal(lastReturnSlotUser(now), null, 'forgetting a learner also drops the pointer to them');
  rememberReturnSlot('h', 300); dismissReturn('h', now);
  assert.equal(lastReturnSlotUser(now), null, 'a dismissed card keeps no space, even through the pointer');
  globalThis.window = { get localStorage() { throw new Error('blocked'); } };
  assert.equal(reservedReturnSlot('a', now), 0, 'blocked storage reserves nothing and does not throw');
  rememberReturnSlot('a', 300); forgetReturnSlot('a');
  delete globalThis.window;

  const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
  const banner = read('src/components/TrialBanner.jsx');
  assert.match(banner, /if \(!user\) return authLoading \? <ReturnCardSlot userId=\{lastReturnSlotUser\(\)\}/, 'the slot is drawn from the first frame, before the sign-in check answers');
  assert.match(banner, /if \(loading\) return <ReturnCardSlot userId=\{user\.id\}/, 'the slot is drawn while the account loads');
  assert.match(banner, /if \(!authLoading\) syncLastReturnSlot\(user\?\.id\)/, 'the device pointer follows whoever is signed in');
  assert.match(banner, /useEffect\(\(\) => \{ if \(noReturnCard\) forgetReturnSlot\(user\.id\); \}/, 'an account without the card releases the space');
  const card = read('src/components/TrialReturnCard.jsx');
  assert.match(card, /settledAway = banner && !loading && billingVerified === true && \(!eligible \|\| hidden\)/, 'only an answered billing read releases the space');
  assert.match(card, /reserved = banner && !loaded \? reservedReturnSlot\(userId\) : 0/, 'the card holds the space until its saved work has loaded');
  assert.match(card, /rememberReturnSlot\(userId, box\.current\.offsetHeight\)/);
  // Who sees the card is unchanged: the slot is presentation only.
  assert.match(card, /const eligible = showTrialReturn\(\{ userId, profile, purchases, subscription, loading, billingVerified, subscribed: hasActiveSubscription\(\) \}\);/);
});
test('saved work uses actual recognized rows and dates, never invented completions', () => {
  const lesson = CURRICULA['a1.1'].lektionen[2];
  const task = savedWork({ lessons: [{ level: 'A1.1', lektion_id: lesson.id, status: 'started', updated_at: new Date(now).toISOString() }] });
  assert.ok(task.label.includes(lesson.title));
  assert.equal(task.detail, 'Begonnen');
  assert.equal(task.href, '/course/a1.1');
  assert.equal(savedWork({ lessons: [{ level: 'a1.1', lektion_id: 'made-up', updated_at: new Date(now).toISOString() }] }), null);
  const grammar = savedWork({ grammar: [{ last_accessed: new Date(now).toISOString(), grammar_topics: { sub_level: 'B1.1', slug: 'konjunktiv', title_de: 'Konjunktiv' } }] });
  assert.equal(grammar.external, true, 'Astro grammar requires a full load');
  assert.equal(grammar.href, '/grammar/b1.1/konjunktiv/');
  assert.equal(savedWork(), null);
});
test('saved work reads are user scoped, bounded, and a failed read is not an empty history', async () => {
  let reads = 0;
  const client = { from() { return { select() { return this; }, eq(col, value) { assert.equal(col, 'user_id'); assert.equal(value, 'a'); return this; }, order() { return this; }, limit(n) { assert.equal(n, 10); reads++; return { data: [] }; } }; } };
  assert.equal(await loadSavedWork(client, 'a'), null);
  assert.equal(reads, 3);
  client.from = () => ({ select() { return this; }, eq() { return this; }, order() { return this; }, limit() { return { error: { message: 'offline' } }; } });
  await assert.rejects(loadSavedWork(client, 'a'), /unavailable/);
});
test('only a configured live course is offered; prices and free door come from canonical data', () => {
  assert.equal(returnOffer('b1.1').href, '/courses/');
  assert.ok(returnOffer('a1.2', { course_a1_2: { variantId: 'configured' } }).label.includes(LEVEL_COURSES.course_a1_2.nameDe));
  assert.ok(returnOffer('b1.1', { course_b1_1: { variantId: 'configured' } }).label.startsWith('Kurse'));
  assert.equal(freeReturnOption.href, FREE_COURSE_HREF);
  const card = readFileSync(new URL('../src/components/TrialReturnCard.jsx', import.meta.url), 'utf8');
  assert.match(card, /work\?\.userId === userId/);
  assert.match(card, /current = false/);
  assert.match(card, /href=\{offer.href\}/, 'offer anchor scrolls natively, including on the subscription page');
  assert.doesNotMatch(card, /countdown|setInterval|\bdu\b|\bdein\b/i);
});
test('the expired-trial card speaks the page language and has one link per offer, not a doubled pair', async () => {
  const { returnCopy } = await import('../src/lib/trialReturn.js');
  const de = returnCopy('de'); const en = returnCopy('en');
  assert.equal(de.title, 'Willkommen zurück');
  assert.equal(en.title, 'Welcome back');
  assert.deepEqual(Object.keys(de), Object.keys(en), 'every sentence exists in both languages');
  for (const [k, v] of Object.entries(en)) if (k !== 'lang') assert.ok(!/Testphase|zurück|Lernstand|Kurs-|ausblenden|Lektion/.test(v), `${k} is English`);
  // Offer labels in English, with the real course name; no German left.
  assert.equal(returnOffer('b1.1', {}, 'en').label, 'View courses');
  assert.equal(returnOffer('b1.1', {}).label, 'Kurse ansehen', 'German stays the default');
  const bought = returnOffer('a1.2', { course_a1_2: { variantId: 'x' } }, 'en').label;
  assert.ok(bought.includes(LEVEL_COURSES.course_a1_2.name) && bought.endsWith('one-time purchase'), bought);
  // The saved-work line is English too.
  const task = savedWork({ writing: [{ created_at: new Date(now).toISOString() }] });
  assert.deepEqual([task.labelEn, task.detailEn, task.nextEn], ['Writing task', 'Saved', 'See your saved writing tasks.']);
  // The card follows i18n.language and renders the offer label once.
  const card = readFileSync(new URL('../src/components/TrialReturnCard.jsx', import.meta.url), 'utf8');
  assert.match(card, /i18n\.language === 'de'/);
  assert.doesNotMatch(card, /Ansehen/, 'no appended second link word');
  assert.doesNotMatch(card, />Willkommen zurück<|>Gespeicherte Arbeit öffnen</, 'copy comes from returnCopy');
});
