import { useRef, useState } from 'react';
import useUiText from '../../hooks/useUiText.js';
import Button from '../ui/Button.jsx';
import DialogueTranscript from './DialogueTranscript.jsx';
import QuestionCard from './QuestionCard.jsx';

// A practice run has its own short-lived drafts and first responses. The audio
// player stays mounted in the parent. No score or completion callbacks here.
export default function ListeningPractice({ questions, dialogues }) {
  const { say } = useUiText();
  const [position, setPosition] = useState(0);
  const [responses, setResponses] = useState({});
  const [drafts, setDrafts] = useState({});
  const heading = useRef(null);
  const question = questions[position];
  if (!question) return null;
  const key = question.id || question.question_number;
  const draft = drafts[key] || '';
  const checked = responses[key] != null;
  const dictation = question.question_type === 'dictation';
  const complete = Object.keys(responses).length === questions.length;
  const check = value => {
    if (!value || checked) return;
    setResponses(previous => previous[key] != null ? previous : { ...previous, [key]: value });
  };
  const move = next => {
    setPosition(next);
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: 'start' });
  };

  return (
    <div className="space-y-4">
      <div ref={heading} tabIndex={-1} className="scroll-mt-64">
        <h2 className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-siegel-deep">
          <span>{say('Question', 'Frage', 'السؤال')} <bdi dir="ltr">{position + 1}/{questions.length}</bdi></span>
          {question.dialogue_number != null && (
            <span>{say('Dialogue', 'Dialog', 'الحوار')} {question.dialogue_number}</span>
          )}
        </h2>
        <progress className="mt-2 block h-1.5 w-full accent-siegel" value={Object.keys(responses).length}
          max={questions.length} aria-label={say('Answers checked', 'Geprüfte Antworten', 'إجابات تم تصحيحها')} />
      </div>
      <QuestionCard
        key={key}
        question={question}
        selectedAnswer={checked ? responses[key] : draft}
        onAnswer={(_, value) => dictation ? setDrafts(previous => ({ ...previous, [key]: value })) : check(value)}
        index={position}
        showResult={checked}
        dialogues={dialogues}
      />
      <div className="flex flex-wrap justify-between gap-2">
        <Button variant="secondary" disabled={!position} onClick={() => move(position - 1)}>
          {say('Previous', 'Zurück', 'السابق')}
        </Button>
        {dictation && !checked ? (
          <Button disabled={!draft} onClick={() => check(draft)}>
            {say('Check my answer', 'Antwort prüfen', 'تحقّق من إجابتي')}
          </Button>
        ) : position + 1 < questions.length && (
          <Button disabled={!checked} onClick={() => move(position + 1)}>
            {say('Next question', 'Nächste Frage', 'السؤال التالي')}
          </Button>
        )}
      </div>
      {complete && (
        <div className="space-y-3">
          <p role="status" className="rounded-clay bg-siegel-wash p-4 font-bold text-siegel-deep">
            {say('Practice complete. No grade was saved.', 'Training beendet. Keine Bewertung gespeichert.', 'انتهى التدريب. لم تُسجّل أي درجة.')}
          </p>
          <DialogueTranscript dialogues={dialogues} />
        </div>
      )}
    </div>
  );
}
