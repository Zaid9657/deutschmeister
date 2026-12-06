// The same closed contract is used for editorial lessons and provider trials.
// Reject malformed drafts before displaying or passing anything on to speech.
const string = maxLength => ({ type: 'string', minLength: 1, maxLength });
const list = (items, minItems, maxItems) => ({ type: 'array', items, minItems, maxItems });
const record = properties => ({
  type: 'object', properties, required: Object.keys(properties), additionalProperties: false,
});
const pair = record({ de: string(220), en: string(220) });

export const LESSON_SCHEMA = record({
  title: string(100),
  words: list(pair, 3, 6),
  phrases: list(pair, 3, 6),
  dialogue: list(pair, 4, 6),
  grammar: record({ explanation: string(400), example: string(220) }),
  question: record({
    prompt: string(220), options: list(string(150), 3, 3),
    correct: { type: 'integer', minimum: 0, maximum: 2 }, explanation: string(400),
  }),
  speaking: record({
    task: string(300), hints: list(string(30), 2, 5),
    register: { type: 'string', enum: ['du', 'Sie'] },
  }),
});

// Deliberately avoid reporting untrusted model output in errors.
function readField(schema, value, path) {
  const invalid = () => { throw new TypeError('Invalid lesson field ' + path); };
  switch (schema.type) {
    case 'string': {
      if (typeof value !== 'string') invalid();
      const result = value.trim().normalize('NFC');
      if (!result || result.length > schema.maxLength || /[\p{Cc}\p{Cf}<>]/u.test(result)) invalid();
      if (schema.enum && !schema.enum.includes(result)) invalid();
      return result;
    }
    case 'integer':
      if (!Number.isInteger(value) || value < schema.minimum || value > schema.maximum) invalid();
      return value;
    case 'array':
      if (!Array.isArray(value) || value.length < schema.minItems || value.length > schema.maxItems) invalid();
      return Array.from(value, (item, index) => readField(schema.items, item, path + '.' + index));
    case 'object':
      if (!value || typeof value !== 'object' || Array.isArray(value)
        || Object.keys(value).length !== schema.required.length) invalid();
      return Object.fromEntries(schema.required.map(key => {
        if (!Object.prototype.hasOwnProperty.call(value, key)) invalid();
        return [key, readField(schema.properties[key], value[key], path + '.' + key)];
      }));
    default:
      return invalid();
  }
}

export function parseLesson(value) {
  const lesson = readField(LESSON_SCHEMA, value, 'lesson');
  for (const values of [lesson.question.options, lesson.words.map(w => w.de), lesson.phrases.map(p => p.de), lesson.speaking.hints]) {
    if (new Set(values.map(v => v.toLocaleLowerCase('de'))).size !== values.length) {
      throw new TypeError('Duplicate lesson option, phrase, word or hint');
    }
  }
  return lesson;
}
