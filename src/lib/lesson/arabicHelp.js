import { INSTRUCTION_AR } from './instructionArabic.js';
import { WRITING_INSTRUCTIONS_AR, WRITING_POINTS_AR } from './writingArabic.js';
// Optional task and recovery help. Native-reader review: takeover/arabic-for-native-reader.md.
export const TASKS_AR = {
  "Name one thing you buy, in one sentence.": "اذكر شيئًا واحدًا تشتريه في جملة واحدة.",
  "Name one thing you need in the office, in one sentence.": "اذكر شيئًا واحدًا تحتاجه في المكتب في جملة واحدة.",
  "Greet her back.": "ردّ التحية عليها.",
  "Answer with your own name.": "أجب باسمك أنت.",
  "Frau Kaya spells a guest’s name. Write the name.": "تهجّئ Frau Kaya اسم ضيف. اكتب الاسم الذي تسمعه.",
  "Answer her.": "أجب عن سؤالها.",
  "Now ask her how she is.": "اسألها الآن كيف حالها.",
  "Say goodbye.": "ودّعها.",
  "Say where you come from, in one sentence.": "قل من أي بلد أنت في جملة واحدة.",
  "Say where you live, in one sentence.": "قل أين تسكن في جملة واحدة.",
  "Say what your job is, in one sentence.": "قل ما مهنتك في جملة واحدة.",
  "Now ask Herr Weber what his job is.": "اسأل Herr Weber الآن عن مهنته.",
  "Give a phone number in one sentence. A made-up number is fine.": "اذكر رقم هاتف في جملة واحدة. يمكنك اختراع الرقم.",
  "Herr Weber says the office’s phone number. Write it down.": "يقول Herr Weber رقم هاتف المكتب. اكتبه.",
  "Herr Weber asks for a short message to the office. What is your name? When were you born? Write full sentences. For the date, give the day, month and year. You can make up a date.": "يطلب Herr Weber رسالة قصيرة إلى المكتب. اكتب اسمك وتاريخ ميلادك بجمل كاملة. اذكر اليوم والشهر والسنة. يمكنك اختراع التاريخ.",
  "Think of a photo of your mother or your sister. Lena is looking at it. Answer her. You can make up a family.": "تخيّل صورة لأمك أو أختك تنظر إليها Lena. أجب عن سؤالها. يمكنك اختراع عائلة.",
  "Say whether she is young or old, in one sentence.": "قل في جملة واحدة هل هي صغيرة أم كبيرة في السن.",
  "Say where she comes from, in one sentence.": "قل من أي بلد هي في جملة واحدة.",
  "Say which languages she speaks, in one sentence.": "قل أي لغات تتكلم هي في جملة واحدة.",
  "Say which languages you speak, in one sentence.": "قل أي لغات تتكلم أنت في جملة واحدة.",
  "Now ask Lena where her parents come from.": "اسأل Lena الآن من أي بلد والداها.",
  "Think of a photo of your father or your brother. Lena is looking at it. Answer her. You can make up a family.": "تخيّل صورة لأبيك أو أخيك تنظر إليها Lena. أجب عن سؤالها. يمكنك اختراع عائلة.",
  "Say whether he is young or old, in one sentence.": "قل في جملة واحدة هل هو صغير أم كبير في السن.",
  "Say where he comes from, in one sentence.": "قل من أي بلد هو في جملة واحدة.",
  "Say which languages he speaks, in one sentence.": "قل أي لغات يتكلم هو في جملة واحدة.",
  "You see something at the stall. Ask Frau Wolf what it is.": "ترى شيئًا على بسطة البيع. اسأل Frau Wolf ما هو.",
  "Ask what it costs.": "اسأل عن ثمنه.",
  "Frau Wolf says the price. Write it down.": "تقول Frau Wolf الثمن. اكتبه.",
  "Chair (Stuhl): ask what it costs.": "اسأل عن ثمن الكرسي Stuhl.",
  "Frau Wolf says what it all costs together. Write it down.": "تقول Frau Wolf الثمن الإجمالي. اكتبه.",
  "Say what you are buying, in one sentence.": "قل ما الذي تشتريه في جملة واحدة.",
  "Lamp (Lampe): ask what it costs.": "اسأل عن ثمن المصباح Lampe.",
  "Table (Tisch): ask what it costs.": "اسأل عن ثمن الطاولة Tisch.",
  "Choose something from your bag, one thing or more. Lena asks what it is. Answer in one sentence.": "اختر شيئًا أو أكثر من حقيبتك. تسألك Lena ما هو. أجب في جملة واحدة.",
  "Answer with hier (here) or da (there).": "أجب باستعمال hier بمعنى هنا أو da بمعنى هناك.",
  "You are looking for your pen. Ask Lena where it is.": "تبحث عن قلمك. اسأل Lena أين هو.",
  "Say what colour your exercise book is, in one sentence.": "قل ما لون دفترك في جملة واحدة.",
  "Now ask Lena about the colour of her bag.": "اسأل Lena الآن عن لون حقيبتها.",
  "You are looking for your exercise book. Ask Lena where it is.": "تبحث عن دفترك. اسأل Lena أين هو.",
  "Say what colour your bag is, in one sentence.": "قل ما لون حقيبتك في جملة واحدة.",
  "Now ask Lena about the colour of her pen.": "اسأل Lena الآن عن لون قلمها.",
  "You are looking for your scissors. Ask Lena where they are.": "تبحث عن مقصّك. اسأل Lena أين هو.",
  "Say what colour your pen is, in one sentence.": "قل ما لون قلمك في جملة واحدة.",
  "Now ask Lena about the colour of her book.": "اسأل Lena الآن عن لون كتابها.",
  "Say what you need, in one sentence.": "قل ما تحتاج إليه في جملة واحدة.",
  "Ask Herr Weber where your office is.": "اسأل Herr Weber أين مكتبك.",
  "Ask when the break is.": "اسأل متى تكون الاستراحة.",
  "Herr Weber is calling you. Say your name on the phone.": "يتصل بك Herr Weber. عرّف بنفسك باسمك على الهاتف.",
  "Herr Weber says the mobile number of your boss, Frau Berg. Write it down.": "يقول Herr Weber رقم جوال مديرتك Frau Berg. اكتبه.",
  "Say what your hobby is, in one sentence.": "قل ما هوايتك في جملة واحدة.",
  "Say what you like doing at the weekend, in one sentence.": "قل ما تحب فعله في عطلة نهاية الأسبوع في جملة واحدة.",
  "Now ask Lena about her hobby.": "اسأل Lena الآن عن هوايتها.",
  "Dancing (tanzen): ask Lena if she likes doing it.": "اسأل Lena هل تحب الرقص tanzen.",
  "Say when you are free, in one sentence.": "قل متى تكون متفرّغًا في جملة واحدة.",
  "Cooking (kochen): ask Lena if she likes doing it.": "اسأل Lena هل تحب الطبخ kochen.",
  "Swimming (schwimmen): ask Lena if she likes doing it.": "اسأل Lena هل تحب السباحة schwimmen.",
  "It is morning. Your watch shows 8.30. Tell Lena the time.": "الوقت صباحًا، وساعتك تشير إلى 8.30. أخبر Lena بالوقت.",
  "Later in the day: ask Lena the time.": "في وقت لاحق من اليوم، اسأل Lena عن الساعة.",
  "Say when you get up, in one sentence.": "قل متى تنهض من النوم في جملة واحدة.",
  "Friday, 10 o’clock: ask Lena if she has time then.": "اسأل Lena هل لديها وقت يوم الجمعة الساعة العاشرة.",
  "Lena is free then. Agree to the time.": "لدى Lena وقت في ذلك الموعد. وافق عليه.",
  "Say when you have time, in one sentence.": "قل متى لديك وقت في جملة واحدة.",
  "Lena says when her appointment is. Write down the day and the time.": "تقول Lena موعدها. اكتب اليوم والساعة.",
  "It is morning. Your watch shows 7.15. Tell Lena the time.": "الوقت صباحًا، وساعتك تشير إلى 7.15. أخبر Lena بالوقت.",
  "Thursday, 4.15 pm: ask Lena if she has time then.": "اسأل Lena هل لديها وقت يوم الخميس الساعة الرابعة والربع عصرًا.",
  "It is morning. Your watch shows 9.45. Tell Lena the time.": "الوقت صباحًا، وساعتك تشير إلى 9.45. أخبر Lena بالوقت.",
  "Monday, 9.30 am: ask Lena if she has time then.": "اسأل Lena هل لديها وقت يوم الاثنين الساعة التاسعة والنصف صباحًا.",
  "You are hungry. Answer in one sentence.": "أنت جائع. أجب في جملة واحدة.",
  "Order something to drink.": "اطلب شيئًا للشرب.",
  "Order something to eat.": "اطلب شيئًا للأكل.",
  "Tea (Tee): ask Paul politely if they have it.": "اسأل Paul بأدب هل لديهم شاي Tee.",
  "Accept the offer.": "اقبل العرض.",
  "Say no politely.": "ارفض بأدب.",
  "You are thirsty. Answer in one sentence.": "أنت عطشان. أجب في جملة واحدة.",
  "Soup (Suppe): ask Paul politely if they have it.": "اسأل Paul بأدب هل لديهم حساء Suppe.",
  "You are hungry and thirsty. Answer in one sentence.": "أنت جائع وعطشان. أجب في جملة واحدة.",
  "Orange juice (Orangensaft): ask Paul politely if they have it.": "اسأل Paul بأدب هل لديهم عصير برتقال Orangensaft.",
  "Say where you are going.": "قل إلى أين تسافر.",
  "Now another trip, to Berlin: ask Herr Schmidt with a yes/no question whether the train goes there.": "رحلة أخرى إلى Berlin: اسأل Herr Schmidt هل القطار يذهب إلى هناك. ابدأ السؤال بالفعل ليكون جوابه نعم أو لا.",
  "Ask when the train leaves.": "اسأل متى ينطلق القطار.",
  "Ask what the ticket costs.": "اسأل عن ثمن التذكرة.",
  "Herr Schmidt says the price. Write it down.": "يقول Herr Schmidt الثمن. اكتبه.",
  "An announcement. Write down when the train leaves now.": "تسمع إعلانًا. اكتب وقت انطلاق القطار الجديد.",
  "Another announcement. Write down the platform (Gleis).": "تسمع إعلانًا آخر. اكتب رقم الرصيف Gleis.",
  "Now another trip, to Austria (Österreich): ask Herr Schmidt with a yes/no question whether the train goes there.": "رحلة أخرى إلى النمسا Österreich: اسأل Herr Schmidt هل القطار يذهب إلى هناك. ابدأ السؤال بالفعل ليكون جوابه نعم أو لا.",
  "Now another trip, to Cologne (Köln): ask Herr Schmidt with a yes/no question whether the train goes there.": "رحلة أخرى إلى كولونيا Köln: اسأل Herr Schmidt هل القطار يذهب إلى هناك. ابدأ السؤال بالفعل ليكون جوابه نعم أو لا.",
  "Say it in one sentence with „Ich habe …“.": "قل ذلك في جملة واحدة باستعمال Ich habe … .",
  "Now ask Lena what she did yesterday.": "اسأل Lena الآن ماذا فعلت أمس.",
  "Say what you do in the morning, in one sentence.": "قل ما تفعله في الصباح في جملة واحدة.",
  "Say what time you get up, in one sentence.": "قل في أي ساعة تنهض من النوم في جملة واحدة.",
  "Say when you work, in one sentence.": "قل متى تعمل في جملة واحدة.",
  "Saturday: ask Lena a yes/no question about going shopping then.": "اسأل Lena هل تتسوّق يوم السبت. ابدأ السؤال بالفعل ليكون جوابه نعم أو لا.",
  "Say that you are coming along, in one sentence.": "قل إنك سترافقها في جملة واحدة.",
  "Friday: ask Lena a yes/no question about going shopping then.": "اسأل Lena هل تتسوّق يوم الجمعة. ابدأ السؤال بالفعل ليكون جوابه نعم أو لا.",
  "Monday: ask Lena a yes/no question about going shopping then.": "اسأل Lena هل تتسوّق يوم الاثنين. ابدأ السؤال بالفعل ليكون جوابه نعم أو لا.",
  "You are having a party on Saturday. Invite Lena.": "ستقيم حفلة يوم السبت. ادعُ Lena إليها.",
  "Say when your birthday is. A date in numbers is fine.": "قل متى عيد ميلادك. يمكنك كتابة التاريخ بالأرقام.",
  "Now ask Lena when her birthday is.": "اسأل Lena الآن متى عيد ميلادها.",
  "Say who is coming to your party, in one sentence.": "قل من سيأتي إلى حفلتك في جملة واحدة.",
  "Say what you would like as a present.": "قل ما تتمناه هديةً لك.",
  "Wish Lena a nice day.": "تمنَّ لـ Lena يومًا جميلًا.",
  "Say goodbye to Lena.": "ودّع Lena.",
  "Listen and type the sentence.": "استمع ثم اكتب الجملة.",
  "Where does Thomas Vogt live?": "أين يسكن Thomas Vogt؟",
  "How old is Mia?": "كم عمر Mia؟",
  "Which language does Frau Krüger’s husband speak?": "أي لغة يتكلم زوج Frau Krüger؟",
  "Where does Jonas live?": "أين يسكن Jonas؟",
  "True or false, according to the text?": "بحسب النص، هل العبارة صحيحة أم خاطئة؟",
  "Fill the gap with er, sie or es.": "أكمل الفراغ باستعمال er أو sie أو es.",
  "Write the number as a word, in German.": "اكتب العدد بالكلمات بالألمانية.",
  "Thomas Vogt is married. He comes from Austria and speaks English and German. Fill in the form for Thomas Vogt (first name, surname, marital status, languages, country).": "Thomas Vogt متزوج، وهو من النمسا ويتكلم الإنجليزية والألمانية. املأ الاستمارة ببياناته: الاسم الأول، اسم العائلة، الحالة الاجتماعية، اللغات والبلد.",
  "Read the sentence aloud.": "اقرأ الجملة بصوت مسموع.",
  "What is there already?": "ما الموجود بالفعل؟",
  "What is Frau Becker’s phone number?": "ما رقم هاتف Frau Becker؟",
  "Who is a teacher?": "من يعمل معلّمًا؟",
  "Who lives in Berlin?": "من يسكن في Berlin؟",
  "Where does Thomas Vogt come from?": "من أي بلد Thomas Vogt؟",
  "Fill the gap with one word.": "أكمل الفراغ بكلمة واحدة.",
  "Who speaks English?": "من يتكلم الإنجليزية؟",
  "How old is the daughter?": "كم عمر البنت؟",
  "Where is Ben?": "أين Ben؟",
  "Who does not live here?": "من لا يسكن هنا؟",
  "What is the name of Jonas’s mother?": "ما اسم أم Jonas؟",
  "Fill the gap with wir, ihr or sie.": "أكمل الفراغ باستعمال wir أو ihr أو sie.",
  "What is the man called?": "ما اسم الرجل؟",
  "What is not there yet?": "ما الذي لم يصل بعد؟",
  "Where does Thomas come from?": "من أي بلد Thomas؟",
  "Which language does Ben speak with Frau Krüger?": "بأي لغة يتكلم Ben مع Frau Krüger؟",
  "Who speaks three languages?": "من يتكلم ثلاث لغات؟",
  "What does the chair cost?": "ما ثمن الكرسي؟",
  "Where is the key?": "أين المفتاح؟",
  "When is the break?": "متى تكون الاستراحة؟",
  "What costs twelve euros?": "ما الشيء الذي ثمنه اثنا عشر يورو؟",
  "Where is the dictionary?": "أين القاموس؟",
  "Fill the gap with der, die or das.": "أكمل الفراغ باستعمال der أو die أو das.",
  "Fill the gap with the definite article.": "أكمل الفراغ بأداة التعريف المناسبة.",
  "Fill the gap with the indefinite article.": "أكمل الفراغ بأداة التنكير المناسبة.",
  "Write your boss, Frau Berg, a short message: you need a lamp and a chair. Your phone number is 0176 22 44 88. You are in the office at ten o'clock. Open with a greeting and close with a sign-off. Cover three points: what you need; your phone number; when you are in the office.": "اكتب رسالة قصيرة إلى مديرتك Frau Berg: تحتاج إلى مصباح وكرسي. رقم هاتفك 0176 22 44 88. أنت في المكتب الساعة العاشرة. ابدأ بتحية واختم بعبارة وداع. اذكر ما تحتاج إليه ورقم هاتفك ومتى تكون في المكتب.",
  "What colour is the table?": "ما لون الطاولة؟",
  "What is the number?": "ما الرقم؟",
  "What colour is the shelf?": "ما لون الرف؟",
  "What does Thomas need?": "ماذا يحتاج Thomas؟",
  "Fill the gap with den, die or das.": "أكمل الفراغ باستعمال den أو die أو das.",
  "What does Herr Seidel sell?": "ماذا يبيع Herr Seidel؟",
  "Who is a saleswoman?": "من تعمل بائعة؟",
  "What does the mobile phone cost?": "ما ثمن الهاتف المحمول؟",
  "What does Ben need?": "ماذا يحتاج Ben؟",
  "You buy the table and the chair. How much is that together?": "تشتري الطاولة والكرسي. كم ثمنهما معًا؟",
  "Make the sentence negative: fill the gap with one word.": "انفِ الجملة: أكمل الفراغ بكلمة واحدة.",
  "What do the exercise books cost?": "ما ثمن الدفاتر؟",
  "What do you still need?": "ما الذي لا تزال تحتاج إليه؟",
  "Who has Frau Krüger’s number?": "من لديه رقم Frau Krüger؟",
  "You buy a book and a dictionary. How much is that together?": "تشتري كتابًا وقاموسًا. كم ثمنهما معًا؟",
  "When would Ben like to go to the cinema?": "متى يريد Ben الذهاب إلى السينما؟",
  "What would the woman like to eat?": "ماذا تريد المرأة أن تأكل؟",
  "When do you hear music?": "متى تسمع الموسيقى؟",
  "When does Jonas have time?": "متى لدى Jonas وقت؟",
  "When does the café have cake?": "متى تتوفر الكعكة في المقهى؟",
  "Fill the gap with am or um.": "أكمل الفراغ باستعمال am أو um.",
  "Tim Berger is at the café. He would like a table for four people on Thursday at 6 pm. The phone number is 030 66 33 99. Fill in the form (name, day, time, people, phone number).": "Tim Berger في المقهى. يريد طاولة لأربعة أشخاص يوم الخميس الساعة السادسة مساءً. رقم الهاتف 030 66 33 99. املأ الاستمارة: الاسم واليوم والساعة وعدد الأشخاص ورقم الهاتف.",
  "When is everybody off?": "متى يكون الجميع في إجازة؟",
  "What does Sara like doing?": "ماذا تحب Sara أن تفعل؟",
  "What does the wine cost?": "ما ثمن النبيذ؟",
  "On which day is everybody off at two o’clock?": "في أي يوم يكون الجميع متفرّغين الساعة الثانية؟",
  "Who is going to the cinema with Mia?": "من يذهب إلى السينما مع Mia؟",
  "Say this time: fill the gap with one word.": "عبّر عن هذا الوقت: أكمل الفراغ بكلمة واحدة.",
  "When does Herr Seidel have time?": "متى لدى Herr Seidel وقت؟",
  "What does the café not have today?": "ما الذي لا يتوفر في المقهى اليوم؟",
  "Who does not play today?": "من لا يلعب اليوم؟",
  "What would Mia like?": "ماذا تريد Mia؟",
  "Who only wants something to drink?": "من يريد شيئًا للشرب فقط؟",
  "What does the woman drink in the afternoon?": "ماذا تشرب المرأة بعد الظهر؟",
  "When is the appointment?": "متى الموعد؟",
  "What does Thomas do on Sunday?": "ماذا يفعل Thomas يوم الأحد؟",
  "When does Herr Seidel not work?": "متى لا يعمل Herr Seidel؟",
  "What does Herr Vogt do?": "ماذا يفعل Herr Vogt؟",
  "Where is the train to Berlin?": "أين القطار المتجه إلى Berlin؟",
  "When is Jonas coming?": "متى يأتي Jonas؟",
  "When does the man have breakfast?": "متى يتناول الرجل الفطور؟",
  "Where do you buy the ticket?": "أين تشتري التذكرة؟",
  "When does Mia arrive in Bremen?": "متى تصل Mia إلى Bremen؟",
  "Write the yes/no question: the verb comes first.": "اكتب سؤالًا جوابه نعم أو لا، وضع الفعل في البداية.",
  "Write Lena a card: you are cooking at home on Sunday at 4 pm and invite Lena. Lena should bring bread and orange juice. Open with a greeting and close with a sign-off. Cover three points: why you are writing; the day and the time; what Lena should bring.": "اكتب بطاقة إلى Lena: تطبخ في البيت يوم الأحد الساعة الرابعة عصرًا وتدعوها. اطلب منها إحضار الخبز وعصير البرتقال. ابدأ بتحية واختم بعبارة وداع. اذكر سبب الكتابة واليوم والساعة وما يجب أن تحضره Lena.",
  "What does Mia not buy?": "ماذا لا تشتري Mia؟",
  "When is the train in Cologne?": "متى يكون القطار في كولونيا Köln؟",
  "What does the woman do today?": "ماذا تفعل المرأة اليوم؟",
  "Who makes the cake?": "من يصنع الكعكة؟",
  "When is Frau Novak off?": "متى تكون Frau Novak في إجازة؟",
  "What does the ticket to Cologne cost?": "ما ثمن التذكرة إلى كولونيا Köln؟",
  "Who celebrates in July?": "من يحتفل في شهر يوليو؟",
  "How does the woman go to Switzerland?": "كيف تسافر المرأة إلى سويسرا؟",
  "Who is in the office at eleven?": "من يكون في المكتب الساعة الحادية عشرة؟",
  "Who is cooking?": "من يطبخ؟",
  "What does Jonas bring?": "ماذا يحضر Jonas؟",
  "When is Frau Novak in Bremen?": "متى تكون Frau Novak في Bremen؟",
  "When does the man call?": "متى يتصل الرجل؟",
  "Which bus is late?": "أي حافلة متأخرة؟",
  "You would like the trip and the meal. How much is that together?": "تريد الرحلة والوجبة. كم ثمنهما معًا؟"
};

export const FEEDBACK_AR = {
  'practice.numberFormHint': 'راجعوا صيغة العدد: einund… بلا s، وsechzehn وsechzig، وsiebzehn وsiebzig، وdreißig. وتصحّ كتابة dreissig أيضًا.',
  'scene.hear': 'استمع إلى الحوار واقرأه.',
  'scene.meaning': 'اختر الإجابة التي تبيّن معنى الحوار.',
  'scene.say': 'قل الجملة بصوتك. يمكنك سماع النموذج أولًا.',
  'scene.name': 'اكتب اسمك الأول واسم العائلة.',
  'scene.surname': 'اكتب اسم العائلة، ثم انطق كل حرف على حدة.',
  'scene.enterName': 'اكتب اسمك في الخانة لتتدرّب على الجملة باسمك أنت.',
  'speaking.model': 'استمع إلى الجملة النموذجية.',
  'speaking.record': 'اضغط زر التسجيل، ثم قل الجملة.',
  'speaking.retry': 'حاول تسجيل الجملة مرة أخرى.',
  'speaking.stop': 'اضغط لإيقاف التسجيل.',
  'speaking.iSaidIt': 'إذا قلت الجملة بصوتك، اضغط «قلتُها». هذا تأكيد منك، وليس تقييمًا آليًا.',
  'speaking.fallback.no_mic': 'التسجيل غير متاح هنا. قل الجملة بصوتك، ثم أكّد أنك قلتها.',
  'speaking.fallback.signed_out': 'لتقييم التسجيل، سجّل الدخول. يمكنك الآن قول الجملة وتأكيد أنك قلتها.',
  'speaking.fallback.limit': 'التقييم الصوتي غير متاح الآن بسبب حدّ الاستخدام. قل الجملة وأكّد أنك قلتها.',
  'speaking.fallback.server': 'تعذّر تقييم التسجيل. قل الجملة بصوتك، ثم أكّد أنك قلتها.',
  'writing.editRetry': 'عدّل نصّك ثم أرسله مرة أخرى. لم يُقيَّم النص لغويًا بعد.',
  "check.fault.german": "أجب بالألمانية.",
  "check.fault.address": "راجع صيغة المخاطبة: هل الموقف رسمي أم بين أصدقاء؟",
  "check.fault.article": "راجع الكلمة قبل الاسم مثل der, die, das, ein, mein ونهايتها.",
  "check.fault.verb": "راجع الفعل ونهايته ليوافق الفاعل.",
  "check.fault.order": "راجع ترتيب الكلمات.",
  "check.fault.missing": "هناك كلمة ناقصة.",
  "check.fault.extra": "هناك كلمة زائدة.",
  "check.fault.word": "إحدى الكلمات لا تناسب هذا الموضع.",
  "check.fault.task": "اقرأ المطلوب مرة أخرى، ثم أجب عنه.",
  "check.fault.sentence": "أجب بجملة كاملة.",
  "check.fault.spelling": "استمع مرة أخرى وراجع كل حرف.",
  "check.fault.heard": "استمع مرة أخرى.",
  "check.beyond": "لم نتمكن من التحقق من هذه الصياغة. أجب مرة أخرى وابدأ بالكلمات أدناه.",
  "check.beyond.end": "لم نتمكن من التحقق من هذه الصياغة أيضًا. هذا جواب الدرس:",
  "check.beyond.started": "بداية جوابك صحيحة، لكننا لم نتمكن من التحقق من الباقي. هكذا يقول الدرس:",
  "check.unchecked": "بقية جملتك صحيحة. الكلمة {word} غير معروفة في هذا المقرر، لذلك لم نتحقق منها ولا من أداتها.",
  "feedback.typo": "اقتربت من الجواب؛ يوجد خطأ كتابي بسيط. صحّحه وحاول مرة أخرى.",
  "feedback.typo.case": "تبدأ الجملة وكل الأسماء في الألمانية بحرف كبير.",
  "otter.retry": "ليس صحيحًا بعد. لديك محاولة أخرى؛ راجع التلميح ثم أجب.",
  "otter.check.missed": "انظر إلى الجواب بهدوء، ثم نكمل معًا.",
  "feedback.correctIs": "الجواب الصحيح هو:",
  "feedback.correct": "صحيح.",
  "check.example": "هذا مثال لجواب ممكن.",
  "check.letters": "يمكنك إظهار أسماء الحروف. بعد إظهارها يكون جوابك تدريبًا، ولا يُحسب دليلًا على فهم المسموع.",
  "check.notHeard": "جوابك صحيح، لكن الصوت لم يُشغَّل بنجاح. هذا تدريب، ولا يُحسب دليلًا على فهم المسموع.",
  "check.practised": "جوابك صحيح بعد إظهار الحروف. هذا تدريب بمساعدة، وليس دليلًا على القدرة.",
  "check.typeInstead": "يمكنك كتابة جوابك بدل الكلام.",
  "audio.skipItem": "إذا لم تسمع الصوت، تجاوز هذا السؤال. لن يُحسب صحيحًا ولا خاطئًا."
};

/** Optional Arabic help keyed by the complete English task, not a third interface language. */
export function taskArabic(taskEn = '') {
  if (TASKS_AR[taskEn] || INSTRUCTION_AR[taskEn]) return TASKS_AR[taskEn] || INSTRUCTION_AR[taskEn];
  const generated = generatedTaskArabic(taskEn);
  if (generated) return generated;
  let m = taskEn.match(/^Fill the gap with the right form of “(.+)”\.$/u);
  if (m) return `أكمل الفراغ بالصيغة المناسبة للفعل ${m[1]}.`;
  m = taskEn.match(/^Fill the gap with the word that goes with “(.+)”\.$/u);
  if (m) return `أكمل الفراغ بالكلمة التي تناسب ${m[1]}.`;
  m = taskEn.match(/^Build the (sentence|question)\. Begin with “(.+)”\.$/u);
  if (m) return `رتّب الكلمات لتكوين ${m[1] === 'question' ? 'سؤال' : 'جملة'}. ابدأ بـ ${m[2]}.`;
  return null;
}
/** Translate complete generated commands by grammar, including every appended constraint. */
function generatedTaskArabic(source) {
  let text = source;
  const suffixes = [
    [' Write the complete sentence, not just the missing word.', 'اكتبوا الجملة كاملة، وليس الكلمة الناقصة فقط.'],
    [' Use one word in the gap.', 'استعملوا كلمة واحدة في الفراغ.'],
    [' Use the present tense (Präsens).', 'استعملوا زمن الحاضر Präsens.'],
    [' Use Perfekt.', 'استعملوا زمن الماضي Perfekt.'],
  ];
  const tail = [];
  let changed = true;
  while (changed) {
    changed = false;
    for (const [en, ar] of suffixes) if (text.endsWith(en)) {
      text = text.slice(0, -en.length); tail.unshift(ar); changed = true; break;
    }
  }
  let translated = INSTRUCTION_AR[text] || TASKS_AR[text];
  let m;
  if (!translated && (m = text.match(/^Build the sentence in the (present|perfect|imperative) tense \(([^)]+)\)\. Start with “([^”]+)”\. Begin with “\3”\.(?: Put “([^”]+)” before “([^”]+)”\.)?$/u))) {
    translated = `كوّنوا الجملة باستعمال ${m[2]}، وابدؤوا بـ ${m[3]}.${m[4] ? ` ضعوا ${m[4]} قبل ${m[5]}.` : ''}`;
  }
  if (!translated && (m = text.match(/^Write (\d+) as one German number word\.$/u))) translated = `اكتبوا العدد ${m[1]} بكلمة ألمانية واحدة.`;
  if (!translated && (m = text.match(/^Complete the (definite|indefinite) article for (.+?)( as the subject)?\.$/u))) translated = `أكملوا ${m[1] === 'definite' ? 'أداة التعريف' : 'أداة التنكير'} للاسم ${m[2]}${m[3] ? ' عندما يكون فاعلًا' : ''}.`;
  if (!translated && (m = text.match(/^Complete the definite article after (.+)\.$/u))) translated = `أكملوا أداة التعريف بعد ${m[1]}.`;
  if (!translated && (m = text.match(/^Complete (.+) in the present tense\.$/u))) translated = `أكملوا تصريف الفعل ${m[1]} في الحاضر Präsens.`;
  if (!translated && (m = text.match(/^Complete the perfect participle of (.+)\.$/u))) translated = `أكملوا صيغة Partizip II للفعل ${m[1]}.`;
  if (!translated && (m = text.match(/^Complete (.+) as the perfect auxiliary\.$/u))) translated = `أكملوا تصريف ${m[1]} بوصفه الفعل المساعد في Perfekt.`;
  if (!translated && (m = text.match(/^Use the formal Sie imperative of (.+?)(; Sie is already printed)?\.$/u))) translated = `استعملوا فعل الأمر من ${m[1]} بصيغة المخاطبة الرسمية Sie.${m[2] ? ' الضمير Sie مكتوب بالفعل.' : ''}`;
  const negations = {
    'the statement about the computer': 'الجملة عن الحاسوب',
    'the need for a pillow': 'الحاجة إلى وسادة',
    'the statement that this is a bathroom': 'الجملة التي تقول إن هذا حمّام',
    'the location of the mirror': 'المكان المذكور للمرآة',
    'having a discount': 'الحصول على تخفيض',
    'the colour of the curtain': 'اللون المذكور للستارة',
    'having a mirror in the room': 'وجود مرآة في الغرفة',
    'the location of the entrance': 'المكان المذكور للمدخل',
    'the price of the lamp': 'الثمن المذكور للمصباح',
    'having time on Tuesday': 'وجود وقت يوم الثلاثاء',
    'the arrival of the bus': 'وصول الحافلة',
    'having a car': 'امتلاك سيارة',
    'the statement that the cupboard is new': 'الجملة التي تقول إن الخزانة جديدة',
    'the need for a bill': 'الحاجة إلى فاتورة',
    'the statement that the coffee is cold': 'الجملة التي تقول إن القهوة باردة',
    'having a balcony': 'وجود شرفة',
  };
  if (!translated && (m = text.match(/^Negate (.+)\.$/u)) && negations[m[1]]) translated = `انفوا ${negations[m[1]]}.`;
  const questions = {
    'the time of the excursion': 'موعد الرحلة', 'the location of the film on Friday': 'مكان عرض الفيلم يوم الجمعة',
    'the destination of the bus': 'وجهة الحافلة', 'which person is coming': 'الشخص الذي سيأتي',
    'the reason': 'السبب', 'the direction': 'الاتجاه', frequency: 'عدد مرات حدوث الشيء', duration: 'المدة',
  };
  if (!translated && (m = text.match(/^Ask about (.+)\.$/u)) && questions[m[1]]) translated = `اسألوا عن ${questions[m[1]]}.`;
  if (!translated && text === 'Ask which person is coming.') translated = 'اسألوا من سيأتي.';
  return translated ? [translated, ...tail].join(' ') : null;
}

export function feedbackArabic(key, values = {}) {
  return (FEEDBACK_AR[key] || '').replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '');
}

/** Instruction and each content point, in one closed disclosure in lessons and checkpoints. */
export function writingArabic(task = {}) {
  const instruction = WRITING_INSTRUCTIONS_AR[task.taskDe] || taskArabic(task.taskEn);
  if (!instruction) return null;
  const points = task.kind === 'formular' ? task.fields : task.leitpunkte;
  return [instruction, ...(points || []).map((point) => WRITING_POINTS_AR[point] ? point + ': ' + WRITING_POINTS_AR[point] : null)];
}
