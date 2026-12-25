// listening_exercises.status says whether an exercise's recording exists:
// 'completed' (exercises 1–6 of every level) or 'pending'. A1.1 7–12 were added
// on 2026-09-16 as 'pending' and nothing read the mark, so the list, the level
// totals and the placement test offered six exercises that stay silent. Set the
// row to 'completed' once its MP3 is in storage and it appears by itself.
// Only the mark hides a row: a level whose rows carry no status stays visible.

/** False only for an exercise whose recording has not been made yet. */
export const hasRecording = (exercise) => exercise?.status !== 'pending';
