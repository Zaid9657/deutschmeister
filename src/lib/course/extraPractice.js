// Which extra listening or reading piece the end of a Lektion may recommend (2026-12-26). The curriculum names one
// per Lektion by topic; lesson 1 thereby sent a beginner of thirty minutes to a dialogue of almost seven minutes with
// 23 questions. The piece's own row decides now: the level must be the Lektion's, and in the first chapter it takes
// at most three minutes. What the row does not say (no row, no length) is not recommended.
export const FIRST_CHAPTER_LEKTIONEN = 3;
export const FIRST_CHAPTER_MAX_MINUTES = 3;

/** Reading speed the length of a text without a stated time is taken from: a beginner, two readings. */
const WORDS_PER_MINUTE = 60;

const listeningMinutes = (row) => (Number(row?.total_duration_seconds) > 0 ? Math.ceil(row.total_duration_seconds / 60) : null);
const readingMinutes = (row) => (Number(row?.estimated_reading_time) > 0 ? Math.ceil(row.estimated_reading_time)
  : Number(row?.word_count) > 0 ? Math.ceil(row.word_count / WORDS_PER_MINUTE) : null);

/** `{ href, title, minutes }` when the piece fits this Lektion, else null. */
export function fittingExtra({ kind, level, lektionNr, row }) {
  const lv = String(level || '').toLowerCase();
  if (!row || !lv || String(row.level || '').toLowerCase() !== lv) return null;
  const minutes = kind === 'listening' ? listeningMinutes(row) : readingMinutes(row);
  if (!minutes) return null;
  if (lektionNr <= FIRST_CHAPTER_LEKTIONEN && minutes > FIRST_CHAPTER_MAX_MINUTES) return null;
  const href = kind === 'listening' ? `/listening/${lv}/${row.exercise_number}` : `/reading/${lv}/${row.id}`;
  return { href, title: String((kind === 'listening' ? row.title : row.title_de) || '').trim() || null, minutes };
}
