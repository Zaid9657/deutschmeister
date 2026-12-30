// One new decision, then a short, ungraded piece of German. The optional
// examples model possible answers. No typed sentence is sent for grading.
const beginnerTasks = {
  'Ich bin Anna': say => ({
    intro: true,
    prompt: say('At reception you hear “Wo wohnen Sie?” Which answer fits?', 'Am Empfang hören Sie „Wo wohnen Sie?“ Welche Antwort passt?', 'سألك موظف الاستقبال «Wo wohnen Sie?» أي جواب يناسب السؤال؟'),
    choices: ['Ich heiße Samir.', 'Ich wohne in Köln.', 'Ich komme aus Italien.'],
    answer: 1,
    hint: say('Look for where the person lives now.', 'Gesucht ist der aktuelle Wohnort.', 'السؤال عن مكان السكن الحالي.'),
    task: say('Anna introduced herself. Now give your name and where you live in two sentences. You can invent both.', 'Stellen Sie sich wie Anna in zwei Sätzen vor. Name und Wohnort dürfen erfunden sein.', 'قرأت كيف عرّفت آنا بنفسها. عرّف بنفسك بجملتين، اذكر اسمك ومكان سكنك. يمكنك اختراع الاسمين.'),
    model: 'Ich heiße Noor. Ich wohne in Hamburg.',
  }),
  'Meine Familie': say => ({
    prompt: say('Mia is Tom’s sister. How does Tom introduce her?', 'Mia ist Toms Schwester. Wie stellt Tom sie vor?', 'ميا أخت توم. كيف يعرّف توم بها؟'),
    choices: ['Das ist meine Schwester.', 'Das ist mein Bruder.', 'Das ist meine Mutter.'],
    answer: 0,
    hint: say('Look for the female sibling.', 'Gesucht ist das weibliche Geschwisterkind.', 'ابحث عن كلمة «أخت».'),
    task: say('Introduce one family member and their job.', 'Stellen Sie ein Familienmitglied mit Beruf vor.', 'عرّف بشخص من عائلة واذكر مهنته.'),
    model: 'Das ist mein Bruder. Er ist Lehrer.',
    lesson: 3,
  }),
  'Mein Tag': say => ({
    prompt: say('Your shift starts at eight. The ride takes half an hour. When must you leave at the latest?', 'Ihre Schicht beginnt um acht. Die Fahrt dauert eine halbe Stunde. Wann müssen Sie spätestens losfahren?', 'تبدأ مناوبتك الساعة الثامنة. الطريق يستغرق نصف ساعة. متى عليك الخروج على أبعد تقدير؟'),
    choices: ['7:00', '8:30', '7:30'], answer: 2,
    hint: say('Count back 30 minutes from eight.', 'Rechnen Sie von acht Uhr 30 Minuten zurück.', 'ارجع من الساعة الثامنة ثلاثين دقيقة.'),
    task: say('Say when you leave and when you start work.', 'Sagen Sie, wann Sie losfahren und wann Sie anfangen.', 'اذكر متى تنطلق ومتى تبدأ العمل.'),
    model: 'Ich fahre um halb acht los. Um acht fange ich an.',
    lesson: 11,
  }),
  'Das Wetter heute': say => ({
    prompt: say('You hear “Es regnet.” What keeps you dry?', 'Sie hören „Es regnet.“ Was hält Sie trocken?', 'سمعت «Es regnet». ماذا يحميك من البلل؟'),
    choices: ['Eine Sonnenbrille', 'Ein Regenschirm', 'Ein Ball'], answer: 1,
    hint: say('Look for a word that starts with Regen.', 'Achten Sie auf das Wort Regen.', 'ابحث عن كلمة تبدأ بـ Regen.'),
    task: say('Describe the weather and suggest one activity.', 'Beschreiben Sie das Wetter und schlagen Sie eine Aktivität vor.', 'صِف الطقس واقترح نشاطًا واحدًا.'),
    model: 'Heute scheint die Sonne. Gehen wir in den Park?',
  }),
  'Meine Stadt': say => ({
    prompt: say('You need a train ticket. Where do you go?', 'Sie brauchen eine Fahrkarte für den Zug. Wohin gehen Sie?', 'تحتاج تذكرة قطار. إلى أين تذهب؟'),
    choices: ['Zur Apotheke', 'Zur Bäckerei', 'Zum Bahnhof'], answer: 2,
    hint: say('Find the place where trains stop.', 'Suchen Sie den Ort, an dem Züge halten.', 'ابحث عن المكان الذي تتوقف فيه القطارات.'),
    task: say('Ask a passerby where the station is.', 'Fragen Sie einen Passanten nach dem Bahnhof.', 'اسأل أحد المارة عن مكان المحطة.'),
    model: 'Entschuldigung, wo ist der Bahnhof?',
    listening: 3, lesson: 10,
  }),
  'Farben und Kleidung': say => ({
    prompt: say('The child is wearing a yellow jacket. Which label matches?', 'Das Kind trägt eine gelbe Jacke. Welches Schild passt?', 'يرتدي الطفل سترة صفراء. أي بطاقة تصفها؟'),
    choices: ['Jacke · gelb', 'Jacke · grün', 'Hemd · gelb'], answer: 0,
    hint: say('Match the colour and the item.', 'Achten Sie auf Farbe und Kleidungsstück.', 'طابق نوع القطعة ولونها معًا.'),
    task: say('Describe two items of clothing by colour.', 'Beschreiben Sie die Farbe von zwei Kleidungsstücken.', 'صِف لون قطعتين من الملابس.'),
    model: 'Mein Hemd ist weiß. Meine Hose ist blau.',
    lesson: 5,
  }),
  'Das Frühstück': say => ({
    prompt: say('You want tea with lemon. Which order fits?', 'Sie möchten Tee mit Zitrone. Welche Bestellung passt?', 'تريد شايًا بالليمون. ماذا تطلب؟'),
    choices: ['Kaffee mit Milch', 'Tee mit Milch', 'Tee mit Zitrone'], answer: 2,
    hint: say('Check the drink and what goes in it.', 'Achten Sie auf das Getränk und die Zutat.', 'انتبه للمشروب ولما يُضاف إليه.'),
    task: say('Order a drink and politely decline milk.', 'Bestellen Sie ein Getränk und lehnen Sie Milch höflich ab.', 'اطلب مشروبًا وارفض الحليب بأدب.'),
    model: 'Einen Tee, bitte. Nein danke, keine Milch.',
    listening: 2, lesson: 9,
  }),
  'Anzeigen lesen (wie in der Prüfung, Teil 2)': say => ({
    prompt: say('You need a flat in Bremen for under 600 euros. Which one fits?', 'Sie suchen eine Wohnung in Bremen für unter 600 Euro. Welche passt?', 'تبحث عن شقة في بريمن بأقل من ٦٠٠ يورو. أيّها تناسبك؟'),
    choices: ['Bremen · 620', 'Bremen · 580', 'Berlin · 550'], answer: 1,
    hint: say('Check the city first, then the rent.', 'Prüfen Sie zuerst den Ort, dann die Miete.', 'تحقّق من المدينة أولًا ثم من الإيجار.'),
    task: say('Ask whether the flat is still available and when you can see it.', 'Fragen Sie, ob die Wohnung noch frei ist und wann Sie sie besichtigen können.', 'اسأل إن كانت الشقة متاحة ومتى يمكنك معاينتها.'),
    model: 'Ist die Wohnung noch frei? Wann kann ich sie sehen?',
  }),
  'Schilder und Aushänge (wie in der Prüfung, Teil 3)': say => ({
    prompt: say('A shop opens on Mondays from 9 to 13. When can you shop on Monday?', 'Ein Geschäft öffnet montags von 9 bis 13 Uhr. Wann können Sie am Montag einkaufen?', 'يفتح متجر يوم الإثنين من الساعة ٩ حتى ١٣. متى يمكنك التسوق يوم الإثنين؟'),
    choices: ['8:45', '13:15', '12:30'], answer: 2,
    hint: say('Look for a time between opening and closing.', 'Suchen Sie eine Uhrzeit zwischen Öffnung und Schließung.', 'اختر وقتًا بين الفتح والإغلاق.'),
    task: say('Ask whether the shop opens on Saturday.', 'Fragen Sie, ob das Geschäft am Samstag öffnet.', 'اسأل إن كان المتجر يفتح يوم السبت.'),
    model: 'Haben Sie am Samstag geöffnet?',
  }),
  'Eine E-Mail lesen (wie in der Prüfung, Teil 1)': say => ({
    prompt: say('Your new class meets on Tuesdays and Fridays. Which diary entry fits?', 'Ihr neuer Kurs ist dienstags und freitags. Welcher Eintrag stimmt?', 'دورتك الجديدة يومي الثلاثاء والجمعة. أي تدوينة صحيحة؟'),
    choices: ['Di. und Fr.', 'Mo. und Mi.', 'Do. und Fr.'], answer: 0,
    hint: say('Tuesday is Dienstag, abbreviated Di.', 'Dienstag wird mit Di. abgekürzt.', 'اختصار الثلاثاء بالألمانية هو Di.'),
    task: say('Write a short message with the two class days.', 'Schreiben Sie eine kurze Nachricht mit beiden Kurstagen.', 'اكتب رسالة قصيرة تذكر فيها يومَي الدورة.'),
    model: 'Hallo Sara, mein Kurs ist am Dienstag und am Freitag. Viele Grüße, Lea',
  }),
  'Der erste Tag im Büro': say => ({
    prompt: say('Your new colleague says “Die Pause ist um zwei.” Which time is that in the afternoon?', 'Ihr Kollege sagt „Die Pause ist um zwei.“ Welche Uhrzeit ist am Nachmittag gemeint?', 'يقول زميلك «Die Pause ist um zwei». أي وقت يقصد بعد الظهر؟'),
    choices: ['12:00', '14:00', '16:00'], answer: 1,
    hint: say('Count forward two hours from noon.', 'Rechnen Sie ab Mittag zwei Stunden weiter.', 'أضف ساعتين إلى الظهر.'),
    task: say('Ask your colleague when the break starts.', 'Fragen Sie Ihren Kollegen, wann die Pause beginnt.', 'اسأل زميلك متى تبدأ الاستراحة.'),
    model: 'Entschuldigung, wann ist die Pause?',
    lesson: 6,
  }),
};

// The prompts are original follow-up situations. None of the sample
// replies is a quotation from, or a graded answer to, the source passage.
// Use the task built for the actual level and title. An unknown title still
// has the generic application below, without guessing at its contents.
const assignments = new Map([
  ['a1.2/Meine Hobbys', {
    prompt: [
      'Invite a friend to join your hobby. Give a day and a time.',
      'Laden Sie jemanden zu Ihrem Hobby ein. Nennen Sie Tag und Uhrzeit.',
      'ادعُ صديقًا لممارسة هوايتك. حدّد اليوم والساعة.',
    ],
    model: 'Ich spiele am Freitag um vier Fußball. Kommst du mit?',
  }],
  ['a1.2/Essen und Trinken', {
    prompt: [
      'Order a meal and a drink. Say what you want to leave out.',
      'Bestellen Sie ein Essen und ein Getränk. Sagen Sie, was Sie weglassen möchten.',
      'اطلب وجبة ومشروبًا واذكر شيئًا لا تريده في الوجبة.',
    ],
    model: 'Eine Pizza ohne Zwiebeln und ein Wasser, bitte.',
  }],
  ['a1.2/Einkaufen in Deutschland', {
    prompt: [
      'Ask for the price of an item. Then ask if you can pay by card.',
      'Fragen Sie nach einem Preis und nach der Möglichkeit, mit Karte zu zahlen.',
      'اسأل عن سعر سلعة ثم اسأل إن كان بإمكانك الدفع بالبطاقة.',
    ],
    model: 'Wie viel kostet die Tasche? Kann ich mit Karte zahlen?',
  }],
  ['a1.2/Meine Wohnung', {
    prompt: [
      'Describe one room. Say where two pieces of furniture are.',
      'Beschreiben Sie ein Zimmer. Wo stehen zwei Möbelstücke?',
      'صِف غرفة وحدّد مكان قطعتين من الأثاث.',
    ],
    model: 'Im Wohnzimmer steht ein Sofa am Fenster. Der Tisch steht vor dem Sofa.',
  }],
  ['a1.2/Eine E-Mail an eine Freundin', {
    prompt: [
      'Write two lines to a friend. Thank her and ask when she can visit.',
      'Schreiben Sie einer Freundin zwei Zeilen. Danken Sie ihr und fragen Sie nach einem Besuch.',
      'اكتب سطرين لصديقة تشكرها فيهما وتسألها متى تستطيع زيارتك.',
    ],
    model: 'Liebe Mia, danke für deine Mail! Wann kommst du zu mir?',
  }],
  ['a1.2/Am Wochenende', {
    prompt: [
      'You are busy on Saturday. Suggest a time and an activity for Sunday.',
      'Am Samstag haben Sie keine Zeit. Schlagen Sie für Sonntag eine Uhrzeit und eine Aktivität vor.',
      'أنت مشغول السبت. اقترح موعدًا ونشاطًا ليوم الأحد.',
    ],
    model: 'Am Samstag arbeite ich. Gehen wir am Sonntag um zehn schwimmen?',
  }],
  ['a1.2/Beim Bäcker', {
    prompt: [
      'Buy three rolls. Ask for one more item and the total.',
      'Kaufen Sie drei Brötchen. Bestellen Sie noch etwas und fragen Sie nach dem Gesamtpreis.',
      'اشترِ ثلاث قطع خبز صغيرة. أضف صنفًا آخر واسأل عن المجموع.',
    ],
    model: 'Drei Brötchen und ein Stück Kuchen, bitte. Was kostet alles zusammen?',
  }],
  ['a1.2/Zwei kurze E-Mails (wie in der Prüfung, Teil 1)', {
    prompt: [
      'Imagine two invitations at the same time. Accept one and politely decline the other.',
      'Zwei Einladungen sind zur selben Zeit. Sagen Sie einmal zu und einmal freundlich ab.',
      'وصلتك دعوتان في الوقت نفسه. اقبل إحداهما واعتذر بلطف عن الثانية.',
    ],
    model: 'Danke, ich komme gern! / Es tut mir leid, ich habe schon einen Termin.',
  }],
  ['a1.2/Anzeigen zu Wohnen und Arbeit (wie in der Prüfung, Teil 2)', {
    prompt: [
      'You like a flat in an advert. Ask about the rent and a viewing.',
      'Eine Wohnung gefällt Ihnen. Fragen Sie nach der Miete und einem Besichtigungstermin.',
      'أعجبتك شقة في إعلان. اسأل عن الإيجار وموعد للمعاينة.',
    ],
    model: 'Wie hoch ist die Miete? Kann ich die Wohnung am Freitag sehen?',
  }],
  ['a2.1/Meine Reise nach Wien', {
    prompt: [
      'Plan an afternoon in Vienna for a guest. Pick one stop and explain why.',
      'Planen Sie für einen Gast einen Nachmittag in Wien. Begründen Sie ein Ausflugsziel.',
      'خطّط لفترة بعد الظهر في فيينا لضيف. اختر مكانًا واذكر سبب اختيارك.',
    ],
    model: 'Wir gehen in ein Kaffeehaus, weil du gern Kuchen probierst.',
  }],
  ['a2.1/Beim Arzt', {
    prompt: [
      'Call the practice. Say why you need an appointment and when you are free.',
      'Rufen Sie in der Praxis an. Nennen Sie einen Grund und einen möglichen Termin.',
      'اتصل بالعيادة. اذكر سبب الموعد ومتى تكون متفرغًا.',
    ],
    model: 'Ich habe seit gestern Ohrenschmerzen. Haben Sie morgen Vormittag einen Termin frei?',
  }],
  ['a2.1/Mein Beruf als Softwareentwickler', {
    prompt: [
      'Explain your work to a new colleague. Describe one task and ask a question.',
      'Erklären Sie einem neuen Kollegen eine Aufgabe und stellen Sie ihm eine Frage.',
      'اشرح لزميل جديد مهمة من عملك ثم اطرح عليه سؤالًا.',
    ],
    model: 'Ich teste unsere App und schreibe Fehler auf. Welche Aufgaben übernimmst du?',
  }],
  ['a2.1/Unterwegs in der Stadt', {
    prompt: [
      'The bus is late. Give a visitor a walking route in two steps.',
      'Der Bus kommt zu spät. Erklären Sie einem Gast den Fußweg in zwei Schritten.',
      'تأخرت الحافلة. صِف لزائر طريق المشي في خطوتين.',
    ],
    model: 'Gehen Sie bis zur Ampel. Biegen Sie dort nach links ab.',
  }],
  ['a2.1/Ein Abend im Restaurant', {
    prompt: [
      'You ordered soup and got a salad. Explain politely and ask for the right dish.',
      'Sie haben Suppe bestellt und Salat bekommen. Bitten Sie höflich um das richtige Gericht.',
      'طلبت حساءً ووصلك طبق سلطة. اشرح ما حصل واطلب طبقك بلطف.',
    ],
    model: 'Entschuldigung, ich hatte eine Suppe bestellt. Könnten Sie mir bitte die Suppe bringen?',
  }],
  ['a2.1/Der Sportverein', {
    prompt: [
      'Ask a club about a trial session, the time and what to bring.',
      'Fragen Sie nach einem Probetraining, der Uhrzeit und der Ausrüstung.',
      'اسأل النادي عن تدريب تجريبي وموعده وما يجب إحضاره.',
    ],
    model: 'Kann ich einmal mittrainieren? Wann beginnt das Training und was brauche ich dafür?',
  }],
  ['a2.1/Ein Besuch auf dem Wochenmarkt', {
    prompt: [
      'You want to cook for two people. Buy two ingredients by weight.',
      'Sie kochen für zwei Personen. Kaufen Sie zwei Zutaten mit Gewichtsangaben.',
      'تطبخ لشخصين. اطلب مكوّنين وحدّد الوزن لكل منهما.',
    ],
    model: 'Ich hätte gern ein halbes Kilo Kartoffeln und 300 Gramm Pilze.',
  }],
  ['a2.1/Lesen Teil 1: Ein Zeitungstext (wie in der Prüfung)', {
    prompt: [
      'Give the newspaper story a new headline. Which detail supports it?',
      'Geben Sie dem Artikel eine neue Überschrift. Welches Detail passt dazu?',
      'ضع عنوانًا جديدًا للخبر. أي تفصيل من النص يدعم العنوان؟',
    ],
    model: 'Meine Überschrift lautet „…“. Dazu passt die Stelle „…“.',
  }],
  ['a2.1/Lesen Teil 3: Eine E-Mail (wie in der Prüfung)', {
    prompt: [
      'Reply to the sender. Refer to one detail and ask a follow-up question.',
      'Antworten Sie auf die E-Mail. Greifen Sie ein Detail auf und fragen Sie nach.',
      'اكتب ردًا على الرسالة. اذكر تفصيلًا ورد فيها واطلب توضيحًا.',
    ],
    model: 'Danke für Ihre Nachricht zu … . Könnten Sie mir noch sagen, ob …?',
  }],
  ['a2.2/Ein unvergessliches Erlebnis', {
    prompt: [
      'Tell a friend what surprised you on a trip and how you reacted.',
      'Erzählen Sie, was Sie auf einer Reise überrascht hat und wie Sie reagiert haben.',
      'احكِ لصديق عن مفاجأة في رحلة وكيف تصرّفت.',
    ],
    model: 'Plötzlich fing es an zu schneien. Wir sind in ein kleines Café gelaufen.',
  }],
  ['a2.2/Meine Pläne für die Zukunft', {
    prompt: [
      'Choose a goal for next year. Explain what you will do this week to reach it.',
      'Wählen Sie ein Ziel fürs nächste Jahr. Was tun Sie schon diese Woche dafür?',
      'اختر هدفًا للسنة المقبلة. ماذا ستفعل هذا الأسبوع لتقترب منه؟',
    ],
    model: 'Nächstes Jahr möchte ich in Berlin studieren. Deshalb suche ich diese Woche einen Sprachkurs.',
  }],
  ['a2.2/Wahre Freundschaft', {
    prompt: [
      'A friend has to move unexpectedly. Offer two specific kinds of help.',
      'Ein Freund muss plötzlich umziehen. Bieten Sie ihm zwei konkrete Hilfen an.',
      'صديقك مضطر للانتقال فجأة. اعرض عليه طريقتين محدّدتين للمساعدة.',
    ],
    model: 'Ich kann dir am Freitag beim Packen helfen. Am Samstag leihe ich dir mein Auto.',
  }],
  ['a2.2/Wohnungssuche in Deutschland', {
    prompt: [
      'Write to a landlord. Introduce yourself and ask what the rent includes.',
      'Stellen Sie sich einem Vermieter vor und fragen Sie, was in der Miete enthalten ist.',
      'عرّف بنفسك لصاحب شقة واسأله عمّا يشمله الإيجار.',
    ],
    model: 'Ich bin Studentin und suche ab Mai eine Wohnung. Sind die Heizkosten in der Miete enthalten?',
  }],
  ['a2.2/Medien und Nachrichten', {
    prompt: [
      'You receive a surprising headline. Ask two questions before sharing it.',
      'Eine Meldung überrascht Sie. Stellen Sie vor dem Weiterleiten zwei Fragen.',
      'وصلك خبر مفاجئ. اطرح سؤالين قبل مشاركته.',
    ],
    model: 'Wer hat die Meldung veröffentlicht? Wann ist das Foto entstanden?',
  }],
  ['a2.2/Deutsche Kultur und Traditionen', {
    prompt: [
      'Describe a custom to a visitor and explain how to take part.',
      'Erklären Sie einem Gast einen Brauch. Wie kann er mitmachen?',
      'اشرح عادة لزائر وبيّن له كيف يمكنه المشاركة.',
    ],
    model: 'Beim Wichteln bekommt jeder ein kleines Geschenk. Zieh zuerst einen Namen aus der Schachtel.',
  }],
  ['a2.2/Feste und Feiertage in Deutschland', {
    prompt: [
      'Invite your neighbours to a celebration. Explain when it starts and what to bring.',
      'Laden Sie Ihre Nachbarn zu einem Fest ein. Wann geht es los und was sollen sie mitbringen?',
      'ادعُ جيرانك لاحتفال وحدّد بدايته وما عليهم إحضاره.',
    ],
    model: 'Unser Sommerfest beginnt um fünf im Hof. Bringt bitte etwas für das Buffet mit.',
  }],
  ['a2.2/Gesund leben', {
    prompt: [
      'Describe a habit you want to change and suggest a shared activity.',
      'Beschreiben Sie eine Gewohnheit, die Sie ändern wollen. Schlagen Sie eine gemeinsame Aktivität vor.',
      'صِف عادة تريد تغييرها واقترح نشاطًا مشتركًا.',
    ],
    model: 'Ich sitze abends oft lange am Computer. Wollen wir nach dem Essen zusammen spazieren gehen?',
  }],
  ['a2.2/Lesen Teil 2: Eine Informationstafel (wie in der Prüfung)', {
    prompt: [
      'Guide a visitor using the information board. Quote the entry that helped you.',
      'Helfen Sie einem Gast mit der Tafel. Zitieren Sie den passenden Eintrag.',
      'استخدم لوحة المعلومات لإرشاد زائر. انقل العبارة التي استندت إليها.',
    ],
    model: 'Sie suchen …? Auf der Tafel steht „…“. Gehen Sie deshalb zu … .',
  }],
  ['a2.2/Lesen Teil 4: Anzeigen zuordnen (wie in der Prüfung)', {
    prompt: [
      'Pick a situation with no suitable advert. Name the missing requirement and write a new advert.',
      'Wählen Sie einen Fall ohne passende Anzeige. Welche Bedingung fehlt? Schreiben Sie eine passende Anzeige.',
      'اختر حالة لا يناسبها أي إعلان. ما الشرط الناقص؟ اكتب إعلانًا يلبي الحاجة.',
    ],
    model: 'Gesucht wird … . In den Anzeigen fehlt … . Mein Vorschlag für eine Anzeige lautet „…“.',
  }],
  ['b1.1/Die Kunst der Diskussion', {
    prompt: [
      'A colleague disagrees. Restate their view fairly before proposing a compromise.',
      'Geben Sie den Einwand einer Kollegin fair wieder. Schlagen Sie dann einen Kompromiss vor.',
      'أعد صياغة اعتراض زميلة بإنصاف ثم اقترح حلًا وسطًا.',
    ],
    model: 'Du möchtest mehr Zeit für die Vorbereitung. Wie wäre es, wenn wir heute nur die Themen festlegen?',
  }],
  ['b1.1/Umwelt und Nachhaltigkeit', {
    prompt: [
      'Propose a change for your building. Explain who would do what and why.',
      'Schlagen Sie eine Änderung im Haus vor. Wer könnte was übernehmen und warum?',
      'اقترح تغييرًا في بنايتك. من يتولّى أي مهمة ولماذا؟',
    ],
    model: 'Wir könnten ein Regal für gebrauchte Dinge aufstellen. Ich würde es betreuen, damit weniger im Müll landet.',
  }],
  ['b1.1/Work-Life-Balance: Ein Balanceakt', {
    prompt: [
      'Write a polite response to a late meeting request. Set a boundary and offer another time.',
      'Reagieren Sie höflich auf eine späte Besprechung. Setzen Sie eine Grenze und bieten Sie eine Alternative an.',
      'ردّ بلطف على طلب اجتماع متأخر. وضّح حدود وقتك واقترح بديلًا.',
    ],
    model: 'Nach 18 Uhr bin ich für meine Familie da. Können wir den Termin auf morgen früh verschieben?',
  }],
  ['b1.1/Lebenslanges Lernen', {
    prompt: [
      'Choose a skill and propose a learning routine with a way to check progress.',
      'Wählen Sie eine Fähigkeit. Entwerfen Sie einen Lernplan mit einer Erfolgskontrolle.',
      'اختر مهارة واقترح روتينًا لتعلّمها وطريقة لفحص التقدّم.',
    ],
    model: 'Ich übe jeden Morgen zehn Minuten Französisch. Jeden Freitag nehme ich eine kurze Nachricht auf und vergleiche sie mit der letzten.',
  }],
  ['b1.1/Zusammenleben in einer vielfältigen Gesellschaft', {
    prompt: [
      'Plan a neighbourhood event. Explain how newcomers can take part from the start.',
      'Planen Sie ein Nachbarschaftstreffen. Wie können neue Bewohner von Anfang an mitmachen?',
      'خطّط للقاء في الحي. كيف تتيح للسكان الجدد المشاركة من البداية؟',
    ],
    model: 'Wir sammeln schon vor dem Treffen Fragen in mehreren Sprachen. So können auch neue Nachbarn die Themen mitbestimmen.',
  }],
  ['b1.1/Technologie im Alltag: Fluch oder Segen?', {
    prompt: [
      'Propose a phone rule for a shared dinner. Address one objection.',
      'Schlagen Sie eine Handyregel für ein gemeinsames Essen vor. Gehen Sie auf einen Einwand ein.',
      'اقترح قاعدة لاستخدام الهاتف أثناء عشاء جماعي. تناول اعتراضًا محتملًا.',
    ],
    model: 'Beim Essen bleiben die Handys in der Tasche. Wer einen wichtigen Anruf erwartet, kann den Ton eingeschaltet lassen.',
  }],
  ['b1.1/Deutschland verstehen: Geschichte und Identität', {
    prompt: [
      'Choose a historical event from the text. Explain why two people might remember it differently.',
      'Wählen Sie ein Ereignis aus dem Text. Warum könnten sich zwei Menschen unterschiedlich daran erinnern?',
      'اختر حدثًا تاريخيًا من النص. لماذا قد يتذكّره شخصان بطريقتين مختلفتين؟',
    ],
    model: 'Für … bedeutete dieses Ereignis … . Wer damals … erlebt hatte, sah es vielleicht anders.',
  }],
  ['b1.2/Reisegeschichten: Abenteuer in Südamerika', {
    prompt: [
      'A friend has one day left on a trip. Recommend a choice and explain what they will miss.',
      'Für die Reise bleibt nur ein Tag. Empfehlen Sie ein Ziel und benennen Sie den Verzicht.',
      'بقي لصديقك يوم واحد في الرحلة. انصحه بوجهة واذكر ما سيفوته باختيارها.',
    ],
    model: 'Ich würde den Tag am Fluss verbringen, weil du gern fotografierst. Für die Stadtführung bleibt dann allerdings keine Zeit.',
  }],
  ['b1.2/Gesundheit und Wohlbefinden im modernen Leben', {
    prompt: [
      'A colleague finds lunch breaks stressful. Suggest a different arrangement and discuss a drawback.',
      'Eine Kollegin findet die Mittagspause stressig. Schlagen Sie eine andere Lösung vor und nennen Sie einen Nachteil.',
      'تجد زميلتك استراحة الغداء مرهقة. اقترح ترتيبًا آخر واذكر سلبية محتملة.',
    ],
    model: 'Wir könnten die Pausen zeitlich versetzen. Dann wäre es ruhiger, allerdings würden wir uns seltener sehen.',
  }],
  ['b1.2/Karriere: Den richtigen Weg finden', {
    prompt: [
      'Compare two job offers. Explain which criterion would change your decision.',
      'Vergleichen Sie zwei Stellenangebote. Welches Kriterium könnte Ihre Entscheidung ändern?',
      'قارن بين عرضَي عمل. أي معيار يمكن أن يغيّر قرارك؟',
    ],
    model: 'Die erste Stelle ist besser bezahlt, die zweite liegt näher. Könnte ich öfter von zu Hause arbeiten, würde ich die erste wählen.',
  }],
  ['b1.2/Geld und Finanzen: Klug mit Geld umgehen', {
    prompt: [
      'Your group is planning a trip. Propose a spending limit and explain how you would handle an unexpected cost.',
      'Ihre Gruppe plant eine Reise. Begründen Sie ein Ausgabenlimit und erklären Sie, wie Sie mit Zusatzkosten umgehen würden.',
      'تخطّط مجموعتك لرحلة. برّر سقفًا للمصاريف واقترح تصرّفًا عند ظهور تكلفة مفاجئة.',
    ],
    model: 'Damit alle mitfahren können, schlage ich eine Grenze von 80 Euro pro Person vor. Wird die Fahrt teurer, könnten wir unser Essen mitbringen.',
  }],
  ['b1.2/Moderne Beziehungen: Liebe im 21. Jahrhundert', {
    prompt: [
      'Two friends live far apart. Suggest a way to stay in touch that respects both schedules.',
      'Zwei Freunde wohnen weit auseinander. Wie können sie trotz verschiedener Arbeitszeiten Kontakt halten?',
      'يسكن صديقان بعيدًا عن بعضهما. اقترح طريقة للتواصل تراعي اختلاف ساعات العمل.',
    ],
    model: 'Da ihr in verschiedenen Schichten arbeitet, könntet ihr euch Sprachnachrichten schicken. So antwortet jeder, wenn er Zeit hat.',
  }],
  ['b1.2/Deutsche Küche: Mehr als Wurst und Sauerkraut', {
    prompt: [
      'Recommend a regional dish to a visitor. Describe it and suggest an alternative.',
      'Empfehlen Sie einem Gast ein regionales Gericht. Beschreiben Sie es und bieten Sie eine Alternative an.',
      'اقترح على زائر طبقًا محليًا. صِفه وقدّم خيارًا بديلًا.',
    ],
    model: 'Probieren Sie die Käsespätzle mit Röstzwiebeln. Falls Sie keinen Käse mögen, kann ich die Kartoffelsuppe empfehlen.',
  }],
  ['b1.2/Sport in Deutschland: Mehr als nur Fußball', {
    prompt: [
      'Draft a club announcement for adults new to a sport. Remove one possible barrier.',
      'Schreiben Sie eine Vereinsmeldung für erwachsene Anfänger. Räumen Sie ein mögliches Hindernis aus.',
      'اكتب إعلانًا لنادٍ يستقبل مبتدئين بالغين. عالج عقبة قد تمنعهم من المشاركة.',
    ],
    model: 'Sie möchten Badminton ausprobieren? Kommen Sie am Donnerstag vorbei. Schläger können Sie bei uns ausleihen.',
  }],
  ['b1.2/Kunst und Kultur in Deutschland', {
    prompt: [
      'Plan a cultural evening for two people with different interests. Justify your programme.',
      'Planen Sie einen Kulturabend für zwei Personen mit unterschiedlichen Interessen. Begründen Sie Ihr Programm.',
      'خطّط لأمسية ثقافية لشخصين تختلف اهتماماتهما. برّر البرنامج.',
    ],
    model: 'Da Jana Jazz liebt und Ali gern zeichnet, beginnen wir mit der Plakatausstellung. Anschließend hören wir das Konzert im Hof.',
  }],
  ['b2.1/Künstliche Intelligenz: Revolution oder Risiko?', {
    prompt: [
      'Draft a rule for AI use at work. Give an example and explain where human review is needed.',
      'Entwerfen Sie eine Regel für KI im Betrieb. Zeigen Sie an einem Beispiel, wann ein Mensch prüfen muss.',
      'صُغ قاعدة لاستخدام الذكاء الاصطناعي في العمل. وضّح بمثال متى تلزم مراجعة بشرية.',
    ],
    model: 'Für interne Entwürfe dürfen wir KI einsetzen. Bevor etwa ein Angebot verschickt wird, prüft die zuständige Person sämtliche Zusagen.',
  }],
  ['b2.1/Die Energiewende: Deutschlands Weg zur Klimaneutralität', {
    prompt: [
      'Address a local meeting. Support one energy proposal and respond to a resident’s objection.',
      'Vertreten Sie in einer Bürgerversammlung einen Energievorschlag. Antworten Sie auf den Einwand eines Anwohners.',
      'ادعم مقترحًا للطاقة في اجتماع بلدي وردّ على اعتراض أحد السكان.',
    ],
    model: 'Ich befürworte Solaranlagen auf Schuldächern. Die Sorge um die Kosten ist berechtigt, deshalb sollten wir zunächst Angebote für ein einziges Gebäude einholen.',
  }],
  ['b2.1/Warum wir kaufen, was wir kaufen: Psychologie des Konsums', {
    prompt: [
      'Rewrite an advert that pressures shoppers to decide quickly. Explain what you changed.',
      'Formulieren Sie eine Werbung mit Zeitdruck sachlich um. Begründen Sie Ihre Änderung.',
      'أعد كتابة إعلان يضغط على الزبون ليقرّر بسرعة. اشرح ما غيّرته.',
    ],
    model: 'Aus „Nur heute zuschlagen!“ wird „Das Angebot endet heute um 18 Uhr.“ Die Frist bleibt erkennbar, der Kaufbefehl entfällt.',
  }],
  ['b2.1/Auswandern oder bleiben? Deutsche im Ausland', {
    prompt: [
      'Write to someone considering a move abroad. Weigh a benefit against a cost and ask one decisive question.',
      'Schreiben Sie jemandem, der auswandern möchte. Wägen Sie einen Vorteil gegen einen Nachteil ab und stellen Sie eine entscheidende Frage.',
      'اكتب لشخص يفكّر بالهجرة. وازن بين فائدة وكلفة واطرح سؤالًا حاسمًا.',
    ],
    model: 'Die Stelle würde dir neue Möglichkeiten eröffnen, doch deine Familie wäre weit weg. Wie oft könntest du tatsächlich nach Hause fahren?',
  }],
  ['b2.1/Das deutsche Gesundheitssystem verstehen', {
    prompt: [
      'Write to a health insurer about a confusing letter. Ask for clarification of two points.',
      'Bitten Sie eine Krankenkasse schriftlich um Erläuterung zweier unklarer Punkte in einem Brief.',
      'اكتب لشركة تأمين صحي واطلب توضيح نقطتين غامضتين في رسالة.',
    ],
    model: 'Aus Ihrem Schreiben geht für mich nicht hervor, welcher Zeitraum gemeint ist. Könnten Sie außerdem erläutern, welche Unterlagen noch fehlen?',
  }],
  ['b2.1/Stadt der Zukunft: Wie wir morgen wohnen werden', {
    prompt: [
      'Choose a new use for an empty car park. Identify who gains and how to address a conflicting need.',
      'Planen Sie die Umnutzung eines leeren Parkplatzes. Wer profitiert und wie lösen Sie einen Interessenkonflikt?',
      'اقترح استخدامًا جديدًا لموقف سيارات فارغ. من يستفيد، وكيف تعالج تعارضًا في الاحتياجات؟',
    ],
    model: 'Ein kleiner Park würde Familien einen Treffpunkt bieten. Damit die Geschäfte weiterhin beliefert werden können, bliebe am Rand eine Ladezone.',
  }],
  ['b2.1/Wissenschaft im Alltag: Wie Studien unser Leben verändern', {
    prompt: [
      'A headline claims that music improves grades. Ask two questions that test this conclusion.',
      'Eine Schlagzeile behauptet, Musik verbessere die Schulnoten. Prüfen Sie diesen Schluss mit zwei Rückfragen.',
      'يدّعي عنوان أن الموسيقى تحسّن الدرجات. اطرح سؤالين لاختبار الاستنتاج.',
    ],
    model: 'Wie wurden die Gruppen ausgewählt? Wurde berücksichtigt, wie viel Zeit die Jugendlichen unabhängig von der Musik mit Lernen verbrachten?',
  }],
  ['b2.2/Deutsche Literatur: Von Goethe bis zur Gegenwart', {
    prompt: [
      'Pitch a reading for a book club. Connect a literary theme to a present-day conflict and ask a discussion question.',
      'Werben Sie im Lesekreis für ein Werk. Verbinden Sie ein Motiv mit einem aktuellen Konflikt und stellen Sie eine Diskussionsfrage.',
      'رشّح عملًا لنادي القراءة. اربط فكرة أدبية بخلاف معاصر واطرح سؤالًا للنقاش.',
    ],
    model: 'Ich schlage ein Stück über den Konflikt zwischen Pflicht und Freiheit vor. Wo ziehen wir heute die Grenze zwischen familiären Erwartungen und eigenen Entscheidungen?',
  }],
  ['b2.2/Ethik im 21. Jahrhundert: Alte Fragen, neue Herausforderungen', {
    prompt: [
      'A library has one place left on a course. Define a fair selection rule and discuss a difficult exception.',
      'Ein Bibliothekskurs hat noch einen Platz. Begründen Sie ein faires Auswahlverfahren und diskutieren Sie einen Grenzfall.',
      'بقي مقعد واحد في دورة بالمكتبة. اقترح طريقة عادلة للاختيار وناقش حالة يصعب حسمها.',
    ],
    model: 'Ein Losverfahren gäbe allen dieselbe Chance. Allerdings wäre zu klären, ob jemand Vorrang haben sollte, der bereits zweimal leer ausgegangen ist.',
  }],
  ['b2.2/Globalisierung: Verflechtungen und Verwerfungen', {
    prompt: [
      'Explain how a supply delay affects two groups differently. Suggest a compromise.',
      'Erklären Sie, wie ein Lieferengpass zwei Gruppen unterschiedlich trifft. Schlagen Sie einen Ausgleich vor.',
      'اشرح كيف يؤثّر تأخّر التوريد في مجموعتين بشكل مختلف. اقترح تسوية.',
    ],
    model: 'Während Kunden länger warten, fehlen kleinen Betrieben oft die Einnahmen. Teillieferungen könnten beiden Seiten helfen, sofern die Mehrkosten tragbar bleiben.',
  }],
  ['b2.2/Philosophie des Geistes: Das Rätsel des Bewusstseins', {
    prompt: [
      'Imagine a machine describing pain. Distinguish an observation from an assumption about its experience.',
      'Eine Maschine beschreibt Schmerzen. Trennen Sie eine Beobachtung von einer Annahme über ihr Erleben.',
      'تخيّل آلة تصف الألم. ميّز بين ما يمكن ملاحظته وما تفترضه بشأن إحساسها.',
    ],
    model: 'Beobachten lässt sich, dass die Maschine auf Druck mit dem Wort „Schmerz“ reagiert. Ob sie dabei etwas empfindet, bleibt eine offene Frage.',
  }],
  ['b2.2/Geschichte und Erinnerung: Wie wir die Vergangenheit verstehen', {
    prompt: [
      'Write a museum label that presents two memories of the same event. Explain how you would mark uncertainty.',
      'Formulieren Sie einen Museumstext mit zwei Erinnerungen an dasselbe Ereignis. Wie kennzeichnen Sie Unsicherheit?',
      'اكتب بطاقة لمتحف تعرض روايتين للحدث نفسه. كيف تعبّر عن عدم اليقين؟',
    ],
    model: 'Eine Zeitzeugin erinnert sich an Jubel, ein anderer Zeuge an Stille. Ob beide denselben Augenblick beschreiben, lässt sich anhand der Berichte kaum klären.',
  }],
  ['b2.2/Recht und Gerechtigkeit: Eine schwierige Beziehung', {
    prompt: [
      'A school applies the same deadline to everyone. Defend the rule and describe a justified exception.',
      'Eine Schule setzt allen dieselbe Frist. Verteidigen Sie die Regel und begründen Sie eine Ausnahme.',
      'تضع مدرسة مهلة واحدة للجميع. دافع عن القاعدة وبرّر استثناءً.',
    ],
    model: 'Eine einheitliche Frist macht die Bewertung nachvollziehbar. Fällt jedoch in einem Gebäude das Netz aus, wäre eine Verlängerung für die Betroffenen angemessen.',
  }],
  ['b2.2/Soziologie: Die Gesellschaft verstehen', {
    prompt: [
      'Few people attend a neighbourhood meeting. Offer two competing explanations and one way to test them.',
      'Zum Stadtteiltreffen kommen wenige Menschen. Formulieren Sie zwei Erklärungen und eine Möglichkeit, sie zu prüfen.',
      'حضر عدد قليل لقاء الحي. قدّم تفسيرين مختلفين وطريقة لاختبارهما.',
    ],
    model: 'Vielleicht war der Termin ungünstig, vielleicht fehlte das Interesse am Thema. Ein zweites Treffen zum selben Thema an einem anderen Wochentag könnte Hinweise liefern.',
  }],
  ['b2.2/Kunstgeschichte: Vom Mittelalter zur Moderne', {
    prompt: [
      'Compare two imagined portraits. Show how one visual choice changes your interpretation.',
      'Vergleichen Sie zwei erfundene Porträts. Wie verändert ein Gestaltungsmittel Ihre Deutung?',
      'قارن بين لوحتين شخصيتين من خيالك. كيف يغيّر قرار بصري واحد تفسيرك؟',
    ],
    model: 'Im ersten Bild wirkt die Person durch den direkten Blick selbstbewusst. Im zweiten lässt der gesenkte Blick dieselbe Haltung beinahe unsicher erscheinen.',
  }],
  ['b2.2/Sprache und Denken: Einblicke in die Linguistik', {
    prompt: [
      'Describe the same event using two different verbs. Explain how the choice affects the reader’s judgement.',
      'Beschreiben Sie dasselbe Ereignis mit zwei Verben. Wie beeinflusst die Wortwahl das Urteil der Lesenden?',
      'صِف الحدث نفسه بفعلين مختلفين. كيف يؤثّر اختيار الفعل في حكم القارئ؟',
    ],
    model: '„Sie verließ den Saal“ beschreibt eine Bewegung. „Sie floh aus dem Saal“ legt nahe, dass sie sich bedroht fühlte.',
  }],
  ['b2.2/Die Zukunft der Menschheit: Zwischen Hoffnung und Risiko', {
    prompt: [
      'Sketch two possible futures for your town. Identify a decision today that could change the outcome.',
      'Entwerfen Sie zwei Zukunftsbilder für Ihre Stadt. Welche heutige Entscheidung könnte den Ausschlag geben?',
      'ارسم صورتين محتملتين لمستقبل مدينتك. ما القرار الذي يمكن اتخاذه اليوم ليغيّر النتيجة؟',
    ],
    model: 'Wenn die Stadt Flächen für Bäume reserviert, könnten schattige Wege die Viertel verbinden. Werden alle Grundstücke bebaut, dürfte dafür später kaum Platz bleiben.',
  }],
]);

export const applePriceSentence = 'Ein Kilo kostet nur zwei Euro.';
export function readingTask({ titleDe, level, contentDe = '' }, say) {
  if (level === 'a1.1') {
    if (titleDe === 'Im Supermarkt' && contentDe.includes(applePriceSentence) && contentDe.includes('Äpfel')) {
      return {
        market: true,
        prompt: say('You have four euros. How many whole kilos of apples can you buy at most?', 'Sie haben vier Euro. Wie viele ganze Kilo Äpfel können Sie höchstens kaufen?', 'معك أربعة يوروهات. كم كيلوغرامًا كاملًا من التفاح يمكنك أن تشتري؟'),
        choices: ['1 kg', '2 kg', '3 kg'], answer: 1,
        hint: say('After one kilo you still have two euros. What else can you buy?', 'Nach einem Kilo bleiben zwei Euro. Wie viel können Sie noch kaufen?', 'بعد شراء كيلو واحد تبقّى معك يوروان. كم يمكنك أن تشتري أيضًا؟'),
        over: say('Three kilos cost six euros. You have four. Try a smaller amount.', 'Drei Kilo kosten sechs Euro. Sie haben vier. Versuchen Sie es mit weniger.', 'ثلاثة كيلوغرامات ثمنها ستة يوروهات. معك أربعة. جرّب كمية أصغر.'),
        task: say('Order the full quantity in German. Include the number, unit and fruit.', 'Bestellen Sie die ganze Menge auf Deutsch. Nennen Sie Zahl, Einheit und Obstsorte.', 'اطلب الكمية كاملة بالألمانية. اذكر العدد ووحدة الوزن ونوع الفاكهة.'),
        model: 'Ich möchte zwei Kilo Äpfel, bitte.',
        lesson: 4,
      };
    }
    if (Object.prototype.hasOwnProperty.call(beginnerTasks, titleDe)) return beginnerTasks[titleDe](say);
  }
  if (level === 'b2.1' && /Homeoffice/iu.test(titleDe) && contentDe.includes('Fahrzeit') && contentDe.includes('Austausch')) {
    return {
      office: true,
      task: say('Choose a working arrangement for your team. Use two arguments from the text and explain who benefits.', 'Schlagen Sie Ihrem Team ein Arbeitsmodell vor. Begründen Sie es mit zwei Argumenten aus dem Text und erklären Sie, wer davon profitiert.', 'اقترح نظام عمل لفريقك. استند إلى حجّتين من النص وبيّن مَن يستفيد منه.'),
      model: 'Ich schlage zwei gemeinsame Bürotage vor. So hat das Team Zeit für den persönlichen Austausch. An den anderen Tagen sparen Pendlerinnen und Pendler Fahrzeit.',
    };
  }
  if (level === 'a2.1' && /Umzug/iu.test(titleDe)) {
    return {
      move: true,
      task: say('Tell a friend where to put the box. Then say where it is now.', 'Sagen Sie einem Freund, wohin er den Karton stellen soll. Sagen Sie dann, wo er jetzt steht.', 'قل لصديقك أين يضع الصندوق. ثم اشرح أين أصبح.'),
      model: 'Stell den Karton bitte neben den Tisch. Jetzt steht er neben dem Tisch.',
    };
  }
  if (level === 'a1.2' && /Zug/iu.test(titleDe)) {
    return {
      listening: 3,
      task: say('Ask when the train leaves and check the platform.', 'Fragen Sie nach der Abfahrtszeit und vergewissern Sie sich, dass das Gleis stimmt.', 'اسأل عن موعد القطار وتحقّق من رقم الرصيف.'),
      model: 'Wann fährt der Zug? Fährt er von Gleis drei ab?',
    };
  }
  if (level === 'b1.1' && /Ehrenamt/iu.test(titleDe)) {
    return {
      task: say('Choose a volunteer activity from the text. Say why it matters and when you could help.', 'Wählen Sie ein Ehrenamt aus dem Text. Erklären Sie, warum es wichtig ist und wann Sie helfen könnten.', 'اختر نشاطًا تطوعيًا من النص. اشرح أهميته ومتى تستطيع المساعدة.'),
      model: 'Ich könnte samstags für ältere Nachbarn einkaufen. So müssen sie keine schweren Taschen tragen.',
    };
  }
  const activity = assignments.get(level + '/' + titleDe);
  if (activity) return { task: say(...activity.prompt), model: activity.model };
  return {
    task: level.startsWith('a1.')
      ? say('Choose two words from the text. Write a new sentence with each.', 'Wählen Sie zwei Wörter aus dem Text und schreiben Sie zu jedem einen eigenen Satz.', 'اختر كلمتين من النص واكتب جملة جديدة لكل منهما.')
      : say('Give the main idea in your own words. Support it with two details from the text.', 'Formulieren Sie den Hauptgedanken in eigenen Worten und belegen Sie ihn mit zwei Textstellen.', 'لخّص الفكرة الرئيسية بأسلوبك، ثم ادعمها بتفصيلين من النص.'),
    model: level.startsWith('a1.') ? 'Ich habe … . Ich brauche … .' : 'Im Text geht es um … . Zwei Beispiele dafür sind … und … .',
  };
}
