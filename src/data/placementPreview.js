// A labelled sample from the bank. Its `sample` flag also keeps it out of the
// draw (drawQuestions.js): a question whose answer was just shown measures nothing.
// This is a demonstration, never a saved or scored placement result.
import bank from './levelTestQuestions.json' with { type: 'json' };
const question = bank.questions.find((entry) => entry.sample);
export const PLACEMENT_PREVIEW = {
  question: question.question,
  options: question.options,
  answer: question.options[question.correctIndex],
  explanation: question.explanation,
};
