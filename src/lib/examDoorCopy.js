// The words of the lock on an exam route (LockedContentOverlay): the thing the
// visitor chose, what opens it, and one line on what each product holds. Every
// figure comes from pricing.js or the curriculum handed in;
// nothing here promises a result.
import { courseForLevel, eur, deEur } from '../data/pricing.js';
import { COURSE_CONTENTS } from '../data/courseContents.js';
import { PLAN_DAYS } from './examDoor.js';
import { sayIn } from './uiLanguage.js';

const code = (level) => String(level || '').toUpperCase();

/** The heading: what was chosen, with the exam's name. */
export function doorTitle(door, lang) {
  const say = sayIn(lang);
  if (door.kind === 'plan') return say(`Your exam plan: ${door.exam}`, `Ihr Prüfungsplan: ${door.exam}`, `خطة التحضير لامتحان ${door.exam}`);
  if (door.kind === 'mock') return say(`Practice test: ${door.exam}`, `Übungstest: ${door.exam}`, `اختبار تدريبي: ${door.exam}`);
  return say(`Final test of the ${code(door.level)} course`, `Abschlusstest zum Kurs ${code(door.level)}`, `الاختبار النهائي لدورة ${code(door.level)}`);
}

/** Two sentences: what it is, and what opens it. */
export function doorLead(door, level, lang) {
  const say = sayIn(lang);
  const c = code(level);
  if (door.kind === 'courseTest') {
    return say(
      `The final test is part of the ${c} course. Buying the course opens it together with the lessons.`,
      `Der Abschlusstest gehört zum Kurs ${c}. Mit dem Kurs öffnen Sie den Test und alle Lektionen.`,
      `الاختبار النهائي جزء من دورة ${c}. بشراء الدورة يُفتح لك الاختبار مع الدروس.`,
    );
  }
  const plan = door.kind === 'plan';
  const what = plan
    ? say(`Preparation for ${door.days} days, day by day.`, `Vorbereitung für ${door.days} Tage, Tag für Tag.`, `تحضير لمدة ${door.days} يومًا، يومًا بعد يوم.`)
    : say('A short practice test in the style of the exam, written by us.', 'Ein kurzer Übungstest im Stil der Prüfung, von uns geschrieben.', 'اختبار تدريبي قصير على نمط الامتحان، من إعدادنا.');
  const opens = door.pack
    ? say('Either of these two purchases opens it.', plan ? 'Einer dieser beiden Käufe öffnet den Plan.' : 'Einer dieser beiden Käufe öffnet den Test.', 'يكفي أحد هذين الخيارين لفتحه.')
    : say(`It opens with the ${c} course.`, plan ? `Der Plan öffnet sich mit dem Kurs ${c}.` : `Der Test öffnet sich mit dem Kurs ${c}.`, plan ? `تُفتح الخطة مع دورة ${c}.` : `يُفتح الاختبار مع دورة ${c}.`);
  return `${what} ${opens}`;
}

/** The exam pack of a door: name, price, contents, and what it assumes. */
export function packCopy(door, lang) {
  const say = sayIn(lang);
  const { pack, track } = door;
  const days = PLAN_DAYS[track.key];
  const levels = track.sublevels.map(code);
  return {
    name: say(pack.name, pack.name, `باقة امتحان ${track.level}`),
    price: say(`${eur(pack.price)}, paid once`, `${deEur(pack.price)}, einmalig`, `\u2066${eur(pack.price)}\u2069، دفعة واحدة`),
    contents: say(
      `Made for this exam: the ${days}-day plan, the practice test, writing and speaking tasks, and ${pack.proDays} days of AI Practice.`,
      `Für diese Prüfung gemacht: der ${days}-Tage-Plan, der Übungstest, Schreib- und Sprechaufgaben und ${pack.proDays} Tage AI Practice.`,
      `مُعدّة لهذا الامتحان: خطة ${days} يومًا والاختبار التدريبي ومهام الكتابة والمحادثة، مع ${pack.proDays} يومًا من أدوات الذكاء الاصطناعي.`,
    ),
    fit: say(
      `For learners who already know ${levels.join(' and ')}.`,
      `Für Lernende, die ${levels.join(' und ')} schon kennen.`,
      `لمن يعرف محتوى ${levels.join(' و')} مسبقًا.`,
    ),
  };
}

/** One line on what the level course holds. `curriculum` is given for a rebuilt course. */
export function courseContentsLine(level, curriculum, lang) {
  const say = sayIn(lang);
  const c = code(level);
  const days = courseForLevel(level)?.proDays;
  const tools = days
    ? say(` With ${days} days of AI Practice.`, ` Mit ${days} Tagen AI Practice.`, ` تشمل ${days} يومًا من أدوات الذكاء الاصطناعي.`)
    : '';
  if (curriculum) {
    const lessons = curriculum.lektionen.length;
    const checks = curriculum.checkpoints.length;
    return say(
      `Teaches the level step by step: ${lessons} lessons, ${checks} checkpoints and the final test.`,
      `Schritt für Schritt durch die Stufe: ${lessons} Lektionen, ${checks} Checkpoints und der Abschlusstest.`,
      `تعلّمك المستوى خطوة بخطوة: ${lessons} درسًا و${checks} اختبارات مرحلية والاختبار النهائي.`,
    ) + tools;
  }
  if (!COURSE_CONTENTS[level]) return tools.trim();
  return say(
    `The whole ${c} course: grammar with exercises, reading, listening and vocabulary.`,
    `Der ganze Kurs ${c}: Grammatik mit Übungen, Lesen, Hören und Wortschatz.`,
    `دورة ${c} كاملة: القواعد مع التمارين والقراءة والاستماع والمفردات.`,
  ) + tools;
}
