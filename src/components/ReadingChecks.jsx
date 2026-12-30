import { useEffect, useRef, useState } from 'react';
import useUiText from '../hooks/useUiText.js';
import { useTranslation } from 'react-i18next';
import { CheckCircle, XCircle, ListChecks } from 'lucide-react';
import Card from './ui/Card.jsx';
import Chip from './ui/Chip.jsx';
import { adPair, checkSummary, evidenceFor, matchingAds } from '../lib/readingPractice.js';

/**
 * Auto-checkable comprehension items on a reading lesson: Richtig/Falsch
 * statements (`type: 'rf'`) and exam-style "which ad/sign fits" choices
 * (`type: 'choice'`, options like ['a', 'b']). Rendered above the open
 * ComprehensionQuestions, since these are the ones a learner can actually
 * self-grade.
 *
 * Each item is answered by pressing a raised Chip — design-tokens.js rule 3:
 * a pressable surface is raised, and once answered it goes flat. The verdict
 * lands as a wash AND a word (limette "Richtig!" / himbeer "Leider falsch"),
 * never colour alone (docs/design/playbook.md). An answer, once given, is
 * locked — this is a check, not a multiple-attempt quiz.
 */
const ReadingChecks = ({ checks, paragraphs = [], onAllAnswered }) => {
  const { i18n } = useTranslation();
  const { say } = useUiText();
  const arabic = typeof window !== 'undefined' && window.dmReviewLanguage === 'ar';
  const isGerman = i18n.language === 'de';
  const [answers, setAnswers] = useState({});
  const firedRef = useRef(false);

  const total = checks?.length || 0;
  const answeredCount = Object.keys(answers).length;
  const correctCount = (checks || []).filter((c, i) => answers[i] === c.answer).length;
  const allAnswered = total > 0 && answeredCount >= total;

  useEffect(() => {
    if (allAnswered && !firedRef.current) {
      firedRef.current = true;
      onAllAnswered?.(checkSummary(checks, answers));
    }
  }, [allAnswered, onAllAnswered, checks, answers]);

  if (!checks || checks.length === 0) return null;

  // The heading names the answer format. A lesson whose checks are ALL
  // exam-style choices (the Goethe A2 "Lesen Teil 1/3" format lessons carry
  // five a/b/c items and no Richtig/Falsch at all) must not be headed
  // "Richtig oder falsch?"; a mixed lesson keeps the Richtig/Falsch heading
  // because that is the majority item.
  // The heading spells out the option set: a Lesen-Teil-1/2/3 lesson offers
  // a, b, c; the Lesen-Teil-4 (Anzeigen zuordnen) lesson offers a–f plus x.
  const allChoice = checks.every((c) => c.type === 'choice');
  const optionKeys = allChoice ? (checks[0].options || []) : [];
  const spell = (keys, orWord) =>
    keys.length > 1 ? `${keys.slice(0, -1).join(', ')} ${orWord} ${keys[keys.length - 1]}` : keys.join('');
  const abc = optionKeys.length === 3 && optionKeys.join('') === 'abc';
  const heading = allChoice
    ? (abc
      ? (isGerman ? 'Wähle a, b oder c' : 'Choose a, b or c')
      : (isGerman ? `Wähle ${spell(optionKeys, 'oder')}` : `Choose ${spell(optionKeys, 'or')}`))
    : (isGerman ? 'Richtig oder falsch?' : 'True or false?');

  const selectAnswer = (index, value) => {
    // An answer is locked once given — pressing a different chip after the
    // fact would let a learner "try again until right".
    setAnswers((prev) => (prev[index] != null ? prev : { ...prev, [index]: value }));
  };

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center gap-3 border-b border-rule bg-paper-sunk px-6 py-4">
        <div className="w-9 h-9 rounded-clay bg-siegel-wash text-siegel flex items-center justify-center flex-shrink-0">
          <ListChecks className="w-4 h-4" />
        </div>
        <div>
          <h3 className="font-display text-[1.0625rem] font-semibold text-ink">
            {arabic ? allChoice ? 'اختر الإجابة الصحيحة' : 'صح أم خطأ؟' : heading}
          </h3>
          <p className="font-data text-[0.6875rem] text-graphite">
            {allAnswered
              ? arabic ? `${correctCount} من ${total} صحيحة` : `${correctCount} ${isGerman ? 'von' : 'of'} ${total} ${isGerman ? 'richtig' : 'correct'}`
              : arabic ? `أجبت عن ${answeredCount} من ${total}` : `${answeredCount}/${total} ${isGerman ? 'beantwortet' : 'answered'}`}
          </p>
        </div>
      </div>

      <div className="px-4 pt-4">
        <progress aria-label={say('Questions answered', 'Beantwortete Fragen', 'أسئلة أجبت عنها')}
          value={answeredCount} max={total} className="block h-1.5 w-full accent-siegel" />
      </div>
      <div className="px-4 py-3 space-y-3">
        {checks.map((check, index) => {
          const selected = answers[index];
          const isAnswered = selected != null;
          const isCorrect = isAnswered && selected === check.answer;
          const options = check.type === 'choice' ? check.options : ['richtig', 'falsch'];
          const ads = adPair(paragraphs, check);
          const adverts = matchingAds(paragraphs, check);
          const evidence = isAnswered && !isCorrect ? evidenceFor(paragraphs, check, ads, adverts) : null;
          const label = (opt) => {
            if (check.type === 'choice') return opt;
            return opt === 'richtig' ? say('True', 'Richtig', 'صح') : say('False', 'Falsch', 'خطأ');
          };

          return (
            <div key={index} id={`reading-check-${index}`} tabIndex={-1}
              className="scroll-mt-24 rounded-clay border border-rule overflow-hidden">
              {/* Statement */}
              <div className="px-4 py-3 bg-paper-sunk">
                <div className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-pill bg-white border border-rule flex items-center justify-center font-data text-[0.6875rem] font-bold text-ink">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1 break-words">
                    <p lang="de" dir="ltr" className="font-bold text-ink">{check.statement_de}</p>
                    {check.statement_en && (
                      <details className="dm-translation">
                        <summary className="cursor-pointer py-2 text-sm text-siegel-deep">
                          {say('Show question translation', 'Englische Übersetzung anzeigen', 'عرض ترجمة السؤال')}
                        </summary>
                        <p>{check.statement_en}</p>
                      </details>
                    )}
                  </div>
                  {isAnswered && (
                    isCorrect ? (
                      <CheckCircle className="w-4 h-4 text-accent-limette-ink flex-shrink-0 mt-1" />
                    ) : (
                      <XCircle className="w-4 h-4 text-accent-himbeer-ink flex-shrink-0 mt-1" />
                    )
                  )}
                </div>
              </div>

              {/* Answer chips */}
              <div className="px-4 py-3">
                {adverts && (
                  <details className="mb-3 rounded-xl bg-paper-sunk p-3 text-sm">
                    <summary className="cursor-pointer font-bold text-siegel-deep">
                      {say('Compare the adverts here', 'Hier die Anzeigen vergleichen', 'قارن الإعلانات هنا')}
                    </summary>
                    <div className="mt-2 space-y-3 break-words leading-relaxed" dir="ltr" lang="de">
                      {adverts.map(ad => <p key={ad.key}>{ad.quote}</p>)}
                    </div>
                  </details>
                )}
                {ads && (
                  <div dir="ltr" lang="de" className="mb-3 space-y-2 break-words text-start text-sm leading-relaxed">
                    <p className="font-semibold">{ads.situation}</p>
                    {check.options.map(opt => (
                      <p key={opt} className={`rounded-lg border p-2.5 ${isAnswered && opt === check.answer
                        ? 'border-siegel bg-siegel-wash text-siegel-deep' : 'border-rule'}`}>
                        {ads[opt]}
                      </p>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  {options.map((opt) => {
                    const isThisSelected = selected === opt;
                    let tone = 'quiet';
                    if (isAnswered && opt === check.answer) tone = 'limette';
                    else if (isAnswered && isThisSelected) tone = 'himbeer';
                    return (
                      <Chip
                        key={opt}
                        tone={tone}
                        raised={!isAnswered}
                        size="md"
                        onClick={isAnswered ? undefined : () => selectAnswer(index, opt)}
                        className="min-h-11 justify-center min-w-12"
                      >
                        {label(opt)}
                      </Chip>
                    );
                  })}
                </div>

                {/* Verdict — wash AND a word, never colour alone */}
                {isAnswered && (
                  <div
                    role="status"
                    className={`mt-3 p-3 rounded-clay border animate-pop-in ${
                      isCorrect
                        ? 'border-accent-limette bg-accent-limette-wash'
                        : 'border-accent-himbeer bg-accent-himbeer-wash'
                    }`}
                  >
                    <p className={`text-sm font-bold ${isCorrect ? 'text-accent-limette-ink' : 'text-accent-himbeer-ink'}`}>
                      {isCorrect ? say('Correct!', 'Richtig!', 'إجابة صحيحة') : say('Correct answer', 'Richtige Antwort', 'الإجابة الصحيحة') + ' · ' + label(check.answer)}
                    </p>
                    {check.explanation_de && (
                      <p dir="auto" className="mt-1 text-sm text-ink">
                        {check.explanation_de}
                      </p>
                    )}
                    {evidence && !ads && (
                      <div className="mt-3 rounded-lg bg-white p-3 text-sm text-ink">
                        <p className="mb-1 font-bold">{say('Evidence in the text', 'Beleg im Text', 'الدليل من النص')}</p>
                        <p lang="de" dir="ltr" className="leading-relaxed">
                          {evidence.quote.slice(0, evidence.quote.indexOf(evidence.focus))}
                          <mark className="bg-siegel-wash font-bold text-siegel-deep">{evidence.focus}</mark>
                          {evidence.quote.slice(evidence.quote.indexOf(evidence.focus) + evidence.focus.length)}
                        </p>
                      </div>
                    )}
                    {!isCorrect && (
                      <a href={evidence ? `#reading-paragraph-${evidence.paragraph}` : '#reading-text'}
                        className="mt-2 inline-block text-sm font-bold text-siegel-deep underline">
                        {say('Read the passage again', 'Text noch einmal lesen', 'ارجع إلى النص')}
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
};

export default ReadingChecks;
