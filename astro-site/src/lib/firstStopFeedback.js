// The wrong-answer line of the homepage demo ("Der erste Halt"). Kept out of the
// component script so the sentence assembly can be tested.

/** The full stop that closes "The answer is X" — none when X already ends a sentence. */
export function stopAfter(answer) {
  return /[.!?…]\s*$/.test(String(answer ?? '')) ? '' : '.';
}

const fold = (s) => String(s ?? '').trim().replace(/[.!?…\s]+$/u, '').replace(/ß/g, 'ss').toLowerCase();
const bare = (s) => String(s ?? '').trim().replace(/[.!?…\s]+$/u, '');

/**
 * One short sentence for an ACCEPTED answer that differs from the model answer only in ß/ss or
 * capital letters (closing punctuation is not counted): the standard spelling, so the learner
 * does not keep "ich heisse ana". Empty when the answer already matches. What is accepted is
 * decided by the course checker, never here.
 */
export function standardSpellingHtml(input, answer) {
  if (!answer || fold(input) !== fold(answer) || bare(input) === bare(answer)) return '';
  return ` In standard German it is written <strong lang="de">${answer}</strong>${stopAfter(answer)}`;
}

/** HTML for the feedback box after a wrong answer. `explanation` is trusted markup from the pool. */
export function wrongFeedbackHtml(answer, explanation) {
  return `<strong>Not quite.</strong> The answer is <strong lang="de">${answer}</strong>${stopAfter(answer)} ${explanation}`;
}
