// A provider (STT / LLM / TTS) failure. Callers turn this into a structured
// JSON error the UI can show — never a silent 500.
export class AIError extends Error {
  constructor(stage, message, status = 502, detail) {
    super(message);
    this.name = 'AIError';
    this.stage = stage; // 'stt' | 'llm' | 'tts'
    this.status = status;
    this.detail = detail;
  }
}
