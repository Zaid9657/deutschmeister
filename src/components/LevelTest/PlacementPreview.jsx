import { useState } from 'react';
import { PLACEMENT_PREVIEW as sample } from '../../data/placementPreview.js';

// One question to try before the test. The options are buttons: a tap answers it and explains the answer. Nothing
// is kept or scored, and the test never draws this question (data/placementPreview.js).
const look = (state) => 'min-h-11 rounded-lg border px-3.5 py-2 text-start font-bold transition-colors duration-feedback ' + ({
  open: 'border-rule bg-paper text-ink hover:border-siegel',
  right: 'border-siegel bg-siegel-wash text-siegel-deep',
  wrong: 'border-graphite bg-white text-ink',
  rest: 'border-rule bg-white text-graphite',
}[state]);

export default function PlacementPreview() {
  const [picked, setPicked] = useState(null);
  const stateOf = (option) => (picked === null ? 'open' : option === sample.answer ? 'right' : option === picked ? 'wrong' : 'rest');
  return (
    <aside className="mt-7 rounded-xl border border-rule bg-white p-5" aria-label="Placement question demonstration" data-placement-preview>
      <h2 className="text-[0.9375rem] font-extrabold text-siegel-deep">Try one question</h2>
      <p className="mt-2 font-display text-2xl" lang="de" dir="ltr">{sample.question}</p>
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Example options" dir="ltr">
        {sample.options.map((option) => (
          <button key={option} type="button" lang="de" aria-pressed={picked === option} className={look(stateOf(option))} onClick={() => setPicked(option)}>{option}</button>
        ))}
      </div>
      <div className="mt-4 border-t border-rule pt-3 text-[0.9375rem] leading-relaxed text-graphite" role="status">
        {picked === null ? <p>Tap an answer.</p> : (
          <>
            <p className="font-bold text-ink">{picked === sample.answer ? 'That is right.' : 'Not quite. The right answer is:'}{' '}{picked !== sample.answer && <strong lang="de" dir="ltr">{sample.answer}</strong>}</p>
            <p className="mt-1">{sample.explanation}</p>
          </>
        )}
      </div>
      <p className="mt-3 text-[0.8125rem] leading-relaxed text-graphite">This one does not count. Your test draws its own questions. The suggested level is a starting point for practice, not a certificate.</p>
    </aside>
  );
}
