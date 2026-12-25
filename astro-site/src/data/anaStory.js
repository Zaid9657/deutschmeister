// "Follow Ana": the A1.1 course told as twelve stops, from her suitcase at the hostel reception to
// her birthday party. Rendered by components/story/AnaHero.astro and AnaLine.astro.
//
// NOTHING HERE IS INVENTED. Every German sentence is a line of that Lektion's own dialogue and every
// picture is that Lektion's own scene (src/data/curricula/a11.js, a11.art.js): the page shows what
// the course contains. tests/ana-story.test.mjs fails when a line leaves the dialogue, when a
// picture is missing or when the number of Lektionen changes.
//
// `en` says what happens in the scene; it promises no result.
export const ANA_STOPS = [
  { nr: 1, who: 'Ana', line: 'Guten Tag. Ich heiße Ana Chakiri.', en: 'Ana arrives in Bremen and says her name.', place: 'Reception', ar: 'تصل آنا إلى بريمن وتقول اسمها.', placeAr: 'الاستقبال' },
  { nr: 2, who: 'Ana', line: 'Ich komme aus Marokko und wohne in Bremen.', en: 'She registers at the public office.', place: 'Public office', ar: 'تسجّل بياناتها في مكتب خدمات المواطنين.', placeAr: 'الدائرة الحكومية' },
  { nr: 3, who: 'Ana', line: 'Sie sprechen Arabisch und Deutsch.', en: 'She shows Lena a photo of her parents.', place: 'Language school', ar: 'تُري لينا صورة والديها.', placeAr: 'مدرسة اللغة' },
  { nr: 4, who: 'Tim', line: 'Ich kaufe den Stuhl und die Lampe.', en: 'Tim furnishes his room at the flea market.', place: 'Flea market', ar: 'يشتري تيم أثاث غرفته من السوق.', placeAr: 'سوق الأغراض المستعملة' },
  { nr: 5, who: 'Lena', line: 'Tim, wo ist das Wörterbuch?', en: 'Lena and Tim unpack before class.', place: 'Classroom', ar: 'تُخرج لينا وتيم أغراضهما قبل الدرس.', placeAr: 'الصف' },
  { nr: 6, who: 'Ana', line: 'Ich brauche einen Computer und ein Telefon.', en: 'Ana has her first day at the office.', place: 'Office', ar: 'يوم آنا الأول في العمل.', placeAr: 'المكتب' },
  { nr: 7, who: 'Tim', line: 'Ich höre gern Musik.', en: 'Tim and Lena talk about their hobbies.', place: 'After class', ar: 'يتحدّث تيم ولينا عن هواياتهما.', placeAr: 'بعد الدرس' },
  { nr: 8, who: 'Ana', line: 'Und wann ist dein Termin?', en: 'Ana and Lena look for a time to meet.', place: 'Common room', ar: 'تبحث آنا ولينا عن موعد للقاء.', placeAr: 'غرفة الجلوس المشتركة' },
  { nr: 9, who: 'Ana', line: 'Ich möchte einen Kaffee, bitte.', en: 'Ana orders coffee and cake.', place: 'Café', ar: 'تطلب آنا قهوة وكعكًا.', placeAr: 'المقهى' },
  { nr: 10, who: 'Ana', line: 'Hat der Zug Verspätung?', en: 'She asks about her train.', place: 'Station', ar: 'تسأل آنا عن قطارها.', placeAr: 'محطة القطار' },
  { nr: 11, who: 'Tim', line: 'Heute lerne ich Deutsch.', en: 'Tim tells Lena about his day.', place: 'Before class', ar: 'يحكي تيم للينا عن يومه.', placeAr: 'قبل الدرس' },
  { nr: 12, who: 'Ana', line: 'Wir feiern am Freitag.', en: 'Ana invites everyone to her birthday.', place: 'At home', ar: 'تدعو آنا الجميع إلى عيد ميلادها.', placeAr: 'في البيت' },
];

/** The words around the line, per page language. The Arabic is hand-written for /ar/ and still needs a native reader. */
export const ANA_TEXT = {
  en: {
    title: ['Follow Ana from her', 'first day in Bremen'],
    lead: 'Ana is the otter with the red bag. She arrives with a suitcase and one sentence. Twelve lessons later she invites everyone to her birthday. You learn what she says, scene by scene.',
    scenes: 'The twelve scenes; scroll sideways', previous: 'Previous scene', next: 'Next scene',
    start: 'Start here, free', arrow: '→',
    offer: 'All twelve lessons are the A1.1 course.', offerMore: 'The first is free. Pay once for the rest and keep it:',
    course: 'See the A1.1 course',
  },
  ar: {
    title: ['رافق آنا منذ', 'يومها الأول في بريمن'],
    lead: 'آنا هي القُضاعة ذات الحقيبة الحمراء. تصل ومعها حقيبة سفر وجملة واحدة. وبعد اثني عشر درسًا تدعو الجميع إلى عيد ميلادها. تتعلّم ما تقوله، مشهدًا بعد مشهد.',
    scenes: 'المشاهد الاثنا عشر، مرّر جانبيًا', previous: 'المشهد السابق', next: 'المشهد التالي',
    start: 'ابدأ من هنا مجانًا', arrow: '←',
    offer: 'الدروس الاثنا عشر هي دورة A1.1.', offerMore: 'الدرس الأول مجاني. تدفع مرة واحدة مقابل البقية وتبقى لك:',
    course: 'اطّلع على دورة A1.1',
  },
};

/** Which file shows a stop, in the three widths the course already ships. */
export function sceneSources(src) {
  const base = src.replace(/-1168\.webp$/, '');
  return { small: `${base}-640.webp`, srcset: `${base}-640.webp 640w, ${base}-800.webp 800w, ${base}-1168.webp 1168w` };
}
