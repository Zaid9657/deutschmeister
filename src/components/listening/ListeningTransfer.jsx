import { useState } from 'react';
import { useSubscription } from '../../contexts/SubscriptionContext';
import useUiText from '../../hooks/useUiText.js';
import { normalizeAnswer } from '../../utils/answerMatch.js';
import Button from '../ui/Button.jsx';

// A constrained production task with a specified pattern. Do not mark other
// valid formulations as wrong or award test credit for copied examples.
const missions = {
  1: {
    prompt: ['Ask the price of the milk. Use kosten and Milch with its article.',
      'Fragen Sie mit kosten nach dem Preis der Milch. Verwenden Sie Milch mit Artikel.',
      'اسأل عن سعر الحليب باستخدام الفعل kosten وكلمة Milch مع أداة التعريف.'],
    hint: ['Use kostet before die Milch.', 'Setzen Sie kostet vor die Milch.', 'ضع kostet قبل die Milch.'],
    answers: ['Was kostet die Milch?', 'Wie viel kostet die Milch?'],
    lesson: 4, skill: ['Ask prices and say what you want to buy', 'Nach Preisen fragen und einkaufen', 'اسأل عن الأسعار وحدّد ما تريد شراءه'],
  },
  2: {
    prompt: ['Order a tea without sugar. Start with Einen Tee and include bitte.',
      'Bestellen Sie einen Tee ohne Zucker. Beginnen Sie mit Einen Tee und verwenden Sie bitte.',
      'اطلب شايًا بلا سكر. ابدأ بـ Einen Tee واستخدم bitte.'],
    hint: ['Use ohne before Zucker.', 'Setzen Sie ohne vor Zucker.', 'استخدم ohne قبل Zucker.'],
    answers: ['Einen Tee ohne Zucker, bitte.', 'Einen Tee, bitte, ohne Zucker.'],
    lesson: 9, skill: ['Place an order in a café', 'Im Café bestellen', 'اطلب مشروبك في المقهى'],
  },
  3: {
    prompt: ['Ask when the train leaves, then ask which platform. Use Wann and Von welchem Gleis.',
      'Fragen Sie mit Wann nach der Abfahrt des Zuges. Fragen Sie dann mit Von welchem Gleis nach dem Gleis.',
      'اسأل متى ينطلق القطار، ثم اسأل من أي رصيف. ابدأ السؤالين بـ Wann وVon welchem Gleis.'],
    hint: ['Use fährt … ab. Your second question can be short.', 'Nutzen Sie fährt … ab. Die zweite Frage darf kurz sein.', 'استخدم fährt … ab. يمكن اختصار السؤال الثاني.'],
    answers: ['Wann fährt der Zug ab? Von welchem Gleis?', 'Wann fährt der Zug? Von welchem Gleis?',
      'Wann fährt der Zug ab? Von welchem Gleis fährt er ab?', 'Wann fährt der Zug ab? Von welchem Gleis fährt der Zug ab?'],
    lesson: 10, skill: ['Plan a journey and ask about tickets', 'Eine Reise planen und nach Fahrkarten fragen', 'خطّط لرحلة واسأل عن التذاكر'],
  },
  4: {
    prompt: ['Ask for an appointment. Use Ich möchte and einen Termin.',
      'Bitten Sie um einen Termin mit Ich möchte und einen Termin.',
      'اطلب موعدًا باستخدام Ich möchte وeinen Termin.'],
    hint: ['Put machen at the end.', 'Setzen Sie machen ans Ende.', 'ضع machen في آخر الجملة.'],
    answers: ['Ich möchte einen Termin machen.', 'Ich möchte bitte einen Termin machen.', 'Ich möchte einen Termin.', 'Ich möchte einen Termin vereinbaren.'],
    lesson: 8, skill: ['Arrange a time to meet', 'Eine Uhrzeit vereinbaren', 'اتفق على موعد ووقت اللقاء'],
  },
  5: {
    prompt: ['Ask for a call back. Begin with Können Sie and use mich.',
      'Bitten Sie um einen Rückruf. Beginnen Sie mit Können Sie und verwenden Sie mich.',
      'اطلب من المخاطَب أن يعاود الاتصال بك. ابدأ بـ Können Sie واستخدم mich.'],
    hint: ['Put zurückrufen at the end.', 'Setzen Sie zurückrufen ans Ende.', 'ضع zurückrufen في آخر السؤال.'],
    answers: ['Können Sie mich zurückrufen?', 'Können Sie mich bitte zurückrufen?', 'Können Sie bitte mich zurückrufen?'],
    lesson: 6, skill: ['Practise phone conversations at work', 'Im Büro telefonieren', 'تدرّب على المكالمات في العمل'],
  },
  6: {
    prompt: ['At reception, say you have a reservation. Start with Ich habe.',
      'Sagen Sie an der Rezeption, dass Sie eine Reservierung haben. Beginnen Sie mit Ich habe.',
      'أخبر موظف الاستقبال أن لديك حجزًا. ابدأ بـ Ich habe.'],
    hint: ['Use eine before Reservierung.', 'Setzen Sie eine vor Reservierung.', 'استخدم eine قبل Reservierung.'],
    answers: ['Ich habe eine Reservierung.', 'Ich habe ein Zimmer reserviert.'],
    lesson: 1, skill: ['Introduce yourself at reception', 'Sich am Empfang vorstellen', 'عرّف بنفسك عند الاستقبال'],
  },
};

const plain = text => normalizeAnswer(text.replace(/[.?!,،؟]+/gu, ' '));

export default function ListeningTransfer({ exercise, onFirstChoice }) {
  const { say, lang } = useUiText();
  const { hasFullCourse } = useSubscription();
  const [text, setText] = useState('');
  const [result, setResult] = useState('');
  const [helped, setHelped] = useState(false);
  const task = missions[exercise];
  if (!task) return null;
  const solved = result === 'match';
  const owned = hasFullCourse('a1.1');
  const first = task.lesson === 1;
  const prefix = lang === 'ar' ? '/ar' : '';
  const submit = event => {
    event.preventDefault();
    if (!text.trim() || solved) return;
    const matches = task.answers.some(a => plain(a) === plain(text));
    if (!helped) onFirstChoice?.(matches);
    if (matches) {
      setResult('match');
    } else {
      setResult(helped ? 'example' : 'hint');
      setHelped(true);
    }
  };

  return (
    <section className="space-y-3 rounded-clay border border-rule bg-siegel-wash p-4 sm:p-6" data-listening-transfer="">
      <h3 className="text-xl font-extrabold">{say('Your turn', 'Jetzt sind Sie dran', 'دورك الآن')}</h3>
      <form className="space-y-3" onSubmit={submit}>
        <label className="block font-bold" htmlFor="listening-response">{say(...task.prompt)}</label>
        <input id="listening-response" lang="de" dir="ltr" value={text} autoComplete="off"
          className="min-h-12 w-full rounded-xl border border-rule bg-white px-3 text-base text-ink"
          disabled={solved} onChange={event => { setText(event.target.value); setResult(''); }} />
        <div role="status" className="text-sm leading-relaxed">
          {solved ? (
            <p className="font-bold">{helped
              ? say('The pattern fits. Try again later without the hint.', 'Das Muster passt. Versuchen Sie es später ohne Hilfe.', 'الصيغة مناسبة. جرّبها لاحقًا بدون تلميح.')
              : say('Your sentence fits the situation.', 'Ihre Antwort passt zur Situation.', 'إجابتك مناسبة للموقف.')}</p>
          ) : helped && <p>{say(...task.hint)}</p>}
          {result === 'example' && <p>{say('One possible answer', 'Eine mögliche Antwort', 'إجابة ممكنة')} · <bdi lang="de" dir="ltr">{task.answers[0]}</bdi></p>}
        </div>
        {!solved && <Button type="submit" disabled={!text.trim()}>{say('Check the pattern', 'Satzmuster prüfen', 'تحقّق من الصياغة')}</Button>}
      </form>
      {solved && (
        <div className="space-y-2 border-t border-rule pt-3">
          <p className="font-bold"><bdi dir="ltr">A1.1</bdi> · {say('Lesson', 'Lektion', 'الدرس')} {task.lesson} · {say(...task.skill)}</p>
          {owned ? (
            <Button to={'/course/a1.1/l/' + task.lesson} data-resource-course="listening">
              {say('Open lesson', 'Lektion öffnen', 'افتح الدرس')}
            </Button>
          ) : first ? (
            <Button to="/course/a1.1/l/1" data-resource-course="listening">
              {say('Try lesson 1 free — no account', 'Lektion 1 kostenlos ohne Konto', 'جرّب الدرس الأول مجانًا دون حساب')}
            </Button>
          ) : (
            <>
              <p>{say('This lesson is in the paid course. Try the first lesson free.', 'Diese Lektion gehört zum kostenpflichtigen Kurs. Lektion 1 ist kostenlos.', 'هذا الدرس ضمن الدورة المدفوعة. يمكنك تجربة الدرس الأول مجانًا.')}</p>
              <div className="flex flex-wrap items-center gap-3">
                <Button href={prefix + '/courses/a1-1/'} data-resource-course="listening">{say('View course plan', 'Zum Kursplan', 'شاهد خطة الدورة')}</Button>
                <Button variant="secondary" to="/course/a1.1/l/1" data-resource-course="listening">{say('Try lesson 1 free — no account', 'Lektion 1 kostenlos ohne Konto', 'جرّب الدرس الأول مجانًا دون حساب')}</Button>
              </div>
            </>
          )}
        </div>
      )}
      {Number(exercise) === 1 && <a className="inline-flex min-h-11 items-center font-bold text-siegel-deep underline" href={prefix + '/library/market/'}>
        {say('Try another free market task', 'Weitere kostenlose Marktaufgabe', 'جرّب موقفًا آخر في السوق مجانًا')}
      </a>}
    </section>
  );
}
