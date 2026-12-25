// Where a learner stands in A2.1 to B2.2, as the start page may say it.
//
// These courses keep their places on the server (course-edition.mjs), not in
// program_progress, so the start page only knew "Open B1.2". Everything here is
// read out of the snapshot the server returns for the signed-in account: the
// last place, and one `pilot-recap-<unit>` = "1" for every unit whose recap was
// reached, the same mark the course itself counts. A missing or odd answer is
// null, and then no place and no number is shown. Nothing here writes.
import { outlines } from '../../data/courseOutlines.js';

const UNIT = /^\/learn\/([ab][12][12])\/(0[1-9]|1[0-2])\/([a-z])$/;

/**
 * @param {string} level  'a2.1' … 'b2.2'
 * @param {object|null} saved  what `open` returned
 * @param {boolean} [allLevels]  the snapshot covers every level (one access to all courses)
 * @returns {{ place: string|null, started: boolean|null, finished: number|null, total: number }|null}
 */
export function editionProgress(level, saved, allLevels = false) {
  const total = outlines[level]?.units;
  if (!total || !saved || typeof saved !== 'object' || Array.isArray(saved)) return null;
  const slug = level.replace('.', '');
  const at = UNIT.exec(typeof saved.recent === 'string' ? saved.recent : '');
  const place = at && at[1] === slug ? at[2] + at[3].toUpperCase() : null;
  const recap = new RegExp(`^pilot-recap-${slug}-(?:0[1-9]|1[0-2])[b-z]?$`);
  const done = Object.keys(saved).filter((key) => recap.test(key) && saved[key] === '1').length;
  const here = place || done > 0 || (typeof saved.recent === 'string' && saved.recent.startsWith(`/learn/${slug}/`));
  // Among all levels, work without a level in its key belongs to no course we can name: not known.
  const started = here ? true : Object.keys(saved).length === 0 ? false : allLevels ? null : true;
  return { place, started, finished: done > 0 && done <= total ? done : null, total };
}

/** The main button of the course: the unit when it is known, never a guess. */
export function editionAction(level, progress, say) {
  const code = level.toUpperCase();
  if (progress?.place) return say(`Continue: unit ${progress.place}`, `Weiter: Einheit ${progress.place}`);
  if (progress?.started) return say(`Continue ${code}`, `${code} fortsetzen`);
  if (progress?.started === false) return say(`Start ${code}`, `${code} beginnen`);
  return say(`Open ${code}`, `${code} öffnen`);
}
