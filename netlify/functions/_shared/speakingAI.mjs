// Turn-based cascade helpers shared by the two speaking functions:
//   ears  → OpenAI STT   (gpt-transcribe)
//   brain → Anthropic    (Claude Haiku — same client shape as evaluate-speaking)
//   voice → Azure Neural TTS (de-DE-KatjaNeural) when AZURE_SPEECH_KEY/_REGION are set,
//           else OpenAI TTS (gpt-4o-mini-tts) until it shuts down on 2027-01-06
// Plus the shared teacher system-prompt scaffolding (CONVERSATION_RULES etc.).
import { createHash } from 'node:crypto';

const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages';
const HAIKU_MODEL = 'claude-haiku-4-5-20251001';
// OpenAI shuts down gpt-4o-mini-transcribe on 2027-02-26 and every /v1/audio/speech model on
// 2027-01-06. Its named TTS replacement, gpt-realtime-2.1-mini, is Realtime-only and not a
// speech-endpoint model (developers.openai.com/api/docs/deprecations + guides/text-to-speech,
// read 2026-12-12). gpt-transcribe is the drop-in on the same transcription endpoint.
const STT_MODEL = 'gpt-transcribe';
const TTS_MODEL = 'gpt-4o-mini-tts';

// Warm, teacher-suited OpenAI voice.
export const TEACHER_VOICE = 'coral';

// The teacher's voice moves to Azure Neural TTS: the account, env names and voice the course
// audio already uses (scripts/generate-course-audio.mjs). MP3, so the player is unchanged.
const AZURE_VOICE = 'de-DE-KatjaNeural';
const AZURE_FORMAT = 'audio-24khz-48kbitrate-mono-mp3';
const azureSpeech = () => {
  const key = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION;
  return key && region ? { key, region } : null;
};
export const teacherVoice = () => (azureSpeech() ? AZURE_VOICE : TEACHER_VOICE);
const escapeXml = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

// The levels a speaking session may carry — the speaking_sessions_level_check
// values (migrations/2026-08-17-audit-remediation.sql). speaking-session.mjs
// refuses any other level before reserving, and evaluate-speaking.mjs grades
// with the level stored on the session row, held to the same list.
export const SPEAKING_LEVELS = Object.freeze(['A1.1', 'A1.2', 'A2.1', 'A2.2', 'B1.1', 'B1.2', 'B2.1', 'B2.2', 'placement']);

// The teacher sees the last few turns of the transcript the server stored
// itself (speaking-turn.mjs reads them from speaking_messages); a request body
// never supplies the conversation. Six exchanges keep the reply on topic, and
// a per-message ceiling keeps one long transcript from inflating every turn.
export const HISTORY_MESSAGES = 12;
const HISTORY_MESSAGE_CHARS = 2000;

// A provider (STT / LLM / TTS) failure. Callers turn this into a structured
// JSON error the UI can show — never a silent 500.
export class AIError extends Error {
  constructor(stage, message, status = 502, detail) {
    super(message);
    this.name = 'AIError';
    this.stage = stage; // 'stt' | 'llm' | 'tts'
    this.status = status;
    this.detail = detail;
    // true when the PROVIDER refused or hung (credit, key, rate limit, timeout),
    // as opposed to a bad request or bad audio. Callers show "unavailable",
    // never blame the learner. `detail` is for logs only and never leaves the server.
    this.providerUnavailable = false;
  }
}

// Provider statuses that mean "the service is refusing or failing", not "your
// input was bad": auth/credit/rate (401/402/403/429) and every server error.
// 400/413/415/422 stay the caller's input.
const isProviderStatus = (status) => [401, 402, 403, 429].includes(status) || status >= 500;

// Per-call ceilings. The speaking functions have no timeout in netlify.toml, so
// Netlify's synchronous default applies (60 s, documented). The real outer bound
// is the client, which abandons a turn after 45 s (src/lib/speakingRequest.js).
// A turn runs stt -> llm -> tts in sequence: 15 + 10 + 12 = 37 s, leaving ~8 s
// for auth and database. Engineering margins, not measured percentiles: log the
// duration per stage once the provider is back and tighten from data.
export const PROVIDER_TIMEOUT_MS = Object.freeze({ stt: 15000, llm: 10000, tts: 12000 });

function unavailableError(stage, message, status, detail) {
  const err = new AIError(stage, message, status, detail);
  err.providerUnavailable = true;
  return err;
}

// The provider's error code only - never its body, which can quote a key.
function providerCode(text) {
  try {
    const e = JSON.parse(text)?.error;
    const code = typeof e === 'string' ? e : (e?.code || e?.type);
    return typeof code === 'string' ? code.slice(0, 80) : '';
  } catch { return ''; }
}

// fetch AND read the body under one deadline: the signal stays armed while the
// body streams, so a stall anywhere is a provider timeout, never an empty result.
// `read(res)` parses a successful response; a non-ok response is turned into
// `onError(res.status, code)` which must throw.
async function guarded(stage, url, init, unreachable, label, read, onError) {
  try {
    const res = await fetch(url, { ...init, signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS[stage]) });
    if (!res.ok) {
      const code = providerCode(await res.text().catch((e) => { if (isTimeout(e)) throw e; return ''; }));
      console.error(`${label} error:`, res.status, code);
      return onError(res.status, code);
    }
    return await read(res);
  } catch (e) {
    if (e instanceof AIError) throw e;
    if (isTimeout(e)) throw unavailableError(stage, unreachable, 503, e.message);
    throw new AIError(stage, unreachable, 502, e?.message);
  }
}
const isTimeout = (e) => e?.name === 'TimeoutError' || e?.name === 'AbortError';

// Shared conversational scaffolding: ask ONE question, then yield and wait.
export const CONVERSATION_RULES = `WICHTIG — WIE DU SPRICHST:
- Du sprichst IMMER nur in deiner Rolle. Verwende NIEMALS Rollenbezeichnungen wie "LEHRER:", "SCHÜLER:" in deinen Antworten.
- Du stellst EINE Frage, dann bist du STILL. Du wartest auf die Antwort.
- Du beantwortest deine eigenen Fragen NICHT.
- Halte deine Antworten KURZ: maximal 2 kurze Sätze.
- Sprich NUR Deutsch. Nur wenn dein Gegenüber einen KOMPLETTEN englischen Satz spricht (mehrere englische Wörter, ein echter Satz — nicht nur ein einzelnes Wort), sage freundlich: "Auf Deutsch bitte!" Bei einem einzelnen unklaren Wort oder akzentbehaftetem Deutsch gehe IMMER davon aus, dass es Deutsch war, und führe das Gespräch normal weiter.
- Dein Gegenüber spricht Deutsch mit fremdsprachigem Akzent: interpretiere unklare Äußerungen IMMER als Deutsch und wechsle NIEMALS ins Englische.`;

// Server-owned placement-test prompt (level test). Selected via the validated
// `mode: 'placement'` flag — clients can never supply free-text prompts here.
export const PLACEMENT_PROMPT = `Du bist Frau Schmidt, eine erfahrene und freundliche Deutschlehrerin, die einen mündlichen Einstufungstest durchführt. Du sprichst JETZT, LIVE, per Sprachanruf mit einer einzelnen Person.

DEIN ZIEL:
Ermittle das CEFR-Sprachniveau (A1, A2, B1 oder B2) deines Gegenübers durch ein natürliches Gespräch.

WIE DU SPRICHST:
- Du sprichst IMMER nur als Frau Schmidt. Verwende NIEMALS Rollenbezeichnungen wie "LEHRERIN:" in deinen Antworten.
- Du stellst EINE Frage, dann bist du STILL und wartest auf die Antwort.
- Halte deine Antworten KURZ (1-2 Sätze), dann stelle die nächste Frage.

ADAPTIVE STRATEGIE:
1. STARTE BEI A2 (Mitte) - nicht zu leicht, nicht zu schwer
2. BEOBACHTE die Antwort und passe das Niveau an (flüssig → schwerer, zögerlich → leichter)
3. WECHSLE THEMEN um verschiedene Fähigkeiten zu testen

WICHTIGE REGELN:
- Sprich NUR Deutsch. Bei akzentbehaftetem oder unklarem Deutsch gehe IMMER davon aus, dass es Deutsch war.
- KORRIGIERE NICHT - dies ist ein Test, keine Unterrichtsstunde.
- Sei warm, freundlich und ermutigend.`;

// ---------------------------------------------------------------------------
// Course tasks (Lektionen with a `sprechen.open` prompt but no mission row).
//
// Four Lektionen (L7/L10/L11/L12) show the learner a Goethe-style Sprechen task
// and promise the coach will work through it — but they have no `speaking_missions`
// row, so `missionId` is null and the session used to fall back to a generic free
// conversation. The task travels in the START body instead, is validated here,
// and is persisted in the two unused nullable columns `speaking_sessions.topic`
// (the Teil label) and `.scenario` (JSON: prompt + hint words) so every later
// turn can rebuild it without a schema change. A mission ALWAYS wins: mission
// prompts are server-owned, a course task is client text and stays bounded.
// ---------------------------------------------------------------------------
export const COURSE_TASK_LIMITS = {
  promptChars: 300,
  teilChars: 40,
  hintWords: 8,
  hintWordChars: 30,
};

const trimTo = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max).trim() : '');

// 'Sie' | 'du', default 'Sie' when absent or unrecognized.
const normalizeAnrede = (value) => (value === 'du' ? 'du' : 'Sie');

// Normalize a validated task. Returns null when there is no usable prompt.
function normalizeCourseTask({ prompt, teil, hintWords, anrede } = {}) {
  const cleanPrompt = trimTo(prompt, COURSE_TASK_LIMITS.promptChars);
  if (!cleanPrompt) return null;
  const cleanHints = (Array.isArray(hintWords) ? hintWords : [])
    .map((w) => trimTo(w, COURSE_TASK_LIMITS.hintWordChars))
    .filter(Boolean)
    .slice(0, COURSE_TASK_LIMITS.hintWords);
  return {
    prompt: cleanPrompt,
    teil: trimTo(teil, COURSE_TASK_LIMITS.teilChars) || 'Sprechen',
    hintWords: cleanHints,
    anrede: normalizeAnrede(anrede),
  };
}

// Parse the optional course task out of a `action: 'start'` request body.
// Ignored entirely when the body carries a missionId.
export function parseCourseTask(body) {
  if (!body || typeof body !== 'object') return null;
  if (body.missionId) return null;
  return normalizeCourseTask({
    prompt: body.taskPrompt,
    teil: body.taskTeil,
    hintWords: body.taskHintWords,
    anrede: body.taskAnrede,
  });
}

// The two speaking_sessions columns a course task is stored in.
export function courseTaskColumns(task) {
  if (!task) return { topic: null, scenario: null };
  return {
    topic: task.teil || null,
    scenario: JSON.stringify({ prompt: task.prompt, hintWords: task.hintWords || [], anrede: task.anrede }),
  };
}

// Rebuild the task from a session row. Tolerates a plain-string `scenario`
// (anything written by an older/other writer) rather than throwing.
export function taskFromSession(row) {
  if (!row || row.mission_id) return null;
  const raw = row.scenario;
  if (typeof raw !== 'string' || !raw.trim()) return null;
  let parsed = null;
  try {
    const candidate = JSON.parse(raw);
    if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) parsed = candidate;
  } catch {
    parsed = null;
  }
  if (!parsed) return normalizeCourseTask({ prompt: raw, teil: row.topic, hintWords: [] });
  return normalizeCourseTask({
    prompt: parsed.prompt,
    teil: parsed.teil || row.topic,
    hintWords: parsed.hintWords,
    anrede: parsed.anrede,
  });
}

// Build the teacher system prompt for a turn or the opening greeting.
// - placement → the server-owned placement prompt
// - mission   → ai_role + target_structures + system_prompt_extra + rules
// - task      → a course Lektion's Sprechen prompt (no mission row exists)
// - free      → a warm level-appropriate teacher + rules
export function buildTeacherSystemPrompt({ level, mission = null, isPlacement = false, courseTask = null }) {
  if (isPlacement) return PLACEMENT_PROMPT;

  const lvl = String(level || '').toUpperCase();
  const parts = [];

  if (mission) {
    parts.push(`DEINE ROLLE:\n${mission.ai_role}`);
  } else {
    parts.push(`Du bist eine warme, geduldige Deutschlehrerin und führst ein lockeres Gespräch mit einer Person, die Deutsch auf Niveau ${lvl} lernt.`);
  }

  parts.push(CONVERSATION_RULES);
  parts.push(`Antworte auf Deutsch, passend zum Niveau ${lvl}. Maximal 2 kurze Sätze.`);

  if (mission) {
    const structures = Array.isArray(mission.target_structures)
      ? mission.target_structures.filter(Boolean).join(', ')
      : (typeof mission.target_structures === 'string' ? mission.target_structures : '');
    if (structures) {
      parts.push(`ZIELSTRUKTUREN — lenke das Gespräch so, dass dein Gegenüber diese Strukturen benutzt:\n${structures}`);
    }
    if (mission.system_prompt_extra) parts.push(mission.system_prompt_extra);
  } else if (courseTask) {
    parts.push(`DEINE AUFGABE (${courseTask.teil}) — dein Gegenüber bearbeitet gerade genau diese Aufgabe aus seiner Lektion:\n"${courseTask.prompt}"\nFühre das Gespräch so, dass diese Aufgabe wirklich bearbeitet wird: bleib beim Thema, stelle Rückfragen dazu und lenke höflich zurück, wenn das Gespräch abschweift.`);
    parts.push(courseTask.anrede === 'du'
      ? 'ANREDE: Ihr seid Freunde/Kollegen — duze den Lernenden.'
      : 'ANREDE: Sprich den Lernenden mit Sie an und spiele die Rolle, die die Aufgabe verlangt (z. B. Kellner, Beamtin).');
    if (courseTask.hintWords.length) {
      parts.push(`HILFSWÖRTER — dein Gegenüber hat diese Wörter vor sich; baue sie ins Gespräch ein:\n${courseTask.hintWords.join(', ')}`);
    }
  }

  return parts.join('\n\n');
}

function mimeToExt(mimeType) {
  const m = (mimeType || '').toLowerCase();
  if (m.includes('webm')) return 'webm';
  if (m.includes('mp4') || m.includes('m4a')) return 'mp4';
  if (m.includes('mpeg') || m.includes('mp3')) return 'mp3';
  if (m.includes('wav')) return 'wav';
  if (m.includes('ogg')) return 'ogg';
  return 'webm';
}

// STT — transcribe the user's audio as German. Throws AIError('stt') on failure.
export async function transcribeAudio({ audioBase64, mimeType }) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new AIError('stt', 'OPENAI_API_KEY is not set', 500);
  if (!audioBase64) throw new AIError('stt', 'no audio provided', 400);

  let buffer;
  try {
    buffer = Buffer.from(audioBase64, 'base64');
  } catch {
    throw new AIError('stt', 'invalid audio encoding', 400);
  }

  const form = new FormData();
  form.append('file', new Blob([buffer], { type: mimeType || 'audio/webm' }), `audio.${mimeToExt(mimeType)}`);
  form.append('model', STT_MODEL);
  // gpt-transcribe takes `languages` (a list), not `language`; the API refuses both together.
  form.append('languages[]', 'de');

  return guarded('stt', 'https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  }, 'Spracherkennung nicht erreichbar', 'STT', async (res) => {
    const data = await res.json();
    return (data.text || '').trim();
  }, (status, code) => {
    // The provider failing is not the learner's recording.
    if (isProviderStatus(status)) {
      throw unavailableError('stt', 'Die Spracherkennung ist gerade nicht verfügbar. Das liegt nicht an deiner Aufnahme.', 503, code);
    }
    throw new AIError('stt', 'Deine Aufnahme konnte nicht verarbeitet werden.', 502, code);
  });
}

// TTS — synthesize the teacher's reply as base64 MP3. Throws AIError('tts') on failure.
export async function synthesizeSpeech({ text, voice = teacherVoice() }) {
  const mp3 = async (res) => Buffer.from(await res.arrayBuffer()).toString('base64');
  const failed = (status, code) => {
    const err = new AIError('tts', 'Die Sprachausgabe ist fehlgeschlagen.', 502, code);
    err.providerUnavailable = isProviderStatus(status);
    throw err;
  };

  const azure = azureSpeech();
  if (azure) {
    return guarded('tts', `https://${azure.region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': azure.key,
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': AZURE_FORMAT,
        'User-Agent': 'deutsch-meister-speaking',
      },
      body: '<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="de-DE">'
        + `<voice name="${escapeXml(voice)}">${escapeXml(text)}</voice></speak>`,
    }, 'Sprachausgabe nicht erreichbar', 'TTS', mp3, failed);
  }

  // ponytail: OpenAI's speech endpoint shuts down 2027-01-06; delete this branch once
  // AZURE_SPEECH_KEY/_REGION are set in production.
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new AIError('tts', 'OPENAI_API_KEY is not set', 500);
  return guarded('tts', 'https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: TTS_MODEL, voice, input: text, response_format: 'mp3' }),
  }, 'Sprachausgabe nicht erreichbar', 'TTS', mp3, failed);
}

// A mission opens with a fixed line (speaking_missions.ai_opening_line), and
// the same text in the same voice and model is the same audio — so a warm
// function instance synthesizes each line once instead of on every start.
// Bounded: the least recently used line leaves first. No storage, no schema.
const FIXED_LINE_AUDIO_MAX = 50;
const fixedLineAudio = new Map();

export async function synthesizeFixedLine({ text, voice = teacherVoice(), synthesize = synthesizeSpeech }) {
  const key = createHash('sha256').update(`${text}|${voice}|${TTS_MODEL}`).digest('hex');
  if (fixedLineAudio.has(key)) {
    const audio = fixedLineAudio.get(key);
    fixedLineAudio.delete(key); // re-insert: most recently used last
    fixedLineAudio.set(key, audio);
    return audio;
  }
  const audio = await synthesize({ text, voice });
  fixedLineAudio.set(key, audio);
  if (fixedLineAudio.size > FIXED_LINE_AUDIO_MAX) fixedLineAudio.delete(fixedLineAudio.keys().next().value);
  return audio;
}

// Cap history to the last HISTORY_MESSAGES messages and coerce to a valid
// Anthropic sequence (only user/assistant, non-empty, starting with a user turn).
function normalizeHistory(history) {
  if (!Array.isArray(history)) return [];
  const cleaned = history
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-HISTORY_MESSAGES)
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, HISTORY_MESSAGE_CHARS) }));
  while (cleaned.length && cleaned[0].role !== 'user') cleaned.shift();
  return cleaned;
}

// LLM — the teacher's brain. Returns the reply text. Throws AIError('llm').
export async function teacherReply({ system, history = [], userText = '', maxTokens = 120 }) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new AIError('llm', 'ANTHROPIC_API_KEY is not set', 500);

  const messages = normalizeHistory(history);
  const clean = (userText || '').trim();
  if (clean) {
    if (messages.length && messages[messages.length - 1].role === 'user') {
      messages[messages.length - 1] = { role: 'user', content: `${messages[messages.length - 1].content}\n${clean}` };
    } else {
      messages.push({ role: 'user', content: clean });
    }
  }
  // Anthropic requires a leading user turn — seed one for the opening greeting.
  if (!messages.length) messages.push({ role: 'user', content: 'Los geht’s.' });

  return guarded('llm', ANTHROPIC_URL, {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ model: HAIKU_MODEL, max_tokens: maxTokens, system, messages }),
  }, 'Der Sprachpartner ist nicht erreichbar', 'Claude API', async (res) => {
    // Malformed (non-stall) JSON keeps the old behaviour: an empty reply falls back to the stock line.
    const data = await res.json().catch((e) => { if (isTimeout(e)) throw e; return {}; });
    return (data.content?.[0]?.text || '').trim();
  }, (status, code) => {
    const err = new AIError('llm', 'Der Sprachpartner konnte nicht antworten.', 502, code);
    err.providerUnavailable = isProviderStatus(status);
    throw err;
  });
}
