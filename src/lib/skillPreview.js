import { COURSE_CONTENTS } from '../data/courseContents.js';

// Only the public course guide. No lesson bodies, exercise IDs, media URLs or
// requests for protected material. This snapshot is a preview, not a live count.
export function skillPreview(pathname, level) {
  const match = /^\/(reading|listening)\/([a-b][12]\.[12])(?:\/[^/]+)?\/?$/.exec(pathname.toLowerCase());
  if (!match || match[2] !== level?.toLowerCase()) return null;
  const [, skill, key] = match;
  const titles = COURSE_CONTENTS[key]?.[skill];
  return titles?.length ? { skill, key, titles } : null;
}
