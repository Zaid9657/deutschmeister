// Finds English that was left behind on an Arabic page.
//
// Two ways it happened, both found on 2026-12-24:
//   1. RichText.astro turns a word in CAPITALS into <strong>. The page is translated
//      text node by text node, so "seltener BECAUSE OF me" fell into pieces, each
//      piece was translated alone, and the sentence came out half Arabic.
//      translations/snapshot/sentences.json holds such sentences whole.
//   2. RuleContent.astro marks every "wrong / correct" line and every *_de field as
//      German. Some of them are English notes ("Always use die for plurals"), and
//      German is never translated. translations/snapshot/german-marked.json holds
//      those lines.
// check-arabic.mjs runs this over the built pages, tests/arabic-leftovers.test.mjs over
// the catalogues and the grammar snapshot: a new half-translated sentence fails there.

// English words that explain something, without the ones that are German words too
// (in, an, am, was, die, war, so, will, also, her, hat, all, man, name, best …).
const ENGLISH = new Set(`
  a's about accusative adding adjective adjectives after always ambiguous and answer answers any are aren't article articles as at
  be because become becomes been before being belongs between both but by can cannot can't casual change changes changing choose
  colloquial come comes comma common confusing consonant contractions correct could dative depends describe describes did didn't
  different do does doesn't doing don't during each either else ending endings english every everyone everything example examples
  exception exceptions expression expressions first follow follows for forget forgetting friend friends from gender
  genitive german get goes going greeting guess guessing had happen happens has have having he help his horizontal how if
  ignoring informal internal internally into is isn't it it's its just kitchen know language learn learning letter like listen literally location
  look main make makes masculine mean meaning means medicine might mistake mistakes most movement much must my natural naturally
  necessity need needs neither neuter never newspaper next no nominative none normally not nothing noun nouns now object of often
  on once only onto opposite or order other others our out over overusing own particle particles past people permission
  person place places plural polite position positions possibility possible preposition prepositions present professions
  pronoun pronouns pronunciation putting question questions randomly regardless remember rule rules safe same say saying says second
  sentence sentences separable she should show shows since singular some somebody someone something sometimes
  somewhere sound sounds speaker speaking special spoken stay stays stem still subject take takes teacher tells than that the their
  them then there these they thing things think this those three to together too towards translate two understand unless until up
  use used uses usually using vertical very visible vowel vowels want way we were what when where whether which while who whom why
  with without wohin-question word words would wrong writing written yes you your
`.split(/\s+/).filter(Boolean));
// These are German nouns as well. Only the small letter tells the English word.
const GERMAN_NOUNS = new Set(['not','position','person','plural','singular','formal','change','present','speaker','after']);

const letters = /[\p{L}]+(?:['’][\p{L}]+)?/gu;

/** The English words in a line. A word joined by a hyphen (W-word, ge-…) is not counted. */
export function englishWords(text) {
  const found = [];
  for (const match of text.matchAll(letters)) {
    const word = match[0].replace('’', "'");
    if (text[match.index - 1] === '-' || text[match.index + match[0].length] === '-') continue;
    if (GERMAN_NOUNS.has(word.toLowerCase()) && /^\p{Lu}/u.test(word)) continue;
    if (ENGLISH.has(word.toLowerCase())) found.push(word);
  }
  return found;
}

// What may stand in English on purpose: a blank to fill in, a product name, a quoted word.
const quoted = text => text
  .replace(/\{\w+\}|Sentence X-Ray|AI Practice/g, ' ')
  .replace(/\u2066[^\u2069]*\u2069|«[^»]*»|"[^"]*"|“[^”]*”|„[^“”]*[“”]|\([^()ء-ي]*\)/g, ' ');

/** English left inside an Arabic sentence.
 *
 *  A lesson may name an English word on purpose, to compare the two languages. Then the
 *  word stands apart from the sentence: in quotation marks, in brackets of its own, or
 *  between the two invisible direction marks (U+2066 and U+2069), which also keep it in
 *  one piece on a right-to-left line. Everything else is a word nobody translated. */
export const leftoverEnglish = text => /[ء-ي]/.test(text) ? englishWords(quoted(text)) : [];

/** English in a line that is marked as German. A quoted English word is part of the lesson. */
export const englishNote = text => englishWords(text.replace(/"[^"]*"|“[^”]*”|„[^“”]*[“”]/g, ' '));

/** The words RichText.astro would print bold: capitals in the middle of a line. */
export function emphasis(raw) {
  const words = [];
  for (const match of raw.matchAll(/[A-ZÄÖÜ][A-ZÄÖÜ'’-]*[A-ZÄÖÜ]/gu)) {
    const before = raw[match.index - 1];
    const after = raw[match.index + match[0].length];
    if ((before && /[\p{L}\p{N}]/u.test(before)) || (after && /\p{Ll}/u.test(after))) continue;
    if (/^(?:I{1,3}|IV|VI{0,3}|IX|XI{0,2})$/.test(match[0])) continue;
    if (match[0] !== 'BLOSS' && /(^|\n)[^\S\n]*$/.test(raw.slice(0, match.index))) continue;
    words.push(match[0]);
  }
  return words;
}

/** One spelling for a sentence, whether or not its capitals were turned into bold small letters. */
export const fold = text => text.trim().replace(/\s+/g, ' ').toLowerCase().replace(/ß/g, 'ss');

// Fields that no page prints: the *_de columns of a rule, its German hook, the glosses of
// a verb group and the German explanation of a common mistake.
const UNPRINTED = /^rules \S+ (memory_trick_de|key_insight_de|content\.hook_de|content\.groups\..*verbs\.\d+\.de|(content\.)?common_mistakes\.\d+\.explanation_de)$/;

/** Every line of a grammar rule, example or exercise that a page prints as German. */
export function germanMarked(snapshot) {
  const lines = [];
  const walk = (value, key, where) => {
    if (typeof value === 'string') {
      if (/(^|_)de$|^(wrong|correct)$/.test(key) && !UNPRINTED.test(where)) lines.push({ text: value, where });
    } else if (Array.isArray(value)) value.forEach((item, i) => walk(item, key, where + '.' + i));
    else if (value && typeof value === 'object') for (const [k, item] of Object.entries(value)) walk(item, k, where + '.' + k);
  };
  for (const table of ['rules', 'examples', 'exercises']) for (const row of snapshot[table] || []) {
    for (const [key, value] of Object.entries(row)) {
      if (table === 'exercises' && key !== 'question_de') continue;
      if (table === 'examples' && key !== 'sentence_de') continue;
      walk(value, key, table + ' ' + row.id + ' ' + key);
    }
  }
  return lines;
}
