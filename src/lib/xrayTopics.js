// The model contract (including cached answers) uses six umbrella names.
// Prefer a published exact match and resolve the others to introductory lessons.
const ALIASES = new Map([
  ['accusative-case', 'accusative-intro'],
  ['word-order', 'basic-sentence-structure'],
  ['articles', 'definite-articles'],
  ['verb-conjugation', 'present-tense-regular'],
  ['modal-verbs', 'modal-verbs-intro'],
  ['adjective-endings', 'adjective-endings-intro'],
]);

// Only the published cache registry can turn a model suggestion into a link.
export function grammarTopicLink(slug, topics, lang = 'en') {
  if (typeof slug !== 'string') return null;
  const published = (id) => topics.find((row) => row.slug === id && row.is_published === true);
  const topic = published(slug) || (ALIASES.has(slug) && published(ALIASES.get(slug)));
  if (!topic) return null;
  const level = topic.sub_level.toLowerCase();
  const title = lang === 'de' ? topic.title_de : topic.title_en;
  const href = `${lang === 'ar' ? '/ar' : ''}/grammar/${level}/${topic.slug}/`;
  return { level, slug: topic.slug, title, href };
}
