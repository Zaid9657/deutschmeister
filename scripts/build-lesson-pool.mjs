#!/usr/bin/env node
// Builds src/data/lessonPools/<level>.json from grammar-content-cache.json:
// the level's grammar exercises, keyed by topic slug, trimmed to what the
// lesson engine needs. Re-run after refreshing the cache. Usage:
//   node scripts/build-lesson-pool.mjs a1.1
//
// TWO THINGS HAPPEN HERE BESIDES THE COPY, both from the DaF review of
// 2026-09-12 (docs/course-factory/a11-rebuild/REVIEW-daf-2026-09-12.md):
//
//   1. QUALITY FILTER. The grammar bank predates the situational curriculum and
//      carries items a course cannot show a paying learner: English respellings
//      ("Es klingt wie HOY-tuh"), multiple-choice items whose correct answer is
//      an English explanation, and fill-in items that expect `kein/keine` from a
//      prompt with no negation cue (so the correct answer is marked wrong). The
//      rules live in src/data/lessonPools/quality.js so the engine and the tests
//      can apply the same ones; this script prints what it dropped and why.
//
//   2. HAND-AUTHORED EXTRA ITEMS. src/data/lessonPools/<level>.extra.json holds
//      the situational items the legacy bank simply does not have — the review
//      measured Lektion 10 (Bahnhof) drawing ZERO items that mention a word from
//      its own Wortfeld, and Lektion 12 (Fest) two. They are merged here and run
//      through the SAME quality rules; a failing extra item stops the build
//      rather than shipping, because nothing else would ever look at that file.
//
//   3. RULE CARDS. netlify/functions/_shared/ruleCards.mjs is generated from the
//      same cache: topic slug → the grammar rule text that grounds
//      netlify/functions/explain-answer.mjs. Generated here so the card the model
//      is grounded in and the pool the item comes from can never drift apart.
//      ONE FILE FOR EVERY LEVEL, not one per level: explain-answer.mjs imports a
//      single RULE_CARDS map keyed by slug, and a slug belongs to exactly one
//      sub_level, so a per-level file would only move the merge into the
//      function. A run therefore READS the committed file, merges the cards of
//      the level it is building over what is there, and writes the union back in
//      slug order — idempotent (re-running a1.1 reproduces the file byte for
//      byte) and order-free (a1.1 then a1.2 gives the same file as a1.2 then
//      a1.1). `RULE_CARD_LEVELS` records which levels have been built into it.
//
//   3b. RULE CARD OVERRIDES. scripts/rule-card-overrides.mjs, when it exists,
//      may replace a generated card wholesale: the cache is a snapshot of
//      `grammar_rules`, and the second DaF review found two A1.1 cards factually
//      wrong (`alphabet-pronunciation` names no German letter name; `time-and-dates`
//      is a number table that teaches the A1.2 ordinal rule). Until the rows
//      themselves are fixed the override file is the shortest correct path, and it
//      is optional on purpose — no file, no behaviour change.
//
//   4. ALPHABET SUPPLEMENT (a1.1 only). Filtering leaves the topic
//      `alphabet-pronunciation` EMPTY — all 15 of its bank items were English
//      sound questions or respellings, and that topic is the whole of Lektion 1,
//      the free lesson. So the buchstabieren items are generated here from the
//      curriculum's own Wortfeld (Lektion 1 and 2, the two Lektionen that draw
//      the topic): spell-out dictation, a missing letter, an orthography repair
//      and a spelling multiple choice — German prompt, German answer, words the
//      learner met in the dialogue. The curriculum module is read ONLY; re-run
//      this script after its Wortfeld changes, or the supplement drifts.
//
//   5. VERB-CUE REPAIR (REVIEW #3 BLOCKER 1). 58 typed items of the bank name
//      their verb ONLY in the English gloss — "Ich ___ viel." with `questionEn:
//      'I ___ a lot. (verb: arbeiten, ich)'` — so `lerne`, correct German from
//      the item's own Lektion, comes back wrong and writes a Konjugation tag
//      into the learner's error profile. The rule that catches the class lives
//      in quality.js; dropping all 58 would take `present-tense-regular` and
//      `separable-verbs-intro` below a Lektion's worth of items, so the cue is
//      REPAIRED first: it is appended to the German prompt ("Ich ___ viel.
//      (arbeiten)"), with the person only where German needs it to be
//      unambiguous (Sie = Plural/Singular/formal). `answer` and `accepted` are
//      never touched — the repair adds information to the prompt, it does not
//      change what counts as right. Whatever still fails afterwards is dropped.
//
//   5b. ARTICLE-CUE REPAIR (REVIEW #4 BLOCKER 2). The same shape, one part of
//      speech on: 42 typed items read "___ Tafel ist grün." and accept `Die`
//      alone, while "Eine Tafel ist grün." — faultless German from the same
//      Lektion's Wortfeld — comes back wrong with an Artikel tag. They sit in
//      Lektionen 4, 5 and 6, three consecutive PRIMARY series, so dropping them
//      is not on the table either. Repaired the same way: the task formula is
//      appended to the German prompt, "___ Tafel ist grün. (bestimmter
//      Artikel)", and `answer`/`accepted` are never touched. The repair runs on
//      the hand-written extras too — they pass through the same gate — and it is
//      idempotent: a prompt that already carries a bracket is left alone.
//
//   5c. THE SAME REPAIR, ASKED AS A QUESTION (REVIEW #5 BLOCKER 1). Round 4's
//      rule listened for `type === 'fill_blank'`, so three sentence-building
//      items of the same class survived it — "Schreiben Sie den Satz: [Honig /
//      ist / gut]" accepts only "Der Honig ist gut.", while "Honig ist gut." is
//      faultless German and comes back tagged VERBSTELLUNG. Two of the three are
//      Schreiben tasks of the GRADED Checkpoint 2. The predicate now reads the
//      FORM (an article in front of a noun in the expected sentence that the cue
//      list does not carry), and this script appends "(mit bestimmtem Artikel)"
//      rather than writing the article into the list, which would give the
//      gender away. Idempotent: the appended formula is what makes the item pass.
//
//   5d. NOT REPAIRED, ON PURPOSE (REVIEW #5 BLOCKER 2). `cue-answer-mismatch` —
//      a prompt that says "(bestimmter Artikel)" whose answer key wants
//      "das Heft" — has two plausible fixes (change the formula, or change the
//      key) and a build step may not pick one: that is authorship. Such an item
//      is excluded, and a hand-written EXTRA that trips it stops the build with
//      its id, which is what running the extras through the same gate is for.
//
//   5e. NOT REPAIRED EITHER, FOR THE SAME REASON (REVIEW #11 BLOCKER). An
//      explanation that states a rule without the condition it holds under —
//      „Nach brauchen wird ein zu einen." (false: only MASKULIN does), „Wir
//      steht immer mit haben." (true only within `haben`; the pool's own
//      „Wir steht immer mit sind." contradicts it) — is excluded with
//      `unconditioned-rule`. The missing word („maskulin"? „bei haben"?) is a
//      fact only the item's author knows, so a build step may not insert it:
//      guessing it would write the next false rule. Eleven cache items fall
//      here; the hand-written extra that carried the class was repaired in
//      a11.extra.json instead, because an extra that trips the gate stops the
//      build with its id.
//
//   5f. DETERMINER-CUE REPAIR (REVIEW #14 MAJOR 2). An `error_correction` whose
//      model repair changes an ARTICLE or a POSSESSIVE has a second, equally
//      minimal repair on the NOUN whenever the level teaches a noun of another
//      gender that fits the slot („Ihre Papa" → „Ihr Papa" OR „Ihre Mama", both
//      Wortfeld lines of Lektion 12) — and no table over all Wortfelder can
//      enumerate that. So the prompt names the element it wants changed:
//      „Korrigieren Sie den Artikel: …" / „… den Possessivartikel: …". Task
//      wording, never the key — the item accepts afterwards exactly what it
//      accepted before, the learner is simply told which token to repair.
//
//   6. REGISTER (REVIEW #3 MAJOR). The hand-written items siezen, the legacy
//      bank duzt: 39 du-imperatives against 30 Sie-forms in the shipped pool,
//      three of them in the drawn seven of the FREE Lektion 1, next to a
//      "Füllen Sie … aus". For an adult exam course that is a break on the first
//      screen. Normalised here rather than by hand, on the kept bank items, the
//      generated supplement and the hand-authored extras alike.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import {
  filterPool, REASON, REASONS, isUsableItem, exclusionReason, parseVerbCue,
  articleAnswerKind, ARTICLE_CUE, missingSentenceArticle, SENTENCE_ARTICLE_CUE,
  isPoliteFormItem, thirdPersonCaseItem, minimalArticleCorrection, frontedAcceptedForms,
  missingDeterminerCue, withDeterminerCue, missingOpeningCue, verbFirstCue, namedRepairAccepts, taskConstraintsEn,
  middleFieldAcceptedForms, englishEchoesGerman, fullSentenceDe,
} from '../src/data/lessonPools/quality.js';
// The lexis gate below is the VALIDATOR's predicate, imported rather than re-implemented — see the
// „untaught-lexis“ block near the merge for why, and `levelLexicon`'s own header for why importing
// it here is not circular.
import { levelLexicon, untaughtTokens, levelSpec, minLektionIndex, constructionHorizonIndex, lineHorizons } from './validate-curriculum.mjs';
import {
  openingOf, middleFieldOrders, vorfeldOf, opensWith, negationPlaceCue, laterOpenings,
} from './a12-determinacy.mjs';
import { imperativePerson, imperativePronounVariants } from './imperative-variants.mjs';

const level = (process.argv[2] || 'a1.1').toLowerCase();
const cache = JSON.parse(readFileSync(new URL('../grammar-content-cache.json', import.meta.url), 'utf8'));
const topics = cache.topics.filter((t) => t.sub_level === level.toUpperCase());
const byId = new Map(topics.map((t) => [t.id, t]));
const raw = cache.exercises
  .filter((e) => byId.has(e.topic_id))
  .map((e) => ({
    id: e.id,
    topic: byId.get(e.topic_id).slug,
    type: e.exercise_type,
    stage: e.stage,
    difficulty: e.difficulty ?? 1,
    order: e.order_index ?? 0,
    questionDe: e.question_de,
    questionEn: e.question_en,
    options: Array.isArray(e.options) && e.options.length ? e.options : null,
    answer: e.correct_answer,
    accepted: Array.isArray(e.acceptable_answers) ? e.acceptable_answers : [],
    explanationDe: e.explanation_de || e.why_correct_de || '',
    // The English twin (RULE 25), chosen exactly like the German one so the two
    // stay a pair: every A1.1 and A1.2 exercise of the cache carries BOTH
    // `explanation_en` and `why_correct_en` (measured 2026-09-19: 262/262 and
    // 287/287, none empty), so the fallback never fires today — it is there for
    // the same reason the German one is.
    explanationEn: e.explanation_en || e.why_correct_en || '',
    hint: e.hint || null,
  }));

// ── REVIEW #3 BLOCKER 1: pull the verb cue into the German prompt ───────────
//
// The gloss says "(verb: arbeiten, ich)" and the German prompt says nothing, so
// the item accepts one verb out of a dozen that fit. The repair appends the
// infinitive — and, only where the German is genuinely ambiguous, the reading
// the answer assumes: `Sie` is she, they and the formal you at once, and the
// prefix-only items ask for the Vorsilbe rather than the finite verb.
function repairVerbCue(item) {
  // Only an item the cue is the ONLY thing wrong with: repairing the prompt of
  // an item that is dropped for another reason would put it in the report as a
  // fix when it is not one.
  if (exclusionReason(item, { level }) !== REASON.VERB_CUE_ONLY_IN_GLOSS) return null;
  const cue = parseVerbCue(item.questionEn);
  if (!cue || !cue.infinitive) return null;
  const person = cue.person || '';
  const subjectIsSie = /(^|[^a-zäöüß])sie([^a-zäöüß]|$)/i.test(String(item.questionDe || ''));
  let extra = '';
  if (cue.flag === 'prefix only') extra = ', nur die Vorsilbe';
  else if (subjectIsSie && /they|plural/i.test(person)) extra = ', Plural';
  else if (subjectIsSie && /she|singular/i.test(person)) extra = ', Singular';
  else if (cue.flag === 'formal question' || /formal|(^|[^a-z])Sie([^a-z]|$)/.test(person)) extra = ', Sie';
  const before = item.questionDe;
  item.questionDe = `${String(item.questionDe).trim()} (${cue.infinitive}${extra})`;
  return { id: item.id, topic: item.topic, before, after: item.questionDe };
}

const repaired = raw.map(repairVerbCue).filter(Boolean);

// ── REVIEW #4 BLOCKER 2: name the article family in the German prompt ───────
//
// Same pattern as repairVerbCue, and the same promise: the prompt gains
// information, the answer key does not change. Idempotent by construction — an
// item whose prompt already carries a bracket is not in the class at all, so a
// cue the item author wrote by hand is left exactly as written.
// REVIEW #5 BLOCKER 1 extends it by FORM, not by type: a sentence-building item
// whose expected sentence carries an article in front of a noun that the German
// cue list does not contain — "Schreiben Sie den Satz: [Honig / ist / gut]" →
// "Der Honig ist gut." — gets the task formula appended in the Dativ form
// ("(mit bestimmtem Artikel)"), because the alternative, writing the article
// INTO the cue list ("[der Honig / ist / gut]"), hands the learner the gender
// the item exists to test. `answer`/`accepted` stay untouched here too: after
// the repair the prompt demands what the key always required, which is the only
// direction a build step may close such a gap in.
function repairArticleCue(item) {
  if (exclusionReason(item, { level }) !== REASON.ARTICLE_CUE_ONLY_IN_GLOSS) return null;
  const sentenceKind = missingSentenceArticle(item);
  const kind = sentenceKind || articleAnswerKind(item);
  if (!kind) return null;
  const choice = Array.isArray(item.options) && item.options.length > 0;
  const cue = sentenceKind ? SENTENCE_ARTICLE_CUE[kind] : choice ? (kind === 'indefinite' ? '(ein)' : '(der/die/das)') : ARTICLE_CUE[kind];
  if (choice && item.questionEn) item.questionEn = item.questionEn.trim() + (kind === 'indefinite' ? ' (use ein)' : ' (use der/die/das)');
  const before = item.questionDe;
  item.questionDe = `${String(item.questionDe).trim()} ${cue}`;
  return { id: item.id, topic: item.topic, kind, shape: sentenceKind ? 'sentence' : 'gap', before, after: item.questionDe };
}

const articleRepaired = raw.map(repairArticleCue).filter(Boolean);

// ── REVIEW #6 BLOCKER 2: accept the minimal correction as well ──────────────
//
// „Ein Schere ist hier." → `Die Schere ist hier.` quotes a sentence with ONE
// error (the genus of the indefinite article) and accepts only an answer that
// also swaps the article FAMILY, which the German prompt never asks for. The
// minimal, complete correction — `Eine Schere ist hier.` — came back wrong.
//
// The repair is the same promise as the two above, from the other side: the
// answer key GAINS a reading, it never loses one. Both spellings the pool uses
// (with and without the closing period) are added, because `accepted` lists in
// this pool carry both and the engine compares strings. Where the counterpart
// is not computable — `ein` is `der` or `das`, and picking a gender is
// authorship — nothing is written and the gate drops the item.
const ambiguousRepaired = [];
const ambiguousUnrepairable = [];
function repairAmbiguousCorrection(item) {
  if (exclusionReason(item, { level }) !== REASON.AMBIGUOUS_CORRECTION) return;
  const minimal = minimalArticleCorrection(item);
  if (!minimal) {
    ambiguousUnrepairable.push({ id: item.id, topic: item.topic, answer: item.answer });
    return;
  }
  const added = [minimal, minimal.replace(/[.!?]+$/, '')]
    .filter((a) => a && ![item.answer, ...(item.accepted || [])].includes(a));
  if (!added.length) return;
  item.accepted = [...new Set([...(item.accepted || []), ...added])];
  ambiguousRepaired.push({ id: item.id, topic: item.topic, added });
}

raw.forEach(repairAmbiguousCorrection);

// ── REVIEW #12 BLOCKER 1 · #13 BLOCKER 1: the second word order ─────────────
//
// „Bilden Sie den Satz: [ich / haben / gestern / gearbeitet]" accepted „Ich
// habe gestern gearbeitet." and marked „Gestern habe ich gearbeitet." wrong —
// in four drawn items, three of them GRADED checkpoint tasks, against a rule
// card that teaches verb-second and a pretest of the same Lektion that accepts
// the fronted Angabe. `frontedAcceptedForms` derives the V2 permutations from
// the item's own answer (see quality.js); the repair is the same promise as the
// three above: the answer key GAINS a reading, it never loses one, and an item
// with nothing to front is untouched.
//
// REVIEW #13 BLOCKER 1 replaced the heart of that rule — a hand-written list of
// Angabe shapes that had no `von`, so the graded `a1.1-cp1-bausteine-2` marked
// „Von Beruf bin ich Lehrer." wrong against its own Lektion's pretest — with a
// derivation from the item's word bag. The list below is therefore the whole
// measurement: every order printed here is read before it ships, because a
// build step that writes into a graded answer key has no second reader.
const frontingRepaired = [];
function repairFrontedOrder(item) {
  const wanted = frontedAcceptedForms(item);
  if (!wanted.length) return;
  const have = new Set([item.answer, ...(item.accepted || [])]);
  const added = wanted.filter((a) => !have.has(a));
  if (!added.length) return;
  item.accepted = [...new Set([item.answer, ...(item.accepted || []), ...added])];
  frontingRepaired.push({ id: item.id, topic: item.topic, answer: item.answer, added });
}

raw.forEach(repairFrontedOrder);

// ── Codex review 2026-10-07: name the opening when an object or a modal adverb competes ──
//
// „Bilden Sie den Satz: [die Firma / brauchen / ein / Büro]" took only „Die Firma braucht ein
// Büro." and marked „Ein Büro braucht die Firma." wrong (and „Zusammen tanzen wir." likewise) —
// the same V2 sentence, in a graded checkpoint, and the task never said which part opens. Objects
// and modal adverbs stay out of the answer-key rule above (REVIEW #12/#13 pin both), so the PROMPT
// names the opening: the determiner cue's promise —
// `answer`/`accepted` are never touched.
const openingCued = [];
function repairOpeningCue(item) {
  // A1.1: the opening of a yes/no question is the tested verb, so its cue is the verb's place. (A1.2's
  // banks were reviewed with their openings; its build keeps them.)
  if (level === 'a1.1') {
    const place = verbFirstCue(item);
    if (place !== null) {
      if (place) {
        const prompt = String(item.questionDe).replace(/\s*\(Beginnen Sie mit „[^“]*“\)/, '');
        item.questionDe = /:\s*\[/.test(prompt) ? prompt.replace(/:\s*(?=\[)/, ` ${place}: `) : `${prompt} ${place}`;
        openingCued.push({ id: item.id, questionDe: item.questionDe });
      }
      return;
    }
  }
  // Live Batch 1 cues every statement/question; X-041's narrower detector
  // still guards object shapes without treating two constituents as one.
  const opening = missingOpeningCue(item, { allStatements: true });
  if (!opening) return;
  const prompt = String(item.questionDe);
  const cue = ` (Beginnen Sie mit „${opening}“)`;
  item.questionDe = /:\s*\[/.test(prompt)
    ? prompt.replace(/:\s*(?=\[)/, `${cue}: `)
    : `${prompt}${cue}`;
  openingCued.push({ id: item.id, questionDe: item.questionDe });
}

raw.forEach(repairOpeningCue);

// ── DaF review #3 for A1.2, BLOCKER 1: the key may not restrict what the German prompt leaves open ──
// Three classes, each repaired in the PROMPT or the accepted list so the item asks exactly what its
// key wants (never by id; A1.1's pool has none of these shapes, measured 2026-10-15):
//   a. „Sie ___ den Bus. (nehmen, sie)" with a singular key: `sie` is she or they, and a
//      sentence-initial „Sie" also the formal you — the cue names the person;
//   b. „___ Abend … (an + dem)" with the contraction as key: the cue spells out the two words, so it
//      must ask for the short form, or „An dem" — what the cue says — is marked wrong;
//   c. a du-imperative of a regular verb: „Mach" and „Mache" are both correct German, so `accepted`
//      takes both. Not for e→i(e) verbs (Iss, Nimm …) and not where the -e is required (Warte …).
const SIE_CUE_RE = /\(([a-zäöüß]+en), sie\)/;
const PAIR_CUE_RE = /\(((?:an|in|zu|von|bei) \+ (?:dem|der|das))\)/;
const CONTRACTED_RE = /^(?:am|im|zum|zur|vom|beim|ins|ans)$/i;
const STEM_CHANGE_IMPERATIVE_RE = /^(?:iss|nimm|gib|lies|sieh|hilf|sprich|triff|vergiss|wirf|brich|tritt|miss|lass)$/i;
const E_REQUIRED_RE = /(?:t|d|chn|ffn|tm|gn|dm)e$/i;
const determinacyRepaired = [];
function repairDeterminacy(item) {
  const q = String(item.questionDe || '');
  const key = String(item.answer || '').trim();
  // A negation about an earlier thing does not select the answer to this gap.
  if (item.type === 'fill_blank' && /^(?:nicht|kein\w*)$/iu.test(key) && q.includes(' — ') && !/nein|vernein|negativ/iu.test(q)
    && !/nicht|kein|vernein|nein|negativ/iu.test(q.slice(q.lastIndexOf(' — ')))) {
    item.questionDe += ' (nicht/kein)';
    item.questionEn = `${item.questionEn || ''} Use the negative form.`.trim();
    determinacyRepaired.push(`${item.id}:negative-gap`);
  }
  if (/^Sie ___/.test(q) && SIE_CUE_RE.test(q) && /t$/.test(key)) {
    item.questionDe = q.replace(SIE_CUE_RE, '($1, sie = eine Frau)');
    determinacyRepaired.push(`${item.id}:sie`);
  }
  if (PAIR_CUE_RE.test(item.questionDe) && CONTRACTED_RE.test(key)) {
    item.questionDe = item.questionDe.replace(PAIR_CUE_RE, '($1 → Kurzform)');
    determinacyRepaired.push(`${item.id}:Kurzform`);
  }
  const imp = item.topic === 'imperative' && key.match(/^([A-ZÄÖÜ][a-zäöüß]+)((?:\s+[^!]*)?)!$/);
  if (imp && imperativePerson(item) !== 'ihr' && !/^\s*(?:Sie|ihr|wir)\b/.test(imp[2]) && !STEM_CHANGE_IMPERATIVE_RE.test(imp[1]) && !/t$/.test(imp[1])) {
    const first = imp[1];
    const other = /e$/.test(first) ? (E_REQUIRED_RE.test(first) ? null : first.slice(0, -1)) : `${first}e`;
    if (other) {
      const alt = `${other}${imp[2]}!`;
      const accepted = item.accepted && item.accepted.length ? item.accepted : [item.answer];
      item.accepted = [...new Set([...accepted, alt, alt.replace(/!$/, '')])];
      determinacyRepaired.push(`${item.id}:${first}/${other}`);
    }
  }
  if (!levelSpec(level)?.determinacyRepairs) return;
  // DaF review #4 (A1.2) BLOCKER 1 — three more families, each a rule (scripts/a12-determinacy.mjs
  // generates their alternatives and tests/a12-rebuild.test.mjs runs them through the checker):
  // 1. A statement may open with its subject or with any one other phrase. When the key's order is
  //    free, the prompt names the opening, so the order it grades is the order it asked for.
  if ((item.type === 'sentence_building' || item.type === 'error_correction') && !/\(Beginnen Sie mit /.test(item.questionDe)) {
    // DaF review #8 (A1.2) B1: a predicate, a negated one too, may also open a statement („Nicht
    // schön ist der Eingang.") — more fronting than the generator models. So a sentence-building
    // STATEMENT always names its opening; a correction is bounded by „nur den Fehler" instead.
    const opening = openingOf(key) || (item.type === 'sentence_building' && /\.$/.test(key) ? vorfeldOf(key) : null);
    if (opening) {
      item.questionDe = `${String(item.questionDe).trim()} (Beginnen Sie mit „${opening}“)`;
      determinacyRepaired.push(`${item.id}:opening`);
    }
  }
  // DaF review #9 (A1.2) B1 — the German task and the accepted set must agree in BOTH directions, and
  // a named opening fixes only the Vorfeld. So the cue also names what else is free:
  // 7. the place of „nicht"/„nie" when its clause holds another middle-field phrase („Ich fahre nicht
  //    ohne meinen Bruder." / „… ohne meinen Bruder nicht."; „Wir kaufen nicht das Auto." is
  //    contrastive) — scripts/a12-determinacy.mjs `negationPlaceCue`;
  // 8. the opening of every later main clause („…, aber Tim ist früh gegangen.") — `laterOpenings`.
  if (item.type === 'sentence_building' && /\(Beginnen Sie mit „[^“]*“/.test(item.questionDe)) {
    const places = [
      negationPlaceCue(key),
      ...laterOpenings(key).map(({ after, opening }) => `${after ? `nach „${after}“` : 'der zweite Teil'} mit „${opening}“`),
    ].filter((p) => p && !String(item.questionDe).includes(p));
    if (places.length) {
      item.questionDe = String(item.questionDe).replace(/(\(Beginnen Sie mit „[^“]*“(?:;[^)]*)?)\)/, (m, cue) => `${cue}${places.map((p) => `; ${p}`).join('')})`);
      determinacyRepaired.push(`${item.id}:place`);
    }
  }
  // 2. A du-imperative in a gap takes its -e like the sentence does: „Hol" / „Hole".
  const accepted = () => (item.accepted && item.accepted.length ? item.accepted : [item.answer]);
  if (item.type === 'fill_blank' && /\([a-zäöüß]+en, du\)/.test(item.questionDe) && /^[A-Za-zäöüß]+$/.test(key)
      && !STEM_CHANGE_IMPERATIVE_RE.test(key) && !/t$/i.test(key)) {
    const other = /e$/.test(key) ? (E_REQUIRED_RE.test(key) ? null : key.slice(0, -1)) : `${key}e`;
    if (other) {
      item.accepted = [...new Set([...accepted(), other])];
      determinacyRepaired.push(`${item.id}:${key}/${other}`);
    }
  }
  // 3. „bitte" may open a request: „Nehmen Sie bitte Platz!" = „Bitte nehmen Sie Platz!".
  const bitte = key.match(/^([A-ZÄÖÜ][a-zäöüß]+)(.*?) bitte(.*)!$/);
  if ((item.type === 'sentence_building' || item.type === 'error_correction') && bitte) {
    const fronted = `Bitte ${bitte[1].charAt(0).toLowerCase()}${bitte[1].slice(1)}${bitte[2]}${bitte[3]}!`.replace(/\s+/g, ' ');
    item.accepted = [...new Set([...accepted(), fronted, fronted.replace(/!$/, '')])];
    determinacyRepaired.push(`${item.id}:bitte`);
  }
  // 3b. And „bitte" may be added to a request that has none: „Mach bitte die Tür auf!", „Bitte mach die Tür auf!", „Mach die Tür
  //     bitte auf!", „Mach die Tür auf, bitte!" (independent reader, 24 December 2026) — a gap takes it on either side of its verb.
  //     A printed choice keeps its own words.
  if (item.topic === 'imperative' && !item.options?.length && imperativePerson(item) && !/bitte/i.test(`${key} ${String(item.questionDe).replace(/Bitte\b[^„[]*[:.]|Bitten Sie/g, '')}`)) {
    const low = (t) => `${t.charAt(0).toLowerCase()}${t.slice(1)}`;
    const whole = item.type === 'fill_blank' ? null : key.match(/^([A-ZÄÖÜ][a-zäöüß]+(?: Sie)?) (.+)!$/);
    if (item.type === 'fill_blank' && /^[A-Za-zÄÖÜäöüß]+$/.test(key)) item.accepted = [...new Set([...accepted(), `${key} bitte`, `${/^[A-ZÄÖÜ]/.test(key) ? 'Bitte' : 'bitte'} ${low(key)}`])];
    if (whole) {
      const [, verb, rest] = whole; const particle = rest.match(/^(.+) (auf|zu|aus|an|ab|ein|mit)$/);
      const forms = [`${verb} bitte ${rest}`, `Bitte ${low(verb)} ${rest}`, `${verb} ${rest}, bitte`, ...(particle ? [`${verb} ${particle[1]} bitte ${particle[2]}`] : [])];
      item.accepted = [...new Set([...accepted(), ...forms.flatMap((f) => [`${f}!`, f])])];
    }
    determinacyRepaired.push(`${item.id}:with-bitte`);
  }
  // DaF review #5 (A1.2) BLOCKER 1 — three more, each a rule:
  // 4. A named opening fixes only the Vorfeld: every middle-field order of a correct answer is the same
  //    sentence (scripts/a12-determinacy.mjs `middleFieldOrders`).
  if (item.type === 'sentence_building' || item.type === 'error_correction') {
    const before = accepted();
    // From the key and every accepted form; a form written without its final mark gets the key's.
    const punct = /[.!]$/.test(key) ? key.slice(-1) : null;
    const sources = [key, ...before].map((a) => String(a).trim()).map((a) => (/[.!?]$/.test(a) || !punct ? a : `${a}${punct}`));
    const more = sources.filter((a) => /[.!]$/.test(a)).flatMap((a) => middleFieldOrders(a));
    if (more.length) {
      item.accepted = [...new Set([...before, ...more, ...more.map((m) => m.replace(/[.!]$/, ''))])];
      determinacyRepaired.push(`${item.id}:middle`);
    }
  }
  // DaF reviews #6/#14: du AND ihr imperatives may carry the requested pronoun for emphasis.
  // It runs LAST of the order rules (review #7: „Bitte hilf du mir mit der Waschmaschine!" was refused,
  // because the pronoun went in before „bitte" moved): the verb is the form's first word, or the word
  // after an opening „Bitte" — never „Bitte" itself.
  const emphatic = imperativePronounVariants(item);
  if (emphatic.some((a) => !accepted().includes(a))) {
    item.accepted = [...new Set([...accepted(), ...emphatic])];
    determinacyRepaired.push(`${item.id}:emphatic-pronoun`);
  }
  // 9. LAST of the order rules (DaF review #9, B1): a named opening excludes every other. The fronting
  //    rule above the cue added „Das Auto kaufen wir nicht." before rule 1 named „Wir" — 17 served items
  //    accepted an order their German task excludes. Every accepted form opens with the named phrase.
  const named = String(item.questionDe).match(/\(Beginnen Sie mit „([^“]+)“/)?.[1];
  if (named && (item.type === 'sentence_building' || item.type === 'error_correction')) {
    const all = accepted();
    const kept = all.filter((a) => opensWith(a, named));
    if (kept.length && kept.length < all.length) {
      item.accepted = kept;
      determinacyRepaired.push(`${item.id}:opening-only`);
    }
  }
  // 5. A brick list does not say whether a request or a question is wanted: „[warten / du / in der
  //    Garage]" is also „Du wartest in der Garage.". The prompt names the sentence type.
  //    The bank's prompts are still in the du-register here („Schreib den Satz"); normaliseRegister
  //    below turns the verb into the Sie-form, so only „den Satz" is swapped.
  const TASK_RE = /^((?:Bilden Sie|Schreiben Sie|Bilde|Schreibe?) )den Satz/i;
  if (item.type === 'sentence_building' && TASK_RE.test(item.questionDe)) {
    if (/!$/.test(key) && !/Imperativ|Bitte\b|bitten/i.test(item.questionDe)) {
      item.questionDe = item.questionDe.replace(TASK_RE, '$1den Imperativ');
      determinacyRepaired.push(`${item.id}:Imperativ`);
    } else if (/\?$/.test(key) && !/Frage/i.test(item.questionDe)) {
      item.questionDe = item.questionDe.replace(TASK_RE, '$1die Frage');
      determinacyRepaired.push(`${item.id}:Frage`);
    }
  }
  // 6. „___ kostet …?" asks for a price: „Was kostet das?" and „Wie viel kostet das?" are both German.
  if (item.type === 'fill_blank' && /___ kosten?\b/.test(item.questionDe)) {
    const acc = accepted();
    const other = acc.includes('Wie viel') ? 'Was' : acc.includes('Was') ? 'Wie viel' : null;
    if (other && !acc.includes(other)) {
      item.accepted = [...acc, other];
      determinacyRepaired.push(`${item.id}:kostet`);
    }
  }
}
raw.forEach(repairDeterminacy);

// ── REVIEW #14 MAJOR 2: name the element an article repair changes ──────────
//
// „Korrigieren Sie: „Ihre Papa kommt auch."" has TWO one-token repairs — the
// possessive (`Ihre → Ihr`) and the noun (`Papa → Mama`, the neighbouring
// Wortfeld line of the same Lektion) — and the prompt named neither, so a
// learner who repaired the noun was marked wrong for correct German. No partner
// table can close that class: for ANY article correction, a noun of another
// gender that fits the slot is a second minimal repair. So the convention
// replaces the proof — every determiner correction NAMES its element — and this
// pass writes the cue into the prompts of the cache that lack it.
//
// It is the same promise as the four repairs above, on the task side: the
// PROMPT gains information, `answer`/`accepted` are never touched, and a prompt
// that already names a determiner is left exactly as its author wrote it.
const determinerCued = [];
function repairDeterminerCue(item) {
  const missing = missingDeterminerCue(item);
  if (!missing) return;
  const before = item.questionDe;
  const after = withDeterminerCue(before, missing.kind);
  if (after === before) return;
  item.questionDe = after;
  determinerCued.push({ id: item.id, topic: item.topic, kind: missing.kind, before, after });
}

raw.forEach(repairDeterminerCue);

// ── DaF review #7 (A1.2) BLOCKER 1: a correction names its operation ────────
//
// „Korrigieren Sie: „Das Taxi fährt von sieben zu zehn Uhr.““ refused „Von sieben bis zehn Uhr fährt
// das Taxi." — correct German, and nothing in the task excluded it; nor „… aber früh ist Tim
// gegangen." after „aber Tim hat früh gegangen". A correction asks for the error to be mended, not
// for the sentence to be rebuilt, so the task says so: „Korrigieren Sie nur den Fehler". A prompt the
// pass above already gave its element („Korrigieren Sie den Artikel") names its operation and is
// left as it is. tests/a12-rebuild.test.mjs pins the class.
const correctionNamed = [];
function nameCorrectionOperation(item) {
  if (!levelSpec(level)?.determinacyRepairs || item.type !== 'error_correction') return;
  const before = String(item.questionDe || '');
  const after = before
    .replace(/^Korrigieren Sie die Frage:/, 'Korrigieren Sie nur den Fehler in der Frage:')
    .replace(/^Korrigieren Sie:/, 'Korrigieren Sie nur den Fehler:');
  if (after === before) return;
  item.questionDe = after;
  correctionNamed.push(item.id);
}
raw.forEach(nameCorrectionOperation);

const { kept, excluded, counts } = filterPool(raw, { level });

/**
 * Widened `accepted` lists for legacy bank items, id → the full list.
 *
 * REVIEW #2 §L8 MAJOR: "Es ist ___. (18:20, umgangssprachlich)" accepted the one
 * string `zwanzig nach sechs`, so `sechs Uhr zwanzig` — the official form the
 * Lektion's own notice teaches — came back wrong. The cache is a snapshot of the
 * database, so the widening lives here rather than in a11.json, which is
 * generated. An id that no longer survives the filter is reported, not silently
 * ignored: a stale entry here would otherwise outlive the item it is about.
 */
const ACCEPTED_EXTRAS_BY_LEVEL = {
  // Its one entry („18:20, umgangssprachlich“) went with the item: the course teaches only halb and Viertel (quality.js, 2026-11-25).
  'a1.1': {},
};

/** The widenings for the level being built — an id is only ever in one level. */
const ACCEPTED_EXTRAS = ACCEPTED_EXTRAS_BY_LEVEL[level] || {};

const acceptedApplied = [];
for (const [id, accepted] of Object.entries(ACCEPTED_EXTRAS)) {
  const item = kept.find((k) => k.id === id);
  if (!item) continue;
  item.accepted = [...new Set([item.answer, ...accepted])];
  acceptedApplied.push(id);
}

// ── the generated buchstabieren items ───────────────────────────────────────

/** Stable id for a generated item: uuid-shaped, derived from its key. */
function generatedId(key) {
  const h = createHash('sha1').update(`deutsch-meister/lesson-pool/${key}`).digest('hex');
  return [h.slice(0, 8), h.slice(8, 12), `5${h.slice(13, 16)}`, `8${h.slice(17, 20)}`, h.slice(20, 32)].join('-');
}

// ß has no uppercase in German spelling drills — toUpperCase() would turn it
// into SS and the item would then teach the wrong spelling.
const spellOut = (word) => word.split('').map((c) => (c === 'ß' ? 'ß' : c.toUpperCase())).join('-');

/** The ASCII transliteration a learner types when the umlaut key is missing. */
const flatten = (word) =>
  word.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue')
    .replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss');

/**
 * Deterministic wrong spellings: umlaut/ß lost, a doubled letter lost, two
 * letters swapped, the penultimate letter dropped — the four mistakes a
 * beginner's dictation actually makes. A candidate that loses its last vowel
 * (Gruß → Grß) or begins as no German word does (Danke → Dnake) is thrown away: an
 * obviously impossible word is not a distractor. The swap then moves on by one letter (Dakne).
 */
const BEGINS = /^(?:[aeiouäöü]|[b-df-hj-np-tv-z][aeiouäöüy]|(?:bl|br|ch|dr|fl|fr|gl|gn|gr|kl|kn|kr|pf|ph|pl|pr|ps|qu|sch|sk|sl|sm|sp|st|th|tr|ts|wr|zw))/i;
function misspellings(word) {
  const plausible = (c) => c !== word && c.length >= 3 && /[aeiouäöü]/i.test(c) && BEGINS.test(c);
  const swapped = (i) => { const chars = word.split(''); [chars[i - 1], chars[i]] = [chars[i], chars[i - 1]]; return chars.join(''); };
  const i = Math.floor(word.length / 2);
  const candidates = [
    flatten(word),
    word.replace(/(.)\1/, '$1'),
    word.length > 3 ? (plausible(swapped(i)) ? swapped(i) : swapped(i + 1)) : word,
    word.slice(0, -2) + word.slice(-1),
  ];
  return [...new Set(candidates.filter(plausible))].slice(0, 3);
}

/**
 * The German letter NAMES a beginner has to be able to say on the phone —
 * exactly the pairs the Lektion-1 notice card warns about (E/I, G/J, V/W, Y, ß).
 */
const LETTER_NAMES = [
  { letter: 'ß', name: 'Eszett', accepted: ['Eszett', 'eszett', 'scharfes S', 'scharfes s'] },
  { letter: 'Y', name: 'Ypsilon', accepted: ['Ypsilon', 'ypsilon'] },
  { letter: 'J', name: 'Jot', accepted: ['Jot', 'jot', 'Jott', 'jott'] },
  { letter: 'V', name: 'Vau', accepted: ['Vau', 'vau'] },
  { letter: 'Z', name: 'Zett', accepted: ['Zett', 'zett'] },
];

const ALPHABET_TOPIC = 'alphabet-pronunciation';

/**
 * The engine's answer comparison treats ä/ae, ö/oe, ü/ue and ß/ss as the same
 * string (src/utils/answerMatch.js), so an item may never hinge on that
 * difference: "Gruss" and "Gruß" are one answer, and a distractor spelled the
 * ASCII way would be marked correct.
 */
const sameAnswer = (a, b) =>
  a.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss') ===
  b.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');

function alphabetItems(curriculum) {
  const lektionen = (curriculum.lektionen || []).filter((l) =>
    ((l.practiceRule && l.practiceRule.topics) || []).includes(ALPHABET_TOPIC),
  );
  const seen = new Set();
  const entries = [];
  for (const l of lektionen) {
    for (const w of l.wortfeld || []) {
      const word = String(w.word || '').trim();
      if (!/^[A-Za-zÄÖÜäöüß]{4,16}$/.test(word) || seen.has(word.toLowerCase())) continue;
      seen.add(word.toLowerCase());
      entries.push({ word, article: w.article || null, en: w.en || '' });
    }
  }
  const words = entries.map((e) => e.word);

  const items = [];
  const push = (kind, key, fields) => {
    items.push({
      id: generatedId(`${level}/${ALPHABET_TOPIC}/${kind}/${key}`),
      topic: ALPHABET_TOPIC,
      type: fields.options ? 'multiple_choice' : 'fill_blank',
      stage: 4,
      difficulty: 1,
      order: items.length + 1,
      generated: 'buchstabieren aus dem Wortfeld (scripts/build-lesson-pool.mjs)',
      ...fields,
    });
  };

  // 1. spell-out dictation — typed, the core Lektion-1 skill
  const spelled = new Set(words.slice(0, 12));
  for (const word of spelled) {
    push('spell-out', word, {
      questionDe: `Lesen Sie die Buchstaben: ${spellOut(word)}. Schreiben Sie das Wort: ___`,
      questionEn: 'Spelled out letter by letter. Write the word.',
      options: null,
      answer: word,
      accepted: [word],
      explanationDe: `Buchstabe für Buchstabe: ${spellOut(word)} = ${word}.`,
      explanationEn: `Letter by letter: ${spellOut(word)} = ${word}.`,
      hint: `${word.length} Buchstaben.`,
    });
  }

  // 2. the letter names — typed, and the item Lektion 1 cannot do without:
  //    on the phone a learner says the NAME of the letter, not its sound.
  for (const { letter, name, accepted } of LETTER_NAMES) {
    push('letter-name', letter, {
      questionDe: `Wie heißt der Buchstabe ${letter} auf Deutsch? ___`,
      questionEn: 'What is this letter called in German?',
      options: null,
      answer: name,
      accepted,
      explanationDe: `Der Buchstabe ${letter} heißt ${name}.`,
      explanationEn: `In German the letter ${letter} is called ${name}.`,
      hint: 'Der Name, nicht der Laut.',
    });
  }

  // 3. spelled out and written WITH its article — the form-filling version of
  //    the same skill, and the one place where a slip is visible to the engine.
  //    Words already used by template 1 are skipped so the two stems differ.
  for (const e of entries.filter((x) => x.article && !spelled.has(x.word)).slice(0, 5)) {
    push('spell-out-article', e.word, {
      questionDe: `Lesen Sie die Buchstaben: ${spellOut(e.word)}. Schreiben Sie das Wort mit Artikel: ___`,
      questionEn: 'Write the word with its article.',
      options: null,
      answer: `${e.article} ${e.word}`,
      accepted: [`${e.article} ${e.word}`],
      explanationDe: `${e.article} ${e.word} — ${spellOut(e.word)}.`,
      explanationEn: `${e.article} ${e.word}${e.en ? ` (${e.en})` : ''} — spelled ${spellOut(e.word)}. The article is part of the word.`,
      hint: 'der, die oder das?',
    });
  }

  // 4. spelling multiple choice — recognition, at most two per Lektion anyway
  for (const word of words.slice(0, 16).filter((_, i) => i % 4 === 2)) {
    const wrong = misspellings(word).filter((w) => !sameAnswer(w, word));
    if (wrong.length < 2) continue;
    push('spelling-mc', word, {
      questionDe: 'Welche Schreibweise ist richtig?',
      questionEn: 'Which spelling is correct?',
      options: [word, ...wrong].sort((a, b) => a.localeCompare(b, 'de')),
      answer: word,
      accepted: [word],
      explanationDe: `${word} — ${spellOut(word)}.`,
      explanationEn: `${word} is spelled ${spellOut(word)}.`,
      // Sie, like every course instruction, and naming only what THIS word has (2026-10 review:
      // „Achte auf Doppelbuchstaben, Umlaute und ß“ stood on „Danke“).
      hint: /(.)\1/i.test(word) ? 'Achten Sie auf Doppelbuchstaben.'
        : /[äöüß]/i.test(word) ? 'Achten Sie auf Umlaute und ß.'
          : 'Achten Sie auf die Reihenfolge der Buchstaben.',
    });
  }

  return items;
}

let supplement = [];
if (level === 'a1.1') {
  const { CURRICULUM_A11 } = await import('../src/data/curricula/a11.js');
  supplement = alphabetItems(CURRICULUM_A11);
  const leaked = supplement.filter((it) => !isUsableItem(it));
  if (leaked.length) {
    console.error(`generated items fail the quality rules: ${leaked.map((l) => l.id).join(', ')}`);
    process.exit(1);
  }
}

// ── the rule cards for netlify/functions/_shared/ruleCards.mjs ──────────────
//
// One card per topic of THIS level: the German-facing text of the topic's first
// real rule (the `introduction` at order_index -1 is a marketing hook, not a
// rule) plus its common mistakes. `explain-answer.mjs` puts the card in the
// system prompt so the model explains the course's own rule rather than an
// invented one. Generated, never hand-edited — the whole point is that the card
// and the item come out of the same cache in the same run.
const RULE_CARDS_TARGET = new URL('../netlify/functions/_shared/ruleCards.mjs', import.meta.url);
const CARD_MAX_CHARS = 1200;

/** German first: a card is grounding for a German answer, not a translation. */
const germanFirst = (obj, ...keys) => {
  for (const k of keys) if (typeof obj[k] === 'string' && obj[k].trim()) return obj[k].trim();
  return '';
};

/** The rule's content object → plain text. Tables become one row per line. */
function flattenContent(content) {
  if (!content || typeof content !== 'object') return String(content || '').trim();
  const parts = [];
  const push = (v) => { if (typeof v === 'string' && v.trim()) parts.push(v.trim()); };
  push(germanFirst(content, 'description_de', 'content_de', 'description_en', 'content_en', 'intro_en'));
  if (Array.isArray(content.headers) && Array.isArray(content.rows)) {
    push(content.headers.join(' | '));
    for (const row of content.rows) push(Array.isArray(row) ? row.join(' | ') : String(row));
  }
  for (const step of content.steps || []) {
    push(typeof step === 'string' ? step : germanFirst(step, 'text_de', 'title_de', 'text_en', 'title_en'));
  }
  for (const group of content.groups || []) {
    push(typeof group === 'string' ? group : [group.title_de || group.title_en, (group.items || []).join(', ')].filter(Boolean).join(': '));
  }
  for (const point of content.points || []) push(typeof point === 'string' ? point : germanFirst(point, 'text_de', 'text_en'));
  for (const para of content.paragraphs_en || []) push(para);
  return parts.join('\n').slice(0, CARD_MAX_CHARS);
}

/** [{ wrong, correct, explanationDe }] — at most three, the ones a card can carry. */
function mistakesFor(rules) {
  for (const r of rules) {
    if (!Array.isArray(r.common_mistakes) || !r.common_mistakes.length) continue;
    return r.common_mistakes.slice(0, 3).map((m) => ({
      wrong: String(m.wrong || ''),
      correct: String(m.correct || ''),
      explanationDe: String(m.explanation_de || m.explanation_en || ''),
    }));
  }
  return [];
}

/**
 * scripts/rule-card-overrides.mjs → { [slug]: card }, or {} when absent. Kept
 * as a dynamic import so the file is genuinely optional.
 */
async function ruleCardOverrides() {
  const url = new URL('./rule-card-overrides.mjs', import.meta.url);
  if (!existsSync(url)) return {};
  const mod = await import(url.href);
  const overrides = mod.default || {};
  console.log(`rule-card overrides: ${Object.keys(overrides).length} card(s) from ${url.pathname}`);
  return overrides;
}

/**
 * The cards already committed, plus the levels they were generated from. A fresh
 * checkout always has a file (a1.1's); a missing or unreadable one is not fatal —
 * the run simply rebuilds what it can, i.e. this level.
 */
async function committedRuleCards() {
  if (!existsSync(RULE_CARDS_TARGET)) return { cards: {}, levels: [] };
  try {
    const mod = await import(`${RULE_CARDS_TARGET.href}?t=${Date.now()}`);
    return {
      cards: { ...(mod.RULE_CARDS || {}) },
      levels: Array.isArray(mod.RULE_CARD_LEVELS) ? [...mod.RULE_CARD_LEVELS] : ['a1.1'],
    };
  } catch (err) {
    console.error(`could not read the committed rule cards (${err.message}) — rebuilding from this level only`);
    return { cards: {}, levels: [] };
  }
}

async function writeRuleCards() {
  const cards = {};
  for (const topic of [...topics].sort((a, b) => a.slug.localeCompare(b.slug))) {
    const rules = (cache.rules || [])
      .filter((r) => r.topic_id === topic.id)
      .sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0));
    // Which rule grounds the card: a table of the actual forms beats prose, and
    // German prose beats the English explainer — the answer is written in German
    // for an A1 learner, so English-only grounding is the weakest option.
    const real = rules.filter((r) => (r.order_index ?? 0) >= 0 && flattenContent(r.content).length >= 40);
    const rank = (r) => {
      const c = r.content || {};
      const german = Boolean(c.description_de || c.content_de);
      const table = Array.isArray(c.rows) && c.rows.length;
      if (german && table) return 0;
      if (table) return 1;
      if (german) return 2;
      return 3;
    };
    const chosen = [...real].sort((a, b) => rank(a) - rank(b) || (a.order_index ?? 0) - (b.order_index ?? 0))[0] || rules[0];
    if (!chosen) continue;
    cards[topic.slug] = {
      titleDe: chosen.title_de || topic.title_de || topic.slug,
      content: flattenContent(chosen.content),
      commonMistakes: mistakesFor(rules),
    };
  }
  for (const [slug, card] of Object.entries(await ruleCardOverrides())) {
    if (cards[slug]) cards[slug] = { ...cards[slug], ...card };
  }
  // The union with what is committed: this level's cards win for their own
  // slugs, every other level's cards are carried through untouched, and the
  // result is written in slug order so the file does not depend on the order the
  // levels were built in.
  const { cards: committed, levels: builtLevels } = await committedRuleCards();
  const merged = { ...committed, ...cards };
  const ordered = Object.fromEntries(Object.keys(merged).sort().map((slug) => [slug, merged[slug]]));
  const levels = [...new Set([...builtLevels, level])].sort();
  const header = [
    '// GENERATED by scripts/build-lesson-pool.mjs — do not edit by hand.',
    `// Source: grammar-content-cache.json (dumpedAt ${cache.dumpedAt}), sub_level(s) ${levels.map((l) => l.toUpperCase()).join(', ')}.`,
    '// One card per grammar topic: the course\'s own rule text, used by',
    '// netlify/functions/explain-answer.mjs to ground the "Erklär mir das" answer.',
    '// One map for every level — a slug belongs to one sub_level, so the builder',
    '// merges the level it runs for over the committed cards and writes both back.',
    `// Re-run \`node scripts/build-lesson-pool.mjs <level>\` (${levels.join(', ')}) after refreshing the cache.`,
    '',
    `export const RULE_CARDS = ${JSON.stringify(ordered, null, 2)};`,
    '',
    '/** The levels whose topics have been generated into the map above. */',
    `export const RULE_CARD_LEVELS = ${JSON.stringify(levels)};`,
    '',
    '/** The card for a topic slug, or null when the topic has none. */',
    'export function ruleCard(slug) {',
    '  return RULE_CARDS[String(slug || \'\').toLowerCase()] || null;',
    '}',
    '',
    '/** The card as the plain text block the prompt carries. */',
    'export function ruleCardText(slug) {',
    '  const card = ruleCard(slug);',
    '  if (!card) return \'\';',
    '  const mistakes = (card.commonMistakes || [])',
    '    .map((m) => `Falsch: ${m.wrong} — Richtig: ${m.correct}. ${m.explanationDe}`)',
    '    .join(\'\\n\');',
    '  return [`Regel: ${card.titleDe}`, card.content, mistakes].filter(Boolean).join(\'\\n\');',
    '}',
    '',
  ].join('\n');
  writeFileSync(RULE_CARDS_TARGET, header);
  console.log(`→ ${RULE_CARDS_TARGET.pathname} (${Object.keys(ordered).length} rule cards for ${levels.join(', ')}` +
    `, ${Object.keys(cards).length} from ${level})`);
}

// ── the hand-authored extra items ───────────────────────────────────────────
const extraUrl = new URL(`../src/data/lessonPools/${level.replace('.', '')}.extra.json`, import.meta.url);
let extra = [];
if (existsSync(extraUrl)) {
  const parsed = JSON.parse(readFileSync(extraUrl, 'utf8'));
  extra = Array.isArray(parsed) ? parsed : parsed.items || [];
  // The checkpoints' reserved tasks: in the pool, but no practice or remediation draw may serve them.
  const reserved = level === 'a1.2'
    ? (await import('../src/data/lessonPools/a12.assessment.js')).ASSESSMENT_A12
    : (await import('../src/data/lessonPools/a11.assessment.js')).ASSESSMENT_A11;
  extra.push(...reserved.map((item) => structuredClone(item)));
  // REVIEW #4 BLOCKER 2: the extras go through the same gate, so they get the
  // same repair — and because the repair skips any prompt that already carries
  // a bracket, an item whose author wrote the cue by hand is untouched.
  for (const r of extra.map(repairArticleCue).filter(Boolean)) articleRepaired.push(r);
  // REVIEW #6 BLOCKER 2, same order and for the same reason: the extras face
  // the same gate, so they get the same repair first.
  extra.forEach(repairAmbiguousCorrection);
  // REVIEW #12 BLOCKER 1, same order and for the same reason: the hand items
  // are the ones the learner actually draws, so they face the same repair.
  extra.forEach(repairFrontedOrder);
  // Codex review 2026-10-07: the hand items are where both measured items live.
  extra.forEach(repairOpeningCue);
  extra.forEach(repairDeterminacy);
  // REVIEW #14 MAJOR 2: and the same convention — the eight items the review
  // measured are hand-written, so they carry their cue in the JSON; this call is
  // the gate that keeps the next hand-written correction from shipping without
  // one, and it reports zero when the JSON is right.
  extra.forEach(repairDeterminerCue);
  // DaF review #7 B1: and a correction names its operation, after the element cue above.
  extra.forEach(nameCorrectionOperation);
  // The same rules as the bank, applied to hand-written items on purpose: the
  // point of the filter is that NO item reaches a learner unchecked.
  const failing = extra.map((it) => [it, exclusionReason(it, { level })]).filter(([, r]) => r);
  if (failing.length) {
    console.error(`${extraUrl.pathname}: ${failing.length} item(s) fail the quality rules:`);
    for (const [it, reason] of failing) console.error(`  ${it.id}  ${reason}`);
    process.exit(1);
  }
  const clash = extra.filter((it) => kept.some((k) => k.id === it.id));
  if (clash.length) {
    console.error(`${extraUrl.pathname}: id already in the cache: ${clash.map((c) => c.id).join(', ')}`);
    process.exit(1);
  }
  const dupes = extra.map((it) => it.id).filter((id, i, all) => all.indexOf(id) !== i);
  if (dupes.length) {
    console.error(`${extraUrl.pathname}: duplicate ids: ${[...new Set(dupes)].join(', ')}`);
    process.exit(1);
  }
}

// ── REVIEW #4 MAJOR: `accepted` from one source, not one item at a time ─────
//
// The review measured `accepted` contradicting itself INSIDE a Lektion:
// `extra-a11-l10-01` ("___ der Zug nach Österreich?") takes Fährt/Geht/Kommt,
// `extra-a11-l10-06` ("___ du morgen mit dem Bus?") takes Fährt/Kommt but marks
// `Gehst` wrong — the round-2 fix was made for one id and stayed an island.
//
// Deliberately NARROW. A blanket "fahren ≈ gehen ≈ kommen" is not true German
// (`Ich gehe nach Berlin` is not `Ich fahre nach Berlin`), so the table is only
// applied where the item HAS ALREADY DECIDED that the frame takes more than one
// verb: its own `accepted` lists two or more distinct lemmas of the group, or
// its id stands in the map below. Everything else keeps the answer key its
// author wrote — including `extra-a11-l10-07`, whose prompt names `(fahren)`.
const EQUIVALENT_VERBS = { fahren: ['gehen', 'kommen'] };

/** The finite forms of the group's head verb → the suffix the others take. */
const FAHREN_FORMS = { fahre: 'e', fährst: 'st', fährt: 't', fahren: 'en', fahrt: 't' };
const VERB_STEMS = { gehen: 'geh', kommen: 'komm' };

/** Ids that opt in explicitly, id → the group head. Empty is the honest state. */
const EQUIVALENT_VERB_IDS = {};

/**
 * REVIEW #6 MAJOR 10. The group is per LEMMA; German equivalence is per FRAME.
 * `extra-a11-l10-06` ("___ du morgen mit dem Bus?") had `Gehst` in its accepted
 * list and a green tick on a sentence that is not German: one fährt or kommt
 * mit dem Bus, one does not gehen with it — the contrast A1 learners with a
 * romance or slavic first language miss most often. A lemma is not added when
 * its blocker matches the German prompt.
 */
const PP_BLOCKS = { gehen: /\bmit (dem|der) \w+/i };

const lower = (t) => String(t || '').trim().toLowerCase();
const capitalise = (w) => w.charAt(0).toUpperCase() + w.slice(1);

// `groupLemma()` — "which lemma of the group does this accepted form belong
// to?" — is gone with the heuristic it served (REVIEW #6 MAJOR 10): counting
// the lemmas an item already allows was the guess about authorial intent that
// let `Gehst du morgen mit dem Bus?` through.

const verbWidened = [];
const HEAD = 'fahren';
function widenEquivalentVerbs(item) {
  const head = HEAD;
  const suffix = FAHREN_FORMS[lower(item.answer)];
  if (!suffix) return;
  const accepted = [...new Set([item.answer, ...(item.accepted || [])])];
  const optedIn = EQUIVALENT_VERB_IDS[item.id] === head;
  // REVIEW #6 MAJOR 10: the heuristic "the item already allows two lemmas, so
  // its author meant the frame to be open" is a guess about intent, and it was
  // wrong — `extra-a11-l10-06` allowed `fahren` and `kommen` because those two
  // fit, and the table then added `gehen`, which does not. Only an explicit
  // opt-in decides now, and the map above being empty is the honest state.
  if (!optedIn) return;
  const added = [];
  for (const lemma of EQUIVALENT_VERBS[head]) {
    if (PP_BLOCKS[lemma] && PP_BLOCKS[lemma].test(String(item.questionDe || ''))) continue;
    const form = VERB_STEMS[lemma] + suffix;
    // Both cases, because a gap at position 1 is written with a capital and the
    // same form mid-sentence is not — the engine folds case, the list documents.
    for (const variant of [capitalise(form), form]) {
      if (accepted.includes(variant)) continue;
      accepted.push(variant);
      added.push(variant);
    }
  }
  if (!added.length) return;
  item.accepted = accepted;
  verbWidened.push({ id: item.id, added });
}

// The clock the same way: "Viertel nach acht" and "acht Uhr fünfzehn" are the
// same time, and the Lektion-8 rule card teaches both — but the second is the
// OFFICIAL form, so an item that asks for the colloquial one BY NAME
// ("umgangssprachlich") must not silently accept it.
const HOURS = ['zwölf', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];
const QUARTER_RE = /^Viertel (nach|vor) (\w+)$/i;

const timeWidened = [];
function widenEquivalentTime(item) {
  const m = QUARTER_RE.exec(String(item.answer || '').trim());
  if (!m) return;
  if (/umgangssprachlich/i.test(String(item.questionDe || ''))) return;
  const hour = HOURS.indexOf(lower(m[2]) === 'ein' ? 'eins' : lower(m[2]));
  if (hour < 1) return;
  const official = /^nach$/i.test(m[1])
    ? `${HOURS[hour]} Uhr fünfzehn`
    : `${HOURS[hour - 1]} Uhr fünfundvierzig`;
  const accepted = [item.answer, ...(item.accepted || [])];
  if (accepted.some((a) => lower(a) === lower(official))) return;
  item.accepted = [...new Set([...accepted, official])];
  timeWidened.push({ id: item.id, added: official });
}

for (const item of [...kept, ...supplement, ...extra]) {
  widenEquivalentVerbs(item);
  widenEquivalentTime(item);
}

// ── the rule cards the explain-answer function is grounded in ────────────────
await writeRuleCards();

// ── REVIEW #3 MAJOR: one register, and it is the Sie-register ───────────────
//
// The bank duzt ("Schreib den Satz: …"), the 116 hand-written items siezen
// ("Bilden Sie den Satz: …"), and the shipped pool put both in the drawn seven
// of the free Lektion 1. The rewrite is unanchored and whole-word, so a formula
// in the middle of a prompt travels with its own text ("Finde den Fehler und
// schreib den Satz richtig" → "Finden Sie den Fehler und schreiben Sie den Satz
// richtig") and a sentence-initial one keeps its capital. `Buchstabiert:` is
// in the table for a different reason (REVIEW #4 MAJOR): it is not a register
// slip but a factual one. The player renders text — PracticeItem.jsx plays no
// audio — so the learner READS the letters that already stand in the prompt;
// "Buchstabiert:" claims a listening act that does not happen, in the same line
// as "Schreiben Sie das Wort". The truthful label is "Lesen Sie die
// Buchstaben:", which also keeps the `/Buchstab/` mark the L1 spelling items
// are identified by.
const BUCHSTABIERT_RE = /^Buchstabiert:\s*/;
const BUCHSTABIERT_TO = 'Lesen Sie die Buchstaben: ';

const REGISTER = [
  [/\bschreibe?\b/gi, 'schreiben Sie'],
  [/\bbilde\b/gi, 'bilden Sie'],
  [/\bergänze\b/gi, 'ergänzen Sie'],
  [/\bkorrigiere\b/gi, 'korrigieren Sie'],
  [/\bsetze\b/gi, 'setzen Sie'],
  [/\bwähle\b/gi, 'wählen Sie'],
  [/\bfinde\b/gi, 'finden Sie'],
  [/\bantworte\b/gi, 'antworten Sie'],
];

/**
 * Sentence-initial (or prompt-initial) words keep their capital letter. The build's own cue is left
 * as written: „(Beginnen Sie mit „Wir“; „nicht“ steht am Satzende)" quotes a lower-case word, and a
 * quotation mark is no sentence start (review #9 cues came out „„Nicht“ Steht").
 */
const BUILD_CUE_RE = /\s*\(Beginnen Sie mit „[^“]*“(?:;[^)]*)?\)/g;
const recapitalise = (text) => {
  const cues = [];
  return text
    .replace(BUILD_CUE_RE, (cue) => `${cues.push(cue) - 1}`)
    .replace(/(^|[.!?:„"“]\s*|→\s*)([a-zäöüß])/g, (_, lead, ch) => lead + ch.toUpperCase())
    .replace(/(\d+)/g, (_, i) => cues[Number(i)]);
};

const buchstabiertRewrites = [];

function normaliseRegister(item) {
  const before = String(item.questionDe || '');
  let after = before;
  if (BUCHSTABIERT_RE.test(after)) {
    after = after.replace(BUCHSTABIERT_RE, BUCHSTABIERT_TO);
    buchstabiertRewrites.push({ id: item.id, before, after });
  }
  for (const [re, to] of REGISTER) after = after.replace(re, to);
  if (after === before) return null;
  item.questionDe = recapitalise(after);
  return { id: item.id, before, after: item.questionDe };
}

const normalised = [...kept, ...supplement, ...extra].map(normaliseRegister).filter(Boolean);

// ── REVIEW #6 BLOCKER 1: derive the polite-form case flag ───────────────────
//
// Round 5 set `caseSensitive: true` on the three items it had found by hand,
// and round 6 measured what a list costs: two items of exactly the same shape
// never got it, so `Frau Müller, ___ sind sehr freundlich.` counted `sie` as a
// typo — i.e. as CORRECT — while the identical `Herr Weber, sprechen ___
// Englisch?` (then still addressed to Frau Kaya) marked it wrong. Two of the unflagged ones are items of the GRADED
// Checkpoint 4, whose own rule card says the polite Ihr is "immer mit großem I".
//
// So the flag is DERIVED from the answer key here and the hand entry is kept as
// an override (`=== true ||`), never as a veto: an author may flag an item the
// predicate does not see — `extra-a11-l12-16`, whose polite Ihr is the FIRST
// word of the corrected sentence — but may not unflag one it does.
//
// Runs last, after the widening passes: `politeCaseItem` reads `accepted`.
//
// The override for a BANK item, id → why. A cache item cannot carry a hand
// flag — the cache is a snapshot of the database — so this map is where one
// lives, and it stays as short as EXCLUDE_IDS: one entry, the one the review
// measured. `c473031c` is `a1.1-cp4-bausteine-1` of the GRADED Checkpoint 4,
// and `isItemCorrect(item, 'Sind sie Frau Meier?')` came back true. The
// derived predicate does not reach it on purpose (its sentence clause is
// narrowed to the possessive, so a word-order item does not become wholly
// wrong over one capital), which is exactly what an override is for.
const CASE_SENSITIVE_IDS_BY_LEVEL = {
  'a1.1': {
    'c473031c-a540-5e7a-95a9-9a1fa803bff0': 'polite Sie in a graded Checkpoint-4 Frage (REVIEW #6 BLOCKER 1)',
  },
};
const CASE_SENSITIVE_IDS = CASE_SENSITIVE_IDS_BY_LEVEL[level] || {};

const caseDerived = [];
const caseHandFlagged = [];
const caseOverridden = [];
for (const item of [...kept, ...supplement, ...extra]) {
  if (Object.prototype.hasOwnProperty.call(CASE_SENSITIVE_IDS, item.id) && item.caseSensitive !== true) {
    item.caseSensitive = true;
    caseOverridden.push(item.id);
  }
  const hand = item.caseSensitive === true;
  const derived = isPoliteFormItem(item);
  if (hand) caseHandFlagged.push(item.id);
  else if (derived) caseDerived.push({ id: item.id, topic: item.topic, answer: item.answer });
  if (hand || derived) item.caseSensitive = true;
  // „Die Eltern lieben ___ Kinder. (sie, Plural)“: where the cue names „sie“, the capital is the polite „Ihre“, another person —
  // no slip (Claude score, 2026-11-25). Inside the sentence only; at its start the capital is the sentence's.
  if (thirdPersonCaseItem(item)) item.caseSensitive = true;
  // (a) A gap inside the sentence takes the small letter the sentence has: a capital there is the case slip the checker
  // gives a second try for, never a second right answer (Claude score, 2026-11-25: „Mach's gut und Schönen Tag noch!“).
  const q = String(item.questionDe || '');
  const at = q.indexOf('___');
  if (item.type === 'fill_blank' && at > 0 && !/[.!?:]\s*„?$/.test(q.slice(0, at).trim()) && /^\p{Ll}/u.test(String(item.answer || '')) && !/(?:Substantiv|Nomen)/.test(q)) {
    item.accepted = (item.accepted || []).filter((a) => a === item.answer || !(/^\p{Lu}/u.test(a) && a.toLocaleLowerCase('de') === item.answer));
  }
}

// ── REVIEW #6 MAJOR 4: drop legacy items built on words the course never teaches ──
//
// RULE 11 and RULE 11b measure a VORGRIFF — a word taught later than the Lektion
// the item is met in — and a Vorgriff is repairable by moving the item. Under it
// sat a different class the last two reviews kept re-finding item by item: legacy
// bank items whose vocabulary the course teaches NOWHERE, at any Lektion (Honig,
// König, Instrument, Freiheit, Zeitung, and the cast names Tom and Anna, who
// appear in no A1.1 dialogue). No repair round can move those into range, because
// there is no range; naming them one id at a time is how the class survived five
// rounds. So the CLASS is closed here, at build time.
//
// THE PREDICATE IS THE VALIDATOR'S OWN (`levelLexicon` + `untaughtTokens` in
// scripts/validate-curriculum.mjs), not a second copy: the build may not close a
// class on a yardstick the validator does not use. It is NON-CIRCULAR — the
// lexicon is read from the CURRICULUM (Wortfeld + Notice + FUNCTION_WORDS +
// DIALOG_NAMES + the inherited level), never from the pool, so a pool item can
// never teach itself the word it uses.
//
// RUNS LAST, after the repairs and the register normalisation and before the
// merge, because those passes change the very text that is scanned
// („Schreib den Satz“ → „Schreiben Sie den Satz“ is a formula the scan strips).
//
// ONLY THE LEGACY BANK. The hand-written extras and the generated buchstabieren
// supplement are written FROM the curriculum's own Wortfeld and are guarded by
// RULE 11 at 0 for their own tokens; running a lexicon filter over them would
// silently delete authored work instead of reporting it.
const lexicon = levelLexicon(level);
const lexSpec = levelSpec(level);
const untaughtDropped = [];
const keptTaught = [];
for (const item of kept) {
  const tokens = lexSpec ? untaughtTokens(item, lexicon, lexSpec) : [];
  if (tokens.length) untaughtDropped.push({ id: item.id, topic: item.topic, tokens, questionDe: item.questionDe });
  else keptTaught.push(item);
}

const items = [...keptTaught, ...supplement, ...extra].sort(
  (a, b) => a.topic.localeCompare(b.topic) || a.stage - b.stage || a.order - b.order,
);

// THE CORRECTIONS LAYER (2026-10-05) — src/data/lessonPools/<level>.corrections.json.
// The sidecar used to lose to ANY bank text, so 117 hand-corrected English
// explanations of bank items were silently ignored — among them the fixed L8
// „hour + Uhr + minutes“ while the pool kept shipping „Uhr + hour + minutes“.
// Now the sidecar (the hand-edited layer) wins wherever it differs from the bank,
// except for the ids reviewed and kept in `keepBankExplanationEn`; and
// `items` holds field-level corrections of bank rows, applied LAST. A correction
// that no longer changes anything (the next cache dump carries the database fix)
// is reported as stale so it can be removed.
const correctionsUrl = new URL(`../src/data/lessonPools/${level.replace('.', '')}.corrections.json`, import.meta.url);
const reviewedLevel = existsSync(correctionsUrl);
const corrections = reviewedLevel ? JSON.parse(readFileSync(correctionsUrl, 'utf8')) : {};
const keepBankEn = corrections.keepBankExplanationEn || {};
const fieldFixes = corrections.items || {};

// Applied BEFORE minLektion is stamped below: a correction can change the words an item uses,
// and the stamp has to measure what ships.
const corrected = [];
const staleCorrections = [];
for (const [id, fix] of Object.entries(fieldFixes)) {
  const item = items.find((it) => it.id === id);
  if (!item) { staleCorrections.push(`${id} (no such item)`); continue; }
  let changed = false;
  for (const [field, value] of Object.entries(fix)) {
    if (field === 'reason') continue;
    if (JSON.stringify(item[field]) !== JSON.stringify(value)) changed = true;
    item[field] = value;
  }
  if (changed) corrected.push(id); else staleCorrections.push(`${id} (already in the bank)`);
}

// ── minLektion: the earliest Lektion an item may be SERVED in (round 10) ─────
//
// The gate above asks „does the course teach these words AT ALL?“. This asks the
// same question twelve times — „by Lektion n?“ — and writes the first n whose
// answer is yes onto the item. `src/lib/lesson/buildLesson.js` then refuses to
// draw an item into a Lektion earlier than its stamp, which is what turns
// RULE 11b from a ratchet a repair round chases into a hard 0: after commit
// 217c958 made the draw fresh per attempt the list grew back to 13 pairs, all of
// them cache items drawn too early („Welche Schreibweise ist richtig?“ in L1,
// `Kaffee`/`kocht` in L4), none of them repairable by editing the item — the
// item is fine, the Lektion was wrong.
//
// SAME YARDSTICK AS THE VALIDATOR: `minLektionIndex` is exported from
// scripts/validate-curriculum.mjs and built from the same per-Lektion snapshots
// RULE 11/11b judge an item against, so the stamp and the rule cannot disagree.
// It is stamped on EVERY item — legacy, generated and hand-written alike —
// because the draw filters all three.
const minLektionOf = minLektionIndex(level);
// DaF review #3 (A1.2) BLOCKER 2: the words AND the grammar. The word stamp alone let L3 draw
// „keinen" a Lektion before the course teaches it; the later of the two stamps is the Lektion the
// item may first be served in, and a construction the level never teaches means never.
const horizonOf = constructionHorizonIndex(level);
const minLektionHist = new Map();
for (const item of items) {
  const byWords = minLektionOf(item);
  const byGrammar = horizonOf(item);
  item.minLektion = byWords === null || byGrammar === null ? null : Math.max(byWords, byGrammar);
  const key = item.minLektion === null ? 'null' : item.minLektion;
  minLektionHist.set(key, (minLektionHist.get(key) || 0) + 1);
}

// ── explanationEn: the English twin of every item (RULE 25) ─────────────────
//
// docs/language-strategy.md: explanations are English-first for a course whose
// learner is an English-speaking absolute beginner. Every built item therefore
// carries `explanationEn` next to `explanationDe`, from three sources in this
// order of precedence:
//
//   1. THE BANK — `explanation_en || why_correct_en` of the cache row (set in
//      the `raw` map above; every A1.1/A1.2 row has both).
//   2. THE SIDECAR — src/data/lessonPools/<level>.explanationsEn.json, a flat
//      `{ "<item id>": "<english>" }` map keyed by the FINAL item id (the id
//      as it stands in <level>.json). This is where the hand-written
//      <level>.extra.json items get theirs: the extras file is authored German
//      and the English lives beside it rather than inside it, so the two can be
//      written and reviewed by different people. A missing file is an empty
//      map and a missing key is '' — the build never fails on it, RULE 25 in
//      scripts/validate-curriculum.mjs does, and prints the ids that are
//      still missing so the sidecar can be targeted.
//   3. THE TEMPLATE — the generated buchstabieren items write their English
//      next to their German in `alphabetItems` above.
//
// An item is never left without the field: the fallback is '' so the pool's
// shape is one shape, and '' is exactly what RULE 25 reports.
const sidecarUrl = new URL(`../src/data/lessonPools/${level.replace('.', '')}.explanationsEn.json`, import.meta.url);
let sidecar = {};
if (existsSync(sidecarUrl)) {
  const parsed = JSON.parse(readFileSync(sidecarUrl, 'utf8'));
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    console.error(`${sidecarUrl.pathname}: expected a flat { "<item id>": "<english>" } object`);
    process.exit(1);
  }
  sidecar = parsed;
}
const enText = (v) => (typeof v === 'string' ? v.trim() : '');
const enSource = { bank: 0, sidecar: 0, template: 0, missing: [], keptBank: 0 };
for (const item of items) {
  const own = enText(item.explanationEn);          // bank row, or the template's own text
  const fromSidecar = enText(sidecar[item.id]);
  // sidecar → bank → template. A bank text survives a differing sidecar only when
  // a reviewer kept it on purpose (keepBankExplanationEn).
  // Only a level whose divergences were reviewed (it has a corrections file) takes the sidecar
  // over the bank; the others keep the old bank-first order until someone reviews theirs.
  const keepBank = !item.generated && own && fromSidecar && own !== fromSidecar && (!reviewedLevel || keepBankEn[item.id]);
  if (keepBank && reviewedLevel) enSource.keptBank += 1;
  // A field correction of the English wins over both (it was applied to the item above).
  const fixedEn = fieldFixes[item.id] && fieldFixes[item.id].explanationEn;
  const chosen = fixedEn || (keepBank ? own : fromSidecar || own);
  item.explanationEn = chosen;
  if (!chosen) enSource.missing.push(item.id);
  else if (chosen === fromSidecar) enSource.sidecar += 1;
  else if (item.generated) enSource.template += 1;
  else enSource.bank += 1;
}
console.log(`corrections: ${corrected.length} item(s) corrected, ${enSource.keptBank} bank English text(s) kept over the sidecar` +
  `${staleCorrections.length ? `; STALE (remove from corrections.json): ${staleCorrections.join(', ')}` : ''}`);

const unusedSidecar = Object.keys(sidecar).filter((id) => !items.some((it) => it.id === id));
console.log(
  `explanationEn: ${enSource.bank} from the bank, ${enSource.sidecar} from the sidecar, ${enSource.template} from the templates, ` +
  `${enSource.missing.length} missing${enSource.missing.length ? ` (sidecar work order: ${enSource.missing.slice(0, 8).join(', ')}${enSource.missing.length > 8 ? ', …' : ''})` : ''}` +
  `${unusedSidecar.length ? `; ${unusedSidecar.length} sidecar key(s) match no item: ${unusedSidecar.slice(0, 8).join(', ')}` : ''}`,
);

// ── DaF review #11 (A1.2) BLOCKER B1: a named repair accepts only that repair ──
//
// The determiner cue above changed the TASK and left `accepted` alone, and that was half of the
// promise: „Korrigieren Sie den Possessivartikel: „Das ist meine Onkel.““ still took „Das sind
// meine Onkel." — the repair of the verb. Run last, after every pass that adds to a list (extras,
// corrections, the fronted forms), so nothing re-adds what this takes out: an entry that does not
// repair the element the prompt names leaves the list, and the run names it. Both levels; A1.1 has
// none (measured 2026-10-19).
const namedRepairDropped = [];
for (const item of items) {
  if (!namedRepairAccepts(item, item.answer)) {
    throw new Error(`${item.id}: the model answer does not repair the named element`);
  }
  if (!Array.isArray(item.accepted)) continue;
  const dropped = item.accepted.filter((a) => !namedRepairAccepts(item, a));
  if (!dropped.length) continue;
  if (!namedRepairAccepts(item, item.answer)) {
    console.error(`${item.id}: the model answer does not repair the element its prompt names — fix the item`);
    process.exit(1);
  }
  item.accepted = item.accepted.filter((a) => namedRepairAccepts(item, a));
  namedRepairDropped.push(`${item.id} (${dropped.join(' | ')})`);
}
if (namedRepairDropped.length) console.log(`named repairs: dropped ${namedRepairDropped.length} accepted entr(y/ies) that repair another element: ${namedRepairDropped.join('; ')}`);

// Whole-sentence correction keys require an explicit production instruction.
// Apply after all source repairs; never patch individual generated item ids.
if (level === 'a1.1') for (const item of items) {
  if (item.type !== 'error_correction' || (String(item.answer || '').match(/\p{L}+/gu) || []).length < 2) continue;
  if (!item.questionDe.includes('Schreiben Sie den ganzen Satz.')) item.questionDe += ' Schreiben Sie den ganzen Satz.';
  if (!String(item.questionEn || '').includes('Write the whole sentence.')) item.questionEn = [item.questionEn, 'Write the whole sentence.'].filter(Boolean).join(' ');
}

// An isolated du-question drills the learner-to-learner form, not the practice's register.
// Give the entire gap a speaker and keep its location, conjugation cue and answer.
if (level === 'a1.2') for (const item of items) {
  if (item.topic !== 'stem-changing-verbs' || item.type !== 'fill_blank' || !/^___\s+du\b[^?]*\?/u.test(item.questionDe)) continue;
  item.questionDe = 'Fragen Sie eine Freundin. ' + item.questionDe;
  item.questionEn = 'Ask a friend. ' + item.questionEn;
}

// A gap with du or ihr is a line said to someone in the household dialogue. Leave existing named dialogue intact.
if (level === 'a1.2') for (const item of items) {
  if (item.topic !== 'imperative' || item.type !== 'fill_blank'
      || !/(?:^|[.!?]\s+)___\s+[^!?.]*!/u.test(item.questionDe)) continue;
  const person = imperativePerson(item);
  if (person === 'du') {
    item.questionDe = 'Bitten Sie Tim. ' + item.questionDe;
    item.questionEn = 'Ask Tim. ' + item.questionEn;
  } else if (person === 'ihr') {
    item.questionDe = 'Bitten Sie Lena und Tim. ' + item.questionDe;
    item.questionEn = 'Ask Lena and Tim. ' + item.questionEn;
  }
}
// Last: authored corrections and automatic cues have both reached their final
// German wording. Carry every binding cue into the learner's English hint.
for (const item of items) {
  repairOpeningCue(item);
  const constraints = taskConstraintsEn(item).filter((en) => !String(item.questionEn || '').includes(en));
  if (constraints.length) item.questionEn = [item.questionEn, ...constraints].filter(Boolean).join(' ');
}
// The English line says what the sentence means. A grammar note that the German task does not give
// („nominative subject“, „mein must be inflected to meinen“) hands the solution to whoever reads
// English; the word list and „Start with“ already stand in the German task (24 December 2026).
const GRAMMAR_NOTE = /\s*\((?:subject: (?:er|wir)|[^()]*(?:nominative|accusative|dative|inversion|inflect|W-word|-first|direct object|\bmodal\b|\b(?:ich|er|wir)-form\b|possessive)[^()]*)\)/giu;
const { _doc: _taskEnDoc, ...taskEn } = corrections.taskEn || {};
const strayTaskEn = Object.keys(taskEn).filter((id) => !items.some((item) => item.id === id));
if (strayTaskEn.length) { console.error(`taskEn names item(s) that the pool does not hold: ${strayTaskEn.join(', ')}`); process.exit(1); }
for (const item of items) {
  if (taskEn[item.id]) item.questionEn = [taskEn[item.id], ...taskConstraintsEn({ ...item, questionEn: taskEn[item.id] })].join(' ');
  if (!item.questionEn) continue;
  let en = item.questionEn.replace(GRAMMAR_NOTE, '');
  const list = /\[[^\]]+\]/u.exec(item.questionDe)?.[0];
  if (list && en.includes(list)) en = en.replace(` ${list}`, '');
  if (/Begin with “/u.test(en)) en = en.replace(/\s*Start with (?:'[^']+'|[\p{L} ]+?)\.(?=\s)/u, '');
  item.questionEn = en;
}
// The English line says in English what the item asks; it never repeats the German stem (2026-11-23
// screen walk). A bank item gets its English in <level>.corrections.json, a template item in its template.
const echoes = items.filter(englishEchoesGerman).map((it) => it.id);
if (echoes.length) {
  console.error(`${echoes.length} item(s) whose questionEn repeats the German stem — write their English: ${echoes.join(', ')}`);
  process.exit(1);
}

// An explanation is a sentence, not a sum of forms (quality.js fullSentenceDe). A1.1 only: A1.2's
// explanations are read with their own rebuild.
if (level === 'a1.1') for (const item of items) item.explanationDe = fullSentenceDe(item.explanationDe);

// 2026-10-25 re-evaluation (re-landed 2026-11-19): with every opening named, the phrases between the
// finite verb and the final verb part may still stand in another licensed order (quality.js,
// middleFieldOrders). The key GAINS those readings, never loses one; every order is printed here.
const middleFieldRepaired = [];
for (const item of items) {
  const have = new Set([item.answer, ...(item.accepted || [])]);
  const added = middleFieldAcceptedForms(item).filter((a) => !have.has(a));
  if (!added.length) continue;
  item.accepted = [...new Set([item.answer, ...(item.accepted || []), ...added])];
  middleFieldRepaired.push(`${item.id}: ${added.filter((a) => /[.?]$/.test(a)).join(' | ')}`);
}
if (middleFieldRepaired.length) console.log(`middle field: ${middleFieldRepaired.length} item(s) gained licensed orders:\n  ${middleFieldRepaired.join('\n  ')}`);

// A named opening is a task constraint, also after every expansion above.
// Keep valid middle-field variants while removing old fronted keys that do
// not perform the authored task. A1.1's source is the takeover scope.
if (level === 'a1.1') for (const item of items) {
  if (item.type !== 'sentence_building') continue;
  const opening = item.questionDe?.match(/Beginnen Sie mit „([^“]+)“/u)?.[1];
  if (!opening) continue;
  if (!opensWith(item.answer, opening)) throw Error(item.id + ': model does not keep the required opening');
  item.accepted = (item.accepted || [item.answer]).filter(answer => opensWith(answer, opening));
}
// A noun such as „Schlüssel" or „Kissen" looks the same in the plural, so a task that names only the kind of article is
// solved by the plural too: „Ich brauche die Schlüssel." (24 December 2026). „Nachbarn" is singular and plural after „ohne".
// Not where the noun is the subject of the printed singular verb: „Die Schlüssel ist gelb" is no German.
// This comes after the Lektion stamp: the key still says what the course teaches, so no exercise moves to another Lektion.
const SAME_IN_PLURAL = /___ (?:Kugelschreiber|Schlüssel|Computer|Kissen|Spiegel|Nachbarn)\b/u;
for (const item of items) {
  const q = String(item.questionDe || ''); const more = [];
  if (item.type === 'fill_blank' && SAME_IN_PLURAL.test(q) && !/Singular/u.test(q) && !/(?:^|[:.!?] )___|\bist ___/u.test(q)) {
    const plural = /\(bestimmter Artikel\)/u.test(q) ? 'die' : /\(Verneinung\)/u.test(q) ? 'keine' : null;
    const [, before, after] = /(?:^|: )([^:]*)___([^()]*)/u.exec(q) || [];
    if (plural && after !== undefined) more.push(/^Schreiben Sie den ganzen Satz/u.test(q) ? `${before}${plural}${after}`.trim() : plural);
  }
  if (more.length) { item.accepted = [...new Set([item.answer, ...(item.accepted || []), ...more])]; console.log(`also right: ${item.id}: ${more.join(' | ')}`); }
}
const out = { level, builtFrom: cache.dumpedAt, count: items.length, items };
// DaF review #3 (A1.2) BLOCKER 2: the checkpoint's dictation and read-aloud pickers read this map, so
// no checkpoint makes the learner type or say a dialogue line built on grammar taught later.
const lineHorizon = lineHorizons(level);
if (lineHorizon) {
  out.lineHorizon = lineHorizon;
  out.wordHorizon = Object.fromEntries(lexSpec.curriculum.lektionen.flatMap(l =>
    l.wortfeld.map(w => [w.de, horizonOf({ answer: w.de })])));
}
const target = new URL(`../src/data/lessonPools/${level.replace('.', '')}.json`, import.meta.url);
writeFileSync(target, JSON.stringify(out, null, 1) + '\n');

// ── what got dropped, and what the topics look like afterwards ───────────────
const byReason = Object.entries(counts).filter(([, n]) => n > 0);
console.log(`${level}: ${raw.length} in cache → ${keptTaught.length} kept (${untaughtDropped.length} more dropped as untaught-lexis)` +
  ` + ${supplement.length} generated + ${extra.length} hand-authored = ${items.length}`);
console.log(`excluded ${excluded.length}:`);
for (const reason of REASONS) {
  const n = counts[reason] || 0;
  if (!n) continue;
  console.log(`  ${String(n).padStart(3)}  ${reason}`);
  // The drop list is the point of the filter, so it is readable: a rule that
  // throws away a good item has to be visible in this output, not in a count.
  for (const ex of excluded.filter((e) => e.reason === reason)) {
    console.log(`       ${ex.id.slice(0, 8)} ${ex.topic} · ${String(ex.questionDe || '').replace(/\s+/g, ' ').slice(0, 64)} → ${ex.answer}`);
  }
}
if (!byReason.length) console.log('  (nothing)');
console.log(`repaired verb cues (REVIEW #3 BLOCKER 1): ${repaired.length}`);
for (const r of repaired) console.log(`       ${r.id.slice(0, 8)} ${r.topic} · ${r.after}`);
const stillFailing = excluded.filter((e) => e.reason === 'verb-cue-only-in-gloss');
if (stillFailing.length) console.log(`  still verb-cue-only after the repair: ${stillFailing.length}`);
console.log(`repaired article cues (REVIEW #4 BLOCKER 2 · #5 BLOCKER 1): ${articleRepaired.length}` +
  ` (bestimmt ${articleRepaired.filter((r) => r.kind === 'definite').length}` +
  ` · unbestimmt ${articleRepaired.filter((r) => r.kind === 'indefinite').length}` +
  ` · davon Satzbau ${articleRepaired.filter((r) => r.shape === 'sentence').length})`);
for (const r of articleRepaired) console.log(`       ${String(r.id).slice(0, 8)} ${r.topic} · ${r.after}`);
const stillArticle = excluded.filter((e) => e.reason === REASON.ARTICLE_CUE_ONLY_IN_GLOSS);
if (stillArticle.length) console.log(`  still article-cue-only after the repair: ${stillArticle.length}`);
console.log(`Buchstabiert → Lesen Sie die Buchstaben (REVIEW #4 MAJOR): ${buchstabiertRewrites.length}`);
console.log(`register normalisations (Sie-Form): ${normalised.length}`);
for (const r of normalised) console.log(`       ${String(r.id).slice(0, 8)} · ${r.after}`);
if (acceptedApplied.length) console.log(`widened accepted on ${acceptedApplied.length}: ${acceptedApplied.map((i) => i.slice(0, 8)).join(', ')}`);
console.log(`equivalent-verb widenings (REVIEW #4 MAJOR): ${verbWidened.length}`);
for (const r of verbWidened) console.log(`       ${r.id} + ${r.added.join(', ')}`);
console.log(`ambiguous corrections repaired (REVIEW #6 BLOCKER 2): ${ambiguousRepaired.length}` +
  ` · not computable, dropped: ${ambiguousUnrepairable.length}`);
for (const r of ambiguousRepaired) console.log(`       ${r.id} + ${r.added.join(', ')}`);
for (const r of ambiguousUnrepairable) console.log(`       DROPPED ${r.id} · ${r.answer}`);
console.log(`determiner cues injected (determiner-cue-missing · REVIEW #14 MAJOR 2): ${determinerCued.length}`);
for (const r of determinerCued.slice(0, 5)) {
  console.log(`       ${String(r.id).slice(0, 8)} ${r.topic} · ${r.kind} · ${r.after.replace(/\s+/g, ' ')}`);
}
if (determinerCued.length > 5) console.log(`       … and ${determinerCued.length - 5} more`);
console.log(`opening cues injected (object / modal adverb could open · Codex review 2026-10-07): ${openingCued.length}`);
for (const r of openingCued) console.log(`       ${String(r.id).slice(0, 16)} ${r.questionDe}`);
console.log(`fronted word orders accepted (REVIEW #12 BLOCKER 1 · #13 BLOCKER 1): ${frontingRepaired.length}`);
for (const r of frontingRepaired) console.log(`       ${String(r.id).slice(0, 16)} ${r.topic} · ${r.answer} + ${r.added.filter((x) => /[.!]$/.test(x)).join(' · ')}`);
console.log(`polite-form caseSensitive (REVIEW #6 BLOCKER 1): ${caseDerived.length} derived` +
  ` + ${caseHandFlagged.length} hand-flagged (of them ${caseOverridden.length} by id here)`);
for (const r of caseDerived) console.log(`       ${r.id} ${r.topic} → ${r.answer}`);
console.log(`equivalent-time widenings (REVIEW #4 MAJOR): ${timeWidened.length}`);
for (const r of timeWidened) console.log(`       ${r.id} + ${r.added}`);
const staleAccepted = Object.keys(ACCEPTED_EXTRAS).filter((id) => !acceptedApplied.includes(id));
if (staleAccepted.length) console.log(`ACCEPTED_EXTRAS ids no longer in the pool: ${staleAccepted.join(', ')}`);
const perTopic = new Map();
for (const it of items) perTopic.set(it.topic, (perTopic.get(it.topic) || 0) + 1);

// ── the untaught-lexis drops, and what they cost each topic ──────────────────
console.log(`untaught-lexis (REVIEW #6 MAJOR 4): ${untaughtDropped.length} legacy item(s) dropped`);
const droppedByTopic = new Map();
for (const d of untaughtDropped) {
  droppedByTopic.set(d.topic, (droppedByTopic.get(d.topic) || 0) + 1);
  console.log(`       ${String(d.id).slice(0, 8)} ${d.topic} · ${String(d.questionDe || '').replace(/\s+/g, ' ').slice(0, 56)}` +
    `  ← ${d.tokens.join(', ')}`);
}
if (droppedByTopic.size) {
  console.log('  per topic:');
  for (const [topic, n] of [...droppedByTopic].sort()) console.log(`    ${String(n).padStart(3)}  ${topic}`);
}
// THE FLOOR IS A REPORT, NOT A VETO. `tests/lesson-pool-rules.test.mjs` wants at least seven usable
// items per drawn topic — seven is one Lektion's practice set. A topic that falls under it after
// this gate is NOT silently rescued by keeping an item whose words the course never teaches: the
// hand-written extras carry those Lektionen, and the remedy is an extras round, so the build names
// the topic and the count and lets the test fail honestly.
const THIN_TOPIC_FLOOR = 7;
const thin = [...perTopic].filter(([, n]) => n < THIN_TOPIC_FLOOR).sort();
if (thin.length) {
  console.log(`⚠ ${thin.length} topic(s) below the ${THIN_TOPIC_FLOOR}-item floor after the untaught-lexis drop` +
    ' — hand-written extras needed:');
  for (const [topic, n] of thin) console.log(`    ${String(n).padStart(3)}  ${topic} (was ${n + (droppedByTopic.get(topic) || 0)})`);
}

console.log('minLektion distribution (earliest Lektion an item may be served in):');
for (const [key, n] of [...minLektionHist].sort((a, b) => (a[0] === 'null') - (b[0] === 'null') || a[0] - b[0])) {
  console.log(`  ${String(n).padStart(3)}  ${key === 'null' ? 'null (never fully taught — the draw will not serve it)' : `L${key}`}`);
}

console.log('items per topic:');
for (const [topic, n] of [...perTopic].sort()) console.log(`  ${String(n).padStart(3)}  ${topic}`);
console.log(`→ ${target.pathname}`);

// The checker's list of course words (src/data/courseWords.js) is read from both pools and both
// courses, so every pool build refreshes it; tests/checker-real-words.test.mjs fails when it is stale.
{
  const { courseWords, render } = await import('./build-course-words.mjs');
  const words = courseWords();
  writeFileSync(new URL('../src/data/courseWords.js', import.meta.url), render(words));
  console.log(`→ src/data/courseWords.js (${words.length} course words for the checker)`);
}
