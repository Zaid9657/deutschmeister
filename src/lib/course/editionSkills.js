// The edition owns its sequence and its grades. Only mirror the current
// activity of the exact level, chapter and unit. Never promote it to a pass.
const skills = {
  listen: ['listenWhole', 'listen', 'listening', 'scene', 'dialog', 'dictation'],
  words: ['words', 'wortfeld', 'vocab', 'sound', 'phonetik'],
  read: ['read', 'reading'],
  rule: ['notice', 'grammar', 'rule'],
  speak: ['speaking', 'speak', 'fluency', 'readAloud'],
  write: ['writing', 'write'],
};

export function editionUnit(level, hash) {
  const match = /^#\/learn\/([ab][12])([12])\/(0[1-9]|1[0-2])\/([a-z])(?:\?.*)?$/.exec(hash);
  if (!match) return null;
  const [, band, part, chapter, unit] = match;
  const name = band + '.' + part;
  if (level && level !== name) return null;
  return {
    level: name, chapter, unit,
    run: 'dm_lesson_run:dm-journey-v1-' + name + ':' + name + '-l' + chapter + '-u' + unit,
  };
}

// A1 in the combined player opens a chapter, not a lettered edition unit.
// Expose the practice controls without reading any other lesson's stored run.
export function editionPracticeTarget(level, hash) {
  const unit = editionUnit(level, hash);
  if (unit || level) return unit;
  const match = /^#\/learn\/a1([12])\/(0[1-9]|1[0-2])\/play(?:\?[^#]*)?$/.exec(hash);
  return match ? { level: 'a1.' + match[1], chapter: match[2] } : null;
}

export function editionSkill(value, now = Date.now()) {
  if (typeof value !== 'string') return null;
  try {
    const { stageKey, savedAt, v } = JSON.parse(value);
    if (v !== 1 || !Number.isSafeInteger(savedAt) || savedAt < now - 7 * 86400000 || typeof stageKey !== 'string') return null;
    return Object.keys(skills).find(key => skills[key].includes(stageKey)) || null;
  } catch {
    return null;
  }
}

// No responses, audio or personal notes in the view state.
export function editionSkills(places) {
  const result = {};
  for (const [key, value] of Object.entries(places)) {
    if (key.startsWith('dm_lesson_run:')) result[key] = editionSkill(value);
  }
  return result;
}


// Match the active player's stop/pause actions only. “Pause after each line”
// and “Stop for today” are choices, not signs of an open mic or playing clip.
const activeAudio = new Set([
  'pause', 'pause the conversation', 'stop', 'stop recording', 'stop and send your answer',
  'pausieren', 'gespräch pausieren', 'stopp', 'stoppen', 'aufnahme stoppen', 'aufnahme beenden',
  'aufnahme stoppen und antwort senden', 'stoppen und antwort senden',
  'إيقاف مؤقت', 'أوقف المحادثة مؤقتًا', 'إيقاف', 'أوقف التسجيل', 'إيقاف التسجيل وإرسال إجابتك',
]);
export function nativeAudioActive(label) {
  return activeAudio.has(String(label || '').trim().toLowerCase());
}
