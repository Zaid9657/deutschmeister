// A1.1 — the orientation layer for a lost first-time, English-speaking learner.
//
// `a11.js` is the course (German, the single source for every Lektion). This module is the
// English CHROME around it: what the course is, who the people in the dialogues are, what a
// Lektion asks of you, and how long it all takes. It never restates a fact the course does not
// already carry — every figure below is DERIVED from `CURRICULUM_A11` at module load (chapter
// grouping from the checkpoints, the cast from `dialog.lines[].speaker`, minutes from
// `lektion.minutes` and `curriculumPath()`), so a content edit in `a11.js` carries this file
// with it instead of leaving a stale number behind. The only hand-written parts are the
// English renderings, and `tests/course-meta.test.mjs` pins them to the German they render
// (same Lektion ids, same number of can-do lines, every cast name a real speaker).
//
// Language: the course home is an English document (docs language strategy) — the learner
// has not learned German yet, that is why they are here. Inside the quotes the German is the
// course's own wording; outside them the chrome is plain English. The course speaks Sie; the
// chrome speaks "you".
//
// Character facts come from the PERSONAS_A11 table in scripts/validate-curriculum.mjs (RULE 14
// grades dialogue lines against it): Ana is ledig, aus Marokko, Studentin, spricht Arabisch und
// Deutsch; Paul is Kellner; everybody else has no stated fact beyond their setting line. A role
// below may repeat a stated fact or the setting, never add one — "Lena is a nurse" would be a
// fact the course could later contradict.

import { CURRICULUM_A11 } from './a11.js';
import { A11_ART } from './a11.art.js';
import { SESSION_COUNT } from '../../lib/lesson/sessions.js';
import { courseTestDescription, courseTestMinutes } from '../courseTests/index.js';
import { curriculumPath } from './index.js';
import { SUSTAINABLE_PER_WEEK } from '../../lib/course/plan.js';

// ---------------------------------------------------------------------------
// Chapters — the checkpoints decide the grouping, this file only names it
// ---------------------------------------------------------------------------

/**
 * One entry per checkpoint, in order. The GROUPING (which Lektionen belong to which chapter) is
 * read off `curriculum.checkpoints[].afterLektion`; only the names and the one-line story are
 * authored here. If a fifth checkpoint ever appears, the fifth chapter gets a neutral fallback
 * title and the test suite says so.
 */
const CHAPTER_COPY = [
  {
    titleDe: 'Ankommen',
    titleEn: 'Arriving',
    storyEn: 'Ana arrives in Bremen, checks into a hostel, registers at the public office and shows Lena a photo of her family.',
  },
  {
    titleDe: 'Einkaufen und Dinge',
    titleEn: 'Shopping and things',
    storyEn: 'Tim buys furniture at the flea market, Lena and Tim sort out their course bags, and Ana starts her first day at the office.',
  },
  {
    titleDe: 'Alltag und Freizeit',
    titleEn: 'Everyday life and free time',
    storyEn: 'Lena and Tim compare hobbies, Ana and Lena make an appointment, and Ana orders in a café where Paul is the waiter.',
  },
  {
    titleDe: 'Unterwegs und Feiern',
    titleEn: 'Out and about, and celebrating',
    storyEn: 'Ana asks about her train at the station, Tim and Lena talk through a whole day, and Lena helps plan Ana’s birthday party.',
  },
];

/** [[1,2,3],[4,5,6],…] — every Lektion once, cut at each checkpoint. */
export function chapterGroups(curriculum) {
  const groups = [];
  let bucket = [];
  for (const node of curriculumPath(curriculum)) {
    if (node.kind === 'lektion') bucket.push(node.nr);
    if (node.kind === 'checkpoint' && bucket.length) {
      groups.push(bucket);
      bucket = [];
    }
  }
  if (bucket.length) groups.push(bucket);
  return groups;
}

const chapters = chapterGroups(CURRICULUM_A11).map((lektionen, i) => ({
  nr: i + 1,
  lektionen,
  titleDe: CHAPTER_COPY[i]?.titleDe ?? `Kapitel ${i + 1}`,
  titleEn: CHAPTER_COPY[i]?.titleEn ?? `Chapter ${i + 1}`,
  storyEn: CHAPTER_COPY[i]?.storyEn ?? `Lektion ${lektionen[0]} to ${lektionen[lektionen.length - 1]}.`,
}));

// ---------------------------------------------------------------------------
// Characters — who actually speaks, computed from the dialogues
// ---------------------------------------------------------------------------

/**
 * One line per person, consistent with PERSONAS_A11 (see the header). The list of WHO exists,
 * the first Lektion and the Lektionen each person appears in are not typed here: they are read
 * off `dialog.lines[].speaker` below, so a name with no dialogue line cannot end up on the
 * course home, and a new speaker in a11.js shows up with a neutral role until someone writes one.
 */
const CHARACTER_ROLES = {
  Ana: 'A student from Morocco, newly arrived in Bremen — the course follows her first weeks.',
  'Frau Kaya': 'Works at the reception of the hostel where Ana checks in.',
  'Herr Weber': 'From the public office (Bürgerbüro), where Ana registers and later starts work.',
  Lena: 'A learner in the same German course as Ana; her hobby is sport.',
  Tim: 'A learner in the same course, furnishing his room.',
  'Frau Wolf': 'Sells furniture at the flea market.',
  Paul: 'The waiter in the café.',
  'Herr Schmidt': 'Gives train information at the station.',
};

/** The same lines for Deutsch-Modus: each renders the English one above, no fact added. */
const CHARACTER_ROLES_DE = {
  Ana: 'Eine Studentin aus Marokko, neu in Bremen – der Kurs begleitet ihre ersten Wochen.',
  'Frau Kaya': 'Arbeitet am Empfang des Hostels, in dem Ana ankommt.',
  'Herr Weber': 'Vom Bürgerbüro: Dort meldet Ana sich an, und dort fängt sie später an zu arbeiten.',
  Lena: 'Lernt im selben Deutschkurs wie Ana; ihr Hobby ist Sport.',
  Tim: 'Lernt im selben Kurs und richtet sein Zimmer ein.',
  'Frau Wolf': 'Verkauft Möbel auf dem Flohmarkt.',
  Paul: 'Der Kellner im Café.',
  'Herr Schmidt': 'Gibt am Bahnhof Auskunft über die Züge.',
};

/** `{ name, roleEn, roleDe, firstLektion, appearsIn }` for every distinct dialogue speaker, in order of first appearance. */
export function charactersOf(curriculum, roles = CHARACTER_ROLES, rolesDe = CHARACTER_ROLES_DE) {
  const byName = new Map();
  for (const l of curriculum.lektionen) {
    for (const line of l.dialog?.lines ?? []) {
      const name = String(line.speaker || '').trim();
      if (!name) continue;
      const entry = byName.get(name) ?? { name, roleEn: roles[name] ?? `Appears in Lektion ${l.nr}.`, roleDe: rolesDe[name] ?? `Kommt in Lektion ${l.nr} vor.`, firstLektion: l.nr, appearsIn: [] };
      if (!entry.appearsIn.includes(l.nr)) entry.appearsIn.push(l.nr);
      byName.set(name, entry);
    }
  }
  return [...byName.values()].sort((a, b) => a.firstLektion - b.firstLektion || a.name.localeCompare(b.name));
}

const characters = charactersOf(CURRICULUM_A11);

// ---------------------------------------------------------------------------
// Per-Lektion intro — English situation line + a parallel rendering of the can-dos
// ---------------------------------------------------------------------------

/**
 * Keyed by Lektion id. `canDoEn[i]` renders `lektion.canDo[i]` — same length, same order, so a
 * component can show the two side by side. The German chunks inside „…“ are kept as the course
 * writes them: they are what the learner will actually say.
 */
const lektionIntro = {
  'a1.1-l01': {
    situationEn: 'Greeting people, introducing yourself and the alphabet',
    canDoEn: [
      'I can greet someone with „Guten Tag“ and say goodbye with „Auf Wiedersehen“.',
      'I can say what my name is.',
      'I can spell my name.',
      'I can ask how someone is and answer with „Mir geht es gut, danke“.',
    ],
  },
  'a1.1-l02': {
    situationEn: 'Personal details, your job and numbers',
    canDoEn: [
      'I can say where I come from and what my job is.',
      'I can ask what someone’s job is.',
      'I can understand and say the numbers from zero to ten.',
      'I can give my phone number and say where I live.',
      'I can give personal details in a short message.',
    ],
  },
  'a1.1-l03': {
    situationEn: 'Family and languages',
    canDoEn: [
      'I can talk about my family.',
      'I can say which languages I speak.',
      'I can ask someone about their family.',
      'I can say where my family comes from.',
    ],
  },
  'a1.1-l04': {
    situationEn: 'Shopping, furniture and prices',
    canDoEn: [
      'I can ask what something is and what it costs.',
      'I can ask for the price.',
      'I can understand prices up to one hundred euros.',
      'I can say what I am buying.',
    ],
  },
  'a1.1-l05': {
    situationEn: 'Objects and colours',
    canDoEn: [
      'I can name the objects in the classroom.',
      'I can ask where something is and answer with „hier“ or „da“.',
      'I can name colours.',
      'I can ask simple questions in class.',
    ],
  },
  'a1.1-l06': {
    situationEn: 'The office, technology and the telephone',
    canDoEn: [
      'I can say what I need.',
      'I can give my name on the phone.',
      'I can understand a telephone number and a mobile number.',
      'I can ask about the break and about the office.',
    ],
  },
  'a1.1-l07': {
    situationEn: 'Free time and hobbies',
    canDoEn: [
      'I can talk about my hobbies.',
      'I can say what I like doing.',
      'I can ask someone about their hobbies.',
      'I can say when I am free.',
    ],
  },
  'a1.1-l08': {
    situationEn: 'Appointments, the time of day and your daily routine',
    canDoEn: [
      'I can ask for the time and say what time it is.',
      'I can make an appointment.',
      'I can talk about my day.',
      'I can say when I have time.',
    ],
  },
  'a1.1-l09': {
    situationEn: 'Food and drink: ordering something in a café',
    canDoEn: [
      'I can order something in a café.',
      'I can say that I am hungry or thirsty.',
      'I can ask politely whether something is available.',
      'I can accept an offer or decline it politely.',
    ],
  },
  'a1.1-l10': {
    situationEn: 'Transport and travel',
    canDoEn: [
      'I can ask when the train leaves.',
      'I can ask what a ticket costs.',
      'I can understand announcements about departures and delays.',
      'I can say where I am travelling to.',
    ],
  },
  'a1.1-l11': {
    situationEn: 'Yesterday and today: your daily routine with aufstehen, einkaufen, anrufen',
    canDoEn: [
      'I can talk about my daily routine.',
      'I can say what I did yesterday, using two fixed expressions.',
      'I can arrange to go shopping with someone.',
      'I can say when I get up and when I work.',
    ],
  },
  'a1.1-l12': {
    situationEn: 'Celebrations: a birthday, an invitation and the guests',
    canDoEn: [
      'I can invite someone to a celebration.',
      'I can say in which month my birthday is.',
      'I can talk about my party and my guests.',
      'I can say goodbye with „Mach’s gut“ and „Bis bald“ and wish someone well.',
    ],
  },
};

// ---------------------------------------------------------------------------
// Outcomes — six lines, each quoting a can-do, not a promise
// ---------------------------------------------------------------------------

/**
 * Six "by the end of A1.1 you can …" lines. Each is one of the `canDoEn` lines above, chosen to
 * span the course (L1, L2, L4, L8, L9, L10) — so it is the course's own claim, in the course's own
 * words, and the test pins that every line is a can-do the course really teaches. Nothing here
 * about exams, jobs or how fast — outcome promises are banned across the course (a11.js header).
 */
const OUTCOME_SOURCES = [
  ['a1.1-l01', 0],
  ['a1.1-l02', 0],
  ['a1.1-l04', 0],
  ['a1.1-l08', 1],
  ['a1.1-l09', 0],
  ['a1.1-l10', 2],
];

/** "I can say where I come from." → "say where you come from": the list continues „… you can". */
export const outcomeLineEn = (line) => line.replace(/^I can /, '').replace(/\.$/, '')
  .replace(/\bI am\b/g, 'you are').replace(/\bI\b/g, 'you').replace(/\bmy\b/g, 'your').replace(/\bme\b/g, 'you');

const outcomesEn = OUTCOME_SOURCES.map(([id, i]) => outcomeLineEn(lektionIntro[id].canDoEn[i]));
/** Deutsch-Modus shows the same can-dos as the course words them („Ich kann …"). */
const outcomesDe = OUTCOME_SOURCES.map(([id, i]) => CURRICULUM_A11.lektionen.find((l) => l.id === id).canDo[i]);

// ---------------------------------------------------------------------------
// Time — derived from the path, never typed
// ---------------------------------------------------------------------------

/**
 * How long the course takes at the pace `plan.js` calls sustainable.
 *
 * Every node of `curriculumPath()` (Lektion, checkpoint, final test) is one unit of work, exactly
 * as `planFor()` counts them, and carries its own minutes; SUSTAINABLE_PER_WEEK units a week gives
 * the number of weeks, and the total minutes spread over those weeks gives hours per week. No
 * hour figure is written anywhere in this file — `tests/claims.test.mjs` bans retyped figures for
 * a reason, and `tests/course-meta.test.mjs` proves this one moves when the minutes move.
 *
 * Note this is guided lesson time only: the spaced-review sessions and the linked listening,
 * reading and writing practice around each Lektion are extra, and the a11.js header says why they
 * must never be advertised as course content.
 *
 * @param {object} [curriculum]   defaults to CURRICULUM_A11
 * @param {number} [perWeek]      units per week; defaults to SUSTAINABLE_PER_WEEK
 */
export function weeklyEstimate(curriculum = CURRICULUM_A11, perWeek = SUSTAINABLE_PER_WEEK) {
  const path = curriculumPath(curriculum, { testMinutes: courseTestMinutes(curriculum.testSlug) });
  const sum = (kind) => path.filter((n) => n.kind === kind).reduce((acc, n) => acc + (Number(n.minutes) || 0), 0);
  const lektionMinutes = sum('lektion');
  const checkpointMinutes = sum('checkpoint');
  const finalTestMinutes = sum('leveltest');
  const totalMinutes = lektionMinutes + checkpointMinutes + finalTestMinutes;
  const units = path.length;
  const pace = Math.max(1, Number(perWeek) || SUSTAINABLE_PER_WEEK);
  const weeks = Math.max(1, Math.ceil(units / pace));
  const minutesPerWeek = Math.round(totalMinutes / weeks);
  const hoursPerWeek = Math.round((minutesPerWeek / 60) * 10) / 10;
  const lektionen = path.filter((n) => n.kind === 'lektion');
  const minutesPerLektion = lektionen.length ? Math.round(lektionMinutes / lektionen.length) : 0;
  return {
    units,
    unitsPerWeek: pace,
    weeks,
    minutesPerWeek,
    hoursPerWeek,
    totalMinutes,
    lektionMinutes,
    checkpointMinutes,
    finalTestMinutes,
    minutesPerLektion,
  };
}

/**
 * HOW LONG ONE LEKTION REALLY TAKES — an ESTIMATE, labelled as one wherever it is shown (2026-10).
 *
 * `lektion.minutes` (15) is the standard's design target and the validator holds every Lektion to
 * it; it is not a measurement. The 2026-10 review counted what a Lektion puts in front of a learner
 * — 10 dialogue lines, 18–25 words, 3 Phonetik items, 7 practice items, 3 derived exercises, 2
 * dictations, read-aloud plus an open speaking task, a writing task — and that is not 15 minutes.
 * So the learner-facing label is this range: the Lektion's own counts times the seconds per step
 * below. The seconds are ASSUMPTIONS (a beginner's pace, low = smooth, high = careful, plus a few
 * retries), not data; the usability study in docs/course-factory/a11-rebuild/EVIDENCE-PLAN-2026-10.md
 * measures real completion times, and those replace this table. The guided-hours figure on the
 * course pages still rests on the 15-minute target (astro-site/src/lib/syllabus.js) — an owner
 * decision once times are measured, not something to retype from this model.
 */
export const STEP_SECONDS = {
  pretest: [45, 90], dialogLine: [15, 25], word: [8, 15], notice: [60, 120], phonetikItem: [15, 30],
  practiceItem: [30, 50], derivedItem: [45, 75], dictationLine: [40, 70], readAloudLine: [20, 40],
  sceneMeaning: [20, 40], sceneSay: [40, 80],
  soundItem: [45, 90], readText: [60, 120], readQuestion: [20, 40], fluencyLine: [20, 40], readSeries: [20, 60], checkTurn: [20, 50], checkpointText: [20, 45],
  speakingOpen: [60, 120], writing: [240, 420], recap: [30, 60],
};
/** The player's fixed stage sizes (buildLesson.js PRACTICE_SIZE and the three derived exercises); a test pins them. */
export const ESTIMATE_COUNTS = { practice: 7, derived: 3, retriesHigh: 3 };

export function lektionMinutesEstimate(l) {
  const n = {
    pretest: l?.pretest ? 1 : 0, dialogLine: l?.dialog?.lines?.length || 0, word: l?.wortfeld?.length || 0,
    notice: l?.notice ? 1 : 0, phonetikItem: l?.phonetik?.items?.length || 0,
    practiceItem: ESTIMATE_COUNTS.practice, derivedItem: ESTIMATE_COUNTS.derived,
    dictationLine: l?.hoeren?.lines?.length || 0, readAloudLine: l?.sprechen?.readAloud?.length || 0,
    speakingOpen: l?.sprechen?.open ? 1 : 0, writing: l?.schreiben ? 1 : 0, recap: 1,
  };
  if (l?.flow === 'guided') {
    n.phonetikItem = 0;
    n.soundItem = l.phonetik?.items?.length || 0;
    n.readText = l.guided.read ? 1 : 0;
    n.readQuestion = l.guided.read?.questions?.length || 0;
    n.fluencyLine = l.guided.chunks.length;
    n.sceneMeaning = l.guided.chunks.length;
    n.sceneSay = l.guided.chunks.length;
    // The final check and a shown series are part of the Lektion the learner sits through (independent score, 2026-11-25).
    n.checkTurn = l.guided.check?.turns?.length || 0;
    n.readSeries = l.guided.read?.series ? 1 : 0;
  }
  const total = (side) => Object.entries(n).reduce((acc, [k, count]) => acc + count * STEP_SECONDS[k][side], 0);
  const hi = total(1) + ESTIMATE_COUNTS.retriesHigh * STEP_SECONDS.practiceItem[1];
  return { lo: Math.floor(total(0) / 300) * 5, hi: Math.ceil(hi / 300) * 5 };
}

/** What every checkpoint puts in front of the learner (buildCheckpoint.js); a test pins it to a built paper. */
export const CHECKPOINT_COUNTS = { dictationLine: 2, readQuestion: 7, checkpointText: 4, practiceItem: 6, derivedItem: 2, writing: 1, readAloudLine: 2 };

/** A checkpoint's time from its own steps, as a range. The 12 minutes of the path are the design target the plan counts with. */
export function checkpointMinutesEstimate() {
  const total = (side) => Object.entries(CHECKPOINT_COUNTS).reduce((acc, [k, count]) => acc + count * STEP_SECONDS[k][side], 0);
  return { lo: Math.floor(total(0) / 300) * 5, hi: Math.ceil(total(1) / 300) * 5 };
}

/** Same count-based range, divided across the saved parts; rounded outwards. */
export function lektionPartEstimate(l) {
  const { lo, hi } = lektionMinutesEstimate(l);
  return { parts: SESSION_COUNT, lo: Math.floor(lo / SESSION_COUNT), hi: Math.ceil(hi / SESSION_COUNT) };
}

/** The course-wide range: the quickest Lektion's low end to the longest one's high end. */
export function courseMinutesEstimate(curriculum = CURRICULUM_A11) {
  const all = (curriculum.lektionen || []).map(lektionMinutesEstimate);
  return { lo: Math.min(...all.map((e) => e.lo)), hi: Math.max(...all.map((e) => e.hi)) };
}

// ---------------------------------------------------------------------------
// How a Lektion works — the stages the player runs, in the order it runs them
// ---------------------------------------------------------------------------

/**
 * The stage keys are the guided Lektion's stage kinds (`buildGuided.js`), in the order the player
 * runs them; the labels are the English names for the course home. The warm-up appears only once
 * review cards are due and „Try again“ only after a miss — the row shows the full shape, the player
 * shows what this run has. (Until 2026-11-23 the row listed the ten legacy stages, without the
 * scene, sounds, reading, from-memory and final-check steps the learner actually meets.)
 * `minutesPerLektion` comes from `lektion.minutes`, not from a typed number.
 */
const HOW_STEPS = [
  { key: 'warmup', label: 'Warm-up', labelDe: 'Wiederholung', descriptionEn: 'A few review cards that are due today.', descriptionDe: 'Einige Karten, die heute fällig sind.' },
  { key: 'pretest', label: 'Try first', labelDe: 'Probieren', descriptionEn: 'Guess before you learn; wrong is fine here.', descriptionDe: 'Vor dem Lernen raten; Fehler sind hier in Ordnung.' },
  { key: 'scene', label: 'Scene', labelDe: 'Szene', descriptionEn: 'Hear the dialogue in parts, check the meaning, say it.', descriptionDe: 'Den Dialog in Teilen hören, die Bedeutung prüfen, sprechen.' },
  { key: 'wortfeld', label: 'Words', labelDe: 'Wörter', descriptionEn: 'The words of the situation, with article and audio.', descriptionDe: 'Die Wörter der Situation, mit Artikel und Ton.' },
  { key: 'sound', label: 'Sounds', labelDe: 'Laute', descriptionEn: 'Listen for stress and sounds, then say the line.', descriptionDe: 'Auf Betonung und Laute hören, dann die Zeile sprechen.' },
  { key: 'read', label: 'Read', labelDe: 'Lesen', descriptionEn: 'A short text with more words, and questions on it.', descriptionDe: 'Ein kurzer Text mit weiteren Wörtern und Fragen dazu.' },
  { key: 'notice', label: 'Rule', labelDe: 'Regel', descriptionEn: 'One grammar point, explained in a short card.', descriptionDe: 'Ein Grammatikpunkt, auf einer kurzen Karte erklärt.' },
  { key: 'practice', label: 'Practice', labelDe: 'Üben', descriptionEn: 'Short typed and tapped exercises, checked instantly.', descriptionDe: 'Kurze Aufgaben zum Tippen und Antippen, sofort geprüft.' },
  { key: 'derived', label: 'More tasks', labelDe: 'Mehr üben', descriptionEn: 'Match words, build a sentence, pick what you heard.', descriptionDe: 'Wörter zuordnen, einen Satz bauen, Gehörtes auswählen.' },
  { key: 'dictation', label: 'Listen', labelDe: 'Hören', descriptionEn: 'Hear a line from the dialogue and write it down.', descriptionDe: 'Eine Zeile aus dem Dialog hören und aufschreiben.' },
  { key: 'fluency', label: 'From memory', labelDe: 'Auswendig', descriptionEn: 'Say the scene lines again, without reading them.', descriptionDe: 'Die Zeilen der Szene noch einmal sprechen, ohne Text.' },
  { key: 'speaking', label: 'Speak', labelDe: 'Sprechen', descriptionEn: 'Read aloud; speech recognition checks words, not pronunciation.', descriptionDe: 'Vorlesen; die Spracherkennung prüft Wörter, nicht die Aussprache.' },
  { key: 'writing', label: 'Write', labelDe: 'Schreiben', descriptionEn: 'A form or a short message, checked by AI.', descriptionDe: 'Ein Formular oder eine kurze Nachricht, von der KI geprüft.' },
  { key: 'requeue', label: 'Try again', labelDe: 'Noch einmal', descriptionEn: 'Anything you missed comes back once more.', descriptionDe: 'Was falsch war, kommt noch einmal.' },
  { key: 'check', label: 'Final check', labelDe: 'Abschluss\u00ADcheck', descriptionEn: 'Show what you can do in a short conversation.', descriptionDe: 'In einem kurzen Gespräch zeigen, was Sie können.' },
  { key: 'recap', label: 'Recap', labelDe: 'Rückblick', descriptionEn: 'What you can do now, and what comes next.', descriptionDe: 'Was Sie jetzt können und was als Nächstes kommt.' },
];

const howItWorksEn = {
  minutesPerLektion: weeklyEstimate(CURRICULUM_A11).minutesPerLektion,
  // What the learner is told: the estimated range, never the 15-minute design target.
  minutesEstimate: courseMinutesEstimate(CURRICULUM_A11),
  steps: HOW_STEPS,
};

// ---------------------------------------------------------------------------

/** One paragraph, for the top of the course home. Content counts only, never usage counts. */
const aboutEn =
  `${CURRICULUM_A11.code} is the first half of level A1: ${CURRICULUM_A11.lektionen.length} short lessons ` +
  `(Lektionen), each built around one everyday situation — arriving, registering, shopping, making an ` +
  `appointment, ordering in a café — with the grammar as one step inside it. After every ${chapters[0]?.lektionen.length ?? 3} ` +
  `lessons, a short checkpoint shows you what you remember. ${courseTestDescription(CURRICULUM_A11.testSlug, 'en')} No account is needed to start; you need ` +
  `one to save your progress and for the AI feedback on your writing and speaking.`;

/** The same paragraph in Deutsch-Modus. */
const aboutDe =
  `${CURRICULUM_A11.code} ist die erste Hälfte der Stufe A1: ${CURRICULUM_A11.lektionen.length} kurze Lektionen, jede zu einer ` +
  `Alltagssituation – ankommen, sich anmelden, einkaufen, einen Termin machen, im Café bestellen –, und die Grammatik ist ein ` +
  `Schritt darin. Nach je ${chapters[0]?.lektionen.length ?? 3} Lektionen zeigt Ihnen ein Checkpoint, was Sie behalten haben. ` +
  `${courseTestDescription(CURRICULUM_A11.testSlug, 'de')} Zum Anfangen brauchen Sie kein Konto; Sie brauchen eins, um Ihren ` +
  `Fortschritt zu speichern, und für die KI-Rückmeldung zum Schreiben und Sprechen.`;

export const A11_META = {
  guide: A11_ART.guide,
  level: CURRICULUM_A11.level,
  code: CURRICULUM_A11.code,
  aboutEn,
  aboutDe,
  chapters,
  characters,
  lektionIntro,
  outcomesEn,
  outcomesDe,
  weeklyEstimate,
  howItWorksEn,
};

// ---------------------------------------------------------------------------
// Wortfeld icons — one lucide-react icon name per A1.1 Wortfeld `word`
// ---------------------------------------------------------------------------

/**
 * Every `word` in every Lektion's `wortfeld[]` (see a11.js), mapped to a
 * `lucide-react` icon component name for WortfeldStage's picture cards.
 * Concrete nouns get a specific icon (Telefon → Phone, Uhr → Clock);
 * abstract words (greetings, verbs, questions, numbers, times) fall back to
 * a small set of category icons (Hand, MoveRight/Play, HelpCircle, Hash,
 * Clock). `tests/course-meta.test.mjs` pins full coverage — every Wortfeld
 * word of every A1.1 Lektion has an entry — and that every name here
 * actually resolves in `lucide-react` (imported as `import * as icons`).
 */
export const WORTFELD_ICONS = {
  Hallo: 'Hand',
  'Guten Morgen': 'Sunrise',
  'Guten Tag': 'Sun',
  'Guten Abend': 'Sunset',
  'Gute Nacht': 'Moon',
  Tschüss: 'Hand',
  'Auf Wiedersehen': 'Hand',
  'Bis morgen': 'Hand',
  Danke: 'ThumbsUp',
  Bitte: 'Hand',
  Entschuldigung: 'Hand',
  'Freut mich': 'Smile',
  Willkommen: 'Hand',
  'Wie geht es dir?': 'HelpCircle',
  'Wie geht es Ihnen?': 'HelpCircle',
  'Mir geht es gut': 'Smile',
  Gruß: 'Hand',
  heißen: 'Contact',
  buchstabieren: 'Type',
  Buchstabe: 'Type',
  Vorname: 'Contact',
  Nachname: 'Contact',
  Beruf: 'Briefcase',
  Adresse: 'MapPin',
  Telefonnummer: 'Phone',
  Formular: 'FileText',
  ausfüllen: 'FileSignature',
  Wohnort: 'Home',
  ledig: 'User',
  verheiratet: 'Heart',
  Student: 'GraduationCap',
  Studentin: 'GraduationCap',
  Lehrer: 'School',
  Lehrerin: 'School',
  'Zahlen 0–10': 'Hash',
  wohnen: 'Home',
  Geburtsdatum: 'CalendarDays',
  Staatsangehörigkeit: 'Flag',
  Marokkanerin: 'Flag',
  marokkanisch: 'Flag',
  'kommen aus': 'MapPin',
  geboren: 'Baby',
  Familienstand: 'Heart',
  Amt: 'Building2',
  Post: 'Mailbox',
  Familie: 'Users',
  Eltern: 'Users',
  Vater: 'User',
  Mutter: 'User',
  Bruder: 'User',
  Schwester: 'User',
  Geschwister: 'Users',
  Sohn: 'User',
  Tochter: 'User',
  Kind: 'Baby',
  Mann: 'User',
  Frau: 'User',
  Baby: 'Baby',
  Einzelkind: 'User',
  jung: 'Sparkle',
  alt: 'Hourglass',
  zusammen: 'Users',
  Sprache: 'Languages',
  Deutsch: 'Languages',
  Englisch: 'Languages',
  Arabisch: 'Languages',
  Marokko: 'Globe',
  sprechen: 'MessageCircle',
  Tisch: 'FurnitureTable',
  Stuhl: 'Armchair',
  Lampe: 'Lamp',
  Uhr: 'Clock',
  Tasche: 'ShoppingBag',
  Rucksack: 'Backpack',
  'Zahlen 11–100': 'Hash',
  'wie viel': 'HelpCircle',
  'wie viele': 'HelpCircle',
  Flohmarkt: 'Store',
  verkaufen: 'Tag',
  Regal: 'LayoutGrid',
  Euro: 'Euro',
  Preis: 'Tag',
  kosten: 'Euro',
  kaufen: 'ShoppingCart',
  teuer: 'Euro',
  machen: 'MoveRight',
  Buch: 'Book',
  Heft: 'BookOpen',
  Stift: 'PenLine',
  Bleistift: 'Pencil',
  Kugelschreiber: 'PenLine',
  Lineal: 'Ruler',
  Schere: 'Scissors',
  Papier: 'Newspaper',
  Tafel: 'AppWindow',
  Tür: 'DoorOpen',
  Fenster: 'AppWindow',
  Wörterbuch: 'BookMarked',
  Zimmer: 'DoorClosed',
  Wohnung: 'Home',
  Schlüssel: 'Key',
  Bild: 'Image',
  Farbe: 'Palette',
  rot: 'Palette',
  blau: 'Palette',
  grün: 'Palette',
  gelb: 'Palette',
  schwarz: 'Palette',
  weiß: 'Palette',
  braun: 'Palette',
  Büro: 'Building',
  Firma: 'Building2',
  Chef: 'Briefcase',
  Chefin: 'Briefcase',
  Kollege: 'Users',
  Kollegin: 'Users',
  Arbeit: 'Briefcase',
  Computer: 'Computer',
  Handynummer: 'Smartphone',
  'E-Mail-Adresse': 'AtSign',
  Ingenieur: 'Briefcase',
  Ingenieurin: 'Briefcase',
  Verkäufer: 'Tag',
  Verkäuferin: 'Tag',
  Pause: 'Coffee',
  Nummer: 'Hash',
  brauchen: 'MoveRight',
  Handy: 'Smartphone',
  Telefon: 'Phone',
  gern: 'Heart',
  immer: 'Clock',
  vielleicht: 'HelpCircle',
  lesen: 'Book',
  schwimmen: 'Waves',
  kochen: 'ChefHat',
  tanzen: 'Music2',
  Fußball: 'Goal',
  Kino: 'Film',
  gehen: 'MoveRight',
  gut: 'ThumbsUp',
  Wochenende: 'CalendarDays',
  Freund: 'User',
  Freundin: 'User',
  frei: 'CalendarDays',
  'jede Woche': 'CalendarDays',
  Woche: 'CalendarDays',
  Hobby: 'Sparkle',
  Musik: 'Music2',
  Sport: 'Goal',
  spielen: 'Play',
  hören: 'Headphones',
  arbeiten: 'Briefcase',
  Uhrzeit: 'Clock',
  Zeit: 'Clock',
  Termin: 'CalendarClock',
  pünktlich: 'AlarmClock',
  'zu spät': 'AlarmClockOff',
  Verspätung: 'AlarmClockOff',
  halb: 'Clock',
  'Viertel nach': 'Clock',
  'Viertel vor': 'Clock',
  Wecker: 'AlarmClock',
  aufstehen: 'Sunrise',
  morgens: 'Sunrise',
  nachmittags: 'Sun',
  abends: 'Sunset',
  Abend: 'Sunset',
  Montag: 'CalendarDays',
  Dienstag: 'CalendarDays',
  Mittwoch: 'CalendarDays',
  Donnerstag: 'CalendarDays',
  Freitag: 'CalendarDays',
  Samstag: 'CalendarDays',
  Sonntag: 'CalendarDays',
  heute: 'CalendarDays',
  krank: 'Stethoscope',
  Arzt: 'Stethoscope',
  Café: 'Coffee',
  Bier: 'Beer',
  Kuchen: 'CakeSlice',
  Suppe: 'Soup',
  Salat: 'Salad',
  Glas: 'GlassWater',
  Kaffee: 'Coffee',
  Mineralwasser: 'GlassWater',
  Orangensaft: 'CupSoda',
  Tasse: 'CupSoda',
  Tee: 'CupSoda',
  Wasser: 'GlassWater',
  Wein: 'Wine',
  Hunger: 'UtensilsCrossed',
  Durst: 'GlassWater',
  Kellner: 'UtensilsCrossed',
  Kellnerin: 'UtensilsCrossed',
  essen: 'Utensils',
  trinken: 'GlassWater',
  Brot: 'Croissant',
  Frühstück: 'Croissant',
  möchten: 'Heart',
  sofort: 'Zap',
  Fahrer: 'User',
  Fahrerin: 'User',
  Deutschland: 'Flag',
  Österreich: 'Flag',
  Schweiz: 'Flag',
  Bahnhof: 'TrainFront',
  Abfahrt: 'TrainFront',
  Ankunft: 'TrainFront',
  Gleis: 'TrainFront',
  Land: 'Globe',
  morgen: 'CalendarDays',
  umsteigen: 'ArrowLeftRight',
  'nächste Woche': 'CalendarDays',
  leider: 'AlertCircle',
  Zug: 'TrainFront',
  Bus: 'Bus',
  Auto: 'Car',
  Fahrkarte: 'Ticket',
  fahren: 'Car',
  weit: 'MapPin',
  Durchsage: 'Radio',
  gestern: 'CalendarDays',
  'letzte Woche': 'CalendarDays',
  Tag: 'CalendarDays',
  Wochentag: 'CalendarDays',
  müde: 'Moon',
  schon: 'Clock',
  'noch nicht': 'Clock',
  'jeden Tag': 'CalendarDays',
  frühstücken: 'Croissant',
  duschen: 'ShowerHead',
  schlafen: 'BedDouble',
  'nach Hause': 'Home',
  abholen: 'MoveRight',
  mitbringen: 'MoveRight',
  einkaufen: 'ShoppingCart',
  anrufen: 'PhoneCall',
  mitkommen: 'MoveRight',
  lernen: 'GraduationCap',
  Geburtstag: 'Cake',
  Datum: 'CalendarDays',
  Alter: 'Hash',
  Mama: 'User',
  Papa: 'User',
  Monat: 'CalendarDays',
  'im Mai': 'CalendarDays',
  Gast: 'Users',
  'Gäste einladen': 'Send',
  Karte: 'Send',
  schön: 'Sparkle',
  bestimmt: 'ThumbsUp',
  Zuhause: 'Home',
  lieben: 'Heart',
  grüßen: 'Hand',
  'Bis bald': 'Hand',
  'Bis später': 'Hand',
  'Schönen Tag noch': 'Hand',
  "Mach's gut": 'Hand',
  Fest: 'PartyPopper',
  Party: 'PartyPopper',
  feiern: 'PartyPopper',
  Geschenk: 'Gift',
  einladen: 'Send',
};

/** Fallback by rough category, for a word this table has not caught up with yet. */
export const WORTFELD_ICON_FALLBACK = 'Sparkle';

// ---------------------------------------------------------------------------
// Landeskunde — one short cultural note per chapter, keyed by chapter nr
// ---------------------------------------------------------------------------

/**
 * `LANDESKUNDE[checkpoint.nr]` — each chapter's checkpoint closes a chapter, and
 * `chapters[].nr` and `checkpoint.nr` are the same numbers (one checkpoint per
 * chapter), so the checkpoint result screen can key straight off `checkpoint.nr`.
 * Every note sits with the chapter whose Lektionen it is about (`lektion`, pinned
 * by tests/course-meta.test.mjs): the registration note stood one chapter late, at
 * the shopping checkpoint, and the flea market at the free-time one (2026-11-25).
 * Chapter 1 has two. Facts only: no stereotypes, no exam-fee
 * figures, no outcome promises (the a11.js header's rule extends here). Each
 * `source` is a real, checkable URL, or the literal string "allgemein
 * bekannt" for a norm with no single citable page. `bodyEn`/`bodyDe` stay at
 * or under 90 words; `bodyDe` speaks Sie, like the rest of the course.
 */
export const LANDESKUNDE = {
  1: [{
    lektion: 1,
    titleDe: 'Begrüßung: Sie oder du?',
    titleEn: 'Greeting people: Sie or du?',
    bodyEn:
      'German has two forms of "you": the formal "Sie" and the informal "du". Adults who ' +
      'do not know each other use "Sie" by default — with officials, shop staff, neighbours, ' +
      'colleagues you have just met. "Du" is for family, friends, children, and people who have ' +
      'explicitly offered it ("Wir können du sagen"). Switching from Sie to du is usually the older ' +
      'or higher-ranked person’s call, though this is loosening among younger people. When unsure, ' +
      'Sie is the safe default — nobody is offended by too much respect.',
    bodyDe:
      'Im Deutschen gibt es zwei Formen der Anrede: die formelle „Sie“-Form und die informelle ' +
      '„du“-Form. Erwachsene, die sich nicht kennen, verwenden meist „Sie“ — bei Ämtern, im ' +
      'Geschäft, mit Nachbarn oder neuen Kolleginnen und Kollegen. „Du“ ist für Familie, Freunde, ' +
      'Kinder und für Menschen, die es ausdrücklich anbieten („Wir können du sagen“). Wer den ' +
      'Wechsel anbietet, ist meist die ältere oder ranghöhere Person, auch wenn das bei jüngeren ' +
      'Leuten und in manchen Firmen lockerer gehandhabt wird. Im Zweifel ist „Sie“ die sichere Wahl.',
    source: 'allgemein bekannt',
  },
  {
    lektion: 2,
    titleDe: 'Anmelden: das Bürgerbüro und die Meldebescheinigung',
    titleEn: 'Registering: the Bürgerbüro and the Meldebescheinigung',
    bodyEn:
      'Anyone who moves into a home in Germany, including newcomers, must register the address ' +
      '("sich anmelden") at the local citizens’ office (Bürgerbüro / Einwohnermeldeamt) within ' +
      'two weeks of moving in — German law (Bundesmeldegesetz §17) sets the deadline. The office ' +
      'issues a Meldebescheinigung, a short confirmation of the registered address, which banks, ' +
      'landlords and other offices often ask to see. Bring your passport, the rental contract, and ' +
      'a landlord’s move-in confirmation (Wohnungsgeberbestätigung); appointments are often needed.',
    bodyDe:
      'Wer in Deutschland eine Wohnung bezieht — auch neu Zugezogene —, muss die Adresse innerhalb ' +
      'von zwei Wochen nach dem Einzug beim Bürgerbüro (Einwohnermeldeamt) anmelden; das schreibt ' +
      'das Bundesmeldegesetz (§17) vor. Das Amt stellt dafür eine Meldebescheinigung aus, eine kurze ' +
      'Bestätigung der gemeldeten Adresse, die Banken, Vermieter und andere Ämter oft sehen möchten. ' +
      'Bringen Sie Ihren Pass, den Mietvertrag und die Wohnungsgeberbestätigung mit; oft ist vorher ' +
      'ein Termin nötig.',
    source: 'https://www.gesetze-im-internet.de/bmg/__17.html',
  }],
  2: [{
    lektion: 4,
    titleDe: 'Flohmarkt: gebraucht kaufen, bar bezahlen',
    titleEn: 'Flohmarkt culture: buying secondhand, paying cash',
    bodyEn:
      'Flea markets (Flohmärkte) are a common way to buy and sell secondhand furniture, dishes, ' +
      'clothes and books across Germany, often held on weekends in a square or hall. Prices are ' +
      'usually marked but negotiable — asking "Geht der Preis noch runter?" ("Can you do it for ' +
      'less?") is normal, not rude. Most sellers are private individuals without a card reader, so ' +
      'cash (Bargeld), ideally in small notes and coins, is the expected way to pay; bring your own bag.',
    bodyDe:
      'Flohmärkte sind in Deutschland eine übliche Möglichkeit, gebrauchte Möbel, Geschirr, Kleidung ' +
      'und Bücher zu kaufen oder zu verkaufen, oft am Wochenende auf einem Platz oder in einer Halle. ' +
      'Preise sind meist ausgezeichnet, aber verhandelbar — die Frage „Geht der Preis noch runter?“ ' +
      'ist üblich, nicht unhöflich. Die meisten Verkaufenden sind Privatpersonen ohne Kartenlesegerät, ' +
      'deshalb zahlt man meist bar, am besten mit kleinen Scheinen und Münzen. Bringen Sie eine eigene Tasche mit.',
    source: 'allgemein bekannt',
  }],
  3: [{
    lektion: 8,
    titleDe: 'Pünktlichkeit bei einem Termin',
    titleEn: 'Being on time for an appointment',
    bodyEn:
      'Arriving on time for an appointment (Termin) is expected in Germany; if you will be even a ' +
      'few minutes late, a short call or message ahead is considered polite.',
    bodyDe:
      'Pünktlichkeit bei einem Termin wird in Deutschland erwartet; wer auch nur ein paar Minuten ' +
      'später kommt, sollte kurz vorher anrufen oder eine Nachricht schreiben.',
    source: 'allgemein bekannt',
  }],
  4: [{
    lektion: 10,
    titleDe: 'Pünktlichkeit bei der Bahn',
    titleEn: 'Punctuality and the train',
    bodyEn:
      'Deutsche Bahn, the national rail operator, counts a long-distance train as "pünktlich" (on time) only if it ' +
      'arrives less than six minutes after the scheduled time — its own definition, published with ' +
      'its punctuality reporting. A delay is called "Verspätung"; announcements at the Bahnhof name ' +
      'the platform (Gleis) and any delay together.',
    bodyDe:
      'Die Deutsche Bahn, der staatliche Bahnbetreiber, zählt einen Fernverkehrszug nur dann als „pünktlich“, wenn er ' +
      'weniger als sechs Minuten nach der planmäßigen Zeit ankommt — das ist ihre eigene Definition, ' +
      'veröffentlicht in ihrer Pünktlichkeitsstatistik. Eine Verspätung heißt „Verspätung“; ' +
      'Durchsagen am Bahnhof nennen Gleis und eventuelle Verspätung zusammen.',
    source: 'https://www.deutschebahn.com/de/presse/konzernthemen/puenktlichkeit',
  }],
};

export default A11_META;
