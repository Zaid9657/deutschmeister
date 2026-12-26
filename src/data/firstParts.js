// The free first part of the courses A2.1 to B2.2 (owner decision 2026-12-25): part 1 of chapter 1, unit 1, inside
// the course itself, for everybody and without an account. The page is /course/first?level=a2.1.
//
// TO CLOSE THE FREE PART OF ONE COURSE: set open to false below. The page, the buttons and the sentences about it go.
//
// minutes = the length planned for this part in the course, to five minutes; nobody has measured it with learners.
// chapters, units = the size of the whole course, as in astro-site/src/data/courseOutlines.js.
// did = what the steps of the free part were, in their order (release/first-lesson/build/out/<level>.json, `steps`):
//   listen a conversation with a check · scene the same conversation line by line · words · sound · rule · read.
//   FirstPartOver.jsx says it back at the end.
// next = the first step after it: a buyer who has finished the free part goes on there.
// Written by release/first-lesson/build/site.mjs in the course workspace, together with the packages.
export const firstParts = Object.freeze({
  'a2.1': { open: true, minutes: 15, chapters: 12, units: 22, did: ['listen', 'scene', 'words'], next: { stageKey: 'notice', stageIndex: 5, flow: 'guided' } },
  'a2.2': { open: true, minutes: 15, chapters: 12, units: 28, did: ['listen', 'scene', 'words', 'sound'], next: { stageKey: 'notice', stageIndex: 6, flow: 'guided' } },
  'b1.1': { open: true, minutes: 15, chapters: 12, units: 30, did: ['listen', 'scene', 'words', 'rule'], next: { stageKey: 'listenWhole', stageIndex: 12, flow: 'guided' } },
  'b1.2': { open: true, minutes: 15, chapters: 12, units: 37, did: ['listen', 'scene', 'words', 'rule', 'read'], next: { stageKey: 'listen', stageIndex: 15, flow: 'guided' } },
  'b2.1': { open: true, minutes: 15, chapters: 12, units: 39, did: ['listen', 'scene', 'words', 'rule'], next: { stageKey: 'listening', stageIndex: 11, flow: 'guided' } },
  'b2.2': { open: true, minutes: 15, chapters: 12, units: 39, did: ['listen', 'scene', 'words', 'rule'], next: { stageKey: 'read', stageIndex: 10, flow: 'legacy' } },
});

/** The free first part of a level, or null where there is none. */
export const firstPartOf = (level) => {
  const part = Object.prototype.hasOwnProperty.call(firstParts, String(level)) ? firstParts[level] : null;
  return part?.open ? part : null;
};
export const firstPartHref = (level) => '/course/first?level=' + level;
