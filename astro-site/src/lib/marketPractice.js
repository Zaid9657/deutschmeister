import { dictationMatches } from '../../../src/utils/dictationMatch.js';

export function checkPrice(raw) {
  // The prompt asks specifically for euros, not a time or a digit sequence.
  if (!/^\s*[0-9٠-٩۰-۹]+(?:[.,٫][0-9٠-٩۰-۹]{1,2})?\s*(?:€|eur|euro)?\s*$/iu.test(raw)) return 'format';
  if (dictationMatches(raw, '2,50')) return 'right';
  if (dictationMatches(raw, '2,15')) return 'contrast';
  return 'listen';
}

export function checkQuestion(raw) {
  const clean = raw.normalize('NFC').trim().replace(/\s+/g,' ');
  const sentence = clean.toLowerCase().replace(/^entschuldigung[,!]?\s+/,'').replace(/\s*[?؟.!]+$/,'').trim();
  if (/^(was|wie viel) kostet (bitte )?die milch(,? bitte)?$/.test(sentence)) {
    return /\bMilch\b/.test(clean) ? 'right' : 'noun';
  }
  if (/\b(das|der) milch\b/.test(sentence)) return 'article';
  if (/\bkosten\b/.test(sentence)) return 'singular';
  return 'order';
}
