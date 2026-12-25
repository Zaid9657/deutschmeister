import { parseCardKey } from './ladder.js';
import { audioFor } from '../lesson/speech.js';

/**
 * Where the course keeps the recording of a review card, or null. A sentence card IS a dialogue line:
 * `sentence:<lektionId>:<idx>` → `line-<idx>` of that Lektion. A word is said in the Lektion that teaches it and is
 * found by its words. Shared by the Wiederholen deck and the lesson's warm-up, so a card sounds the same in both.
 */
export function cardClip(level, cardKey, content) {
  const parsed = parseCardKey(cardKey);
  const text = (content && (content.speak || content.front)) || '';
  if (!parsed || !text) return null;
  const clip = parsed.kind === 'sentence'
    ? { lektionId: parsed.lektionId, key: `line-${parsed.lineIdx}`, text }
    : { lektionId: `${String(level || '').toLowerCase()}-l${String(content.lektionNr || '').padStart(2, '0')}`, key: null, text };
  return audioFor(clip.lektionId, clip.key, text) ? clip : null;
}
