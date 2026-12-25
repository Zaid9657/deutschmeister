// A1.1 — 12 situational Lektionen (docs/course-factory/a11-rebuild/CONTRACT.md,
// docs/course-standard-2026-09-12.md §2). The unit is the situation; the grammar is one step
// inside it. This module is the single source: the lesson player, the checkpoint builder and the
// public syllabus page all derive from it — never retype a word list or a can-do line elsewhere.
//
// PROVENANCE. Kann-Beschreibungen follow the Goethe-Zertifikat A1 (Start Deutsch 1)
// Prüfungsziele/Testbeschreibung; the Handlungsfelder follow the BAMF Rahmencurriculum; the
// Wortfeld is drawn from the live `words` table (`wordId` = words.id, so the player can fetch
// audio — `fetchWordsByIds` looks a word up by id and never filters by level). A1.1 rows where the
// table has them; where it only carries the same word one level up (kaufen, kosten, Zug, Musik,
// Bahnhof, die Monate …) the id of that row is used, because a learner with audio beats a learner
// without. Entries with `wordId: null` are the words the table does not carry at all (at most 5 per
// Lektion) — seed them into `words` and fill the id in; `heißen`, `das Frühstück`, `mitkommen`,
// `das Fest` and `der Gast` are the ones that matter most.
//
// ORDER OF THE 12 GRAMMAR TOPICS (`primarySlug`, one per Lektion, and why this order):
//   1 alphabet-pronunciation  — you must be able to say and spell a name before anything else.
//   2 verb-sein               — the first verb every course teaches; identity, origin, profession.
//   3 personal-pronouns       — needed to talk ABOUT the people introduced in 1–2.
//   4 nouns-gender            — the first noun lesson: a noun without its gender is unusable later.
//   5 definite-articles       — der/die/das applied to the objects around the learner.
//   6 indefinite-articles     — ein/eine only makes sense once der/die/das is known (and kein).
//   7 present-tense-regular   — the first full conjugation, once pronouns (3) are secure.
//   8 time-and-dates          — um/am needs the present tense (7) to build a day around.
//   9 verb-haben              — the second irregular verb, contrasted with sein (2).
//  10 yes-no-questions        — inversion needs a verb inventory (2, 7, 9) to invert.
//  11 separable-verbs-intro   — the Satzklammer presupposes the plain verb-second sentence (7).
//  12 possessive-articles     — mein/dein reuses the article endings from 5–6 and closes the level.
// First half: alphabet, sein, pronouns, the three article lessons. Second half: present tense,
// time, haben, yes/no questions, separable verbs, possessives — exactly what the standard asks for.
//
// TWO THINGS THIS ORDER CANNOT CARRY, AND WHERE THEY ARE TAUGHT INSTEAD (DaF review 2026-09-12):
//   *haben* is needed long before its own Lektion (9): „Hast du Zeit?“ in 8, „Hat der Zug
//   Verspätung?“ in 10. Pulling verb-haben forward would break the one-primary-slug-per-Lektion
//   order that scripts/validate-curriculum.mjs pins (PRIMARY_ORDER), so L8's notice teaches
//   „Ich habe … / Hast du …?“ as a fixed chunk and points forward to L9.
//   The *Vokalwechsel* (sprechen → spricht, fahren → fährt) has no slug of its own, but the
//   dialogues use it from L3 on: L3's notice flags it for sprechen, L7's notice states the rule.
//
// HOURS. Engine time = 12 Lektionen × 15 min + 4 checkpoints × 12 min + 12 × 10 min spaced review
// = 180 + 48 + 120 = 348 min ≈ 5.8 h. Linked work (the listening dialogue, the reading text, the
// speaking mission, the Wortfeld with audio and the writing task around each Lektion) is budgeted
// at 4 h per Lektion = 48 h. 5.8 + 48 ≈ 54 h → `hoursTotal: 54` (the validator derives this number
// from the minutes, so it is not free to set); inside the standard's 50–60 h.
// READ THE 54 HONESTLY (DaF review 2026-09-12 §4): only the 5.8 h are guided lesson time that
// exists as content. The 48 h are a budget for surrounding practice, and that material is not
// complete — five Lektionen have no linked listening exercise (the level only carries six), three
// no reading text, four no speaking mission, L2 neither. So a buyer-facing page must show
// „5,8 h geführte Lektionszeit + Übungsmaterial“ separately and must NOT advertise „54 Stunden
// Kurs“ as content (`src/data/marketing.js`: measure before you claim).
//
// NATIONALITY HAS TWO SHAPES AND THE COURSE MUST NOT MIX THEM (round 17, DaF review #16,
// BLOCKER). In a form field a nationality is an ADJECTIVE („Staatsangehörigkeit: marokkanisch“);
// in a sentence about a person it is a NOUN („Ich bin Marokkanerin.“, „Er ist Marokkaner.“).
// Predicative „Ich bin marokkanisch.“ is not German — `deutsch` is the one exception, and it is
// an exception. A STAATSANGEHÖRIGKEIT IS AN ADJECTIVE ON THE FORM AND A NOUN IN THE SENTENCE:
// WHOEVER TURNS THE FORM VALUE INTO A SENTENCE TEACHES A MISTAKE THE LEARNER KEEPS FOR YEARS.
// RULE 24 in scripts/validate-curriculum.mjs enforces it as a form, over every production surface
// of the level, at a hard 0.
//
// REGISTER. du between learners (Ana, Tim, Lena), Sie with staff, colleagues and neighbours (Frau Kaya,
// Frau Ramos, Herr Weber, Herr Schmidt, Paul). No outcome promises and no exam fees anywhere in this file.

/**
 * The learners' roles. A scored read-aloud line is always one of theirs: the learner speaks their own
 * part and hears and types the staff's (dictation). L1, L2, L4, L9 and L10 used to score the
 * receptionist's, clerk's, seller's, waiter's and station staff's lines (Codex review, 2026-10-09).
 * tests/course-value.test.mjs holds every Lektion to it.
 */
import { HOEREN_A11 } from './a11.hoeren.js';
import { LESEN_A11 } from './a11.lesen.js';
import { A11_MORE_ANSWERS } from './a11.answers.js';
import { A11_OPTIONS_DE } from './a11.optionsDe.js';

export const LEARNER_CAST = ['Ana', 'Tim', 'Lena'];

/**
 * The closed list of words a dialogue line may use WITHOUT the word being in this or an earlier
 * Lektion's Wortfeld: articles and determiners, pronouns, the forms of sein/haben, ja/nein/
 * bitte/danke, question words, the numbers 0–100, prepositions and their contractions, the
 * small conjunctions and particles, and the two bare greetings. Everything else a learner hears
 * in a dialogue has been taught first — `scripts/validate-curriculum.mjs` checks it by tokenising.
 */
export const FUNCTION_WORDS = [
  // Artikel und Determinative
  'der', 'die', 'das', 'den', 'dem', 'des', 'ein', 'eine', 'einen', 'einem', 'einer', 'eines',
  'kein', 'keine', 'keinen', 'keinem', 'keiner', 'mein', 'meine', 'meinen', 'meinem', 'meiner',
  'dein', 'deine', 'deinen', 'deinem', 'deiner', 'sein', 'seine', 'seinen', 'seinem', 'seiner',
  'ihr', 'ihre', 'ihren', 'ihrem', 'ihrer', 'unser', 'unsere', 'unseren', 'euer', 'eure',
  // Pronomen
  'ich', 'du', 'er', 'sie', 'es', 'wir', 'man', 'mich', 'dich', 'ihn', 'uns', 'euch',
  'mir', 'dir', 'ihm', 'ihnen', 'wen', 'wem',
  // sein und haben
  'bin', 'bist', 'ist', 'sind', 'seid', 'habe', 'hast', 'hat', 'haben', 'habt',
  // Ja, nein und die kleinen Wörter
  'ja', 'nein', 'bitte', 'danke', 'doch', 'und', 'oder', 'aber', 'auch', 'nicht', 'noch',
  'schon', 'sehr', 'nur', 'dann', 'hier', 'da', 'so', 'gern',
  // Fragewörter
  'wer', 'was', 'wo', 'wann', 'warum', 'wie', 'wohin', 'woher', 'welche', 'welcher', 'welches',
  // Zahlen 0–100
  'null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn',
  'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn',
  'neunzehn', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig',
  'neunzig', 'hundert',
  // Präpositionen und Verschmelzungen
  'in', 'an', 'auf', 'aus', 'bei', 'mit', 'nach', 'von', 'zu', 'für', 'um', 'über', 'unter',
  'vor', 'seit', 'ohne', 'bis', 'gegen', 'neben', 'zwischen', 'im', 'am', 'zum', 'zur', 'beim',
  'ins', 'ans', 'vom',
  // Begrüßung
  'hallo', 'tschüss',
];

/**
 * Proper nouns and titles that may appear in a dialogue line (people, places, forms of address).
 *
 * THIS LIST IS COUPLED TO A1.2, AND THE PAUSE DOES NOT KNOW IT (DaF review #18, Minor 22). A1.2's
 * `DIALOG_NAMES` is `[...DIALOG_NAMES_A11, 'Fischer']` (`a12.js`) — by design for the CAST (Ana,
 * Tim, Lena … recur, and RULE 14 holds their facts across both levels through `PERSONAS_A12`
 * spreading `PERSONAS_A11`), but the coupling carries every name this level adds for its own
 * reasons into A1.2's name set too. Measured in round 18: `Marokko` and `Ali` entered here for L2,
 * and A1.2's RULE 11b ratchet moved 14 → 13 without an A1.2 file being touched, because a token
 * that is a name is not an untaught word. Decoupling means splitting this list into the shared cast
 * and a level-local remainder and having `a12.js` import only the cast — and `a12.js` is a PAUSED
 * draft by owner decision (2026-09-13) that no round may edit. So the coupling stays, written down
 * here and at the `LEVELS` registry of `scripts/validate-curriculum.mjs`: an addition to this list
 * is an addition to A1.2's name set, and whoever re-measures A1.2's ratchets after one must say so.
 * `tests/curricula.test.mjs` pins the direction of the coupling (A1.2 ⊇ A1.1), so the day it is
 * broken the note is removed with the test, not silently outlived.
 */
export const DIALOG_NAMES = [
  'Ana', 'Tim', 'Lena', 'Paul', 'Herr', 'Frau', 'Weber', 'Kaya', 'Ramos', 'Wolf', 'Schmidt', 'Berg',
  'Chakiri', 'Brandt', 'Berger', 'Bremen', 'Thomas',
  // `Ali` is the masculine counterpart of Ana in the L2 notice („Ali ist Marokkaner.“), on the
  // `verb-sein` card and in `extra-a11-l02-16` (round 18, DaF review #17, MAJOR 2): the nationality
  // noun has two forms, the course lists Student/Studentin as a pair, and until round 18 it taught
  // only the feminine one. A name is not lexis; he has no row in PERSONAS_A11, so no fact about him
  // can be contradicted — he exists to carry the masculine form and nothing else.
  'Ali',
  // Place names a dialogue line or a practice item may use. A city is a proper noun, not lexis the
  // course has to teach first — but it must be listed here, or RULE 11 reports it as an untaught
  // word (DaF review #4, „wortfeldCoverage()/itemLexis()“).
  'Berlin', 'Köln', 'Deutschland', 'Österreich', 'Italien', 'Polen', 'Spanien',
  // `Marokko` is Ana's country (PERSONAS_A11) and, since round 18, a line of the L2 dialogue
  // („Ich komme aus Marokko und wohne in Bremen.“). RULE 5 licenses a dialogue token from the
  // Wortfeld, the function words and THIS list only — the notice does not count there — and a
  // country name is a proper noun like Italien or Polen two entries up, not lexis to teach.
  'Marokko',
  // The people of the checkpoint reading bank (a11.lesen.js), who are not the cast of either course: a cast name
  // names only the cast (the independent score, 2026-11-20; scripts/a11-lesen-check.mjs guards it).
  'Mia', 'Jonas', 'Sara', 'Ben', 'Novak', 'Becker', 'Meyer', 'Krause', 'Lorenz', 'Seidel', 'Vogt', 'Krüger',
];

// The taught words that answer a final check's own-answer gap (finalCheck.js `slotWords`, 2026-11-19):
// a gap word the course teaches must be one of these, and a word the course never teaches is the
// learner's own (Syrien, Krankenpfleger, Kurdisch). So „Ich bin müde" is no job and „Sie spricht Brot"
// no language, while every real job, place and language a learner brings still counts.
// `Essen` is a city as well as a verb this course teaches (blind corpus, 2026-11-19: „Ich wohne in Essen").
// `Schweiz` is taught in Lektion 10 („in der Schweiz", with its article).
const CHECK_PLACES = ['Bremen', 'Berlin', 'Köln', 'Deutschland', 'Österreich', 'Schweiz', 'Italien', 'Polen', 'Spanien', 'Marokko', 'Essen'];
const CHECK_JOBS = ['Student', 'Studentin', 'Lehrer', 'Lehrerin', 'Ingenieur', 'Ingenieurin', 'Verkäufer', 'Verkäuferin', 'Arzt', 'Kellner', 'Fahrer', 'Fahrerin', 'Chef', 'Chefin'];
const CHECK_LANGUAGES = ['Deutsch', 'Englisch', 'Arabisch'];
const CHECK_COLORS = ['rot', 'blau', 'grün', 'gelb', 'schwarz', 'weiß', 'braun'];
const CHECK_HOBBIES = ['Sport', 'Musik', 'Fußball', 'Kino', 'Lesen', 'Kochen', 'Schwimmen', 'Tanzen'];

export const CURRICULUM_A11 = {
  level: 'a1.1',
  // An item of practice stands in one Lektion only (buildLesson.js).
  oneLektionItems: true,
  code: 'A1.1',
  examKey: 'goethe_a1',
  examName: 'Start Deutsch 1',
  testSlug: 'abschlusstest-a1-1',
  provenance: {
    canDo: 'Goethe-Zertifikat A1 Start Deutsch 1 — Prüfungsziele, Testbeschreibung (Goethe-Institut/telc, 2016 ed.)',
    // The Kursraum lexis of L5 (Lineal, Schere, Tafel, Kugelschreiber) is outside the Wortliste
    // and stays, because SD1 Sprechen Teil 2 asks about the room the learner sits in (DaF review #2, L5).
    wortliste: 'Goethe-Zertifikat A1 Wortliste (≈650 units) plus Kursraum-Lexik',
    themen: 'BAMF Rahmencurriculum Integrationskurs (Handlungsfelder)',
  },
  hoursTotal: 54,
  lektionen: [
    {
      nr: 1,
      id: 'a1.1-l01',
      slug: 'hallo-ich-bin',
      flow: 'guided',
      guided: {
        // The otter's line on the first screen. Written by Codex (2026-11-17); the founder judges it by playing.
        opening: {
          en: 'Welcome to your first conversation in German. Take your time.',
          de: 'Willkommen zu Ihrem ersten Gespräch auf Deutsch. Nehmen Sie sich Zeit.',
        },
        read: {
          titleDe: 'Willkommen!', titleEn: 'Welcome!',
          instructionDe: 'Lesen Sie die Karte. Tippen Sie auf ein Wort für seine Bedeutung.',
          instructionEn: 'Read the card. Tap a word for its meaning.',
          // The closed series this Lektion's check spells (independent score of c6918f2d): shown with its names and heard before it is tested.
          series: {
            titleDe: 'Das Alphabet', titleEn: 'The alphabet',
            noteDe: 'So heißen die Buchstaben. Beim Buchstabieren sagt man diese Namen.', noteEn: 'These are the names of the letters. You say them when you spell a word. P and B sound different: P is hard, B is soft.',
            items: [{ label: 'A a', de: 'A' }, { label: 'B b', de: 'B' }, { label: 'C c', de: 'C' }, { label: 'D d', de: 'D' }, { label: 'E e', de: 'E' }, { label: 'F f', de: 'F' }, { label: 'G g', de: 'G' }, { label: 'H h', de: 'H' }, { label: 'I i', de: 'I' }, { label: 'J j', de: 'J' }, { label: 'K k', de: 'K' }, { label: 'L l', de: 'L' }, { label: 'M m', de: 'M' }, { label: 'N n', de: 'N' }, { label: 'O o', de: 'O' }, { label: 'P p', de: 'P' }, { label: 'Q q', de: 'Q' }, { label: 'R r', de: 'R' }, { label: 'S s', de: 'S' }, { label: 'T t', de: 'T' }, { label: 'U u', de: 'U' }, { label: 'V v', de: 'V' }, { label: 'W w', de: 'W' }, { label: 'X x', de: 'X' }, { label: 'Y y', de: 'Y' }, { label: 'Z z', de: 'Z' }, { label: 'Ä ä', de: 'Ä' }, { label: 'Ö ö', de: 'Ö' }, { label: 'Ü ü', de: 'Ü' }, { label: 'ß', de: 'ß' }],
          },
          // A welcome card at reception: greetings for the day and useful phrases.
          text: 'Hallo und willkommen!\nGuten Morgen! Guten Tag! Guten Abend! Gute Nacht!\nTschüss! Bis morgen!\n„Guten Tag“ ist ein Gruß.\nIch heiße Ana. – Freut mich!\nEntschuldigung, wie heißen Sie?\nWie geht es dir? – Mir geht es gut, danke.\nBuchstabieren Sie bitte Ana: A-N-A. A ist ein Buchstabe.',
          questions: [
            {
              promptDe: 'Was ist „Guten Tag“? Wählen Sie die Bedeutung.',
              promptEn: 'What is “Guten Tag”? Choose the meaning.',
              options: ['A greeting.', 'A letter.', 'A name.'], answer: 'A greeting.',
              explanationDe: 'Auf der Karte steht: „Guten Tag“ ist ein Gruß.',
              explanationEn: 'The card says that “Guten Tag” is a greeting.',
            },
            {
              promptDe: 'Was ist A? Wählen Sie die Bedeutung.',
              promptEn: 'What is A? Choose the meaning.',
              options: ['A farewell.', 'A letter.', 'A greeting.'], answer: 'A letter.',
              explanationDe: 'Auf der Karte steht: A ist ein Buchstabe.',
              explanationEn: 'The card says that A is a letter.',
            },
          ],
        },
        // Half-open boundaries: every original line appears once, in order.
        chunks: [
          {
            from: 0, to: 2, meaningLines: '7908ff78',
            meaning: {
              promptDe: 'Was sagt Ana? Wählen Sie die Bedeutung.',
              promptEn: 'What does Ana say? Choose the meaning.',
              options: ['She greets Frau Kaya and gives her name.', 'She asks for a room.', 'She says goodbye.'],
              answer: 'She greets Frau Kaya and gives her name.',
            },
            say: { line: 1, ownName: 'full' },
          },
          {
            from: 2, to: 5, meaningLines: '479ff946',
            meaning: {
              promptDe: 'Was möchte Frau Kaya? Wählen Sie die Bedeutung.',
              promptEn: 'What does Frau Kaya want? Choose the meaning.',
              options: ['She wants to know where Ana lives.', 'She asks Ana to spell her name.', 'She asks how Ana feels.'],
              answer: 'She asks Ana to spell her name.',
            },
            say: { line: 3, ownName: 'surname' },
          },
          {
            from: 5, to: 8, meaningLines: '76c1dc1b',
            meaning: {
              promptDe: 'Wie geht es Ana? Wählen Sie die Bedeutung.',
              promptEn: 'How does Ana feel? Choose the meaning.',
              options: ['She is tired.', 'She is leaving tomorrow.', 'She is fine and says thank you.'],
              answer: 'She is fine and says thank you.',
            },
            say: { line: 7 },
          },
          {
            from: 8, to: 10, meaningLines: 'f9f391a2',
            meaning: {
              promptDe: 'Was sagt Ana zum Abschied? Wählen Sie die Bedeutung.',
              promptEn: 'What does Ana say as she leaves? Choose the meaning.',
              options: ['Goodbye!', 'Good morning!', 'Nice to meet you.'],
              answer: 'Goodbye!',
            },
            say: { line: 9 },
          },
        ],
        // The final check (2026-11-18): the same reception, now as the learner themself. One or more
        // turns per can-do (`canDo` is its index in `canDo` below); spoken, or typed without a
        // microphone or account. `repeat` names the part to go back to when a can-do is not shown.
        // Nothing locks: the founder chose a recommendation over a locked path (2026-11-18).
        // `partner` labels the cues; `open` and `passed` are the otter's lines for this check (Codex,
        // from the founder's words), so each Lektion says what is true of its own check.
        check: {
          // What the check shows, where it proves less than the can-do says (`shownLines`, the can-do honesty
          // test of all twelve checks, 2026-11-22): a heard name written down is no spelling of one’s own.
          shown: [{ de: 'Ich kann jemanden begrüßen und mich verabschieden.', en: 'I can greet someone and say goodbye.' }, null, { de: 'Ich kann einen Namen verstehen und aufschreiben, wenn jemand ihn buchstabiert.', en: 'I can understand and write down a name when someone spells it.' }, { de: 'Ich kann fragen, wie es jemandem geht, und sagen, wie es mir geht.', en: 'I can ask how someone is and say how I am.' }],
          partner: 'Frau Kaya',
          open: {
            en: 'This time, you’ll speak with Frau Kaya using your own name. Take your time.',
            de: 'Diesmal sprechen Sie mit Frau Kaya unter Ihrem eigenen Namen. Nehmen Sie sich Zeit.',
          },
          passed: {
            // Written by Codex (round 4 of the loop, 2026-11-26): „all four skills“ read as reading, writing, listening and speaking.
            en: 'You’ve had a conversation in German and written down a spelled-out name. Well done!',
            de: 'Sie haben ein Gespräch auf Deutsch geführt und einen buchstabierten Namen aufgeschrieben. Gut gemacht!',
          },
          turns: [
            { canDo: 0, cue: { de: 'Guten Tag!', en: 'Good day!' }, taskDe: 'Antworten Sie Frau Kaya.', taskEn: 'Greet her back.', accepted: ['Guten Tag!', 'Guten Tag, Frau Kaya!', 'Hallo!'] },
            { canDo: 1, cue: { de: 'Wie heißen Sie?', en: 'What is your name?' }, taskDe: 'Antworten Sie mit einem Satz.', taskEn: 'Answer with your own name.', ownName: true, accepted: ['Ich heiße', 'Ich bin', 'Mein Name ist'] },
            { canDo: 2, spell: ['Vogel', 'Weigel', 'Jensen'], taskDe: 'Frau Kaya buchstabiert. Schreiben Sie das Wort.', taskEn: 'Frau Kaya spells a guest’s name. Write the name.' },
            { canDo: 3, cue: { de: 'Wie geht es Ihnen?', en: 'How are you?' }, taskDe: 'Antworten Sie.', taskEn: 'Answer her.', accepted: ['Mir geht es gut, danke.', 'Mir geht es gut.', 'Danke, mir geht es gut.', 'Gut, danke.', 'Danke, gut.', 'Sehr gut, danke.', 'Danke, sehr gut.', 'Es geht mir gut.', 'Gut.', 'Mir geht es sehr gut.', 'Mir geht es sehr gut, danke.',
              'Mir geht es nicht gut.', 'Mir geht es nicht so gut.', 'Es geht.', 'Nicht so gut, danke.', 'Nicht so gut.'] },
            { canDo: 3, taskDe: 'Und Frau Kaya? Fragen Sie.', taskEn: 'Now ask her how she is.', accepted: ['Und wie geht es Ihnen?', 'Wie geht es Ihnen?', 'Und Ihnen?', 'Und Sie?'] },
            { canDo: 0, cue: { de: 'Mir geht es gut, danke. Auf Wiedersehen!', en: 'I’m fine, thank you. Goodbye!' }, taskDe: 'Antworten Sie.', taskEn: 'Say goodbye.', accepted: ['Auf Wiedersehen!', 'Auf Wiedersehen, Frau Kaya!', 'Tschüss!', 'Tschüss, Frau Kaya!'] },
          ],
          repeat: [
            { en: 'Part 1: the scene', de: 'Teil 1: die Szene' },
            { en: 'Part 1: the scene', de: 'Teil 1: die Szene' },
            { en: 'Part 2: the alphabet', de: 'Teil 2: das Alphabet' },
            { en: 'Part 1: the scene', de: 'Teil 1: die Szene' },
          ],
        },
      },
      nextHook: {
        de: 'Morgen muss Ana sich im Bürgerbüro anmelden. Kann sie das Formular ausfüllen?',
        en: 'Tomorrow Ana has to register at the public office. Can she fill in the form?',
      },
      title: 'Hallo, ich bin …',
      situation: 'Begrüßung, Vorstellen und das Alphabet',
      handlungsfeld: 'Kontakte knüpfen: sich begrüßen und vorstellen',
      canDo: [
        // The line used to name its own topic in two words the Lektion never uses — `begrüßen` and
        // `verabschieden` occur in no dialogue line, no item and no prompt, so RULE 12 reported it
        // (DaF review #7). It now quotes the two chunks the Lektion actually teaches and that
        // `extra-a11-l01-09`/`-10` make the learner produce.
        'Ich kann jemanden mit „Guten Tag“ begrüßen und mich mit „Auf Wiedersehen“ verabschieden.',
        'Ich kann sagen, wie ich heiße.',
        'Ich kann meinen Namen buchstabieren.',
        // ROUND 17 (DaF review #16, MAJOR 3 / RULE 12, now split at „ und “): the second half said
        // „darauf antworten“, whose only content word is `darauf`. It now quotes the answer chunk the
        // Lektion drills, exactly as the first line of this list already does.
        // The chunk L1 actually drills (round 18, DaF review #17, Minor 16): dialogue line 8 says
        // „Mir geht es gut, danke.“ and the Wortfeld row is „Mir geht es gut“. Round 17 wrote
        // „Danke, gut“ here, which no surface of the Lektion contains — RULE 12 was green only
        // because `danke` and `gut` occur separately. A can-do quotes what the learner rehearsed.
        'Ich kann fragen, wie es jemandem geht, und mit „Mir geht es gut, danke“ antworten.',
      ],
      examTeile: ['Sprechen Teil 1', 'Schreiben Teil 1'],
      grammarSlugs: ['alphabet-pronunciation'],
      primarySlug: 'alphabet-pronunciation',
      minutes: 15,
      wortfeld: [
        { de: 'Hallo', word: 'Hallo', article: null, plural: null, en: 'Hello', wordId: '0b4a5044-cda2-460d-bc9e-4bb4ab18fce7' },
        { de: 'Guten Morgen', word: 'Guten Morgen', article: null, plural: null, en: 'Good morning', wordId: 'e85312e9-0f63-454d-98cf-b1ea207c1a6e' },
        { de: 'Guten Tag', word: 'Guten Tag', article: null, plural: null, en: 'Good day / Good afternoon', wordId: '92c9c069-cc21-451d-a893-b18316e72381' },
        { de: 'Guten Abend', word: 'Guten Abend', article: null, plural: null, en: 'Good evening', wordId: '3b01f942-7e88-4838-82b4-186eb42d9521' },
        { de: 'Gute Nacht', exampleDe: 'Gute Nacht, Ana!', word: 'Gute Nacht', article: null, plural: null, en: 'Good night', wordId: '5f4171f4-0b78-4999-893c-dc4b11886b40' },
        { de: 'Tschüss', word: 'Tschüss', article: null, plural: null, en: 'Bye', wordId: '55ba3391-5b13-486d-ab68-3beb023c70df' },
        { de: 'Auf Wiedersehen', word: 'Auf Wiedersehen', article: null, plural: null, en: 'Goodbye', wordId: 'f1f59c8b-8842-49da-b10a-9e154f6de7e2' },
        { de: 'Bis morgen', word: 'Bis morgen', article: null, plural: null, en: 'See you tomorrow', wordId: '28a1c448-c9c1-4796-aab1-9f417c26df94' },
        { de: 'Danke', word: 'Danke', article: null, plural: null, en: 'Thank you', wordId: 'ec26881d-ea91-41dc-8da4-6efc3dc04222' },
        { de: 'Bitte', word: 'Bitte', article: null, plural: null, en: 'Please / You’re welcome', wordId: '501d7595-03fc-4696-a141-677e345df16d' },
        { de: 'Entschuldigung', exampleDe: 'Entschuldigung, wie heißen Sie?', word: 'Entschuldigung', article: null, plural: null, en: 'Excuse me / Sorry', wordId: '8db3b3da-db54-4372-970e-bff5e8111b5f' },
        { de: 'Freut mich', exampleDe: 'Ich heiße Ana. – Freut mich!', word: 'Freut mich', article: null, plural: null, en: 'Nice to meet you', wordId: '9e09ab43-124d-42df-8b7d-38db7d8692d7' },
        { de: 'Willkommen', word: 'Willkommen', article: null, plural: null, en: 'Welcome', wordId: 'aae696c2-6d27-4aa7-8832-f618e2d160b1' },
        { de: 'Wie geht es dir?', word: 'Wie geht es dir?', article: null, plural: null, en: 'How are you? (informal)', wordId: '41dd2800-884a-440c-91b4-e771ebb03a35' },
        { de: 'Wie geht es Ihnen?', word: 'Wie geht es Ihnen?', article: null, plural: null, en: 'How are you? (formal)', wordId: '079b8258-5044-42cd-85d6-9b51e12b55c7' },
        { de: 'Mir geht es gut', word: 'Mir geht es gut', article: null, plural: null, en: 'I’m fine', wordId: '2b299a38-0052-4469-aaeb-d19292f4679b' },
        { de: 'der Gruß', exampleDe: '„Guten Tag“ ist ein Gruß.', word: 'Gruß', article: 'der', plural: 'Grüße', en: 'greeting', wordId: 'e3b63654-5c07-412f-b209-1ea0ec0d140a' },
        { de: 'heißen', word: 'heißen', article: null, plural: null, en: 'to be called', wordId: '7422ba1e-b9a8-4559-892a-a1104fc980d0' },
        { de: 'buchstabieren', word: 'buchstabieren', article: null, plural: null, en: 'to spell', wordId: 'c32af826-0d23-45a0-8e21-5f5687937153' },
        { de: 'der Buchstabe', word: 'Buchstabe', article: 'der', plural: 'Buchstaben', en: 'letter', wordId: '9d002506-cae1-4a26-8e93-b2c9523c80c1' },
      ],
      dialog: {
        title: 'An der Rezeption',
        setting: 'Ana kommt im Hostel an. Frau Kaya arbeitet an der Rezeption.',

        settingEn: 'Ana arrives at the hostel. Frau Kaya works at the reception.',
        lines: [
          { speaker: 'Frau Kaya', de: 'Guten Tag und willkommen!', en: 'Good day and welcome!' },
          { speaker: 'Ana', de: 'Guten Tag. Ich heiße Ana Chakiri.', en: 'Good day. My name is Ana Chakiri.' },
          { speaker: 'Frau Kaya', de: 'Buchstabieren Sie bitte Chakiri.', en: 'Please spell Chakiri.' },
          { speaker: 'Ana', de: 'C-H-A-K-I-R-I.', en: 'C-H-A-K-I-R-I.' },
          { speaker: 'Frau Kaya', de: 'Danke. Und wie buchstabiert man Ana?', en: 'Thank you. And how do you spell Ana?' },
          { speaker: 'Ana', de: 'A-N-A.', en: 'A-N-A.' },
          { speaker: 'Frau Kaya', de: 'Gut. Wie geht es Ihnen?', en: 'Good. How are you?' },
          // 2026-11-17 (Codex, tone): Ana asks back and both leave with the farewell the can-do names,
          // so the learner says the question and „Auf Wiedersehen“ aloud. Tschüss/Bis morgen stay Wortfeld.
          { speaker: 'Ana', de: 'Mir geht es gut, danke. Und wie geht es Ihnen?', en: 'I’m fine, thank you. And how are you?' },
          { speaker: 'Frau Kaya', de: 'Mir geht es gut, danke. Auf Wiedersehen, Frau Chakiri.', en: 'I’m fine, thank you. Goodbye, Ms Chakiri.' },
          { speaker: 'Ana', de: 'Auf Wiedersehen!', en: 'Goodbye!' },
        ],
      },
      pretest: {
        promptDe: 'Wie heißen Sie? Antworten Sie mit einem Satz.',
        promptEn: 'Say your name in one sentence.',
        model: 'Ich heiße Ana.',
        accepted: ['Ich heiße', 'Ich bin', 'Mein Name ist', 'Hallo', 'Guten Tag'],
        // The very first encounter: an A0 beginner has nothing to retrieve yet, so L1 shows and plays
        // the model first, the learner writes it with their own name, then once more unaided (Codex
        // learner-value review, 2026-10-09). Every later Lektion keeps the retrieval-first pretest.
        modelFirst: { openings: ['Ich heiße', 'Ich bin', 'Mein Name ist'] },
      },
      notice: {
        title: 'Das Alphabet: buchstabieren',
        bodyDe: 'Beim Buchstabieren sagt man jeden Buchstaben einzeln. Drei Paare sind schwer: **E** [eː] und **I** [iː], **G** [geː] und **J** (Jot), **V** (Vau) und **W** (We). Der Name ist nicht der Laut: V klingt in *Vater* wie F, in *Vase* wie W. **Y** heißt Ypsilon, **Z** heißt Zett, **ß** heißt Eszett oder scharfes S. Fragen Sie: **Wie buchstabiert man das?**',
        bodyEn: 'You spell a word letter by letter, saying each German letter name. Easy to mix up: **E** [eː] and **I** [iː]; **G** [geː] and **J** (**Jot**); **V** (**Vau**) and **W** (**We**). A letter’s name is not its sound: in *Vater* (father) V sounds like F, in *Vase* (vase) like the German W. **Y** is **Ypsilon**, **Z** is **Zett**, **ß** is **Eszett** or scharfes S. To ask how a word is written: **Wie buchstabiert man das?**',
        // Arabic help: Codex's Modern Standard Arabic from bodyEn, re-derived 2026-11-19 after the marking fixes rewrote the English, checked by a blind back-translation.
        bodyAr: 'لتهجئة كلمة، انطق أسماء حروفها الألمانية حرفًا حرفًا. يسهل الخلط بين E [eː] وI [iː]؛ وبين G [geː] وJ (Jot)؛ وبين V (Vau) وW (We). اسم الحرف يختلف عن صوته: في كلمة Vater يُنطق V مثل F، وفي كلمة Vase مثل W الألمانية. اسم Y هو Ypsilon، وZ هو Zett، وß هو Eszett أو scharfes S. للسؤال عن كيفية كتابة كلمة، يمكنك أن تقول: Wie buchstabiert man das?',
        examples: ['Buchstabieren Sie bitte Chakiri.', 'Danke. Und wie buchstabiert man Ana?'],
        ruleSlug: 'alphabet-pronunciation',
      },
      phonetik: { focus: 'Wortakzent auf der ersten Silbe', focusEn: 'Word stress on the first syllable', items: ['HAL-lo', 'DAN-ke', 'A-na'] },
      // Not line 1: from the audio alone nobody can tell Ana from Anna or Chakiri from
      // Tschakiri — a dictation tests the ear, not the spelling of a name (2026-10 review).
      hoeren: { kind: 'dictation', lines: [0, 6] },
      sprechen: {
        readAloud: [7, 9],
        open: {
          teil: 'Sprechen Teil 1',
          promptDe: 'Stellen Sie sich vor: Name und Vorname. Buchstabieren Sie Ihren Namen.',
          promptEn: 'Introduce yourself: first name and surname. Then spell your name.',
          hintWords: ['heißen', 'buchstabieren', 'Guten Tag'],
          // Sie — Sprechen Teil 1 vor Prüfenden und fremden Mitkandidaten.
          anrede: 'Sie',
          missionOrder: 1,
        },
      },
      schreiben: {
        kind: 'formular',
        taskKey: 'a11-l01',
        // SD1 Schreiben Teil 1 is a TRANSFER task: the learner reads a short text about a person and
        // copies that person's data into the form. The six course Formulare had no source text, so
        // evaluate-writing.mjs had no correctness criterion. The bank carries the text (review #2, L1).
        taskDe: 'Ana Chakiri kommt aus Marokko. Sie spricht Arabisch. Füllen Sie das Anmeldeformular im Hostel für Ana aus.',
        taskEn: 'Ana Chakiri comes from Morocco. She speaks Arabic. Fill in the hostel registration form for Ana (surname, first name, country, language, signature).',
        fields: ['Familienname', 'Vorname', 'Land', 'Sprache', 'Unterschrift'],
        minWords: 5,
        maxWords: 40,
        sample: 'Familienname: Chakiri / Vorname: Ana / Land: Marokko / Sprache: Arabisch / Unterschrift: A. Chakiri',
      },
      links: { listeningExercise: 6, readingOrder: 1 },
      practiceRule: { topics: ['alphabet-pronunciation'], typedMin: 3 },
    },
    {
      nr: 2,
      id: 'a1.1-l02',
      slug: 'ich-bin-studentin',
      flow: 'guided',
      guided: {
        read: {
          titleDe: 'Das Formular vom Amt',
          titleEn: 'The form from the public office',
          instructionDe: 'Lesen Sie das Blatt vom Amt. Tippen Sie auf ein Wort für seine Bedeutung.',
          instructionEn: 'Read the sheet from the public office. Tap a word for its meaning.',
          // The closed series this Lektion's check dictates (independent score, 2026-11-25): shown and heard before it is tested.
          series: {
            titleDe: 'Die Zahlen von 0 bis 10', titleEn: 'The numbers from 0 to 10',
            items: [{ label: '0', de: 'null' }, { label: '1', de: 'eins' }, { label: '2', de: 'zwei' }, { label: '3', de: 'drei' }, { label: '4', de: 'vier' }, { label: '5', de: 'fünf' }, { label: '6', de: 'sechs' }, { label: '7', de: 'sieben' }, { label: '8', de: 'acht' }, { label: '9', de: 'neun' }, { label: '10', de: 'zehn' }],
          },
          text: 'Amt Bremen: Bitte das Formular ausfüllen!\nVorname und Nachname: Wie heißen Sie?\nGeburtsdatum: Wann sind Sie geboren?\nStaatsangehörigkeit: Sie kommen aus Marokko und sind Marokkanerin? Dann bitte „marokkanisch“, nicht „Marokkanerin“.\nFamilienstand: Sind Sie ledig oder verheiratet?\nBeruf: Was sind Sie von Beruf? Lehrer, Lehrerin, Student, Studentin …\nWohnort und Adresse: Wo wohnen Sie?\nTelefonnummer: Bitte nur Zahlen, keine Buchstaben.',
          questions: [
            {
              promptDe: 'Ana ist Marokkanerin. Was steht im Formular bei „Staatsangehörigkeit“? Wählen Sie.',
              promptEn: 'Ana is Moroccan. What goes on the form under “Staatsangehörigkeit”? Choose.',
              options: ['The noun “Marokkanerin”.', 'The country name “Marokko”.', 'The adjective “marokkanisch”.'],
              answer: 'The adjective “marokkanisch”.',
              explanationDe: 'Auf dem Blatt steht: Dann bitte „marokkanisch“, nicht „Marokkanerin“.',
              explanationEn: 'The sheet says: then “marokkanisch”, please, not “Marokkanerin”.',
            },
            {
              promptDe: 'Was fragt das Amt bei „Geburtsdatum“? Wählen Sie.',
              promptEn: 'What does the office ask under “Geburtsdatum”? Choose.',
              options: ['When you were born.', 'Where you live now.', 'What your job is.'],
              answer: 'When you were born.',
              explanationDe: 'Auf dem Blatt steht: Geburtsdatum: Wann sind Sie geboren?',
              explanationEn: 'The sheet says under “Geburtsdatum”: when were you born?',
            },
          ],
        },
        chunks: [
          {
            from: 0,
            to: 2, meaningLines: '7d435b38',
            meaning: {
              promptDe: 'Wer ist Herr Weber? Wählen Sie die Bedeutung.',
              promptEn: 'Who is Herr Weber? Choose the meaning.',
              options: ['He is a teacher from Bremen.', 'He is from the public office.', 'He is from the post office.'],
              answer: 'He is from the public office.',
            },
            say: {
              line: 1,
            },
          },
          {
            from: 2,
            to: 4, meaningLines: 'c255215c',
            meaning: {
              promptDe: 'Was möchte Herr Weber wissen? Wählen Sie die Bedeutung.',
              promptEn: 'What does Herr Weber want to know? Choose the meaning.',
              options: ['Whether Ana is single or married.', 'Whether Ana is a student or a teacher.', 'Whether Ana lives in Bremen or Berlin.'],
              answer: 'Whether Ana is single or married.',
            },
            say: {
              line: 3,
            },
          },
          {
            from: 4,
            to: 6, meaningLines: 'b4627c1b',
            meaning: {
              promptDe: 'Was sagt Ana? Wählen Sie die Bedeutung.',
              promptEn: 'What does Ana say? Choose the meaning.',
              options: ['She comes from Bremen and lives in Morocco.', 'She comes from Spain and lives in Berlin.', 'She comes from Morocco and lives in Bremen.'],
              answer: 'She comes from Morocco and lives in Bremen.',
            },
            say: {
              line: 5,
            },
          },
          {
            from: 6,
            to: 8, meaningLines: '40294998',
            meaning: {
              promptDe: 'Was fragt Herr Weber? Wählen Sie die Bedeutung.',
              promptEn: 'What does Herr Weber ask? Choose the meaning.',
              options: ['He asks what Ana’s job is.', 'He asks where Ana lives.', 'He asks how old Ana is.'],
              answer: 'He asks what Ana’s job is.',
            },
            say: {
              line: 7,
            },
          },
          {
            from: 8,
            to: 10, meaningLines: '71eff06c',
            meaning: {
              promptDe: 'Wie ist Anas Telefonnummer? Wählen Sie die Zahlen.',
              promptEn: 'What is Ana’s phone number? Choose the numbers.',
              options: ['0172 9925409', '0172 9925904', '0172 9952904'],
              answer: '0172 9925904',
            },
            say: {
              line: 9,
            },
          },
        ],
        // The final check (2026-11-19): the same counter, now as the learner themself. `…` is the
        // learner's own words (finalCheck.js); a retake hears another office number. Reviewed by a
        // read-only Codex DaF pass and proven against a blind corpus of learner answers (rollout README).
        check: {
          shown: [null, null, { de: 'Ich kann eine Telefonnummer verstehen und aufschreiben.', en: 'I can understand and write down a telephone number.' }],
          partner: 'Herr Weber',
          // Codex's lines (2026-11-19), from the founder's words.
          open: {
            en: 'Now you’ll tell Herr Weber about yourself at the counter. We’ll take it step by step.',
            de: 'Jetzt erzählen Sie Herrn Weber am Schalter von sich. Wir gehen Schritt für Schritt vor.',
          },
          passed: {
            en: 'You told Herr Weber about yourself and asked about his job in German. That’s progress you can use in everyday life.',
            de: 'Sie haben Herrn Weber auf Deutsch von sich erzählt und nach seinem Beruf gefragt. Dieser Fortschritt hilft Ihnen auch im Alltag.',
          },
          turns: [
            { canDo: 0, cue: { de: 'Guten Tag! Woher kommen Sie?', en: 'Good day! Where do you come from?' }, taskDe: 'Antworten Sie mit einem Satz.', taskEn: 'Say where you come from, in one sentence.', accepted: ['Ich komme aus …', 'Ich bin aus …'], slot: 'place', slotWords: CHECK_PLACES, example: 'Ich komme aus Marokko.' },
            { canDo: 3, cue: { de: 'Und wo wohnen Sie?', en: 'And where do you live?' }, taskDe: 'Antworten Sie mit einem Satz.', taskEn: 'Say where you live, in one sentence.', accepted: ['Ich wohne in …', 'Ich lebe in …', 'Mein Wohnort ist …'], slot: 'place', slotWords: CHECK_PLACES, example: 'Ich wohne in Bremen.' },
            // The course teaches a job without an article („Ich bin Lehrer", the notice); „Ich bin eine
            // Studentin" is German too and counts (DaF review 2026-11-19). A job the course never teaches is
            // the learner's own and counts.
            { canDo: 0, cue: { de: 'Was sind Sie von Beruf?', en: 'What is your job?' }, taskDe: 'Antworten Sie mit einem Satz.', taskEn: 'Say what your job is, in one sentence.', accepted: ['Ich bin …', 'Ich bin von Beruf …', 'Von Beruf bin ich …', 'Ich arbeite als …'], slot: 'job', slotWords: CHECK_JOBS, example: 'Ich bin Studentin.' },
            { canDo: 1, taskDe: 'Und Herr Weber? Fragen Sie nach seinem Beruf.', taskEn: 'Now ask Herr Weber what his job is.', accepted: ['Was sind Sie von Beruf?', 'Und Sie?', 'Und Sie? Was sind Sie von Beruf?', 'Was ist Ihr Beruf?', 'Was machen Sie beruflich?', 'Welchen Beruf haben Sie?', 'Sind Sie …?'], slot: 'job', slotWords: CHECK_JOBS },
            { canDo: 3, cue: { de: 'Wie ist Ihre Telefonnummer?', en: 'What is your phone number?' }, taskDe: 'Antworten Sie mit einem Satz. Sie können eine Nummer erfinden.', taskEn: 'Give a phone number in one sentence. A made-up number is fine.', accepted: ['Meine Telefonnummer ist …', 'Meine Nummer ist …', 'Ich habe die Telefonnummer …'], slot: 'phone', example: 'Meine Telefonnummer ist 0172 9925904.' },
            { canDo: 2, taskDe: 'Herr Weber sagt die Telefonnummer vom Amt. Schreiben Sie die Nummer.', taskEn: 'Herr Weber says the office’s phone number. Write it down.',
              variants: [{ listen: 'null vier zwei eins, drei sechs eins acht null null eins' }, { listen: 'null vier zwei eins, fünf null neun zwei null null zwei' }, { listen: 'null vier zwei eins, sieben acht drei vier null null drei' }] },
            // The can-do is a short MESSAGE with personal details (DaF review 2026-11-19), so it is one: the
            // two Leitpunkte of this Lektion's own writing task that a learner can make up — a name and a date.
            { canDo: 4, taskDe: 'Herr Weber bittet um eine kurze Nachricht an das Amt. Wie heißen Sie? Wann sind Sie geboren? Schreiben Sie ganze Sätze. Beim Datum brauchen Sie Tag, Monat und Jahr. Sie können ein Datum erfinden.', taskEn: 'Herr Weber asks for a short message to the office. What is your name? When were you born? Write full sentences. For the date, give the day, month and year. You can make up a date.',
              parts: [
                [{ frame: 'Ich heiße …', slot: 'name' }, { frame: 'Mein Name ist …', slot: 'name' }, { frame: 'Ich bin …', slot: 'name' }, { frame: 'Mein vollständiger Name ist …', slot: 'name' }],
                [{ frame: 'Ich bin am … geboren.', slot: 'date' }, { frame: 'Am … bin ich geboren.', slot: 'date' }, { frame: 'Geboren bin ich am …', slot: 'date' }, { frame: 'Ich wurde am … geboren.', slot: 'date' }, { frame: 'Am … wurde ich geboren.', slot: 'date' }, { frame: 'Ich bin geboren am …', slot: 'date' }, { frame: 'Mein Geburtsdatum ist der …', slot: 'date' }, { frame: 'Mein Geburtsdatum ist …', slot: 'date' }],
              ],
              // More about the learner may stand in the message too, in the forms this check knows.
              extras: [{ frame: 'Ich komme aus …', slot: 'place', slotWords: CHECK_PLACES }, { frame: 'Ich wohne in …', slot: 'place', slotWords: CHECK_PLACES }, { frame: 'Ich bin …', slot: 'job', slotWords: CHECK_JOBS }, { frame: 'Meine Telefonnummer ist …', slot: 'phone' }, 'Ich bin ledig.', 'Ich bin verheiratet.', 'Ich bin Marokkanerin.', 'Ich bin Marokkaner.'],
              example: 'Guten Tag! Ich heiße Ana Chakiri. Ich bin am 3.5.1998 geboren.' },
          ],
          repeat: [
            { en: 'Part 1: the scene', de: 'Teil 1: die Szene' },
            { en: 'Part 1: the scene', de: 'Teil 1: die Szene' },
            { en: 'Part 2: the practice', de: 'Teil 2: die Übungen' },
            { en: 'Part 1: the scene', de: 'Teil 1: die Szene' },
            { en: 'Part 3: writing', de: 'Teil 3: das Schreiben' },
          ],
        },
      },
      nextHook: {
        de: 'Lena sieht ein Foto auf Anas Handy. Wer sind die Leute auf dem Foto?',
        en: 'Lena sees a photo on Ana’s phone. Who are the people in the photo?',
      },
      title: 'Ich bin Studentin',
      situation: 'Angaben zur Person, Beruf und Zahlen',
      handlungsfeld: 'Ämter und Behörden: Angaben zur Person machen',
      canDo: [
        'Ich kann sagen, woher ich komme und was ich von Beruf bin.',
        'Ich kann nach dem Beruf einer Person fragen.',
        'Ich kann Zahlen von null bis zehn verstehen und sagen.',
        'Ich kann meine Telefonnummer und meinen Wohnort nennen.',
        'Ich kann in einer kurzen Nachricht Angaben zu meiner Person machen.',
      ],
      // „Lesen Teil 1“ was a claim with no surface: `links.readingOrder` is null and no step of the
      // Lektion gives the learner a text to READ (RULE 16, the level's last offender). The live
      // `reading_lessons` table at a1.1 carries exactly ten rows (order_index 1–10, queried
      // 2026-09-13) and all ten are already linked by another Lektion; none of them is the
      // E-Mail/Brief format SD1 tests in Lesen Teil 1, so there was nothing honest to link. What
      // the Lektion really rehearses is listening: `hoeren` dictates two dialogue lines of the
      // Bürgerbüro exchange, which is Hören Teil 1 (short everyday dialogue). „Lesen Teil 1“ stays
      // covered across the course by L3 and L11, which both link a reading lesson.
      examTeile: ['Sprechen Teil 1', 'Schreiben Teil 2'],
      grammarSlugs: ['verb-sein', 'alphabet-pronunciation'],
      primarySlug: 'verb-sein',
      minutes: 15,
      wortfeld: [
        { de: 'der Vorname', word: 'Vorname', article: 'der', plural: 'Vornamen', en: 'first name', field: true, wordId: '6f92a8dc-f22e-418a-b13b-dc9c173d3aea' },
        { de: 'der Nachname', word: 'Nachname', article: 'der', plural: 'Nachnamen', en: 'surname (= Familienname)', field: true, wordId: 'ad1996d7-42b5-4ad9-b765-022003806c29' },
        { de: 'der Beruf', word: 'Beruf', article: 'der', plural: 'Berufe', en: 'profession, job', field: true, wordId: '2f54e3ae-2a16-47a3-9558-08b605c69dfb' },
        // `von Beruf` is NOT a Wortfeld row of its own (round 17): `der Beruf` teaches the noun and
        // the chunk itself stands in dialogue line 6, in the pretest and in the speaking hint words.
        // Two of the 25 slots of this Lektion had to be freed for the nationality noun and the
        // origin verb the BLOCKER needs, and a duplicate entry is the first thing to go.
        { de: 'die Adresse', word: 'Adresse', article: 'die', plural: 'Adressen', en: 'address', field: true, wordId: 'bd5380d6-03a4-4fc8-bd88-cebf2346cc84' },
        { de: 'die Telefonnummer', word: 'Telefonnummer', article: 'die', plural: 'Telefonnummern', en: 'phone number', field: true, wordId: '84fd3205-50f1-4187-a4ba-db6ec628ce11' },
        { de: 'das Formular', word: 'Formular', article: 'das', plural: 'Formulare', en: 'form', wordId: '7dcdf9f6-5b5c-464e-87f5-a0a7f290b7bf' },
        { de: 'ausfüllen', word: 'ausfüllen', article: null, plural: null, en: 'to fill out', wordId: '0d5a6a88-9f0f-49dc-99c9-36432130acd6' },
        { de: 'der Wohnort', word: 'Wohnort', article: 'der', plural: 'Wohnorte', en: 'place of residence', field: true, wordId: '67d01c31-7fcd-4662-b115-750547b1c7bf' },
        { de: 'ledig', word: 'ledig', article: null, plural: null, en: 'single, unmarried', wordId: 'e8bd092c-07b9-4b09-a80b-d1f22e5ad9e5' },
        { de: 'verheiratet', word: 'verheiratet', article: null, plural: null, en: 'married', wordId: '2d10cc55-fb90-4081-8484-51fad5923591' },
        { de: 'der Student', exampleDe: 'Ali ist Student.', word: 'Student', article: 'der', plural: 'Studenten', en: 'student (m)', wordId: '7604734b-aab8-45da-ab00-da87605a9d20' },
        { de: 'die Studentin', word: 'Studentin', article: 'die', plural: 'Studentinnen', en: 'student (f)', wordId: '7d778f1a-5ddb-4b60-b46d-0ca2fdb03652' },
        { de: 'der Lehrer', word: 'Lehrer', article: 'der', plural: 'Lehrer', en: 'teacher (m)', wordId: '401b018a-1c7a-48c4-b06b-88cce32fcdcd' },
        { de: 'die Lehrerin', exampleDe: 'Die Frau ist Lehrerin.', word: 'Lehrerin', article: 'die', plural: 'Lehrerinnen', en: 'teacher (f)', wordId: '1e7ad6c2-37b5-4063-971c-4b2090cafa9e' },
        // The digits 0–10 are ONE Wortfeld entry, not ten (DaF review: ten of 25 slots were digits,
        // which inflated the word count and crowded out the Personalien lexis the Handlungsfeld needs).
        { de: 'die Zahlen 0–10', word: 'Zahlen 0–10', article: 'die', plural: '—', en: 'the numbers 0–10 (null, eins … zehn)', meta: true, wordId: '1087cf2f-d531-45d9-b04c-803440a7563a' },
        { de: 'wohnen', word: 'wohnen', article: null, plural: null, en: 'to live, to reside', wordId: 'fb025b05-6aa5-4a9e-91a2-52a903032000' },
        { de: 'das Geburtsdatum', word: 'Geburtsdatum', article: 'das', plural: 'Geburtsdaten', en: 'date of birth', field: true, wordId: '4b61db71-3720-4bf4-a936-d75495ebf91a' },
        { de: 'die Staatsangehörigkeit', word: 'Staatsangehörigkeit', article: 'die', plural: 'Staatsangehörigkeiten', en: 'nationality', field: true, wordId: '25aca43e-8b73-4f68-8d8f-aaf629150fb4' },
        // THE NATIONALITY, IN ITS TWO SHAPES, AND THEY ARE NOT INTERCHANGEABLE (round 17, DaF
        // review #16, BLOCKER). Round 15 taught only the ADJECTIVE, because the graded Schreiben
        // task of this very Lektion asks for „Ihr Land und Ihre Staatsangehörigkeit“ and A1.1
        // taught no nationality form at all (DaF review #14, BLOCKER 1: prüfen und nicht lehren).
        // Round 16 then had to build a sentence out of the only form it had, and wrote
        // „Ich bin marokkanisch.“ — which no German speaker says about a person. The NOUN is the
        // sentence form („Ich bin Marokkanerin.“, „Er ist Marokkaner.“); the ADJECTIVE is the
        // FORM-FIELD value („Staatsangehörigkeit: marokkanisch“). Both are taught, each with the
        // surface it belongs to, and RULE 24 fails the build if any production surface of the
        // level ever again puts a country `-isch` adjective after a finite `sein` with a person
        // subject (`deutsch` excepted — it is the one nationality German does use that way).
        // ONE ROW, BOTH GENDERS, AND THAT IS A SLOT DECISION, NOT A LANGUAGE ONE: a Lektion may hold
        // 15–25 Wortfeld entries (the validator fails outside that window, DaF review #2) and this
        // one is full. The masculine is taught where the feminine is, and MEASURED there (round 18,
        // DaF review #17, MAJOR 2 — round 17's version of this comment claimed the surfaces before
        // writing them): the notice body and the `verb-sein` rule card say „Ali ist Marokkaner.“,
        // the card's `commonMistakes` corrects the swapped gender, and `extra-a11-l02-16` makes the
        // learner PRODUCE the masculine as word formation (Marokkaner/Marokkanerin like Student/
        // Studentin). The notice is an INPUT surface under RULE 23 and licences the word for every
        // lexis rule; `tests/curricula.test.mjs` pins the CLASS, not the id: every Wortfeld entry
        // with an `(m: …)` gloss must have that masculine form on an input surface of its own
        // Lektion. Two slots were freed for this row and for `kommen aus`: `von Beruf` and
        // `der Schalter` (see below).
        { de: 'die Marokkanerin', word: 'Marokkanerin', article: 'die', plural: 'Marokkanerinnen', en: 'Moroccan woman (m: der Marokkaner, Pl. die Marokkaner)', wordId: '155e0b29-0bd2-44b9-a5db-f062de63bf9c' },
        { de: 'marokkanisch', word: 'marokkanisch', article: null, plural: null, en: 'Moroccan (form-field value: „Staatsangehörigkeit: marokkanisch“ — the sentence takes the noun)', wordId: 'f25db60a-b383-4427-9fb3-db2dc1b5cac3' },
        // MOVED HERE FROM LEKTION 3 (round 17, DaF review #16, MAJOR 3 / RULE 12): the can-do line
        // of this Lektion has promised „Ich kann sagen, woher ich komme“ since round 1 with nothing
        // behind it — `kommen` was Lektion 3, and no item asked for an origin. „Woher kommen Sie?“
        // is Sprechen Teil 1 and „Ihr Land“ is a Leitpunkt of the graded task, so the verb belongs
        // to the Lektion that asks for it. `Marokko` stays in Lektion 3: it is a PERSONA fact of
        // this course (Ana's country, `PERSONA_TABLES`), which is licence enough for the model text
        // — measured, RULE 20 does not ask for a Wortfeld row, and a Wortfeld slot spent on one
        // country name is a slot the Personalien lexis needs.
        { de: 'kommen aus', word: 'kommen aus', article: null, plural: null, en: 'to come from', wordId: 'fc80d20a-6546-4917-9784-ed90efb5625a' },
        // ROUND 16 (DaF review #15, MAJOR 1): `geboren`, as the chunk a learner actually needs. RULE
        // 21 called the Leitpunkt „Ihr Name und Ihr **Geburtsdatum**“ answerable while the level
        // taught neither `geboren` nor a month name — because the Formcheck accepted the FIELD line
        // („Das Geburtsdatum ist der 3.5.1998.“), which is the one sentence type *Start Deutsch 1*
        // deducts for. RULE 21 no longer accepts it (`allowNamedField: false`) and RULE 22 forbids
        // it in a Mitteilung, so the word the natural answer needs has to be taught: „Ich bin am
        // 3.5.1998 geboren.“ The date stays in digits — the months are Lektion 12.
        { de: 'geboren', word: 'geboren', article: null, plural: null, en: 'born (ich bin am … geboren)', wordId: '23645e51-0aae-40c0-8c20-2d890c16f56d' },
        { de: 'der Familienstand', word: 'Familienstand', article: 'der', plural: '—', en: 'marital status', field: true, wordId: '3302687e-42ad-45b5-a4c9-43b65b8f4a2d' },
        { de: 'das Amt', word: 'Amt', article: 'das', plural: 'Ämter', en: 'public office, authority', wordId: 'b5556cee-448c-47fc-82a7-2a5f9f956c1b' },
        // `der Schalter` is out for the same reason (round 17): it stood in the stage direction of
        // the dialogue and in no line, no item and no task — the Ämter lexis the learner produces is
        // `das Amt`, `die Post`, `das Formular`, `ausfüllen`.
        { de: 'die Post', word: 'Post', article: 'die', plural: '—', en: 'post, mail (also: the post office)', wordId: '1897eb9b-5393-490d-aebf-c52080c2ec7d' },
      ],
      dialog: {
        title: 'Am Schalter im Bürgerbüro',
        setting: 'Ana meldet sich im Bürgerbüro an. Herr Weber arbeitet am Schalter.',

        settingEn: 'Ana registers at the citizens’ office. Herr Weber works at the counter.',
        lines: [
          // „das Amt“ and „die Post“ stood in the Wortfeld of the Ämter-Handlungsfeld and in no
          // line of its own Lektion (DaF review #3, Wortfeld ↔ Input): they are carried here and in
          // line 8 rather than by a Wortfeld entry nobody ever hears.
          { speaker: 'Herr Weber', de: 'Guten Tag und willkommen im Amt! Ich heiße Weber.', en: 'Good day and welcome to the public office! My name is Weber.' },
          { speaker: 'Ana', de: 'Freut mich! Ich bin Ana.', en: 'Nice to meet you! I am Ana.' },
          // THE FAMILIENSTAND IS ASKED AND ANSWERED, NOT DECLARED (round 19, DaF review #18, Minor
          // 12). Round 18 put „Familienstand: Ich bin ledig oder verheiratet.“ into the notice so
          // that RULE 23b would report 0 — a sentence nobody says, written for the rule. The two
          // words of the graded task's third Leitpunkt and the field name now stand where a
          // learner HEARS them: the clerk reads the field with its two values (index 2, eleven
          // words — counted 2026-09-14, round 20, DaF review #19 Minor 25: round 19 wrote „ten“ —
          // in no window) and Ana answers with the sentence the task wants (index 3, the dictation
          // line, nine words: it is the longest line of the L2 window [7,3] and therefore the
          // chapter-1 `dictationCeiling` of `buildCheckpoint.js` — the learner types „Ich bin
          // ledig.“ from hearing it). The notice example
          // „Ich bin Studentin.“ and „Was sind Sie von Beruf?“ (indices 6/7) stay verbatim lines,
          // which is why the pair does not ride on them. Sie throughout — strangers at a counter.
          { speaker: 'Herr Weber', de: 'Bitte füllen Sie das Formular aus. Ihr Familienstand: ledig oder verheiratet?', en: 'Please fill out the form. Your marital status: single or married?' },
          { speaker: 'Ana', de: 'Ich bin ledig. Und hier? Kommt hier die Adresse?', en: 'I am single. And here? Does the address go here?' },
          // THE ORIGIN, ASKED AND ANSWERED (round 18, DaF review #17, MAJOR 3). The can-do line
          // „Ich kann sagen, woher ich komme“ had exactly two L2 surfaces — the notice and the graded
          // model text — and the learner PRACTISES neither; every line of this dialogue skipped the
          // question an Amt asks third (*Start Deutsch 1*, Sprechen Teil 1: Name, Alter, LAND,
          // Wohnort …). The dialogue is at its ten-line ceiling (RULE 5), so the pair rides on the
          // two lines below instead of as two lines of its own. Windows are 0-based: Herr Weber's
          // line (index 4) is a read-aloud line and now carries the question the learner reads out;
          // Ana's answer (index 5, 12 words — the RULE 5 maximum) sits in no window, and the
          // dictation window [7,3] does not move. Sie throughout — Ana and Herr Weber are strangers
          // at a counter.
          { speaker: 'Herr Weber', de: 'Ja, für Post vom Amt. Vorname, Nachname, Wohnort. Und woher kommen Sie?', en: 'Yes, for post from the office. First name, surname, place of residence. And where do you come from?' },
          { speaker: 'Ana', de: 'Mein Nachname ist Chakiri. Ich komme aus Marokko und wohne in Bremen.', en: 'My surname is Chakiri. I come from Morocco and live in Bremen.' },
          { speaker: 'Herr Weber', de: 'Was sind Sie von Beruf?', en: 'What is your profession?' },
          { speaker: 'Ana', de: 'Ich bin Studentin.', en: 'I am a student.' },
          // The Zahlen can-do is carried by the input, not only by the Wortfeld entry: these two
          // lines are the only place a learner hears digits in L2 (DaF review #2, L2).
          // The post goes to the address just given (third score, 2026-11-22: „Hier ist auch die Post“ placed the word).
          { speaker: 'Herr Weber', de: 'Danke. Und wie ist Ihre Telefonnummer für das Formular?', en: 'Thank you. And what is your phone number for the form?' },
          { speaker: 'Ana', de: 'Meine Telefonnummer ist 0172 9925904.', en: 'My phone number is 0172 9925904.' },
        ],
      },
      pretest: {
        promptDe: 'Was sind Sie von Beruf? Antworten Sie mit einem Satz.',
        promptEn: 'Say what you do for a living, in one sentence.',
        model: 'Ich bin Studentin.',
        accepted: ['Ich bin', 'Ich arbeite als', 'Von Beruf bin ich'],
      },
      notice: {
        formExamples: ['sein: Ich bin Studentin.', 'Du bist Student. Ihr seid Studenten.'],
        title: 'sein: ich bin, du bist, Sie sind',
        // THE LAST CLAUSE IS THE ROUND-17 REPAIR (DaF review #16, BLOCKER). It used to read „Auch
        // die Staatsangehörigkeit steht ohne Artikel: Ich bin marokkanisch.“ — a rule that is not a
        // rule (a predicative adjective never has an article, so „ohne Artikel“ says nothing about
        // it) resting on a sentence that is not German. The clause now names the two shapes and
        // keeps them apart: NOMEN im Satz, ADJEKTIV im Formularfeld. The body also carries the words
        // the GRADED task of this Lektion needs and that nothing else in it says out loud — the two
        // nationality nouns, `kommen aus` and `geboren`. The two `examples` stay verbatim dialogue
        // lines (the validator requires exactly that), so the notice BODY is the input surface here
        // — which is the whole point of RULE 23: the model answer is the answer, not the lesson.
        // ROUND 18 (DaF review #17, MAJOR 2 + Minor 15). Two clauses joined and the body was already
        // at RULE 6's 60-word ceiling, so two were shortened to pay for them: „Ali ist Marokkaner.“
        // — the MASCULINE noun, which no surface of the course said until now while the comment two
        // rows up claimed this body did — and „Der Familienstand: Ich bin ledig oder verheiratet.“,
        // the two words of the graded task's third Leitpunkt that stood in two hand items and the
        // model text and on NO input surface (RULE 23b). What paid for them: the four field labels
        // lost their articles („Staatsangehörigkeit im Satz …“, „Familienstand: …“,
        // „Geburtsdatum: …“) and „mit geboren“ went. What deliberately did NOT go: „Ich bin
        // Lehrer.“ and „Nicht: Ich bin ein Lehrer.“ stay as sentences of their own, because the
        // `verb-sein` card quotes both and a card example must be a line of its Lektion
        // (`tests/rule-card-overrides.test.mjs`) — and because a notice token is lexis the Lektion
        // has taught (`taughtUpTo`): the first trim of this round dropped `ein` and `Satz`, which
        // RULE 11 measured at once as `extra-a11-l02-08:ein` and `extra-a11-l02-15:Satz` (59 → 61).
        // ROUND 19 (DaF review #18, Minor 12): the Familienstand clause is GONE from here. „Ich bin
        // ledig oder verheiratet.“ is not a sentence anyone says — it was a field with its two
        // values dressed as a first-person sentence, written so that RULE 23b would read 0, which
        // is the movement „the surface is written for the rule“ that this ladder had already
        // banned for the model texts. The three words now stand in dialogue lines 2 and 3, where
        // the learner hears and dictates them; the notice keeps the grammar. The class is closed
        // as a rule: RULE 6c fails any notice body that carries a `Feld: Ich bin … oder …` clause.
        // 54 words, read aloud.
        bodyDe: '**sein** ist unregelmäßig: ich **bin**, du **bist**, er/sie/es **ist**, wir **sind**, ihr **seid**, sie/Sie **sind**. Nach ich bin stehen Berufe meist ohne Artikel: Ich bin Lehrer. Aber: Das ist ein Lehrer. Die Nationalität ist im Satz ein Nomen: Ich komme aus Marokko und bin Marokkanerin. Ali ist Marokkaner. Im Formular ein Adjektiv: Staatsangehörigkeit: marokkanisch. Geburtsdatum: Ich bin am 3.5.1998 geboren.',
        bodyEn: '**sein** (to be) is irregular – learn the set: ich **bin**, du **bist**, er/sie/es **ist**, wir **sind**, ihr **seid**, sie/Sie **sind**. After **ich bin** a job usually has no article: **Ich bin Lehrer.** But: **Das ist ein Lehrer.** Said of a person, a nationality is a noun: **Ich komme aus Marokko und bin Marokkanerin.** **Ali ist Marokkaner.** On a form it is an adjective: **Staatsangehörigkeit: marokkanisch**. Your date of birth: **Ich bin am 3.5.1998 geboren** (I was born on …).',
        // Arabic help (2026-11-19): Codex's Modern Standard Arabic from bodyEn, revised after a blind back-translation.
        bodyAr: 'sein (يكون) فعل غير منتظم. احفظ ما يلي: ich bin، du bist، er/sie/es ist، wir sind، ihr seid، sie/Sie sind. بعد ich bin، يأتي اسم المهنة عادةً بلا أداة: «Ich bin Lehrer». لكن: «Das ist ein Lehrer». عند الحديث عن شخص، تكون الجنسية اسمًا: «Ich komme aus Marokko und bin Marokkanerin» و«Ali ist Marokkaner». وفي الاستمارة، تكون صفة: «Staatsangehörigkeit: marokkanisch». تاريخ ميلادك: Ich bin am 3.5.1998 geboren (وُلدتُ في…).',
        examples: ['Was sind Sie von Beruf?', 'Ich bin Studentin.'],
        ruleSlug: 'verb-sein',
        // RULE 27: Checkpoint 1 reads a notice, so a Lektion before it works one through first.
        readingExample: {
          type: 'notice', title: 'Ein Hinweis im Amt',
          text: 'Amt: Bitte füllen Sie das Formular aus: Vorname, Nachname, Adresse und Telefonnummer. Danke!',
          questionDe: 'Was steht im Formular? Lesen Sie den Hinweis. Achten Sie auf „Formular“.',
          questionEn: 'What goes on the form? Read the notice. Look for “Formular” (form).',
          answer: 'Vorname, Nachname, Adresse und Telefonnummer',
          explanationDe: 'Im Formular stehen Vorname, Nachname, Adresse und Telefonnummer. Ein Hinweis sagt kurz, was Sie tun.',
          explanationEn: 'The form asks for first name, surname, address and phone number. A notice says briefly what you do.',
        },
      },
      // A real long/short contrast from this Lektion's own words: the i of Sie and wie is long [iː],
      // the i of bin and sind is short [ɪ]. „bin – bist – sind“ were three short vowels (2026-10 review).
      phonetik: { focus: 'Langes und kurzes i: Sie, wie [iː] – bin, sind [ɪ]', focusEn: 'Long and short i: Sie, wie [iː] – bin, sind [ɪ]', items: ['wie – Sie', 'bin – sind', 'Sie sind'] },
      // Not line 4: an enumeration with three commas is a punctuation test, not a listening test.
      hoeren: { kind: 'dictation', lines: [3, 6] },
      sprechen: {
        // Zeile 2 („Bitte füllen Sie das Formular aus.“) ist RAUS (DaF review #13, MAJOR 3): der
        // Satz trägt die Satzklammer aus Lektion 11 und einen Sie-Imperativ, den A1.1 nirgends
        // erklärt. Im DIALOG darf er stehen (CONTRACT §2 — eine Beamtin sagt diesen Satz), zum
        // Vorlesen und als Diktat in Checkpoint 1 nicht. Zeile 4 ist frei und trägt das eigene
        // Thema der Lektion; RULE 18 bleibt erfüllt (Diktat liegt auf 7 und 3).
        readAloud: [1, 7],
        open: {
          teil: 'Sprechen Teil 1',
          // ROUND 18 (DaF review #17, MAJOR 3): *Start Deutsch 1* Sprechen Teil 1 asks Name, Alter,
          // LAND, Wohnort, Sprache, Beruf, Hobby — and this prompt, the one surface of the course
          // that rehearses Teil 1, left the country out while the Lektion's can-do promised it.
          // Exactly three hint words (validator): the origin verb replaces `sein`, which every
          // sentence of the answer carries anyway.
          promptDe: 'Stellen Sie sich vor: Name, Land, Wohnort, Beruf.',
          promptEn: 'Introduce yourself: name, country, where you live, job.',
          hintWords: ['kommen aus', 'wohnen', 'von Beruf'],
          // Sie — dieselbe Vorstellrunde (Teil 1): das Gegenüber ist fremd.
          anrede: 'Sie',
          missionOrder: 6,
        },
      },
      schreiben: {
        kind: 'mitteilung',
        taskKey: 'a11-l02',
        // The Textsorte stays a Mitteilung (the kind alternates by parity), but the CONTENT now
        // serves the Handlungsfeld „Ämter und Behörden: Angaben zur Person“: the old neighbour note
        // asked for none of the Personalien lexis this Lektion teaches, so ledig/verheiratet/
        // Geburtsdatum/Staatsangehörigkeit/Familienstand lived in the Wortfeld and nowhere else
        // (DaF review #3, Wortfeld ↔ Input, L2: 9 of 23).
        // A TRANSFER task (2026-10 review): the learner writes Ana's data. Asked for their OWN
        // nationality, a Turkish, Syrian or German learner had no taught noun (Türkin, Syrerin,
        // Deutsche) — the course teaches Marokkanerin/Marokkaner only.
        taskDe: 'Sie sind Ana Chakiri, am 3.5.1998 geboren, aus Marokko, ledig. Sie melden sich in der Sprachschule an. Schreiben Sie eine kurze Nachricht mit Ihren Daten. Beginnen Sie mit einer Anrede und schließen Sie mit einem Gruß.',
        taskEn: 'You are Ana Chakiri, born on 3 May 1998, from Morocco, single. You are registering at the language school. Write a short message with your personal details. Open with a greeting and close with a sign-off. Cover three points: your name and your date of birth; your country and your nationality; your marital status – single or married.',
        leitpunkte: ['Ihr Name und Ihr Geburtsdatum', 'Ihr Land und Ihre Staatsangehörigkeit', 'Ihr Familienstand: ledig oder verheiratet'],
        minWords: 25,
        maxWords: 45,
        // 32 Wörter, drei Leitpunkte in vollständigen Sätzen. Der Mustertext muss die
        // Formcheck-Liste bestehen, die der Bildschirm einen Absatz darüber zeigt (RULE 17):
        // 24 Wörter gegen „25–45“ waren `FAIL: length` neben dem Wort „Beispieltext“
        // (DaF review #12, MAJOR 1). Ohne Possessivartikel — die sind Lektion 12.
        // ROUND 14 (DaF review #13, MAJOR 1 + 2): „Der Nachname ist Chakiri.“, „Das Land ist
        // Marokko“ und „Der Familienstand: Ich bin ledig.“ sind wieder draußen. Sie standen nur da,
        // weil der Formcheck ein einziges Schlüsselwort je Leitpunkt suchte — das tut er nicht mehr
        // (`leitpunktSatisfied`), und ein Mustertext darf kein Wort enthalten, das nur für den
        // Checker dasteht. `marokkanisch` und `komme` sind weg, weil der Kurs sie bis Lektion 2
        // nicht lehrt (RULE 20); das Datum steht in Ziffern, weil `Mai` Lektion 12 ist.
        // ROUND 15 (DaF review #14, BLOCKER 1): „Die Staatsangehörigkeit ist marokkanisch.“ is back,
        // and this time the word is TAUGHT (L2 Wortfeld) instead of being a Vorgriff on nothing.
        // Round 14 struck it for RULE 20 and the model then answered two of its three Leitpunkte —
        // a state no text could get out of, because it was a Wortfeld problem, not a text problem.
        // ROUND 16 (DaF review #15, MAJOR 1): the two Formularsätze are out — for the second time,
        // and this time the rule that put them back is gone too. RULE 21 measures with
        // `allowNamedField: false`, so „Das Geburtsdatum ist …“ no longer counts as an answer, and
        // RULE 22 forbids „<Artikel> <Leitpunkt-Nomen> ist <Wert>“ in any Mitteilung sample by form
        // (the noun list comes from the task bank, not from a string). What replaces them is the
        // sentence a person writes — „Ich bin am 3.5.1998 geboren.“ — which is why `geboren` is now
        // a Wortfeld entry of this Lektion. 33 Wörter, alle drei Leitpunkte in vollen Sätzen, ohne
        // Possessivartikel (die sind Lektion 12).
        // ROUND 17 (DaF review #16, BLOCKER): „Ich bin aus Marokko. Ich bin marokkanisch.“ becomes
        // „Ich komme aus Marokko und bin Marokkanerin.“ — the sentence `src/lib/lesson/writing.js`
        // has quoted in its own header as the exam-fit A1 answer all along. Same 33 words, same
        // three Leitpunkte, and the origin half of the Lektion's own can-do line finally has a
        // surface. `kommen aus` moved into this Lektion's Wortfeld for it (`Marokko` is a persona fact
        // and a DIALOG_NAME, not a Wortfeld row).
        // Optional, tappable sentence starters for the first free-text messages (Wave 1). Each is cut
        // from this Lektion's own model text, so RULE 20 already holds it to taught words (test).
        starters: ['Sehr geehrte Damen und Herren,', 'ich heiße …', 'Ich bin am … geboren.', 'Ich komme aus …', 'Ich bin ledig.', 'Viele Grüße,'],
        sample: 'Sehr geehrte Damen und Herren, ich heiße Ana Chakiri. Ich bin am 3.5.1998 geboren. Ich komme aus Marokko und bin Marokkanerin. Ich bin ledig. Ich bin Studentin in Bremen. Viele Grüße, Ana Chakiri',
      },
      // A1.1 carries six listening exercises and ten reading texts; every one is linked from another
      // Lektion, so this one honestly has none — the syllabus shows „—“ rather than a repeat.
      links: { listeningExercise: null, readingOrder: null },
      // `numbers` is a PRACTICE-ONLY topic, deliberately absent from grammarSlugs: Hören Teil 1
      // of SD1 is almost only numbers, times and telephone numbers, and a number written wrong
      // is a spelling error, not a conjugation one — which is what it was booked as while the
      // four items sat under `verb-sein` (DaF review #6).
      practiceRule: { topics: ['verb-sein', 'alphabet-pronunciation', 'numbers'], typedMin: 3 },
    },
    {
      nr: 3,
      id: 'a1.1-l03',
      slug: 'meine-familie',
      flow: 'guided',
      guided: {
        read: {
          titleDe: 'Eine Nachricht mit Foto',
          titleEn: 'A message with a photo',
          instructionDe: 'Lesen Sie die Nachricht von Ana. Tippen Sie auf ein Wort für seine Bedeutung.',
          instructionEn: 'Read the message from Ana. Tap a word for its meaning.',
          // „Ich spreche auch Deutsch." and „Welche Sprachen sprichst du?" (2026-11-19, DaF review of the
          // final check): the can-do „sagen, welche Sprachen ich spreche" had no surface with „ich spreche".
          text: 'Hallo Tim!\nDas ist meine Familie.\nMein Vater und meine Mutter kommen aus Marokko.\nMein Bruder ist zwanzig, seine Frau ist auch jung.\nSie haben schon ein Kind: eine Tochter. Sie ist noch ein Baby.\nMeine Schwester ist schon verheiratet.\nWir sprechen zusammen Arabisch. Ich spreche auch Deutsch.\nUnd du? Welche Sprachen sprichst du? Hast du Geschwister oder bist du Einzelkind?\nBis morgen! Ana',
          questions: [
            {
              promptDe: 'Was schreibt Ana über ihren Bruder? Wählen Sie.',
              promptEn: 'What does Ana write about her brother? Choose.',
              options: ['He and his wife have a young son.', 'He and his wife have a baby daughter.', 'He is single and has no children.'],
              answer: 'He and his wife have a baby daughter.',
              explanationDe: 'In der Nachricht steht: Sie haben schon ein Kind: eine Tochter. Sie ist noch ein Baby.',
              explanationEn: 'The message says they already have a child: a daughter. She is still a baby.',
            },
            {
              promptDe: 'Was möchte Ana von Tim wissen? Wählen Sie.',
              promptEn: 'What does Ana want to know from Tim? Choose.',
              options: ['Whether he is married or still single.', 'Whether he speaks Arabic or English.', 'Whether he has siblings or is an only child.'],
              answer: 'Whether he has siblings or is an only child.',
              explanationDe: 'In der Nachricht steht: Hast du Geschwister oder bist du Einzelkind?',
              explanationEn: 'The message asks: do you have siblings or are you an only child?',
            },
          ],
        },
        chunks: [
          {
            from: 0,
            to: 2, meaningLines: '71ffea59',
            meaning: {
              promptDe: 'Wer ist auf dem Foto? Wählen Sie die Bedeutung.',
              promptEn: 'Who is in the photo? Choose the meaning.',
              options: ['Her parents, a brother and a sister.', 'Her husband, a son and a daughter.', 'Her parents and her two brothers.'],
              answer: 'Her parents, a brother and a sister.',
            },
            say: {
              line: 1,
            },
          },
          {
            from: 2,
            to: 4, meaningLines: 'edf9d31e',
            meaning: {
              promptDe: 'Was sagt Ana über ihre Schwester? Wählen Sie die Bedeutung.',
              promptEn: 'What does Ana say about her sister? Choose the meaning.',
              options: ['She is twenty.', 'She is still young.', 'She is a baby.'],
              answer: 'She is still young.',
            },
            say: {
              line: 2,
            },
          },
          {
            from: 4,
            to: 6, meaningLines: '3912e145',
            meaning: {
              promptDe: 'Welche Sprachen sprechen Anas Eltern? Wählen Sie die Bedeutung.',
              promptEn: 'Which languages do Ana’s parents speak? Choose the meaning.',
              options: ['English and German.', 'Arabic and English.', 'Arabic and German.'],
              answer: 'Arabic and German.',
            },
            say: {
              line: 5,
            },
          },
          {
            from: 6,
            to: 8, meaningLines: 'b1ed625d',
            meaning: {
              promptDe: 'Was fragt Lena? Wählen Sie die Bedeutung.',
              promptEn: 'What does Lena ask? Choose the meaning.',
              options: ['Whether Ana’s brother also speaks English.', 'Whether Ana’s brother lives in Germany.', 'Whether Ana’s parents also speak English.'],
              answer: 'Whether Ana’s brother also speaks English.',
            },
            say: {
              line: 6,
            },
          },
          {
            from: 8,
            to: 10, meaningLines: '7b6311d9',
            meaning: {
              promptDe: 'Was hat Anas Bruder? Wählen Sie die Bedeutung.',
              promptEn: 'What does Ana’s brother have? Choose the meaning.',
              options: ['A son and a daughter.', 'A baby daughter.', 'A young son.'],
              answer: 'A baby daughter.',
            },
            say: {
              line: 9,
            },
          },
        ],
        // The final check (2026-11-19): Lena looks at a photo of the learner's own family (real or
        // imagined). The person in the photo is a choice (a woman, or a man on a retake), so the pronoun
        // the Lektion teaches follows from the learner's own answer: sie for Mutter/Schwester, er for
        // Vater/Bruder — or the family noun itself (`nounFor`). Reviewed by a read-only Codex DaF pass and
        // proven against a blind corpus of learner answers (rollout README).
        check: {
          shown: [null, null, null, { de: 'Ich kann sagen, woher jemand aus meiner Familie kommt.', en: 'I can say where someone in my family comes from.' }],
          partner: 'Lena',
          // Codex's lines (2026-11-19), from the founder's words.
          open: {
            en: 'Now you’ll talk with Lena about your own family. Give yourself a moment to find the words.',
            de: 'Jetzt sprechen Sie mit Lena über Ihre eigene Familie. Nehmen Sie sich einen Moment, um die Worte zu finden.',
          },
          passed: {
            en: 'You told Lena about your family and asked about hers in German. You can feel proud of this conversation.',
            de: 'Sie haben Lena auf Deutsch von Ihrer Familie erzählt und nach ihrer Familie gefragt. Auf dieses Gespräch können Sie stolz sein.',
          },
          turns: [
            // The photo is the learner's to imagine, but the person in it is one of two (DaF review 2026-11-19),
            // so every turn after it can follow the learner's choice (CheckStage `chosen`).
            { canDo: 0,
              variants: [
                { taskDe: 'Denken Sie an ein Foto: Ihre Mutter oder Ihre Schwester. Lena sieht das Foto. Antworten Sie Lena. Sie können eine Familie erfinden.', taskEn: 'Think of a photo of your mother or your sister. Lena is looking at it. Answer her. You can make up a family.',
                  cue: { de: 'Ist das deine Mutter oder deine Schwester?', en: 'Is that your mother or your sister?' }, accepted: ['Das ist meine …', 'Meine …', 'Sie ist meine …', 'Ja, das ist meine …'], slotIn: ['Mutter', 'Schwester'], example: 'Das ist meine Mutter.' },
                { taskDe: 'Denken Sie an ein Foto: Ihr Vater oder Ihr Bruder. Lena sieht das Foto. Antworten Sie Lena. Sie können eine Familie erfinden.', taskEn: 'Think of a photo of your father or your brother. Lena is looking at it. Answer her. You can make up a family.',
                  cue: { de: 'Ist das dein Vater oder dein Bruder?', en: 'Is that your father or your brother?' }, accepted: ['Das ist mein …', 'Mein …', 'Er ist mein …', 'Ja, das ist mein …'], slotIn: ['Vater', 'Bruder'], example: 'Das ist mein Vater.' },
              ] },
            // „Jung oder alt?" (DaF review 2026-11-19): an age above zwanzig is not taught yet, „jung" and „alt" are.
            // An age in digits is still right; „Jahre alt" is two or more.
            { canDo: 0, taskDe: 'Antworten Sie mit einem Satz.',
              variants: [
                { cue: { de: 'Ist sie jung oder alt?', en: 'Is she young or old?' }, taskEn: 'Say whether she is young or old, in one sentence.', nounFor: { Sie: ['Meine Mutter', 'Meine Schwester'] },
                  accepted: ['Sie ist jung.', 'Sie ist noch jung.', 'Sie ist alt.', 'Sie ist nicht alt.', 'Sie ist noch nicht alt.', 'Sie ist nicht jung.', 'Sie ist schon alt.', 'Sie ist sehr jung.', 'Sie ist sehr alt.', 'Sie ist noch ein Baby.', 'Sie ist ein Jahr alt.', 'Sie ist 1 Jahr alt.', { frame: 'Sie ist …', slot: 'number' }, { frame: 'Sie ist … Jahre alt.', slot: 'years' }] },
                { cue: { de: 'Ist er jung oder alt?', en: 'Is he young or old?' }, taskEn: 'Say whether he is young or old, in one sentence.', nounFor: { Er: ['Mein Vater', 'Mein Bruder'] },
                  accepted: ['Er ist jung.', 'Er ist noch jung.', 'Er ist alt.', 'Er ist nicht alt.', 'Er ist noch nicht alt.', 'Er ist nicht jung.', 'Er ist schon alt.', 'Er ist sehr jung.', 'Er ist sehr alt.', 'Er ist noch ein Baby.', 'Er ist ein Jahr alt.', 'Er ist 1 Jahr alt.', { frame: 'Er ist …', slot: 'number' }, { frame: 'Er ist … Jahre alt.', slot: 'years' }] },
              ] },
            { canDo: 3, taskDe: 'Antworten Sie mit einem Satz.', slot: 'place', slotWords: CHECK_PLACES,
              variants: [
                { cue: { de: 'Und woher kommt sie?', en: 'And where does she come from?' }, taskEn: 'Say where she comes from, in one sentence.', accepted: ['Sie kommt aus …', 'Sie ist aus …'], nounFor: { Sie: ['Meine Mutter', 'Meine Schwester'] }, example: 'Sie kommt aus Marokko.' },
                { cue: { de: 'Und woher kommt er?', en: 'And where does he come from?' }, taskEn: 'Say where he comes from, in one sentence.', accepted: ['Er kommt aus …', 'Er ist aus …'], nounFor: { Er: ['Mein Vater', 'Mein Bruder'] }, example: 'Er kommt aus Marokko.' },
              ] },
            { canDo: 0, taskDe: 'Antworten Sie mit einem Satz.', slot: 'language', slotWords: CHECK_LANGUAGES,
              variants: [
                { cue: { de: 'Welche Sprachen spricht sie?', en: 'Which languages does she speak?' }, taskEn: 'Say which languages she speaks, in one sentence.', accepted: ['Sie spricht …', 'Sie kann …'], nounFor: { Sie: ['Meine Mutter', 'Meine Schwester'] }, example: 'Sie spricht Arabisch und Deutsch.' },
                { cue: { de: 'Welche Sprachen spricht er?', en: 'Which languages does he speak?' }, taskEn: 'Say which languages he speaks, in one sentence.', accepted: ['Er spricht …', 'Er kann …'], nounFor: { Er: ['Mein Vater', 'Mein Bruder'] }, example: 'Er spricht Arabisch und Deutsch.' },
              ] },
            // „Ich spreche" and „sprichst du" stand in Ana's message (guided.read) since the DaF review of 2026-11-19.
            { canDo: 1, cue: { de: 'Und du? Welche Sprachen sprichst du?', en: 'And you? Which languages do you speak?' }, taskDe: 'Antworten Sie mit einem Satz.', taskEn: 'Say which languages you speak, in one sentence.', accepted: ['Ich spreche …', 'Ich kann …'], slot: 'language', slotWords: CHECK_LANGUAGES, example: 'Ich spreche Arabisch und Deutsch.' },
            { canDo: 2, taskDe: 'Und Lenas Eltern? Fragen Sie: woher?', taskEn: 'Now ask Lena where her parents come from.', accepted: ['Woher kommen deine Eltern?', 'Woher sind deine Eltern?', 'Und deine Eltern? Woher kommen sie?', 'Und deine Eltern, woher kommen sie?', 'Woher kommen dein Vater und deine Mutter?', 'Woher kommen deine Mutter und dein Vater?', 'Woher sind dein Vater und deine Mutter?', 'Woher sind deine Mutter und dein Vater?', 'Aus welchem Land kommen deine Eltern?'] },
          ],
          repeat: [
            [{ en: 'Part 1: the scene', de: 'Teil 1: die Szene' }, { en: 'Part 2: er, sie, es', de: 'Teil 2: er, sie, es' }],
            { en: 'Part 1: Ana’s message', de: 'Teil 1: Anas Nachricht' },
            // „Woher …?" is Lektion 2's question; this Lektion gives it „deine Eltern" (DaF review 2026-11-19).
            [{ en: 'Part 1: the scene', de: 'Teil 1: die Szene' }, { en: 'the scene of Lesson 2', de: 'die Szene von Lektion 2' }],
            { en: 'Part 1: the scene', de: 'Teil 1: die Szene' },
          ],
        },
      },
      nextHook: {
        de: 'Tim sucht Möbel für sein Zimmer. Ist der Flohmarkt teuer?',
        en: 'Tim is looking for furniture for his room. Is the flea market expensive?',
      },
      title: 'Meine Familie',
      situation: 'Familie und Sprachen',
      handlungsfeld: 'Familie und Erziehung: über die eigene Familie sprechen',
      canDo: [
        'Ich kann über meine Familie sprechen.',
        'Ich kann sagen, welche Sprachen ich spreche.',
        'Ich kann nach der Familie einer Person fragen.',
        'Ich kann sagen, woher meine Familie kommt.',
      ],
      examTeile: ['Sprechen Teil 2'],
      grammarSlugs: ['personal-pronouns', 'verb-sein'],
      primarySlug: 'personal-pronouns',
      minutes: 15,
      wortfeld: [
        { de: 'die Familie', word: 'Familie', article: 'die', plural: 'Familien', en: 'family', wordId: '30dfaef4-181f-45d7-b8c7-d16145d1bd5f' },
        { de: 'die Eltern', word: 'Eltern', article: 'die', plural: 'Eltern', en: 'parents', wordId: '5c95d494-eaca-49bc-b8d5-7007c5e068fa' },
        { de: 'der Vater', exampleDe: 'Das ist der Vater. Er spricht Deutsch.', word: 'Vater', article: 'der', plural: 'Väter', en: 'father', wordId: 'cb74f1e9-0592-4b56-b9b0-27e360e49024' },
        { de: 'die Mutter', exampleDe: 'Das ist die Mutter. Sie spricht Deutsch.', word: 'Mutter', article: 'die', plural: 'Mütter', en: 'mother', wordId: '5965edfd-4846-4df4-9eb0-bc7f22953204' },
        { de: 'der Bruder', word: 'Bruder', article: 'der', plural: 'Brüder', en: 'brother', wordId: '297b72b1-88b7-48c7-9aba-f5ffd87ae46d' },
        { de: 'die Schwester', word: 'Schwester', article: 'die', plural: 'Schwestern', en: 'sister', wordId: 'd450b2e5-7d92-4b87-88a0-611ed280fc65' },
        { de: 'die Geschwister', word: 'Geschwister', article: 'die', plural: 'Geschwister', en: 'siblings', wordId: 'a7571ed6-9ce8-4bc8-b6e3-1c9b55517f5c' },
        { de: 'der Sohn', word: 'Sohn', article: 'der', plural: 'Söhne', en: 'son', wordId: 'e2600e1e-8a72-42e6-bf30-3ec84d0e8ac5' },
        { de: 'die Tochter', word: 'Tochter', article: 'die', plural: 'Töchter', en: 'daughter', wordId: '4b9c7830-8179-4dfe-900c-5d20300045c5' },
        { de: 'das Kind', word: 'Kind', article: 'das', plural: 'Kinder', en: 'child', wordId: '20a50d1e-4b71-4d3a-8bf1-1b0278d3d445' },
        { de: 'der Mann', word: 'Mann', article: 'der', plural: 'Männer', en: 'man; husband', wordId: '9551becf-a28b-4e81-bfb0-ad2e25f0d4b4' },
        { de: 'die Frau', exampleDe: 'Die Frau spricht Deutsch.', word: 'Frau', article: 'die', plural: 'Frauen', en: 'woman; wife; Mrs/Ms (Anrede)', wordId: '14664846-bff1-4940-b390-e7486006eed1' },
        { de: 'das Baby', word: 'Baby', article: 'das', plural: 'Babys', en: 'baby', wordId: 'a8ad826c-2216-4527-b344-1cd35778fae7' },
        { de: 'das Einzelkind', exampleDe: 'Ich bin Einzelkind.', word: 'Einzelkind', article: 'das', plural: 'Einzelkinder', en: 'only child', wordId: '4130e54e-fe3d-4e50-b059-d6e1c45777bb' },
        { de: 'jung', word: 'jung', article: null, plural: null, en: 'young', wordId: '84422f10-4718-4f70-a51b-c9e586a0a38b' },
        { de: 'alt', word: 'alt', article: null, plural: null, en: 'old', wordId: 'cf1c85f6-8089-46af-b6b8-59ff7b8d9fdd' },
        { de: 'zusammen', exampleDe: 'Wir sprechen zusammen Deutsch.', word: 'zusammen', article: null, plural: null, en: 'together', wordId: 'ab3ffe19-9288-42ed-9d01-09e3f561e748' },
        { de: 'die Sprache', word: 'Sprache', article: 'die', plural: 'Sprachen', en: 'language', wordId: '5c6e3969-d15a-4f5c-bc7f-e8629801c2da' },
        { de: 'Deutsch', word: 'Deutsch', article: null, plural: null, en: 'German (language)', wordId: '2fd09a1f-cf75-4094-8296-3dc81e4967ab' },
        { de: 'Englisch', word: 'Englisch', article: null, plural: null, en: 'English (language)', wordId: '1104bcc7-93f1-432f-ae84-64850c0c5d7c' },
        { de: 'Arabisch', word: 'Arabisch', article: null, plural: null, en: 'Arabic (language)', wordId: '77f2d528-3578-46b0-8b35-f31e2d152799' },
        // `kommen aus` MOVED TO LEKTION 2 (round 17, DaF review #16, BLOCKER + MAJOR 3): L2's can-do
        // says „Ich kann sagen, woher ich komme“ and its graded Mitteilung asks for „Ihr Land und
        // Ihre Staatsangehörigkeit“, so the level has to teach the origin sentence in the Lektion
        // that promises it. This Lektion keeps using the verb — a Lektion may use anything an
        // EARLIER Wortfeld taught (RULE 5/RULE 20 read `taughtUpTo`) — and dialogue line 9 and the
        // Formular still do. `Marokko` stays here, where its dialogue line is.
        { de: 'Marokko', word: 'Marokko', article: null, plural: null, en: 'Morocco', wordId: '5396e33c-85f5-41db-84b2-3c9a6819cb1d' },
        { de: 'sprechen', word: 'sprechen', article: null, plural: null, en: 'to speak', wordId: 'bedd255d-fe20-4a60-a510-5be8413e5fcb' },
      ],
      dialog: {
        title: 'Ein Foto von zu Hause',
        setting: 'Lena sieht ein Foto auf Anas Handy.',

        settingEn: 'Lena sees a photo on Ana’s phone.',
        lines: [
          { speaker: 'Lena', de: 'Ana, ist das deine Familie?', en: 'Ana, is that your family?' },
          { speaker: 'Ana', de: 'Ja. Das sind meine Eltern und meine Geschwister: ein Bruder, eine Schwester.', en: 'Yes. Those are my parents and my siblings: a brother, a sister.' },
          { speaker: 'Lena', de: 'Wie alt ist er?', en: 'How old is he?' },
          { speaker: 'Ana', de: 'Er ist zwanzig. Sie ist noch jung.', en: 'He is twenty. She is still young.' },
          { speaker: 'Lena', de: 'Welche Sprachen sprechen deine Eltern?', en: 'Which languages do your parents speak?' },
          { speaker: 'Ana', de: 'Sie sprechen Arabisch und Deutsch.', en: 'They speak Arabic and German.' },
          { speaker: 'Lena', de: 'Spricht dein Bruder auch Englisch?', en: 'Does your brother speak English too?' },
          { speaker: 'Ana', de: 'Ja, er spricht Englisch und Deutsch.', en: 'Yes, he speaks English and German.' },
          { speaker: 'Lena', de: 'Hat dein Bruder einen Sohn oder eine Tochter?', en: 'Does your brother have a son or a daughter?' },
          // „Mein Mann und ich …“ made Ana married while the Formular of this very Lektion files her as
          // ledig (DaF review #5, MAJOR 12). der Mann stays covered through her sister's husband.
          { speaker: 'Ana', de: 'Eine Tochter, ein Baby. Der Mann von meiner Schwester kommt aus Marokko.', en: 'A daughter, a baby. My sister’s husband comes from Morocco.' },
        ],
      },
      pretest: {
        promptDe: 'Sprechen Sie über eine Person in Ihrer Familie.',
        promptEn: 'Say one sentence about a person in your family.',
        // Runde 12 hat „Mein Bruder ist zwanzig.“ (Possessivartikel → L12, RULE 15b) durch „Das ist
        // die Schwester. Sie ist zwanzig.“ ersetzt — und damit die ZAHL der falschen Person gegeben:
        // im Dialog dieser Lektion ist der BRUDER zwanzig, die Schwester ist „noch jung“
        // (DaF review #12, MAJOR 2; jetzt RULE 19). Der Bruder trägt die Zahl des Dialogs, „Er ist
        // Student.“ übt das Personalpronomen, das diese Lektion lehrt, und beides kommt ohne
        // Possessivartikel aus.
        model: 'Er ist zwanzig. Er spricht Arabisch und Deutsch.',
        accepted: ['Mein', 'Meine', 'Das ist', 'Er ist', 'Sie ist', 'Der Bruder', 'Die Schwester', 'Ich habe'],
      },
      notice: {
        formExamples: ['Das Kind ist jung. Es spricht Deutsch.', 'Wir sprechen Deutsch. Sprecht ihr auch Deutsch?', 'Das ist mein Bruder. Das ist meine Mutter.'],
        title: 'er, sie, es – die Personalpronomen',
        bodyDe: 'Pronomen richten sich normalerweise nach dem Nomen: der Bruder → **er**, die Schwester → **sie**, das Kind → **es**. Bei bekannten Personen ist auch er oder sie möglich. Das Kind heißt Paul. Er ist zwei. Plural: **wir**, **ihr**, **sie**. Höflich: **Sie** mit großem S (eine/mehrere Personen). Bei **sprechen** wechselt der Vokal: er **spricht** — mehr dazu in Lektion 7.',
        bodyEn: 'Normally a pronoun follows the noun’s article: der Bruder → **er**, die Schwester → **sie**, das Kind → **es**. A known person can also be referred to with er/sie. Example: Das Kind heißt Paul. Er ist zwei. For several people: **wir**, **ihr**, **sie**. Polite **Sie** has a capital S and addresses one person or several. **sprechen** changes its vowel: er **spricht** — more in Lesson 7.',
        // Arabic help: Codex's Modern Standard Arabic from bodyEn, re-derived 2026-11-19 after the marking fixes rewrote the English, checked by a blind back-translation.
        bodyAr: 'نختار الضمير عادةً حسب أداة الاسم الذي يأخذ الضمير مكانه: der Bruder → er، die Schwester → sie، das Kind → es. ويمكن أيضًا استخدام er/sie للإشارة إلى شخص معروف. مثال: «Das Kind heißt Paul». «Er ist zwei». لأكثر من شخص، استخدم wir، وihr، وsie. أما Sie بحرف S كبير، فتُستخدم بصيغة الاحترام لمخاطبة شخص واحد أو عدة أشخاص. يتغيّر حرف العلة في جذر الفعل sprechen: er spricht. المزيد في Lektion 7.',
        examples: ['Wie alt ist er?', 'Ja, er spricht Englisch und Deutsch.'],
        ruleSlug: 'personal-pronouns',
        // RULE 27: Checkpoint 1 reads an ad, so a Lektion before it works one through first.
        readingExample: {
          type: 'ad', title: 'Eine Anzeige: zusammen sprechen',
          text: 'Deutsch und Arabisch zusammen sprechen! Wir sind eine Familie aus Marokko. Wir wohnen in Bremen und sprechen Arabisch und Deutsch. Sprechen Sie auch Englisch? Telefonnummer: 0176 2468135.',
          questionDe: 'Woher kommt die Familie? Lesen Sie die Anzeige. Achten Sie auf „aus“.',
          questionEn: 'Where does the family come from? Read the ad. Look for “aus” (from).',
          answer: 'aus Marokko',
          explanationDe: 'Die Familie kommt aus Marokko und wohnt in Bremen. Die Anzeige nennt auch eine Telefonnummer.',
          explanationEn: 'The family comes from Morocco and lives in Bremen. The ad also gives a phone number.',
        },
      },
      phonetik: { focus: 'u und ü: Bruder [uː] – Brüder [yː] (lang), Mütter [ʏ] (kurz)', focusEn: 'u and ü: Bruder [uː] – Brüder [yː] (long), Mütter [ʏ] (short)', items: ['der BRU-der', 'die BRÜ-der', 'die MÜT-ter'] },
      hoeren: { kind: 'dictation', lines: [5, 7] },
      sprechen: {
        readAloud: [2, 3],
        open: {
          teil: 'Sprechen Teil 2',
          // Not „Geschwister? Sohn? Tochter?“: answering those needs haben + Akkusativ (L9, A1.2).
          promptDe: 'Fragen und antworten Sie zum Thema Familie: Wie alt? Woher? Welche Sprachen?',
          promptEn: 'Ask and answer questions about family: how old? where from? which languages?',
          hintWords: ['alt', 'kommen aus', 'sprechen'],
          // Sie — Teil 2 mit der fremden Mitkandidatin; das du im Dialog ist Lena↔Ana, nicht die Rolle des Lernenden.
          anrede: 'Sie',
          missionOrder: 5,
        },
      },
      schreiben: {
        kind: 'formular',
        taskKey: 'a11-l03',
        taskDe: 'Ana Chakiri ist ledig. Sie kommt aus Marokko und spricht Arabisch und Deutsch. Sie lernt Deutsch in der Sprachschule. Füllen Sie das Formular für den Sprachkurs aus.',
        taskEn: 'Ana Chakiri is single. She comes from Morocco and speaks Arabic and German. She is learning German at the language school. Fill in the form for the language course (first name, surname, marital status, languages, country).',
        fields: ['Vorname', 'Familienname', 'Familienstand', 'Sprachen', 'Land'],
        minWords: 5,
        maxWords: 40,
        sample: 'Vorname: Ana / Familienname: Chakiri / Familienstand: ledig / Sprachen: Arabisch, Deutsch / Land: Marokko',
      },
      links: { listeningExercise: null, readingOrder: 2 },
      practiceRule: { topics: ['personal-pronouns', 'verb-sein'], typedMin: 3 },
    },
    {
      nr: 4,
      id: 'a1.1-l04',
      slug: 'auf-dem-flohmarkt',
      flow: 'guided',
      guided: {
        read: {
          titleDe: 'Preise auf dem Flohmarkt',
          titleEn: 'Prices at the flea market',
          instructionDe: 'Lesen Sie das Schild. Tippen Sie auf ein Wort für seine Bedeutung.',
          instructionEn: 'Read the sign. Tap a word for its meaning.',
          series: {
            titleDe: 'Die Zahlen von 11 bis 100', titleEn: 'The numbers from 11 to 100',
            noteDe: 'Zuerst kommt die kleine Zahl, dann die große: 45 ist fünf-und-vierzig.', noteEn: 'The small number comes first, then the big one: 45 is fünfundvierzig (five-and-forty).',
            items: [{ label: '11', de: 'elf' }, { label: '12', de: 'zwölf' }, { label: '13', de: 'dreizehn' }, { label: '14', de: 'vierzehn' }, { label: '15', de: 'fünfzehn' }, { label: '16', de: 'sechzehn' }, { label: '17', de: 'siebzehn' }, { label: '18', de: 'achtzehn' }, { label: '19', de: 'neunzehn' }, { label: '20', de: 'zwanzig' }, { label: '21', de: 'einundzwanzig' }, { label: '30', de: 'dreißig' }, { label: '40', de: 'vierzig' }, { label: '45', de: 'fünfundvierzig' }, { label: '50', de: 'fünfzig' }, { label: '57', de: 'siebenundfünfzig' }, { label: '60', de: 'sechzig' }, { label: '70', de: 'siebzig' }, { label: '72', de: 'zweiundsiebzig' }, { label: '80', de: 'achtzig' }, { label: '84', de: 'vierundachtzig' }, { label: '90', de: 'neunzig' }, { label: '100', de: 'hundert' }],
          },
          text: 'Flohmarkt\nFrau Wolf: Wir verkaufen Uhren, Taschen, Rucksäcke, Stühle …\nWie viel kostet das? Der Preis in Euro:\nUhr: 10\nTasche: 5\nRucksack: 20\nWie viele Stühle kaufen Sie? Vier Stühle kosten zusammen nur 40 Euro!',
          questions: [
            {
              promptDe: 'Was kostet bei Frau Wolf fünf Euro? Wählen Sie.',
              promptEn: 'What costs five euros at Frau Wolf’s table? Choose.',
              options: ['The clock.', 'The backpack.', 'The bag.'],
              answer: 'The bag.',
              explanationDe: 'Auf dem Schild steht: Tasche: 5. Der Preis ist in Euro.',
              explanationEn: 'The sign says: Tasche (bag): 5. The price is in euros.',
            },
            {
              promptDe: 'Was kosten vier Stühle zusammen? Wählen Sie.',
              promptEn: 'What do four chairs cost altogether? Choose.',
              options: ['Twelve euros.', 'Forty euros.', 'Twenty euros.'],
              answer: 'Forty euros.',
              explanationDe: 'Auf dem Schild steht: Vier Stühle kosten zusammen nur 40 Euro.',
              explanationEn: 'The sign says that four chairs together cost only 40 euros.',
            },
          ],
        },
        chunks: [
          {
            from: 0,
            to: 2, meaningLines: 'e613df9b',
            meaning: {
              promptDe: 'Was sagt Frau Wolf? Wählen Sie die Bedeutung.',
              promptEn: 'What does Frau Wolf say? Choose the meaning.',
              options: ['It is a clock and costs eight euros.', 'It is a lamp and costs eighteen euros.', 'It is a lamp and costs eight euros.'],
              answer: 'It is a lamp and costs eight euros.',
            },
            say: {
              line: 0,
            },
          },
          {
            from: 2,
            to: 4, meaningLines: '89714fea',
            meaning: {
              promptDe: 'Was kostet der Tisch? Wählen Sie die Bedeutung.',
              promptEn: 'What does the table cost? Choose the meaning.',
              options: ['Fifty euros.', 'Fifteen euros.', 'Five euros.'],
              answer: 'Fifteen euros.',
            },
            say: {
              line: 2,
            },
          },
          {
            from: 4,
            to: 6, meaningLines: '91629a7e',
            meaning: {
              promptDe: 'Was sagt Tim über den Tisch? Wählen Sie die Bedeutung.',
              promptEn: 'What does Tim say about the table? Choose the meaning.',
              options: ['He thinks it is expensive.', 'He wants to buy it now.', 'He thinks it is too old.'],
              answer: 'He thinks it is expensive.',
            },
            say: {
              line: 4,
            },
          },
          {
            from: 6,
            to: 8, meaningLines: 'f3dc0e0e',
            meaning: {
              promptDe: 'Was kauft Tim? Wählen Sie die Bedeutung.',
              promptEn: 'What does Tim buy? Choose the meaning.',
              options: ['The table and the chair.', 'The chair and the lamp.', 'The lamp and the shelf.'],
              answer: 'The chair and the lamp.',
            },
            say: {
              line: 6,
            },
          },
          {
            from: 8,
            to: 10, meaningLines: 'bbd9aaa6',
            meaning: {
              promptDe: 'Was kostet das Regal? Wählen Sie die Bedeutung.',
              promptEn: 'What does the shelf cost? Choose the meaning.',
              options: ['Fifty euros.', 'Thirteen euros.', 'Thirty euros.'],
              answer: 'Thirty euros.',
            },
            say: {
              line: 8,
            },
          },
        ],
        // The final check (2026-11-19): the same flea-market stall, now as the learner themself. The thing
        // on the stall, its price and the total change on a retake; what the learner buys is their own
        // choice and must carry the article „kaufen" asks for (`thing`: „den Stuhl", the notice's chunk).
        check: {
          partner: 'Frau Wolf',
          open: {
            en: 'It’s your turn to shop at Frau Wolf’s stall. There’s time to think through each answer.',
            de: 'Jetzt kaufen Sie selbst am Stand von Frau Wolf ein. Sie haben Zeit, sich jede Antwort zu überlegen.',
          },
          passed: {
            en: 'You asked about furniture, understood prices and said what you were buying. You’ve put your German to use at the flea market.',
            de: 'Sie haben nach Möbeln gefragt, Preise verstanden und gesagt, was Sie kaufen. Sie haben Ihr Deutsch auf dem Flohmarkt angewendet.',
          },
          turns: [
            { canDo: 0, taskDe: 'Sie sehen etwas am Stand. Fragen Sie Frau Wolf, was das ist.', taskEn: 'You see something at the stall. Ask Frau Wolf what it is.', accepted: ['Was ist das?', 'Entschuldigung, was ist das?', 'Was ist denn das?', 'Was ist das hier?', 'Was ist das da?', 'Das hier, was ist das?'] },
            { canDo: 0, taskDe: 'Fragen Sie nach dem Preis.', taskEn: 'Ask what it costs.',
              variants: [
                { cue: { de: 'Das ist eine Uhr.', en: 'That is a clock.' }, accepted: ['Was kostet sie?', 'Was kostet die Uhr?', 'Wie viel kostet sie?', 'Wie viel Euro kostet sie?', 'Wie viel kostet die Uhr?', 'Wie viel Euro kostet die Uhr?', 'Was kostet das?', 'Wie viel kostet das?', 'Wie viel Euro kostet das?', 'Wie teuer ist sie?', 'Wie teuer ist die Uhr?', 'Wie teuer ist das?', 'Wie viel?'] },
                { cue: { de: 'Das ist ein Rucksack.', en: 'That is a rucksack.' }, accepted: ['Was kostet er?', 'Was kostet der Rucksack?', 'Wie viel kostet er?', 'Wie viel Euro kostet er?', 'Wie viel kostet der Rucksack?', 'Wie viel Euro kostet der Rucksack?', 'Was kostet das?', 'Wie viel kostet das?', 'Wie viel Euro kostet das?', 'Wie teuer ist er?', 'Wie teuer ist der Rucksack?', 'Wie teuer ist das?', 'Wie viel?'] },
                { cue: { de: 'Das ist ein Regal.', en: 'That is a shelf.' }, accepted: ['Was kostet es?', 'Was kostet das Regal?', 'Wie viel kostet es?', 'Wie viel Euro kostet es?', 'Wie viel kostet das Regal?', 'Wie viel Euro kostet das Regal?', 'Was kostet das?', 'Wie viel kostet das?', 'Wie viel Euro kostet das?', 'Wie teuer ist es?', 'Wie teuer ist das Regal?', 'Wie teuer ist das?', 'Wie viel?'] },
              ] },
            { canDo: 2, taskDe: 'Frau Wolf sagt den Preis. Schreiben Sie den Preis.', taskEn: 'Frau Wolf says the price. Write it down.',
              // Prices the reading's number list does not show (Claude score, 2026-11-25: 18, 45, 72 stood in it).
              variants: [{ listen: 'Sie kostet 36 Euro.' }, { listen: 'Er kostet 63 Euro.' }, { listen: 'Es kostet 98 Euro.' }] },
            // The task names the thing by its noun alone, so the learner gives it its own article (der Stuhl,
            // die Lampe, der Tisch): the Genus of this Lektion, not a copy of the task (DaF review 2026-11-19).
            { canDo: 1,
              variants: [
                { taskDe: 'Stuhl: Fragen Sie nach dem Preis.', taskEn: 'Chair (Stuhl): ask what it costs.', accepted: ['Was kostet der Stuhl?', 'Wie viel kostet der Stuhl?', 'Wie viel Euro kostet der Stuhl?', 'Wie teuer ist der Stuhl?', 'Und der Stuhl?', 'Und der Stuhl? Was kostet er?', 'Und was kostet der Stuhl?', 'Was kostet ein Stuhl?', 'Wie viel kostet ein Stuhl?', 'Wie teuer ist ein Stuhl?'] },
                { taskDe: 'Lampe: Fragen Sie nach dem Preis.', taskEn: 'Lamp (Lampe): ask what it costs.', accepted: ['Was kostet die Lampe?', 'Wie viel kostet die Lampe?', 'Wie viel Euro kostet die Lampe?', 'Wie teuer ist die Lampe?', 'Und die Lampe?', 'Und die Lampe? Was kostet sie?', 'Und was kostet die Lampe?', 'Was kostet eine Lampe?', 'Wie viel kostet eine Lampe?', 'Wie teuer ist eine Lampe?'] },
                { taskDe: 'Tisch: Fragen Sie nach dem Preis.', taskEn: 'Table (Tisch): ask what it costs.', accepted: ['Was kostet der Tisch?', 'Wie viel kostet der Tisch?', 'Wie viel Euro kostet der Tisch?', 'Wie teuer ist der Tisch?', 'Und der Tisch?', 'Und der Tisch? Was kostet er?', 'Und was kostet der Tisch?', 'Was kostet ein Tisch?', 'Wie viel kostet ein Tisch?', 'Wie teuer ist ein Tisch?'] },
              ] },
            // The total of the two things just asked about, before the learner says what they buy.
            { canDo: 2, taskDe: 'Frau Wolf sagt, was alles zusammen kostet. Schreiben Sie den Preis.', taskEn: 'Frau Wolf says what it all costs together. Write it down.',
              variants: [{ listen: 'Der Stuhl und die Uhr kosten zusammen 25 Euro.' }, { listen: 'Die Lampe und der Rucksack kosten zusammen 54 Euro.' }, { listen: 'Der Tisch und das Regal kosten zusammen 87 Euro.' }] },
            { canDo: 3, cue: { de: 'Was kaufen Sie?', en: 'What are you buying?' }, taskDe: 'Nennen Sie etwas, das Sie kaufen, in einem Satz.', taskEn: 'Name one thing you buy, in one sentence.', accepted: ['Ich kaufe …', 'Ich nehme …', 'Ich möchte …', 'Ich möchte … kaufen.', 'Ich möchte … nehmen.'], slot: 'thing',
              variants: [{ example: 'Ich kaufe den Stuhl und die Uhr.' }, { example: 'Ich kaufe den Rucksack und die Lampe.' }, { example: 'Ich kaufe das Regal und den Tisch.' }] },
          ],
          repeat: [
            { en: 'Part 1: the scene', de: 'Teil 1: die Szene' },
            { en: 'Part 1: the scene', de: 'Teil 1: die Szene' },
            { en: 'Part 2: the listening', de: 'Teil 2: das Hören' },
            [{ en: 'Part 1: the scene', de: 'Teil 1: die Szene' }, { en: 'Part 2: der, die, das', de: 'Teil 2: der, die, das' }],
          ],
        },
      },
      nextHook: {
        de: 'Vor dem Kurs packen Lena und Tim ihre Taschen aus. Aber wo ist das Wörterbuch?',
        en: 'Before class, Lena and Tim unpack their bags. But where is the dictionary?',
      },
      title: 'Auf dem Flohmarkt',
      situation: 'Einkaufen, Möbel und Preise',
      handlungsfeld: 'Einkaufen: nach Gegenständen und Preisen fragen',
      canDo: [
        // „was ein Gegenstand ist“ named the task in a word the Lektion never uses: the read-aloud
        // line 0 („Entschuldigung, was ist das?“) makes the learner ASK it, and the pool asks after
        // the price, but `Gegenstand` occurs in no input, so RULE 12 reported the line. The can-do
        // now quotes what is actually produced instead of the metalinguistic label.
        'Ich kann fragen, was etwas ist und was es kostet.',
        'Ich kann nach dem Preis fragen.',
        'Ich kann Preise bis hundert Euro verstehen.',
        'Ich kann sagen, was ich kaufe.',
      ],
      examTeile: ['Sprechen Teil 2'],
      grammarSlugs: ['nouns-gender', 'personal-pronouns'],
      primarySlug: 'nouns-gender',
      minutes: 15,
      wortfeld: [
        { de: 'der Tisch', word: 'Tisch', article: 'der', plural: 'Tische', en: 'table', wordId: 'c03b1f60-d02b-47ef-85cd-3cd1cdab0b1f' },
        { de: 'der Stuhl', word: 'Stuhl', article: 'der', plural: 'Stühle', en: 'chair', wordId: 'cee7d733-2f10-4eec-947c-e79c0318ed23' },
        { de: 'die Lampe', word: 'Lampe', article: 'die', plural: 'Lampen', en: 'lamp', wordId: 'e120babd-b682-48ba-9ee4-47b5ad07bc71' },
        { de: 'die Uhr', exampleDe: 'Die Uhr kostet zehn Euro.', word: 'Uhr', article: 'die', plural: 'Uhren', en: 'clock', wordId: 'e7525cfc-bf0a-4d96-ad93-eef3e71c187f' },
        { de: 'die Tasche', exampleDe: 'Die Tasche kostet fünf Euro.', word: 'Tasche', article: 'die', plural: 'Taschen', en: 'bag', wordId: '9e111e31-1e2f-47b3-a670-f18d2fd0faff' },
        { de: 'der Rucksack', exampleDe: 'Der Rucksack kostet zwanzig Euro.', word: 'Rucksack', article: 'der', plural: 'Rucksäcke', en: 'backpack', wordId: 'ba072910-dfb9-444b-a0de-ba29f90edadf' },
        // Ten numerals plus zählen filled 11 of 25 slots and none of them appeared in the Lektion
        // (the dialogue says acht, zwölf, fünfzehn, zwanzig, dreißig — all FUNCTION_WORDS anyway).
        // They are ONE entry now, exactly like L2's Zahlen 0–10, and the freed slots carry the
        // Flohmarkt lexis the situation actually needs (DaF review #2, L4).
        { de: 'die Zahlen 11–100', word: 'Zahlen 11–100', article: 'die', plural: '—', en: 'the numbers 11–100 (elf, zwölf … hundert)', meta: true, wordId: '112eb634-135f-4372-a74a-c60da86d1423' },
        { de: 'wie viel', word: 'wie viel', article: null, plural: null, en: 'how much', wordId: '80e786f9-8a29-45bd-862b-a498bc184c69' },
        { de: 'wie viele', exampleDe: 'Wie viele Stühle sind das? – Drei.', word: 'wie viele', article: null, plural: null, en: 'how many', wordId: 'c4fad330-3515-46b0-ad99-aa883e0ea764' },
        { de: 'der Flohmarkt', exampleDe: 'Das ist ein Flohmarkt. Ein Tisch kostet zehn Euro.', word: 'Flohmarkt', article: 'der', plural: 'Flohmärkte', en: 'flea market', wordId: '245c8937-50c0-491e-a297-5008748e085d' },
        { de: 'verkaufen', word: 'verkaufen', article: null, plural: null, en: 'to sell', wordId: 'b37ad662-f4b9-46c0-a53a-bc269a9e30a8' },
        // L4 teaches Genus and had NO neuter noun of its own, so the card reached forward to L5's
        // „das Buch“; das Regal is A1-Wortliste Flohmarkt lexis and carries the neuter (review #2, L4).
        { de: 'das Regal', word: 'Regal', article: 'das', plural: 'Regale', en: 'shelf', wordId: 'eea6452e-f5b9-40aa-b321-01377f8a0a76' },
        { de: 'der Euro', word: 'Euro', article: 'der', plural: 'Euro', en: 'euro', wordId: '34ee3fee-c37c-4ea0-8bb4-0732575da17b' },
        { de: 'der Preis', exampleDe: 'Der Preis ist zehn Euro.', word: 'Preis', article: 'der', plural: 'Preise', en: 'price', wordId: '34254aab-98aa-438b-a0e5-210c77d82596' },
        { de: 'kosten', word: 'kosten', article: null, plural: null, en: 'to cost', wordId: 'be28d780-b0e6-42c3-ae0f-ce0ff66d4501' },
        { de: 'kaufen', word: 'kaufen', article: null, plural: null, en: 'to buy', wordId: '40d30139-d09e-418e-bdab-6ddaa59b3e39' },
        { de: 'teuer', word: 'teuer', article: null, plural: null, en: 'expensive', wordId: 'b544de5a-1302-4af7-bee5-7eff09dadb02' },
        { de: 'machen', word: 'machen', article: null, plural: null, en: 'to do, to make', wordId: 'f0015482-c8fb-4a29-a181-39c041cdb310' },
      ],
      dialog: {
        title: 'Am Stand',
        setting: 'Tim sucht Möbel für sein Zimmer. Frau Wolf verkauft.',

        settingEn: 'Tim is looking for furniture for his room. Frau Wolf is selling.',
        lines: [
          { speaker: 'Tim', de: 'Entschuldigung, was ist das?', en: 'Excuse me, what is that?' },
          { speaker: 'Frau Wolf', de: 'Das ist eine Lampe. Sie kostet acht Euro.', en: 'That is a lamp. It costs eight euros.' },
          { speaker: 'Tim', de: 'Und der Tisch? Was kostet er?', en: 'And the table? What does it cost?' },
          { speaker: 'Frau Wolf', de: 'Der Tisch kostet fünfzehn Euro.', en: 'The table costs fifteen euros.' },
          { speaker: 'Tim', de: 'Das ist teuer. Und der Stuhl?', en: 'That is expensive. And the chair?' },
          { speaker: 'Frau Wolf', de: 'Der Stuhl kostet zwölf Euro.', en: 'The chair costs twelve euros.' },
          { speaker: 'Tim', de: 'Ich kaufe den Stuhl und die Lampe.', en: 'I will buy the chair and the lamp.' },
          { speaker: 'Frau Wolf', de: 'Das macht zusammen zwanzig Euro.', en: 'That comes to twenty euros altogether.' },
          // „Preise bis hundert Euro“ needs a price above twenty somewhere in the input (DaF review #2, L4).
          { speaker: 'Tim', de: 'Und das Regal? Kostet es fünfzig Euro?', en: 'And the shelf? Does it cost fifty euros?' },
          { speaker: 'Frau Wolf', de: 'Nein, das Regal kostet dreißig Euro.', en: 'No, the shelf costs thirty euros.' },
        ],
      },
      pretest: {
        promptDe: 'Fragen Sie nach dem Preis von einem Stuhl.',
        promptEn: 'Ask what a chair costs.',
        model: 'Was kostet der Stuhl?',
        accepted: ['Was kostet', 'Wie viel kostet', 'Wie teuer ist'],
      },
      notice: {
        title: 'Jedes Nomen hat ein Genus',
        bodyDe: 'Jedes Nomen hat ein Genus: **der** Tisch, **die** Lampe, **das** Regal. Die Bedeutung zeigt das Genus nicht sicher. Lernen Sie Nomen mit Artikel und Plural: der Tisch, die Tische; die Lampe, die Lampen. Im Plural haben alle Nomen **die**. Nach **kaufen** wird **der** zu **den**: Ich kaufe **den** Stuhl. Hier ein fester Ausdruck; die Regel (Akkusativ) kommt in A1.2.',
        bodyEn: 'Every German noun has a gender, and its article shows it: **der** Tisch (masculine), **die** Lampe (feminine), **das** Regal (neuter). The gender of a thing usually cannot be guessed from its meaning, so learn each noun with its article and its plural: der Tisch, die Tische; die Lampe, die Lampen. In the plural, every noun takes **die**. For now: after **kaufen** (to buy), **der** becomes **den** – **Ich kaufe den Stuhl.** The rule behind this (Akkusativ) comes in A1.2.',
        // Arabic help (2026-11-19): Codex's Modern Standard Arabic from bodyEn, checked by a blind back-translation.
        bodyAr: 'لكل اسم ألماني جنس نحوي، وتُظهره أداته: der Tisch (مذكر)، die Lampe (مؤنث)، das Regal (محايد). عادةً لا يمكن تخمين جنس اسم الشيء من معناه، لذا تعلّم كل اسم مع أداته وصيغة جمعه: der Tisch, die Tische; die Lampe, die Lampen. في الجمع، تأتي die مع كل الأسماء. اتبع هذا النموذج الآن: بعد kaufen (يشتري)، تتحول der إلى den: «Ich kaufe den Stuhl». ستتعلّم سبب هذا التغيير عند دراسة حالة النصب (Akkusativ) في A1.2.',
        examples: ['Das ist eine Lampe. Sie kostet acht Euro.', 'Der Tisch kostet fünfzehn Euro.'],
        ruleSlug: 'nouns-gender',
      },
      phonetik: { focus: 'Der Diphthong eu in Euro und teuer', focusEn: 'The diphthong eu in Euro and teuer', items: ['EU-ro', 'TEU-er', 'NEUN'] },
      hoeren: { kind: 'dictation', lines: [3, 7] },
      sprechen: {
        readAloud: [0, 2],
        open: {
          teil: 'Sprechen Teil 2',
          promptDe: 'Fragen Sie am Stand nach einem Preis und reagieren Sie auf die Antwort.',
          promptEn: 'At a market stall, ask for the price of something and react to the answer.',
          hintWords: ['kosten', 'Euro', 'teuer'],
          // Sie — Informationen zum Preis: Sprechen Teil 2.
          anrede: 'Sie',
          missionOrder: 2,
        },
      },
      schreiben: {
        kind: 'mitteilung',
        taskKey: 'a11-l04',
        taskDe: 'Sie sind auf dem Flohmarkt. Schreiben Sie Lena eine Nachricht. Beginnen Sie mit einer Anrede und schließen Sie mit einem Gruß.',
        taskEn: 'You are at the flea market. Write a message to Lena. Open with a greeting and close with a sign-off. Cover three points: what you are buying; what it costs; when you are coming.',
        leitpunkte: ['Was Sie kaufen', 'Was es kostet', 'Wann Sie kommen'],
        minWords: 25,
        maxWords: 45,
        // 34 Wörter, alle drei Leitpunkte (kaufen / kostet / treffen). Bestimmte Artikel statt
        // „einen Stuhl“: der unbestimmte Artikel ist Lektion 6 (RULE 15b). ROUND 14: `Heute`, `uns`
        // und `Um` sind raus — alle drei lehrt der Kurs erst später, und ein Mustertext wird mit
        // demselben Maßstab gemessen wie ein Poolitem (RULE 20).
        // ROUND 15 (DaF review #14, BLOCKER 1): der dritte Leitpunkt heißt „Wann Sie kommen“ und der
        // Mustertext BEANTWORTET ihn wieder — „Wir kommen morgen.“ Runde 14 hatte „Wann treffen wir
        // Ana?“ geschrieben: eine Frage ohne Zeitangabe, also keine Antwort. `morgen` lehrt L1 als
        // „Bis morgen“, `kommen` L3; `treffen`, `uns` und `um` lehrt A1.1 bis hierher nicht.
        starters: ['Hallo Lena!', 'Wir kaufen …', 'Der Stuhl kostet … Euro.', 'Das ist nicht teuer.', 'Tschüss,'],
        sample: 'Hallo Lena! Der Flohmarkt ist gut. Wir kaufen den Stuhl und die Lampe. Der Stuhl kostet zwölf Euro und die Lampe kostet acht Euro. Das ist nicht teuer. Wir kommen morgen. Tschüss, Tim',
      },
      links: { listeningExercise: 1, readingOrder: 4 },
      practiceRule: { topics: ['nouns-gender', 'numbers'], topicMin: { numbers: 3 }, typedMin: 3, mustCover: ['den'] },
    },
    {
      nr: 5,
      id: 'a1.1-l05',
      slug: 'im-klassenzimmer',
      flow: 'guided',
      guided: {
        read: {
          titleDe: 'Tims Zimmer',
          titleEn: 'Tim’s room',
          instructionDe: 'Tim schickt Lena ein Foto und schreibt. Lesen Sie die Nachricht. Tippen Sie auf ein Wort für seine Bedeutung.',
          instructionEn: 'Tim sends Lena a photo and writes to her. Read the message. Tap a word for its meaning.',
          text: 'Hallo Lena!\nDas ist mein Zimmer. Die Wohnung ist alt, aber das Zimmer ist gut.\nDie Tür ist braun und das Fenster ist weiß.\nDer Stuhl ist auch braun. Das Bild ist da: Es ist blau.\nIch habe eine Tafel für Deutsch. Sie ist grün.\nPapier, ein Buch und ein Kugelschreiber sind auch da.\nKommst du morgen? Dann sprechen wir zusammen Deutsch.\nTschüss, Tim',
          questions: [
            {
              promptDe: 'Welche Farbe hat die Tür in Tims Zimmer? Wählen Sie die richtige Antwort.',
              promptEn: 'What colour is the door in Tim’s room? Choose the right answer.',
              options: ['It is white.', 'It is green.', 'It is brown.'],
              answer: 'It is brown.',
              explanationDe: 'Tim schreibt: Die Tür ist braun. Weiß ist das Fenster, grün ist die Tafel.',
              explanationEn: 'Tim writes that the door is brown. The window is white and the board is green.',
            },
            {
              promptDe: 'Was möchte Tim morgen mit Lena machen? Wählen Sie die richtige Antwort.',
              promptEn: 'What would Tim like to do with Lena tomorrow? Choose the right answer.',
              options: ['Speak German together.', 'Buy a picture together.', 'Sell his old chair.'],
              answer: 'Speak German together.',
              explanationDe: 'Tim schreibt: Kommst du morgen? Dann sprechen wir zusammen Deutsch.',
              explanationEn: 'Tim asks whether Lena is coming tomorrow, and says they will then speak German together.',
            },
          ],
        },
        chunks: [
          {
            from: 0,
            to: 2, meaningLines: '467c08c0',
            meaning: {
              promptDe: 'Was möchte Lena wissen? Wählen Sie die Bedeutung.',
              promptEn: 'What does Lena want to know? Choose the meaning.',
              options: ['What the dictionary costs.', 'Where the dictionary is.', 'Whose dictionary it is.'],
              answer: 'Where the dictionary is.',
            },
            say: {
              line: 1,
            },
          },
          {
            from: 2,
            to: 4, meaningLines: '09427bc3',
            meaning: {
              promptDe: 'Was sagt Tim über die Schere und das Lineal? Wählen Sie die Bedeutung.',
              promptEn: 'What does Tim say about the scissors and the ruler? Choose the meaning.',
              options: ['The scissors are here, and so is the ruler.', 'The scissors are here, but the ruler is not.', 'Lena has the scissors, and Tim has the ruler.'],
              answer: 'The scissors are here, and so is the ruler.',
            },
            say: {
              line: 2,
            },
          },
          {
            from: 4,
            to: 6, meaningLines: 'ecd498a6',
            meaning: {
              promptDe: 'Welche Farben nennt Tim? Wählen Sie die Bedeutung.',
              promptEn: 'Which colours does Tim name? Choose the meaning.',
              options: ['The pen is black and the pencil is blue.', 'The pen is yellow and the pencil is black.', 'The pen is blue and the pencil is yellow.'],
              answer: 'The pen is blue and the pencil is yellow.',
            },
            say: {
              line: 4,
            },
          },
          {
            from: 6,
            to: 8, meaningLines: '8e5444c0',
            meaning: {
              promptDe: 'Was sagt Tim über das Heft? Wählen Sie die Bedeutung.',
              promptEn: 'What does Tim say about the exercise book? Choose the meaning.',
              options: ['It is red, just as Lena thinks.', 'It is not red but green.', 'It is not his exercise book at all.'],
              answer: 'It is not red but green.',
            },
            say: {
              line: 7,
            },
          },
          {
            from: 8,
            to: 10, meaningLines: '42bd6012',
            meaning: {
              promptDe: 'Was sagt Tim über das Bild? Wählen Sie die Bedeutung.',
              promptEn: 'What does Tim say about the picture? Choose the meaning.',
              options: ['It is blue, and it is for his room.', 'It is green, and it is for Lena.', 'It is black, and it is for the course.'],
              answer: 'It is blue, and it is for his room.',
            },
            say: {
              line: 9,
            },
          },
        ],
        // The final check (2026-11-19): before the course, with Lena, as the learner themself. Every thing
        // is named with its own article (`object`: „Das ist ein Heft", not „eine Heft") — the rule of this
        // Lektion; the thing asked about changes on a retake, and with it the pronoun of the answer.
        check: {
          partner: 'Lena',
          open: {
            en: 'Before class begins, you’ll chat with Lena about your things. A few simple words can get a conversation going.',
            de: 'Bevor der Kurs beginnt, sprechen Sie mit Lena über Ihre Sachen. Schon ein paar einfache Wörter bringen ein Gespräch in Gang.',
          },
          passed: {
            en: 'You named things and colours and asked and answered questions with Lena. You’ve brought your own German into the classroom.',
            de: 'Sie haben Dinge und Farben benannt und mit Lena Fragen gestellt und beantwortet. Sie haben sich mit Ihrem Deutsch im Klassenzimmer eingebracht.',
          },
          turns: [
            // „Das ist …" names one thing, „Das sind …" more than one (`count`, DaF review 2026-11-19).
            { canDo: 0, cue: { de: 'Was ist das?', en: 'What is that?' }, taskDe: 'Wählen Sie etwas aus Ihrer Tasche. Lena fragt, was das ist. Antworten Sie mit einem Satz.', taskEn: 'Choose something from your bag, one thing or more. Lena asks what it is. Answer in one sentence.', accepted: [{ frame: 'Das ist …', slot: 'object', count: 'one' }, { frame: 'Das sind …', slot: 'object', count: 'many' }, { frame: 'Das hier ist …', slot: 'object', count: 'one' }, { frame: 'Hier ist …', slot: 'object', count: 'one' }, { frame: 'Hier sind …', slot: 'object', count: 'many' }], slot: 'object', example: 'Das ist mein Wörterbuch.' },
            { canDo: 1, taskDe: 'Antworten Sie mit hier oder da.',
              variants: [
                { cue: { de: 'Wo ist dein Wörterbuch?', en: 'Where is your dictionary?' }, taskEn: 'Answer with hier (here) or da (there).', accepted: ['Es ist hier.', 'Es ist da.', 'Das ist hier.', 'Das ist da.', 'Hier.', 'Da.'], nounFor: { Es: ['Mein Wörterbuch', 'Das Wörterbuch'] } },
                { cue: { de: 'Wo ist deine Schere?', en: 'Where are your scissors?' }, taskEn: 'Answer with hier (here) or da (there).', accepted: ['Sie ist hier.', 'Sie ist da.', 'Die ist hier.', 'Die ist da.', 'Hier.', 'Da.'], nounFor: { Sie: ['Meine Schere', 'Die Schere'] } },
                { cue: { de: 'Wo ist dein Stift?', en: 'Where is your pen?' }, taskEn: 'Answer with hier (here) or da (there).', accepted: ['Er ist hier.', 'Er ist da.', 'Der ist hier.', 'Der ist da.', 'Hier.', 'Da.'], nounFor: { Er: ['Mein Stift', 'Der Stift'] } },
              ] },
            { canDo: 1,
              variants: [
                { taskDe: 'Sie suchen Ihren Stift. Fragen Sie Lena: wo?', taskEn: 'You are looking for your pen. Ask Lena where it is.', accepted: ['Wo ist mein Stift?', 'Wo ist der Stift?'] },
                { taskDe: 'Sie suchen Ihr Heft. Fragen Sie Lena: wo?', taskEn: 'You are looking for your exercise book. Ask Lena where it is.', accepted: ['Wo ist mein Heft?', 'Wo ist das Heft?'] },
                { taskDe: 'Sie suchen Ihre Schere. Fragen Sie Lena: wo?', taskEn: 'You are looking for your scissors. Ask Lena where they are.', accepted: ['Wo ist meine Schere?', 'Wo ist die Schere?'] },
              ] },
            { canDo: 2, taskDe: 'Antworten Sie mit einem Satz.', slot: 'color', slotWords: CHECK_COLORS,
              variants: [
                { cue: { de: 'Welche Farbe hat dein Heft?', en: 'What colour is your exercise book?' }, taskEn: 'Say what colour your exercise book is, in one sentence.', accepted: ['Es ist …', 'Das ist …', 'Es hat die Farbe …'], nounFor: { Es: ['Mein Heft', 'Das Heft'] }, example: 'Es ist grün.' },
                { cue: { de: 'Welche Farbe hat deine Tasche?', en: 'What colour is your bag?' }, taskEn: 'Say what colour your bag is, in one sentence.', accepted: ['Sie ist …', 'Die ist …', 'Sie hat die Farbe …'], nounFor: { Sie: ['Meine Tasche', 'Die Tasche'] }, example: 'Sie ist schwarz.' },
                { cue: { de: 'Welche Farbe hat dein Stift?', en: 'What colour is your pen?' }, taskEn: 'Say what colour your pen is, in one sentence.', accepted: ['Er ist …', 'Der ist …', 'Er hat die Farbe …'], nounFor: { Er: ['Mein Stift', 'Der Stift'] }, example: 'Er ist blau.' },
              ] },
            { canDo: 3, slot: 'color', slotWords: CHECK_COLORS,
              variants: [
                { taskDe: 'Und Lenas Tasche? Fragen Sie nach der Farbe.', taskEn: 'Now ask Lena about the colour of her bag.', accepted: ['Welche Farbe hat deine Tasche?', 'Welche Farbe hat die Tasche?', 'Ist deine Tasche …?', 'Ist die Tasche …?', 'Deine Tasche? Welche Farbe hat sie?', 'Deine Tasche, welche Farbe hat sie?'] },
                { taskDe: 'Und Lenas Stift? Fragen Sie nach der Farbe.', taskEn: 'Now ask Lena about the colour of her pen.', accepted: ['Welche Farbe hat dein Stift?', 'Welche Farbe hat der Stift?', 'Ist dein Stift …?', 'Ist der Stift …?', 'Dein Stift? Welche Farbe hat er?', 'Dein Stift, welche Farbe hat er?'] },
                { taskDe: 'Und Lenas Buch? Fragen Sie nach der Farbe.', taskEn: 'Now ask Lena about the colour of her book.', accepted: ['Welche Farbe hat dein Buch?', 'Welche Farbe hat das Buch?', 'Ist dein Buch …?', 'Ist das Buch …?', 'Dein Buch? Welche Farbe hat es?', 'Dein Buch, welche Farbe hat es?'] },
              ] },
          ],
          repeat: [
            [{ en: 'Part 1: the words', de: 'Teil 1: die Wörter' }, { en: 'Part 2: der, die, das', de: 'Teil 2: der, die, das' }],
            { en: 'Part 1: the scene', de: 'Teil 1: die Szene' },
            [{ en: 'Part 1: the words', de: 'Teil 1: die Wörter' }, { en: 'Part 1: the scene', de: 'Teil 1: die Szene' }],
            { en: 'Part 1: the scene', de: 'Teil 1: die Szene' },
          ],
        },
      },
      nextHook: {
        de: 'Ana hat Arbeit! Morgen ist ihr erster Tag im Büro. Was braucht sie dort?',
        en: 'Ana has a job! Tomorrow is her first day at the office. What does she need there?',
      },
      title: 'Im Klassenzimmer',
      situation: 'Gegenstände und Farben',
      handlungsfeld: 'Lernen und Bildung: Gegenstände im Kurs benennen',
      canDo: [
        'Ich kann Gegenstände im Kursraum benennen.',
        'Ich kann fragen, wo etwas ist, und mit „hier“ oder „da“ antworten.',
        'Ich kann Farben nennen.',
        'Ich kann einfache Fragen im Kurs stellen.',
      ],
      examTeile: ['Sprechen Teil 2'],
      grammarSlugs: ['definite-articles', 'nouns-gender'],
      primarySlug: 'definite-articles',
      minutes: 15,
      wortfeld: [
        { de: 'das Buch', word: 'Buch', article: 'das', plural: 'Bücher', en: 'book', wordId: '1b45946d-ed74-4e8a-b8e3-78f27639e657' },
        { de: 'das Heft', word: 'Heft', article: 'das', plural: 'Hefte', en: 'exercise book', wordId: 'b1e6ebea-f728-41ae-82b5-74630aa2d463' },
        { de: 'der Stift', word: 'Stift', article: 'der', plural: 'Stifte', en: 'pen', wordId: 'de4bcb35-dabf-4017-84c9-c6910a82e774' },
        { de: 'der Bleistift', word: 'Bleistift', article: 'der', plural: 'Bleistifte', en: 'pencil', wordId: '857849c9-5da7-411c-bc9c-0b5766694014' },
        { de: 'der Kugelschreiber', exampleDe: 'Der Kugelschreiber ist blau.', word: 'Kugelschreiber', article: 'der', plural: 'Kugelschreiber', en: 'ballpoint pen', wordId: 'd862aa1f-12c2-4ea1-9479-529b82466b82' },
        { de: 'das Lineal', word: 'Lineal', article: 'das', plural: 'Lineale', en: 'ruler', wordId: 'bf76aa3d-3725-45de-992a-3a4ec47ef22e' },
        { de: 'die Schere', word: 'Schere', article: 'die', plural: 'Scheren', en: 'scissors', wordId: 'ea766d6a-4335-437e-96fe-7be94fcbbc0b' },
        { de: 'das Papier', exampleDe: 'Das Papier ist weiß.', word: 'Papier', article: 'das', plural: 'Papiere', en: 'paper', wordId: '1824e1ce-6c7e-4835-b429-744e5190e427' },
        { de: 'die Tafel', exampleDe: 'Die Tafel ist grün.', word: 'Tafel', article: 'die', plural: 'Tafeln', en: 'blackboard', wordId: 'dac0b162-56bd-430c-aeba-61638d7f5b5c' },
        { de: 'die Tür', exampleDe: 'Die Tür ist braun.', word: 'Tür', article: 'die', plural: 'Türen', en: 'door', wordId: '3230fcc5-e7b4-4725-8ad0-82a8b07f513f' },
        { de: 'das Fenster', exampleDe: 'Das Fenster ist weiß.', word: 'Fenster', article: 'das', plural: 'Fenster', en: 'window', wordId: '4ab2f19d-9398-4738-ab8c-0521d9eb9b42' },
        { de: 'das Wörterbuch', word: 'Wörterbuch', article: 'das', plural: 'Wörterbücher', en: 'dictionary', wordId: 'abc566d0-3ab7-4aec-bbc5-8f6b77ad484b' },
        // Grundschulwortschatz (Mäppchen, Spitzer, Radiergummi, Kreide) replaced by the Wohnen lexis
        // the Goethe A1 Wortliste and SD1 Lesen Teil 2 actually use (DaF review, L5).
        { de: 'das Zimmer', word: 'Zimmer', article: 'das', plural: 'Zimmer', en: 'room', wordId: '7c015007-2252-43ae-9c30-9ac8a82c9831' },
        { de: 'die Wohnung', exampleDe: 'Die Wohnung ist hier.', word: 'Wohnung', article: 'die', plural: 'Wohnungen', en: 'flat, apartment', wordId: 'd46d546b-f0f1-4cab-818e-0e99a09b355d' },
        { de: 'der Schlüssel', word: 'Schlüssel', article: 'der', plural: 'Schlüssel', en: 'key', wordId: '1b3689de-3eee-4947-8ddd-c1b4fcada95b' },
        { de: 'das Bild', word: 'Bild', article: 'das', plural: 'Bilder', en: 'picture', wordId: '358ec9f0-c571-453a-a5c5-7e88ef81d1b8' },
        { de: 'die Farbe', word: 'Farbe', article: 'die', plural: 'Farben', en: 'colour', field: true, wordId: '9a35fe92-fc2d-42af-a718-7c6cf48a9984' },
        { de: 'rot', word: 'rot', article: null, plural: null, en: 'red', wordId: 'fd89afcf-f470-4427-8ab4-d88fb9d35c06' },
        { de: 'blau', word: 'blau', article: null, plural: null, en: 'blue', wordId: 'f5d65f53-08bd-40ec-b859-16ebe6143ba8' },
        { de: 'grün', word: 'grün', article: null, plural: null, en: 'green', wordId: 'a86cb4d8-541f-4335-bff1-150dac102f32' },
        { de: 'gelb', word: 'gelb', article: null, plural: null, en: 'yellow', wordId: 'ff86b605-e582-4f04-b5c4-27d5e494bb4f' },
        { de: 'schwarz', word: 'schwarz', article: null, plural: null, en: 'black', wordId: 'fc5c8341-a794-4c0a-a81b-7bd4a0082470' },
        { de: 'weiß', exampleDe: 'Das Heft ist weiß.', word: 'weiß', article: null, plural: null, en: 'white', wordId: 'aaf238a5-d301-4ba3-953c-436fb603f6dc' },
        { de: 'braun', exampleDe: 'Der Tisch ist braun.', word: 'braun', article: null, plural: null, en: 'brown', wordId: '81f06668-01d2-4e8d-aff7-5d8fc0f6b9b1' },
      ],
      dialog: {
        title: 'Vor dem Kurs',
        setting: 'Lena und Tim packen ihre Taschen aus.',

        settingEn: 'Lena and Tim unpack their bags.',
        lines: [
          { speaker: 'Lena', de: 'Tim, wo ist das Wörterbuch?', en: 'Tim, where is the dictionary?' },
          { speaker: 'Tim', de: 'Das Wörterbuch ist hier. Der Stift ist da.', en: 'The dictionary is here. The pen is there.' },
          { speaker: 'Lena', de: 'Und die Schere? Wo ist sie?', en: 'And the scissors? Where are they?' },
          { speaker: 'Tim', de: 'Die Schere ist hier. Das Lineal auch.', en: 'The scissors are here. The ruler too.' },
          { speaker: 'Lena', de: 'Ist der Stift blau oder schwarz?', en: 'Is the pen blue or black?' },
          { speaker: 'Tim', de: 'Der Stift ist blau, der Bleistift ist gelb.', en: 'The pen is blue, the pencil is yellow.' },
          { speaker: 'Lena', de: 'Und das Heft? Ist es rot?', en: 'And the exercise book? Is it red?' },
          { speaker: 'Tim', de: 'Nein, das Heft ist grün.', en: 'No, the exercise book is green.' },
          // Zimmer, Schlüssel and Bild were flashcards only; the last two lines bring them into the
          // input, which is what the Wohnen can-do needs (DaF review #2, L5 and §A).
          // `die Farbe` is a FIELD of the graded Formular of this Lektion („Farbe: grün“) and stood
          // on no input surface — the dialogue named seven colours and never the word (round 18,
          // DaF review #17, Minor 15 / RULE 23b, hard 0). Index 8 is in neither window ([1,5]
          // dictation, [4,7] read-aloud), so nothing else moves.
          // ROUND 19 (DaF review #18, Minor 20): round 18 wrote „Und die Farbe vom Bild?“ — spoken,
          // correct German, and a Dativ (`vom` = von dem) in the Lektion whose notice defers the
          // Dativ to A1.2, put there only so that `Farbe` had a surface. The question is now asked
          // the way this Lektion asks everything (Wo ist …? Ist … blau?), with no case the level
          // has not taught. ROUND 20 (DaF review #19, Minor 26): round 19 wrote „Ist die Farbe
          // blau?“ — grammatical, and a sentence nobody says (one asks „Ist es blau?“); it showed
          // that `Farbe` had to go in. The question is now the one in which the colour IS the
          // topic: „Welche Farbe hat das Bild?“ — Tim: „Es ist blau.“ `welche` and `hat` are
          // function words the level counts as taught from L1 (`FUNCTION_WORDS`, top of this
          // file); `hat` here is input, not production — index 8 is in neither window ([1,5]
          // dictation, [4,7] read-aloud), and the L8 notice teaches the chunk before L9 owns the
          // verb (file header).
          // Nine words each (counted 2026-09-14), two sentences each; Tim's answer keeps `das Bild`
          // as its second surface.
          // `der Schlüssel` keeps its line; `in der Tasche` is the one Dativ the line always had,
          // and the setting („packen ihre Taschen aus“) carries `die Tasche` as well.
          // Lena asks Tim two things and Tim answers both (review of 2492a424: she asked and answered herself).
          { speaker: 'Lena', de: 'Wo ist mein Schlüssel? Welche Farbe hat das Bild für dein Zimmer?', en: 'Where is my key? What colour is the picture for your room?' },
          { speaker: 'Tim', de: 'Er ist hier. Das Bild ist blau. Es ist für mein Zimmer.', en: 'It is here. The picture is blue. It is for my room.' },
        ],
      },
      pretest: { promptDe: 'Fragen Sie, wo das Buch ist.', promptEn: 'Ask where the book is.', model: 'Wo ist das Buch?', accepted: ['Wo ist', 'Wo sind'] },
      notice: {
        title: 'der, die, das – der bestimmte Artikel',
        bodyDe: 'Der bestimmte Artikel zeigt: Wir wissen, welche Sache gemeint ist. **der** (maskulin), **die** (feminin), **das** (neutral), im Plural für alle drei **die**: die Bücher. Zuerst antworten Sie mit **hier** oder **da**. Sätze wie *auf dem Tisch* (Dativ) folgen in A1.2.',
        bodyEn: 'The definite article ("the") means both speakers know which thing is meant: **der** with masculine, **die** with feminine, **das** with neuter nouns – and in the plural always **die**: **die Bücher**. For now, answer **Wo ist …?** with **hier** (here) or **da** (there): **Das Wörterbuch ist hier. Der Stift ist da.** Phrases like *auf dem Tisch* (on the table) change the article again; that pattern (Dativ) is A1.2.',
        // Arabic help (2026-11-19): Codex's Modern Standard Arabic from bodyEn, checked by a blind back-translation.
        bodyAr: 'أداة التعريف («الـ») تعني أن المتحدثين يعرفان أيّ شيء مقصود: der مع الأسماء المذكرة، die مع المؤنثة، das مع المحايدة، وفي الجمع دائمًا die: «die Bücher». أجب الآن عن «Wo ist …?» بكلمة hier (هنا) أو da (هناك): «Das Wörterbuch ist hier» و«Der Stift ist da». عبارات مثل auf dem Tisch (على الطاولة) تغيّر الأداة مرة أخرى؛ ستتعلّم هذا النمط (Dativ) في A1.2.',
        examples: ['Das Wörterbuch ist hier. Der Stift ist da.', 'Die Schere ist hier. Das Lineal auch.'],
        ruleSlug: 'definite-articles',
      },
      phonetik: { focus: 'sch – s – z: Schere, sechs, zehn', focusEn: 'sch – s – z: Schere, sechs, zehn', items: ['SCHE-re', 'SECHS', 'ZEHN'] },
      hoeren: { kind: 'dictation', lines: [1, 5] },
      sprechen: {
        readAloud: [4, 7],
        open: {
          teil: 'Sprechen Teil 2',
          promptDe: 'Fragen und antworten Sie zum Thema Kursraum: Buch? Tafel? Farbe?',
          promptEn: 'Ask and answer questions about the classroom: the book? the board? the colour?',
          hintWords: ['der Stift', 'die Tafel', 'blau'],
          // Sie — Teil 2 mit einer fremden Mitkandidatin im Prüfungsraum.
          anrede: 'Sie',
          missionOrder: 3,
        },
      },
      schreiben: {
        kind: 'formular',
        taskKey: 'a11-l05',
        taskDe: 'Lena Brandt ist im Kurs A1. Ihr Kurs ist in Zimmer 12. Auf dem Tisch sind ein Wörterbuch und ein Heft. Das Heft ist grün. Füllen Sie die Liste für das Kursmaterial aus.',
        taskEn: 'Lena Brandt is in course A1. Her course is in room 12. On the table there are a dictionary and an exercise book. The exercise book is green. Fill in the list of course materials (name, course, room, material, colour).',
        fields: ['Name', 'Kurs', 'Zimmer', 'Material', 'Farbe'],
        minWords: 5,
        maxWords: 40,
        sample: 'Name: Lena Brandt / Kurs: A1 / Zimmer: 12 / Material: Wörterbuch, Heft / Farbe: grün',
      },
      links: { listeningExercise: null, readingOrder: 7 },
      practiceRule: { topics: ['definite-articles', 'personal-pronouns', 'verb-sein'], topicMin: { 'personal-pronouns': 2, 'verb-sein': 1 }, typedMin: 3 },
    },
    {
      nr: 6,
      id: 'a1.1-l06',
      slug: 'der-erste-tag-im-buero',
      flow: 'guided',
      guided: {
        read: {
          titleDe: 'Eine Nachricht von der Chefin',
          titleEn: 'A note from the boss',
          instructionDe: 'Ana findet im Büro eine Nachricht. Lesen Sie die Nachricht. Tippen Sie auf ein Wort für seine Bedeutung.',
          instructionEn: 'Ana finds a note in the office. Read the note. Tap a word for its meaning.',
          text: 'Guten Morgen, Ana! Willkommen im Büro!\nIch bin Frau Berg, Ihre Chefin. Der Chef vom Amt kommt um zehn.\nIhr Kollege ist Ingenieur. Ihre Kollegin ist auch Ingenieurin.\nSie haben noch kein Handy. Die Firma Thomas verkauft Handys.\nUm elf kommt ein Verkäufer oder eine Verkäuferin von der Firma.\nDann brauche ich Ihre Handynummer und Ihre E-Mail-Adresse.\nUnd die Arbeit? Das machen wir zusammen.\nBis dann!',
          questions: [
            {
              promptDe: 'Wer kommt um elf ins Büro? Wählen Sie die richtige Antwort.',
              promptEn: 'Who comes to the office at eleven? Choose the right answer.',
              options: ['The head of the public office.', 'A salesperson from a company.', 'A colleague who is an engineer.'],
              answer: 'A salesperson from a company.',
              explanationDe: 'Frau Berg schreibt: Um elf kommt ein Verkäufer oder eine Verkäuferin von der Firma. Der Chef vom Amt kommt um zehn.',
              explanationEn: 'Frau Berg writes that a salesman or saleswoman from the company comes at eleven. The head of the office comes at ten.',
            },
            {
              promptDe: 'Was braucht Frau Berg von Ana? Wählen Sie die richtige Antwort.',
              promptEn: 'What does Frau Berg need from Ana? Choose the right answer.',
              options: ['Her mobile number and her email address.', 'Her home address and her date of birth.', 'Her computer and her office telephone.'],
              answer: 'Her mobile number and her email address.',
              explanationDe: 'Frau Berg schreibt: Dann brauche ich Ihre Handynummer und Ihre E-Mail-Adresse.',
              explanationEn: 'Frau Berg writes that she then needs Ana’s mobile number and her email address.',
            },
          ],
        },
        chunks: [
          {
            from: 0,
            to: 2, meaningLines: '036032a6',
            meaning: {
              promptDe: 'Was macht Herr Weber? Wählen Sie die Bedeutung.',
              promptEn: 'What does Herr Weber do? Choose the meaning.',
              options: ['He greets Ana and asks for her name.', 'He greets Ana and gives her a form.', 'He greets Ana and shows her the office.'],
              answer: 'He greets Ana and shows her the office.',
            },
            say: {
              line: 0,
            },
          },
          {
            from: 2,
            to: 4, meaningLines: '62c4e01a',
            meaning: {
              promptDe: 'Was braucht Ana im Büro? Wählen Sie die Bedeutung.',
              promptEn: 'What does Ana need in the office? Choose the meaning.',
              options: ['A computer and a telephone.', 'A table and a mobile phone.', 'A form and a key.'],
              answer: 'A computer and a telephone.',
            },
            say: {
              line: 2,
            },
          },
          {
            from: 4,
            to: 6, meaningLines: 'a46b936a',
            meaning: {
              promptDe: 'Was sagt Herr Weber über ein Handy? Wählen Sie die Bedeutung.',
              promptEn: 'What does Herr Weber say about a mobile phone? Choose the meaning.',
              options: ['Ana gets a mobile phone tomorrow.', 'The office has no mobile phone.', 'The mobile phone is too expensive.'],
              answer: 'The office has no mobile phone.',
            },
            say: {
              line: 4,
            },
          },
          {
            from: 6,
            to: 8, meaningLines: 'c2eabe50',
            meaning: {
              promptDe: 'Was möchte Ana wissen? Wählen Sie die Bedeutung.',
              promptEn: 'What does Ana want to know? Choose the meaning.',
              options: ['The name of her colleague.', 'The address of the office.', 'The office telephone number.'],
              answer: 'The office telephone number.',
            },
            say: {
              line: 6,
            },
          },
          {
            from: 8,
            to: 10, meaningLines: 'b52df201',
            meaning: {
              promptDe: 'Was sagt Herr Weber über die Pause? Wählen Sie die Bedeutung.',
              promptEn: 'What does Herr Weber say about the break? Choose the meaning.',
              options: ['The break is at one o’clock.', 'The break lasts one hour.', 'There is no break today.'],
              answer: 'The break is at one o’clock.',
            },
            say: {
              line: 8,
            },
          },
        ],
        // The final check (2026-11-19): the first day in the office with Herr Weber, as the learner themself.
        // What the learner needs is their own and carries the article „brauchen" asks for (`thing`:
        // „einen Computer", the notice's chunk); the two numbers Herr Weber says change on a retake.
        check: {
          partner: 'Herr Weber',
          open: {
            en: 'You’ll use your German on your first day at work with Herr Weber. We’ll be here as you work through your answers.',
            de: 'An Ihrem ersten Arbeitstag mit Herrn Weber setzen Sie Ihr Deutsch ein. Wir begleiten Sie bei Ihren Antworten.',
          },
          passed: {
            en: 'You said what you need, asked about work and handled your name and both numbers on the phone. Before the second checkpoint, give yourself a moment to feel proud of all that.',
            de: 'Sie haben gesagt, was Sie brauchen, nach der Arbeit gefragt und am Telefon Ihren Namen genannt und beide Nummern verstanden. Gönnen Sie sich vor dem zweiten Checkpoint einen Moment, um darauf stolz zu sein.',
          },
          turns: [
            { canDo: 0, cue: { de: 'Guten Morgen! Was brauchen Sie?', en: 'Good morning! What do you need?' }, taskDe: 'Nennen Sie etwas, das Sie im Büro brauchen, in einem Satz.', taskEn: 'Name one thing you need in the office, in one sentence.', accepted: ['Ich brauche …'], slot: 'thing', example: 'Ich brauche einen Computer und ein Telefon.' },
            { canDo: 3, taskDe: 'Sie suchen Ihr Büro. Fragen Sie Herrn Weber: wo?', taskEn: 'Ask Herr Weber where your office is.', accepted: ['Wo ist mein Büro?', 'Wo ist das Büro?'] },
            { canDo: 3, taskDe: 'Und die Pause? Fragen Sie: wann?', taskEn: 'Ask when the break is.', accepted: ['Wann ist die Pause?', 'Wann ist Pause?', 'Wann machen wir Pause?', 'Wann haben wir Pause?', 'Um wie viel Uhr ist die Pause?', 'Wann beginnt die Pause?', 'Wann fängt die Pause an?', 'Wann ist meine Pause?', 'Wann ist die Mittagspause?', 'Wann ist Mittagspause?', 'Wann machen wir Mittagspause?', 'Wann haben wir Mittagspause?', 'Wann beginnt die Mittagspause?', 'Wann fängt die Mittagspause an?'] },
            // A name on the phone, as Lektion 1 taught it („Ich heiße …", „Ich bin …", the model answer) or
            // as Germans answer a call („Hier ist …", or the name alone).
            { canDo: 1, cue: { de: 'Weber, guten Tag!', en: 'Weber, good day!' }, taskDe: 'Herr Weber ruft an. Sagen Sie am Telefon Ihren Namen.', taskEn: 'Herr Weber is calling you. Say your name on the phone.',
              accepted: ['Ich heiße …', 'Guten Tag, ich heiße …', 'Hier ist …', 'Guten Tag, hier ist …', 'Hallo, hier ist …', 'Ich bin …', 'Mein Name ist …', '…', '…, guten Tag.', '…, hallo.', '… am Telefon.', 'Hier spricht …'], slot: 'name',
              example: 'Guten Tag, ich heiße Ana Chakiri.' },
            { canDo: 2, taskDe: 'Herr Weber sagt die Telefonnummer vom Büro. Schreiben Sie die Nummer.', taskEn: 'Herr Weber says the office’s phone number. Write it down.',
              variants: [{ listen: 'Die Telefonnummer vom Büro ist null vier zwei eins, fünf sieben drei null null null eins.' }, { listen: 'Die Telefonnummer vom Büro ist null vier zwei eins, sechs zwei eins vier null null zwei.' }, { listen: 'Die Telefonnummer vom Büro ist null vier zwei eins, neun acht null zwei null null drei.' }] },
            { canDo: 2, taskDe: 'Herr Weber sagt die Handynummer von Ihrer Chefin, Frau Berg. Schreiben Sie die Nummer.', taskEn: 'Herr Weber says the mobile number of your boss, Frau Berg. Write it down.',
              variants: [{ listen: 'Die Handynummer von Frau Berg ist null eins sieben eins, zwei drei vier, fünf sechs sieben acht.' }, { listen: 'Die Handynummer von Frau Berg ist null eins fünf zwei, acht sieben sechs, fünf vier drei zwei.' }, { listen: 'Die Handynummer von Frau Berg ist null eins sieben sechs, neun null eins, zwei drei vier fünf.' }] },
          ],
          repeat: [
            [{ en: 'Part 1: the scene', de: 'Teil 1: die Szene' }, { en: 'Part 2: ein, eine', de: 'Teil 2: ein, eine' }],
            { en: 'the scene of Lesson 1', de: 'die Szene von Lektion 1' },
            { en: 'Part 2: the listening', de: 'Teil 2: das Hören' },
            [{ en: 'Part 1: the scene', de: 'Teil 1: die Szene' }, { en: 'the scene of Lesson 5', de: 'die Szene von Lektion 5' }],
          ],
        },
      },
      nextHook: {
        de: 'Nach der Arbeit kommt das Wochenende. Was machen Lena und Tim gern – und was machen Sie gern?',
        en: 'After work comes the weekend. What do Lena and Tim like doing – and what do you like doing?',
      },
      title: 'Der erste Tag im Büro',
      situation: 'Büro, Technik und Telefon',
      handlungsfeld: 'Arbeit und Beruf: am Arbeitsplatz zurechtkommen',
      canDo: [
        'Ich kann sagen, was ich brauche.',
        'Ich kann am Telefon meinen Namen nennen.',
        // ROUND 17 (RULE 12 split): `notieren` occurs in no line, no item and no prompt of this
        // Lektion — the Lektion hears numbers, it does not write them down. Both halves now name
        // something it rehearses.
        'Ich kann eine Telefonnummer und eine Handynummer verstehen.',
        // ROUND 17 (RULE 12 split): `Arbeitszeiten` is in no surface of the Lektion; „das Büro“ is
        // in its dialogue, its model text and its speaking prompt.
        'Ich kann nach der Pause und nach dem Büro fragen.',
      ],
      examTeile: ['Schreiben Teil 2', 'Sprechen Teil 2'],
      grammarSlugs: ['indefinite-articles', 'definite-articles', 'nouns-gender'],
      primarySlug: 'indefinite-articles',
      minutes: 15,
      wortfeld: [
        { de: 'das Büro', word: 'Büro', article: 'das', plural: 'Büros', en: 'office', wordId: '8fbe2c10-b65b-4c50-b60a-14d92b931783' },
        { de: 'die Firma', exampleDe: 'Das ist eine Firma. Das Büro ist hier.', word: 'Firma', article: 'die', plural: 'Firmen', en: 'company', wordId: '241df305-fc58-4232-bb0a-df8ce4cc9d01' },
        { de: 'der Chef', exampleDe: 'Der Chef kommt um zehn.', word: 'Chef', article: 'der', plural: 'Chefs', en: 'boss (m)', wordId: '40ac179d-e47c-4c64-8eb3-9e1017da46a0' },
        { de: 'die Chefin', exampleDe: 'Frau Berg ist die Chefin.', word: 'Chefin', article: 'die', plural: 'Chefinnen', en: 'boss (f)', wordId: 'a9179b77-b31b-43d0-9f53-4df8ba9c3a27' },
        { de: 'der Kollege', word: 'Kollege', article: 'der', plural: 'Kollegen', en: 'colleague (m)', wordId: '81abf8c3-ae9f-4e61-9fa9-b4a10e0b0ae8' },
        { de: 'die Kollegin', exampleDe: 'Die Kollegin heißt Lena.', word: 'Kollegin', article: 'die', plural: 'Kolleginnen', en: 'colleague (f)', wordId: 'dfb0bc97-919c-4f20-9efd-59b78a541197' },
        { de: 'die Arbeit', exampleDe: 'Die Arbeit ist im Büro.', word: 'Arbeit', article: 'die', plural: '—', en: 'work', wordId: '89ff21bb-79ad-470a-a29b-ff6bbeef344a' },
        { de: 'der Computer', word: 'Computer', article: 'der', plural: 'Computer', en: 'computer', wordId: 'b75584fd-ce50-433c-9deb-dc2c35906c15' },
        { de: 'die Handynummer', exampleDe: 'Die Handynummer ist 0176 04069001.', word: 'Handynummer', article: 'die', plural: 'Handynummern', en: 'mobile number', field: true, wordId: '58fdee72-2812-4256-8f4b-7e6142c10b12' },
        { de: 'die E-Mail-Adresse', exampleDe: 'Wie ist die E-Mail-Adresse?', word: 'E-Mail-Adresse', article: 'die', plural: 'E-Mail-Adressen', en: 'email address', field: true, wordId: '7a4581a1-0411-425b-b230-95840777b557' },
        { de: 'der Ingenieur', word: 'Ingenieur', article: 'der', plural: 'Ingenieure', en: 'engineer (m)', wordId: 'a358f9d4-ef56-451c-8139-8a210b7a122f' },
        { de: 'die Ingenieurin', exampleDe: 'Die Kollegin ist Ingenieurin.', word: 'Ingenieurin', article: 'die', plural: 'Ingenieurinnen', en: 'engineer (f)', wordId: '19f79c25-b6b5-4ec9-b9b7-c56515c68da8' },
        { de: 'der Verkäufer', exampleDe: 'Der Mann ist Verkäufer.', word: 'Verkäufer', article: 'der', plural: 'Verkäufer', en: 'salesperson (m)', wordId: '497a6825-36c3-4af5-aaf5-5e70dafdbb4f' },
        { de: 'die Verkäuferin', exampleDe: 'Die Frau ist Verkäuferin.', word: 'Verkäuferin', article: 'die', plural: 'Verkäuferinnen', en: 'salesperson (f)', wordId: '1b7e9803-1125-4b4a-a392-79b59fa69dfa' },
        { de: 'die Pause', word: 'Pause', article: 'die', plural: 'Pausen', en: 'break', wordId: 'c1c71f2f-1cea-437b-b2ae-5cce152ee9a4' },
        { de: 'die Nummer', exampleDe: 'Die Nummer ist 123.', word: 'Nummer', article: 'die', plural: 'Nummern', en: 'number', field: true, wordId: '83a14b7b-33f9-4972-9001-72c42442f14d' },
        { de: 'brauchen', word: 'brauchen', article: null, plural: null, en: 'to need', wordId: '0bca1725-1790-4ec6-a1cb-362cda69fefb' },
        { de: 'das Handy', word: 'Handy', article: 'das', plural: 'Handys', en: 'mobile phone', wordId: '5facc4fc-da80-494c-ae4a-4bf2a2384fb5' },
        { de: 'das Telefon', word: 'Telefon', article: 'das', plural: 'Telefone', en: 'telephone', wordId: '45918530-54aa-40f0-8f51-b0193953fdd8' },
      ],
      dialog: {
        title: 'Ein Platz im Büro',
        // Herr Weber has ONE employer: he sits at the Bürgerbüro counter in L2, and L6 is Ana's
        // first day in the same Amt. The cast is five people; two jobs for one of them broke the
        // only narrative bracket the level has (DaF review #2, L2).
        setting: 'Anas erster Arbeitstag im Amt. Herr Weber zeigt ihr den Arbeitsplatz.',

        settingEn: 'Ana’s first day at work in the public office. Herr Weber shows her the workplace.',
        lines: [
          { speaker: 'Ana', de: 'Guten Morgen, Herr Weber!', en: 'Good morning, Mr Weber!' },
          { speaker: 'Herr Weber', de: 'Guten Morgen, Ana. Das ist Ihr Büro.', en: 'Good morning, Ana. This is your office.' },
          { speaker: 'Ana', de: 'Danke. Ich brauche einen Computer und ein Telefon.', en: 'Thank you. I need a computer and a telephone.' },
          { speaker: 'Herr Weber', de: 'Hier sind ein Computer und ein Telefon. Ihr Kollege ist Ingenieur.', en: 'Here are a computer and a telephone. Your colleague is an engineer.' },
          { speaker: 'Ana', de: 'Und ein Handy für die Arbeit?', en: 'And a mobile phone for work?' },
          { speaker: 'Herr Weber', de: 'Wir haben kein Handy.', en: 'We do not have a mobile phone.' },
          { speaker: 'Ana', de: 'Und wie ist die Telefonnummer vom Büro?', en: 'And what is the office telephone number?' },
          { speaker: 'Herr Weber', de: 'Null vier zwei eins – dreißig achtzig null null eins.', en: 'Zero four two one – thirty eighty zero zero one.' },
          { speaker: 'Ana', de: 'Danke! Wann ist die Pause?', en: 'Thank you! When is the break?' },
          { speaker: 'Herr Weber', de: 'Die Pause ist um eins.', en: 'The break is at one.' },
        ],
      },
      pretest: {
        promptDe: 'Sagen Sie, was Sie im Büro brauchen.',
        promptEn: 'Say what you need in the office.',
        model: 'Ich brauche einen Computer.',
        accepted: ['Ich brauche', 'Wir brauchen', 'Haben Sie'],
      },
      notice: {
        formExamples: ['kaufen: Ich kaufe ein Handy.'],
        title: 'ein, eine – der unbestimmte Artikel',
        bodyDe: 'Neu oder unbekannt? Dann **ein** (der/das) oder **eine** (die): ein Computer, eine Lampe. Nach Verben wie **brauchen**, **haben**, **kaufen** wird maskulin **ein → einen**: Ich brauche **einen** Computer (Akkusativ — die Regel kommt in A1.2). Verneinung mit **kein** (Endungen wie ein): **kein** Handy, keine Nummer, keinen Computer. Die Uhrzeit **um eins** folgt in Lektion 8.',
        bodyEn: 'For something new or not yet known, use the indefinite article ("a"): **ein** with der- and das-nouns (**ein** Computer), **eine** with die-nouns (**eine** Lampe). After verbs like **brauchen** (need), **haben** (have) and **kaufen** (buy), the masculine **ein** becomes **einen**: **Ich brauche einen Computer.** The rule (Akkusativ) is A1.2. "No / not a" is **kein**, with the endings of ein: **kein** Handy, keine Nummer, keinen Computer. The time phrase **um eins** (at one) comes in Lesson 8.',
        // Arabic help (2026-11-19): Codex's Modern Standard Arabic from bodyEn, checked by a blind back-translation.
        bodyAr: 'عند ذكر شيء جديد أو غير معروف بعد، استخدم أداة النكرة: ein مع الأسماء التي تأخذ der أو das (ein Computer)، وeine مع الأسماء التي تأخذ die (eine Lampe). بعد أفعال مثل brauchen (يحتاج)، haben (لديه)، kaufen (يشتري)، تتحول ein مع الاسم المذكر إلى einen: «Ich brauche einen Computer». ستتعلّم قاعدة حالة النصب (Akkusativ) في A1.2. للنفي، استخدم kein بنهايات ein: kein Handy, keine Nummer, keinen Computer. ستتعلّم عبارة الوقت um eins (في الساعة الواحدة) في Lektion 8.',
        examples: ['Danke. Ich brauche einen Computer und ein Telefon.', 'Wir haben kein Handy.'],
        ruleSlug: 'indefinite-articles',
      },
      phonetik: { focus: 'Lange Vokale: vier, Telefon, Büro', focusEn: 'Long vowels: vier, Telefon, Büro', items: ['VIER', 'Te-le-FON', 'Bü-RO'] },
      // Dictate the phone number: the shared checker folds digit grouping and spoken numbers.
      // The clock-time line waits until L8, where its form is taught.
      hoeren: { kind: 'dictation', lines: [2, 7] },
      sprechen: {
        // Zeile 2 war bis Runde 12 zugleich Diktatzeile — Diktat und Vorlesen arbeiteten am
        // selben Satz (RULE 18). Zeile 4 („Und ein Handy?“) ist frei: der unbestimmte Artikel
        // ist genau das Thema DIESER Lektion.
        readAloud: [4, 6],
        open: {
          teil: 'Sprechen Teil 2',
          promptDe: 'Fragen und antworten Sie zum Thema Arbeit: Büro? Beruf? Pause?',
          promptEn: 'Ask and answer questions about work: the office? your job? the break?',
          hintWords: ['der Verkäufer', 'die Ingenieurin', 'die Pause'],
          // Sie — Teil 2 zum Thema Arbeit: das Gegenüber ist Kollegin/Mitkandidatin, keine Freundin.
          anrede: 'Sie',
          missionOrder: 4,
        },
      },
      schreiben: {
        kind: 'mitteilung',
        taskKey: 'a11-l06',
        taskDe: 'Schreiben Sie Ihrer Chefin, Frau Berg, eine kurze Nachricht. Beginnen Sie mit einer Anrede und schließen Sie mit einem Gruß.',
        taskEn: 'Write a short message to your boss, Frau Berg. Open with a greeting and close with a sign-off. Cover three points: what you need; your phone number; when you will be in the office.',
        leitpunkte: ['Was Sie brauchen', 'Ihre Telefonnummer', 'Wann Sie im Büro sind'],
        minWords: 25,
        maxWords: 45,
        // 39 Wörter. „Die Nummer“ war die RULE-15b-Reparatur der Runde 12 für „Meine Nummer“ und
        // hat den Leitpunkt „Ihre Telefonnummer“ mitgenommen (DaF review #12, MAJOR 2); das Wort
        // selbst ist L2-Wortfeld und braucht keinen Possessivartikel.
        // 37 Wörter. ROUND 16 (DaF review #15, MAJOR 1, RULE 22): „Die Telefonnummer ist …“ und
        // „Die Nummer ist für das Handy.“ waren zwei der fünf Formularsätze des Kurses — zwei
        // Feldzeilen für einen Leitpunkt. Sie werden EIN Satz, der die Nummer übergibt, statt sie
        // zu beschriften. Der Possessivartikel („Meine Nummer ist …“) wäre die natürlichste
        // Fassung, steht hier aber nicht: RULE 15b schiebt die Possessivartikel auf Lektion 12, und
        // ein Mustertext ist ein Produktionstext.
        sample: 'Guten Tag, Frau Berg! Wir brauchen einen Computer und ein Handy. Hier ist die Telefonnummer: null vier zwei eins drei null acht null null null eins. Ich bin um neun im Büro. Viele Grüße, Ana',
      },
      links: { listeningExercise: 5, readingOrder: null },
      practiceRule: { topics: ['indefinite-articles', 'verb-sein'], topicMin: { 'verb-sein': 3 }, typedMin: 3, mustCover: ['einen'] },
    },
    {
      nr: 7,
      id: 'a1.1-l07',
      slug: 'freizeit-und-hobbys',
      flow: 'guided',
      guided: {
        read: {
          titleDe: 'Frei am Wochenende?',
          titleEn: 'Free at the weekend?',
          instructionDe: 'Lesen Sie den Aushang. Tippen Sie auf ein Wort für seine Bedeutung.',
          instructionEn: 'Read the notice. Tap a word for its meaning.',
          text: 'Sind Sie am Wochenende frei? Dann kommen Sie!\nWir sind Freunde und machen jede Woche zusammen Sport.\nWir spielen Fußball und wir schwimmen.\nWir kochen auch zusammen und hören Musik.\nLesen Sie gern? Wir lesen Bücher auf Deutsch.\nAm Wochenende gehen wir immer ins Kino.\nDas Kino kostet acht Euro.\nIhr Freund oder Ihre Freundin ist auch willkommen!',
          questions: [
            {
              promptDe: 'Was kostet acht Euro? Wählen Sie die richtige Antwort.',
              promptEn: 'What costs eight euros? Choose the right answer.',
              options: ['Playing football.', 'Cooking together.', 'Going to the cinema.'],
              answer: 'Going to the cinema.',
              explanationDe: 'Im Aushang steht: Das Kino kostet acht Euro.',
              explanationEn: 'The notice says that the cinema costs eight euros. It names no price for anything else.',
            },
            {
              promptDe: 'Wer ist auch willkommen? Wählen Sie die richtige Antwort.',
              promptEn: 'Who is welcome too? Choose the right answer.',
              options: ['A friend of yours.', 'A child of yours.', 'A colleague of yours.'],
              answer: 'A friend of yours.',
              explanationDe: 'Im Aushang steht: Ihr Freund oder Ihre Freundin ist auch willkommen.',
              explanationEn: 'The notice says that your friend, a man or a woman, is welcome too.',
            },
          ],
        },
        chunks: [
          {
            from: 0,
            to: 3, meaningLines: '12d43e18',
            meaning: {
              promptDe: 'Was machen Tim und Lena gern? Wählen Sie die Bedeutung.',
              promptEn: 'What do Tim and Lena like doing? Choose the meaning.',
              options: ['Tim plays football; Lena likes listening to music.', 'Tim likes listening to music; Lena plays football.', 'Tim likes cooking; Lena likes going to the cinema.'],
              answer: 'Tim likes listening to music; Lena plays football.',
            },
            say: {
              line: 1,
            },
          },
          {
            from: 3,
            to: 5, meaningLines: '40a14305',
            meaning: {
              promptDe: 'Was sagt Lena über das Wochenende? Wählen Sie die Bedeutung.',
              promptEn: 'What does Lena say about the weekend? Choose the meaning.',
              options: ['She does not work then; she is free.', 'She works then and has no time.', 'She is free only every second week.'],
              answer: 'She does not work then; she is free.',
            },
            say: {
              line: 4,
            },
          },
          {
            from: 5,
            to: 7, meaningLines: '36d44d99',
            meaning: {
              promptDe: 'Was möchte Lena von Tim wissen? Wählen Sie die Bedeutung.',
              promptEn: 'What does Lena want to know from Tim? Choose the meaning.',
              options: ['Whether he swims every week.', 'Whether he likes cooking for friends.', 'Whether he likes going to the cinema.'],
              answer: 'Whether he likes going to the cinema.',
            },
            say: {
              line: 6,
            },
          },
          {
            from: 7,
            to: 10, meaningLines: 'afb8ee85',
            meaning: {
              promptDe: 'Was möchte Tim am Wochenende machen? Wählen Sie die Bedeutung.',
              promptEn: 'What would Tim like to do at the weekend? Choose the meaning.',
              options: ['Play football together with Lena.', 'Listen to music together with Lena.', 'Go dancing together with Lena.'],
              answer: 'Listen to music together with Lena.',
            },
            say: {
              line: 7,
            },
          },
        ],
        // The final check (2026-11-20): after the course with Lena, as the learner themself. The hobby and what
        // the learner likes doing are their own (`hobby`, `activity`); the du-form of a regular verb is the
        // rule of this Lektion, so one question asks it with a verb that changes on a retake.
        check: {
          shown: [{ de: 'Ich kann sagen, was mein Hobby ist.', en: 'I can say what my hobby is.' }],
          partner: 'Lena',
          open: {
            en: 'You’ll chat with Lena about hobbies after the course. There’s no rush to find your own words.',
            de: 'Nach dem Kurs unterhalten Sie sich mit Lena über Hobbys. Sie können in Ruhe Ihre eigenen Worte finden.',
          },
          passed: {
            en: 'You shared your hobbies and what you enjoy, asked about Lena’s hobbies and said when you’re free. You’ve shared something of yourself in German.',
            de: 'Sie haben von Ihren Hobbys und Vorlieben erzählt, nach Lenas Hobbys gefragt und gesagt, wann Sie Zeit haben. Sie haben auf Deutsch etwas von sich gezeigt.',
          },
          turns: [
            { canDo: 0, freeTime: true, cue: { de: 'Was ist dein Hobby?', en: 'What is your hobby?' }, taskDe: 'Antworten Sie mit einem Satz.', taskEn: 'Say what your hobby is, in one sentence.',
              accepted: ['Mein Hobby ist …', 'Meine Hobbys sind …', { frame: 'Ich … gern.', slot: 'activity' }, { frame: 'Ich …', slot: 'activity' }], slot: 'hobby', slotWords: CHECK_HOBBIES, example: 'Mein Hobby ist Musik.' },
            { canDo: 1, freeTime: true, cue: { de: 'Was machst du gern am Wochenende?', en: 'What do you like doing at the weekend?' }, taskDe: 'Antworten Sie mit einem Satz.', taskEn: 'Say what you like doing at the weekend, in one sentence.',
              accepted: ['Ich … gern.', 'Ich …'], slot: 'activity', example: 'Am Wochenende spiele ich gern Fußball.' },
            { canDo: 2, taskDe: 'Und Lena? Fragen Sie nach ihrem Hobby.', taskEn: 'Now ask Lena about her hobby.',
              accepted: ['Was ist dein Hobby?', 'Und du?', 'Und dein Hobby?', 'Und was ist dein Hobby?', 'Was sind deine Hobbys?', 'Hast du ein Hobby?', 'Was machst du gern?', 'Was machst du am Wochenende?', 'Was machst du gern am Wochenende?', 'Was machst du in deiner Freizeit?', 'Welche Hobbys hast du?', { frame: '…?', slot: 'duQuestion' }] },
            // The infinitive is given; the learner makes the du-form (du tanzt: the s/ß/x/z rule of the notice).
            { canDo: 2,
              variants: [
                { taskDe: 'Tanzen: Fragen Sie Lena, ob sie das gern macht.', taskEn: 'Dancing (tanzen): ask Lena if she likes doing it.', accepted: ['Tanzt du gern?', 'Tanzt du auch gern?', 'Und du, tanzt du gern?', 'Magst du tanzen?', 'Gehst du gern tanzen?'] },
                { taskDe: 'Kochen: Fragen Sie Lena, ob sie das gern macht.', taskEn: 'Cooking (kochen): ask Lena if she likes doing it.', accepted: ['Kochst du gern?', 'Kochst du auch gern?', 'Und du, kochst du gern?', 'Magst du kochen?'] },
                { taskDe: 'Schwimmen: Fragen Sie Lena, ob sie das gern macht.', taskEn: 'Swimming (schwimmen): ask Lena if she likes doing it.', accepted: ['Schwimmst du gern?', 'Schwimmst du auch gern?', 'Und du, schwimmst du gern?', 'Magst du schwimmen?', 'Gehst du gern schwimmen?'] },
              ] },
            { canDo: 3, cue: { de: 'Wann bist du frei?', en: 'When are you free?' }, taskDe: 'Antworten Sie mit einem Satz.', taskEn: 'Say when you are free, in one sentence.',
              accepted: ['… bin ich … frei.', 'Ich bin … frei.', '… habe ich … frei.', 'Ich habe … frei.', '… habe ich … Zeit.', 'Ich habe … Zeit.'], slot: 'when', example: 'Am Wochenende bin ich frei.' },
          ],
          repeat: [
            [{ en: 'Part 1: the words', de: 'Teil 1: die Wörter' }, { en: 'Part 1: the scene', de: 'Teil 1: die Szene' }],
            { en: 'Part 2: ich spiele, du spielst', de: 'Teil 2: ich spiele, du spielst' },
            [{ en: 'Part 1: the scene', de: 'Teil 1: die Szene' }, { en: 'Part 2: ich spiele, du spielst', de: 'Teil 2: ich spiele, du spielst' }],
            { en: 'Part 1: the scene', de: 'Teil 1: die Szene' },
          ],
        },
      },
      nextHook: {
        de: 'Ana und Lena suchen einen Termin. Aber wann hat Lena Zeit – und um wie viel Uhr?',
        en: 'Ana and Lena are looking for a time to meet. But when is Lena free – and at what time?',
      },
      title: 'Freizeit und Hobbys',
      situation: 'Freizeit und Hobbys',
      handlungsfeld: 'Freizeit und soziale Kontakte: über Hobbys sprechen',
      canDo: [
        'Ich kann über meine Hobbys sprechen.',
        'Ich kann sagen, was ich gern mache.',
        'Ich kann eine Person nach ihren Hobbys fragen.',
        'Ich kann sagen, wann ich frei bin.',
      ],
      examTeile: ['Sprechen Teil 2'],
      grammarSlugs: ['present-tense-regular', 'personal-pronouns'],
      primarySlug: 'present-tense-regular',
      minutes: 15,
      wortfeld: [
        { de: 'gern', word: 'gern', article: null, plural: null, en: 'gladly', wordId: '4c8d60b7-0546-4533-bdc4-1d2cc5711ae9' },
        { de: 'immer', word: 'immer', article: null, plural: null, en: 'always', wordId: '0039d89a-18d8-45ad-a982-76926f5840c4' },
        { de: 'vielleicht', word: 'vielleicht', article: null, plural: null, en: 'maybe', wordId: '24287c01-68eb-4edf-a598-fb80799b4f67' },
        // A Hobby-Lektion needs hobbies, not particles: natürlich, wirklich and glücklich gave way to
        // the six A1-Wortliste leisure words below (DaF review, L7).
        { de: 'lesen', word: 'lesen', article: null, plural: null, en: 'to read', wordId: 'f2920503-570f-42ac-9ab6-2cf44801f3cf' },
        { de: 'schwimmen', word: 'schwimmen', article: null, plural: null, en: 'to swim', wordId: '08cd57ff-4ad6-4507-98de-be89cb5b9c33' },
        { de: 'kochen', word: 'kochen', article: null, plural: null, en: 'to cook', wordId: 'ec94fc24-9c2a-40dd-9365-b2d897e46abd' },
        { de: 'tanzen', word: 'tanzen', article: null, plural: null, en: 'to dance', wordId: '072de979-1dd1-49cd-a833-989402066a23' },
        { de: 'der Fußball', word: 'Fußball', article: 'der', plural: 'Fußbälle', en: 'football, soccer', wordId: 'b4faaaee-78ba-4eda-8002-854ccac60bd4' },
        { de: 'das Kino', word: 'Kino', article: 'das', plural: 'Kinos', en: 'cinema', wordId: 'c06bedd6-08d6-47f3-a3bc-f6441efd85b1' },
        { de: 'gehen', word: 'gehen', article: null, plural: null, en: 'to go', wordId: 'd1a08b25-03ef-4055-872b-b35d32b06690' },
        { de: 'gut', word: 'gut', article: null, plural: null, en: 'good', wordId: '87798924-0cc3-4619-b45d-8e6cfa2eee57' },
        { de: 'das Wochenende', word: 'Wochenende', article: 'das', plural: 'Wochenenden', en: 'weekend', wordId: 'b5a36d15-71c0-4e81-9113-eeffcde1d9b7' },
        // The seven weekdays are learnt as ONE set in L8; Samstag and Sonntag moved there, and the two
        // freed slots carry der Freund / die Freundin, which L4's writing task already addresses.
        // nie appeared nowhere in the course and bestimmt only in L12, where it now lives (review #2, L7).
        { de: 'der Freund', word: 'Freund', article: 'der', plural: 'Freunde', en: 'friend (m)', wordId: '89677687-642b-440a-8cfd-d1ef229733d7' },
        { de: 'die Freundin', word: 'Freundin', article: 'die', plural: 'Freundinnen', en: 'friend (f)', wordId: '910c14d5-47c7-427e-812a-39abb7eac571' },
        { de: 'frei', word: 'frei', article: null, plural: null, en: 'free, off', wordId: 'd55d73a1-a4d1-4bad-a6eb-f058373e9ee8' },
        { de: 'jede Woche', word: 'jede Woche', article: null, plural: null, en: 'every week', wordId: 'fa0c17a8-27a0-4d39-b4ca-2218001b5095' },
        { de: 'die Woche', word: 'Woche', article: 'die', plural: 'Wochen', en: 'week', wordId: '19bd209f-6a41-4f0f-9f58-9735dbb8809c' },
        { de: 'das Hobby', word: 'Hobby', article: 'das', plural: 'Hobbys', en: 'hobby', wordId: '0892f4c7-70d2-4d54-aa72-11f6aed86e66' },
        { de: 'die Musik', word: 'Musik', article: 'die', plural: '—', en: 'music', wordId: '372fae57-128a-4149-b1aa-45f51bffbe82' },
        { de: 'der Sport', word: 'Sport', article: 'der', plural: '—', en: 'sport', wordId: '79a7911d-6f46-4058-8bbb-3384c6715a14' },
        { de: 'spielen', word: 'spielen', article: null, plural: null, en: 'to play', wordId: '3f11825a-d3e4-444c-9d97-2a53203e8f15' },
        { de: 'hören', word: 'hören', article: null, plural: null, en: 'to listen, to hear', wordId: '3c868b51-6e36-4d5a-a499-8e5b8fe60fee' },
        // Two items of the drawn L7 practice set („Ich ___ viel. (arbeiten)“, „Du ___ viel.“) drill
        // arbeiten and its -t stem e-Einschub; it used to be introduced in L11 (DaF review #5,
        // MAJOR 6). Freizeit is defined against Arbeit, so the Lektion can carry it: the dialogue
        // line below says it and the notice now explains the e.
        { de: 'arbeiten', word: 'arbeiten', article: null, plural: null, en: 'to work', wordId: '10d8bc30-4f2f-4997-9205-34c8e0ed5a0a' },
      ],
      dialog: {
        title: 'Was machst du am Wochenende?',
        setting: 'Lena und Tim nach dem Kurs.',

        settingEn: 'Lena and Tim after the course.',
        lines: [
          { speaker: 'Lena', de: 'Tim, was ist dein Hobby?', en: 'Tim, what is your hobby?' },
          { speaker: 'Tim', de: 'Ich höre gern Musik. Und du?', en: 'I like listening to music. And you?' },
          { speaker: 'Lena', de: 'Mein Hobby ist Sport. Ich spiele am Wochenende Fußball.', en: 'My hobby is sport. I play football at the weekend.' },
          { speaker: 'Tim', de: 'Spielst du jede Woche Fußball?', en: 'Do you play football every week?' },
          { speaker: 'Lena', de: 'Ja, immer. Am Wochenende arbeite ich nicht. Ich bin frei.', en: 'Yes, always. At the weekend I do not work. I am free.' },
          // lesen, kochen, schwimmen, tanzen and das Kino were added to the Wortfeld in #115 and
          // appeared in no line of the Lektion; the Hobby can-do rested on Musik and Sport alone
          // (DaF review #2, L7 and §A). The weekdays moved to L8, so the dialogue says am Wochenende.
          { speaker: 'Tim', de: 'Ich lese auch gern. Und ich koche gern.', en: 'I also like reading. And I like cooking.' },
          { speaker: 'Lena', de: 'Ich schwimme jede Woche. Gehst du gern ins Kino?', en: 'I swim every week. Do you like going to the cinema?' },
          { speaker: 'Tim', de: 'Ja, sehr gern! Und tanzt du auch?', en: 'Yes, very much! And do you dance too?' },
          // der Freund and vielleicht were taught and never heard (DaF review #3, RULE 10).
          { speaker: 'Lena', de: 'Nein, ich tanze nicht gut. Meine Freundin Ana tanzt gern.', en: 'No, I do not dance well. My friend Ana likes dancing.' },
          { speaker: 'Tim', de: 'Vielleicht hören wir am Wochenende zusammen Musik?', en: 'Maybe we will listen to music together at the weekend?' },
        ],
      },
      pretest: {
        promptDe: 'Sagen Sie, was Sie gern machen.',
        promptEn: 'Say what you like doing.',
        model: 'Ich höre gern Musik.',
        // Not the bare prefix 'Ich' — that accepts „Ich bin müde“ as an answer about free time.
        accepted: ['Ich höre gern', 'Ich spiele gern', 'Ich mache gern', 'Ich lese gern', 'Ich koche gern', 'Ich schwimme gern', 'Ich tanze gern', 'Ich gehe gern', 'Mein Hobby ist', 'Meine Hobbys sind'],
      },
      notice: {
        formExamples: ['Lena spricht Deutsch.'],
        title: 'Präsens: regelmäßige Verben',
        bodyDe: 'Regelmäßige Endungen: ich spiel**e**, du spiel**st**, er/sie/es spiel**t**, wir spiel**en**, ihr spiel**t**, sie/Sie spiel**en**. **gern** nach dem Verb: Ich höre **gern** Musik. Ja/Nein-Frage: Tanzt du gern? Zeit vorn, Verb auf Platz 2: **Am Wochenende arbeite ich** nicht. Stamm auf **-t**: du arbeit**e**st, er arbeit**e**t. Stamm auf s/ß/x/z: **du**-Form nur -t, du tanz**t**. **Achtung:** einige Verben wechseln den Vokal: er **spricht**.',
        bodyEn: 'A regular verb is stem + ending: **spielen** → ich spiel**e**, du spiel**st**, er/sie/es spiel**t**, wir spiel**en**, ihr spiel**t**, sie/Sie spiel**en**. **gern** goes after the verb: **Ich höre gern Musik.** A yes/no question begins with the verb: **Tanzt du gern?** Time first: verb second, then ich: **Am Wochenende arbeite ich** nicht. A stem in **-t** adds an **e**: du arbeit**e**st. If the stem ends in s/ß/x/z, the du-form adds only -t: du tanz**t**. Some change their vowel: er **spricht**.',
        // Arabic help (2026-11-20): Codex's Modern Standard Arabic from bodyEn, revised after a blind back-translation.
        bodyAr: 'يتكوّن الفعل المنتظم من جذر ونهاية: spielen → ich spiele، du spielst، er/sie/es spielt، wir spielen، ihr spielt، sie/Sie spielen. لتقول إنك تحبّ القيام بشيء، ضع gern بعد الفعل: «Ich höre gern Musik». يبدأ سؤال نعم/لا بالفعل: «Tanzt du gern?». إذا جاء شيء آخر في البداية، يبقى الفعل في الموضع الثاني، ثم يأتي الضمير «ich»: «Am Wochenende arbeite ich nicht». إذا انتهى الجذر بـ -t، أضف e: du arbeitest. إذا انتهى الجذر بـ s/ß/x/z، تُضاف -t فقط في صيغة du: du tanzt. يتغيّر حرف العلة في جذر بعض الأفعال: sprechen → er spricht.',
        examples: ['Ich höre gern Musik. Und du?', 'Spielst du jede Woche Fußball?'],
        ruleSlug: 'present-tense-regular',
      },
      phonetik: { focus: 'Endungen am Wortende: -e, -en, -st', focusEn: 'Word endings: -e, -en, -st', items: ['ich HÖ-re', 'wir HÖ-ren', 'du SPIELST'] },
      hoeren: { kind: 'dictation', lines: [3, 6] },
      sprechen: {
        readAloud: [1, 4],
        open: {
          teil: 'Sprechen Teil 2',
          promptDe: 'Fragen und antworten Sie zum Thema Freizeit: Hobby? Musik? Wochenende?',
          promptEn: 'Ask and answer questions about free time: your hobby? music? the weekend?',
          hintWords: ['spielen', 'hören', 'gern'],
          // Sie — Teil 2; auch beim Hobbythema bleibt die Prüfungsanrede Sie.
          anrede: 'Sie',
          // Missions 1–8 are the only published A1.1 speaking missions and each is linked once; this
          // Lektion (and 10–12) falls back to the generic prompt until new missions are seeded.
          missionOrder: null,
        },
      },
      schreiben: {
        kind: 'formular',
        taskKey: 'a11-l07',
        // NOT „am Samstag“: der Samstag is taught in L8, one Lektion later, so the form demanded a
        // word the learner has not seen and then met it again in a Lektion that never used it
        // (DaF review #3, L8 Wortfeld ↔ L7 Schreiben). „das Wochenende“ is in THIS Wortfeld and in
        // three lines of this dialogue, so the learner can copy the answer out of the source text —
        // which is what SD1 Schreiben Teil 1 actually tests.
        taskDe: 'Lena Brandt ist neu im Sportkurs. Ihr Hobby ist Schwimmen. Der Kurs ist am Wochenende. Füllen Sie die Anmeldung für einen Sportkurs aus.',
        taskEn: 'Lena Brandt is new in the sports course. Her hobby is swimming. The course is at the weekend. Fill in the registration form for a sports course (first name, surname, course, hobby, course day).',
        fields: ['Vorname', 'Nachname', 'Kurs', 'Hobby', 'Kurs am'],
        minWords: 5,
        maxWords: 40,
        sample: 'Vorname: Lena / Nachname: Brandt / Kurs: Sport / Hobby: Schwimmen / Kurs am: Wochenende',
      },
      links: { listeningExercise: null, readingOrder: 9 },
      practiceRule: { topics: ['present-tense-regular', 'personal-pronouns'], typedMin: 3 },
    },
    {
      nr: 8,
      id: 'a1.1-l08',
      slug: 'termine-und-uhrzeit',
      flow: 'guided',
      guided: {
        read: {
          titleDe: 'Eine Nachricht von Lena',
          titleEn: 'A message from Lena',
          instructionDe: 'Lesen Sie die Nachricht. Tippen Sie auf ein Wort für seine Bedeutung.',
          instructionEn: 'Read the message. Tap a word for its meaning.',
          text: 'Hallo Ana!\nHeute ist Mittwoch und ich bin krank.\nUm sechs Uhr aufstehen? Heute nicht!\nMein Termin beim Arzt ist um halb zehn.\nHast du am Donnerstag Zeit?\nNachmittags um Viertel nach vier bin ich frei.\nIst die Uhrzeit gut für dich?\nIch komme nicht zu spät: Mein Wecker ist gut!\nViele Grüße, Lena',
          questions: [
            {
              promptDe: 'Wann ist Lenas Termin beim Arzt? Wählen Sie die Antwort.',
              promptEn: 'When is Lena’s appointment at the doctor’s? Choose the answer.',
              options: ['At half past ten.', 'At half past nine.', 'At a quarter past nine.'],
              answer: 'At half past nine.',
              explanationDe: 'In der Nachricht steht: Der Termin beim Arzt ist um halb zehn. Halb zehn ist 9.30 Uhr.',
              explanationEn: 'The message says the appointment is at “halb zehn”. That is 9.30: half an hour before ten.',
            },
            {
              promptDe: 'Wann hat Lena am Donnerstag Zeit? Wählen Sie die Antwort.',
              promptEn: 'When does Lena have time on Thursday? Choose the answer.',
              options: ['In the afternoon, at a quarter past four.', 'In the afternoon, at a quarter to four.', 'In the evening, at a quarter past eight.'],
              answer: 'In the afternoon, at a quarter past four.',
              explanationDe: 'In der Nachricht steht: Nachmittags um Viertel nach vier ist Lena frei. Das ist 16.15 Uhr.',
              explanationEn: 'The message says Lena is free in the afternoon at “Viertel nach vier”: a quarter past four.',
            },
          ],
        },
        chunks: [
          {
            from: 0,
            to: 2, meaningLines: '700c60b2',
            meaning: {
              promptDe: 'Was macht Lena um sechs Uhr? Wählen Sie die Antwort.',
              promptEn: 'What does Lena do at six o’clock? Choose the answer.',
              options: ['She gets up.', 'She has breakfast.', 'She goes to work.'],
              answer: 'She gets up.',
            },
            say: {
              line: 1,
            },
          },
          {
            from: 2,
            to: 4, meaningLines: '8690b3ec',
            meaning: {
              promptDe: 'Wann ist der Termin von Lena? Wählen Sie die Antwort.',
              promptEn: 'When is Lena’s appointment? Choose the answer.',
              options: ['On Monday at a quarter past eight.', 'On Tuesday at a quarter to eight.', 'On Monday at a quarter to eight.'],
              answer: 'On Monday at a quarter to eight.',
            },
            say: {
              line: 2,
            },
          },
          {
            from: 4,
            to: 6, meaningLines: '0028ab0d',
            meaning: {
              promptDe: 'Kommt Lena heute pünktlich? Wählen Sie die Bedeutung.',
              promptEn: 'Will Lena be on time today? Choose the meaning.',
              options: ['No, she is running late today.', 'Yes, she is always on time.', 'No, her alarm clock is broken.'],
              answer: 'Yes, she is always on time.',
            },
            say: {
              line: 5,
            },
          },
          {
            from: 6,
            to: 8, meaningLines: 'a185840b',
            meaning: {
              promptDe: 'Wann ist Lena am Dienstag frei? Wählen Sie die Antwort.',
              promptEn: 'When is Lena free on Tuesday? Choose the answer.',
              options: ['In the morning.', 'In the afternoon.', 'In the evening.'],
              answer: 'In the evening.',
            },
            say: {
              line: 6,
            },
          },
          {
            from: 8,
            to: 10, meaningLines: '485a3023',
            meaning: {
              promptDe: 'Was sagt Lena über den Mittwoch? Wählen Sie die Bedeutung.',
              promptEn: 'What does Lena say about Wednesday? Choose the meaning.',
              options: ['She has no time.', 'She is free all day.', 'She is free in the evening.'],
              answer: 'She has no time.',
            },
            say: {
              line: 9,
            },
          },
        ],
        // The final check (2026-11-20): with Lena, as the learner themself. Clock times are read as times
        // (`clock`: „halb neun" is 8.30, never 9.30), days and times as when (`when`); the time to say, the
        // appointment to ask about and the appointment heard change on a retake.
        check: {
          shown: [null, null, { de: 'Ich kann sagen, wann ich aufstehe.', en: 'I can say when I get up.' }],
          partner: 'Lena',
          open: {
            en: 'You’ll talk with Lena about times, your day and an appointment. Each answer helps you see what you can already do.',
            de: 'Sie sprechen mit Lena über Uhrzeiten, Ihren Tag und einen Termin. Mit jeder Antwort sehen Sie, was Sie schon können.',
          },
          passed: {
            en: 'You asked and told the time, talked about your day and availability, and arranged an appointment with Lena. These skills can help with your everyday plans.',
            de: 'Sie haben nach der Uhrzeit gefragt, die Uhrzeit genannt, von Ihrem Tag erzählt und gesagt, wann Sie Zeit haben. Auch einen Termin mit Lena haben Sie vereinbart – das können Sie im Alltag gut gebrauchen.',
          },
          turns: [
            { canDo: 0, cue: { de: 'Wie spät ist es?', en: 'What time is it?' }, slot: 'clock',
              accepted: ['Es ist …', '…'],
              variants: [
                { taskDe: 'Es ist Morgen. Ihre Uhr zeigt 8.30. Sagen Sie Lena die Uhrzeit.', taskEn: 'It is morning. Your watch shows 8.30. Tell Lena the time.', time: '8:30', example: 'Es ist halb neun.' },
                { taskDe: 'Es ist Morgen. Ihre Uhr zeigt 7.15. Sagen Sie Lena die Uhrzeit.', taskEn: 'It is morning. Your watch shows 7.15. Tell Lena the time.', time: '7:15', example: 'Es ist Viertel nach sieben.' },
                { taskDe: 'Es ist Morgen. Ihre Uhr zeigt 9.45. Sagen Sie Lena die Uhrzeit.', taskEn: 'It is morning. Your watch shows 9.45. Tell Lena the time.', time: '9:45', example: 'Es ist Viertel vor zehn.' },
              ] },
            { canDo: 0, taskDe: 'Später am Tag: Fragen Sie Lena nach der Uhrzeit.', taskEn: 'Later in the day: ask Lena the time.',
              accepted: ['Wie spät ist es?', 'Wie viel Uhr ist es?', 'Wie spät ist es jetzt?', 'Wie viel Uhr ist es jetzt?', 'Wie spät haben wir es?', 'Entschuldigung, wie spät ist es?', 'Weißt du, wie spät es ist?'] },
            { canDo: 2, cue: { de: 'Wann stehst du morgens auf?', en: 'When do you get up in the morning?' }, taskDe: 'Antworten Sie mit einem Satz.', taskEn: 'Say when you get up, in one sentence.', slot: 'clock',
              accepted: ['Ich stehe um … auf.', 'Um … stehe ich auf.', 'Ich stehe morgens um … auf.', 'Morgens stehe ich um … auf.', { frame: 'Um … stehe ich … auf.', slot: 'when' }, { frame: '… stehe ich um … auf.', slot: 'when' }, { frame: 'Ich stehe … um … auf.', slot: 'when' }], example: 'Ich stehe um sechs Uhr auf.' },
            // The day and time are given; the learner asks with the set phrase „Hast du … Zeit?" and „am", „um".
            { canDo: 1, slot: 'when',
              variants: [
                { taskDe: 'Freitag, 10 Uhr: Fragen Sie Lena, ob sie dann Zeit hat.', taskEn: 'Friday, 10 o’clock: ask Lena if she has time then.', when: 'freitag 10:00', example: 'Hast du am Freitag um zehn Uhr Zeit?',
                  accepted: ['Hast du … Zeit?', 'Bist du … frei?', 'Hast du … frei?', 'Hast du Zeit …?', 'Bist du frei …?', 'Hast du frei …?'] },
                { taskDe: 'Donnerstag, 16.15 Uhr: Fragen Sie Lena, ob sie dann Zeit hat.', taskEn: 'Thursday, 4.15 pm: ask Lena if she has time then.', when: 'donnerstag 16:15', example: 'Hast du am Donnerstag um Viertel nach vier Zeit?',
                  accepted: ['Hast du … Zeit?', 'Bist du … frei?', 'Hast du … frei?', 'Hast du Zeit …?', 'Bist du frei …?', 'Hast du frei …?'] },
                { taskDe: 'Montag, 9.30 Uhr: Fragen Sie Lena, ob sie dann Zeit hat.', taskEn: 'Monday, 9.30 am: ask Lena if she has time then.', when: 'montag 9:30', example: 'Hast du am Montag um halb zehn Zeit?',
                  accepted: ['Hast du … Zeit?', 'Bist du … frei?', 'Hast du … frei?', 'Hast du Zeit …?', 'Bist du frei …?', 'Hast du frei …?'] },
              ] },
            // Lena says yes; the learner agrees the time (a „bis …" names the same day).
            { canDo: 1, taskDe: 'Lena hat Zeit. Sagen Sie ja zu dem Termin.', taskEn: 'Lena is free then. Agree to the time.', slot: 'when', whenPartial: true,
              answerWords: ['Ja', 'Gern', 'Gerne', 'Gut', 'Sehr gut', 'Super', 'Prima', 'Toll', 'Schön', 'Okay', 'Das ist gut', 'Das passt', 'Das passt gut'],
              accepted: ['Ja, gern.', 'Bis dann!', 'Bis …!', 'Dann bis …!', 'Dann …', 'Das passt mir.', 'Ich habe dann Zeit.', 'Ich habe Zeit.', 'Das ist gut für mich.',
                '… ist gut.', '… passt.', '… passt gut.', '… habe ich Zeit.', '… bin ich frei.'],
              variants: [
                { cue: { de: 'Ja, am Freitag um zehn bin ich frei.', en: 'Yes, I am free on Friday at ten.' }, when: 'freitag 10:00' },
                { cue: { de: 'Ja, am Donnerstag um Viertel nach vier bin ich frei.', en: 'Yes, I am free on Thursday at a quarter past four.' }, when: 'donnerstag 16:15' },
                { cue: { de: 'Ja, am Montag um halb zehn bin ich frei.', en: 'Yes, I am free on Monday at half past nine.' }, when: 'montag 9:30' },
              ] },
            { canDo: 3, cue: { de: 'Wann hast du noch Zeit?', en: 'When else do you have time?' }, taskDe: 'Antworten Sie mit einem Satz.', taskEn: 'Say when you have time, in one sentence.',
              accepted: ['… habe ich … Zeit.', 'Ich habe … Zeit.', '… bin ich … frei.', 'Ich bin … frei.', '… habe ich … frei.', 'Ich habe … frei.'], slot: 'when', example: 'Am Dienstag habe ich abends Zeit.' },
            { canDo: 1, taskDe: 'Lena sagt, wann ihr Termin ist. Schreiben Sie den Tag und die Uhrzeit.', taskEn: 'Lena says when her appointment is. Write down the day and the time.',
              variants: [
                { listen: 'Mein Termin beim Arzt ist am Dienstag, morgens um halb zehn.', when: 'dienstag 9:30', example: 'Dienstag, 9.30 Uhr' },
                { listen: 'Mein Termin beim Arzt ist am Freitag um sechzehn Uhr fünfzehn.', when: 'freitag 16:15', example: 'Freitag, 16.15 Uhr' },
                { listen: 'Mein Termin beim Arzt ist am Montag, morgens um Viertel vor acht.', when: 'montag 7:45', example: 'Montag, 7.45 Uhr' },
              ] },
          ],
          repeat: [
            [{ en: 'Part 1: the words', de: 'Teil 1: die Wörter' }, { en: 'Part 2: telling the time (halb, Viertel)', de: 'Teil 2: die Uhrzeit sagen (halb, Viertel)' }],
            [{ en: 'Part 1: the scene', de: 'Teil 1: die Szene' }, { en: 'Part 2: um, am', de: 'Teil 2: um, am' }],
            { en: 'Part 1: the scene', de: 'Teil 1: die Szene' },
            { en: 'Part 1: the scene', de: 'Teil 1: die Szene' },
          ],
        },
      },
      nextHook: {
        de: 'Ana hat Durst und geht ins Café. Kann sie auf Deutsch bestellen?',
        en: 'Ana is thirsty and goes to a café. Can she order in German?',
      },
      title: 'Termine und Uhrzeit',
      situation: 'Verabredungen, Uhrzeit und Tagesablauf',
      handlungsfeld: 'Gesundheit und Ämter: Termine vereinbaren',
      canDo: [
        'Ich kann nach der Uhrzeit fragen und die Uhrzeit sagen.',
        'Ich kann einen Termin vereinbaren.',
        'Ich kann über meinen Tag sprechen.',
        'Ich kann sagen, wann ich Zeit habe.',
      ],
      examTeile: ['Schreiben Teil 2'],
      grammarSlugs: ['time-and-dates', 'present-tense-regular', 'separable-verbs-intro'],
      primarySlug: 'time-and-dates',
      minutes: 15,
      wortfeld: [
        { de: 'die Uhrzeit', word: 'Uhrzeit', article: 'die', plural: 'Uhrzeiten', en: 'time (clock time)', wordId: '16f6813d-5f8b-4fd3-b575-2f64db21e6e7' },
        { de: 'die Zeit', word: 'Zeit', article: 'die', plural: 'Zeiten', en: 'time', wordId: 'e4d1fa01-6381-4593-b9d1-e0fb72f5ab49' },
        { de: 'der Termin', word: 'Termin', article: 'der', plural: 'Termine', en: 'appointment', wordId: 'f185c3e3-f500-41e6-b1c9-c0470f9343c1' },
        { de: 'pünktlich', word: 'pünktlich', article: null, plural: null, en: 'punctual, on time', wordId: '56f22ec2-7fe2-4ff7-b64b-91be9a0abcf1' },
        { de: 'zu spät', word: 'zu spät', article: null, plural: null, en: 'too late', wordId: 'c86cfd40-5bc1-421d-a6a1-cef236812adb' },
        { de: 'die Verspätung', word: 'Verspätung', article: 'die', plural: 'Verspätungen', en: 'delay', wordId: '00f57653-edbf-480c-8a0a-1b39518744e1' },
        // verspätet/rechtzeitig (neither in the A1 Wortliste) gave way to the clock-time words the
        // notice actually uses, and the week is now learnt as a set (DaF review, L8).
        { de: 'halb', word: 'halb', article: null, plural: null, en: 'half (to the next hour): halb neun = 8.30', wordId: 'cc37acc3-4937-4d79-a6b1-5960406aa578' },
        { de: 'Viertel nach', word: 'Viertel nach', article: null, plural: null, en: 'quarter past', wordId: 'ed21a1d7-ab09-4aeb-8123-1b057552c7c4' },
        { de: 'Viertel vor', word: 'Viertel vor', article: null, plural: null, en: 'quarter to', wordId: '6d9cc58e-6ce6-4e04-abd1-acc67576d29e' },
        { de: 'der Wecker', word: 'Wecker', article: 'der', plural: 'Wecker', en: 'alarm clock', wordId: '02801836-9974-4da2-9f1c-27c4bb1c5966' },
        { de: 'aufstehen', word: 'aufstehen', article: null, plural: null, en: 'to get up', wordId: 'b9753cfc-8f74-4540-9315-7f4d4ef332ea' },
        { de: 'morgens', word: 'morgens', article: null, plural: null, en: 'in the morning(s)', wordId: 'a10207a1-65eb-4b21-b256-4869123cae0f' },
        { de: 'nachmittags', word: 'nachmittags', article: null, plural: null, en: 'in the afternoon(s)', wordId: 'e977640a-5805-4c5d-91b1-dc62c0235a4e' },
        { de: 'abends', word: 'abends', article: null, plural: null, en: 'in the evening(s)', wordId: '9b059418-c75c-477b-93ae-f412a3dca3bf' },
        // der Abend was the one missing part of the day (abends, morgens, nachmittags were there) and
        // the pool asks for „die Ankunft am Abend“ in L10; der Vormittag and der Nachmittag appeared
        // nowhere in the Lektion and gave up their slots. die Verabredung doubled der Termin without
        // the Lektion ever naming the difference, and aufwachen doubled aufstehen (review #2, L8).
        { de: 'der Abend', exampleDe: 'Der Abend ist frei. Der Termin ist am Morgen.', word: 'Abend', article: 'der', plural: 'Abende', en: 'evening', wordId: '2f8b57f8-3935-4b4b-8072-2ee700aeec18' },
        { de: 'der Montag', word: 'Montag', article: 'der', plural: 'Montage', en: 'Monday', wordId: '74232a41-8578-4826-af22-5c1235360cd9' },
        { de: 'der Dienstag', word: 'Dienstag', article: 'der', plural: 'Dienstage', en: 'Tuesday', wordId: '34b1bf45-b514-4590-ba20-4a83f93f47f9' },
        { de: 'der Mittwoch', word: 'Mittwoch', article: 'der', plural: 'Mittwoche', en: 'Wednesday', wordId: '683072dd-e46c-4a9e-bae7-e2bbc67678ad' },
        { de: 'der Donnerstag', word: 'Donnerstag', article: 'der', plural: 'Donnerstage', en: 'Thursday', wordId: '4bd005d5-2b4e-4de7-b6c9-061f11e41675' },
        { de: 'der Freitag', word: 'Freitag', article: 'der', plural: 'Freitage', en: 'Friday', wordId: '34c2e1e6-005c-4d2f-93d9-c4c285529878' },
        // The week is one set now: Samstag and Sonntag came over from L7 (DaF review #2, L8).
        { de: 'der Samstag', word: 'Samstag', article: 'der', plural: 'Samstage', en: 'Saturday', wordId: 'f975c09d-d4f8-4d3c-b00f-44d1c5c1cef5' },
        { de: 'der Sonntag', word: 'Sonntag', article: 'der', plural: 'Sonntage', en: 'Sunday', wordId: '4b76a3f6-59ae-4e0d-bbe7-b3c9728b814f' },
        { de: 'heute', word: 'heute', article: null, plural: null, en: 'today', wordId: '30eb2fd7-5167-4a2b-9482-b7c57f3d7efe' },
        // The Handlungsfeld is „Gesundheit und Ämter“ and carried no health word at all; krank came
        // over from L11, where it was unused (DaF review #2, L8 and L11).
        { de: 'krank', exampleDe: 'Ich bin krank. Der Termin beim Arzt ist am Montag.', word: 'krank', article: null, plural: null, en: 'sick, ill', wordId: '609580f6-24f7-47c7-b777-2aecc41027ca' },
        { de: 'der Arzt', word: 'Arzt', article: 'der', plural: 'Ärzte', en: 'doctor', wordId: '5785df40-c89c-472f-a65e-72c449a6c634' },
      ],
      dialog: {
        title: 'Wann hast du Zeit?',
        setting: 'Ana und Lena suchen einen Termin.',

        settingEn: 'Ana and Lena are looking for a time to meet.',
        lines: [
          { speaker: 'Ana', de: 'Lena, wann stehst du morgens auf?', en: 'Lena, when do you get up in the morning?' },
          { speaker: 'Lena', de: 'Ich stehe um sechs Uhr auf.', en: 'I get up at six o’clock.' },
          { speaker: 'Ana', de: 'Und wann ist dein Termin?', en: 'And when is your appointment?' },
          { speaker: 'Lena', de: 'Der Termin ist am Montag um Viertel vor acht.', en: 'The appointment is on Monday at a quarter to eight.' },
          // heute and die Verspätung were taught and never heard (DaF review #3, RULE 10).
          { speaker: 'Ana', de: 'Kommst du heute pünktlich? Oder hast du Verspätung?', en: 'Will you be on time today? Or will you be late?' },
          // NOT „Ich habe einen guten Wecker“: that is Adjektivdeklination im Akkusativ, a fifth
          // Vorgriff the course never names, in the Lektion whose exam part is Hören Teil 1.
          { speaker: 'Lena', de: 'Ich bin immer pünktlich. Mein Wecker ist gut.', en: 'I am always on time. My alarm clock is good.' },
          { speaker: 'Ana', de: 'Und am Dienstag? Bist du nachmittags frei?', en: 'And on Tuesday? Are you free in the afternoon?' },
          { speaker: 'Lena', de: 'Am Dienstag bin ich abends frei.', en: 'On Tuesday I am free in the evening.' },
          // Mittwoch, Donnerstag and Freitag were in the Wortfeld and in no line (DaF review #2, §A).
          { speaker: 'Ana', de: 'Und am Mittwoch, am Donnerstag oder am Freitag?', en: 'And on Wednesday, Thursday or Friday?' },
          // Samstag and Sonntag came over from L7 with the rest of the week but appeared in no line,
          // no item and no task of L8 — the week was a set on paper only (DaF review #3).
          { speaker: 'Lena', de: 'Am Mittwoch nicht. Am Freitag, Samstag und Sonntag habe ich frei!', en: 'Not on Wednesday. On Friday, Saturday and Sunday I am free!' },
        ],
      },
      pretest: { promptDe: 'Fragen Sie nach der Uhrzeit.', promptEn: 'Ask what time it is.', model: 'Wie spät ist es?', accepted: ['Wie spät', 'Wie viel Uhr', 'Wann', 'Um wie viel Uhr', 'Entschuldigung, wie spät'] },
      notice: {
        formExamples: ['Der Termin ist um Viertel nach acht.', 'Es ist acht Uhr dreißig.'],
        title: 'um, am – die Uhrzeit sagen',
        bodyDe: 'Uhrzeit mit **um**: um acht Uhr. Frage: **Wie spät ist es?** – Es ist acht Uhr (ohne um). Wochentag mit **am**: am Montag. Umgangssprachlich: **Viertel nach** acht, **Viertel vor** neun, **halb** neun (= 8.30!). Offiziell (Bahn, Radio) lautet die Uhrzeit Stunde + Uhr + Minuten, bis 24: **acht Uhr dreißig**. **Hast du Zeit?**: feste Wendung (haben: Lektion 9).',
        bodyEn: 'For when, a clock time takes **um**: **um acht Uhr**. To say the time, no um: Es ist acht Uhr. A weekday takes **am**: **am Montag**. Everyday speech: **Viertel nach** acht (8.15), **Viertel vor** neun (8.45), **halb** neun (8.30, not 9.30!). Timetables and the radio count to 24, hour + Uhr + minutes: **acht Uhr dreißig**, vierzehn Uhr dreißig (14.30). To ask: Wie spät ist es? **Hast du Zeit?** is a set phrase for now; haben comes in Lesson 9.',
        // Arabic help (2026-11-20): Codex's Modern Standard Arabic from bodyEn, revised after a blind back-translation.
        bodyAr: 'لقول متى يحدث شيء، نستخدم um مع الساعة: um acht Uhr. أمّا لقول كم الساعة، فلا نستخدم um: «Es ist acht Uhr». مع يوم من أيام الأسبوع، نستخدم am: am Montag. في الكلام اليومي: Viertel nach acht (8.15)، Viertel vor neun (8.45)، halb neun (8.30)، وليس 9.30! تستخدم جداول المواعيد والإذاعة نظام 24 ساعة، الساعة + Uhr + الدقائق: acht Uhr dreißig، vierzehn Uhr dreißig (14.30). للسؤال: «Wie spät ist es?». نتعلّم «Hast du Zeit?» في هذه المرحلة كعبارة ثابتة؛ ويأتي haben في Lektion 9.',
        examples: ['Ich stehe um sechs Uhr auf.', 'Der Termin ist am Montag um Viertel vor acht.'],
        ruleSlug: 'time-and-dates',
      },
      phonetik: { focus: 'Satzmelodie in der W-Frage: fallend', focusEn: 'Sentence melody in a W-question: it falls', items: ['Wie SPÄT ist es?', 'WANN kommst du?', 'Wie viel UHR ist es?'] },
      hoeren: { kind: 'dictation', lines: [3, 7] },
      sprechen: {
        // RULE 18: Zeile 3 ist Diktatzeile. Zeile 6 und Zeile 8 sind beide Wochentagszeilen und
        // damit das eigene Thema dieser Lektion.
        readAloud: [6, 8],
        open: {
          teil: 'Sprechen üben',
          promptDe: 'Bitten Sie um einen Termin am Nachmittag und reagieren Sie auf die Antwort.',
          promptEn: 'Ask for an appointment in the afternoon and react to the answer.',
          hintWords: ['der Termin', 'um', 'Zeit haben'],
          // Sie — Teil 3: um einen Termin bitten heißt, mit einer Praxis oder einem Amt sprechen.
          anrede: 'Sie',
          missionOrder: 8,
        },
      },
      schreiben: {
        kind: 'mitteilung',
        taskKey: 'a11-l08',
        taskDe: 'Ihr Termin mit Lena ist am Montag um acht Uhr, aber am Montag geht es nicht. Schreiben Sie Lena eine Nachricht und nennen Sie einen neuen Termin. Beginnen Sie mit einer Anrede und schließen Sie mit einem Gruß.',
        taskEn: 'Your appointment with Lena is on Monday at eight, but Monday does not work. Write Lena a message and suggest a new appointment. Open with a greeting and close with a sign-off. Cover three points: why you are writing; the new day and the new time; a question for Lena.',
        leitpunkte: ['Warum Sie schreiben', 'Neuer Tag und neue Uhrzeit', 'Eine Frage an Lena'],
        minWords: 25,
        maxWords: 45,
        // 37 Wörter, mit dem neuen Tag, der neuen Uhrzeit und einer Frage an Lena.
        sample: 'Hallo Lena! Am Montag komme ich nicht. Ich bin krank. Geht es am Dienstag um halb neun? Noch eine Frage: Bist du dann pünktlich? Viele Grüße, Ana',
      },
      links: { listeningExercise: 4, readingOrder: 3 },
      // Only the primary topic: with two topics the builder drew 5 present-tense items against 2 time
      // items in a Lektion about the clock (DaF review, L8). Revisit once the pool weights topics[0].
      // mustCover (DaF review #9 MAJOR 1): the notice bolds „halb neun (= 8.30!)“ and the Lektion
      // promises the official time of Hören Teil 1/2, and over twelve Lektionen à seven items plus
      // four checkpoints the learner produced NEITHER — the pool held both forms and the seeded draw
      // never reached them. A ceiling on repetition cannot reserve a seat; these two keys do.
      practiceRule: {
        topics: ['time-and-dates'],
        typedMin: 4,
        // A seat may be one of several answers (round 4 of the loop): the one official-time item came back in every draw.
        mustCover: ['halb', ['vierzehn Uhr dreißig', 'zwanzig Uhr fünfundvierzig', 'achtzehn Uhr fünfzehn']],
      },
    },
    {
      nr: 9,
      id: 'a1.1-l09',
      slug: 'im-cafe',
      flow: 'guided',
      guided: {
        read: {
          titleDe: 'Die Karte im Café',
          titleEn: 'The café menu',
          instructionDe: 'Lesen Sie die Karte. Tippen Sie auf ein Wort für seine Bedeutung.',
          instructionEn: 'Read the menu. Tap a word for its meaning.',
          text: 'Café Bremen\nBei uns essen und trinken Sie gut!\nHeute im Café: ein Kellner und eine Kellnerin.\nFrühstück: Montag bis Samstag, 7 bis 11 Uhr\nFrühstück mit Brot und Kaffee: 6 Euro\nSuppe oder Salat: 5 Euro\nKuchen: 3 Euro\nTasse Kaffee oder Tee: 2 Euro\nGlas Orangensaft: 3 Euro',
          questions: [
            {
              promptDe: 'Sie möchten Suppe und eine Tasse Tee. Was kostet das zusammen? Wählen Sie die Antwort.',
              promptEn: 'You would like soup and a cup of tea. How much is that together? Choose the answer.',
              options: ['5 euros.', '7 euros.', '8 euros.'],
              answer: '7 euros.',
              explanationDe: 'Auf der Karte steht: Suppe kostet 5 Euro, eine Tasse Tee kostet 2 Euro. Zusammen sind das 7 Euro.',
              explanationEn: 'The menu says soup is 5 euros and a cup of tea is 2 euros. Together that is 7 euros.',
            },
            {
              promptDe: 'Wann gibt es im Café Frühstück? Wählen Sie die Antwort.',
              promptEn: 'When does the café serve breakfast? Choose the answer.',
              options: ['Monday to Saturday, from 7 to 11.', 'Monday to Friday, from 7 to 11.', 'Every day, from 7 to 11.'],
              answer: 'Monday to Saturday, from 7 to 11.',
              explanationDe: 'Auf der Karte steht: Frühstück von Montag bis Samstag, 7 bis 11 Uhr. Am Sonntag ist kein Frühstück.',
              explanationEn: 'The menu says breakfast is Monday to Saturday, 7 to 11. There is no breakfast on Sunday.',
            },
          ],
        },
        chunks: [
          {
            from: 0,
            to: 2, meaningLines: '966eaa39',
            meaning: {
              promptDe: 'Was möchte Ana? Wählen Sie die Bedeutung.',
              promptEn: 'What would Ana like? Choose the meaning.',
              options: ['She is hungry and orders a soup.', 'She is thirsty and orders a coffee.', 'She is tired and orders a tea.'],
              answer: 'She is thirsty and orders a coffee.',
            },
            say: {
              line: 1,
            },
          },
          {
            from: 2,
            to: 4, meaningLines: '6b30f2c6',
            meaning: {
              promptDe: 'Hat Ana auch Hunger? Wählen Sie die Bedeutung.',
              promptEn: 'Is Ana hungry too? Choose the meaning.',
              options: ['Yes, and she orders cake.', 'Yes, and she orders soup.', 'No, she only wants a drink.'],
              answer: 'Yes, and she orders cake.',
            },
            say: {
              line: 3,
            },
          },
          {
            from: 4,
            to: 6, meaningLines: '092e89a6',
            meaning: {
              promptDe: 'Was bestellt Ana noch? Wählen Sie die Antwort.',
              promptEn: 'What else does Ana order? Choose the answer.',
              options: ['A cup of tea and a mineral water.', 'A glass of orange juice and a beer.', 'A glass of mineral water.'],
              answer: 'A glass of mineral water.',
            },
            say: {
              line: 5,
            },
          },
          {
            from: 6,
            to: 8, meaningLines: 'c7826f5c',
            meaning: {
              promptDe: 'Was kommt sofort? Wählen Sie die Bedeutung.',
              promptEn: 'What is coming right away? Choose the meaning.',
              options: ['Coffee and cake, but no water.', 'Coffee, water and cake.', 'Tea, water and soup.'],
              answer: 'Coffee, water and cake.',
            },
            say: {
              line: 7,
            },
          },
          {
            from: 8,
            to: 10, meaningLines: '5d60ab9c',
            meaning: {
              promptDe: 'Wann hat das Café auch Bier und Wein? Wählen Sie die Bedeutung.',
              promptEn: 'When does the café have beer and wine too? Choose the meaning.',
              options: ['In the afternoon.', 'In the evening.', 'In the morning.'],
              answer: 'In the evening.',
            },
            say: {
              line: 9,
            },
          },
        ],
        // The final check (2026-11-20): in the café with Paul, as the learner themself. What the learner orders
        // is their own and takes the article „möchten" asks for (`thing`, with a measure: „ein Glas Wasser");
        // „haben" is the rule of this Lektion; what is asked for and what is offered change on a retake.
        check: {
          shown: [null, { de: 'Ich kann sagen, dass ich Hunger oder Durst habe.', en: 'I can say that I am hungry or thirsty.' }],
          partner: 'Paul',
          open: {
            en: 'You’ll be a guest at the café, ordering from Paul and responding to his offers. If an answer needs another try, there’s time for that.',
            de: 'Im Café bestellen Sie als Gast bei Paul und reagieren auf seine Angebote. Wenn eine Antwort einen zweiten Versuch braucht, ist dafür Zeit.',
          },
          passed: {
            en: 'You ordered, said whether you were hungry or thirsty, asked politely what was available, and accepted and declined offers. Before the third checkpoint, take a moment to enjoy what you’ve learned.',
            de: 'Sie haben bestellt, gesagt, ob Sie Hunger oder Durst haben, höflich nachgefragt und Angebote angenommen und abgelehnt. Freuen Sie sich vor dem dritten Checkpoint über das, was Sie gelernt haben.',
          },
          turns: [
            // „Sie haben Hunger" gives the situation; the learner says it with „ich habe" (the rule of this Lektion),
            // in a sentence, so a bare „Ja" shows nothing (first DaF review, 2026-11-20). It comes before the orders.
            { canDo: 1, taskDe: 'Antworten Sie mit einem Satz.',
              variants: [
                { cue: { de: 'Guten Tag! Haben Sie Hunger?', en: 'Hello! Are you hungry?' }, taskEn: 'You are hungry. Answer in one sentence.', taskDe: 'Sie haben Hunger. Antworten Sie mit einem Satz.', accepted: ['Ja, ich habe Hunger.', 'Ich habe Hunger.', 'Ja, ich habe großen Hunger.', 'Ja, Hunger habe ich.', 'Hunger habe ich.', 'Ja, ich habe Hunger und Durst.', 'Ja, ich bin hungrig.', 'Ich bin hungrig.', 'Ich habe viel Hunger.', 'Ja, ich habe viel Hunger.'] },
                { cue: { de: 'Guten Tag! Haben Sie Durst?', en: 'Hello! Are you thirsty?' }, taskEn: 'You are thirsty. Answer in one sentence.', taskDe: 'Sie haben Durst. Antworten Sie mit einem Satz.', accepted: ['Ja, ich habe Durst.', 'Ich habe Durst.', 'Ja, ich habe großen Durst.', 'Ja, Durst habe ich.', 'Durst habe ich.', 'Ja, ich habe Hunger und Durst.', 'Ja, ich bin durstig.', 'Ich bin durstig.', 'Ich habe viel Durst.', 'Ja, ich habe viel Durst.'] },
                { cue: { de: 'Guten Tag! Haben Sie Hunger und Durst?', en: 'Hello! Are you hungry and thirsty?' }, taskEn: 'You are hungry and thirsty. Answer in one sentence.', taskDe: 'Sie haben Hunger und Durst. Antworten Sie mit einem Satz.', accepted: ['Ja, ich habe Hunger und Durst.', 'Ich habe Hunger und Durst.', 'Ja, ich habe Durst und Hunger.', 'Ich habe Durst und Hunger.', 'Ja, Hunger und Durst habe ich.', 'Ja, ich bin hungrig und durstig.'] },
              ] },
            { canDo: 0, cue: { de: 'Was möchten Sie trinken?', en: 'What would you like to drink?' }, taskDe: 'Bestellen Sie etwas zu trinken.', taskEn: 'Order something to drink.',
              accepted: ['Ich möchte …, bitte.', 'Ich möchte …', 'Ich möchte … trinken.', 'Ich nehme …', 'Ich trinke …', 'Ich hätte gern …', 'Für mich …', '…'], slot: 'thing', thingKind: ['drink'], example: 'Ich möchte einen Kaffee, bitte.' },
            { canDo: 0, cue: { de: 'Und was möchten Sie essen?', en: 'And what would you like to eat?' }, taskDe: 'Bestellen Sie etwas zu essen.', taskEn: 'Order something to eat.',
              accepted: ['Ich möchte …, bitte.', 'Ich möchte …', 'Ich möchte … essen.', 'Ich nehme …', 'Ich esse …', 'Ich hätte gern …', 'Für mich …', '…'], slot: 'thing', thingKind: ['food'], example: 'Ich möchte eine Suppe, bitte.' },
            { canDo: 2,
              variants: [
                { taskDe: 'Tee: Fragen Sie Paul höflich, ob es das gibt.', taskEn: 'Tea (Tee): ask Paul politely if they have it.', accepted: ['Haben Sie Tee?', 'Haben Sie auch Tee?', 'Haben Sie einen Tee?', 'Gibt es Tee?', 'Gibt es auch Tee?', 'Gibt es hier Tee?', 'Gibt es einen Tee?', 'Entschuldigung, haben Sie Tee?'] },
                { taskDe: 'Suppe: Fragen Sie Paul höflich, ob es das gibt.', taskEn: 'Soup (Suppe): ask Paul politely if they have it.', accepted: ['Haben Sie Suppe?', 'Haben Sie auch Suppe?', 'Haben Sie eine Suppe?', 'Gibt es Suppe?', 'Gibt es auch Suppe?', 'Gibt es hier Suppe?', 'Gibt es eine Suppe?', 'Entschuldigung, haben Sie Suppe?'] },
                { taskDe: 'Orangensaft: Fragen Sie Paul höflich, ob es das gibt.', taskEn: 'Orange juice (Orangensaft): ask Paul politely if they have it.', accepted: ['Haben Sie Orangensaft?', 'Haben Sie auch Orangensaft?', 'Haben Sie einen Orangensaft?', 'Gibt es Orangensaft?', 'Gibt es auch Orangensaft?', 'Gibt es hier Orangensaft?', 'Gibt es einen Orangensaft?', 'Entschuldigung, haben Sie Orangensaft?'] },
              ] },
            { canDo: 3, taskDe: 'Nehmen Sie das Angebot an.', taskEn: 'Accept the offer.',
              accepted: ['Ja, gern.', 'Ja, gerne.', 'Ja, bitte.', 'Ja, danke.', 'Ja, gern, danke.', 'Ja, sehr gern.', 'Gern.', 'Ja.', { frame: 'Ja, …, bitte.', slot: 'thing' }, { frame: 'Ja, ich möchte …', slot: 'thing' }, { frame: 'Ja, gern, …', slot: 'thing' },
                { frame: '…, bitte.', slot: 'thing' }, { frame: '…', slot: 'thing' }, { frame: 'Ich möchte …', slot: 'thing' }, { frame: 'Ich möchte auch …', slot: 'thing' }, { frame: 'Ja, ich möchte auch …', slot: 'thing' }, { frame: 'Ich nehme …', slot: 'thing' }, { frame: 'Ja, …', slot: 'thing' }, 'Ja, bitte, ich habe Durst.', 'Ja, gern, ich habe Durst.', 'Ja, bitte. Ich habe Durst.'],
              variants: [{ cue: { de: 'Möchten Sie auch Wasser?', en: 'Would you like some water too?' }, only: ['Wasser', 'Mineralwasser'] }, { cue: { de: 'Möchten Sie auch Tee?', en: 'Would you like some tea too?' }, only: ['Tee'] }, { cue: { de: 'Möchten Sie auch Kaffee?', en: 'Would you like some coffee too?' }, only: ['Kaffee'] }] },
            { canDo: 3, taskDe: 'Lehnen Sie höflich ab.', taskEn: 'Say no politely.', thingKind: ['drink', 'food'],
              variants: [
                { cue: { de: 'Möchten Sie auch Kuchen?', en: 'Would you like some cake too?' }, accepted: ['Nein, danke.', 'Nein danke.', 'Danke, nein.', 'Nein, vielen Dank.', 'Nein, danke. Ich habe keinen Hunger.', 'Nein, danke, ich habe keinen Hunger.', 'Nein, danke, ich möchte keinen Kuchen.', 'Nein, danke. Ich möchte keinen Kuchen.', 'Danke, ich habe keinen Hunger.', { frame: 'Nein, danke, …', slot: 'thing', negative: true }, { frame: 'Nein, danke, …', slot: 'object', negative: true }, { frame: 'Nein, …, danke.', slot: 'thing', negative: true }, { frame: 'Nein, …, danke.', slot: 'object', negative: true }, { frame: 'Ich möchte …', slot: 'thing', negative: true }, { frame: 'Nein, ich möchte …', slot: 'thing', negative: true }, { frame: 'Nein, danke. Ich möchte …', slot: 'thing', negative: true }, { frame: '…, danke.', slot: 'thing', negative: true }, { frame: '…, danke.', slot: 'object', negative: true }, { frame: 'Danke, …', slot: 'thing', negative: true }, { frame: 'Danke, …', slot: 'object', negative: true }, 'Nein, danke schön.', 'Danke schön, nein.', 'Heute nicht, danke.', 'Danke, heute nicht.', 'Nein, heute nicht, danke.', { frame: 'Nein, danke, ich möchte nur …', slot: 'thing' }, { frame: 'Nein, danke. Ich möchte nur …', slot: 'thing' }] },
                { cue: { de: 'Möchten Sie auch Suppe?', en: 'Would you like some soup too?' }, accepted: ['Nein, danke.', 'Nein danke.', 'Danke, nein.', 'Nein, vielen Dank.', 'Nein, danke. Ich habe keinen Hunger.', 'Nein, danke, ich habe keinen Hunger.', 'Nein, danke, ich möchte keine Suppe.', 'Nein, danke. Ich möchte keine Suppe.', 'Danke, ich habe keinen Hunger.', { frame: 'Nein, danke, …', slot: 'thing', negative: true }, { frame: 'Nein, danke, …', slot: 'object', negative: true }, { frame: 'Nein, …, danke.', slot: 'thing', negative: true }, { frame: 'Nein, …, danke.', slot: 'object', negative: true }, { frame: 'Ich möchte …', slot: 'thing', negative: true }, { frame: 'Nein, ich möchte …', slot: 'thing', negative: true }, { frame: 'Nein, danke. Ich möchte …', slot: 'thing', negative: true }, { frame: '…, danke.', slot: 'thing', negative: true }, { frame: '…, danke.', slot: 'object', negative: true }, { frame: 'Danke, …', slot: 'thing', negative: true }, { frame: 'Danke, …', slot: 'object', negative: true }, 'Nein, danke schön.', 'Danke schön, nein.', 'Heute nicht, danke.', 'Danke, heute nicht.', 'Nein, heute nicht, danke.', { frame: 'Nein, danke, ich möchte nur …', slot: 'thing' }, { frame: 'Nein, danke. Ich möchte nur …', slot: 'thing' }] },
                { cue: { de: 'Möchten Sie auch Wein?', en: 'Would you like some wine too?' }, accepted: ['Nein, danke.', 'Nein danke.', 'Danke, nein.', 'Nein, vielen Dank.', 'Nein, danke. Ich habe keinen Durst.', 'Nein, danke, ich trinke keinen Wein.', 'Nein, danke, ich möchte keinen Wein.', 'Nein, danke. Ich möchte keinen Wein.', 'Danke, ich trinke keinen Alkohol.', { frame: 'Nein, danke, …', slot: 'thing', negative: true }, { frame: 'Nein, danke, …', slot: 'object', negative: true }, { frame: 'Nein, …, danke.', slot: 'thing', negative: true }, { frame: 'Nein, …, danke.', slot: 'object', negative: true }, { frame: 'Ich möchte …', slot: 'thing', negative: true }, { frame: 'Nein, ich möchte …', slot: 'thing', negative: true }, { frame: 'Nein, danke. Ich möchte …', slot: 'thing', negative: true }, { frame: '…, danke.', slot: 'thing', negative: true }, { frame: '…, danke.', slot: 'object', negative: true }, { frame: 'Danke, …', slot: 'thing', negative: true }, { frame: 'Danke, …', slot: 'object', negative: true }, 'Nein, danke schön.', 'Danke schön, nein.', 'Heute nicht, danke.', 'Danke, heute nicht.', 'Nein, heute nicht, danke.', { frame: 'Nein, danke, ich möchte nur …', slot: 'thing' }, { frame: 'Nein, danke. Ich möchte nur …', slot: 'thing' }] },
              ] },
          ],
          repeat: [
            [{ en: 'Part 1: the scene', de: 'Teil 1: die Szene' }, { en: 'Part 2: haben, ich möchte', de: 'Teil 2: haben, ich möchte' }],
            { en: 'Part 2: haben, ich möchte', de: 'Teil 2: haben, ich möchte' },
            [{ en: 'Part 1: the scene', de: 'Teil 1: die Szene' }, { en: 'Part 2: haben, ich möchte', de: 'Teil 2: haben, ich möchte' }],
            { en: 'Part 1: the scene', de: 'Teil 1: die Szene' },
          ],
        },
      },
      nextHook: {
        de: 'Ana steht am Bahnhof und hat viele Fragen: Fährt der Zug nach Österreich? Und was kostet die Fahrkarte?',
        en: 'Ana is at the station with a lot of questions: does the train go to Austria? And what does the ticket cost?',
      },
      title: 'Im Café',
      // The Lektion teaches declining an OFFER, not an invitation — inviting is L12 (review #2, L9).
      // The standard's §2.2 keyword „Einladung“ stays in the string, with the forward pointer.
      situation: 'Essen und Trinken: im Café etwas bestellen',
      handlungsfeld: 'Essen und Trinken: etwas bestellen',
      canDo: [
        'Ich kann im Café etwas bestellen.',
        'Ich kann sagen, dass ich Hunger oder Durst habe.',
        'Ich kann höflich fragen, ob es etwas gibt.',
        'Ich kann ein Angebot annehmen oder höflich ablehnen.',
      ],
      examTeile: ['Sprechen Teil 3', 'Schreiben Teil 1'],
      grammarSlugs: ['verb-haben', 'indefinite-articles'],
      primarySlug: 'verb-haben',
      minutes: 15,
      wortfeld: [
        { de: 'das Café', word: 'Café', article: 'das', plural: 'Cafés', en: 'café', wordId: '28e484dd-af1e-4c43-a788-e0dde46c3f0d' },
        { de: 'das Bier', word: 'Bier', article: 'das', plural: 'Biere', en: 'beer', wordId: 'b39fa2aa-f2cc-4457-abc5-d39c65eb221a' },
        // Eleven drinks and two foods made the Hunger can-do unteachable; Cola and Flasche gave way to
        // the food words SD1 Lesen Teil 2 works with (DaF review, L9).
        { de: 'der Kuchen', word: 'Kuchen', article: 'der', plural: 'Kuchen', en: 'cake', wordId: 'ba939378-112b-44c2-aee2-795e7dff9beb' },
        { de: 'die Suppe', word: 'Suppe', article: 'die', plural: 'Suppen', en: 'soup', wordId: '3593a46a-464f-494a-a09d-ab05c3538e1f' },
        { de: 'der Salat', word: 'Salat', article: 'der', plural: 'Salate', en: 'salad', wordId: '3cc8d993-6ff3-4ea8-8a4c-3e1b0f330f4e' },
        { de: 'das Glas', word: 'Glas', article: 'das', plural: 'Gläser', en: 'glass', wordId: '0e2528d9-929f-4616-96c8-ed2de35098db' },
        { de: 'der Kaffee', word: 'Kaffee', article: 'der', plural: 'Kaffees', en: 'coffee', wordId: '990b6024-f44e-4b48-837c-c00c7f5298e6' },
        { de: 'das Mineralwasser', word: 'Mineralwasser', article: 'das', plural: '—', en: 'mineral water', wordId: 'e53ecdcf-8b61-448e-92df-87161af7bf16' },
        { de: 'der Orangensaft', word: 'Orangensaft', article: 'der', plural: 'Orangensäfte', en: 'orange juice', wordId: 'a1a1db31-6a26-4c9f-9dac-a3631e3642e2' },
        { de: 'die Tasse', word: 'Tasse', article: 'die', plural: 'Tassen', en: 'cup', wordId: 'f670c5e7-2f91-45fe-b08c-18712fa46c7a' },
        { de: 'der Tee', word: 'Tee', article: 'der', plural: 'Tees', en: 'tea', wordId: '61b2fea6-08ab-4629-8354-e1237cde274e' },
        { de: 'das Wasser', word: 'Wasser', article: 'das', plural: '—', en: 'water', wordId: '1ad9dea6-5ffa-4411-9dfd-35c1e1a2084a' },
        { de: 'der Wein', word: 'Wein', article: 'der', plural: 'Weine', en: 'wine', wordId: '5adf5583-3ae3-4355-861a-aff862f32332' },
        { de: 'der Hunger', word: 'Hunger', article: 'der', plural: '—', en: 'hunger', wordId: 'c24eeb7f-d9d0-433c-9144-8ea52ba10732' },
        { de: 'der Durst', word: 'Durst', article: 'der', plural: '—', en: 'thirst', wordId: '2676efa7-e91b-4171-b65b-7c92216fc982' },
        { de: 'der Kellner', word: 'Kellner', article: 'der', plural: 'Kellner', en: 'waiter', wordId: '91650054-9faf-42ab-8835-b0bcca5d760c' },
        { de: 'die Kellnerin', word: 'Kellnerin', article: 'die', plural: 'Kellnerinnen', en: 'waitress', wordId: 'dbf47a75-7192-4ac8-831f-991a7038e190' },
        { de: 'essen', word: 'essen', article: null, plural: null, en: 'to eat', wordId: '276d4ec4-3197-462b-b13b-029eb8da4471' },
        { de: 'trinken', word: 'trinken', article: null, plural: null, en: 'to drink', wordId: 'dd482964-5d26-4f43-b6ca-f6fe201263be' },
        { de: 'das Brot', word: 'Brot', article: 'das', plural: 'Brote', en: 'bread', wordId: '591f344e-c254-431f-9f13-ba89042d23ea' },
        { de: 'das Frühstück', word: 'Frühstück', article: 'das', plural: 'Frühstücke', en: 'breakfast', wordId: '098a88d0-ca99-4787-8dfc-55197af3b08b' },
        { de: 'möchten', word: 'möchten', article: null, plural: null, en: 'would like', wordId: 'ff2864f0-3fbb-47f7-bff8-f95802a66f49' },
        { de: 'sofort', word: 'sofort', article: null, plural: null, en: 'right away', wordId: '3c546555-f5a2-4827-a4ce-4d31d59a3d53' },
      ],
      dialog: {
        title: 'Bestellen im Café',
        setting: 'Ana sitzt im Café. Paul ist Kellner.',

        settingEn: 'Ana is sitting in the café. Paul is a waiter.',
        lines: [
          { speaker: 'Paul', de: 'Guten Tag! Was möchten Sie trinken?', en: 'Good day! What would you like to drink?' },
          { speaker: 'Ana', de: 'Ich habe Durst. Ich möchte einen Kaffee, bitte.', en: 'I am thirsty. I would like a coffee, please.' },
          // die Suppe and der Salat were added to the Wortfeld in #115 and ordered by nobody (§A).
          { speaker: 'Paul', de: 'Haben Sie auch Hunger? Wir haben Suppe, Salat und Kuchen.', en: 'Are you hungry too? We have soup, salad and cake.' },
          { speaker: 'Ana', de: 'Ja, ich habe Hunger. Ich möchte Kuchen, bitte.', en: 'Yes, I am hungry. I would like cake, please.' },
          { speaker: 'Paul', de: 'Möchten Sie auch Wasser?', en: 'Would you like water as well?' },
          // Eight of the 23 Wortfeld entries of the Café-Lektion were ordered by nobody (DaF review #3); the closing
          // lines carry them. Since 2026-11-25 the waiter brings all three things Ana ordered, the guest asks for what
          // she does not see („Haben Sie …?“, the third can-do), and nobody plans breakfast aloud (the Claude score:
          // the waiter forgot the water, „ein Kuchen“ is a whole cake, „Morgen esse ich hier zum Frühstück Brot“ was
          // a word list).
          { speaker: 'Ana', de: 'Ja, ein Glas Mineralwasser, bitte.', en: 'Yes, a glass of mineral water, please.' },
          { speaker: 'Paul', de: 'Gern! Eine Tasse Kaffee, ein Glas Wasser und Kuchen. Das kommt sofort.', en: 'Gladly! A cup of coffee, a glass of water and cake. That is coming right away.' },
          { speaker: 'Ana', de: 'Danke! Haben Sie auch Brot zum Frühstück?', en: 'Thank you! Do you have bread for breakfast too?' },
          { speaker: 'Paul', de: 'Ja, mit Tee oder Orangensaft. Abends haben wir auch Bier und Wein.', en: 'Yes, with tea or orange juice. In the evening we have beer and wine too.' },
          // Ana answers the waiter with one more order (third score, 2026-11-22: „Zum Frühstück trinke ich immer …“ answered nothing).
          { speaker: 'Ana', de: 'Danke! Das Café ist gut. Morgen esse ich hier.', en: 'Thank you! The café is good. Tomorrow I will eat here.' },
        ],
      },
      pretest: {
        promptDe: 'Bestellen Sie im Café etwas zu trinken.',
        promptEn: 'Order something to drink in a café.',
        model: 'Ich möchte einen Kaffee, bitte.',
        accepted: ['Ich möchte', 'Ich nehme', 'Ein'],
      },
      notice: {
        formExamples: ['Du hast Hunger. Er hat Durst. Habt ihr Zeit?'],
        title: 'haben und der feste Ausdruck „Ich möchte …“',
        bodyDe: '**haben**: ich **habe**, du **hast**, er/sie/es **hat**, wir **haben**, ihr **habt**, sie/Sie **haben**. Auch so: ich habe Hunger, ich habe Durst, ich habe Zeit. **Ich möchte …** ist hier ein fester Ausdruck; die Form gehört zu den Modalverben in A1.2.',
        bodyEn: '**haben** (to have) is the second verb to learn as a set: ich **habe**, du **hast**, er/sie/es **hat**, wir **haben**, ihr **habt**, sie/Sie **haben**. Where English says "I am hungry", German uses haben: **Ich habe Hunger**, **Ich habe Durst** (I am thirsty) – and **Zeit** (time) works the same way. To order or ask for something politely, use **Ich möchte …** (I would like …) as a fixed phrase; its grammar belongs to the modal verbs in A1.2.',
        // Arabic help (2026-11-20): Codex's Modern Standard Arabic from bodyEn, revised after a blind back-translation.
        bodyAr: 'haben (لديه) هو الفعل الثاني الذي تتعلّمه بحفظ تصريفه كاملًا: ich habe، du hast، er/sie/es hat، wir haben، ihr habt، sie/Sie haben. عندما نقول «أنا جائع»، تستخدم الألمانية haben: «Ich habe Hunger»، و«Ich habe Durst» (أنا عطشان). وتُستخدم Zeit (وقت) بالطريقة نفسها. لطلب شيء بأدب، استخدم Ich möchte … (أودّ …) كعبارة ثابتة؛ وستتعلّم قواعدها مع أفعال الرغبة والقدرة ونحوها في A1.2.',
        examples: ['Haben Sie auch Hunger? Wir haben Suppe, Salat und Kuchen.', 'Ja, ich habe Hunger. Ich möchte Kuchen, bitte.'],
        ruleSlug: 'verb-haben',
      },
      phonetik: { focus: 'Der Vokal ö in möchten und hören', focusEn: 'The vowel ö in möchten and hören', items: ['MÖCH-te', 'HÖ-ren', 'SCHÖN'] },
      hoeren: { kind: 'dictation', lines: [0, 4] },
      sprechen: {
        readAloud: [1, 3],
        open: {
          teil: 'Sprechen Teil 3',
          promptDe: 'Bitten Sie im Café um ein Glas Wasser und reagieren Sie auf die Antwort.',
          promptEn: 'In a café, ask for a glass of water and react to the answer.',
          hintWords: ['möchten', 'bitte', 'das Glas'],
          // Sie — Teil 3 im Café; der Dialog der Lektion siezt durchgehend („Was möchten Sie trinken?“).
          anrede: 'Sie',
          missionOrder: 7,
        },
      },
      schreiben: {
        kind: 'formular',
        taskKey: 'a11-l09',
        taskDe: 'Ana Chakiri ist im Café. Sie reserviert einen Tisch am Montag um 15 Uhr, für zwei Personen. Ihre Telefonnummer ist 0176 22 44 88. Füllen Sie die Reservierungskarte im Café aus.',
        taskEn: 'Ana Chakiri is in the café. She is reserving a table on Monday at 3 p.m. for two people. Her phone number is 0176 22 44 88. Fill in the reservation card in the café (name, day, time, number of people, phone number).',
        fields: ['Name', 'Tag', 'Uhrzeit', 'Personen', 'Telefonnummer'],
        minWords: 5,
        maxWords: 40,
        sample: 'Name: Chakiri / Tag: Montag / Uhrzeit: 15 Uhr / Personen: 2 / Telefonnummer: 0176 22 44 88',
      },
      links: { listeningExercise: 2, readingOrder: 8 },
      practiceRule: { topics: ['verb-haben', 'indefinite-articles'], topicMin: { 'indefinite-articles': 1 }, typedMin: 3, mustCover: ['einen'] },
    },
    {
      nr: 10,
      id: 'a1.1-l10',
      slug: 'am-bahnhof',
      flow: 'guided',
      guided: {
        read: {
          titleDe: 'Der Bus am Bahnhof',
          titleEn: 'The bus at the station',
          instructionDe: 'Lesen Sie die Information am Bahnhof. Tippen Sie auf ein Wort für seine Bedeutung.',
          instructionEn: 'Read the notice at the station. Tap a word for its meaning.',
          text: 'Bus am Bahnhof Bremen\nSie haben kein Auto? Fahren Sie mit dem Bus!\nIn welches Land fahren Sie?\nDeutschland: Der Bus fährt heute und morgen nach Berlin.\nÖsterreich: Der Bus fährt nächste Woche am Montag.\nIn die Schweiz fährt der Bus leider nicht.\nAbfahrt: immer um 8 Uhr, hier am Bahnhof.\nDie Fahrkarte kaufen Sie beim Fahrer oder bei der Fahrerin.',
          questions: [
            {
              promptDe: 'Wann fährt der Bus nach Österreich? Wählen Sie die Antwort.',
              promptEn: 'When does the bus go to Austria? Choose the answer.',
              options: ['Today and tomorrow.', 'Next week, on Monday.', 'Next week, on Friday.'],
              answer: 'Next week, on Monday.',
              explanationDe: 'In der Information steht: Österreich – der Bus fährt nächste Woche am Montag. Heute und morgen fährt er nach Berlin.',
              explanationEn: 'The notice says the bus to Austria runs next week, on Monday. Today and tomorrow it goes to Berlin.',
            },
            {
              promptDe: 'Wo kaufen Sie die Fahrkarte für den Bus? Wählen Sie die Antwort.',
              promptEn: 'Where do you buy the ticket for the bus? Choose the answer.',
              options: ['At the counter in the station.', 'From a machine at the platform.', 'From the driver of the bus.'],
              answer: 'From the driver of the bus.',
              explanationDe: 'In der Information steht: Die Fahrkarte kaufen Sie beim Fahrer oder bei der Fahrerin.',
              explanationEn: 'The notice says you buy the ticket from the driver: a man (Fahrer) or a woman (Fahrerin).',
            },
          ],
        },
        chunks: [
          {
            from: 0,
            to: 2, meaningLines: '18bcb9cb',
            meaning: {
              promptDe: 'Wann und wo fährt der Zug nach Österreich? Wählen Sie die Antwort.',
              promptEn: 'When and where does the train to Austria leave? Choose the answer.',
              options: ['At four o’clock from platform nine.', 'At nine o’clock from platform five.', 'At nine o’clock from platform four.'],
              answer: 'At nine o’clock from platform four.',
            },
            say: {
              line: 0,
            },
          },
          {
            from: 2,
            to: 4, meaningLines: '7b992c57',
            meaning: {
              promptDe: 'Was sagt Herr Schmidt über den Zug? Wählen Sie die Bedeutung.',
              promptEn: 'What does Herr Schmidt say about the train? Choose the meaning.',
              options: ['The train is on time.', 'The train is delayed.', 'The train is full.'],
              answer: 'The train is on time.',
            },
            say: {
              line: 2,
            },
          },
          {
            from: 4,
            to: 6, meaningLines: 'f6ddabb0',
            meaning: {
              promptDe: 'Was kostet die Fahrkarte? Wählen Sie die Antwort.',
              promptEn: 'How much is the ticket? Choose the answer.',
              options: ['A hundred euros.', 'Ninety euros.', 'Nineteen euros.'],
              answer: 'Ninety euros.',
            },
            say: {
              line: 4,
            },
          },
          {
            from: 6,
            to: 8, meaningLines: '1e572b9d',
            meaning: {
              promptDe: 'Fährt der Zug in die Schweiz? Wählen Sie die Bedeutung.',
              promptEn: 'Does the train go to Switzerland? Choose the meaning.',
              options: ['Yes, it leaves from platform four.', 'No, you have to change in Cologne.', 'No, only the bus goes to Switzerland.'],
              answer: 'No, you have to change in Cologne.',
            },
            say: {
              line: 6,
            },
          },
          {
            from: 8,
            to: 10, meaningLines: '2a40e3d7',
            meaning: {
              promptDe: 'Was sagt die Durchsage? Wählen Sie die Bedeutung.',
              promptEn: 'What does the announcement say? Choose the meaning.',
              options: ['The train is on time.', 'The train is cancelled.', 'The train is delayed.'],
              answer: 'The train is delayed.',
            },
            say: {
              line: 8,
            },
          },
        ],
        // Final check: the learner travels and asks Herr Schmidt (Sie) at the station. Where they go is their
        // own (`place`); the yes/no question puts the verb first (the rule of this Lektion); the price and two
        // announcements are heard and written down, and change on a retake.
        check: {
          shown: [null, null, { de: 'Ich kann in Durchsagen verstehen, wann der Zug fährt und von welchem Gleis.', en: 'I can understand announcements giving a train’s departure time and platform.' }],
          partner: 'Herr Schmidt',
          open: { en: 'You’ll ask Herr Schmidt about your train journey and listen for important details. You can work through the answers at your own pace.', de: 'Sie fragen Herrn Schmidt nach Ihrer Zugreise und hören auf wichtige Angaben. Gehen Sie die Antworten in Ihrem eigenen Tempo durch.' },
          passed: { en: 'You said where you were going, asked about departure and ticket prices, and understood the announcements. That can give you more confidence for your next train journey.', de: 'Sie haben Ihr Reiseziel genannt, nach Abfahrt und Fahrpreis gefragt und die Durchsagen verstanden. Das kann Ihnen für Ihre nächste Zugreise mehr Sicherheit geben.' },
          turns: [
            { canDo: 3, cue: { de: 'Guten Tag! Wohin fahren Sie?', en: 'Hello! Where are you going?' }, taskDe: 'Nennen Sie Ihr Ziel.', taskEn: 'Say where you are going.',
              accepted: ['Ich fahre nach …', 'Nach …', 'Ich möchte nach … fahren.', 'Ich fahre nach Hause.', 'Nach Hause.', { frame: 'Ich fahre in die …', slotIn: ['Schweiz', 'Türkei', 'USA'] }, { frame: 'In die …', slotIn: ['Schweiz', 'Türkei', 'USA'] },
                { frame: 'Ich fahre in den …', slotIn: ['Irak', 'Iran', 'Libanon', 'Sudan', 'Jemen'] }], slot: 'place', slotWords: CHECK_PLACES, example: 'Ich fahre nach Berlin.' },
            { canDo: 0, taskDe: 'Fragen Sie mit Ja/Nein-Frage.',
              variants: [
                { taskDe: 'Jetzt eine andere Reise, Ziel: Berlin. Fragen Sie Herrn Schmidt mit einer Ja/Nein-Frage, ob der Zug dorthin fährt.', taskEn: 'Now another trip, to Berlin: ask Herr Schmidt with a yes/no question whether the train goes there.',
                  accepted: ['Fährt der Zug nach Berlin?', 'Fährt der Zug auch nach Berlin?', 'Fährt dieser Zug nach Berlin?', 'Geht der Zug nach Berlin?', 'Ist das der Zug nach Berlin?', 'Fährt er nach Berlin?', 'Fährt der Zug hier nach Berlin?', 'Fährt ein Zug nach Berlin?'] },
                { taskDe: 'Jetzt eine andere Reise, Ziel: Österreich. Fragen Sie Herrn Schmidt mit einer Ja/Nein-Frage, ob der Zug dorthin fährt.', taskEn: 'Now another trip, to Austria (Österreich): ask Herr Schmidt with a yes/no question whether the train goes there.',
                  accepted: ['Fährt der Zug nach Österreich?', 'Fährt der Zug auch nach Österreich?', 'Fährt dieser Zug nach Österreich?', 'Geht der Zug nach Österreich?', 'Ist das der Zug nach Österreich?', 'Fährt er nach Österreich?', 'Fährt der Zug hier nach Österreich?', 'Fährt ein Zug nach Österreich?'] },
                { taskDe: 'Jetzt eine andere Reise, Ziel: Köln. Fragen Sie Herrn Schmidt mit einer Ja/Nein-Frage, ob der Zug dorthin fährt.', taskEn: 'Now another trip, to Cologne (Köln): ask Herr Schmidt with a yes/no question whether the train goes there.',
                  accepted: ['Fährt der Zug nach Köln?', 'Fährt der Zug auch nach Köln?', 'Fährt dieser Zug nach Köln?', 'Geht der Zug nach Köln?', 'Ist das der Zug nach Köln?', 'Fährt er nach Köln?', 'Fährt der Zug hier nach Köln?', 'Fährt ein Zug nach Köln?'] },
              ] },
            { canDo: 0, cue: { de: 'Ja, der Zug fährt heute.', en: 'Yes, the train goes today.' }, taskDe: 'Sie brauchen die Uhrzeit für Ihren Zug. Fragen Sie Herrn Schmidt.', taskEn: 'Ask when the train leaves.',
              accepted: ['Wann fährt der Zug?', 'Um wie viel Uhr fährt der Zug?', 'Wann fährt er?', 'Um wie viel Uhr fährt er?', 'Wann ist die Abfahrt?', 'Wann fährt der Zug ab?', 'Wann fährt der nächste Zug?', 'Wann geht der Zug?', 'Um wie viel Uhr ist die Abfahrt?',
                { frame: 'Wann fährt der Zug nach …?', slot: 'place' }, { frame: 'Um wie viel Uhr fährt der Zug nach …?', slot: 'place' }, { frame: 'Wann ist die Abfahrt nach …?', slot: 'place' }, { frame: 'Um wie viel Uhr ist die Abfahrt nach …?', slot: 'place' }],
              slotWords: CHECK_PLACES, variants: [{ only: ['Berlin'] }, { only: ['Österreich'] }, { only: ['Köln'] }] },
            { canDo: 1, taskDe: 'Sie brauchen den Preis für Ihre Fahrkarte. Fragen Sie Herrn Schmidt.', taskEn: 'Ask what the ticket costs.',
              accepted: ['Was kostet die Fahrkarte?', 'Wie viel kostet die Fahrkarte?', 'Wie viel Euro kostet die Fahrkarte?', 'Wie teuer ist die Fahrkarte?', 'Was kostet eine Fahrkarte?', 'Wie viel kostet eine Fahrkarte?', 'Wie teuer ist eine Fahrkarte?', 'Was kostet meine Fahrkarte?', 'Wie viel kostet meine Fahrkarte?', 'Was kostet das Ticket?', 'Wie viel kostet das Ticket?', 'Was kostet das?', 'Wie viel kostet das?',
                { frame: 'Was kostet die Fahrkarte nach …?', slot: 'place' }, { frame: 'Wie viel kostet die Fahrkarte nach …?', slot: 'place' }, { frame: 'Was kostet eine Fahrkarte nach …?', slot: 'place' }, { frame: 'Wie viel kostet eine Fahrkarte nach …?', slot: 'place' },
                { frame: 'Kostet die Fahrkarte … Euro?', slot: 'number' }], slotWords: CHECK_PLACES, variants: [{ only: ['Berlin'] }, { only: ['Österreich'] }, { only: ['Köln'] }] },
            { canDo: 1, taskDe: 'Herr Schmidt sagt den Preis. Schreiben Sie ihn auf.', taskEn: 'Herr Schmidt says the price. Write it down.',
              variants: [{ listen: 'Die Fahrkarte kostet fünfzehn Euro.' }, { listen: 'Die Fahrkarte kostet achtzehn Euro.' }, { listen: 'Die Fahrkarte kostet dreißig Euro.' }] },
            { canDo: 2, taskDe: 'Eine Durchsage. Schreiben Sie auf, wann der Zug jetzt fährt.', taskEn: 'An announcement. Write down when the train leaves now.',
              variants: [
                { listen: 'Durchsage: Der Zug nach Berlin hat Verspätung. Er fährt um neun Uhr dreißig.', time: '9:30', example: '9.30 Uhr' },
                { listen: 'Durchsage: Der Zug nach Österreich hat leider Verspätung. Er fährt um zehn Uhr fünfzehn.', time: '10:15', example: '10.15 Uhr' },
                { listen: 'Durchsage: Der Zug nach Köln hat Verspätung. Er fährt um elf Uhr vierzig.', time: '11:40', example: '11.40 Uhr' },
              ] },
            { canDo: 2, taskDe: 'Noch eine Durchsage. Schreiben Sie das Gleis auf.', taskEn: 'Another announcement. Write down the platform (Gleis).',
              variants: [{ listen: 'Durchsage: Der Zug nach Berlin fährt heute von Gleis sieben.' }, { listen: 'Durchsage: Der Zug nach Österreich fährt heute von Gleis drei.' }, { listen: 'Durchsage: Der Zug nach Köln fährt heute von Gleis zwölf.' }] },
          ],
          repeat: [
            [{ en: 'Part 1: the scene', de: 'Teil 1: die Szene' }, { en: 'Part 2: yes/no questions (Fährt der Zug …?)', de: 'Teil 2: Ja/Nein-Fragen (Fährt der Zug …?)' }],
            [{ en: 'Part 1: the words', de: 'Teil 1: die Wörter' }, { en: 'Part 1: the scene', de: 'Teil 1: die Szene' }],
            [{ en: 'Part 1: the scene', de: 'Teil 1: die Szene' }, { en: 'Lesson 8, Part 2: telling the time', de: 'Lektion 8, Teil 2: die Uhrzeit sagen' }],
            [{ en: 'Part 1: the words', de: 'Teil 1: die Wörter' }, { en: 'Part 1: the scene', de: 'Teil 1: die Szene' }],
          ],
        },
      },
      nextHook: {
        de: 'Im Kurs fragt Lena Tim: Was hast du gestern gemacht? Und für Freitag haben die beiden einen Plan.',
        en: 'In class, Lena asks Tim what he did yesterday. And the two of them have a plan for Friday.',
      },
      title: 'Am Bahnhof',
      situation: 'Verkehrsmittel und Reisen',
      handlungsfeld: 'Mobilität und Verkehrsmittel: eine Fahrt planen',
      canDo: [
        'Ich kann fragen, wann der Zug fährt.',
        'Ich kann nach dem Preis einer Fahrkarte fragen.',
        'Ich kann Durchsagen zu Abfahrt und Verspätung verstehen.',
        'Ich kann sagen, wohin ich fahre.',
      ],
      examTeile: ['Sprechen Teil 2'],
      grammarSlugs: ['yes-no-questions', 'verb-haben', 'present-tense-regular'],
      primarySlug: 'yes-no-questions',
      minutes: 15,
      wortfeld: [
        { de: 'der Fahrer', exampleDe: 'Der Fahrer fährt den Bus.', word: 'Fahrer', article: 'der', plural: 'Fahrer', en: 'driver (m)', wordId: 'd5e2f5d9-28b2-4aa3-9669-cab0e96953ee' },
        { de: 'die Fahrerin', exampleDe: 'Die Fahrerin fährt das Auto.', word: 'Fahrerin', article: 'die', plural: 'Fahrerinnen', en: 'driver (f)', wordId: '85aa0d16-8e22-481e-9e9c-67ceae66751e' },
        { de: 'Deutschland', exampleDe: 'Der Zug fährt nach Deutschland.', word: 'Deutschland', article: null, plural: null, en: 'Germany', wordId: 'f59e9ed6-4c90-4792-a69d-921a73b8c103' },
        { de: 'Österreich', word: 'Österreich', article: null, plural: null, en: 'Austria', wordId: '21edee4f-dacc-4a7a-b1ea-2e8f312f7907' },
        { de: 'die Schweiz', word: 'Schweiz', article: 'die', plural: '—', en: 'Switzerland', wordId: 'c3646999-1ca7-4b5e-903a-22a68642ef26' },
        // Four more country names did not cover a Lektion called „Am Bahnhof“; the station lexis of the
        // title and of two can-dos does (DaF review, L10).
        { de: 'der Bahnhof', word: 'Bahnhof', article: 'der', plural: 'Bahnhöfe', en: 'station', wordId: '57180ebe-62ac-4b85-bc55-6f0b46319fda' },
        { de: 'die Abfahrt', word: 'Abfahrt', article: 'die', plural: 'Abfahrten', en: 'departure', wordId: 'cc687805-201f-4cda-b4b4-48a20fad82cd' },
        { de: 'die Ankunft', word: 'Ankunft', article: 'die', plural: 'Ankünfte', en: 'arrival', wordId: '7374721b-f929-4b81-943a-93dc6ba2b9a1' },
        { de: 'das Gleis', word: 'Gleis', article: 'das', plural: 'Gleise', en: 'platform, track', wordId: 'e9a722a3-d2c7-46ae-8421-d8a213451e57' },
        { de: 'das Land', exampleDe: 'Deutschland ist ein Land.', word: 'Land', article: 'das', plural: 'Länder', en: 'country', field: true, wordId: 'b8ff9106-be72-426f-8be3-c0687cf75641' },
        { de: 'morgen', exampleDe: 'Fährt der Zug morgen?', word: 'morgen', article: null, plural: null, en: 'tomorrow', wordId: '79c868e5-5478-4d52-a85a-653c7acf078f' },
        { de: 'umsteigen', word: 'umsteigen', article: null, plural: null, en: 'to change (trains)', wordId: '7cf99ee9-b106-4db9-954f-cb6f17eab4e9' },
        { de: 'nächste Woche', exampleDe: 'Fahren Sie nächste Woche nach Österreich?', word: 'nächste Woche', article: null, plural: null, en: 'next week', wordId: 'ebad6993-2d67-4891-8abe-5b0e74091495' },
        { de: 'leider', word: 'leider', article: null, plural: null, en: 'unfortunately', wordId: 'c76140c6-0461-47e2-98da-567540a79b9c' },
        { de: 'der Zug', word: 'Zug', article: 'der', plural: 'Züge', en: 'train', wordId: '5289f923-0edf-4d16-83ae-e010a14ecad8' },
        { de: 'der Bus', word: 'Bus', article: 'der', plural: 'Busse', en: 'bus', wordId: '879f1d1d-1a84-427b-8c5d-fb15eeb67436' },
        { de: 'das Auto', exampleDe: 'Das Auto ist blau.', word: 'Auto', article: 'das', plural: 'Autos', en: 'car', wordId: '564227da-5f73-4b01-8130-650983c5c578' },
        { de: 'die Fahrkarte', word: 'Fahrkarte', article: 'die', plural: 'Fahrkarten', en: 'ticket', wordId: 'f5fbb306-2e4a-416f-88df-30317db028f1' },
        { de: 'fahren', word: 'fahren', article: null, plural: null, en: 'to go (by vehicle), to drive', wordId: 'ed0d6e08-7781-474d-93ab-c7113738a3af' },
        // weit stood in no Wortfeld although the pool asks „___ der Bahnhof weit?“, and the
        // Durchsage can-do had no Durchsage anywhere in the course (DaF review #2, L10).
        { de: 'weit', word: 'weit', article: null, plural: null, en: 'far', wordId: 'f020024d-86c0-422d-a7a9-a23a40bf706b' },
        { de: 'die Durchsage', word: 'Durchsage', article: 'die', plural: 'Durchsagen', en: 'announcement', wordId: '92f0546c-7d08-4e28-9eed-7ced0f9112b0' },
      ],
      dialog: {
        title: 'Am Schalter',
        setting: 'Ana fragt am Bahnhof nach dem Zug.',

        settingEn: 'Ana asks about the train at the station.',
        lines: [
          { speaker: 'Ana', de: 'Entschuldigung, fährt der Zug nach Österreich?', en: 'Excuse me, does the train go to Austria?' },
          { speaker: 'Herr Schmidt', de: 'Ja, der Zug fährt um neun Uhr von Gleis vier.', en: 'Yes, the train leaves at nine o’clock from platform four.' },
          { speaker: 'Ana', de: 'Hat der Zug Verspätung?', en: 'Is the train delayed?' },
          // Arrival and price fit the trip (the Claude score, 2026-11-25: Bremen to Austria in three hours for fifteen euros).
          { speaker: 'Herr Schmidt', de: 'Nein, er ist pünktlich. Die Ankunft ist abends um acht.', en: 'No, it is on time. The arrival is at eight in the evening.' },
          { speaker: 'Ana', de: 'Kostet die Fahrkarte hundert Euro?', en: 'Does the ticket cost a hundred euros?' },
          { speaker: 'Herr Schmidt', de: 'Nein, sie kostet neunzig Euro.', en: 'No, it costs ninety euros.' },
          // One question, one answer: the line asked about the bus to Switzerland and the platform at once
          // (independent score, 2026-11-22). The line keeps „in die Schweiz“, the direction A1.2 builds on (its RULE 29),
          // and its answer is the reason to change trains (2026-11-25: nobody changes because a train is late).
          { speaker: 'Ana', de: 'Fährt der Zug auch in die Schweiz?', en: 'Does the train go to Switzerland too?' },
          { speaker: 'Herr Schmidt', de: 'Nein. Bitte in Köln umsteigen!', en: 'No. Please change in Cologne!' },
          // The „Durchsagen“ can-do had no announcement to understand (review #2, L10, §A). A dialogue has two speakers
          // (RULE 5), so the man at the counter passes it on; he does not speak it as if he were the loudspeaker
          // (the Claude score, 2026-11-25). It is the dictation line.
          { speaker: 'Ana', de: 'Danke! Ist Gleis vier weit von hier?', en: 'Thank you! Is platform four far from here?' },
          { speaker: 'Herr Schmidt', de: 'Nein. Hören Sie die Durchsage? Der Zug hat Verspätung!', en: 'No. Do you hear the announcement? The train is delayed!' },
        ],
      },
      pretest: {
        promptDe: 'Fragen Sie, ob der Zug nach Österreich fährt.',
        promptEn: 'Ask whether the train goes to Austria.',
        model: 'Fährt der Zug nach Österreich?',
        accepted: ['Fährt', 'Geht', 'Kommt'],
      },
      notice: {
        formExamples: ['fahren: Wir fahren nach Österreich.', 'Fährst du morgen?'],
        title: 'Ja/Nein-Fragen: das Verb steht vorn',
        bodyDe: 'Bei der Ja/Nein-Frage steht das Verb auf Position 1: Der Zug fährt. → **Fährt** der Zug? Die Antwort ist **ja** oder **nein**. Die Satzmelodie steigt am Ende. **fahren** ist unregelmäßig: du **fährst**, er **fährt**.',
        bodyEn: 'A yes/no question needs no helper word like the English "do". Just move the verb to the front: **Der Zug fährt.** (The train is leaving.) → **Fährt der Zug?** (Is the train leaving?). The answer is **ja** or **nein**, and your voice goes up at the end of the question. The verb **fahren** (to go by train, bus or car) changes its vowel in two forms: du **fährst**, er **fährt**.',
        bodyAr: 'لا يحتاج سؤال نعم/لا إلى كلمة مساعدة. فقط انقل الفعل إلى البداية: «Der Zug fährt» (القطار يغادر) → «Fährt der Zug?» (هل يغادر القطار؟). يكون الجواب ja أو nein، وترتفع نبرة صوتك في نهاية السؤال. يتغيّر حرف العلة في الفعل fahren (الذهاب بالقطار أو الحافلة أو السيارة) في صيغتين: du fährst، er fährt.',
        examples: ['Entschuldigung, fährt der Zug nach Österreich?', 'Kostet die Fahrkarte hundert Euro?'],
        ruleSlug: 'yes-no-questions',
      },
      phonetik: { focus: 'Steigende Satzmelodie in der Ja/Nein-Frage', focusEn: 'In a yes/no question the melody rises', items: ['Fährt der ZUG?↗', 'Hast du ZEIT?↗', 'Ist das GLEIS vier?↗'] },
      hoeren: { kind: 'dictation', lines: [1, 9] },
      sprechen: {
        readAloud: [0, 2],
        open: {
          teil: 'Sprechen Teil 2',
          promptDe: 'Fragen und antworten Sie zum Thema Reisen: Zug? Fahrkarte? Wohin?',
          promptEn: 'Ask and answer questions about travelling: the train? the ticket? where to?',
          hintWords: ['fahren', 'die Fahrkarte', 'der Zug'],
          // Sie — Teil 2 zum Thema Reisen: Schalter bzw. Mitkandidat, nicht Freundeskreis.
          anrede: 'Sie',
          missionOrder: null,
        },
      },
      schreiben: {
        kind: 'mitteilung',
        taskKey: 'a11-l10',
        taskDe: 'Schreiben Sie Ihrer Kollegin Frau Ramos: Sie kommen später. Beginnen Sie mit einer Anrede und schließen Sie mit einem Gruß.',
        taskEn: 'Write to your colleague Frau Ramos (formal, with Sie): you will be late. Open with a greeting and close with a sign-off. Cover three points: why you are writing; when you will arrive; what your colleague should do until then.',
        leitpunkte: ['Warum Sie schreiben', 'Wann Sie kommen', 'Was die Kollegin bis dahin machen soll'],
        minWords: 25,
        maxWords: 45,
        // 29 Wörter. Der dritte Leitpunkt („Was die Kollegin bis dahin machen soll“) war im alten
        // Mustertext gar nicht modelliert; die Kollegin wird gesiezt.
        // 2026-10-07 (Entscheidung des Inhabers): Register `formell` in der Aufgabenbank, die Kollegin
        // hat einen Namen und der Mustertext grüßt wie L6. 2026-11-23 (Kurs-Session): die Kollegin heißt
        // Frau Ramos, dieselbe Kollegin wie in L12; Frau Kaya ist nur die Rezeptionistin im Hostel (L1).
        // ROUND 18 (DaF review #17, MAJOR 1 „Fünftens“): „Bitte machen Sie die Arbeit bis zehn Uhr
        // ohne mich.“ ist raus — ein Satz, den niemand schreibt, und er stand da, weil der Formcheck
        // den Auftrags-Leitpunkt am Echo von `machen` entschied (zehn von zwölf richtigen Aufträgen
        // rot). Der Auftrag ist jetzt ein Satz: „Bitte beginnen Sie ohne mich.“ Die andere Fassung
        // der Review, „Bitte rufen Sie Herrn Weber an.“, ist in Lektion 10 NICHT gelehrte Lexis —
        // `anrufen` ist die Satzklammer-Lektion 11 und `Herrn` steht in keiner Liste — und RULE 20
        // (hart 0) meldet beide; `beginnen` ist seit Lektion 5 gelehrt. Der Formcheck muss den
        // Auftrag an der Satzart (Imperativ mit Sie / bitte + Verb) erkennen, nicht am Aufgabenverb —
        // das ist die Regel in `src/lib/lesson/writing.js`, die MAJOR 1 „Zweitens“ bestellt.
        sample: 'Guten Tag, Frau Ramos! Der Zug hat leider Verspätung. Die Kollegen kommen um neun Uhr, ich komme um zehn Uhr. Bitte beginnen Sie ohne mich. Vielen Dank und viele Grüße, Ana',
      },
      // Not listening exercise 3: the final test's Hören asks eight of its questions (abschlusstestA11.js), and
      // practising them here first would measure memory, not listening (2026-11-22).
      links: { listeningExercise: null, readingOrder: 6 },
      // Only the primary topic: the two-topic rule drew haben items twice over from L9 (DaF review, L10).
      practiceRule: { topics: ['yes-no-questions'], typedMin: 4 },
    },
    {
      nr: 11,
      id: 'a1.1-l11',
      slug: 'gestern-und-heute',
      flow: 'guided',
      guided: {
        read: {
          titleDe: 'Tims Zettel für Freitag',
          titleEn: 'Tim’s note for Friday',
          instructionDe: 'Lesen Sie Tims Zettel. Tippen Sie auf ein Wort für seine Bedeutung.',
          instructionEn: 'Read Tim’s note. Tap a word for its meaning.',
          text: 'Wochentag: Freitag\nUm sechs Uhr aufstehen, duschen, frühstücken\nLena anrufen – noch nicht gemacht!\nUm vier Uhr Lena abholen: Sie möchte mitkommen.\nDas Wörterbuch für Lena mitbringen!\nDann einkaufen: Brot, Kaffee und Wasser. Tee habe ich schon.\nUm sieben Uhr nach Hause. Abends bin ich müde.\nLetzte Woche: jeden Tag gearbeitet. Am Sonntag: bis neun schlafen!',
          questions: [
            {
              promptDe: 'Was macht Tim um vier Uhr? Wählen Sie die Antwort.',
              promptEn: 'What does Tim do at four o’clock? Choose the answer.',
              options: ['He calls Lena, and then they have breakfast.', 'He picks Lena up, and then they go shopping.', 'He goes home, and then he sleeps until nine.'],
              answer: 'He picks Lena up, and then they go shopping.',
              explanationDe: 'Auf dem Zettel steht: Um vier Uhr Lena abholen. Dann einkaufen.',
              explanationEn: 'The note says: pick Lena up at four o’clock, then go shopping.',
            },
            {
              promptDe: 'Was kauft Tim nicht? Wählen Sie die Antwort.',
              promptEn: 'What does Tim not buy? Choose the answer.',
              options: ['Tea, because he already has some.', 'Bread, because he already has some.', 'Coffee, because he does not drink it.'],
              answer: 'Tea, because he already has some.',
              explanationDe: 'Auf dem Zettel steht: Tee habe ich schon. Tim kauft Brot, Kaffee und Wasser.',
              explanationEn: 'The note says: I already have tea. Tim buys bread, coffee and water.',
            },
          ],
        },
        chunks: [
          {
            from: 0,
            to: 2, meaningLines: '7d23718c',
            meaning: {
              promptDe: 'Was hat Tim gestern gemacht? Wählen Sie die Bedeutung.',
              promptEn: 'What did Tim do yesterday? Choose the meaning.',
              options: ['He studied German.', 'He was working.', 'He went shopping.'],
              answer: 'He was working.',
            },
            say: {
              line: 1,
            },
          },
          {
            from: 2,
            to: 4, meaningLines: 'f253f48a',
            meaning: {
              promptDe: 'Was sagt Tim über den Morgen? Wählen Sie die Bedeutung.',
              promptEn: 'What does Tim say about his mornings? Choose the meaning.',
              options: ['He gets up at six and is tired.', 'He gets up at seven and is tired.', 'He gets up at six and feels fine.'],
              answer: 'He gets up at six and is tired.',
            },
            say: {
              line: 3,
            },
          },
          {
            from: 4,
            to: 6, meaningLines: '38cad4d1',
            meaning: {
              promptDe: 'Was macht Tim am Freitag? Wählen Sie die Bedeutung.',
              promptEn: 'What is Tim doing on Friday? Choose the meaning.',
              options: ['He is working and cannot go shopping.', 'He is staying at home and sleeping in.', 'He is going shopping and asks Lena to come.'],
              answer: 'He is going shopping and asks Lena to come.',
            },
            say: {
              line: 5,
            },
          },
          {
            from: 6,
            to: 8, meaningLines: 'a8a93210',
            meaning: {
              promptDe: 'Was sagt Lena? Wählen Sie die Bedeutung.',
              promptEn: 'What does Lena say? Choose the meaning.',
              options: ['She is coming along and is bringing a bag.', 'She cannot come and will call Tim next week.', 'She is coming along and will pick Tim up at six.'],
              answer: 'She is coming along and is bringing a bag.',
            },
            say: {
              line: 7,
            },
          },
          {
            from: 8,
            to: 10, meaningLines: 'f7793e6f',
            meaning: {
              promptDe: 'Bis wann schläft Tim? Wählen Sie die Bedeutung.',
              promptEn: 'Until when does Tim sleep? Choose the meaning.',
              options: ['Until six; his brother sleeps until nine.', 'Until nine; his brother sleeps until six.', 'Until eight, then he has a shower.'],
              answer: 'Until six; his brother sleeps until nine.',
            },
            say: {
              line: 9,
            },
          },
        ],
        // Final check: before class the learner talks with Lena (du) about their own day. „Ich habe gearbeitet"
        // and „Was hast du gestern gemacht?" are the two fixed expressions; the verbs of two parts (the rule of
        // this Lektion) close the sentence; the day Lena shops changes on a retake.
        check: {
          shown: [{ de: 'Ich kann sagen, was ich morgens mache.', en: 'I can say what I do in the morning.' }],
          partner: 'Lena',
          open: { en: 'You’ll talk with Lena about your day and arrange to go shopping together. The words you already know are a good place to start.', de: 'Sie sprechen mit Lena über Ihren Tag und verabreden sich zum Einkaufen. Die Wörter, die Sie schon kennen, sind ein guter Anfang.' },
          passed: { en: 'You and Lena talked about yesterday, and you shared your morning routine and whether and when you work. You also made shopping plans together. You’re learning to share more of your life in German.', de: 'Sie haben sich mit Lena über gestern ausgetauscht, von Ihrem Tagesbeginn erzählt und gesagt, ob und wann Sie arbeiten. Außerdem haben Sie sich zum Einkaufen verabredet. Sie lernen, immer mehr aus Ihrem Leben auf Deutsch zu erzählen.' },
          turns: [
            // The can-do says „with two fixed expressions“: the task names them, they verify; another past sentence is BEYOND.
            { canDo: 1, cue: { de: 'Hallo! Was hast du gestern gemacht?', en: 'Hi! What did you do yesterday?' }, taskDe: 'Antworten Sie mit „Ich habe …“ in einem Satz.', taskEn: 'Say it in one sentence with „Ich habe …“.',
              accepted: ['Ich habe gearbeitet.', 'Ich habe nicht gearbeitet.', 'Ich habe gestern gearbeitet.', 'Ich habe eine Pause gemacht.', { frame: 'Ich habe … gearbeitet.', slot: 'adjunct' }, { frame: 'Ich …', slot: 'past' }], taught: ['gearbeitet', 'gemacht'] },
            { canDo: 1, taskDe: 'Jetzt Lena: Fragen Sie nach ihrem Tag gestern.', taskEn: 'Now ask Lena what she did yesterday.',
              accepted: ['Was hast du gestern gemacht?', 'Was hast du gemacht?', 'Und du?', 'Gestern, was hast du gemacht?'] },
            { canDo: 0, cue: { de: 'Und was machst du morgens?', en: 'And what do you do in the morning?' }, taskDe: 'Antworten Sie mit einem Satz.', taskEn: 'Say what you do in the morning, in one sentence.',
              accepted: ['Ich …'], slot: 'activity', partOfDay: 'morgen', example: 'Ich dusche und frühstücke.' },
            { canDo: 3, cue: { de: 'Um wie viel Uhr stehst du auf?', en: 'What time do you get up?' }, taskDe: 'Sagen Sie, um wie viel Uhr Sie aufstehen.', taskEn: 'Say what time you get up, in one sentence.',
              accepted: ['Ich stehe um … auf.', 'Um … stehe ich auf.', 'Ich stehe morgens um … auf.', 'Morgens stehe ich um … auf.', 'Morgens um … stehe ich auf.', { frame: 'Um … stehe ich … auf.', slot: 'when' }, { frame: '… stehe ich um … auf.', slot: 'when' }, { frame: 'Ich stehe … um … auf.', slot: 'when' }],
              slot: 'clock', example: 'Ich stehe um sechs auf.' },
            { canDo: 3, cue: { de: 'Und wann arbeitest du?', en: 'And when do you work?' }, taskDe: 'Antworten Sie mit einem Satz.', taskEn: 'Say when you work, in one sentence.',
              accepted: ['Ich arbeite …', '… arbeite ich.'], slot: 'when', none: 'job', example: 'Ich arbeite am Dienstag.' },
            { canDo: 2, taskDe: 'Fragen Sie Lena.',
              variants: [
                { taskDe: 'Einkaufen am Samstag: Stellen Sie Lena eine Ja/Nein-Frage.', taskEn: 'Saturday: ask Lena a yes/no question about going shopping then.', when: 'samstag', example: 'Kaufst du am Samstag ein?' },
                { taskDe: 'Einkaufen am Freitag: Stellen Sie Lena eine Ja/Nein-Frage.', taskEn: 'Friday: ask Lena a yes/no question about going shopping then.', when: 'freitag', example: 'Kaufst du am Freitag ein?' },
                { taskDe: 'Einkaufen am Montag: Stellen Sie Lena eine Ja/Nein-Frage.', taskEn: 'Monday: ask Lena a yes/no question about going shopping then.', when: 'montag', example: 'Kaufst du am Montag ein?' },
              ],
              accepted: ['Kaufst du … ein?', 'Gehst du … einkaufen?'], slot: 'when', thingsAfter: true },
            { canDo: 2, cue: { de: 'Ja, dann kaufe ich ein. Kommst du mit?', en: 'Yes, I’m going shopping then. Are you coming along?' }, taskDe: 'Sagen Sie, dass Sie mitkommen, mit einem Satz.', taskEn: 'Say that you are coming along, in one sentence.',
              accepted: ['Ja, ich komme mit.', 'Ich komme mit.', 'Ich komme gern mit.', 'Dann komme ich mit.', 'Ich komme mit dir.', 'Ich komme mit dir mit.', 'Ich komme.', { frame: 'Ich komme … mit.', slot: 'when' }, { frame: '… komme ich mit.', slot: 'when' }], whenPartial: true,
              leadWords: ['Ja', 'Gern', 'Gerne', 'Gut', 'Super', 'Prima', 'Toll', 'Okay'], variants: [{ when: 'samstag' }, { when: 'freitag' }, { when: 'montag' }] },
          ],
          repeat: [
            [{ en: 'Part 1: the words', de: 'Teil 1: die Wörter' }, { en: 'Part 1: the scene', de: 'Teil 1: die Szene' }],
            { en: 'Part 1: the scene', de: 'Teil 1: die Szene' },
            [{ en: 'Part 1: the scene', de: 'Teil 1: die Szene' }, { en: 'Part 2: ich kaufe … ein', de: 'Teil 2: ich kaufe … ein' }],
            [{ en: 'Part 2: ich stehe … auf', de: 'Teil 2: ich stehe … auf' }, { en: 'Lesson 8, Part 2: um, am', de: 'Lektion 8, Teil 2: um, am' }],
          ],
        },
      },
      nextHook: {
        de: 'Ana hat bald Geburtstag und plant eine Party. Wen lädt sie ein?',
        en: 'Ana’s birthday is coming up and she is planning a party. Who will she invite?',
      },
      // NOT „Gestern und heute“: the title and can-do 2 promised the Perfekt, which this Lektion
      // defers to A1.2 and teaches as two fixed expressions. The Lektion is the day (review #2, L11).
      title: 'Mein Tag',
      situation: 'Gestern und heute: Tagesablauf mit aufstehen, einkaufen, anrufen',
      handlungsfeld: 'Alltag organisieren: über den Tagesablauf sprechen',
      canDo: [
        'Ich kann über meinen Tagesablauf sprechen.',
        'Ich kann mit zwei festen Ausdrücken sagen, was ich gestern gemacht habe.',
        'Ich kann eine Verabredung zum Einkaufen machen.',
        'Ich kann sagen, wann ich aufstehe und wann ich arbeite.',
      ],
      examTeile: ['Sprechen Teil 2'],
      grammarSlugs: ['separable-verbs-intro', 'present-tense-regular', 'time-and-dates'],
      primarySlug: 'separable-verbs-intro',
      minutes: 15,
      wortfeld: [
        { de: 'gestern', word: 'gestern', article: null, plural: null, en: 'yesterday', wordId: '12fba7c9-bdd2-46e9-90d9-02c2ddd0bba5' },
        { de: 'letzte Woche', exampleDe: 'Letzte Woche habe ich gearbeitet.', word: 'letzte Woche', article: null, plural: null, en: 'last week', wordId: '1f732f26-b03d-44cc-848f-368727f687d9' },
        { de: 'der Tag', word: 'Tag', article: 'der', plural: 'Tage', en: 'day', wordId: '4442348b-1623-4a81-947e-04361d4a6c1e' },
        { de: 'der Wochentag', exampleDe: 'Montag ist ein Wochentag.', word: 'Wochentag', article: 'der', plural: 'Wochentage', en: 'weekday', wordId: '2df94b7e-3050-431d-af30-d7617a5868ee' },
        { de: 'müde', word: 'müde', article: null, plural: null, en: 'tired', wordId: 'f1ba5ef3-a420-4d34-8598-5819dc7ffe2a' },
        { de: 'schon', word: 'schon', article: null, plural: null, en: 'already', wordId: '142081df-56c7-46ff-8e14-844d38e05201' },
        { de: 'noch nicht', word: 'noch nicht', article: null, plural: null, en: 'not yet', wordId: '177cfeb3-1b9b-4bb7-afb9-9a20c4892506' },
        // genau/klar/richtig/sicher were filler in a Lektion about the day; the four daily-routine verbs
        // below carry the can-do, and abholen/mitbringen cover the separable items the pool draws.
        // „jeden“ was a case form — a Wortfeld entry (and SRS card) must be a lemma or a chunk.
        { de: 'jeden Tag', word: 'jeden Tag', article: null, plural: null, en: 'every day', wordId: '610abd2d-3525-4505-873f-f4fb125cb388' },
        { de: 'frühstücken', word: 'frühstücken', article: null, plural: null, en: 'to have breakfast', wordId: 'f9e66eab-2823-48b2-b32f-a921fca16ad6' },
        { de: 'duschen', word: 'duschen', article: null, plural: null, en: 'to shower', wordId: '60ef548d-d7ab-4274-bd5b-ed6eea05c14e' },
        // schlafen is a Vokalwechsel verb and was taken in without the marking the course gives
        // sprechen (L3) and fahren (L7, L10); the card front carries the change (review #2, L11).
        { de: 'schlafen (er schläft)', word: 'schlafen', article: null, plural: null, en: 'to sleep (er schläft)', wordId: '70c4d24c-b501-46d9-91ab-79c4d018b786' },
        { de: 'nach Hause', exampleDe: 'Ich gehe nach Hause.', word: 'nach Hause', article: null, plural: null, en: 'home (direction)', wordId: '4998446b-cfe0-4b28-8a1c-816e83aac793' },
        { de: 'abholen', exampleDe: 'Ich hole Sie am Bahnhof ab.', word: 'abholen', article: null, plural: null, en: 'to pick up, to collect', wordId: 'b26d75f6-1c2e-4749-a6fb-d10515ed285c' },
        { de: 'mitbringen', word: 'mitbringen', article: null, plural: null, en: 'to bring along', wordId: '75574213-060f-4f93-80a9-e6764e9fdd5a' },
        { de: 'einkaufen', word: 'einkaufen', article: null, plural: null, en: 'to go shopping', wordId: '1e4c6cff-59b8-42eb-8de3-b8142d10a6d3' },
        // anrufen came over from L6, where it appeared in no line: this is the Lektion whose dialogue
        // says „Rufst du nach acht an?“ and whose notice takes an|rufen apart. der Kalender was unused and
        // krank moved to L8's Gesundheit Handlungsfeld (review #2, L6 and L11).
        { de: 'anrufen', word: 'anrufen', article: null, plural: null, en: 'to call (on the phone)', wordId: '29a7e95e-d41e-42b3-8fe2-84a90433082b' },
        { de: 'mitkommen', word: 'mitkommen', article: null, plural: null, en: 'to come along', wordId: '889e2bbc-c219-4f4a-8491-317ff014aa38' },
        { de: 'lernen', word: 'lernen', article: null, plural: null, en: 'to learn, to study', wordId: '962b62ac-d60f-4ecf-b501-dcbdcfd7f8e2' },
        // arbeiten moved to L7's Wortfeld: two drawn L7 items drill it (and the -t stem e-Einschub)
        // four Lektionen before it was introduced here (DaF review #5, MAJOR 6). It stays in this
        // Lektion's input (dialogue line 1, notice, Sprechauftrag) — it is simply taught earlier.
      ],
      dialog: {
        title: 'Was hast du gestern gemacht?',
        setting: 'Tim und Lena am Donnerstag im Kurs.',

        settingEn: 'Tim and Lena in class on Thursday.',
        lines: [
          { speaker: 'Lena', de: 'Tim, was hast du gestern gemacht?', en: 'Tim, what did you do yesterday?' },
          { speaker: 'Tim', de: 'Ich habe gearbeitet. Heute lerne ich Deutsch.', en: 'I worked. Today I am studying German.' },
          { speaker: 'Lena', de: 'Und wann stehst du morgens auf?', en: 'And when do you get up in the morning?' },
          { speaker: 'Tim', de: 'Ich stehe um sechs auf. Ich bin müde.', en: 'I get up at six. I am tired.' },
          // The scene is Thursday: „heute“ was answered „am Freitag“ (2026-10 review). „morgen“ is taught in L10.
          { speaker: 'Lena', de: 'Kaufst du morgen ein?', en: 'Are you going shopping tomorrow?' },
          { speaker: 'Tim', de: 'Ja, ich kaufe am Freitag ein. Kommst du mit?', en: 'Yes, I am going shopping on Friday. Are you coming along?' },
          // A bag for the shopping, a call, and when to call: each line answers the one before (third score, 2026-11-22;
          // „Ich bringe Kuchen mit“ followed from nothing).
          { speaker: 'Lena', de: 'Ja, ich komme mit. Ich bringe eine Tasche mit.', en: 'Yes, I am coming along. I will bring a bag.' },
          { speaker: 'Tim', de: 'Gut, ich rufe dich an.', en: 'Good, I will call you.' },
          // frühstücken, duschen, schlafen and mitbringen were Wortfeld-only, so the Tagesablauf
          // can-do rested on three verbs; the last line shows the schlafen vowel change (review #2, §A).
          // Lena gives the reason for „nach acht“, and Tim answers with his own morning (review of 2492a424); „bis sechs“ is
          // Tim getting up at six (line 4).
          { speaker: 'Lena', de: 'Rufst du nach acht an? Ich dusche und frühstücke bis acht.', en: 'Will you call after eight? I shower and have breakfast until eight.' },
          { speaker: 'Tim', de: 'Gut. Ich schlafe jeden Tag bis sechs, mein Bruder schläft bis neun.', en: 'Good. I sleep until six every day, my brother sleeps until nine.' },
        ],
      },
      pretest: { promptDe: 'Sagen Sie, was Sie gestern gemacht haben.', promptEn: 'Say what you did yesterday.', model: 'Ich habe gearbeitet.', accepted: ['Ich habe', 'Gestern habe ich'] },
      notice: {
        formExamples: ['schlafen: Wir schlafen bis neun.'],
        title: 'Trennbare Verben: die Satzklammer',
        bodyDe: 'Trennbare Verben teilen sich: ein|kaufen → Ich **kaufe** am Freitag **ein**. Das Verb steht auf Position 2 (in der Ja/Nein-Frage auf Position 1), die Vorsilbe am Ende. So auch auf|stehen, an|rufen, mit|bringen. **Ich rufe dich an** ist eine feste Wendung. **schlafen** wechselt den Vokal: er **schläft**. **Gemacht** und **gearbeitet** stehen hier als Ganzes — das Muster (Perfekt) kommt in A1.2.',
        bodyEn: 'Some verbs have two parts: **ein|kaufen** (to shop). In a sentence the verb stays in second position (first in a yes/no question) and the prefix goes to the end: **Ich kaufe am Freitag ein.** Same with **auf|stehen** (get up), **an|rufen** (call), **mit|bringen** (bring along). **Ich rufe dich an** is a set phrase. **schlafen** changes its vowel: er **schläft**. **Gemacht** and **gearbeitet** are learned whole; the pattern (Perfekt) comes in A1.2.',
        bodyAr: 'بعض الأفعال لها جزءان: ein|kaufen (التسوّق). في الجملة، يبقى الفعل في المرتبة الثانية (وفي الأولى في سؤال نعم/لا)، ويأتي الجزء الأول في نهاية الجملة: «Ich kaufe am Freitag ein». وكذلك مع auf|stehen (النهوض)، an|rufen (الاتصال)، mit|bringen (إحضار شيء معك). «Ich rufe dich an» عبارة ثابتة. يتغيّر حرف العلة في schlafen: er schläft. احفظ gemacht وgearbeitet كلمتين كاملتين؛ وستأتي القاعدة (Perfekt) في A1.2.',
        examples: ['Ich stehe um sechs auf. Ich bin müde.', 'Ja, ich kaufe am Freitag ein. Kommst du mit?'],
        ruleSlug: 'separable-verbs-intro',
      },
      phonetik: { focus: 'Betonung auf der trennbaren Vorsilbe', focusEn: 'Stress on the separable prefix', items: ['AUF-stehen', 'EIN-kaufen', 'AN-rufen'] },
      hoeren: { kind: 'dictation', lines: [3, 7] },
      sprechen: {
        readAloud: [5, 6],
        open: {
          teil: 'Sprechen Teil 2',
          promptDe: 'Fragen und antworten Sie zum Thema Tagesablauf: aufstehen? arbeiten? einkaufen?',
          promptEn: 'Ask and answer questions about your daily routine: getting up? working? shopping?',
          hintWords: ['aufstehen', 'einkaufen', 'gestern'],
          // Sie — Teil 2 zum Tagesablauf; Gegenüber bleibt die fremde Mitkandidatin.
          anrede: 'Sie',
          missionOrder: null,
        },
      },
      schreiben: {
        kind: 'formular',
        taskKey: 'a11-l11',
        taskDe: 'Tim Berger steht jeden Tag früh auf. Sein Kurs ist am Donnerstag von 9 Uhr bis 12 Uhr, in Zimmer 12. Füllen Sie den Wochenplan für den Kurs aus.',
        taskEn: 'Tim Berger gets up early every day. His course is on Thursday from 9 a.m. to 12 noon, in room 12. Fill in the weekly plan for the course (name, day, course from, course until, room).',
        fields: ['Name', 'Tag', 'Kurs von', 'Kurs bis', 'Zimmer'],
        minWords: 5,
        maxWords: 40,
        sample: 'Name: Tim Berger / Tag: Donnerstag / Kurs von: 9 Uhr / Kurs bis: 12 Uhr / Zimmer: 12',
      },
      // A1.1 has six listening exercises and all six are linked elsewhere; reading 5 was the last
      // unlinked text and belongs here (DaF review, L11).
      links: { listeningExercise: null, readingOrder: 5 },
      practiceRule: { topics: ['separable-verbs-intro', 'present-tense-regular'], typedMin: 3 },
    },
    {
      nr: 12,
      id: 'a1.1-l12',
      slug: 'feste-feiern',
      flow: 'guided',
      guided: {
        read: {
          titleDe: 'Eine Nachricht von Mama und Papa',
          titleEn: 'A message from Mum and Dad',
          instructionDe: 'Lesen Sie die Nachricht von Anas Eltern. Tippen Sie auf ein Wort für seine Bedeutung.',
          instructionEn: 'Read the message from Ana’s parents. Tap a word for its meaning.',
          series: {
            titleDe: 'Die Monate', titleEn: 'The months',
            items: [{ label: '1', de: 'Januar' }, { label: '2', de: 'Februar' }, { label: '3', de: 'März' }, { label: '4', de: 'April' }, { label: '5', de: 'Mai' }, { label: '6', de: 'Juni' }, { label: '7', de: 'Juli' }, { label: '8', de: 'August' }, { label: '9', de: 'September' }, { label: '10', de: 'Oktober' }, { label: '11', de: 'November' }, { label: '12', de: 'Dezember' }],
          },
          text: 'Hallo Ana!\nDanke für die Karte. Wir kommen gern zum Fest.\nDas Datum ist gut: Am Freitag haben wir frei.\nMöchtest du viele Gäste einladen?\nUnd dein Alter? Für uns bist du immer jung!\nDein Zuhause in Bremen ist bestimmt schön.\nAm Samstag möchten wir dich einladen: Du bist unser Gast im Café.\nWir lieben dich. Dein Bruder und seine Frau grüßen dich.\nSchönen Tag noch und bis später am Telefon! Mama und Papa',
          questions: [
            {
              promptDe: 'Kommen Anas Eltern zum Fest? Wählen Sie die Antwort.',
              promptEn: 'Are Ana’s parents coming to the party? Choose the answer.',
              options: ['No, they have to work on Friday.', 'They do not know yet; the date is bad.', 'Yes, they have Friday off and are glad to come.'],
              answer: 'Yes, they have Friday off and are glad to come.',
              explanationDe: 'In der Nachricht steht: Wir kommen gern zum Fest. Am Freitag haben wir frei.',
              explanationEn: 'The message says: we are glad to come to the party. We have Friday off.',
            },
            {
              promptDe: 'Was möchten Mama und Papa am Samstag machen? Wählen Sie die Antwort.',
              promptEn: 'What do Mum and Dad want to do on Saturday? Choose the answer.',
              options: ['Invite Ana to the café as their guest.', 'Buy a present for Ana’s brother.', 'Celebrate again at Ana’s home.'],
              answer: 'Invite Ana to the café as their guest.',
              explanationDe: 'In der Nachricht steht: Am Samstag möchten wir dich einladen. Du bist unser Gast im Café.',
              explanationEn: 'The message says: on Saturday we would like to invite you. You are our guest at the café.',
            },
          ],
        },
        chunks: [
          {
            from: 0,
            to: 2, meaningLines: 'fb9bd034',
            meaning: {
              promptDe: 'Was sagt Ana über ihren Geburtstag? Wählen Sie die Bedeutung.',
              promptEn: 'What does Ana say about her birthday? Choose the meaning.',
              options: ['It is today, and the party is tonight.', 'It is in May, and the party is on Friday.', 'It was last week, and there was no party.'],
              answer: 'It is in May, and the party is on Friday.',
            },
            say: {
              line: 1,
            },
          },
          {
            from: 2,
            to: 4, meaningLines: '580939fd',
            meaning: {
              promptDe: 'Wer kommt zum Fest? Wählen Sie die Bedeutung.',
              promptEn: 'Who is coming to the party? Choose the meaning.',
              options: ['Only Ana’s mum is coming.', 'Ana’s parents cannot come.', 'Ana’s mum and dad are coming.'],
              answer: 'Ana’s mum and dad are coming.',
            },
            say: {
              line: 3,
            },
          },
          {
            from: 4,
            to: 6, meaningLines: '6faef2f1',
            meaning: {
              promptDe: 'Was sagt Ana über die Gäste? Wählen Sie die Bedeutung.',
              promptEn: 'What does Ana say about the guests? Choose the meaning.',
              options: ['Her colleague is invited too, and the guests bring cake.', 'Her brother is coming alone, and Ana buys the cake.', 'Her colleague cannot come, and nobody brings cake.'],
              answer: 'Her colleague is invited too, and the guests bring cake.',
            },
            say: {
              line: 5,
            },
          },
          {
            from: 6,
            to: 8, meaningLines: 'd96558e5',
            meaning: {
              promptDe: 'Was möchte Ana zum Geburtstag? Wählen Sie die Bedeutung.',
              promptEn: 'What would Ana like for her birthday? Choose the meaning.',
              options: ['Maybe a bag; Lena is buying the present.', 'Maybe a book; her brother is buying the present.', 'Nothing at all; she does not want a present.'],
              answer: 'Maybe a book; her brother is buying the present.',
            },
            say: {
              line: 7,
            },
          },
          {
            from: 8,
            to: 10, meaningLines: 'cfdd87ff',
            meaning: {
              promptDe: 'Was sagt Ana zum Abschied? Wählen Sie die Bedeutung.',
              promptEn: 'What does Ana say as they part? Choose the meaning.',
              options: ['Good night, Lena. See you tomorrow!', 'Thank you, Lena. See you on Friday!', 'Take care, Lena. See you soon!'],
              answer: 'Take care, Lena. See you soon!',
            },
            say: {
              line: 9,
            },
          },
        ],
        // Final check: the learner invites Lena (du) to their own party. The month of their birthday and who
        // comes are their own (`month`, `object` with the possessives that are the rule of this Lektion);
        // goodbye takes „Mach's gut“ or „Bis bald“ (`answerWords`), a wish „Schönen Tag noch“.
        check: {
          shown: [null, null, { de: 'Ich kann sagen, wer zu meinem Fest kommt und was ich zum Geburtstag möchte.', en: 'I can say who is coming to my party and what I would like for my birthday.' }, { de: 'Ich kann jemandem einen schönen Tag wünschen und mich verabschieden.', en: 'I can wish someone a nice day and say goodbye.' }],
          partner: 'Lena',
          open: { en: 'A party begins with an invitation. You’ll invite Lena to yours in German and tell her about your celebration.', de: 'Eine Feier beginnt mit einer Einladung. Sie laden Lena auf Deutsch zu Ihrer Feier ein und erzählen ihr davon.' },
          passed: { en: 'You invited Lena, talked about your birthday and guests, and said goodbye with good wishes. You’re heading into the fourth checkpoint with something to feel proud of.', de: 'Sie haben Lena eingeladen, über Ihren Geburtstag und Ihre Gäste gesprochen und sich mit guten Wünschen verabschiedet. Mit diesem Erfolg können Sie stolz in den vierten Checkpoint gehen.' },
          turns: [
            { canDo: 0, cue: { de: 'Hallo! Was machst du am Samstag?', en: 'Hi! What are you doing on Saturday?' }, taskDe: 'Sie feiern am Samstag ein Fest. Laden Sie Lena ein.', taskEn: 'You are having a party on Saturday. Invite Lena.',
              accepted: ['Ich lade dich … ein.', 'Ich lade dich ein.', 'Ich möchte dich … einladen.', 'Ich möchte dich einladen.', 'Kommst du …?', 'Möchtest du … kommen?', 'Komm …!'],
              slot: 'invite', when: 'samstag', whenPartial: true, example: 'Ich lade dich zum Fest ein.' },
            { canDo: 1, cue: { de: 'Ja, ich komme gern! Wann ist dein Geburtstag?', en: 'Yes, I’d love to come! When is your birthday?' }, taskDe: 'Sagen Sie, wann Sie Geburtstag haben. Ein Datum mit Zahlen geht auch.', taskEn: 'Say when your birthday is. A date in numbers is fine.',
              accepted: ['Mein Geburtstag ist im …', 'Ich habe im … Geburtstag.', 'Im … habe ich Geburtstag.', 'Im … ist mein Geburtstag.', 'Ich habe Geburtstag im …', 'Im …', { frame: 'Mein Geburtstag ist am …', day: true }, { frame: 'Ich habe am … Geburtstag.', day: true },
                { frame: 'Am … habe ich Geburtstag.', day: true }, { frame: 'Am … ist mein Geburtstag.', day: true }, { frame: 'Ich habe Geburtstag am …', day: true }, { frame: 'Am …', day: true }],
              slot: 'month', example: 'Mein Geburtstag ist im Mai.' },
            { canDo: 1, taskDe: 'Fragen Sie Lena nach ihrem Geburtstag.', taskEn: 'Now ask Lena when her birthday is.',
              accepted: ['Wann ist dein Geburtstag?', 'Und wann ist dein Geburtstag?', 'Und dein Geburtstag?', 'Wann hast du Geburtstag?', 'In welchem Monat ist dein Geburtstag?', 'In welchem Monat hast du Geburtstag?', 'An welchem Datum hast du Geburtstag?', 'Und du, wann ist dein Geburtstag?'] },
            { canDo: 2, cue: { de: 'Wer kommt noch?', en: 'Who else is coming?' }, taskDe: 'Sagen Sie mit einem Satz, wer zu Ihrem Fest kommt.', taskEn: 'Say who is coming to your party, in one sentence.',
              accepted: [{ frame: '… kommen.', count: 'many' }, { frame: '… kommt.', count: 'one' }], slot: 'object', people: true, example: 'Meine Mama und mein Papa kommen.' },
            { canDo: 2, cue: { de: 'Und was möchtest du zum Geburtstag?', en: 'And what would you like for your birthday?' }, taskDe: 'Sagen Sie, was Sie sich wünschen.', taskEn: 'Say what you would like as a present.',
              accepted: ['Ich möchte …', 'Vielleicht …', 'Ich hätte gern …', 'Ich wünsche mir …', '…'], slot: 'thing', example: 'Ich möchte ein Buch.' },
            { canDo: 3, cue: { de: 'Ich gehe einkaufen.', en: 'I’m going shopping.' }, taskDe: 'Wünschen Sie Lena einen schönen Tag.', taskEn: 'Wish Lena a nice day.',
              accepted: ['Schönen Tag noch!', 'Einen schönen Tag noch!', 'Schönen Tag!', 'Einen schönen Tag!', 'Ich wünsche dir einen schönen Tag!', 'Hab einen schönen Tag!'], leadWords: ['Tschüss', 'Okay', 'Danke', 'Mach’s gut', 'Mach\'s gut', 'Machs gut', 'Bis bald', 'Bis später', 'Bis dann'] },
            { canDo: 3, cue: { de: 'Danke! Tschüss!', en: 'Thanks! Bye!' }, taskDe: 'Verabschieden Sie sich von Lena.', taskEn: 'Say goodbye to Lena.',
              accepted: ['Mach’s gut, bis bald!', 'Bis …!'], slot: 'when', when: 'samstag', whenPartial: true,
              answerWords: ['Mach’s gut', 'Mach\'s gut', 'Machs gut', 'Bis bald', 'Bis später', 'Bis dann', 'Tschüss', 'Auf Wiedersehen'], leadWords: ['Ja', 'Okay', 'Danke'] },
          ],
          repeat: [
            [{ en: 'Part 1: the scene', de: 'Teil 1: die Szene' }, { en: 'Part 1: the words', de: 'Teil 1: die Wörter' }],
            [{ en: 'Part 1: the words', de: 'Teil 1: die Wörter' }, { en: 'Part 1: the scene', de: 'Teil 1: die Szene' }],
            [{ en: 'Part 1: the scene', de: 'Teil 1: die Szene' }, { en: 'Part 2: mein, dein, sein, ihr', de: 'Teil 2: mein, dein, sein, ihr' }],
            [{ en: 'Part 1: the scene', de: 'Teil 1: die Szene' }, { en: 'Part 1: the message from Mum and Dad', de: 'Teil 1: die Nachricht von Mama und Papa' }],
          ],
        },
      },
      nextHook: {
        de: 'In A1.2 geht es weiter: Ana sucht das Rathaus. Findet sie den Weg?',
        en: 'The story continues in A1.2: Ana is looking for the town hall. Will she find the way?',
      },
      title: 'Feste feiern',
      situation: 'Feste: Geburtstag, Einladung und Gäste',
      handlungsfeld: 'Freizeit und soziale Kontakte: einladen und feiern',
      canDo: [
        'Ich kann jemanden zu einem Fest einladen.',
        'Ich kann sagen, in welchem Monat ich Geburtstag habe.',
        // ROUND 17 (RULE 12 split): the family belongs to Lektion 3; this Lektion rehearses the
        // Fest and the Gäste.
        'Ich kann über mein Fest und meine Gäste sprechen.',
        // ROUND 17 (RULE 12 split): `verabschieden` names the act and appears nowhere; the two
        // chunks the Lektion actually says goodbye with do.
        'Ich kann mich mit „Mach’s gut“ und „Bis bald“ verabschieden und gute Wünsche aussprechen.',
      ],
      examTeile: ['Schreiben Teil 2'],
      grammarSlugs: ['possessive-articles', 'verb-sein', 'verb-haben'],
      primarySlug: 'possessive-articles',
      minutes: 15,
      wortfeld: [
        { de: 'der Geburtstag', word: 'Geburtstag', article: 'der', plural: 'Geburtstage', en: 'birthday', wordId: 'c34d4cef-643f-42e3-9d9a-8c3bfcc45f36' },
        { de: 'das Datum', exampleDe: 'Das Datum: 5. Mai.', word: 'Datum', article: 'das', plural: 'Daten', en: 'date', field: true, wordId: '3efd1d54-db2c-4bf9-beb9-eb4d8a6decd1' },
        { de: 'das Alter', exampleDe: 'Mein Alter: 25.', word: 'Alter', article: 'das', plural: '—', en: 'age', field: true, wordId: '6276c62c-9009-4716-880a-410bdb5c9102' },
        { de: 'die Mama', word: 'Mama', article: 'die', plural: 'Mamas', en: 'mum', wordId: '1b7ca804-8c61-43cd-b9cf-7f54ff536ff1' },
        { de: 'der Papa', word: 'Papa', article: 'der', plural: 'Papas', en: 'dad', wordId: 'd4facfd1-4d57-4414-a526-a67b2b4a3c43' },
        // Ehefrau/Ehemann doubled Mann/Frau from L3 and Zwilling is not in the A1 Wortliste. The months
        // are the level's one real gap: no month name appeared anywhere in the 12 Lektionen, while the
        // Geburtstag can-do and SD1 Sprechen Teil 1 need them. They are taught as ONE set (DaF review, L12).
        { de: 'der Monat', word: 'Monat', article: 'der', plural: 'Monate', en: 'month', wordId: 'fe8915e4-c42f-4fb9-bd35-639a491eef18' },
        // „die Monate: Januar bis Dezember“ was a set pretending to be a lemma: as an SRS card it had
        // no front and no back, and its article and plural fitted neither. The Lektion needs ONE month
        // in the input (the birthday line) and the word Monat itself; both are real entries now.
        // „die Gäste“ was a plural posing as a lemma, like the „jeden“ the first review removed.
        { de: 'im Mai', word: 'im Mai', article: null, plural: null, en: 'in May', wordId: 'd5eb5241-106d-46ac-b183-4d95379e5598' },
        { de: 'der Gast', word: 'Gast', article: 'der', plural: 'Gäste', en: 'guest', wordId: '4a663325-9b26-4f8b-9ea6-a8514af6f281' },
        // The plural lives in a CHUNK, which is what the can-do and the Leitpunkt actually say —
        // „die Gäste“ alone was a form, not a word (review #2, L12).
        { de: 'Gäste einladen', word: 'Gäste einladen', article: null, plural: null, en: 'to invite the guests', wordId: '42bcadbd-1fd1-499a-9e29-a4e6678ec7b6' },
        { de: 'die Karte', exampleDe: 'Die Karte ist für Ana.', word: 'Karte', article: 'die', plural: 'Karten', en: 'card', wordId: '824eaef7-c358-42e7-b369-1d4ed5697e31' },
        { de: 'schön', word: 'schön', article: null, plural: null, en: 'beautiful, nice', wordId: '312cc6ce-56a2-4d77-b23c-509dbabfcf02' },
        // bestimmt moved here from L7, where it appeared in no line; line 8 of this dialogue uses it.
        { de: 'bestimmt', word: 'bestimmt', article: null, plural: null, en: 'definitely, surely', wordId: 'b57550d1-a0f3-43a2-a257-2c4f3fa972d7' },
        { de: 'das Zuhause', exampleDe: 'Mein Zuhause ist in Bremen.', word: 'Zuhause', article: 'das', plural: '—', en: 'home', wordId: 'b09adebf-9767-4079-b1ee-b639aec4a733' },
        { de: 'lieben', exampleDe: 'Ich liebe meine Familie.', word: 'lieben', article: null, plural: null, en: 'to love', wordId: 'efd42d40-ceaa-4105-92cb-7b0896a39892' },
        { de: 'grüßen', exampleDe: 'Ich grüße Sie. Schönen Tag noch!', word: 'grüßen', article: null, plural: null, en: 'to greet', wordId: '2b0cba13-bfdd-4f08-82d7-f9b2ea8b6488' },
        { de: 'Bis bald', word: 'Bis bald', article: null, plural: null, en: 'See you soon', wordId: '3c54e79d-d20b-40c5-bdc4-9929ba9521c6' },
        { de: 'Bis später', exampleDe: 'Bis später, Lena!', word: 'Bis später', article: null, plural: null, en: 'See you later', wordId: 'ce5e11f5-b263-4d6f-b381-a190493db09a' },
        { de: 'Schönen Tag noch', exampleDe: 'Auf Wiedersehen! Schönen Tag noch!', word: 'Schönen Tag noch', article: null, plural: null, en: 'Have a nice day', wordId: 'efd72cd3-8751-42d1-abc4-be324bbbebd3' },
        { de: 'Mach\'s gut', word: 'Mach\'s gut', article: null, plural: null, en: 'Take care', wordId: '8751ef96-cac1-43ae-9e11-1dfba1e32d41' },
        { de: 'das Fest', word: 'Fest', article: 'das', plural: 'Feste', en: 'celebration, festival', wordId: 'cd714bdb-4432-4c0c-b417-08824885c3c8' },
        { de: 'die Party', word: 'Party', article: 'die', plural: 'Partys', en: 'party', wordId: '4d67daf5-8c9f-4931-bdbd-857d09e925f4' },
        { de: 'feiern', word: 'feiern', article: null, plural: null, en: 'to celebrate', wordId: '1641c0f4-e043-43fc-b93d-69592716ccc4' },
        { de: 'das Geschenk', word: 'Geschenk', article: 'das', plural: 'Geschenke', en: 'present, gift', wordId: '8206f9ba-5d31-4ac0-92ac-01c85ac75d73' },
        { de: 'einladen', word: 'einladen', article: null, plural: null, en: 'to invite', wordId: 'f04aa1b7-09db-49b6-b23b-deb6d9d8c791' },
      ],
      dialog: {
        title: 'Eine Einladung',
        setting: 'Lena und Ana planen Anas Geburtstag.',

        settingEn: 'Lena and Ana are planning Ana’s birthday.',
        lines: [
          { speaker: 'Lena', de: 'Ana, wann ist dein Geburtstag?', en: 'Ana, when is your birthday?' },
          // A birthday is a DATE, not a weekday: „Mein Geburtstag ist am Freitag“ says the party is on
          // Friday, and can-do 2 („in welchem Monat“) was covered by no sentence at all. The month is
          // in the dialogue, the dictation line, the pretest model and the pool now (review #2, L12).
          { speaker: 'Ana', de: 'Mein Geburtstag ist im Mai. Wir feiern am Freitag.', en: 'My birthday is in May. We celebrate on Friday.' },
          { speaker: 'Lena', de: 'Der Mai ist ein schöner Monat! Kommt deine Mama auch?', en: 'May is a lovely month! Is your mum coming too?' },
          { speaker: 'Ana', de: 'Ja, meine Mama und mein Papa kommen.', en: 'Yes, my mum and my dad are coming.' },
          { speaker: 'Lena', de: 'Und dein Bruder? Kommt seine Frau auch?', en: 'And your brother? Is his wife coming too?' },
          // `der Gast` is the noun of the third Leitpunkt of this Lektion's graded task („Was die
          // Gäste mitbringen sollen“) and stood on no input surface (round 18, DaF review #17,
          // Minor 15 / RULE 23b, hard 0). The line now says the thing the task asks about — the
          // guests bring something — with the L11 Satzklammer the learner has met. Index 5 is in
          // neither window ([1,3] dictation, [0,9] read-aloud).
          { speaker: 'Ana', de: 'Ja. Ich lade auch meine Kollegin ein. Die Gäste bringen Kuchen mit.', en: 'Yes. I am inviting my colleague too. The guests are bringing cake.' },
          { speaker: 'Lena', de: 'Was möchtest du zum Geburtstag?', en: 'What would you like for your birthday?' },
          { speaker: 'Ana', de: 'Vielleicht ein Buch. Mein Bruder kauft das Geschenk.', en: 'Maybe a book. My brother is buying the present.' },
          { speaker: 'Lena', de: 'Eine Party im Mai! Das ist bestimmt schön!', en: 'A party in May! That is sure to be lovely!' },
          { speaker: 'Ana', de: 'Ja! Mach\'s gut, Lena. Bis bald!', en: 'Yes! Take care, Lena. See you soon!' },
        ],
      },
      pretest: {
        promptDe: 'Sagen Sie, in welchem Monat Sie Geburtstag haben.',
        promptEn: 'Say in which month your birthday is.',
        model: 'Mein Geburtstag ist im Mai.',
        accepted: ['Mein Geburtstag ist im', 'Ich habe im', 'Im'],
      },
      notice: {
        formExamples: ['Das ist sein Geschenk. Das ist ihr Buch.', 'Ist das Ihr Büro, Frau Berg?', 'Unser Fest ist am Freitag. Wann ist euer Fest?', 'Unsere Gäste kommen. Kommen eure Gäste auch?'],
        title: 'mein, dein, sein, ihr – Possessivartikel',
        bodyDe: 'Der Possessivartikel zeigt, wem etwas gehört: **mein** Geschenk, **dein** Bruder, **sein** Handy (er), **ihr** Buch (sie: eine Frau oder mehrere), **Ihr** Büro (Sie, immer groß!). Vor femininen Nomen und im Plural kommt **-e** dazu: **meine** Mama. Für Gruppen: **unser** Fest (wir), **euer** Fest (ihr) — vor die-Wörtern **unsere**, **eure**.',
        bodyEn: 'A possessive article says who something belongs to: **mein** Geschenk (my present), **dein** Bruder (your brother, informal), **sein** Handy (his phone), **ihr** Buch (her book, or their book), **Ihr** Büro (your office, polite – always with a capital I). Before a feminine noun and in the plural, add **-e**: **meine** Mama. For groups: **unser** Fest (our party, wir), **euer** Fest (your party, several people, ihr) – and before die-words **unsere**, **eure**.',
        bodyAr: 'توضّح أداة الملكية لمن يكون الشيء أو الشخص: mein Geschenk (هديتي)، dein Bruder (أخوك، بصيغة غير رسمية)، sein Handy (هاتفه)، ihr Buch (كتابها أو كتابهم)، Ihr Büro (مكتبك، بصيغة الاحترام، وبحرف I كبير دائمًا). قبل الاسم المؤنث وفي الجمع، أضف -e: meine Mama. للمجموعات: unser Fest (حفلتنا، wir)، euer Fest (حفلتكم، لعدة أشخاص، ihr). وقبل الكلمات التي تأخذ die: unsere، eure.',
        examples: ['Ana, wann ist dein Geburtstag?', 'Und dein Bruder? Kommt seine Frau auch?'],
        ruleSlug: 'possessive-articles',
      },
      phonetik: { focus: 'Der Diphthong ei in mein und dein', focusEn: 'The diphthong ei in mein and dein', items: ['MEIN', 'DEIN', 'ZWEI'] },
      hoeren: { kind: 'dictation', lines: [1, 3] },
      sprechen: {
        // Line 9, not 5: „Ja! Mach's gut, Lena. Bis bald!“ is the ONLY place in the Lektion where
        // the closing wish is said, and can-do 4 („mich verabschieden und gute Wünsche
        // aussprechen“) was rehearsed nowhere — the learner read line 9 once, silently, and never
        // produced it (DaF review #7, MAJOR 4). readAloud is the surface `score-readaloud` grades,
        // so putting the farewell on it is what makes the last can-do of the course an exercise.
        readAloud: [0, 9],
        open: {
          // An invitation is general conversation practice here, not an SD1 request card.
          teil: 'Sprechen üben',
          promptDe: 'Laden Sie eine Kollegin zu Ihrem Fest ein und reagieren Sie auf die Antwort.',
          promptEn: 'Invite a colleague to your party and react to her answer.',
          hintWords: ['einladen', 'der Geburtstag', 'feiern'],
          // Sie — Teil 3: die Einladung geht an eine Kollegin, und die Lektion prüft genau diese Form (extra-a11-l12-08/09/16, „Ihr Fest, Frau Ramos“).
          anrede: 'Sie',
          missionOrder: null,
        },
      },
      schreiben: {
        kind: 'mitteilung',
        taskKey: 'a11-l12',
        taskDe: 'Schreiben Sie eine Einladung zu Ihrem Geburtstag. Sie feiern im Café. Beginnen Sie mit einer Anrede und schließen Sie mit einem Gruß.',
        taskEn: 'Write an invitation to your birthday party. You are celebrating at the café — say where. Open with a greeting and close with a sign-off. Cover three points: why you are celebrating; the day and the time; what the guests should bring.',
        leitpunkte: ['Warum Sie feiern', 'Tag und Uhrzeit', 'Was die Gäste mitbringen sollen'],
        minWords: 25,
        maxWords: 45,
        // 30 Wörter. Der Possessivartikel ist hier erlaubt: Lektion 12 ist die Lektion, die ihn lehrt.
        // ROUND 16 (DaF review #15, MAJOR 1, RULE 22): „Der Tag ist der 15. Mai“ war der fünfte
        // Formularsatz des Kurses. Der Grund der Einladung steht jetzt als Grund da („Ich habe im
        // Mai Geburtstag.“, wie im Dialog) und Tag und Uhrzeit als Zeitangaben eines Satzes.
        sample: 'Hallo Lena! Ich habe im Mai Geburtstag. Wir feiern am Freitag um acht Uhr im Café. Die Gäste bringen Kuchen und Musik mit. Bringst du bitte den Salat mit? Bis bald, Ana',
      },
      links: { listeningExercise: null, readingOrder: 10 },
      // „Wiederholung“ has to be visible in the practice: the last Lektion before checkpoint 4 mixes
      // all three of its slugs. time-and-dates would belong here too, but grammarSlugs is capped at 3.
      // mustCover: the answer key every draw of this Lektion has to contain at least once
      // (DaF review #6). The polite `Ihr` is graded in Schreiben Teil 2 and Sprechen Teil 3,
      // L12 is the last place it is taught, and without this the seeded draw missed it in a
      // whole attempt — `MAX_SAME_ANSWER_KEY` caps repetition but cannot reserve a seat.
      practiceRule: { topics: ['possessive-articles', 'verb-sein', 'verb-haben', 'indefinite-articles'], topicMin: { 'indefinite-articles': 1 }, typedMin: 4, mustCover: ['Ihr'] },
    },
  ],
  checkpoints: [
    { nr: 1, id: 'a1.1-cp1', afterLektion: 3, writingTaskKey: 'a11-cp1', title: 'Checkpoint 1: Lektion 1–3', assessmentPapers: 4, hoeren: HOEREN_A11['a1.1-cp1'], lesen: LESEN_A11['a1.1-cp1'] },
    { nr: 2, id: 'a1.1-cp2', afterLektion: 6, writingTaskKey: 'a11-cp2', title: 'Checkpoint 2: Lektion 4–6', assessmentPapers: 4, hoeren: HOEREN_A11['a1.1-cp2'], lesen: LESEN_A11['a1.1-cp2'] },
    { nr: 3, id: 'a1.1-cp3', afterLektion: 9, writingTaskKey: 'a11-cp3', title: 'Checkpoint 3: Lektion 7–9', assessmentPapers: 4, hoeren: HOEREN_A11['a1.1-cp3'], lesen: LESEN_A11['a1.1-cp3'] },
    { nr: 4, id: 'a1.1-cp4', afterLektion: 12, writingTaskKey: 'a11-cp4', title: 'Checkpoint 4: Lektion 10–12', assessmentPapers: 4, hoeren: HOEREN_A11['a1.1-cp4'], lesen: LESEN_A11['a1.1-cp4'] },
  ],
};

// The further right answers of the final checks (a11.answers.js), beside each turn's own (`more`), and the German options
// of the comprehension questions (a11.optionsDe.js) beside the English ones.
for (const l of CURRICULUM_A11.lektionen) {
  (l.guided?.chunks || []).forEach((chunk, i) => { chunk.meaning.optionsDe = A11_OPTIONS_DE[l.id]?.scene[i]; });
  (l.guided?.read?.questions || []).forEach((q, i) => { q.optionsDe = A11_OPTIONS_DE[l.id]?.read[i]; });
  (l.guided?.check?.turns || []).forEach((turn, i) => {
    const base = A11_MORE_ANSWERS[`${l.nr}.${i}`];
    if (base) turn.more = base;
    (turn.variants || []).forEach((v, s) => {
      const own = A11_MORE_ANSWERS[`${l.nr}.${i}.${s}`];
      if (own) v.more = [...(base || []), ...own];
    });
  });
}
