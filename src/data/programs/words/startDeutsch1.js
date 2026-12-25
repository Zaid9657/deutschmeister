// The 30-day Start Deutsch 1 plan in English and Arabic. The German is the plan
// itself (../startDeutsch1.js); nothing here adds a task, a day or a fact.
//
//   weeks  in the order of PROGRAM.weeks
//   rows   keyed by the German title, so a changed title without new words fails
//          tests/exam-plan-words.test.mjs. Grammar, listening and reading rows are
//          missing on purpose: src/lib/planWords.js derives them.
//
// Written for beginners: short sentences, German exam words kept and explained.
// The Arabic follows translations/study-plans.json where that already had the sentence.

export const WORDS = {
  title: {
    en: 'Start Deutsch 1: your 30-day exam plan',
    ar: 'امتحان Start\u00a0Deutsch\u00a01\u00a0– خطّتك لمدّة 30 يومًا',
  },
  lead: {
    en: 'About 25 to 30 hours in 30 days: the last phase before the Start Deutsch 1 exam. You need the basics of A1.1 and A1.2 first. If you start from zero, plan about 60 to 80 more hours for the basics before this.',
    ar: 'نحو 25–30 ساعة في 30 يومًا، وهي المرحلة الأخيرة قبل امتحان Start Deutsch 1. تفترض الخطّة إلمامك بأساسيات المستويين A1.1 وA1.2. إذا كنت تبدأ من الصفر، فستحتاج على الأرجح إلى نحو 60–80 ساعة إضافية لتعلّم الأساسيات قبل هذه المرحلة.',
  },
  weeks: [
    {
      title: { en: 'Week 1: the basics', ar: 'الأسبوع الأول – الأساسيات' },
      intro: {
        en: 'The first eight A1.1 grammar topics, and your first listening and reading exercises. You are ready for week 2 when all eight topics look familiar. They do not have to be perfect.',
        ar: 'تدرس أول ثمانية موضوعات في قواعد المستوى A1.1 وتبدأ بتمارين الاستماع والقراءة. يمكنك الانتقال إلى الأسبوع الثاني عندما تألف الموضوعات الثمانية كلّها، حتى لو لم تتقنها بعد.',
      },
    },
    {
      title: { en: 'Week 2: sentences and words', ar: 'الأسبوع الثاني – تركيب الجملة والمفردات' },
      intro: {
        en: 'The first eight A1.2 topics: word order, the accusative case, saying no, modal verbs. You are ready for week 3 when you have worked through all 16 topics of weeks 1 and 2 once.',
        ar: 'تدرس أول ثمانية موضوعات من المستوى A1.2، ومنها بناء الجملة وحالة النصب (Akkusativ) والنفي والأفعال الناقصة. يمكنك الانتقال إلى الأسبوع الثالث بعد دراسة الموضوعات الستة عشر للأسبوعين الأول والثاني مرّة واحدة.',
      },
    },
    {
      title: { en: 'Week 3: the exam tasks', ar: 'الأسبوع الثالث – أنواع مهام الامتحان' },
      intro: {
        en: 'What Start Deutsch 1 really asks for: fill in a form (Formular), write a short message (Mitteilung), speak without time to prepare. You are ready for week 4 when both writing tasks are done.',
        ar: 'تتدرّب على المهام المطلوبة فعلًا في امتحان Start Deutsch 1، وهي تعبئة استمارة (Formular) وكتابة رسالة قصيرة (Mitteilung) والتحدّث من دون وقت للتحضير. يمكنك الانتقال إلى الأسبوع الرابع عند إتمام مهمّتَي الكتابة.',
      },
    },
    {
      title: { en: 'Week 4: practice tests', ar: 'الأسبوع الرابع – الاختبارات التدريبية' },
      intro: {
        en: 'Three official practice papers of the Goethe-Institut on your own, then your first scored practice test in the app. You are ready for the spare days when this first attempt is at least close to 70%.',
        ar: 'ادرس مواد التدريب الرسمية الثلاث لمعهد غوته بنفسك، ثم أدِّ الاختبار التدريبي لأول مرّة في التطبيق لتحصل على درجتك. يمكنك الانتقال إلى اليومين الاحتياطيين إذا قاربت نتيجتك في هذه المحاولة 70٪ أو تجاوزتها.',
      },
    },
    {
      title: { en: 'Two spare days', ar: 'وقت احتياطي' },
      intro: {
        en: 'Two extra days, in case you missed a day, were ill or want more practice. You are ready when your last two practice tests are both at 70% or more.',
        ar: 'يومان احتياطيان لتعويض يوم فاتك أو غياب بسبب المرض أو لمزيد من التدريب عند الحاجة. تكون مستعدًا للامتحان إذا حصلت على 70٪ على الأقل في كلّ من آخر اختبارين تدريبيين.',
      },
    },
  ],
  rows: {
    'X-Ray: fünf Sätze aus dieser Woche analysieren': { en: 'Look at the grammar of five sentences from this week', ar: 'حلّل خمس جمل من دروس هذا الأسبوع' },
    'Sprechen: erste Mission auf A1.1-Niveau': { en: 'Your first speaking mission, level A1.1', ar: 'المهمّة الأولى من المستوى A1.1' },
    'Sprechen: zweite Mission auf A1.1-Niveau': { en: 'Your second speaking mission, level A1.1', ar: 'المهمّة الثانية من المستوى A1.1' },
    'Sprechen: dritte Mission auf A1.2-Niveau': { en: 'Your third speaking mission, level A1.2', ar: 'المهمّة الثالثة من المستوى A1.2' },
    'Schreiben: Formular ausfüllen (Teil 1)': { en: 'Fill in a form (Formular), part 1', ar: 'تعبئة استمارة (Formular)، الجزء الأول' },
    'Prüfungsüberblick: Ablauf und Punkteregel von Start Deutsch 1': { en: 'How the Start Deutsch 1 exam works and how points are counted', ar: 'مراحل امتحان Start Deutsch 1 وطريقة احتساب النقاط' },
    'Sprechen: Mission 9 — Sich komplett vorstellen (Teil 1)': { en: 'Mission 9: introduce yourself fully, part 1', ar: 'المهمّة 9 – قدّم نفسك بالتفصيل، الجزء الأول' },
    'Schreiben: kurze Mitteilung mit Leitpunkten (Teil 2)': { en: 'Write a short message (Mitteilung) about the points in the task, part 2', ar: 'كتابة رسالة قصيرة (Mitteilung) تتناول النقاط المحدّدة، الجزء الثاني' },
    'Sprechen: Mission 10 — Wortkarten Essen & Trinken (Teil 2)': { en: 'Mission 10: word cards about food and drink, part 2', ar: 'المهمّة 10 – بطاقات كلمات عن الطعام والشراب، الجزء الثاني' },
    'Sprechen: Mission 11 — Wortkarten Wohnen & Alltag (Teil 2)': { en: 'Mission 11: word cards about home and daily life, part 2', ar: 'المهمّة 11 – بطاقات كلمات عن السكن والحياة اليومية، الجزء الثاني' },
    'Offizieller Modellsatz (Goethe-Institut, Start Deutsch 1)': { en: 'Official sample exam (Modellsatz)', ar: 'نموذج الامتحان الرسمي (Modellsatz)' },
    'Offizieller Übungssatz 1 (Goethe-Institut, Start Deutsch 1)': { en: 'Official practice paper 1 (Übungssatz 1)', ar: 'نموذج التدريب الرسمي 1 (Übungssatz 1)' },
    'Offizieller Übungssatz 2 (Goethe-Institut, Start Deutsch 1)': { en: 'Official practice paper 2 (Übungssatz 2)', ar: 'نموذج التدريب الرسمي 2 (Übungssatz 2)' },
    'Wiederholen Sie Ihre zwei schwächsten Grammatikthemen': { en: 'Repeat the two grammar topics you find hardest', ar: 'راجع موضوعَي القواعد اللذين تجد فيهما أكبر صعوبة' },
    'Modelltest Start Deutsch 1 — Versuch 1 (gewertet)': { en: 'Practice test, attempt 1 (with a score)', ar: 'الاختبار التدريبي – المحاولة الأولى مع احتساب الدرجة' },
    'Sprechen: Mission 12 — Bitten formulieren (Teil 3)': { en: 'Mission 12: ask for things politely, part 3', ar: 'المهمّة 12 – صياغة الطلبات، الجزء الثالث' },
    'Sprechen: letzte volle Mission vor der Prüfung': { en: 'One last full speaking mission before the exam', ar: 'آخر مهمّة كاملة قبل الامتحان' },
    'Modelltest Start Deutsch 1 — Versuch 2 (gewertet, finaler Check)': { en: 'Practice test, attempt 2 (with a score, last check)', ar: 'الاختبار التدريبي – المحاولة الثانية مع احتساب الدرجة للتحقّق النهائي' },
  },
};
