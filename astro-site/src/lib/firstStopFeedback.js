// The wrong-answer line of the homepage demo ("Der erste Halt"). Kept out of the
// component script so the sentence assembly can be tested.

/** The full stop that closes "The answer is X" — none when X already ends a sentence. */
export function stopAfter(answer) {
  return /[.!?…]\s*$/.test(String(answer ?? '')) ? '' : '.';
}

/** HTML for the feedback box after a wrong answer. `explanation` is trusted markup from the pool. */
export function wrongFeedbackHtml(answer, explanation) {
  return `<strong>Not quite.</strong> The answer is <strong lang="de">${answer}</strong>${stopAfter(answer)} ${explanation}`;
}
