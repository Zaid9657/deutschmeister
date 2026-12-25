// The 30-day Goethe A2 plan in English and Arabic; see startDeutsch1.js beside
// this file for the rules. The hours come from the plan, as in the German.
import { PROGRAM_HOURS } from '../goetheA2Kurs.js';

export const WORDS = {
  title: {
    en: 'Goethe-Zertifikat A2: your 30-day exam plan',
    ar: 'امتحان Goethe-Zertifikat\u00a0A2\u00a0– خطّتك لمدّة 30 يومًا',
  },
  lead: {
    en: `About ${PROGRAM_HOURS} hours in 30 days before the Goethe-Zertifikat A2 exam. You have already finished A2.1 and A2.2. The practice test covers Lesen (reading), Hören (listening) and Schreiben (writing), but not Sprechen (speaking). You practise speaking in the speaking area or with a partner.`,
    ar: `نحو ${PROGRAM_HOURS} ساعة من التدريب في 30 يومًا قبل امتحان Goethe-Zertifikat A2. تفترض هذه الخطّة أنك أنهيت المستويين A2.1 وA2.2. يشمل الاختبار التدريبي القراءة والاستماع والكتابة فقط. أمّا التحدّث فتتدرّب عليه في قسم التحدّث أو مع شريكة أو شريك.`,
  },
  weeks: [
    {
      title: { en: 'Week 1: get to know the exam', ar: 'الأسبوع الأول – التعرّف على شكل الامتحان' },
      intro: {
        en: 'This week you go over what you learned in A2 and get to know the exam. On day 5 you take the A2.1 final test again.',
        ar: 'تراجع هذا الأسبوع ما تعلّمته في المستوى A2 وتتعرّف على شكل الامتحان. وفي اليوم الخامس تعيد الاختبار النهائي للمستوى A2.1.',
      },
    },
    {
      title: { en: 'Week 2: writing part 1 and review', ar: 'الأسبوع الثاني – الجزء الأول من الكتابة والمراجعة' },
      intro: {
        en: 'This week you practise the first writing task and go over important grammar. On day 12 you take the A2.2 final test again.',
        ar: 'تتدرّب هذا الأسبوع على مهمّة الكتابة الأولى وتراجع قواعد مهمّة. وفي اليوم الثاني عشر تعيد الاختبار النهائي للمستوى A2.2.',
      },
    },
    {
      title: { en: 'Week 3: writing part 2, listening and speaking', ar: 'الأسبوع الثالث – الجزء الثاني من الكتابة والاستماع والتحدّث' },
      intro: {
        en: 'This week you practise the second writing task and train your listening. You also do two more speaking exercises.',
        ar: 'تتدرّب هذا الأسبوع على مهمّة الكتابة الثانية وتنمّي مهارة فهم المسموع. وستنجز أيضًا تمرينين إضافيين في التحدّث.',
      },
    },
    {
      title: { en: 'Week 4: practice test week', ar: 'الأسبوع الرابع – أسبوع الاختبار التدريبي' },
      intro: {
        en: 'This week you work with the official practice papers of the Goethe-Institut. On day 26 you take your first scored practice test.',
        ar: 'تستخدم هذا الأسبوع مواد التدريب الرسمية لمعهد غوته. وفي اليوم السادس والعشرين تؤدّي أوّل اختبار تدريبي تحصل فيه على درجة.',
      },
    },
    {
      title: { en: 'Two spare days', ar: 'وقت احتياطي' },
      intro: {
        en: 'Two extra days to go over things and rest before the exam. At the end you take your second scored practice test.',
        ar: 'يومان احتياطيان للمراجعة والراحة قبل الامتحان. وفي الختام تؤدّي اختبارك التدريبي الثاني وتحصل على درجتك.',
      },
    },
  ],
  rows: {
    'Prüfungsüberblick: Ablauf und Punkte beim Goethe-Zertifikat A2': { en: 'How the Goethe-Zertifikat A2 exam works and how points are counted', ar: 'مراحل امتحان Goethe-Zertifikat A2 وتوزيع النقاط' },
    'X-Ray: Ihr erster Satz zur Aufwärmung': { en: 'Look at the grammar of one sentence, to warm up', ar: 'ابدأ بجملة واحدة للإحماء' },
    'Hören: Übung 1 — „Arbeit und Beruf“': { en: 'Exercise 1: work and jobs', ar: 'التمرين 1 – العمل والمهنة' },
    'Hören: Übung 2 — „Gesundheit und Fitness“': { en: 'Exercise 2: health and fitness', ar: 'التمرين 2 – الصحّة واللياقة' },
    'Hören: Übung 3 — „Kultur und Veranstaltungen“': { en: 'Exercise 3: culture and events', ar: 'التمرين 3 – الثقافة والفعّاليات' },
    'Hören: Übung 4 — „Bank und Finanzen“': { en: 'Exercise 4: bank and money', ar: 'التمرين 4 – المصارف والشؤون المالية' },
    'Hören: Übung 5 — „Behörden und Ämter“': { en: 'Exercise 5: public offices', ar: 'التمرين 5 – الهيئات والدوائر الحكومية' },
    'Hören: Übung 6 — „Umwelt und Nachhaltigkeit“': { en: 'Exercise 6: the environment', ar: 'التمرين 6 – البيئة والاستدامة' },
    'Sprechen Teil 1: sich vorstellen üben': { en: 'Part 1: practise introducing yourself', ar: 'الجزء الأول – تدرّب على تقديم نفسك' },
    'X-Ray: fünf Sätze zur eigenen Person': { en: 'Look at the grammar of five sentences about yourself', ar: 'حلّل خمس جمل عن نفسك' },
    'X-Ray: fünf Sätze mit mir, dir und ihm': { en: 'Look at the grammar of five sentences with mir, dir and ihm', ar: 'حلّل خمس جمل تستخدم فيها mir وdir وihm' },
    'Probe: Abschlusstest A2.1 noch einmal machen': { en: 'Take the A2.1 final test (Abschlusstest) again', ar: 'أعد الاختبار النهائي للمستوى A2.1 (Abschlusstest)' },
    'Probe: Abschlusstest A2.2 noch einmal machen': { en: 'Take the A2.2 final test (Abschlusstest) again', ar: 'أعد الاختبار النهائي للمستوى A2.2 (Abschlusstest)' },
    'Sprechen Teil 2: Wortkarten beschreiben': { en: 'Part 2: talk about word cards', ar: 'الجزء الثاني – تحدّث عن الكلمات الواردة على البطاقات' },
    'Schreiben Teil 1: SMS — Eine Einladung absagen': { en: 'Part 1, text message (SMS): say no to an invitation', ar: 'الجزء الأول، رسالة نصية قصيرة (SMS) – الاعتذار عن تلبية دعوة' },
    'X-Ray: fünf Sätze zu einer Wortkarte': { en: 'Look at the grammar of five sentences about one word card', ar: 'حلّل خمس جمل عن كلمة على بطاقة' },
    'Wortschatz-Wiederholung: fällige Karteikarten': { en: 'Go over the word cards that are due', ar: 'راجع البطاقات التي حان موعد مراجعتها' },
    'Wiederholen: Ihre A2.1-Grammatik aus Woche 1': { en: 'Your A2.1 grammar from week 1', ar: 'قواعد المستوى A2.1 التي تناولتها في الأسبوع الأول' },
    'Schreiben Teil 1: SMS — Eine Einladung absagen (Wiederholung)': { en: 'Part 1, text message (SMS): say no to an invitation, once more', ar: 'الجزء الأول، رسالة نصية قصيرة (SMS) – الاعتذار عن تلبية دعوة، مرّة أخرى' },
    'Sprechen Teil 3: einen Vorschlag machen': { en: 'Part 3: make a suggestion', ar: 'الجزء الثالث – قدّم اقتراحًا' },
    'X-Ray: fünf höfliche Vorschläge mit würde und könnte': { en: 'Look at the grammar of five polite suggestions with würde and könnte', ar: 'حلّل خمسة اقتراحات مهذّبة باستخدام würde وkönnte' },
    'Schreiben Teil 1: SMS — Einen neuen Tag vorschlagen': { en: 'Part 1, text message (SMS): suggest a new day', ar: 'الجزء الأول، رسالة نصية قصيرة (SMS) – اقتراح يوم آخر' },
    'X-Ray: fünf Sätze aus Ihrer zweiten SMS': { en: 'Look at the grammar of five sentences from your second text message', ar: 'حلّل خمس جمل من رسالتك النصية الثانية' },
    'X-Ray: fünf Sätze aus dem Hörtext': { en: 'Look at the grammar of five sentences from the listening text', ar: 'حلّل خمس جمل من نص الاستماع' },
    'Wiederholen: Ihre A2.2-Grammatik aus Woche 2': { en: 'Your A2.2 grammar from week 2', ar: 'قواعد المستوى A2.2 التي تناولتها في الأسبوع الثاني' },
    'Schreiben Teil 2: E-Mail — Nach einem Deutschkurs fragen': { en: 'Part 2, email: ask about a German course', ar: 'الجزء الثاني، رسالة إلكترونية – الاستفسار عن دورة لغة ألمانية' },
    'X-Ray: fünf indirekte Fragen aus Ihrer E-Mail': { en: 'Look at the grammar of five indirect questions from your email', ar: 'حلّل خمسة أسئلة غير مباشرة من رسالتك الإلكترونية' },
    'Schreiben Teil 2: E-Mail — Einen Termin beim Amt ändern': { en: 'Part 2, email: change an appointment at a public office', ar: 'الجزء الثاني، رسالة إلكترونية – تغيير موعد في دائرة حكومية' },
    'Sprechen Teil 1 und Teil 2 zusammen üben': { en: 'Practise part 1 and part 2 together', ar: 'تدرّب على الجزأين الأول والثاني معًا' },
    'X-Ray: fünf Sätze mit einer zu-Gruppe': { en: 'Look at the grammar of five sentences with zu and a verb', ar: 'حلّل خمس جمل فيها فعل مع zu' },
    'Sprechen Teil 3: gemeinsam planen': { en: 'Part 3: plan something together', ar: 'الجزء الثالث – التخطيط معًا' },
    'X-Ray: fünf Sätze zu einem gemeinsamen Plan': { en: 'Look at the grammar of five sentences about a shared plan', ar: 'حلّل خمس جمل عن خطّة مشتركة' },
    'Wiederholen: alle Themen aus Woche 1 bis Woche 3': { en: 'All topics from weeks 1 to 3', ar: 'جميع موضوعات الأسابيع من 1 إلى 3' },
    'Offizieller Modellsatz Erwachsene (Goethe-Institut, Goethe-Zertifikat A2)': { en: 'Official sample exam for adults (Modellsatz)', ar: 'نموذج الامتحان الرسمي للبالغين (Modellsatz)' },
    'Offizieller Übungssatz Erwachsene (Goethe-Institut, Goethe-Zertifikat A2)': { en: 'Official practice paper for adults (Übungssatz)', ar: 'نموذج التدريب الرسمي للبالغين (Übungssatz)' },
    'Lesen Teil 2: Eine Informationstafel (wie in der Prüfung)': { en: 'Part 2: an information board, as in the exam', ar: 'الجزء الثاني – لوحة معلومات كما في الامتحان' },
    'X-Ray: fünf Sätze aus der Informationstafel': { en: 'Look at the grammar of five sentences from the information board', ar: 'حلّل خمس جمل من لوحة المعلومات' },
    'Lesen Teil 4: Anzeigen zuordnen (wie in der Prüfung)': { en: 'Part 4: match the adverts, as in the exam', ar: 'الجزء الرابع – مطابقة الإعلانات كما في الامتحان' },
    'Sprechen Teil 2: letzte Wortkarten-Runde': { en: 'Part 2: last round with word cards', ar: 'الجزء الثاني – الجولة الأخيرة مع بطاقات الكلمات' },
    'Übungstest Goethe A2 — Versuch 1 (Kurzversion, ohne Sprechen)': { en: 'Practice test, attempt 1 (short version, without speaking)', ar: 'الاختبار التدريبي – المحاولة الأولى (نسخة مختصرة من دون قسم التحدّث)' },
    'Wiederholen: Ihre schwächsten Themen aus A2.1': { en: 'The A2.1 topics you find hardest', ar: 'موضوعات المستوى A2.1 التي تجد فيها أكبر صعوبة' },
    'Wiederholen: Ihre schwächsten Themen aus A2.2': { en: 'The A2.2 topics you find hardest', ar: 'موضوعات المستوى A2.2 التي تجد فيها أكبر صعوبة' },
    'Schreiben Teil 2: E-Mail — Nach einem Deutschkurs fragen (Wiederholung)': { en: 'Part 2, email: ask about a German course, once more', ar: 'الجزء الثاني، رسالة إلكترونية – الاستفسار عن دورة لغة ألمانية، مرّة أخرى' },
    'Sprechen Teil 1 bis 3: letzte volle Runde': { en: 'Parts 1 to 3: one last full round', ar: 'الأجزاء من الأول إلى الثالث – الجولة الكاملة الأخيرة' },
    'X-Ray: letzte Aufwärmübung vor der Prüfung': { en: 'One last warm-up before the exam', ar: 'آخر تمرين إحماء قبل الامتحان' },
    'Übungstest Goethe A2 — Versuch 2 (Kurzversion, ohne Sprechen)': { en: 'Practice test, attempt 2 (short version, without speaking)', ar: 'الاختبار التدريبي – المحاولة الثانية (نسخة مختصرة من دون قسم التحدّث)' },
  },
};
