import { useState } from 'react';
import { CheckCircle, XCircle } from 'lucide-react';
import Card from '../ui/Card.jsx';
import Reveal from '../ui/Reveal.jsx';
import UmlautKeys from '../lesson/UmlautKeys.jsx';
import useUiText from '../../hooks/useUiText.js';
import { isQuestionCorrect } from '../../utils/listeningHelpers';
import DialogueTranscript, { quotedLine } from './DialogueTranscript.jsx';

function Feedback({ question, selectedAnswer, dialogues }) {
  const { say } = useUiText();
  const correct = isQuestionCorrect(question, selectedAnswer);
  // Keep the original wording. A transcript can support several questions
  // and the data has no timestamps or reliable answer-to-line alignment.
  const number = question.dialogue_number;
  const excerpt = number == null ? [] : (dialogues || []).filter(d => d.dialogue_number === number);
  const line = !correct && quotedLine(excerpt, question.explanation);
  return (
    <div className="mt-3 space-y-3 sm:ms-10">
      <div role="status" className="rounded-clay bg-paper-sunk p-3 text-sm">
        <p className="font-bold text-ink">
          {correct
            ? say('Correct', 'Richtig', 'إجابة صحيحة')
            : say('Not quite', 'Leider falsch', 'إجابة غير صحيحة')}
        </p>
        {question.explanation && <p dir="auto" className="mt-1 text-graphite">{question.explanation}</p>}
        {line && (
          <blockquote lang="de" dir="ltr" className="mt-2 border-s-2 border-siegel ps-3 text-left font-bold text-siegel-deep">
            {line}
          </blockquote>
        )}
      </div>
      {excerpt.length > 0 && <DialogueTranscript dialogues={excerpt} excerpt={number} />}
    </div>
  );
}

// One comprehension question. Depth carries the state (design-tokens.js rule 3):
// while the exercise is live every option is a raised, pressable surface that
// depresses under the pointer; once the answers are in they all go FLAT and the
// verdict is carried by a wash AND an icon — never by colour alone.
//
// The badge is the card's position on the page (`index`), not question_number:
// ExercisePlayer lists one dialogue's questions together, so the stored numbers
// would read 1, 11, 2, 12, 21 …
const QuestionCard = ({ question, selectedAnswer, onAnswer, showResult = false, index, hidden = false, dialogues }) => {
  const options = question.options || [];
  const { say } = useUiText();
  const questionKey = question.id || question.question_number;
  const isDictation = question.question_type === 'dictation';
  // The visible text of a dictation answer. Every edit also registers it
  // (trimmed) as the answer, so what is graded, saved and shown in the review
  // is always what the field shows. A "Prüfen" button used to register a
  // snapshot: an edit made after it was silently dropped, and a typed answer
  // that was never "geprüft" kept "Antworten abgeben" disabled with no hint.
  const [draft, setDraft] = useState(selectedAnswer || '');

  // Keep unsent dictation text while moving between groups.
  if (hidden) return null;

  if (isDictation) {
    const hasAnswer = selectedAnswer != null && selectedAnswer !== '';
    const isCorrect = showResult && hasAnswer && isQuestionCorrect(question, selectedAnswer);

    return (
      <Reveal delay={Math.min(index, 2) * 70}>
        <Card className="p-5">
          <div className="flex items-start gap-3 mb-4">
            <span className="flex-shrink-0 w-7 h-7 rounded-pill bg-siegel-wash text-siegel-deep flex items-center justify-center font-data text-[0.75rem] font-bold">
              {index + 1}
            </span>
            <p lang="de" dir="ltr" className="min-w-0 flex-1 text-left text-ink font-bold leading-relaxed">{question.question_text}</p>
          </div>

          <div className="sm:ms-10 space-y-2">
            <div className="flex gap-2">
              <input
                type="text"
                value={showResult ? (selectedAnswer || '') : draft}
                onChange={(e) => { setDraft(e.target.value); onAnswer(questionKey, e.target.value.trim()); }}
                disabled={showResult}
                id={`listening-answer-${questionKey}`}
                lang="de" dir="ltr"
                aria-label={question.question_text}
                placeholder={say('Type what you hear', 'Schreiben Sie, was Sie hören', 'اكتب ما تسمعه')}
                className={`flex-1 min-w-0 px-4 py-3 rounded-clay border font-body text-ink transition-colors duration-100 ${
                  showResult
                    ? hasAnswer
                      ? isCorrect
                        ? 'border-accent-limette bg-accent-limette-wash text-accent-limette-ink'
                        : 'border-accent-himbeer bg-accent-himbeer-wash text-accent-himbeer-ink'
                      : 'border-rule bg-paper-sunk text-graphite'
                    : 'border-rule bg-white focus:border-siegel focus:outline-none'
                }`}
              />
              {showResult && hasAnswer && (
                isCorrect ? (
                  <CheckCircle size={22} className="flex-shrink-0 self-center text-accent-limette-ink" />
                ) : (
                  <XCircle size={22} className="flex-shrink-0 self-center text-accent-himbeer-ink" />
                )
              )}
            </div>
            {!showResult && <UmlautKeys forId={`listening-answer-${questionKey}`} value={draft} hint={false}
              onChange={(value) => { setDraft(value); onAnswer(questionKey, value.trim()); }} />}
            {showResult && !isCorrect && (
              <p className="text-sm text-graphite">
                {say('Correct answer:', 'Richtig:', 'الإجابة الصحيحة:')} <bdi lang="de" dir="ltr" className="font-bold text-ink">{question.correct_answer}</bdi>
              </p>
            )}
          </div>

          {showResult && <Feedback question={question} selectedAnswer={selectedAnswer} dialogues={dialogues} />}
        </Card>
      </Reveal>
    );
  }

  return (
    <Reveal delay={Math.min(index, 2) * 70}>
      <Card className="p-5">
        {/* Question header */}
        <div className="flex items-start gap-3 mb-4">
          <span className="flex-shrink-0 w-7 h-7 rounded-pill bg-siegel-wash text-siegel-deep flex items-center justify-center font-data text-[0.75rem] font-bold">
            {index + 1}
          </span>
          <p lang="de" dir="ltr" className="min-w-0 flex-1 text-left text-ink font-bold leading-relaxed">{question.question_text}</p>
        </div>

        {/* Options */}
        <div className="space-y-2 sm:ms-10">
          {options.map((option, i) => {
            const isSelected = selectedAnswer === option;
            const isCorrectOption = isQuestionCorrect(question, option);

            // Live: raised and pressable. Answered: flat, verdict-tinted.
            let state = 'border-rule bg-white text-ink shadow-raise hover:border-siegel active:translate-y-1 active:shadow-none';

            if (showResult) {
              if (isCorrectOption) {
                state = 'border-accent-limette bg-accent-limette-wash text-accent-limette-ink';
              } else if (isSelected && !isCorrectOption) {
                state = 'border-accent-himbeer bg-accent-himbeer-wash text-accent-himbeer-ink';
              } else {
                state = 'border-rule bg-paper-sunk text-graphite';
              }
            } else if (isSelected) {
              state = 'border-siegel bg-siegel-wash text-siegel-deep shadow-raise active:translate-y-1 active:shadow-none';
            }

            return (
              <button
                key={i}
                type="button"
                onClick={() => !showResult && onAnswer(questionKey, option)}
                disabled={showResult}
                aria-pressed={isSelected}
                className={`w-full text-left flex items-center gap-3 px-4 py-3 rounded-clay border select-none transition-all duration-100 ease-snap ${state} ${
                  showResult ? 'cursor-default' : 'cursor-pointer'
                }`}
              >
                <span className="flex-1" dir="auto">{option}</span>
                {showResult && isCorrectOption && <CheckCircle size={18} className="flex-shrink-0" />}
                {showResult && isSelected && !isCorrectOption && <XCircle size={18} className="flex-shrink-0" />}
              </button>
            );
          })}
        </div>

        {/* Explanation (shown after submit) */}
        {showResult && <Feedback question={question} selectedAnswer={selectedAnswer} dialogues={dialogues} />}
      </Card>
    </Reveal>
  );
};

export default QuestionCard;
