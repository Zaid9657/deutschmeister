// Dump the grammar content tables to a JSON cache usable via
// GRAMMAR_CONTENT_CACHE (see astro-site/src/lib/grammar.js).
//
//   SUPABASE_URL=... SUPABASE_ANON_KEY=... node scripts/dump-grammar-cache.mjs [out.json]
//
// Shape: { topics: [...], rules: [...], examples: [...], exercises: [...] }
// (published content, without topic review metadata). CI can build the
// Astro site offline; it also works as a Supabase-outage fallback.
import { writeFileSync } from 'node:fs';
import { applyGrammarReview } from '../astro-site/src/lib/reviewedGrammar.js';

const url = process.env.SUPABASE_URL || process.env.PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_ANON_KEY || process.env.PUBLIC_SUPABASE_ANON_KEY;
const out = process.argv[2] || 'grammar-content-cache.json';

if (!url || !key) {
  console.error('SUPABASE_URL and SUPABASE_ANON_KEY (or PUBLIC_ variants) are required');
  process.exit(1);
}

async function fetchAll(table) {
  const rows = [];
  const page = 1000;
  const verify = process.argv.includes('--verify-counts');
  let total;
  for (let from = 0; ; from += page) {
    const res = await fetch(`${url}/rest/v1/${table}?select=*&order=id&offset=${from}&limit=${page}`, {
      headers: { apikey: key, Authorization: `Bearer ${key}`, ...(verify && { Prefer: 'count=exact' }) },
      redirect: 'error',
      signal: verify ? AbortSignal.timeout(30000) : undefined,
    });
    if (!res.ok) throw new Error(`${table}: HTTP ${res.status}`);
    const batch = await res.json();
    if (!Array.isArray(batch)) throw new Error(`${table}: expected a page of rows`);
    if (verify) {
      const range = res.headers.get('content-range')?.match(/^(\d+)-(\d+)\/(\d+)$/);
      if (!range || Number(range[1]) !== from || Number(range[2]) !== from + batch.length - 1 ||
          (total !== undefined && total !== Number(range[3]))) throw new Error(`${table}: incomplete or changing page`);
      total = Number(range[3]);
    }
    rows.push(...batch);
    if (batch.length < page || rows.length === total) break;
  }
  if (verify && rows.length !== total) throw new Error(`${table}: truncated response`);
  console.log(`${table}: ${rows.length} rows`);
  return rows;
}

const [topics, rules, examples, exercises] = await Promise.all([
  fetchAll('grammar_topics'),
  fetchAll('grammar_rules'),
  fetchAll('grammar_examples'),
  fetchAll('grammar_exercises'),
]);

// select=* retains is_published, which the offline reader must check too.
// Topics are also bundled into the app. A new editorial column (e.g. owner_id)
// must not silently become part of the public snapshot on the next refresh.
const topicFields = [
  'id', 'sub_level', 'topic_order', 'title_en', 'title_de', 'slug',
  'description_en', 'description_de', 'estimated_time', 'icon', 'is_published',
  'created_at', 'updated_at', 'prerequisite_slugs', 'related_slugs',
];
const publishedTopics = topics.filter((t) => t.is_published === true)
  .map((t) => Object.fromEntries(topicFields.map((field) => [field, t[field]])));
const topicIds = new Set(publishedTopics.map((t) => t.id));
const snapshot = {
  topics: publishedTopics,
  rules: applyGrammarReview(rules.filter((r) => topicIds.has(r.topic_id))),
  examples: applyGrammarReview(examples.filter((e) => topicIds.has(e.topic_id))),
  exercises: applyGrammarReview(exercises.filter((e) => topicIds.has(e.topic_id))),
};

// dumpedAt lets CI warn when the committed cache goes stale.
const exportedAt = new Date().toISOString();
writeFileSync(out, JSON.stringify({ dumpedAt: exportedAt.slice(0, 10), exportedAt, ...snapshot }));
console.log(`Wrote ${out}`);
