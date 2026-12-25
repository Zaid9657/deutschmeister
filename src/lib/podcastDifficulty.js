// The database stores one English word per episode ('easy', 'normal', 'challenging').
// On the page it is a label in the reader's language; the Arabic is in translations/media.json.
const LABELS = {
  easy: { en: 'Difficulty: easy', de: 'Schwierigkeit: leicht' },
  normal: { en: 'Difficulty: medium', de: 'Schwierigkeit: mittel' },
  challenging: { en: 'Difficulty: high', de: 'Schwierigkeit: hoch' },
};

export const difficultyLabel = (difficulty, german = false) => LABELS[difficulty]?.[german ? 'de' : 'en'] ?? difficulty;
