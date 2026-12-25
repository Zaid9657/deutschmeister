// Answer checking for the lesson engine (docs/course-standard-2026-09-12.md §3).
// Rules: normalise like the rest of the site (src/utils/answerMatch.js), allow
// ONE typo-class slip (Levenshtein ≤ 1 on a word of ≥ 5 letters, diacritics,
// capitalisation) and count it as correct-with-warning — but an article or an
// ending is never a typo: short function words (≤ 4 letters: der/die/das/ein/…)
// and changed inflection endings are wrong, and so are one closed-class word for
// another, a strong participle or modal on the wrong stem, a letter of a spelled
// word, and a typo that also drops a capital the task is about (2026-10-25
// review). Recognition items never get typo credit for a selected distractor.
//
// Three things are decided by the ITEM rather than by the call site or the
// answer string: `isCaseTask(item)` is `item.caseSensitive === true` and
// nothing else (REVIEW #5 BLOCKER 3); `isDictationTask(item)` reads
// kind/type/stage so every grading site agrees on whether a dictation's
// dashes and digit grouping are folded (REVIEW #6 BLOCKER 3); and
// `checkOptionsFor(item)` bundles both of those plus `strict`/`spelling` into
// the one options object every call site should pass to `checkAnswer`.
// `tagError` reads WHERE a sentence differs instead of booking every
// sentence_building miss as 'Verbstellung' (REVIEW #5 MAJOR 14), and a number
// word never reads as a conjugation slip just because the item's topic is a
// verb topic (REVIEW #6 MAJOR 9) — see the decision table above
// tagSentenceError.
import { westernDigits } from './digits.js';
export { westernDigits } from './digits.js';
import { normalizeAnswer } from '../../utils/answerMatch.js';
import { sameAnswer } from '../../data/sameAnswer.js';
import { COURSE_WORDS } from '../../data/courseWords.js';
import { keepsOpening, sameSentenceTask, sentenceTask } from './practiceSentence.js';

// CORRECTED: the exercise was finished, but only after a wrong try that the
// learner fixed on the spot (matching, where a wrong pair never commits). It is
// not a typo — a wrong pair is a vocabulary miss — and not a first-try success.
export const RESULT = { CORRECT: 'correct', TYPO: 'typo', WRONG: 'wrong', CORRECTED: 'corrected' };

/**
 * The ONE result a matching exercise records, whatever number of taps it took.
 * `confused` = the pairs the learner got wrong at least once, as the correct
 * `{ de, en }` (one entry per German word). Any confusion makes the exercise
 * complete-but-not-first-try, tagged Wortschatz; none makes it correct.
 */
export function matchOutcome(confused = []) {
  return confused.length
    ? { result: RESULT.CORRECTED, correct: false, errorTag: 'Wortschatz', confused }
    : { result: RESULT.CORRECT, correct: true, errorTag: null, confused: [] };
}

export function levenshtein(a, b) {
  if (a === b) return 0;
  const m = a.length; const n = b.length;
  if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

/**
 * Eastern Arabic-Indic (٠–٩) and Persian (۰–۹) digits are the same digits as 0–9: most learners type
 * on an Arabic keyboard, and „٨ Uhr" is „8 Uhr" (2026-11-19, the Lektion 2–3 rollout's blind corpus).
 * Folded first, for every item kind, before any other rule reads a number.
 */
// The implementation lives in digits.js so writing needs no practice-bank dependency.

const stripPunct = (s) =>
  s.replace(/[“”„‟«»‹›]/g, '"').replace(/[‘’‚‛ʼ´`]/g, "'")
    .replace(/[.,!?;:"']/g, '').replace(/\s+/g, ' ').trim();

/**
 * Dictation normalisation (REVIEW #2 fix 5). Lektion 6 dictates a phone number,
 * and "0176 234567" is the same answer as "0176-2345 67": the grouping is a
 * choice of the writer, not of the speaker, and a dash is unhearable. So for a
 * dictation — and only there — every dash form becomes a space, the separators
 * inside a run of digits are removed, and the run is compared as one number.
 * Typographic quotes are folded by stripPunct above, for every check.
 */
// German number words → digits, for dictation only (2026-10-07, Codex review): „042 3381" is how
// anyone writes a phone number they heard as „null vier zwei – drei drei acht eins", and „20" is
// „zwanzig". Applied to the expected line AND the answer, so both meet as digits. „ein/eine" (the
// article) is never touched — only „eins", the counting form.
const DICTATION_NUMBERS = {
  null: 0, eins: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9,
  zehn: 10, elf: 11, zwölf: 12, dreizehn: 13, vierzehn: 14, fünfzehn: 15, sechzehn: 16, siebzehn: 17,
  achtzehn: 18, neunzehn: 19, zwanzig: 20, dreißig: 30, vierzig: 40, fünfzig: 50, sechzig: 60,
  siebzig: 70, achtzig: 80, neunzig: 90, hundert: 100,
};
const COMPOUND_UNITS = { ein: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9 };
const TENS = ['zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'];
// The umlaut-free keyboard spellings (zwoelf, fuenfzehn, dreissig) are the same numbers — the
// fold normalizeAnswer applies later, applied here first so both spellings meet (Codex review).
const asciiFold = (w) => w.normalize('NFC').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
const withAscii = (words) => [...new Set(words.flatMap((w) => [w, asciiFold(w)]))];
const NUMBER_VALUE = new Map(Object.entries(DICTATION_NUMBERS).map(([w, v]) => [asciiFold(w), v]));
const UNIT_VALUE = new Map(Object.entries(COMPOUND_UNITS).map(([w, v]) => [asciiFold(w), v]));
// The hundreds are written as ONE word like every other German number (2026-10-25 review, C-063):
// A1.2 L2 dictates „vierhundertachtzig Euro" right after its notice teaches „480 ist
// vierhundertachtzig", and a learner who wrote 480 was marked wrong because only 0–100 were folded.
// [unit]hundert[und][1–99] is the whole class: hundert, einhundert, zweihundertfünfzig, hundertundeins.
const UNIT_ALT = withAscii(Object.keys(COMPOUND_UNITS)).join('|');
const BELOW_HUNDRED = `(?:(?:${UNIT_ALT})und(?:${withAscii(TENS).join('|')})|${withAscii(Object.keys(DICTATION_NUMBERS).filter((w) => w !== 'null' && w !== 'hundert')).join('|')})`;
const NUMBER_RE = new RegExp(
  `(?<!\\p{L})(?:(?:${UNIT_ALT})?hundert(?:und)?(?:${BELOW_HUNDRED})?|${BELOW_HUNDRED}|null)(?!\\p{L})`,
  'giu',
);
/** The value of one number word NUMBER_RE matched (ascii-folded): 480 for „vierhundertachtzig". */
function numberWordValue(word) {
  if (NUMBER_VALUE.has(word)) return NUMBER_VALUE.get(word);
  const hundreds = word.match(/^(.*?)hundert(?:und)?(.*)$/);
  if (hundreds) return (hundreds[1] ? UNIT_VALUE.get(hundreds[1]) : 1) * 100 + (hundreds[2] ? numberWordValue(hundreds[2]) : 0);
  const [, unit, ten] = word.match(/^(.+?)und(.+)$/);
  return UNIT_VALUE.get(unit) + NUMBER_VALUE.get(ten);
}
export const numberWordsToDigits = (text) => String(text ?? '').normalize('NFC')
  .replace(NUMBER_RE, (m) => String(numberWordValue(asciiFold(m))));

export function normalizeDictation(text) {
  return numberWordsToDigits(text)
    // The currency SIGN is the currency word (C-063): „15 €" and „15 EUR" are what a learner writes
    // for „fünfzehn Euro", and both sides are folded, so the key line may use either too.
    .replace(/\s*€\s*/g, ' Euro ')
    .replace(/(?<!\p{L})EUR(?!\p{L})/giu, 'Euro')
    // A decimal comma is a value, not punctuation: „2,0 Euro" must not become „20 Euro" when the
    // later punctuation strip removes the comma (Codex review). The marker survives stripPunct.
    .replace(/(\d),(?=\d)/g, '$1§')
    .replace(/[\u2010-\u2015\u2212\uFF0D-]/g, ' ')
    .replace(/(\d)[\s./]+(?=\d)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

// The German names of the letters. Whoever writes „Ha-A-El-El-O" has spelled HALLO just as well (independent reader, 24 December 2026).
const LETTER_NAMES = { be: 'B', ce: 'C', de: 'D', ef: 'F', ge: 'G', ha: 'H', jot: 'J', jott: 'J', ka: 'K', el: 'L', em: 'M', en: 'N', pe: 'P', ku: 'Q', er: 'R', es: 'S',
  te: 'T', vau: 'V', we: 'W', ix: 'X', ypsilon: 'Y', zett: 'Z', eszett: 'ß' };
/** Letter names become letters only when EVERY part is a letter or a letter's name, and there are at least two parts. */
function lettersOfNames(text) {
  const parts = text.split(' ');
  if (parts.length < 2 || !parts.every((p) => /^\p{L}$/u.test(p) || Object.prototype.hasOwnProperty.call(LETTER_NAMES, p.toLowerCase()))) return text;
  if (parts.every((p) => p.length === 1)) return text;
  return parts.map((p) => LETTER_NAMES[p.toLowerCase()] || (p === 'ß' ? p : p.toUpperCase())).join(' ');
}

/**
 * Spelled-out-word normalisation (REVIEW #4 BLOCKER 1). "Buchstabieren Sie den
 * Gruß: Hallo → ___" with `answer: 'H-A-L-L-O'` used to reject `HALLO` and
 * `H A L L O`: stripPunct never removed dashes, so the task writer's choice of
 * separator became the exam question. Every dash variant becomes a space and the
 * whitespace BETWEEN single letters is then removed, so the letter sequence is
 * compared as one word however the learner separated it.
 */
export function normalizeSpelling(text) {
  return lettersOfNames(String(text ?? '')
    .normalize('NFC')
    .replace(/[\u2010-\u2015\u2212\uFF0D.,/:·-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim())
    .replace(/(?<=(^|\s)\p{L})\s+(?=\p{L}(\s|$))/gu, '')
    .trim();
}

/** An expected answer that is a spelled-out word: "H-A-L-L-O", "T S C H Ü S S". */
export const SPELLED_OUT_RE = /^\p{L}([\s\u2010-\u2015\u2212\uFF0D.,/:·-]+\p{L})+$/u;

/** True when any accepted answer is a spelled-out letter sequence. */
export function spellingApplies(expected) {
  const list = Array.isArray(expected) ? expected : [expected];
  // A dictated line ends like a sentence: „C-H-A-K-I-R-I." is still a spelled word (Codex review).
  return list.some((a) => SPELLED_OUT_RE.test(String(a ?? '').normalize('NFC').trim().replace(/[.!?]+$/, '')));
}

const numbersIn = (s) => (String(s).match(/\d+/g) || []).join(',');

/** Negation, at any length: „keine" → „eine" is one edit and the opposite meaning. */
const NEGATION_RE = /^(?:nicht|nie|kein|keine|keinen|keinem|keiner|keines)$/;

/** The one word two prepared answers differ in, when both have the same number of words; else null. */
function changedWord(given, expected) {
  const g = given.split(' ');
  const e = expected.split(' ');
  if (g.length !== e.length) return null;
  const at = e.findIndex((w, i) => w !== g[i]);
  return at < 0 ? null : { expected: e[at], given: g[at], at };
}

/**
 * `given` is `expected` with one letter typed twice — a key that bounced („bistt" for „bist", „hatt"
 * for „hat"). Never a letter added in front or inside: „mein" for „ein", „bist" for „ist", „dein" for
 * „den" and „Der" for „Er" are other words, and the old „one extra character anywhere" let every one
 * of them through as a typo (2026-10-25 review, C-051/C-061).
 */
const oneKeyDoubled = (given, expected) =>
  given.length === expected.length + 1
  && [...given].some((ch, i) => (ch === given[i - 1] || ch === given[i + 1])
    && given.slice(0, i) + given.slice(i + 1) === expected);

/**
 * THE CLOSED CLASSES OF THE LANGUAGE (2026-10-25 review, C-051/C-061): the articles, kein- and the
 * possessives in every declension, the personal and reflexive pronouns, the finite forms of sein,
 * haben and the modals, the short prepositions with their contractions, and denn/dass/des. One of
 * them typed where another belongs is a grammar decision — „Er bist Lehrer.", „dein Markt" for „den
 * Markt", „Das ist deine Party." for „meine Party", „Ich wohne ein Berlin." — however close the two
 * spellings are, and an item counted it as „Almost — just a typo", i.e. correct, in the lesson, the
 * checkpoint and the review. A misspelling that is no word of the class („mene" for „meine") is
 * still a slip. Folded like a prepared answer (normalizeAnswer: lower case, ä → ae, ß → ss).
 */
const declined = (stems) => stems.flatMap((s) => ['', 'e', 'en', 'em', 'er', 'es'].map((e) => `${s}${e}`));
const CLOSED_CLASS = new Set([
  'der', 'die', 'das', 'den', 'dem', 'des',
  ...declined(['ein', 'kein', 'mein', 'dein', 'sein', 'ihr', 'unser']), 'euer', 'eure', 'euren', 'eurem', 'eurer', 'eures',
  'ich', 'du', 'er', 'sie', 'es', 'wir', 'mich', 'dich', 'sich', 'uns', 'euch', 'mir', 'dir', 'ihm', 'ihn', 'ihnen',
  'bin', 'bist', 'ist', 'sind', 'seid', 'war', 'warst', 'waren', 'wart',
  'habe', 'hast', 'hat', 'haben', 'habt', 'hatte', 'hattest', 'hatten', 'hattet',
  'kann', 'kannst', 'koennen', 'koennt', 'muss', 'musst', 'muessen', 'muesst', 'darf', 'darfst', 'duerfen', 'duerft',
  'soll', 'sollst', 'sollen', 'sollt', 'will', 'willst', 'wollen', 'wollt', 'mag', 'magst', 'moegen', 'moegt',
  'moechte', 'moechtest', 'moechten', 'moechtet',
  'in', 'im', 'ins', 'an', 'am', 'ans', 'um', 'zu', 'zum', 'zur', 'von', 'vom', 'bei', 'beim', 'mit', 'aus', 'auf',
  'nach', 'vor', 'fuer',
  'denn', 'dass',
]);

const VOWEL_RE = /^[aeiouy]$/;

/**
 * The one edit that turns `expected` into `given` — a letter swapped, added or dropped — or null
 * when they differ in more. `doubled`: the added or dropped letter stands beside its own twin, the
 * bounce of a key („genomen", „getrunkken"), which changes no form.
 */
function oneEdit(given, expected) {
  if (given.length === expected.length) {
    const at = [...expected].findIndex((c, i) => c !== given[i]);
    if (at < 0 || given.slice(at + 1) !== expected.slice(at + 1)) return null;
    return { kind: 'swap', from: expected[at], to: given[at] };
  }
  const [longer, shorter] = given.length > expected.length ? [given, expected] : [expected, given];
  if (longer.length !== shorter.length + 1) return null;
  let at = [...shorter].findIndex((c, i) => c !== longer[i]);
  if (at < 0) at = shorter.length;
  if (longer.slice(0, at) + longer.slice(at + 1) !== shorter) return null;
  const ch = longer[at];
  return { kind: given.length > expected.length ? 'added' : 'dropped', ch, doubled: ch === longer[at - 1] || ch === longer[at + 1] };
}

/**
 * `given` is `expected` with two neighbouring letters swapped inside one word („Eltren", „gebroen",
 * „Brduer") — the commonest slip on a phone keyboard, which Levenshtein counts as two edits (2026-11-19,
 * the Lektion 2–3 rollout's blind corpus). Never two vowels: „ie"/„ei", „eu"/„ue" is the spelling the
 * learner has to know and often another word or form („schrieben"/„schreiben", „Lied"/„Leid", „sei"/
 * „sie"). The ending rule (endingDiffers) still applies, so a swap that moves the last letter is no slip.
 */
function oneSwap(given, expected) {
  if (given.length !== expected.length || given === expected) return false;
  const at = [...expected].findIndex((c, i) => c !== given[i]);
  const [a, b] = [expected[at], expected[at + 1]];
  if (b === undefined || a === b || given[at] !== b || given[at + 1] !== a || given.slice(at + 2) !== expected.slice(at + 2)) return false;
  if (!/\p{L}/u.test(a) || !/\p{L}/u.test(b)) return false;
  return !(/^[aeiouyäöü]$/i.test(a) && /^[aeiouyäöü]$/i.test(b));
}

/**
 * Short words the course standard keeps from typo credit even though they are not in CLOSED_CLASS:
 * question words, conjunctions, particles and adverbs of degree, where one letter is another word.
 */
const SHORT_FUNCTION = new Set(['und', 'oder', 'aber', 'auch', 'noch', 'nur', 'sehr', 'wie', 'wo', 'was', 'wer', 'wen', 'wem',
  'wann', 'hier', 'dort', 'da', 'man', 'ja', 'nein', 'doch', 'mal', 'schon', 'bis', 'seit', 'oft', 'ganz', 'gern', 'mehr', 'viel',
  'dann', 'so', 'als', 'ob', 'wenn', 'nun', 'hin', 'her', 'ohne', 'gegen', 'durch', 'ueber']);
const grammarWord = (w) => CLOSED_CLASS.has(w) || SHORT_FUNCTION.has(w) || NEGATION_RE.test(w) || NUMBER_VALUE.has(w);

/**
 * A slip in a word of three or four letters (2026-11-19, the Lektion 2–3 rollout's blind corpus:
 * „at" for „alt"). One letter there is usually grammar („der"/„den", „ein"/„eine", „ist"/„isst"), so
 * only a CONTENT word qualifies, and only in the two shapes that keep its first and last letter: one
 * consonant dropped from inside it („at", „get" for „geht"), or two letters inside it swapped („jnug").
 * Neither form may be a grammar word („Mann" → „man", „arm" → „am", „habt" → „hat"), and never a noun:
 * a short noun less one letter is too often another noun („Kid" for „Kind", „Ur" for „Uhr"; blind slip
 * corpus). A dropped vowel („Bs" for „Bus") or last letter („gu" for „gut") changes the word itself and
 * stays wrong. `rawExpected` is the expected word as printed, capitals kept.
 */
function shortSlip(given, expected, rawExpected) {
  if (expected.length < 3 || expected.length > 4 || grammarWord(expected) || grammarWord(given)) return false;
  if (!/^\p{Ll}/u.test(rawExpected || '')) return false;
  if (given.length === expected.length - 1) {
    return [...expected].some((c, i) => i > 0 && i < expected.length - 1 && !VOWEL_RE.test(c) && /\p{L}/u.test(c)
      && expected.slice(0, i) + expected.slice(i + 1) === given);
  }
  return given.length === expected.length && given[0] === expected[0] && given.at(-1) === expected.at(-1) && oneSwap(given, expected);
}

/**
 * A NEAR MISS THAT IS ANOTHER WORD IS ANOTHER ANSWER (2026-11-20). A typo counts as correct in the
 * lesson, the checkpoint and the review, and the slip rules above let through „Er isst Lehrer.“ for
 * „ist“, „Das ist der Stahl.“ for „Stuhl“ and „Die Mitte kostet …“ for „Miete“: each a word the
 * learner may well mean. The changed word is a different answer when
 *   - it is itself a word the course shows (COURSE_WORDS, generated from both courses by
 *     scripts/build-course-words.mjs): „isst“, „Mitte“, „laufen“ for „kaufen“; or
 *   - one vowel stands for another: the vowel is the word („Stahl“/„Stuhl“, „Spruch“/„Sprich“,
 *     „Hund“/„Hand“), whether or not the course teaches the other one.
 * A missing umlaut stays the slip the standard says it is („schon“ for „schön“, „Bruder“ for
 * „Brüder“ on a keyboard without umlauts): `givenRaw`/`expectedRaw` are the words as typed and printed.
 */
const stripUmlauts = (s) => String(s || '').toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss');
function realWordSlip(given, expected, givenRaw, expectedRaw) {
  if (!given || given === expected || stripUmlauts(givenRaw) === stripUmlauts(expectedRaw)) return false;
  if (COURSE_WORDS.has(given)) return true;
  const e = oneEdit(given, expected);
  return Boolean(e) && e.kind === 'swap' && VOWEL_RE.test(e.from) && VOWEL_RE.test(e.to);
}

/** A vowel changed, added or dropped — the stem vowel is the form („muss"/„müss", „weiß"/„wiss"). */
const vowelEdit = (e) => Boolean(e) && (e.kind === 'swap' ? VOWEL_RE.test(e.from) && VOWEL_RE.test(e.to) : !e.doubled && VOWEL_RE.test(e.ch));

/**
 * THE STRONG PARTICIPLE IS ITS STEM (2026-10-25 review, C-053/C-062). „getrinken", „gegingen",
 * „gesprechen" and „geessen" are getrunken, gegangen, gesprochen and gegessen formed wrongly — the
 * one thing an A1.2 Perfekt item asks — and each came back as a typo. A strong participle is ge- +
 * stem + -en, after a separable prefix too („angerufen", „ferngesehen"); a lower-case word, so a
 * plural noun („Gedanken", „Geschenken") is not one. Inside that stem another vowel, or a letter
 * dropped or added, is the form; a doubled letter („genomen") stays the slip it is everywhere else.
 */
const STRONG_PARTICIPLE_RE = /^((?:ab|an|auf|aus|bei|ein|fern|fest|her|hin|los|mit|nach|vor|weg|zu|zurueck|zusammen)?ge)([a-z]{2,})en$/;
function participleSlip(given, expected, rawExpected) {
  const m = STRONG_PARTICIPLE_RE.exec(expected);
  if (!m || !/^\p{Ll}/u.test(rawExpected || '')) return false;
  const [, head, stem] = m;
  if (!given.startsWith(head) || !given.endsWith('en')) return false;
  const e = oneEdit(given.slice(head.length, -2), stem);
  return Boolean(e) && (e.kind === 'swap' ? VOWEL_RE.test(e.from) && VOWEL_RE.test(e.to) : !e.doubled);
}

/** The singular modal forms (and wissen's): their vowel IS the person — „muss" ich/er, „müssen" wir. */
const MODAL_SINGULAR = new Set(['muss', 'musst', 'kann', 'kannst', 'darf', 'darfst', 'will', 'willst', 'soll', 'sollst', 'mag', 'magst', 'weiss', 'weisst']);
const modalSlip = (given, expected) => MODAL_SINGULAR.has(expected) && vowelEdit(oneEdit(given, expected));

/**
 * Inflectional endings, longest first. Standard §3: an ending is never a typo. The last-letter test
 * below let through every ending change that keeps the final letter — „lernt" for „lernst",
 * „arbeitst" for „arbeitest", „heißst" for „heißt" (DaF review #5, A1.2 MAJOR 9, measured on both
 * pools). Two words are another ending of the same stem when both split into that stem plus two
 * different non-empty endings; a noun that merely ends like one („Kaffe" for „Kaffee") does not.
 */
const ENDINGS = ['test', 'ten', 'tet', 'est', 'te', 'st', 'et', 'en', 'em', 'er', 'es', 'e', 't', 'n', 's'];
const stemSplits = (w) => ENDINGS.filter((x) => w.length >= x.length + 3 && w.endsWith(x)).map((x) => [w.slice(0, -x.length), x]);
const otherEnding = (a, b) => stemSplits(a).some(([s, x]) => stemSplits(b).some(([t, y]) => s === t && x !== y));

// Present-tense strong stems, after normalizeAnswer's umlaut/ß fold. Changing the stem vowel is
// conjugation even when the ending stays -t („spricht/sprecht", „fährt/fahrt"). Equal prefixes
// preserve the rule for compounds („vorliest/vorlest") without treating every vowel slip as grammar.
const STRONG_STEMS = [
  ['sprech', 'sprich'], ['les', 'lies'], ['fahr', 'faehr'], ['ess', 'iss'], ['seh', 'sieh'],
  ['nehm', 'nimm'], ['geb', 'gib'], ['helf', 'hilf'], ['treff', 'triff'], ['lauf', 'laeuf'],
  ['schlaf', 'schlaef'], ['trag', 'traeg'], ['wasch', 'waesch'], ['halt', 'haelt'],
  ['fall', 'faell'], ['lass', 'laess'], ['fang', 'faeng'], ['stoss', 'stoess'],
  ['werf', 'wirf'], ['brech', 'brich'], ['sterb', 'stirb'], ['tret', 'tritt'],
  ['vergess', 'vergiss'], ['empfehl', 'empfiehl'], ['befehl', 'befiehl'], ['fress', 'friss'],
  ['mess', 'miss'], ['stech', 'stich'], ['gelt', 'gilt'], ['rat', 'raet'], ['brat', 'braet'],
  ['grab', 'graeb'], ['blas', 'blaes'], ['berg', 'birg'], ['schlag', 'schlaeg'],
  ['wachs', 'waechs'], ['sauf', 'saeuf'], ['schmelz', 'schmilz'],
  ['schwell', 'schwill'], ['quell', 'quill'], ['schreck', 'schrick'],
];

function otherStrongStem(a, b) {
  return STRONG_STEMS.some(([base, changed]) =>
    // The du-imperative is the bare changed stem („Sprich!", „Vergiss!"), so „Sprech" is the form the
    // item teaches, not a slip (2026-10-25 review, C-062). Whole words only: a noun that merely ends
    // like a stem („Gefahr"/„Gefähr", „Vorschlag") keeps its spelling allowance.
    (a === base && b === changed) || (a === changed && b === base)
    || ['e', 'st', 't', 'en', 'et'].some((ending) => {
      const plain = `${base}${ending}`; const strong = `${changed}${ending}`;
      return (a.endsWith(plain) && b.endsWith(strong) && a.slice(0, -plain.length) === b.slice(0, -strong.length))
        || (a.endsWith(strong) && b.endsWith(plain) && a.slice(0, -strong.length) === b.slice(0, -plain.length));
    }));
}

function endingDiffers(user, expected) {
  const u = user.split(' '); const e = expected.split(' ');
  if (u.length !== e.length) return true;
  return u.some((w, i) => w !== e[i] && (w.slice(-1) !== e[i].slice(-1) || otherEnding(w, e[i]) || otherStrongStem(w, e[i])));
}

/**
 * Topics where a one-letter slip IS the answer — an article, a possessive, a
 * pronoun or a plural is nothing but its ending, so there is no typo to forgive.
 *
 * NARROWED by REVIEW #2 §E: the old pattern also matched every verb topic, i.e.
 * nine of the twelve Lektionen, and the engine checks WHOLE TYPED SENTENCES on
 * those ("Ich brauche ein Handy."). A missing umlaut on a foreign keyboard then
 * came back as a grammar error with a tagError and a requeue. Verb topics get
 * the Levenshtein allowance again; the ending topics do not.
 */
export const STRICT_TOPIC = /article|possessive|pronoun|plural|kasus|case/i;

/**
 * Strictness is also bounded by the SHAPE of the expected answer: at most one
 * space. "Der" and "Viertel vor" are an ending and a chunk, and a slip in them
 * is the mistake the item is about; a full sentence is mostly spelling, and is
 * always allowed its one typo (REVIEW #2 §E).
 */
export const STRICT_MAX_SPACES = 1;

/** True when `expected` is short enough for strict mode to apply to it. */
export function strictApplies(expected) {
  const norm = stripPunct(normalizeAnswer(expected));
  return (norm.match(/ /g) || []).length <= STRICT_MAX_SPACES;
}

/**
 * A case-only difference: the two strings are the same answer once case is
 * folded, but not with the case the learner typed. Umlaut respellings
 * (waere/wäre) are NOT case-only — they stay the forgiven spelling they were.
 */
function caseOnlyDiff(rawUser, rawAccepted) {
  return rawUser !== rawAccepted && rawUser.toLowerCase() === rawAccepted.toLowerCase();
}

/** A whole sentence that differs in its first letter only. */
const firstLetterOnly = (rawUser, rawAccepted) => rawAccepted.split(' ').length > 2 && rawUser.slice(1) === rawAccepted.slice(1);

/** normalizeAnswer's umlaut and ß fold WITHOUT its lower-casing: there a capital is a letter of its own. */
const caseKept = (s) => s.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue')
  .replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss').replace(/ẞ/g, 'SS');

/**
 * checkAnswer(userInput, expected: string | string[],
 *   { strict, dictation, caseSensitive, spelling, choice }) → { result, expected, reason? }.
 *
 * result ∈ RESULT, `expected` echoes the best matching accepted answer, and
 * `reason: 'case'` marks a miss that is nothing but Groß-/Kleinschreibung so the
 * UI can say so.
 *
 * strict = true disables the typo allowance for single-token answers (pass
 * STRICT_TOPIC.test(item.topic)); dictation = true additionally folds dashes and
 * digit grouping (see normalizeDictation); spelling = true folds the separators
 * of a spelled-out word (see normalizeSpelling) and is turned on automatically
 * when an accepted answer looks like one (REVIEW #4 BLOCKER 1).
 *
 * choice = true says the answer was PICKED from printed options (isChoiceItem): it is right or wrong
 * as printed — no typo allowance and no spelling fold, because picking a printed „sechszehn" or
 * „dreisig" is a choice, not a slip of the keyboard (DaF review #5, A1.2 MAJOR 9).
 *
 * caseSensitive = true makes capitalisation part of the answer (REVIEW #4
 * BLOCKER 3: the polite `Ihr`, whose whole point is the capital I) — a case-only
 * miss is then RESULT.WRONG and tagError calls it 'Rechtschreibung'. With
 * caseSensitive off a case-only miss is RESULT.TYPO, i.e. one retry, which is
 * what the standard §3 says capitalisation is worth; it is NOT silently correct
 * any more. Spelled-out words have no meaningful case and are exempt.
 */
const accentsFolded = (s) => s.normalize('NFD').replace(/\p{M}/gu, '');

/**
 * A taught number stem is grammar/spelling to learn, not a bounced key. Compare repaired words
 * with the key, so a real slip elsewhere still gets its usual retry. ß/ss is folded already;
 * zwei/zwo and the correct sech-/sieb- stems are untouched.
 */
export function repairedNumberWord(word) {
  return word
  .replace(/einsund(?=zwanzig|dreissig|vierzig|fuenfzig|sechzig|siebzig|achtzig|neunzig)/g, 'einund')
  .replace(/sechs(?=zehn|zig)/g, 'sech')
  .replace(/sieben(?=zehn|zig)/g, 'sieb')
  .replace(/drei(?:s|z|sz|ssz)ig/g, 'dreissig');
}

function numberFormMistake(input, accepted) {
  const words = (value) => normalizeAnswer(String(value)).match(/\p{L}+/gu) || [];
  const keys = new Set(accepted.flatMap(words));
  for (const word of words(input)) {
    const repaired = repairedNumberWord(word);
    if (word !== repaired && keys.has(repaired)) return { given: word, expected: repaired };
  }
  return null;
}

export function checkAnswer(typed, expected, {
  strict = false, dictation = false, caseSensitive = false, spelling = false, choice = false, readingAnswer = false, wordOrder = false, spelledLine = null,
  contractions = false, numerals = false, sentence = null,
} = {}) {
  const accepted = (Array.isArray(expected) ? expected : [expected]).filter(Boolean);
  // „Welcher Buchstabe heißt Ypsilon?" — „das Y" and „der Buchstabe Y" name the same letter as „Y" (independent reader,
  // 24 December 2026). Only where the key is one letter; what was heard, chosen or laid with tiles stays as it is.
  const userInput = !dictation && !choice && !wordOrder && accepted.some((a) => /^\p{L}$/u.test(String(a).trim()))
    ? String(typed ?? '').replace(/^\s*(?:das|(?:der\s+)?buchstabe)\s+(\p{L})[\s.!]*$/iu, '$1') : typed;
  const spellingMode = spelling || spellingApplies(accepted);
  const fold = (s) => {
    let t = westernDigits(String(s ?? '').normalize('NFC'));
    if (dictation) t = normalizeDictation(t);
    // A reading gap asks for a fact, so 10 and zehn express the same value.
    // Do not apply dictation's digit-group joining: 4 50 is not the price 450.
    if (readingAnswer) t = numberWordsToDigits(t);
    if (spellingMode) t = normalizeSpelling(t.trim().replace(/[.!?]+$/, ''));
    return t;
  };
  // Raw = trimmed, whitespace-collapsed, punctuation-folded — but case and
  // umlauts preserved, so it can answer the capitalisation question.
  const raw = (s) => stripPunct(fold(s));
  const prepare = (s) => stripPunct(normalizeAnswer(fold(s)));
  const user = prepare(userInput);
  const rawUser = raw(userInput);
  if (!user) return { result: RESULT.WRONG, expected: accepted[0] || '' };
  const numberForm = numberFormMistake(userInput, accepted);
  if (numberForm) return { result: RESULT.WRONG, expected: accepted[0] || '', reason: 'number-form', numberForm };

  if (sentence?.opening && !keepsOpening(userInput, sentence.opening)) {
    const opening = String(userInput).trim().split(/\s+/).slice(0, sentence.opening.split(/\s+/).length).join(' ');
    // The required opening still permits the same spelling slip as the sentence.
    if (checkAnswer(accentsFolded(opening), accentsFolded(sentence.opening), { caseSensitive }).result === RESULT.WRONG) {
      return { result: RESULT.WRONG, expected: accepted[0] || '', reason: 'task' };
    }
  }

  // Tiles carry the source line's capitals and punctuation with them. Moving
  // one cannot be a spelling slip; only an exact, licensed word order passes.
  if (wordOrder) {
    const orders = accepted.filter((a) => prepare(a) === user);
    const match = orders.find((a) => !caseSensitive || raw(a) === rawUser || firstLetterOnly(rawUser, raw(a)));
    if (match) return { result: RESULT.CORRECT, expected: match };
    if (orders.length && caseSensitive) return { result: RESULT.WRONG, expected: orders[0], reason: 'case' };
    return { result: RESULT.WRONG, expected: accepted[0] || '' };
  }

  if (choice) {
    for (const a of accepted) {
      if (raw(a) === rawUser) return { result: RESULT.CORRECT, expected: a };
      if (raw(a).toLowerCase() === rawUser.toLowerCase()) {
        return caseSensitive ? { result: RESULT.WRONG, expected: a, reason: 'case' } : { result: RESULT.CORRECT, expected: a };
      }
    }
    return { result: RESULT.WRONG, expected: accepted[0] || '' };
  }

  for (const a of accepted) {
    if (raw(a) === rawUser) return { result: RESULT.CORRECT, expected: a };
  }
  for (const a of accepted) {
    if (prepare(a) !== user) continue;
    if (spellingMode || !caseOnlyDiff(rawUser, raw(a))) return { result: RESULT.CORRECT, expected: a };
    // A sentence's first letter is the slip it is everywhere; the capital a case task asks for stands inside the sentence
    // („fahren Sie morgen …?“ against „Fahren sie morgen …?“; independent score, 2026-11-25).
    return caseSensitive && !firstLetterOnly(rawUser, raw(a))
      ? { result: RESULT.WRONG, expected: a, reason: 'case' }
      : { result: RESULT.TYPO, expected: a, reason: 'case' };
  }
  // Phone keyboards often omit accents in loanwords. German umlauts were already folded
  // by prepare, so schon/schön remain different words. A selected/tiled/spelled answer gets no slip credit.
  if (!spellingMode && !choice && !wordOrder) {
    const accented = accepted.find((a) => accentsFolded(prepare(a)) === accentsFolded(user)
      && (!caseSensitive || accentsFolded(rawUser) === accentsFolded(raw(a))));
    if (accented) return { result: RESULT.TYPO, expected: accented };
  }
  // The whole spelled word typed where one letter of it was asked („T-S-C-H-Ü-S-S“ for „T-S-C-H-___-S-S“).
  if (spelledLine && /^\s*\p{L}(?:\s*[-–\s]\s*\p{L})+[.!]?\s*$/u.test(String(userInput))) {
    const letters = (s) => String(s).toLocaleUpperCase('de').replace(/[^\p{L}]/gu, '');
    const hit = accepted.find((a) => letters(spelledLine.replace(/_{2,}/, a)) === letters(userInput));
    if (hit) return { result: RESULT.CORRECT, expected: hit };
  }
  // Words that ask the same are the same answer, taught or not: a learner who writes „Wieso" where
  // the course taught „Warum" has made no mistake (DaF review #10, A1.2 B1). Here, not in `accepted`,
  // because an accepted form counts as item lexis and would stamp the item unservable. The groups
  // live in src/data/sameAnswer.js, which the grammar pages' island grades by too.
  for (const a of accepted) {
    if (sameAnswer(prepare(a), user)) return { result: RESULT.CORRECT, expected: a };
  }
  // Free variants are the same answer, by rule rather than by a widened key (2026-10-25 re-evaluation,
  // re-landed 2026-11-19): „gerne" is „gern", „geht's" is „geht es", where the task is not about the
  // short form „zu dem Bahnhof" is „zum Bahnhof", and in a sentence whose task is not about numbers
  // „12 Euro" is „zwölf Euro" (checkOptionsFor). A dictation is what was heard, and a spelled word is
  // only its letters, so neither folds.
  if (!dictation && !spellingMode) {
    const variant = (s) => {
      const words = numerals && String(s ?? '').trim().split(/\s+/).length >= 3 ? numberWordsToDigits(s) : s;
      let t = (caseSensitive ? raw : prepare)(words).replace(/(?<!\p{L})zwo(?!\p{L})/gu, 'zwei')
        .replace(/(?<!\p{L})gerne(?!\p{L})/gu, 'gern')
        .replace(/(?<!\p{L})(geht|gibt)s(?!\p{L})/giu, '$1 es');
      if (contractions) {
        t = t.replace(/(?<!\p{L})zu dem(?!\p{L})/gu, 'zum').replace(/(?<!\p{L})zu der(?!\p{L})/gu, 'zur')
          .replace(/(?<!\p{L})bei dem(?!\p{L})/gu, 'beim').replace(/(?<!\p{L})von dem(?!\p{L})/gu, 'vom');
      }
      return t;
    };
    const given = variant(userInput);
    for (const a of accepted) if (variant(a) === given) return { result: RESULT.CORRECT, expected: a };
  }
  if (sentence && !dictation && !spellingMode && !choice && !wordOrder) {
    for (const a of accepted) {
      const match = sameSentenceTask(userInput, a, sentence);
      if (!match) continue;
      if (caseSensitive && match.smallWord) return { result: RESULT.WRONG, expected: a, reason: 'case' };
      return { result: match.smallStart || match.smallWord ? RESULT.TYPO : RESULT.CORRECT, expected: a };
    }
  }
  for (const a of accepted) {
    // A spelled word is nothing BUT its letters: „H-A-L-O" for „H-A-L-L-O", „Wilkommen" read off
    // „W-I-L-L-K-O-M-M-E-N" and „CHAIRI" for the dictated „C-H-A-K-I-R-I" drop exactly the letter
    // the task is about (2026-10-25 review, C-052). The separators are folded above; no letter is.
    if (spellingMode) continue;
    if (strict && strictApplies(a)) continue;
    const norm = prepare(a);
    const shortFunctionWord = norm.length <= 4 && !norm.includes(' ');
    if (shortFunctionWord) {
      // A one-word answer of three or four letters: only shortSlip's two shapes, in a content word.
      if (!caseSensitive && !user.includes(' ') && numbersIn(user) === numbersIn(norm) && shortSlip(user, norm, raw(a))
        && !realWordSlip(user, norm, rawUser, raw(a))) return { result: RESULT.TYPO, expected: a };
      continue;
    }
    // A different number is a different answer, never a typo: „90" for „20" is one character off.
    if (numbersIn(user) !== numbersIn(norm)) continue;
    // So is a changed SHORT word inside a sentence: „ein" for „bin" or „kein", „dem" for „den" are
    // grammar and meaning, and so is any change to a negation (Codex score review, 2026-10-08 — a
    // graded checkpoint accepted „Ich ein von Beruf Lehrer."). The guard above only covers one-word
    // answers. A short word typed whole with one key bounced („bistt") is still a slip. So, at any
    // length, are one closed-class word for another („deine" for „meine") and a strong participle
    // or a modal formed on the wrong stem (see CLOSED_CLASS, participleSlip, modalSlip).
    const changed = changedWord(user, norm);
    if (changed && (NEGATION_RE.test(changed.expected) || NEGATION_RE.test(changed.given)
      || (CLOSED_CLASS.has(changed.expected) && CLOSED_CLASS.has(changed.given))
      || (changed.expected.length <= 4 && !oneKeyDoubled(changed.given, changed.expected)
        && !shortSlip(changed.given, changed.expected, raw(a).split(' ')[changed.at]))
      || participleSlip(changed.given, changed.expected, raw(a).split(' ')[changed.at])
      || modalSlip(changed.given, changed.expected)
      || realWordSlip(changed.given, changed.expected, rawUser.split(' ')[changed.at], raw(a).split(' ')[changed.at]))) continue;
    if (norm.length >= 5 && levenshtein(user, norm) === 1 && !endingDiffers(user, norm)) {
      // On a case task the capital is one of the letters: a typo PLUS the lost polite capital
      // („Wie geht es ihnenn?") is two slips, not one, where „ihnen?" alone is wrong (X-042).
      if (caseSensitive && levenshtein(caseKept(rawUser), caseKept(raw(a))) !== 1) continue;
      return { result: RESULT.TYPO, expected: a };
    }
    // Two neighbouring letters swapped (oneSwap), read with the umlauts kept („mdüe" for „müde") and
    // folded („Maedhcen"). On a case task the capitals must otherwise match. A swap that moves the last
    // letter keeps the ending rule, except in a noun inside a sentence („Abfahtr", „Rucksakc"): a swap
    // changes no letter, so it cannot make a plural or a case ending — unless both orders split into
    // the same stem and two endings (otherEnding).
    const lower = (s) => s.toLowerCase();
    const nounWord = changed && changed.at > 0 && /^\p{Lu}/u.test(raw(a).split(' ')[changed.at] || '')
      && !otherEnding(changed.given, changed.expected) && !otherStrongStem(changed.given, changed.expected);
    if (norm.length >= 5 && (oneSwap(user, norm) || oneSwap(lower(rawUser), lower(raw(a)))) && (!endingDiffers(user, norm) || nounWord)) {
      if (caseSensitive && !oneSwap(rawUser, raw(a)) && !oneSwap(caseKept(rawUser), caseKept(raw(a)))) continue;
      return { result: RESULT.TYPO, expected: a };
    }
  }
  return { result: RESULT.WRONG, expected: accepted[0] || '' };
}

/**
 * True when capitalisation IS the task — decided by the TASK, not by the shape
 * of the answer: `item.caseSensitive === true` and nothing else (REVIEW #5
 * BLOCKER 3).
 *
 * The previous version tested the accepted answers against
 * `/^Ihr(e|en)?$/` on possessive-article items, and a regex on the answer form
 * cannot tell a polite `Ihr` from a capitalised sentence opener: it fired on
 * `extra-a11-l12-10` ("___ Geschenke sind hier. (sie, Plural)", accepted
 * `Ihre`), where the item's own explanation says the answer is *ihre* — the
 * learner typed what the explanation taught and got a red X — and it missed
 * `extra-a11-l03-08` ("sprechen ___ Englisch?" → `Sie`) and
 * `extra-a11-l01-06` ("Wie geht es ___?" → `Ihnen`), the two places where the
 * polite capital IS the point, because neither is a possessive-article item.
 * The flag is now carried by the item itself (the items own it, the checker
 * only reads it), so `Sie/Ihnen/Ihr/Ihre` politeness items opt in wherever they
 * live and a plain sentence-initial capital never does. Pass the result as
 * `checkAnswer(..., { caseSensitive: isCaseTask(item) })`.
 */
export function isCaseTask(item) {
  return item?.caseSensitive === true;
}

/**
 * True when the item is a dictation (heard, not read) — decided by the ITEM,
 * not by the call site (REVIEW #6 BLOCKER 3, the second half). Round 5 made
 * `caseSensitive` an item flag but left `dictation` to whoever calls
 * `checkAnswer`, and `buildCheckpoint.js`'s `isItemCorrect()` was one of the
 * call sites that never passed it: the one dictation with a separator
 * (`a1.1-cp2-hoeren-1`, a phone number) graded `correct` in the lesson and
 * `wrong` in the checkpoint for the exact same typed answer. `kind: 'dictation'`
 * and `type: 'dictation'` cover how the pool marks a dictation item today;
 * `stage === 'listening'` covers the checkpoint's own listening section, which
 * carries dictation-shaped answers without either field.
 */
export const isDictationTask = (item) =>
  item?.kind === 'dictation' || item?.type === 'dictation' || item?.stage === 'listening';

/**
 * Derive every checkAnswer() option from the ITEM alone, so every grading site
 * (PracticeItem, DictationItem, buildCheckpoint.isItemCorrect, reviewGrading)
 * calls the same `checkAnswer(user, expected, checkOptionsFor(item))` and an
 * answer is graded the same way wherever it is graded (REVIEW #6 BLOCKER 3):
 * which check rules apply to an answer is a decision the item carries, never
 * one the call site makes up on its own.
 */
export function checkOptionsFor(item) {
  const accepted = item?.accepted && item.accepted.length ? item.accepted : [item?.answer];
  return {
    strict: STRICT_TOPIC.test(item?.topic || ''),
    caseSensitive: isCaseTask(item),
    dictation: isDictationTask(item),
    spelling: spellingApplies(accepted) || spelledPrompt(item),
    choice: isChoiceItem(item),
    ...(SPELLED_GAP_RE.test(item?.questionDe || '') ? { spelledLine: item.questionDe.match(SPELLED_GAP_RE)[0] } : {}),
    ...(item?.readingAnswer === true ? { readingAnswer: true } : {}),
    ...(item?.type === 'word_order' ? { wordOrder: true } : {}),
    ...(sentenceTask(item) ? { sentence: sentenceTask(item) } : {}),
    // Only where the key can use them, so every other item's options stay what they were.
    ...(contractionsFree(item) && accepted.some((a) => CONTRACTED_RE.test(String(a || ''))) ? { contractions: true } : {}),
    ...(numeralsFree(item) && accepted.some((a) => /\d/.test(String(a || '')) || numberWordsToDigits(a) !== String(a || '')) ? { numerals: true } : {}),
  };
}

/** A printed spelling with one letter left out („T-S-C-H-___-S-S“). */
const SPELLED_GAP_RE = /(?<![\p{L}-])(?:[\p{Lu}ß]-)+_{2,}(?:-[\p{Lu}ß])*(?!\p{L})/u;

const CONTRACTED_RE = /(?<!\p{L})(?:zum|zur|beim|vom|zu dem|zu der|bei dem|von dem)(?!\p{L})/iu;

/** Writing or reading a number or a clock time IS the task in these; everywhere else a sentence may
 *  carry „12" for „zwölf" (see checkAnswer, which folds only answers of three words or more). „at 7 o'clock" in an
 *  English line only says what the sentence means: the number is not the task there (December 2026). */
const NUMBER_TASK_RE = /Zahl|Ziffer|in Worten|Wie spät|Uhrzeit|offiziell|umgangssprachlich|number|digit|in words|what time|(?<!o['’])clock/i;
const numeralsFree = (item) => !isDictationTask(item) && !/number|zahl|count/i.test(item?.topic || '')
  && !NUMBER_TASK_RE.test(`${item?.questionDe || ''} ${item?.promptDe || ''} ${item?.questionEn || ''}`);

/** A task about the short or the full form, or a correction (only the named repair counts), fixes the
 *  contraction itself; every other task takes „zu dem" for „zum" (see checkAnswer). */
const CONTRACTION_TASK_RE = /Kurzform|volle Form|zusammengezogen|Korrigieren|short form|full form|contract/i;
const contractionsFree = (item) => !isDictationTask(item)
  && !CONTRACTION_TASK_RE.test(`${item?.questionDe || ''} ${item?.promptDe || ''} ${item?.questionEn || ''} ${item?.topic || ''}`);

/** Capital letters (and ß, which has none) printed one by one: „W-I-L-L-K-O-M-M-E-N", „G-R-U-ß". */
const PRINTED_SPELLING_RE = /(?<!\p{L})[\p{Lu}ß](?:[-\s][\p{Lu}ß]){2,}(?!\p{L})/u;

/**
 * True when the item's PROMPT spells its answer out or asks for it spelled — „Lesen Sie die
 * Buchstaben: W-I-L-L-K-O-M-M-E-N. Schreiben Sie das Wort", „Buchstabieren Sie …" (2026-10-25
 * review, C-052). The key is the plain word there, so `spellingApplies` cannot see it, and the one
 * letter the learner dropped („Wilkommen") was forgiven as a typo. Read from the prompt the item
 * prints (`questionDe` in a pool, `promptDe` in a checkpoint); the verb inside a word bag
 * („[ich / buchstabieren / Ana]") is content, not the instruction.
 */
export function spelledPrompt(item) {
  const prompt = String(item?.questionDe ?? item?.promptDe ?? '').normalize('NFC');
  return /\bBuchstabieren Sie\b/.test(prompt) || PRINTED_SPELLING_RE.test(prompt);
}

/**
 * True when the learner PICKS one of the item's printed options instead of typing: the checkpoint's
 * `mode: 'options'`, or a pool item with options that is not typed production (the rule of
 * buildLesson's isTypedItem, restated because this module imports nothing from the engine). A
 * review card is built without options, so it stays typed.
 */
export function isChoiceItem(item) {
  if (item?.mode) return item.mode === 'options';
  return Boolean(item?.options?.length) && item?.type !== 'sentence_building' && item?.type !== 'error_correction';
}

// Error tags (standard §3): what a miss is about, for remediation and review.
export const ERROR_TAGS = ['Artikel', 'Kasus', 'Verbstellung', 'Konjugation', 'Plural', 'Rechtschreibung', 'Hören', 'Lesen', 'Wortschatz'];

const ARTICLES = new Set(['der', 'die', 'das', 'ein', 'eine', 'einen', 'einem', 'einer', 'dem', 'den', 'des', 'kein', 'keine', 'keinen', 'mein', 'meine', 'dein', 'deine', 'sein', 'seine', 'ihr', 'ihre', 'unser', 'unsere', 'euer', 'eure']);

/** A possessive/indefinite determiner: the ones whose ENDING carries the case. */
const POSSESSIVE_RE = /^(ein|kein|mein|dein|sein|ihr|unser|euer)/;

/** Article vs Kasus, as the single-word branch has always decided it. */
const articleTag = (usr, exp) => (POSSESSIVE_RE.test(exp) && ARTICLES.has(usr) ? 'Kasus' : 'Artikel');

/** Personal endings of a finite German verb (plus the weak preterite set). */
const VERB_ENDING_RE = /(e|st|t|en|et|te|ten|tet|test)$/;

/**
 * Number words (null…zwölf, zwanzig…hundert), normalised the same way `tagError`
 * normalises the expected answer (normalizeAnswer folds ö→oe, ß→ss, lowercases).
 * REVIEW #6 MAJOR 9: four L2 items teach a telephone number / letter count
 * under `topic: 'verb-sein'` (the lesson has no topic of its own for numbers),
 * so a misspelt number word fell into the topic-based Konjugation clause below
 * and a learner who wrote "sieber" for "sieben" was told the mistake was verb
 * conjugation. A number-word miss is a spelling/vocabulary miss whatever the
 * item's topic says, so it is checked and tagged before the topic is ever read.
 */
const NUMBER_WORDS = new Set([
  'null', 'eins', 'ein', 'zwei', 'drei', 'vier', 'fuenf', 'sechs', 'sieben', 'acht', 'neun',
  'zehn', 'elf', 'zwoelf',
  'zwanzig', 'dreissig', 'vierzig', 'fuenfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig',
  'hundert',
]);

/** True when the expected answer IS a number word or a bare digit string. */
const isNumberAnswer = (exp) => NUMBER_WORDS.has(exp) || /^\d+$/.test(exp);

/** Longest common prefix length — a cheap stand-in for "same stem". */
function commonPrefix(a, b) {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i += 1;
  return i;
}

/**
 * Two finite forms of the same verb: a known strong-stem pair, or personal endings with
 * a shared stem of at least three characters (spreche/spricht → `spr`). Deliberately loose —
 * it only has to separate a conjugation slip from a different word.
 */
function sameLemmaVerb(usr, exp) {
  if (!usr || !exp || usr === exp) return false;
  if (otherStrongStem(usr, exp)) return true;
  if (!VERB_ENDING_RE.test(usr) || !VERB_ENDING_RE.test(exp)) return false;
  return commonPrefix(usr, exp) >= 3;
}

const words = (s) => (s ? s.split(' ').filter(Boolean) : []);

/** Which words are in `exp` but not in `usr`, and vice versa (multiset diff). */
function bagDiff(usrWords, expWords) {
  const onlyUser = [...usrWords];
  const onlyExp = [];
  for (const w of expWords) {
    const i = onlyUser.indexOf(w);
    if (i >= 0) onlyUser.splice(i, 1);
    else onlyExp.push(w);
  }
  return { onlyUser, onlyExp };
}

/**
 * Tag a miss on a SENTENCE answer by reading WHERE the sentence differs
 * (REVIEW #5 MAJOR 14). The old rule booked every `sentence_building` miss as
 * 'Verbstellung' — a missing article, a misspelt number and a wrong separable
 * prefix all came back as a word-order problem, and those tags are what the
 * checkpoint shows the learner and what the remediation set is drawn from.
 *
 * Decision order (first match wins), returning null when the sentence differs
 * in more than one place and the caller's topic rules should decide:
 *   1. same words, different order                     → 'Verbstellung'
 *   2. yes-no question: '?' missing, or the expected
 *      first word (the finite verb) is not first       → 'Verbstellung'
 *   3. one word too many, none missing: article → 'Artikel', else 'Wortschatz'
 *   4. exactly one word differs (or is missing):
 *      a. the expected word is an article/possessive    → 'Artikel' ('Kasus'
 *         when a possessive was swapped for another determiner)
 *      b. same verb lemma, other finite form            → 'Konjugation'
 *      c. expected word ≥ 5 letters, Levenshtein ≤ 2    → 'Rechtschreibung'
 *      d. anything else (incl. a short wrong word such
 *         as a separable prefix: ab ↔ an)               → 'Wortschatz'
 * A miss that is nothing but Groß-/Kleinschreibung never reaches here: the
 * case-only check above tags it 'Rechtschreibung' first.
 */
function tagSentenceError(item, userInput, expected, usr, exp) {
  const usrWords = words(usr);
  const expWords = words(exp);
  const { onlyUser, onlyExp } = bagDiff(usrWords, expWords);

  if (!onlyUser.length && !onlyExp.length) {
    return usr === exp ? null : 'Verbstellung';
  }

  if (item?.topic === 'yes-no-questions') {
    if (String(expected ?? '').includes('?') && !String(userInput ?? '').includes('?')) return 'Verbstellung';
    if (expWords.length && usrWords.includes(expWords[0]) && usrWords[0] !== expWords[0]) return 'Verbstellung';
  }

  // One word too many and nothing missing: the same reading, from the other side.
  if (!onlyExp.length && onlyUser.length === 1) {
    return ARTICLES.has(onlyUser[0]) ? 'Artikel' : 'Wortschatz';
  }

  if (onlyExp.length === 1 && onlyUser.length <= 1) {
    const e = onlyExp[0];
    const u = onlyUser[0] || '';
    if (ARTICLES.has(e)) return articleTag(u, e);
    if (sameLemmaVerb(u, e)) return 'Konjugation';
    if (u && e.length >= 5 && levenshtein(u, e) <= 2) return 'Rechtschreibung';
    return 'Wortschatz';
  }
  return null;
}

/**
 * Best-effort tag for a wrong answer, from the item and the two strings.
 * Order: Hören → case-only → Plural → a single-word article answer → the
 * sentence analysis above → the item's topic → a near-miss spelling → Wortschatz.
 */
export function tagError(item, userInput, expected) {
  const exp = stripPunct(normalizeAnswer(westernDigits(expected))); const usr = stripPunct(normalizeAnswer(westernDigits(userInput)));
  // 'listen_select' is a derived exercise (buildLesson.js `derivedItems`): the
  // learner picks the dialogue line they heard, so a miss is a hearing miss
  // whatever the item's stage says (the player stamps every derived item with
  // `stage: 'derived'`, never `'listening'`).
  if (item?.stage === 'listening' || item?.kind === 'dictation' || item?.type === 'listen_select') return 'Hören';
  // A missed checkpoint reading task is a reading miss, not „Wortschatz“ (2026-11-19 browser play).
  if (item?.section === 'lesen') return 'Lesen';
  // A miss that is only Groß-/Kleinschreibung is spelling, whatever the word is.
  if (exp && usr && exp === usr && stripPunct(String(expected ?? '')) !== stripPunct(String(userInput ?? ''))) return 'Rechtschreibung';
  if (item?.topic && /plural/i.test(item.topic)) return 'Plural';
  if (ARTICLES.has(exp)) return articleTag(usr, exp);
  const isSentence = item?.type === 'sentence_building' || item?.topic === 'yes-no-questions' || exp.includes(' ');
  if (isSentence && exp && usr) {
    const tag = tagSentenceError(item, userInput, expected, usr, exp);
    if (tag) return tag;
  }
  if (item?.type === 'sentence_building' || item?.topic === 'yes-no-questions') return 'Verbstellung';
  if (isNumberAnswer(exp)) return 'Wortschatz';
  if (item?.topic && /verb|sein|haben|present|separable|conjug/i.test(item.topic)) return 'Konjugation';
  if (exp && usr && levenshtein(usr, exp) <= 2) return 'Rechtschreibung';
  return 'Wortschatz';
}
