import { feedbackPhrase } from './feedbackArabic.js';
import { lessonReading } from './lessonReading.js';
import { playerCopy } from './playerCopy.js';
import { playerTitles } from './playerTitles.js';

// Only interface copy. The player, including its original scoring, recordings
// and history, stays mounted when a learner changes the reading language.
const words = Object.assign(Object.create(null), playerTitles, playerCopy, {
  'Find the town hall.': 'ابحث عن مبنى البلدية.',
  'After the party, Ana is looking for the town hall. Frau Fischer helps her.': 'بعد الحفلة، تبحث آنا عن مبنى البلدية. تساعدها السيدة فيشر.',
  'You tell a stranger since when you have been in Bremen, give two reasons for learning German and say what is hard for you.': 'تخبر شخصًا تقابله لأول مرة منذ متى تعيش في بريمن، وتذكر سببين لتعلّم الألمانية وما يصعب عليك فيها.',
  'Read the notice and listen to the meeting. Use the passive to report what changes and when it takes effect. What is undecided?': 'اقرأ الإعلان واستمع إلى الاجتماع. استخدم المبني للمجهول لشرح التغييرات وموعد سريانها. ما الذي لم يُحسم بعد؟',
  'Read a notice and listen to a meeting. Use the passive to report what changes and when it takes effect. Explain who holds each view and which questions remain open.': 'اقرأ إعلانًا واستمع إلى اجتماع. اشرح التغييرات وموعد سريانها بالمبني للمجهول، وبيّن رأي كلّ شخص والأسئلة المفتوحة.',
  'I can take from a message what is newly regulated from when and what is still open, and pass it on in the passive (wird … eingeteilt, werden … ausgeglichen).': 'أستطيع تحديد التعليمات الجديدة وموعد تطبيقها وما بقي دون حسم، ثم نقلها بالمبني للمجهول مثل ⁦wird … eingeteilt⁩ و⁦werden … ausgeglichen⁩.',
  'After a meeting of four people I can say who is for and who is against what, who gives way, what is decided – and say with “muss noch … werden” what remains open.': 'بعد اجتماع لأربعة أشخاص أستطيع تحديد المؤيّد والمعارض ومن تنازل وما تقرّر، وأستخدم ⁦muss noch … werden⁩ لشرح ما بقي دون حسم.',
  'How should the team organise working from home? Who wants what and why? Compare the meeting with the commentary.': 'كيف ينظّم الفريق العمل من المنزل؟ ماذا يريد كل طرف ولماذا؟ قارن بين الاجتماع والتعليق.',
  'Understand the meeting and the comment: who wants what, and why?': 'افهم الاجتماع والتعليق وحدّد ما يريده كل طرف وسببه.',
  'I can follow a meeting and say who takes which position, with which reason, and what both sides agree on.': 'أستطيع متابعة اجتماع وتحديد موقف كل طرف وسببه ونقاط الاتفاق بين الطرفين.',
  'I can find the position, the main argument and the concession in a short opinion text and recognise which sentence reports other people’s view.': 'أستطيع تحديد الموقف والحجّة الأساسية والتنازل في نص رأي قصير، وتمييز الجملة التي تنقل رأي الآخرين.',
  'I can say of a source what kind of text it is and what interest lies behind it.': 'أستطيع تحديد نوع النص في كل مصدر والمصلحة التي تقف وراءه.',
  'Explain in Arabic · اشرح بالعربية': 'الشرح بالعربية',
  'Explain in Arabic': 'الشرح بالعربية', 'Auf Deutsch lesen': 'اقرأ بالألمانية',
  'Listen to a full dialogue, practise it in two parts and take a turn yourself. Then work with new source material.': 'استمع إلى حوار كامل وتدرّب عليه في جزأين، ثم شارك بدورك وانتقل إلى مصادر جديدة.',
  'The form asks for first name, surname, address and phone number. A notice says briefly what you do.': 'المطلوب في الاستمارة الاسم الأول واسم العائلة والعنوان ورقم الهاتف. يوضّح الإعلان المطلوب باختصار.',
  'After ich the form of sein is bin: Ich bin Studentin. The job stands without an article.': 'مع ich نستخدم bin. نقول ⁦Ich bin Studentin.⁩ ونذكر المهنة دون أداة.',
  'the form of': 'صيغة الفعل', 'The job stands without an article.': 'نذكر المهنة دون أداة.',
  'You are talking about yourself. “Ist” goes with “er” or “sie”. Which form of “sein” goes with “ich”?': 'تتحدّث عن نفسك. نستخدم ist مع er أو sie. ما صيغة sein التي تناسب ich؟',
  'The answer is:': 'الإجابة الصحيحة هي',
  'I can understand and write down a telephone number.': 'أستطيع فهم رقم الهاتف وتدوينه.',
  'Ana at the municipal office': 'آنا في مكتب خدمات المواطنين',
  'Full objective': 'الهدف بالتفصيل', 'Speaking notes': 'ملاحظات المحادثة',
  'plus dialogue practice': 'وتدريب على الحوار', 'Keep examples for chapter 12': 'احتفظ بأمثلة للفصل 12',
  'After each chapter, keep a sentence you wrote and a note on what you said. Practice recordings disappear when you leave the activity. If you have no example, repeat a task and take notes.': 'بعد كل فصل احتفظ بجملة كتبتها وملاحظة عمّا قلته. تختفي التسجيلات عند مغادرة النشاط. إذا لم يكن لديك مثال، أعد التمرين ودوّن ملاحظاتك.',
  'Compare three sources. Who is speaking and what is their aim? How can you identify the text type?': 'قارن بين ثلاثة مصادر. من المتحدث وما هدفه؟ كيف تميّز نوع النص؟',
  'I understand three sources and can say what kind of text each is and what interest lies behind it.': 'أفهم ثلاثة مصادر وأستطيع تحديد نوع كل نص والغرض منه.',
  'I am a student.': 'أنا طالبة.',
  'Nice to meet you! I am Ana.': 'تشرّفت بمعرفتك! أنا آنا.',
  'What goes on the form? Read the notice. Look for “Formular” (form).': 'ماذا تكتب في الاستمارة؟ اقرأ الإعلان وابحث عن كلمة Formular.',
  'Not quite yet. You have one more try.': 'لم تُصب بعد. لديك محاولة أخرى.',
  'Listen slowly': 'استمع ببطء', 'Close recorder': 'أغلق المسجّل', 'Record reply': 'سجّل الرد',
  'Listen to my reply': 'استمع إلى ردّي', 'Delete recording': 'احذف التسجيل',
  'Loading the lesson …': 'جارٍ تحميل الدرس…', 'Loading the lesson…': 'جارٍ تحميل الدرس…',
  'When is Ana’s appointment so far? Choose the meaning.': 'متى موعد آنا الحالي؟ اختر المعنى.',
  'Why does the appointment no longer fit? Choose the meaning.': 'لماذا لم يعد الموعد مناسبًا؟ اختر المعنى.',
  'When does it suit Ana? Choose the meaning.': 'متى يناسب آنا؟ اختر المعنى.',
  'What happens now? Choose the meaning.': 'ماذا سيحدث الآن؟ اختر المعنى.',
  'Reply': 'أجب', 'Listen to this part.': 'استمع إلى هذا الجزء.', 'Listen to this part': 'استمع إلى هذا الجزء',
  'Check the meaning': 'تحقّق من المعنى', 'Replay this part': 'أعد تشغيل هذا الجزء',
  'Why does Ana call? Choose the meaning.': 'لماذا تتصل آنا؟ اختر المعنى.',
  'Your choice': 'اختيارك', 'All options': 'جميع الخيارات', 'Correct meaning': 'المعنى الصحيح',
  'Yes, that is the meaning.': 'نعم، هذا هو المعنى.', 'Not quite.': 'الإجابة غير دقيقة.',
  'Hear the evidence': 'استمع إلى الجملة الدالّة على الإجابة', 'English translation': 'الترجمة الإنجليزية',
  'Now you say it': 'الآن قلها بنفسك', 'Hear the model': 'استمع إلى المثال',
  'Record and compare': 'سجّل وقارن', 'Said': 'تم النطق',
  'Say the line aloud. Recording is optional.': 'قل الجملة بصوت عالٍ. التسجيل اختياري.',
  'Record again': 'أعد التسجيل', 'Play my recording': 'استمع إلى تسجيلي',
  'Start recording': 'ابدأ التسجيل', 'Stop recording': 'أوقف التسجيل',
  'Next part': 'الجزء التالي', 'Finish part': 'أنهِ الجزء', 'Finish practice': 'أنهِ التدريب',
  'Choose the meaning.': 'اختر المعنى.', 'What does Ana want?': 'ماذا تريد آنا؟',
  'What did you hear?': 'ماذا سمعت؟', 'Listen to the whole dialogue': 'استمع إلى الحوار كاملًا',
  'Colleagues in the staff kitchen': 'زملاء في مطبخ الموظفين',
  'A woman on the phone with her diary open': 'امرأة تتحدث بالهاتف وأمامها دفتر مواعيد مفتوح',
  'topics to review': 'موضوعات للمراجعة', 'Mission': 'المهمّة', 'Skills to practise': 'مهارات ستتدرّب عليها',
  'Try it first': 'جرّب أولًا', 'Your turn as': 'دورك الآن بشخصية', 'Ungraded.': 'دون تقييم.',
  'Reply aloud or ask a question. You can invent details.': 'أجب بصوت عالٍ أو اطرح سؤالًا. يمكنك تخيّل التفاصيل.',
  'Hear the opening': 'استمع إلى بداية الحوار', 'Compare your reply': 'قارن إجابتك',
  'Listen to all': 'استمع إلى الحوار كاملًا', 'Transcript': 'نص الحوار', 'Lesson path': 'مسار الدرس',
  'Questions to get started': 'أسئلة تمهيدية', 'Choose a line': 'اختر جملة', 'Speed': 'السرعة',
  'Computer voices · practice dialogue': 'أصوات اصطناعية · حوار تدريبي',
  'Listen for why Ana needs a different appointment.': 'استمع لتعرف لماذا تحتاج آنا إلى موعد آخر.',
  'Listen for why Mehmet went on stage at the summer party.': 'استمع لتعرف لماذا صعد مهمت إلى المسرح في الحفل الصيفي.',
  'Listen for the situation and what changes.': 'استمع وحدّد الموقف وما الذي تغيّر.',
  'Who said what? Listen for things that happened once or repeatedly. Ask a follow-up question.': 'من قال ماذا؟ ميّز بين ما حدث مرة وما تكرّر، ثم اطرح سؤالًا عن التفاصيل.',
  'You understand who says what in a round of introductions, hear whether something happened once or again and again, and ask a fitting follow-up question.': 'ستميّز المتحدّثين أثناء التعارف وما حدث مرة أو تكرّر، ثم تطرح سؤالًا مناسبًا.',
  'I can follow a round of introductions with several voices and say who said what.': 'أستطيع متابعة تعارف بين عدة أشخاص وتحديد من قال ماذا.',
  'I can react to a colleague introducing themselves with a fitting follow-up question.': 'أستطيع طرح سؤال مناسب بعد أن يعرّف زميلي بنفسه.',
  'Hide the model and edit my sentence': 'أخفِ المثال وعدّل جملتي',
  'Use “habe” with “ich”. If you start with the day and time, put “habe ich” next. Check for “am” before the day and “um” before the time.': 'استخدم habe مع ich. إذا بدأت باليوم والوقت فأتبعهما بعبارة ⁦habe ich⁩. ضع am قبل اليوم وum قبل الساعة.',
  'Careful: “halb drei” is 2:30 or 14:30, not 3:30.': 'انتبه، ⁦halb drei⁩ تعني الثانية والنصف.',
  'Day: “am”. Clock time: “um”.': 'استعمل am قبل اليوم وum قبل الساعة.',
  'In a statement, the modal verb comes second. The other verb goes at the end in the infinitive. With “du”, use “kannst” or “musst”.': 'في الجملة الخبرية يأتي الفعل الناقص ثانيًا، ويأتي الفعل الآخر في النهاية بصيغة المصدر. مع du استعمل kannst أو musst.',
  'Up to 19: -te / -ten. From 20: -ste / -sten.': 'حتى 19 استخدم ⁦-te / -ten⁩ ومن 20 استخدم ⁦-ste / -sten⁩.',
  'Who does it suit? Mir, Ihnen.': 'من يناسبه الموعد؟ ⁦Mir, Ihnen.⁩',
  'Just write what you can.': 'اكتب ما تستطيع بالألمانية.',
  'Task': 'المهمّة', 'Warm-up': 'تهيئة', 'Recall': 'استرجاع', 'First try': 'المحاولة الأولى',
  'Course practice': 'تدريبات الدورة', 'Instruction language': 'لغة التعليمات', 'My course': 'دورتي',
  'Try first': 'جرّب أولًا', 'About': 'نحو', 'Chapter': 'الفصل', 'Your sentence': 'جملتك',
  'A quick review from A1.': 'مراجعة سريعة لمستوى A1',
  'If you already know this well, tap “Continue”.': 'إذا كنت تتقن هذه الموضوعات، اضغط على «متابعة».',
  'Say it aloud · optional': 'قلها بصوت عالٍ · اختياري', 'No recording or score.': 'دون تسجيل أو تقييم.',
  'Clock time': 'الساعة', 'Days of the week': 'أيام الأسبوع', 'Modal verbs': 'الأفعال الناقصة', 'Dates': 'التاريخ',
  'Compare one possible reply': 'قارن إجابتك بمثال', 'Compare with the model': 'قارن بالمثال',
  'Type your answer to compare it with the example.': 'اكتب إجابتك لتقارنها بالمثال.',
  'Where do you learn German, and since when? Write one sentence.': 'أين تتعلّم الألمانية ومنذ متى؟ اكتب جملة واحدة.',
  'When are you free this week? Write one sentence with a day and a time.': 'متى تتفرّغ هذا الأسبوع؟ اكتب جملة فيها اليوم والساعة.',
  'Write in German. Then read your answer aloud if you like. This is ungraded.': 'اكتب بالألمانية، ثم اقرأ إجابتك بصوت عالٍ إن شئت. لا توجد درجات.',
  'From A1: seit + time': 'من A1 · استخدام seit مع الوقت',
  'How long something has lasted, you say with seit and the time in the dative: Ich wohne seit zwei Tagen hier.': 'للتعبير عن مدة مستمرة استعمل seit مع الزمن في حالة الداتيف. ⁦Ich wohne seit zwei Tagen hier.⁩',
  'From A2.1: a short reason and an opinion': 'من A2.1 · إبداء الرأي وذكر السبب',
  'You give a reason with weil and an opinion with Ich finde, dass … Here you learn the rule exactly.': 'اذكر السبب باستعمال weil وعبّر عن رأيك باستعمال ⁦Ich finde, dass …⁩ وسنتعرّف هنا على القاعدة بالتفصيل.',
  'How would you say it?': 'كيف تقولها بالألمانية؟',
  'Think of a German expression. Turn over the card, then listen for it in the sentence.': 'فكّر في تعبير مناسب، ثم اقلب البطاقة واستمع إليه في الجملة.',
  'Turn card': 'اقلب البطاقة', 'Hear it in context': 'استمع إليها في سياقها',
  'Computer voices · self-practice': 'أصوات اصطناعية · تدريب ذاتي',
  'This warm-up is a separate role-play. The unit task uses a new situation.': 'هذه محادثة تمهيدية مستقلة. ستجرّب موقفًا جديدًا في مهمّة الوحدة.',
  'See your mission': 'اكتشف مهمّتك', 'Turn back': 'أعد البطاقة', 'Your mission': 'مهمّتك',
  'Course levels': 'مستويات الدورة', 'Private course': 'دورتك الخاصة',
  'Sample only': 'معاينة فقط', 'Sample · progress off': 'معاينة · لا يُحفظ التقدّم',
  'Sample screens · progress off': 'معاينة الأنشطة دون حفظ التقدّم',
  'Open a sample screen without changing your place.': 'عاين أي نشاط دون تغيير مكانك المحفوظ.',
  'Getting started': 'كيف تبدأ؟', 'Lesson checks submitted': 'اختبارات الدروس المُسلّمة',
  'Unit recaps reached': 'الوحدات التي وصلت إلى ملخّصها',
  'Check submitted': 'سُلّم الاختبار', 'Final practice test': 'الاختبار التجريبي النهائي',
  'Practice paper': 'نموذج تدريبي', 'Whole dialogue': 'الحوار كاملًا',
  'Saved here': 'توقّفت هنا', 'Saved here · Whole dialogue': 'توقّفت هنا · الحوار كاملًا',
  'You can resume your lesson on another device.': 'يمكنك متابعة درسك على جهاز آخر.',
  'Start unit': 'ابدأ الوحدة', 'Continue unit': 'تابع الوحدة', 'Review unit': 'راجع الوحدة',
  'Activity': 'النشاط', 'Session': 'الجلسة', 'Unit': 'الوحدة', 'Lesson': 'الدرس',
  'Part': 'الجزء', 'Item': 'السؤال', 'of': 'من', 'minutes': 'دقائق', 'min': 'دقيقة',
  'sessions': 'جلسات', 'two sessions': 'جلستان', 'chapters': 'فصلًا', 'units': 'وحدة',
  'Understand offered times and say when I can.': 'أفهم المواعيد المقترحة وأحدّد ما يناسبني.',
  'Ana has a form to fill in. Listen to the two introductions.': 'على آنا تعبئة استمارة. استمع كيف يعرّف كل شخص بنفسه.',
  'What does Herr Weber ask about on the form?': 'عمّ يسأل السيد فيبر عند تعبئة الاستمارة؟',
  'Objective': 'هدف الدرس', 'AI recordings': 'تسجيلات بصوت اصطناعي',
  'Task commands · مساعدة بالعربية': 'تعليمات النشاط بالعربية', 'Task commands': 'تعليمات النشاط',
  'Tap a card for the translation, the speaker to hear it.': 'اضغط على البطاقة للترجمة، وعلى مكبّر الصوت لسماع الكلمة.',
  'Try from memory': 'جرّب من الذاكرة', 'Show translations': 'اعرض الترجمات',
  'Hide translations': 'أخفِ الترجمات', 'Example:': 'مثال:', 'Next words': 'الكلمات التالية',
  'Previous words': 'الكلمات السابقة', 'new words': 'كلمة جديدة',
  'Answer and explanation': 'الإجابة والشرح', 'Repeat aloud': 'ردّد بصوت عالٍ',
  'Listen and repeat.': 'استمع وردّد.', 'Hear it': 'استمع للجملة', 'Skip line': 'تخطَّ الجملة',
  'I said it': 'نطقتُ الجملة', 'confirmed': 'تم تأكيدها', 'Optional recording': 'تسجيل اختياري',
  'Record up to 60 seconds on this device.': 'سجّل صوتك على هذا الجهاز لمدة تصل إلى دقيقة.',
  'Say the line aloud, then choose “I said it”. Recording is optional.': 'قل الجملة بصوت عالٍ ثم اختر «نطقتُ الجملة». التسجيل اختياري.',
  'Self-practice · unscored': 'تدريب ذاتي بلا تقييم', 'Sample recap': 'معاينة حصيلة الدرس',
  'Your saved place is unchanged.': 'مكانك المحفوظ لم يتغيّر.',
  'Lesson goals · no check submitted': 'أهداف الدرس · لم تُسلّم الاختبار',
  'Answer the speaker': 'أجب المتحدّث', 'Try a new situation': 'جرّب موقفًا جديدًا',
  'No graded answers': 'لا توجد إجابات مقيّمة', 'No dictation in this run': 'لا إملاء في هذه المحاولة',
  'No speaking score': 'لم تُقيّم المحادثة', 'Not reached': 'لم تصل إلى هنا بعد',
  'Speaking': 'المحادثة', 'Listening': 'الاستماع', 'Writing': 'الكتابة',
  'Start part': 'ابدأ الجزء', 'First part': 'الجزء الأول', 'Lesson goals': 'أهداف الدرس',
  'Back to the course': 'العودة إلى الدورة', 'Start the lesson': 'ابدأ الدرس',
  'Stop': 'إيقاف', 'Rate': 'السرعة', 'Slower': 'أبطأ', 'AI recording': 'تسجيل بصوت اصطناعي',
  'Private': 'خاص', 'Your turn': 'دورك', 'Course progress': 'تقدّم الدورة',
});

const tidy = s => s.replace(/[\u200e\u200f]/gu, '').trim().replace(/\s+/gu, ' ');
const digits = /^(\d+)(?:\s*\/\s*(\d+))?$/;
const forms = [
  [/^\/ (Unit|Lesson) (\d+[ABCD]?)$/, (_,k,n) => '/ ' + words[k] + ' ' + n],
  [/^(\d+) topics to review$/, (_,n) => n + ' موضوعات للمراجعة'],
  [/^([AB][12]\.\d) \/ Unit (\d+[ABCD]?)$/, (_,l,n) => l + ' · الوحدة ' + n],
  [/^([3-9]|10) new words$/, (_,n) => n + ' كلمات جديدة'],
  [/^About (\d+) (?:minutes?|min)(?: · (?:(\d+) sessions|two sessions))?$/, (_, n, k) => 'نحو ' + n + ' دقيقة' + (k ? ' · ' + k + ' جلسات' : _.includes('two') ? ' · جلستان' : '')],
  [/^(\d+) (sessions|new words|units|chapters)$/, (_, n, k) => n + ' ' + words[k]],
  [/^(\d+) chapters · (\d+) units$/, (_, a,b) => a + ' فصلًا · ' + b + ' وحدة'],
  [/^(Chapter|Session|Activity|Lesson|Unit|Checkpoint|Part|Item|Start part|Practice|Words) (\d+[ABCD]?(?:[–-]\d+)?)(?:( of |\s*\/\s*)(\d+))?$/, (_, k,a,sep,b) => words[k] + ' ' + a + (b ? ' من ' + b : '')],
  [/^([AB][12]\.\d) \/ Lesson (\d+)$/, (_, level,n) => level + ' · الدرس ' + n],
  [/^Play: (.+)$/, (_,speaker) => 'شغّل صوت ' + speaker],
  [/^Play line (\d+)(.*)$/, (_, n,speaker) => 'شغّل الجملة ' + n + speaker],
  [/^(Correct! )?The answer is: (.+)$/, (_,ok,answer) => (ok ? 'إجابة صحيحة! ' : '') + 'الإجابة الصحيحة هي ⁦' + answer + '⁩'],
  [/^Listen to ([^.!?]{1,65})$/, (_, word) => 'استمع إلى ' + word],
  [/^(\d+\s*\/\s*\d+) confirmed$/, (_, n) => 'تم تأكيد ' + n],
  [/^Play at (\d+(?:\.\d+)?)×$/, (_, n) => 'تشغيل بسرعة ' + n + '×'],
];

function phrase(key) {
  if (words[key]) return words[key];
  const label = feedbackPhrase(key);
  if (label !== key) return label;
  if (/^[AB][12]\.\d$/.test(key) || digits.test(key)) return key;
  for (const [rule, render] of forms) {
    const m = rule.exec(key);
    if (m) return render(...m);
  }
  return key;
}
export function interfaceArabic(source) {
  const key = tidy(source);
  if (!key || key.length > 420 || !/[a-z]/i.test(key)) return source;
  let ar = phrase(key);
  if (ar === key && key.includes('·')) ar = key.split('·').map(s => phrase(s.trim())).join(' · ').trim();
  return ar === key ? source : source.replace(/\S[\s\S]*\S|\S/u, ar);
}

const skip = 'script,style,svg,code,pre,kbd,select,option,[contenteditable],[translate="no"],[lang="de"],[lang="ar"],.j-gloss-word,.hunt-preview,[data-user-answer],[data-answer],[role=option],[role=radio]';
const attrs = ['aria-label','title','placeholder','alt','aria-valuetext'];
// React still owns every node. Never replace a subtree or touch a control value.
export function cardTerm(label, meaning) {
  const suffix = ': ' + meaning;
  if (!meaning || !label?.endsWith(suffix)) return '';
  const term = label.slice(0, -suffix.length);
  return term.length <= 100 && !term.includes(':') ? term : '';
}

export function revealedLabel(label, word, meaning, arabic) {
  if (!word || !meaning || !/[ء-ي]/.test(arabic || '') ||
      label !== word + ': ' + meaning) return label;
  return word + ': ' + arabic;
}

export function localizePlayer(root) {
  const memory = new WeakMap();
  // The document itself may be Arabic. Only boundaries inside this player count.
  const excluded = el => {
    const boundary = el?.closest(skip);
    return boundary && boundary !== root && root.contains(boundary);
  };
  const pairedHints = new Set([
    'Think of a German expression. Turn over the card, then listen for it in the sentence.',
    'This warm-up is a separate role-play. The unit task uses a new situation.',
    'Write in German. Then read your answer aloud if you like. This is ungraded.',
    'Reply aloud or ask a question. You can invent details.',
    'No recording or score.',
    'Say the line aloud. Recording is optional.',
  ]);
  function apply(node, key, value, restore) {
    if (!value) return;
    let record = memory.get(node);
    const previous = record?.get(key);
    if (restore) {
      if (previous && value === previous.ar) {
        if (key) node.setAttribute(key,previous.original);
        else node.data = previous.original;
      }
      return;
    }
    if (previous?.ar === value) return;
    if (key === 'aria-label' && node.hasAttribute?.('data-ana-term')) node.removeAttribute('data-ana-term');
    if (!key && node.parentElement?.matches('p') && node.parentElement.childNodes.length === 1) {
      node.parentElement.toggleAttribute('data-ana-hint',pairedHints.has(tidy(value)));
    }
    if (!key && /^(Explain in Arabic)( · اشرح بالعربية)?$/.test(tidy(value)) && node.parentElement?.matches('button')) {
      node.parentElement.setAttribute('data-rule-language','');
    }
    const part = !key && node.parentElement?.matches('span') && node.parentElement.parentElement?.matches('p.mt-2');
    const card = key === 'aria-label' && node.matches('button[aria-pressed=true]') &&
      node.querySelector(':scope > span[lang=ar]')?.textContent.trim();
    const meaning = card && node.querySelector(':scope > p')?.textContent.trim();
    const noun = card && node.querySelector(':scope > span[lang=de] strong')?.textContent.trim();
    const word = card && (noun || cardTerm(value, meaning));
    const ar = card ? revealedLabel(value, word, meaning, card)
      : part && value === 'After ' && node.parentElement.nextElementSibling?.textContent === 'ich'
      ? 'مع ' : part && value === ' the form of sein is ' ? ' نستخدم صيغة الفعل sein وهي ' : interfaceArabic(value);
    if (card && !noun && word && ar !== value) node.setAttribute('data-ana-term',word);
    if (ar === value) { record?.delete(key); return; }
    if (!record) { record = new Map(); memory.set(node, record); }
    record.set(key,{ original: value, ar });
    if (key) node.setAttribute(key, ar);
    else node.data = ar;
  }
  function visit(node, restore = false) {
    if (node.nodeType === 3) {
      if (restore || (!excluded(node.parentElement) && !node.parentElement?.matches('textarea,input'))) apply(node,'',node.data,restore);
      return;
    }
    if (node.nodeType !== 1) return;
    // German answer boxes may still carry English interface hints.
    if (node.matches('input,textarea,select')) {
      for (const key of ['placeholder','aria-label','title']) apply(node,key,node.getAttribute(key),restore);
      return;
    }
    if (!restore && excluded(node)) {
      // Only fixed interface labels inside German examples and Arabic hints.
      if (node.matches('p[lang=de],details[lang=ar],p[lang=ar],span[lang=ar]')) {
        for (const label of node.querySelectorAll('span.sr-only,bdi,span[lang=en],span[dir=ltr]')) {
          if (label.childNodes.length === 1 && /^(Example:|«I said it»|«Continue»)$/.test(label.textContent.trim())) {
            apply(label.firstChild,'',label.textContent,false);
          }
        }
      }
      return;
    }
    for (const attr of attrs) apply(node,attr,node.getAttribute(attr),restore);
    for (const child of node.childNodes) visit(child,restore);
    if (restore && node.matches('[data-ana-term]')) node.removeAttribute('data-ana-term');
    if (restore && node.matches('[data-ana-hint]')) node.removeAttribute('data-ana-hint');
    if (node.matches('summary')) syncHelp(node, restore);
  }
  // Keep the actual label in the DOM even if the optional Arabic help is removed.
  function syncHelp(summary, restore) {
    const help = summary.querySelector(':scope > span[lang="ar"]');
    if (!help) return;
    const label = Array.from(summary.childNodes).filter(n => n.nodeType === 3).map(n => n.data).join('');
    help.toggleAttribute('data-ana-duplicate', !restore && !!label.trim() && tidy(label) === tidy(help.textContent));
  }
  // Some engines insert the Arabic parent before filling its isolated labels.
  function helpLabels() {
    if (!root.querySelectorAll) return;
    for (const example of root.querySelectorAll('p[lang=de] > span.sr-only')) {
      if (example.textContent.trim() === 'Example:' && example.firstChild?.data === 'Example')
        apply(example.firstChild, '', 'Example', false);
    }
    for (const label of root.querySelectorAll('p[lang=ar] bdi,details[lang=ar] bdi')) {
      if (!/^(«I said it»|«Continue»)$/.test(label.textContent.trim())) continue;
      // The engine can render guillemets and button copy as three separate siblings.
      for (const node of label.childNodes) {
        if (node.nodeType === 3 && /^(«?(?:I said it|Continue)»?)$/.test(node.data.trim())) {
          apply(node,'',node.data,false);
        }
      }
    }
  }
  const sourceLang = root.lang;
  root.lang = 'ar';
  root.dataset.reading = 'ar';
  const observer = new MutationObserver(records => {
    for (const r of records) {
      if (!root.contains(r.target)) continue;
      if (r.type === 'attributes') {
        if (!excluded(r.target) || (r.target.matches('input,textarea,select') && r.attributeName !== 'aria-valuetext')) apply(r.target,r.attributeName,r.target.getAttribute(r.attributeName),false);
      } else if (r.type === 'characterData') visit(r.target);
      else for (const child of r.addedNodes) visit(child);
      const parent = r.target.nodeType === 3 ? r.target.parentElement : r.target;
      const button = parent?.closest?.('button[aria-pressed=true][aria-label]');
      if (button?.tagName === 'BUTTON' && r.type !== 'attributes' && !excluded(button))
        apply(button, 'aria-label', button.getAttribute('aria-label'), false);
      if (parent?.matches('summary')) syncHelp(parent,false);
    }
    if (records.some(r=>r.type === 'childList' || r.target.parentElement?.matches('bdi'))) helpLabels();
  });
  visit(root);
  helpLabels();
  observer.observe(root, { subtree:true, childList:true, characterData:true, attributeFilter:attrs });
  const stopReading = lessonReading(root);
  return () => {
    observer.disconnect();
    stopReading();
    visit(root,true);
    root.lang = sourceLang;
    delete root.dataset.reading;
  };
}
