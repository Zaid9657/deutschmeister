import { useState } from 'react';
import { readingTask } from '../lib/readingTasks.js';
import useUiText from '../hooks/useUiText.js';
import { useSubscription } from '../contexts/SubscriptionContext';
import { courseDestination } from '../lib/courseLibrary.js';
import Button from './ui/Button.jsx';
import Card from './ui/Card.jsx';

function NextStep({ task, level, say, lang }) {
  const { hasFullCourse, courseSeat } = useSubscription();
  const owned = hasFullCourse(level);
  const target = level === 'a1.1' && !courseSeat && (task.lesson || task.intro)
    ? '/course/a1.1/l/' + (task.lesson || 1) : courseDestination(level, courseSeat);
  const plan = (lang === 'ar' ? '/ar' : '') + '/courses/' + level.replace('.', '-') + '/';
  const course = level.toUpperCase();
  const linkStyle = 'inline-flex min-h-11 items-center font-bold text-siegel-deep underline underline-offset-4';
  const related = task.market
    ? say('In paid lesson 4 you ask about an item and its price at a flea market.', 'In der kostenpflichtigen Lektion 4 fragen Sie auf dem Flohmarkt nach einem Gegenstand und seinem Preis.', 'في الدرس الرابع المدفوع تتدرّب على السؤال عن غرض وسعره في سوق المستعمل.')
    : task.office
      ? say('Compare two views on working from home in the first chapter.', 'Vergleichen Sie im ersten Kapitel zwei Standpunkte zum Homeoffice.', 'قارن بين وجهتَي نظر حول العمل من المنزل في الفصل الأول.')
      : task.move
        ? say('The course also covers moving. The free opening is about appointments.', 'Auch Umzüge kommen im Kurs vor. Im kostenlosen Einstieg geht es um Termine.', 'تتناول الدورة الانتقال إلى مسكن جديد أيضًا. الجزء المجاني يبدأ بالمواعيد.')
        : null;
  return (
    <div className="mt-4 border-t border-rule pt-3">
      {related && <p className="text-sm leading-relaxed">{related}</p>}
      <div className="flex flex-col items-start gap-1">
        {task.listening && (
          <a className={linkStyle} href={`/listening/a1.1/${task.listening}`}>
            {task.listening === 2
              ? say('Listen at the café for free', 'Kostenlose Hörübung im Café', 'استمع مجانًا إلى حوار المقهى')
              : say('Listen at the station for free', 'Kostenlose Hörübung am Bahnhof', 'استمع مجانًا إلى حوار المحطة')}
          </a>
        )}
        {owned && (
          <a className={linkStyle} data-resource-course="reading" href={target}>
            {say(`Continue in your ${course} course`, `Im Kurs ${course} weiterlernen`, `تابع في دورتك ${course}`)}
          </a>
        )}
        {!owned && level === 'a1.1' && (
          <a className={linkStyle} data-resource-course="reading" href="/course/a1.1/l/1">
            {say('Try lesson 1 free — introduce yourself without an account', 'Sich vorstellen in Lektion 1 · kostenlos ohne Konto', 'جرّب درس التعارف الأول مجانًا دون حساب')}
          </a>
        )}
        {!owned && !level.startsWith('a1.') && (
          <a className={linkStyle} data-resource-course="reading" href={'/course/first?level=' + level}>
            {say(`Try the first part of ${course} free without an account`, `${course} kostenlos und ohne Konto beginnen`, `جرّب الجزء الأول من ${course} مجانًا دون حساب`)}
          </a>
        )}
        {!owned && !task.intro && (
          <a className={linkStyle} data-resource-course="reading" href={plan}>
            {task.lesson
              ? say(`See paid lesson ${task.lesson} in the ${course} plan`, `Kostenpflichtige Lektion ${task.lesson} im Kursplan ${course} ansehen`, `اطّلع على الدرس المدفوع رقم ${task.lesson} في خطة ${course}`)
              : say(`Explore the ${course} course plan`, `Kursplan ${course} ansehen`, `تصفّح خطة دورة ${course}`)}
          </a>
        )}
      </div>
    </div>
  );
}

// This component is keyed by lesson and visitor. Drafts never leave React.
// The initial choice is the only automatically assessed transfer attempt.
// Looking at a model answer is a comparison, never a certification.
export default function ReadingPractice({ lesson, onFirstChoice }) {
  const { say, lang } = useUiText();
  const task = readingTask(lesson, say);
  const [choice, setChoice] = useState(null);
  const [draft, setDraft] = useState('');
  const [compare, setCompare] = useState(false);
  const solved = task.choices && choice === task.answer;
  const needsHint = choice !== null && !solved;
  function choose(index) {
    if (choice === null) onFirstChoice(index === task.answer);
    if (!solved) setChoice(index);
  }

  return (
    <Card as="section" aria-labelledby="reading-practice-title" className="p-4 sm:p-6">
      <h2 id="reading-practice-title" className="font-display text-xl font-bold text-ink">
        {say('Use what you read', 'Das Gelesene anwenden', 'طبّق ما قرأته')}
      </h2>
      {task.choices && (
        <fieldset className="mt-3 min-w-0">
          <legend className="font-semibold leading-relaxed">{task.prompt}</legend>
          <div className="mt-3 flex flex-wrap gap-2" dir="ltr">
            {task.choices.map((option, index) => (
              <Button key={index} size="sm" lang="de" variant={choice === index ? 'primary' : 'secondary'}
                className="max-w-full text-start" aria-pressed={choice === index}
                aria-disabled={solved} onClick={() => choose(index)}>
                {option}
              </Button>
            ))}
          </div>
          <div role="status" aria-live="polite">
            {needsHint && (
              <div className="mt-3 rounded-xl bg-paper-sunk p-3 leading-relaxed">
                {task.market && (
                  <p dir="ltr" lang="de" className="mb-1">
                    Ein Kilo kostet nur <mark className="bg-siegel-wash font-bold text-siegel-deep">zwei Euro</mark>.
                  </p>
                )}
                <p>{choice === 2 && task.over ? task.over : task.hint}</p>
                <p className="mt-1 text-sm font-bold">{say('Try another answer.', 'Versuchen Sie eine andere Antwort.', 'جرّب جوابًا آخر.')}</p>
              </div>
            )}
            {solved && (
              <p className="mt-3 font-semibold text-siegel-deep">
                {task.market ? say('Exactly. Two kilos cost four euros.', 'Genau. Zwei Kilo kosten vier Euro.', 'صحيح، ثمن كيلوغرامين أربعة يوروهات.')
                  : say('That fits. Now try your own sentence.', 'Das passt. Jetzt ist Ihr eigener Satz dran.', 'هذا مناسب. جرّب الآن التعبير بكلماتك.')}
              </p>
            )}
          </div>
        </fieldset>
      )}
      {(!task.choices || solved) && (
        <div className="mt-4">
          <label className="block leading-relaxed">
            {task.task}
            <span className="my-1 block text-sm text-graphite">
              {say('Write in German or say it aloud. Optional, ungraded and not saved.',
                'Schreiben Sie auf Deutsch oder sprechen Sie laut. Freiwillig, ohne Bewertung und Speicherung.',
                'اكتب بالألمانية أو قل الجواب بصوتك. التدريب اختياري، بلا تقييم أو حفظ.')}
            </span>
            <textarea rows={3} dir="ltr" lang="de" autoComplete="off" spellCheck={false} value={draft}
              onChange={event => setDraft(event.target.value)}
              className="mt-2 block w-full rounded-xl border border-rule bg-white p-3 text-base text-ink" />
          </label>
          <Button size="sm" variant="secondary" className="mt-3" aria-expanded={compare} onClick={() => setCompare(!compare)}>
            {compare ? say('Hide example', 'Beispiel ausblenden', 'أخفِ المثال') : say('Compare with an example', 'Mit einem Beispiel vergleichen', 'قارن إجابتك بمثال')}
          </Button>
          {compare && (
            <p dir="ltr" lang="de" className="mt-3 rounded-xl bg-siegel-wash p-3 leading-relaxed text-siegel-deep">
              {task.model}
            </p>
          )}
          {(compare || solved) && <NextStep task={task} level={lesson.level} lang={lang} say={say} />}
        </div>
      )}
      {task.market && (
        <a href={lang === 'ar' ? '/ar/library/market/' : '/library/market/'}
          className="mt-4 flex min-h-11 items-center justify-center rounded-xl bg-siegel-wash px-4 py-2 text-center font-bold text-siegel-deep">
          {say('Practise for free at the market — listen and ask for milk', 'Kostenlos auf dem Markt üben und nach Milch fragen', 'تدرّب مجانًا في السوق، استمع واسأل عن الحليب')}
        </a>
      )}
    </Card>
  );
}
