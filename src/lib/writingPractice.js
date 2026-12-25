// Which writing tasks an exam opens, and at which address.
//
// Two exams have no writing tasks of their own yet (examTracks.js hasWriting:
// Goethe B1 and DTZ). Their page used to be blank. They practise with the telc
// B1 letters, and the page says so (lib/writingCopy.js standInNote): the format
// of their exam is different. The assessment is always asked for the exam the
// letter was written for (`bankKey`), so nobody gets a "Goethe B1" score.
import { EXAM_TRACKS, examTrackByKey } from '../data/examTracks.js';
import { writingTasksForExam } from '../data/writingTasks.js';
import { writingBankKey } from './writingStandIn.js';

/**
 * @param {string|null|undefined} examKey  an examTracks.js key
 * @returns {null | { track: object, bank: object, tasks: object[], standIn: boolean }}
 *   `track` is the exam asked for, `bank` the exam whose tasks open.
 */
export function writingPractice(examKey) {
  const track = examTrackByKey(examKey);
  if (!track) return null;
  const bank = examTrackByKey(writingBankKey(track)) || track;
  const tasks = writingTasksForExam(bank.key);
  return tasks.length ? { track, bank, tasks, standIn: bank !== track } : null;
}

/** The exams with an address under /schreiben/. */
export const WRITING_PRACTICE_TRACKS = EXAM_TRACKS.filter((track) => writingPractice(track.key));

/** An SPA route: no trailing slash (CLAUDE.md case 3). */
export const writingTaskPath = (track, task = null) =>
  `/schreiben/${track.slug}${task ? `?task=${encodeURIComponent(task.taskKey)}` : ''}`;
