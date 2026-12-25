// Which exam a guide belongs to, so that its reader can go back to that exam's page and see every
// step (test, course, practice). A guide about several exams belongs to the exam overview.
// The rule reads the guide's slug: the exam's own slug, or a slug that starts with it.
import { EXAM_TRACKS } from './examTracks.js';

/** Guides that prepare for more than one exam. */
export const MANY_EXAMS = ['brief-schreiben-b1', 'modelltest-deutsch-b1'];

/** @returns {{ href: string, name: string | null }} name is null for the overview. */
export function guideExam(guideSlug) {
  const track = EXAM_TRACKS.find((t) => guideSlug === t.slug || guideSlug.startsWith(`${t.slug}-`));
  if (track) return { href: `/pruefung/${track.slug}/`, name: track.nameDe };
  if (MANY_EXAMS.includes(guideSlug)) return { href: '/pruefung/', name: null };
  throw new Error(`guideExam: no exam for the guide "${guideSlug}"`);
}

export const GUIDE_EXAM_TEXT = {
  de: { label: 'Gehört zu:', steps: 'alle Schritte zur Prüfung', overview: 'Alle Prüfungen im Überblick' },
  en: { label: 'Part of:', steps: 'all steps to the exam', overview: 'All exams at a glance' },
};
