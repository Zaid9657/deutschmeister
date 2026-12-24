// What is read out of a reply: no markdown and no emoji. The same rule as the
// teacher's voice has on the server (netlify/functions/_shared/voiceProviders.mjs,
// which cannot import src/); tests/speaking-voice.test.mjs holds the two equal.
export const speakable = (text) => String(text || '')
  .replace(/[*_#`~]+/g, '')
  .replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\u{FE0F}\u{20E3}\u{200D}]/gu, '')
  .replace(/\s+/g, ' ')
  .trim();
