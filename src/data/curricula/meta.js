// Orientation is selected by curriculum, just like CURRICULA. Shared estimates
// still use the original count-based rule; registering a level adds no timing constants.
import { A11_META, chapterGroups, charactersOf, courseMinutesEstimate, weeklyEstimate } from './a11.meta.js';
import { A11_ART } from './a11.art.js';
import { A12_META } from './a12.meta.js';

export { chapterGroups, charactersOf, courseMinutesEstimate, weeklyEstimate };
export { WORTFELD_ICONS, WORTFELD_ICON_FALLBACK, checkpointMinutesEstimate, lektionMinutesEstimate, lektionPartEstimate } from './a11.meta.js';
export const CURRICULUM_META = { 'a1.1': A11_META, 'a1.2': A12_META };
export const courseMetaFor = (level) => CURRICULUM_META[String(level || '').toLowerCase()] || null;
export const metaForLektion = (lektion) => courseMetaFor(String(lektion?.id || '').split('-l')[0]);

// Cast portraits represent people, so existing people keep their pictures. No
// A1.2 scene art is commissioned: SituationScene already has a neutral fallback.
export const CURRICULUM_ART = { 'a1.1': A11_ART, 'a1.2': { guide: A11_ART.guide, characters: A11_ART.characters, situations: {} } };
export const courseArtFor = (level) => CURRICULUM_ART[String(level || '').toLowerCase()] || null;
