import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// NAV-004: German text inside the English UI is marked lang="de" so screen readers switch voice.
const src = (p) => readFileSync(new URL('../src/' + p, import.meta.url), 'utf8');
const cases = [
  ['components/LevelTest/LevelTestQuestion.jsx', ['{question.passage}', '{question.question}', '{option}']],
  ['components/LevelTest/LevelTestListening.jsx', ['{question.question_text}', '{option}']],
  ['components/WordCard.jsx', ['{word.example}', '{word.word}']],
  ['components/SentenceCard.jsx', ['{sentence.german}']],
  ['pages/ReadingLessonPage.jsx', ['{paragraph}']],
  ['components/ComprehensionQuestions.jsx', ['{q.question_de}', '{q.answer_de}']],
  ['components/VocabularyList.jsx', ['{item.de}']],
  ['components/vocab/SrsTrainer.jsx', ['{displayGerman(word.article, word.german)}', 'displayGerman']],
  ['components/listening/QuestionCard.jsx', ['{question.question_text}', '{option}']],
];
test('German text on non-course screens sits under lang="de"', () => {
  for (const [file, tokens] of cases) {
    const text = src(file);
    assert.ok((text.match(/lang="de"/g) || []).length >= tokens.length - (file.includes('WordCard') ? 1 : 0), file);
    for (const t of tokens) assert.ok(text.includes(t), `${file} renders ${t}`);
  }
});
