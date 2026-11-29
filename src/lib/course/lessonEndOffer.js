import { freeLektionen, LEKTION_GATE_FROM } from '../../config/freeTier.js';

/** The purchase moment is the end of the last free Lektion, after access is known. */
export function shouldShowLessonEndOffer({ level, lektion, hasFullCourse, authLoading, subscriptionLoading, gateFrom = LEKTION_GATE_FROM }) {
  const free = freeLektionen(level, gateFrom);
  return !authLoading && !subscriptionLoading && hasFullCourse === false
    && free > 0 && lektion?.nr === free;
}
