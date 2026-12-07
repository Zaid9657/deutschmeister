import { LEVEL_ORDER } from '../config/levels.js';
import { safeGetJSON, safeSetJSON } from '../utils/safeStorage.js';
import { REAL_LIFE_LESSONS } from '../data/realLifeLessons.js';

// Only the selected catalog key travels to the speaking page. Never propagate
// free text, provider output or an arbitrary prompt from a URL.
export const SITUATIONS = [
  { id: 'job', title: 'Job interview', cue: 'Talk about your experience', match: /\b(job|interview|career|work experience|bewerbung|vorstellungsgespräch|berufserfahrung)\b/iu },
  { id: 'doctor', title: 'Doctor’s appointment', cue: 'Find a time that works', match: /(?:^|[^\p{L}])(doctor|clinic|gp|dentist|medical|arzt|ärztin|arzttermin|praxis)(?!\p{L})/iu },
  { id: 'flat', title: 'Flat viewing', cue: 'Ask about the rent', match: /\b(flat|apartment|rent|rental|landlord|housing|wohnung|wohnungsbesichtigung|miete|vermieter)\b/iu },
  { id: 'office', title: 'Immigration office', cue: 'Ask about documents', match: /\b(immigration|visa|residence permit|residency|ausländerbehörde|aufenthaltstitel|ausländeramt)\b/iu },
  { id: 'university', title: 'University enrolment', cue: 'Speak to the student office', match: /\b(university|college|student|campus|enrolment|enrollment|uni|universität|studium|immatrikulation)\b/iu },
];

export function findSituations(text) {
  const input = text.trim().normalize('NFC');
  return input ? SITUATIONS.filter(topic => topic.match.test(input)) : SITUATIONS;
}

export function practiceLevel(raw) {
  const code = String(raw || '').toUpperCase();
  return LEVEL_ORDER.includes(code) ? code : LEVEL_ORDER.includes(code + '.1') ? code + '.1' : 'A1.1';
}

export const bandFor = level => practiceLevel(level).startsWith('B') ? 'stretch' : 'easy';

// The chooser and the saved list share one panel. Only an unfinished lesson
// has a Resume action. Opening the chooser must always display situations.
export const practiceScreenOnOpen = screen => screen === 'lesson' ? 'lesson' : 'choose';

// The dashboard unmounts on the way to Speaking. Keep one return point in
// this tab's memory, scoped to the learner and the exact router history entry.
// The handoff is only reachable from step four after solving the quick check.
let speakingReturn = null;
export function rememberSpeakingReturn(userId, entry, topic, level) {
  speakingReturn = userId && entry && realLifeTask(topic, level)
    ? { userId, entry, topic, level } : null;
}

export function readSpeakingReturn(userId, entry) {
  if (!speakingReturn || speakingReturn.userId !== userId || speakingReturn.entry !== entry) return null;
  const { topic, level } = speakingReturn;
  const lesson = REAL_LIFE_LESSONS[topic][bandFor(level)];
  return { topic, level, step: 3, choice: lesson.question.correct };
}

export function clearSpeakingReturn() {
  speakingReturn = null;
}

export function realLifeTask(id, level) {
  if (!SITUATIONS.some(topic => topic.id === id) || !LEVEL_ORDER.includes(level)) return null;
  const lesson = REAL_LIFE_LESSONS[id][bandFor(level)];
  return {
    promptDe: lesson.speaking.task,
    teil: 'Alltagsdeutsch',
    hintWords: lesson.speaking.hints,
    lektion: lesson.title,
    level,
    anrede: lesson.speaking.register,
  };
}

// Store references to authored words only. No search strings or AI responses.
const wordKey = userId => 'dm_real_life_words:' + userId;

export function wordBank(catalog) {
  return SITUATIONS.flatMap(({ id }) => ['easy', 'stretch'].flatMap(band =>
    catalog[id][band].words.map(word => ({ ...word, key: [id, band, word.de].join('/') }))));
}

export function readWordKeys(userId, bank) {
  const saved = userId && safeGetJSON(wordKey(userId), []);
  if (!Array.isArray(saved)) return [];
  return bank.filter(word => saved.includes(word.key)).map(word => word.key);
}

export function storeWordKeys(userId, keys) {
  return !!userId && safeSetJSON(wordKey(userId), keys);
}
