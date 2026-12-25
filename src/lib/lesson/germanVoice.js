// Which of the device's own voices reads German when there is no recording. The one place that chooses it (speech.js).
//
// getVoices() lists whatever is installed, and the first German voice is often not the best one: Windows lists its old
// built-in voices before the natural ones, and a Mac or an iPhone also has eight novelty voices (Eddy, Grandma, Rocko …),
// all of them "de-DE". So the voices are ranked:
//   1. never a novelty voice while the device has any other German one,
//   2. Germany's German before Austria's and Switzerland's: it is what the course teaches and the exams play,
//   3. the better kind before the plain one. The browser does not say how good a voice is; only its name does.
// Voices that are equal keep the order of the device.

const NOVELTY = /^(?:eddy|flo|grandma|grandpa|oma|opa|reed|rocko|sandy|shelley)\b/i;
// The device translates those names. Their address is the same everywhere, and so is the form "Name (Language (Country))".
const isNovelty = ({ name = '', voiceURI = '' }) => NOVELTY.test(name) || /eloquence/i.test(voiceURI) || /\([^()]+\([^()]+\)\)\s*$/.test(name);

const region = (lang) => {
  if (/^de(?:[-_]DE)?$/i.test(lang)) return 0;
  return /^de[-_](?:AT|CH)$/i.test(lang) ? 1 : 2;
};

const KINDS = [
  /^(?!.*multilingual).*\bnatural\b/i, // Edge: "Microsoft Katja Online (Natural) - German (Germany)"
  /\bnatural\b/i, // … Multilingual: it guesses the language, and a single "Hotel" could come out English
  /\bpremium\b/i, // Apple's downloaded voices, named in the address too
  /\b(?:enhanced|erweitert)\b/i,
  /siri/i,
  /\bonline\b|^google /i, // Chrome on a computer: "Google Deutsch"
];
const kind = ({ name = '', voiceURI = '' }) => {
  const found = KINDS.findIndex((words) => words.test(`${name} ${voiceURI}`));
  return found < 0 ? KINDS.length : found;
};

/** All German voices of a getVoices() list, the best one first. */
export function germanVoices(voices) {
  return Array.from(voices || [])
    .filter((voice) => /^de(?:[-_]|$)/i.test(voice?.lang || ''))
    .map((voice, index) => ({ voice, rank: [Number(isNovelty(voice)), region(voice.lang), kind(voice), index] }))
    .sort((a, b) => a.rank.reduce((order, value, i) => order || value - b.rank[i], 0))
    .map(({ voice }) => voice);
}
