// THE one place for a course's name, picture and short description. The course list, the course page, the
// price page, the home page, the level test result and the learner's own library all read it from here, so
// a course has the same name and the same picture everywhere (2026-12-25; before that five of them had two).
// Prices, permissions and course content are intentionally read from their own sources.
import { courseNames } from './courseNames.js';

const guide = {
  'a1.1': {
    band: 'Beginner',
    bandDe: 'Anfänger',
    title: 'Introduce yourself',
    titleDe: 'Sich vorstellen',
    copy: 'Say hello, spell your name and order something at a café.',
    copyDe: 'Begrüßen, den Namen buchstabieren und im Café etwas bestellen.',
    scene: 'scene-cafe',
    alt: 'A learner ordering at a café counter',
    say: 'Wie heißen Sie?',
    // Beside the question at the end of the course page, where the course's own picture has been seen twice.
    sayScene: 'hero-group',
    sayAlt: 'Three people talking at a café table',
    en: 'What’s your name?',
  },
  'a1.2': {
    band: 'Beginner',
    bandDe: 'Anfänger',
    title: 'Find your way around town',
    titleDe: 'Sich in der Stadt zurechtfinden',
    copy: 'Ask for directions, read a flat listing and make plans for the weekend.',
    copyDe: 'Nach dem Weg fragen, eine Wohnungsanzeige lesen und Pläne für das Wochenende machen.',
    scene: 'offer-pass',
    alt: 'Three friends walking through Berlin',
    say: 'Wie komme ich zum Rathaus?',
    en: 'How do I get to the town hall?',
  },
  'a2.1': {
    band: 'Elementary',
    bandDe: 'Grundkenntnisse',
    title: 'Change an appointment',
    titleDe: 'Einen Termin verschieben',
    copy: 'Arrange a new time, describe a problem at home and ask a pharmacist to repeat advice.',
    copyDe: 'Einen neuen Termin finden, ein Problem in der Wohnung beschreiben und in der Apotheke nachfragen.',
    scene: 'scene-doctor',
    alt: 'A patient speaking with a doctor',
    say: 'Passt es Ihnen am Freitag?',
    en: 'Does Friday work for you?',
  },
  'a2.2': {
    band: 'Elementary',
    bandDe: 'Grundkenntnisse',
    title: 'Write a clear request',
    titleDe: 'Eine klare Bitte schreiben',
    copy: 'Check a delivery, find a deadline in a letter and ask the town office for a new date.',
    copyDe: 'Eine Lieferung prüfen, in einem Brief die Frist finden und beim Amt um einen neuen Termin bitten.',
    scene: 'hero',
    alt: 'A learner writing an email at home',
    say: 'Bis wann muss ich antworten?',
    en: 'When do I have to reply?',
  },
  'b1.1': {
    band: 'Intermediate',
    bandDe: 'Mittelstufe',
    title: 'Make a case for your idea',
    titleDe: 'Die eigene Idee begründen',
    copy: 'Compare options, divide up work with a team and explain why your plans changed.',
    copyDe: 'Möglichkeiten vergleichen, Arbeit im Team verteilen und erklären, warum sich ein Plan geändert hat.',
    scene: 'scene-work',
    alt: 'Two colleagues planning a project together',
    say: 'Wer übernimmt diese Aufgabe?',
    en: 'Who’ll take on this task?',
  },
  'b1.2': {
    band: 'Intermediate',
    bandDe: 'Mittelstufe',
    title: 'Disagree politely',
    titleDe: 'Höflich widersprechen',
    copy: 'Compare two accounts of an event and explain your position in a discussion about local transport.',
    copyDe: 'Zwei Berichte über dasselbe Ereignis vergleichen und in einer Diskussion über den Nahverkehr die eigene Meinung erklären.',
    scene: 'cando-chat',
    alt: 'Two friends discussing an idea over coffee',
    say: 'Das sehe ich etwas anders.',
    en: 'I see it a little differently.',
  },
  'b2.1': {
    band: 'Upper intermediate',
    bandDe: 'Obere Mittelstufe',
    title: 'Defend a recommendation',
    titleDe: 'Eine Empfehlung vertreten',
    copy: 'Weigh objections, report what someone said and choose the right tone for your reader.',
    copyDe: 'Einwände abwägen, Gesagtes wiedergeben und den passenden Ton für die Leserin oder den Leser wählen.',
    scene: 'offer-complete',
    alt: 'A group weighing their options',
    say: 'Was spricht dagegen?',
    en: 'What are the arguments against it?',
  },
  'b2.2': {
    band: 'Upper intermediate',
    bandDe: 'Obere Mittelstufe',
    title: 'Negotiate a compromise',
    titleDe: 'Einen Kompromiss aushandeln',
    copy: 'Compare three sources, lead a meeting and find a solution everyone can accept.',
    copyDe: 'Drei Quellen vergleichen, eine Besprechung leiten und eine Lösung finden, die alle annehmen können.',
    scene: 'hero-group',
    alt: 'Three colleagues discussing a plan',
    say: 'Können wir uns darauf einigen?',
    en: 'Can we agree on that?',
  },
};

export const courseGuide = Object.fromEntries(Object.entries(guide).map(([level, entry]) => [level, { ...courseNames[level], ...entry }]));

/** The course a Leitfaden belongs to, read from its address; the DTZ covers A2 to B1, and its goal is B1. */
export const levelOfGuide = (slug) => {
  if (slug === 'start-deutsch-1') return 'a1.1';
  if (/^dtz(-|$)/.test(slug)) return 'b1.1';
  const band = /(?:^|-)(a2|b1|b2)(?:-|$)/.exec(slug);
  return band ? `${band[1]}.1` : undefined;
};
