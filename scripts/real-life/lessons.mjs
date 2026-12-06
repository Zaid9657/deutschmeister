// Developer-only, synthetic inputs. Run without flags to inspect readiness.
import { randomInt } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { LESSON_SCHEMA, parseLesson } from '../../src/lib/realLifeLesson.js';

const scenarios = [
  { level: 'A1', situation: 'Call a dental office to ask for an appointment on Friday.' },
  { level: 'A2', situation: 'Ask a landlord about heating costs while viewing a flat.' },
  { level: 'B1', situation: 'Explain a past project and ask about teamwork in a job interview.' },
];

const providers = [
  {
    id: 'gemini', model: 'gemini-3.1-flash-lite', key: 'GEMINI_API_KEY',
    input: 0.25, output: 1.5, pricing: 'https://ai.google.dev/gemini-api/docs/pricing',
  },
  {
    id: 'claude', model: 'claude-haiku-4-5-20251001', key: 'ANTHROPIC_API_KEY',
    input: 1, output: 5, pricing: 'https://platform.claude.com/docs/en/about-claude/pricing',
  },
];

// Both providers receive the same supported subset. Enforce every constraint
// locally, including length and count bounds unsupported by Claude's API.
const bounds = new Set(['minimum', 'maximum', 'minItems', 'maxItems', 'minLength', 'maxLength']);
const schema = JSON.parse(JSON.stringify(LESSON_SCHEMA, (key, value) => bounds.has(key) ? undefined : value));

function promptFor({ level, situation }) {
  return [
    'Create one CEFR ' + level + ' German lesson for an English-speaking adult. ' + situation,
    'Use formal Sie consistently. Keep the title under 100 characters. Use plain text only.',
    'Give 3–6 distinct vocabulary items with noun articles and 3–6 distinct phrases.',
    'Write 4 or 6 alternating dialogue lines, starting with the other speaker and ending with the learner.',
    'Each de/en pair must have natural German and its English translation. Limit each to 220 characters.',
    'Explain one grammar pattern in English (400 characters maximum) with one German example.',
    'Ask a question in English with exactly three distinct German options (150 characters each),',
    'one unambiguous correct answer indexed 0–2 and a short English explanation.',
    'Write a German speaking task in at most 300 characters with 2–5 distinct German hints of at most 30 characters.',
  ].join('\n');
}

function requestFor(provider, prompt, key) {
  if (provider.id === 'gemini') {
    return {
      url: 'https://generativelanguage.googleapis.com/v1beta/models/' + provider.model + ':generateContent',
      headers: { 'x-goog-api-key': key },
      body: {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', responseJsonSchema: schema, maxOutputTokens: 4096 },
      },
    };
  }
  return {
    url: 'https://api.anthropic.com/v1/messages',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: {
      model: provider.model, max_tokens: 4096,
      messages: [{ role: 'user', content: prompt }],
      output_config: { format: { type: 'json_schema', schema } },
    },
  };
}

function usageFor(provider, data) {
  const isGemini = provider.id === 'gemini';
  const input = isGemini ? data.usageMetadata?.promptTokenCount : data.usage?.input_tokens;
  const output = isGemini ? data.usageMetadata?.candidatesTokenCount : data.usage?.output_tokens;
  const thinking = isGemini ? data.usageMetadata?.thoughtsTokenCount ?? 0 : 0;
  if (![input, output, thinking].every(n => Number.isSafeInteger(n) && n >= 0)) return null;
  return {
    inputTokens: input, outputTokens: output + thinking,
    estimatedUsd: (input * provider.input + (output + thinking) * provider.output) / 1e6,
  };
}

function lessonFor(provider, data) {
  let text;
  if (provider.id === 'gemini') {
    const [candidate] = data.candidates;
    if (candidate.finishReason !== 'STOP') throw new Error('Incomplete generation');
    text = candidate.content.parts.filter(part => !part.thought).map(part => part.text).join('');
  } else {
    if (data.stop_reason !== 'end_turn') throw new Error('Incomplete generation');
    text = data.content.filter(part => part.type === 'text').map(part => part.text).join('');
  }
  const lesson = parseLesson(JSON.parse(text));
  if (lesson.dialogue.length % 2 || lesson.speaking.register !== 'Sie') {
    throw new Error('Unexpected turn order or register');
  }
  return lesson;
}

async function generate(provider, prompt, key, fetchImpl) {
  const { url, headers, body } = requestFor(provider, prompt, key);
  let response;
  try {
    response = await fetchImpl(url, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(60000),
      headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify(body),
    });
  } catch {
    return { error: 'Request failed or timed out', usage: null };
  }
  if (!response.ok) return { error: 'HTTP ' + response.status, usage: null };
  let usage = null;
  try {
    const data = await response.json();
    usage = usageFor(provider, data);
    return { lesson: lessonFor(provider, data), usage };
  } catch {
    return { error: 'Incomplete or invalid lesson', usage };
  }
}

export async function runBenchmark({ live = false, env = process.env, fetchImpl = globalThis.fetch } = {}) {
  const missing = providers.filter(p => !env[p.key]?.trim()).map(p => p.key);
  const report = {
    mode: live === true ? 'live' : 'offline', missing, plannedRequests: scenarios.length * providers.length,
    pricingUsdPerMillionTokens: providers.map(({ model, input, output, pricing }) => ({ model, input, output, pricing })),
    review: 'Share only samples with reviewers. Rate each lesson 1–5 on CEFR fit, natural German, translation accuracy, and task usefulness. Reject incorrect keys or ambiguous answers. Match labels to measurements after scoring.',
    samples: [], measurements: [],
  };
  if (live !== true || missing.length) return report;

  for (const scenario of scenarios) {
    const candidates = [];
    const order = randomInt(2) ? [...providers].reverse() : providers;
    for (const provider of order) {
      const label = candidates.length ? 'B' : 'A';
      const start = performance.now();
      const { usage, ...candidate } = await generate(provider, promptFor(scenario), env[provider.key], fetchImpl);
      const latencyMs = Math.round(performance.now() - start);
      candidates.push({ label, ...candidate });
      report.measurements.push({ level: scenario.level, label, model: provider.model, latencyMs, usage });
    }
    report.samples.push({ ...scenario, candidates });
  }
  return report;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length === 1 && args[0] !== '--live')) {
    console.error('Usage: node scripts/real-life/lessons.mjs [--live]');
    process.exitCode = 2;
  } else {
    const report = await runBenchmark({ live: args.length === 1 });
    console.log(JSON.stringify(report, null, 2));
    if (report.mode === 'live' && (report.missing.length || report.samples.some(s => s.candidates.some(c => c.error)))) {
      process.exitCode = 1;
    }
  }
}
