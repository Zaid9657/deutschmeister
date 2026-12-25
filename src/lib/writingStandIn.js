// Which exam's letters an exam practises with, without loading the letters: the
// start page needs only this answer, and the writing bank is large.
//
// Two exams have no writing tasks of their own yet (examTracks.js hasWriting:
// Goethe B1 and DTZ). They practise with the telc B1 letters, and every page
// that opens them says so.
export const WRITING_STAND_IN = Object.freeze({ goethe_b1: 'telc_b1', dtz: 'telc_b1' });

/** The examTracks.js key whose tasks open for this track, or null. */
export const writingBankKey = (track) => (!track ? null : track.hasWriting ? track.key : WRITING_STAND_IN[track.key] || null);
