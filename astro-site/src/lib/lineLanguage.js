// The "wrong / correct" lines of a grammar rule are German examples in most rules and an
// English explanation in some ("Always learn der/die/das with the noun"). A screen reader
// picks its voice from the lang attribute, so an English line must not be marked German.
//
// English words that explain something and are not German words as well (not: in, an, am,
// was, die, so, will, also, man, name). tests/page-repairs.test.mjs reads every line of the
// grammar snapshot through this list.
const ENGLISH = new Set(`
  ability after always and article articles as because before between by changing comes confusing context contractions
  dative doesn't end feminine find first for forgetting formal guessing ignoring instead into is keeps language learn learning
  main mainly masculine must naturally never nominative not object of only or other overusing particle particles
  permission places plurals professions putting regardless saying say should spoken stays subject take takes tells the these
  to translate use uses using verb verbs which with writing wrong yes you your
`.split(/\s+/).filter(Boolean));

// A gloss in brackets or a quoted word does not make a German example English.
const withoutGloss = (text) => text.replace(/\([^()]*\)|„[^“”]*[“”]|“[^”]*”|"[^"]*"/g, ' ');

/** The lang attribute for one line: 'de' for a German example, undefined for an English line. */
export function lineLang(text) {
  const words = withoutGloss(String(text ?? '')).toLowerCase().match(/[\p{L}]+(?:['’][\p{L}]+)?/gu) ?? [];
  return words.some((w) => ENGLISH.has(w.replace('’', "'"))) ? undefined : 'de';
}
