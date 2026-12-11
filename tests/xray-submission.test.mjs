import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { grammarTopicLink } from '../src/lib/xrayTopics.js';
import { xrayFailureIsOurs } from '../src/lib/aiFailure.js';

const page = readFileSync(new URL('../src/pages/SentenceXRay.jsx', import.meta.url), 'utf8');
const { topics } = JSON.parse(readFileSync(new URL('../grammar-content-cache.json', import.meta.url), 'utf8'));

function analysisHarness() {
  const result = [];
  const errors = [];
  const pending = [];
  const calls = [];
  const ours = [];
  const limits = [];
  const source = page.slice(page.indexOf('  const analyze = async'), page.indexOf('  const handleKeyDown ='));
  assert.ok(source, 'the page analysis handler was not found');
  const failureSource = page.slice(page.indexOf('  const failureMessage ='), page.indexOf('  // `entry` is how'));
  assert.ok(failureSource, 'the page failureMessage was not found');
  const failureMessage = new Function('xrayFailureIsOurs', `${failureSource}\nreturn failureMessage;`)(xrayFailureIsOurs);
  const bindings = {
    sentence: 'Die Mutter gibt dem Kind einen Apfel.',
    analysisInFlight: { current: false },
    setLoading: () => {}, setError: (value) => errors.push(value), setErrorOurs: (value) => ours.push(value), setResult: (value) => result.push(value),
    setLimitReached: (value) => limits.push(value), setSelectedWord: () => {}, setSentence: () => {}, setUsage: () => {},
    getAuthHeaders: async () => ({}), user: null, anonId: 'anon-test', document: { referrer: '' },
    xraySource: () => ({}), getAttribution: () => null, withTimeout: (promise) => promise,
    failureMessage, xrayFailureIsOurs,
    fetch: async (...args) => {
      calls.push(args);
      return new Promise((resolve, reject) => pending.push({ resolve, reject }));
    },
  };
  const analyze = new Function(...Object.keys(bindings), `${source}\nreturn analyze;`)(...Object.values(bindings));
  return { analyze, calls, pending, result, errors, ours, limits };
}

test('X-Ray treats a 200 without a word list as a failed analysis, never a result (AI-20)', async () => {
  for (const body of [{ error: 'x' }, { words: 'Ich helfe' }, {}]) {
    const h = analysisHarness();
    const run = h.analyze();
    await Promise.resolve();
    h.pending[0].resolve({ status: 200, ok: true, json: async () => body });
    await run;
    assert.deepEqual(h.result.filter(Boolean), [], `${JSON.stringify(body)} reached result.words.map`);
    assert.equal(h.errors.at(-1), 'Analysis failed. Please try again.', 'the learner is told to retry');
  }
});

test('X-Ray repeated Enter submissions reserve only one request before React renders', async () => {
  assert.match(page, /const analysisInFlight = useRef\(false\)/);
  const h = analysisHarness();
  const first = h.analyze();
  const repeated = [h.analyze(), h.analyze(), h.analyze()];
  await Promise.resolve();
  assert.equal(h.calls.length, 1, 'Enter repetition issued another paid analysis');
  const response = { words: [], fullTranslation: 'A mother gives a child an apple.' };
  h.pending[0].resolve({ status: 200, ok: true, json: async () => response });
  await Promise.all([first, ...repeated]);
  assert.equal(h.result.at(-1), response);
  assert.equal(h.result.filter(Boolean).length, 1);
});

test('X-Ray releases the submission guard after errors and limit responses', async () => {
  const h = analysisHarness();
  const first = h.analyze();
  await Promise.resolve();
  h.pending[0].reject(new Error('network down'));
  await first;
  const second = h.analyze();
  await Promise.resolve();
  assert.equal(h.calls.length, 2, 'a failed analysis blocked a retry');
  h.pending[1].resolve({ status: 429, ok: false, json: async () => ({ tier: 'anonymous', limit: 1 }) });
  await second;
  const third = h.analyze();
  await Promise.resolve();
  assert.equal(h.calls.length, 3, 'a limit response left the synchronous guard locked');
  h.pending[2].resolve({ status: 200, ok: true, json: async () => ({ words: [] }) });
  await third;
});

test('X-Ray Learn more resolves the real level and slug from the published grammar cache', () => {
  const topic = grammarTopicLink('dative-case', topics);
  assert.equal(topic.level, 'a2.1');
  assert.equal(topic.href, '/grammar/a2.1/dative-case/');
  for (const row of topics.filter((row) => row.is_published === true)) {
    const link = grammarTopicLink(row.slug, topics);
    assert.equal(link.href, `/grammar/${row.sub_level.toLowerCase()}/${row.slug}/`);
  }
  assert.match(page, /import \{ topics as grammarTopics \} from '\.\.\/\.\.\/grammar-content-cache\.json'/);
  assert.match(page, /grammarTopicLink\(word\.grammarTopic, grammarTopics\)/);
  assert.match(page, /\{topic && \(/);
  assert.match(page, /href=\{topic\.href\}/);
});

test('X-Ray omits nonexistent, unpublished and non-string grammar suggestions', () => {
  for (const suggestion of ['articles', 'does-not-exist', null, ['dative-case'], {}]) {
    assert.equal(grammarTopicLink(suggestion, topics), null);
  }
  assert.equal(grammarTopicLink('hidden-topic', [{ slug: 'hidden-topic', sub_level: 'A1.1', is_published: false }]), null);
});

// LEARN-007 (website programme, 2026-12): the prompt's slug list was written
// against an older slug set, so 6 of its 14 slugs never resolved and those words
// got no "Learn more" link. Every slug the model may suggest must be a published page.
test('every grammar topic slug the X-Ray prompt offers resolves to a published grammar page', () => {
  const fn = readFileSync(new URL('../netlify/functions/analyze-sentence.mjs', import.meta.url), 'utf8');
  const list = fn.match(/grammar topic slug from this list: \[([^\]]+)\]/);
  assert.ok(list, 'the prompt carries its slug list');
  const slugs = list[1].split(',').map((s) => s.trim()).filter(Boolean);
  assert.ok(slugs.length >= 14, 'the list was parsed');
  assert.equal(new Set(slugs).size, slugs.length, 'no duplicate slug');
  const dead = slugs.filter((slug) => grammarTopicLink(slug, topics) === null);
  assert.deepEqual(dead, [], 'offered by the prompt but not a published page');
  // Main-clause word order (verb second) needs its own target; subordinate-word-order is verb-final only.
  assert.ok(slugs.includes('basic-sentence-structure') && slugs.includes('subordinate-word-order'));
});

test('X-Ray marks a failure as ours unless the learner can change the sentence (OPS-006)', async () => {
  const cases = [
    [(p) => p.reject(new Error('network down')), true, 'a network failure'],
    [(p) => p.resolve({ status: 502, ok: false, json: async () => ({ code: 'upstream_timeout' }) }), true, 'a provider failure'],
    [(p) => p.resolve({ status: 400, ok: false, json: async () => ({ code: 'upstream_refused' }) }), true, 'an upstream code on a 4xx'],
    [(p) => p.resolve({ status: 200, ok: true, json: async () => ({}) }), true, 'a 200 without a word list'],
    [(p) => p.resolve({ status: 400, ok: false, json: async () => ({ error: 'Please enter a German sentence.' }) }), false, 'a sentence the learner can change'],
  ];
  for (const [settle, expected, label] of cases) {
    const h = analysisHarness();
    const run = h.analyze();
    await Promise.resolve();
    settle(h.pending[0]);
    await run;
    assert.equal(h.ours.at(-1), expected, label);
  }
});

test('X-Ray: a signed-in learner with a dead session, a 401, and a 5xx are ours with the generic message (D2-5)', async () => {
  const generic = 'Sentence X-Ray is temporarily unavailable. Please try again in a few minutes.';
  const cases = [
    [400, { error: 'anonymousId is required for anonymous requests' }, 'the anonymousId 400'],
    [401, { error: 'Unauthorized' }, 'a 401'],
    [503, { code: 'usage_unavailable' }, 'a 503'],
  ];
  for (const [status, body, label] of cases) {
    const h = analysisHarness();
    const run = h.analyze();
    await Promise.resolve();
    h.pending[0].resolve({ status, ok: false, json: async () => body });
    await run;
    assert.equal(h.ours.at(-1), true, label + ' is ours');
    assert.equal(h.errors.at(-1), generic, label + ' shows the generic sentence, not the raw server text');
  }
});

test('X-Ray: a 429 sets the limit card, no error, and is not marked ours (D2-5)', async () => {
  const h = analysisHarness();
  const run = h.analyze();
  await Promise.resolve();
  h.pending[0].resolve({ status: 429, ok: false, json: async () => ({ tier: 'anonymous', limit: 1 }) });
  await run;
  assert.deepEqual(h.limits.filter(Boolean), [{ tier: 'anonymous', limit: 1 }]);
  assert.deepEqual(h.errors.filter(Boolean), [], 'no error text for a limit');
  assert.deepEqual(h.ours, [], 'ours is never set for a limit');
});
