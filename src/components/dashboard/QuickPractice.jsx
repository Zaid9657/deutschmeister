import { useId, useState } from 'react';
import { Check } from 'lucide-react';
import { practiceForLesson } from '../../data/dashboardPractice.js';
import { practiceForLessonDe } from '../../data/dashboardPracticeDe.js';
import useUiText from '../../hooks/useUiText.js';
import Button from '../ui/Button.jsx';

export default function QuickPractice({ level, lessonNr, review = false, onAttempt }) {
  const { lang, say } = useUiText();
  const practice = (lang === 'de' ? practiceForLessonDe : practiceForLesson)(level, lessonNr);
  if (!practice) return null;
  return <Question key={`${level}:${lessonNr}:${practice.answer}`} practice={practice} review={review} say={say} onAttempt={onAttempt} />;
}

function Question({ practice, review, say, onAttempt }) {
  const { prompt, sentence, choices, answer, hint, explanation, choiceLang } = practice;
  const [choice, setChoice] = useState(null);
  const solved = choice === answer;
  const heading = useId();
  const question = useId();

  function answerQuestion(option) {
    if (solved) return;
    setChoice(option);
    if (choice === null) onAttempt?.();
  }

  return (
    <section aria-labelledby={heading} className="min-w-0">
      <h2 id={heading} className="font-display text-2xl font-semibold tracking-tight text-siegel-deep sm:text-[1.625rem]">
        {review ? say('A quick review', 'Kurze Wiederholung') : say('Try one now', 'Gleich eine Aufgabe')}
      </h2>
      <div className="mt-4 border-t border-rule pt-4">
        <div id={question}>
          <p className="text-base text-graphite">{prompt}</p>
          <p lang="de" className="mt-2 break-words font-display text-2xl font-medium leading-snug text-siegel-deep">
            {sentence}
          </p>
        </div>
        <div role="group" aria-labelledby={question} className="mt-4 flex flex-wrap gap-2.5">
          {choices.map((option) => (
            <Button
              key={option}
              variant="secondary"
              lang={choiceLang}
              aria-disabled={solved}
              onClick={() => answerQuestion(option)}
              className={`!border-siegel !text-siegel-deep ${solved && option === answer ? '!bg-siegel-wash' : ''}`}
            >
              {solved && option === answer && <Check aria-hidden="true" className="h-4 w-4" />}
              {option}
            </Button>
          ))}
        </div>
        <p role="status" aria-atomic="true" className="mt-3 text-base leading-relaxed text-graphite">
          {choice !== null && (
            <>
              <span className="font-bold text-siegel-deep">{solved ? say('Correct.', 'Richtig.') : say('Try again.', 'Noch einmal.')}</span>{' '}
              {solved ? explanation : hint}
            </>
          )}
        </p>
      </div>
    </section>
  );
}
