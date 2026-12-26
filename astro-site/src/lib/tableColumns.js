// How the tables of a grammar rule are set (components/RuleContent.astro).
//
// 1. Which columns are the German to learn: they are printed bold, so the eye finds the form
//    or the sentence before its translation and its note. The rule content does not say it, so
//    the column head and the cells decide.
// 2. Which short cells stay on one line: on a phone "der Mann" used to break into "der / Mann"
//    although the column beside it had room.
//
// tests/grammar-page-look.test.mjs runs both over every table of the grammar snapshot.

// Heads of columns that explain, label or translate. Never bold.
const EXPLAINS = /^(?:#|number|nr|step|case|kasus|gender|genus|person|pronoun|pronomen|subject|register|feature|aspect|category|type|clause type|situation|scenario|context|topic|function|role|rule|level|time|speaker|group|english.*|.*\benglish|meaning.*|.*\bmeaning|translation|literally|literal.*|in english|notes?|comment|hint|tip|why.*|when.*|what.*|how.*|use|usage|used .*|purpose|effect|focus|difference|.*difference|change\??|noun change|same\??|stressed\??|pattern|structure|word order|verb position|position|breakdown|explanation.*|solution|technique|action|core meaning|time reference|meaning shift|sounds? like|german sound|pronunciation|remember|key.*|frequency|formality|tone|connector|main feeling|field|markers|owner|level|accuracy|formula|common uses|clauses|verb position|bedeutung|erkl[aä]rung|hinweis|regel|funktion|function|fall|zahl|muster|wirkung|typ|satztyp|verbtyp|test|verhalten.*|digital|preis|zeitform|englisch|main feeling|description)$/i;
// Heads that name German material whatever stands in the cells.
const GERMAN = /^(?:german.*|deutsch.*|.*\bgerman|s[aä]tze?|w[oö]rt(?:er)?)$/i;
// Heads of example sentences. They are bold only where no form stands beside them: the eye
// should find "haben", not three lines of "Ich habe einen Hund."
const EXAMPLE = /^(?:.*\bexamples?\b.*|.*beispiele?\b.*|sentences?|.*beispielsatz)$/i;

// English words that no German cell contains (in, an, am, was, die, so, will, also, person, plural … exist in both).
const ENGLISH = new Set(`
  a about accusative add after all always and any are as at be because before beginning being between by can
  cannot case changes classmates clause clauses colleagues comes conjugate conjugated consonant could dative
  definite did different do does don't during each ending endings event events every feminine find first for
  formal formation friends from future gender genitive get goes had has have he her his how i i'm if indefinite
  infinitive informal into is it it's its just kitchen later like long main masculine modal must my negative
  neuter neutral never nominative not noun nouns object of on one only or order other our out own particle past
  people place positive possession preposition prepositions present professions pronoun question regular same
  second she should sound specific stem strangers strong subject tense than that the their them then there they
  thing things third this through time to too two up use used uses using verb verbs very vowel we weak were
  what when where which while who whom whose why with without word words would yes you your
`.split(/\s+/).filter(Boolean));

const letters = /[\p{L}]+(?:['’][\p{L}]+)?/gu;
/** A gloss in brackets is not part of the form it explains: "gut (good)". */
const form = (text) => String(text ?? '').replace(/\([^()]*\)/g, ' ').trim();

/** Does this cell hold German: letters, and no word that only English has? */
export function germanCell(text) {
  const words = form(text).toLowerCase().match(letters) ?? [];
  return words.length > 0 && !words.some((w) => ENGLISH.has(w.replace('’', "'")));
}

/** For each column: is it German to learn? `heads` are the visible heads. */
export function germanColumns(heads, rows) {
  const names = heads.map((head) => String(head ?? '').trim());
  let found = names.map((name, c) => {
    if (EXPLAINS.test(form(name) || name)) return false;
    const cells = rows.map((row) => row[c]).filter((v) => form(v) && !/^[\s—–-]*$/.test(form(v)));
    if (cells.length === 0) return false;
    const share = cells.filter(germanCell).length / cells.length;
    return GERMAN.test(name) || EXAMPLE.test(name) ? share >= 0.4 : share >= 0.75;
  });
  if (found.some((yes, c) => yes && !EXAMPLE.test(names[c]))) found = found.map((yes, c) => yes && !EXAMPLE.test(names[c]));
  // Bold in every column marks nothing.
  return found.every(Boolean) ? found.map(() => false) : found;
}

// The narrowest place a table stands in: a rule card inside a rule card on a 360 px phone.
const NARROW = 262;
const SIDE = 16; // the cell's own space, left and right
const LETTER = { plain: 7.1, bold: 7.6 }; // average width at 14 px
const SHORT = 18; // a longer cell is a sentence and may wrap

const longestWord = (text) => Math.max(0, ...String(text ?? '').split(/\s+/).map((w) => w.length));

/**
 * For each column: keep every cell on one line? Given to the German columns first, then to the
 * others, as long as the whole table still fits the narrowest place.
 */
export function unbrokenColumns(heads, rows, german = heads.map(() => false)) {
  const all = heads.map((head, c) => {
    const cells = rows.map((row) => String(row[c] ?? ''));
    const letter = german[c] ? LETTER.bold : LETTER.plain;
    const headWord = longestWord(head) * LETTER.bold;
    const longest = Math.max(0, ...cells.map((t) => t.length));
    return {
      least: Math.max(headWord, Math.max(0, ...cells.map(longestWord)) * letter),
      whole: Math.max(headWord, longest * letter),
      may: longest <= SHORT && cells.some((t) => /\s/.test(t)),
    };
  });
  const kept = heads.map(() => false);
  let used = all.reduce((sum, col) => sum + col.least + SIDE, 0);
  const order = heads.map((_, c) => c).sort((a, b) => Number(german[b]) - Number(german[a]) || a - b);
  for (const c of order) {
    const more = all[c].whole - all[c].least;
    // A table that is too wide already moves sideways: breaking its forms would not save it.
    if (all[c].may && (used + more <= NARROW || used > NARROW)) { kept[c] = true; used += more; }
  }
  return kept;
}
