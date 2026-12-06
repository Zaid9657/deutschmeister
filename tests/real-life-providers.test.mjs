import test from 'node:test';
import assert from 'node:assert/strict';
import { runBenchmark } from '../scripts/real-life/lessons.mjs';

const env = { GEMINI_API_KEY: 'fake-gemini-secret', ANTHROPIC_API_KEY: 'fake-claude-secret' };
const pair = (de, en) => ({ de, en });
const lesson = {
  title: 'A viewing',
  words: [pair('die Wohnung', 'flat'), pair('die Miete', 'rent'), pair('das Zimmer', 'room')],
  phrases: [pair('Guten Tag!', 'Hello!'), pair('Wie viel?', 'How much?'), pair('Vielen Dank!', 'Thank you!')],
  dialogue: [
    pair('Hallo!', 'Hello!'), pair('Wie hoch ist die Miete?', 'How much is the rent?'),
    pair('800 Euro.', '800 euros.'), pair('Vielen Dank!', 'Thank you!'),
  ],
  grammar: { explanation: 'Use wie hoch for the amount.', example: 'Wie hoch ist die Miete?' },
  question: { prompt: 'How much?', options: ['800 Euro', '50 Euro', '100 Euro'], correct: 0, explanation: 'The landlord says 800 Euro.' },
  speaking: { task: 'Fragen Sie nach der Miete.', hints: ['wie hoch', 'die Miete'], register: 'Sie' },
};

function response(gemini, text) {
  return Response.json(gemini ? {
    candidates: [{ finishReason: 'STOP', content: { parts: [{ text }] } }],
    usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 200, thoughtsTokenCount: 40 },
  } : {
    stop_reason: 'end_turn', content: [{ type: 'text', text }],
    usage: { input_tokens: 100, output_tokens: 200 },
  });
}

test('trial only runs on explicit opt-in with both credentials', async () => {
  let calls = 0;
  const fetchImpl = () => { calls++; };
  for (const options of [{ env }, { env, live: 'false' }, { live: true, env: { ...env, GEMINI_API_KEY: '  ' } },
    { live: true, env: { GEMINI_API_KEY: env.GEMINI_API_KEY } }]) {
    const report = await runBenchmark({ ...options, fetchImpl });
    assert.deepEqual(report.samples, []);
    assert.doesNotMatch(JSON.stringify(report), /-secret/);
    if (options.live === true) assert.equal(report.missing.length, 1);
  }
  assert.equal(calls, 0);
});

test('both providers receive identical synthetic tasks and return blinded, validated samples', async () => {
  const requests = [];
  const fetchImpl = async (url, init) => {
    const body = JSON.parse(init.body);
    const gemini = url.includes('googleapis.com');
    requests.push({
      url, redirect: init.redirect, key: init.headers[gemini ? 'x-goog-api-key' : 'x-api-key'],
      prompt: gemini ? body.contents[0].parts[0].text : body.messages[0].content,
      schema: gemini ? body.generationConfig.responseJsonSchema : body.output_config.format.schema,
    });
    return response(gemini, JSON.stringify(lesson));
  };
  const report = await runBenchmark({ live: true, env, fetchImpl });
  assert.equal(requests.length, 6);
  assert.equal(report.samples.length, 3);
  assert.equal(report.measurements.length, 6);
  assert.doesNotMatch(JSON.stringify(report), /-secret/);
  assert.doesNotMatch(JSON.stringify(report.samples), /gemini|claude/);
  for (const [i, sample] of report.samples.entries()) {
    assert.deepEqual(sample.candidates, [{ label: 'A', lesson }, { label: 'B', lesson }]);
    const [a, b] = requests.slice(i * 2);
    assert.equal(a.prompt, b.prompt);
    assert.ok(a.prompt.includes(sample.situation));
    assert.match(a.prompt, /4 or 6 alternating/);
    assert.deepEqual(a.schema, b.schema);
    assert.equal(a.schema.additionalProperties, false);
    assert.equal(a.schema.properties.words.minItems, undefined);
    assert.notEqual(a.url, b.url);
  }
  for (const [i, request] of requests.entries()) {
    const gemini = request.url.includes('googleapis.com');
    assert.equal(request.key, gemini ? env.GEMINI_API_KEY : env.ANTHROPIC_API_KEY);
    assert.equal(request.redirect, 'error');
    assert.doesNotMatch(request.url, /-secret/);
    const result = report.measurements[i];
    assert.equal(result.label, i % 2 ? 'B' : 'A');
    assert.ok(result.latencyMs >= 0);
    assert.equal(result.usage.outputTokens, gemini ? 240 : 200);
    assert.equal(result.usage.estimatedUsd, gemini ? 0.000385 : 0.0011);
  }
});

test('invalid responses, partial lessons and transport errors are isolated and redacted', async () => {
  const cases = [
    () => { throw new Error('private-proxy-error'); },
    () => new Response('private-rate-limit-error', { status: 429 }),
    () => new Response('private-not-json'),
    gemini => response(gemini, 'private-invalid-lesson'),
    gemini => response(gemini, JSON.stringify({ ...lesson, speaking: { ...lesson.speaking, register: 'du' } })),
    gemini => response(gemini, JSON.stringify({ ...lesson, dialogue: [...lesson.dialogue, lesson.dialogue[0]] })),
  ];
  const report = await runBenchmark({ live: true, env, fetchImpl: async url => cases.shift()(url.includes('googleapis.com')) });
  assert.doesNotMatch(JSON.stringify(report), /private-|secret/);
  const failures = report.samples.flatMap(s => s.candidates.map(c => c.error));
  assert.deepEqual(failures, ['Request failed or timed out', 'HTTP 429', ...Array(4).fill('Incomplete or invalid lesson')]);
  assert.equal(report.measurements[0].usage, null);
  assert.ok(report.measurements[5].usage.estimatedUsd > 0);
});
