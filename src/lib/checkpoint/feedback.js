import { checkAnswer, checkOptionsFor } from '../lesson/check.js';
import { isItemCorrect } from './buildCheckpoint.js';

// A graded dependency group releases feedback together: even correctness alone
// can reveal a later answer in reading or listening.
export const defersFeedback = (section) => section === 'lesen' || section === 'hoeren';
export function sectionComplete(items, answers, section) {
  const group = items.filter((item) => item.section === section);
  // hasOwnProperty.call, not Object.hasOwn (Safari 14 lacks it; tests/no-object-hasown.test.mjs).
  return group.length > 0 && group.every((item) => Object.prototype.hasOwnProperty.call(answers, item.id));
}

export function checkpointFeedback(item, answer, { graded = false, complete = false } = {}) {
  if (graded && defersFeedback(item.section) && !complete) return { answer };
  const numberForm = item.mode === 'typed' && checkAnswer(answer, item.accepted?.length ? item.accepted : [item.answer], checkOptionsFor(item)).reason === 'number-form';
  return {
    answer,
    correct: isItemCorrect(item, answer),
    ...(numberForm ? { reason: 'number-form' } : {}),
    key: item.answer,
    explanationDe: numberForm ? 'Prüfen Sie das Zahlwort: einund… (ohne s), sechzehn/sechzig, siebzehn/siebzig, dreißig (auch dreissig).' : item.explanationDe,
    explanationEn: numberForm ? 'Check the number word: einund… (not einsund…), sechzehn/sechzig, siebzehn/siebzig, dreißig (also dreissig).' : item.explanationEn,
  };
}
