import { intervals } from './libraryIntervals.js';

// Guard unknown recordings so the normal full-track player stays available.
export function libraryCues(level, exerciseNumber, dialogueNumber) {
  const n = Number(dialogueNumber);
  if (!Number.isInteger(n) || n < 1) return null;
  const range = intervals[String(level).toLowerCase() + '-' + Number(exerciseNumber)]?.[n - 1];
  if (!range?.length) return null;
  const lines = [];
  for (let i = 0; i < range.length; i += 2) {
    lines.push({ start:range[i] / 100, end:range[i + 1] / 100 });
  }
  return { start:lines[0].start, end:lines.at(-1).end, lines };
}
