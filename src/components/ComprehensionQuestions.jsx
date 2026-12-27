import useUiText from '../hooks/useUiText.js';
import { useState } from 'react';
import { ChevronDown, ChevronUp, HelpCircle, Eye, EyeOff, CheckCircle } from 'lucide-react';
import Card from './ui/Card.jsx';
import Chip from './ui/Chip.jsx';

// Comprehension questions on a reading lesson. Questions are reference
// material, so the panel and every question row stay FLAT (design-tokens.js
// rule 3); the one thing you can press — "show answer" — is a raised chip,
// and the revealed answer arrives as a limette (success) wash WITH a check,
// never as colour alone.
const ComprehensionQuestions = ({ questions, isOpen, setIsOpen }) => {
  const { say } = useUiText();
  const [drafts, setDrafts] = useState({});
  const [revealedAnswers, setRevealedAnswers] = useState({});
  const arabic = typeof window !== 'undefined' && window.dmReviewLanguage === 'ar';

  if (!questions || questions.length === 0) return null;

  const toggleAnswer = (index) => {
    setRevealedAnswers((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const viewedCount = Object.values(revealedAnswers).filter(Boolean).length;

  return (
    <Card className="overflow-hidden">
      {/* Header / Toggle */}
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-4 hover:bg-paper-sunk transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-clay bg-siegel-wash text-siegel flex items-center justify-center">
            <HelpCircle className="w-4 h-4" />
          </div>
          <div className="text-start">
            <h3 className="font-display text-[1.0625rem] font-semibold text-ink">
              {say('Comprehension Questions', 'Verständnisfragen', 'أسئلة الفهم')}
            </h3>
            <p className="font-data text-[0.6875rem] text-graphite">
              {questions.length} {say('questions', 'Fragen', 'أسئلة')}
              {viewedCount > 0 && (
                <span className="text-accent-limette-ink ml-1">
                  ({viewedCount}/{questions.length} {say('shown', 'angezeigt', 'معروضة')})
                </span>
              )}
            </p>
          </div>
        </div>
        {isOpen ? (
          <ChevronUp className="w-5 h-5 text-graphite" />
        ) : (
          <ChevronDown className="w-5 h-5 text-graphite" />
        )}
      </button>

      {/* Questions List */}
      {isOpen && (
        <div className="border-t border-rule px-4 py-3 space-y-3 animate-pop-in">
          {questions.map((q, index) => (
            <div
              key={index}
              className="rounded-clay border border-rule overflow-hidden"
            >
              {/* Question */}
              <div className="px-4 py-3 bg-paper-sunk">
                <div className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-pill bg-white border border-rule flex items-center justify-center font-data text-[0.6875rem] font-bold text-ink">
                    {index + 1}
                  </span>
                  <div className="flex-1">
                    <p lang="de" dir="ltr" className="font-bold text-ink">
                      {q.question_de}
                    </p>
                    {arabic && q.question_en && (
                      <details className="dm-translation">
                        <summary>عرض ترجمة السؤال</summary>
                        <p>{q.question_en}</p>
                      </details>
                    )}
                    {!arabic && q.question_en && (
                      <p className="text-sm text-graphite mt-1 italic">
                        {q.question_en}
                      </p>
                    )}
                  </div>
                  {revealedAnswers[index] && (
                    <CheckCircle className="w-4 h-4 text-accent-limette-ink flex-shrink-0 mt-1" />
                  )}
                </div>
              </div>

              {/* Answer toggle */}
              <div className="px-4 py-3">
                <label className="mb-3 block text-sm font-semibold text-graphite">
                  {say('Try an answer in German (optional, not saved)', 'Eigene Antwort auf Deutsch (freiwillig, nicht gespeichert)', 'جرّب الإجابة بالألمانية (اختياري، لا يُحفظ)')}
                  <textarea rows={2} dir="ltr" lang="de" value={drafts[index] || ''}
                    className="mt-2 block w-full rounded-xl border border-rule bg-white p-3 text-base font-normal text-ink"
                    onChange={event => setDrafts({ ...drafts, [index]: event.target.value })} />
                </label>
                <Chip tone="quiet" raised size="md" aria-expanded={!!revealedAnswers[index]} onClick={() => toggleAnswer(index)}>
                  {revealedAnswers[index] ? (
                    <>
                      <EyeOff className="w-4 h-4" />
                      {say('Hide answer', 'Antwort verbergen', 'أخفِ الإجابة')}
                    </>
                  ) : (
                    <>
                      <Eye className="w-4 h-4" />
                      {say('Compare with example', 'Mit Beispiel vergleichen', 'قارن بالإجابة النموذجية')}
                    </>
                  )}
                </Chip>

                {revealedAnswers[index] && (
                  <div className="mt-3 p-3 rounded-clay border border-accent-limette bg-accent-limette-wash animate-pop-in">
                    <p lang="de" dir="ltr" className="text-sm font-bold text-accent-limette-ink">
                      {q.answer_de}
                    </p>
                    {q.answer_en && (
                      <p className="text-xs text-accent-limette-ink/80 mt-1 italic">
                        {q.answer_en}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
};

export default ComprehensionQuestions;
