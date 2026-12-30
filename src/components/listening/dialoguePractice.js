// Editorial matches for the six A1.1 recordings. Cues follow the transcript
// turns, but questions are keyed by their original number, not display order.
// Only resolve a unique phrase in the question's own dialogue after checking.
const evidence = {
  1: [
    'zwei Euro fünfzig', 'Ein Liter kostet', 'neben den Bananen', 'im Kühlregal', 'mit Karte',
    'fünfundzwanzig zurück', 'Samstag nur', 'neunundneunzig Cent', 'fünfzehn Minuten', 'finden Sie in Gang',
    'was kostet das Brot', 'Ich nehme zwei', 'Links oder rechts', 'ich sehe es', 'fünfzehn Euro',
    'fünfundzwanzig zurück', 'bis zwanzig Uhr', 'Gemüseabteilung', 'ab acht Uhr', 'dann rechts',
    'drei Euro achtundneunzig', 'Hier sind zehn', 'fünfzehn Minuten',
  ],
  2: [
    'Für vier Personen', 'am Fenster', 'eine Cola', 'das Schnitzel', 'Vierzehn Euro',
    'ohne Zucker', 'Weißwein', 'Suppe ist kalt', 'zweiunddreißig Euro', 'Kaffee, bitte',
    'Perfekt, Herr Schmidt', 'ein Glas Wasser', 'Kommt sofort', 'Margherita', 'Tagesgericht',
    'extra Milch', 'Weißwein', 'Ihre neue Suppe', 'fünfunddreißig', 'zwei Brötchen',
    'Kuchen vier Euro', 'neunzehn Uhr', 'zwanzig Minuten',
  ],
  3: [
    'neunundsiebzig Euro', 'fährt von Gleis', 'achtzehn Uhr', 'zwanzig Minuten', 'nach Köln',
    'sondern von Gleis', 'Drei Euro', 'dreißig Minuten', 'müssen in Erfurt', 'Endstation',
    'vierzehn Uhr', 'ist am Ende', 'fünfzehn Uhr', 'zehn Uhr fünfzig', 'auf Gleis sieben',
    'Ich wiederhole', 'nur mit Münzen', 'nächste Halt', 'müssen in Erfurt', 'alle aussteigen',
    'fünf sechs sieben', 'sondern von Gleis', 'vierundzwanzig Stunden',
  ],
  4: [
    'Bis fünfzehn Uhr', 'Ja, hier bitte', 'Seit drei Tagen', 'Hustensaft', 'Komma fünf',
    'neben dem Supermarkt', 'Seit einer Woche', 'dann fünf Tage', 'Zweimal täglich', 'Freitag um elf',
    'Halsschmerzen und Fieber', 'Wartezimmer', 'kein Fieber', 'Ja, ein bisschen', 'im Bett',
    'Petra Fischer', 'Krankengymnastik', 'Ihrem Arbeitgeber', 'nach dem Essen', 'neun Uhr dreißig',
    'zehn Uhr', 'drei Tage krank', 'Seit einer Woche',
  ],
  5: [
    'falsche Nummer', 'in einer Besprechung', 'ich rufe später', 'siebzehn Euro', 'am Sonntag',
    'auf Donnerstag', 'fünf Minuten', 'halb acht', 'Samstag von neun', 'Zum Flughafen',
    'Firma Meier', 'Er ruft Sie zurück', 'morgen nicht kommen kann', 'dreißig Minuten', 'Lisa',
    'im Café', 'Für Deutsch', 'zwanzig Uhr', 'Montag bis Freitag', 'in dreißig Minuten',
    'Meine Nummer ist', 'rufen Sie mich an', 'Gartenstraße zweiundvierzig',
  ],
  6: [
    'neunzig Euro', 'Zimmer zweihundertvierzehn', 'kostenlos', 'sieben bis zehn', 'Heizung',
    'Clubsandwich', 'Um sechs Uhr dreißig', 'mein Flug', 'für zwei Nächte', 'mit Kreditkarte',
    'achtzehnten März', 'drei Nächte', 'alles klein', 'Frühstücksbuffet', 'in zehn Minuten',
    'zwanzig Minuten', 'Einhundertfünfzehn', 'vor dem Hotel', 'Euro pro Nacht', 'eine Cola',
    'zweiten Stock', 'Zimmer vierhundertacht', 'Zweihundertzehn',
  ],
};

export function answerLine(exercise, question, dialogue) {
  const turns = dialogue?.transcript;
  if (!Array.isArray(turns) || dialogue.dialogue_number !== question.dialogue_number) return -1;
  const phrase = evidence[exercise]?.[question.question_number - 1];
  if (!phrase) return -1;
  const matches = turns.map((turn, i) => turn?.text?.includes(phrase) ? i : -1).filter(i => i !== -1);
  return matches.length === 1 ? matches[0] : -1;
}

// Do not name the item, person, platform, etc. sought by another question.
// Match the actual source wording so later author edits are left untouched.
const neutral = new Map([
  ['Was kostet das Brot?', 'Wie viel kostet es?'],
  ['Was kosten zwei Liter Milch zusammen? Schreiben Sie den Preis.', 'Wie viel bezahlt die Kundin insgesamt? Schreiben Sie den Preis.'],
  ['Für wie viele Personen reserviert Herr Schmidt?', 'Für wie viele Personen reserviert der Gast?'],
  ['Um wie viel Uhr möchte Herr Schmidt kommen? Schreiben Sie die Uhrzeit.', 'Um wie viel Uhr möchte der Gast kommen? Schreiben Sie die Uhrzeit.'],
  ['Die Frau am Fenstertisch bestellt ein Glas Wasser.', 'Die Frau bestellt ein Glas Wasser.'],
  ['Was kostet der Fisch?', 'Was kostet das Tagesgericht?'],
  ['Gleis zwölf ist am Ende des Bahnhofs.', 'Das gesuchte Gleis ist am Ende des Bahnhofs.'],
  ['Wohin fährt der ICE auf Gleis 7?', 'Wohin fährt der ICE?'],
  ['Auf welchem Gleis fährt der ICE nach Köln ein?', 'Auf welchem Gleis fährt der ICE ein?'],
  ['Von welchem Gleis fährt der Anschlusszug in Erfurt?', 'Von welchem Gleis fährt der Anschlusszug?'],
  ['Wann kommt der Techniker, um die Heizung zu reparieren?', 'Wann kommt der Techniker?'],
]);

export function listeningPrompts(questions, level, exerciseNumber, practice) {
  if (level !== 'a1.1') return questions;
  const rows = questions.map(q => neutral.has(q.question_text)
    ? { ...q, question_text: neutral.get(q.question_text) } : q);
  // Only short practice changes the price task. The complete test keeps its
  // original choices, answer keys, counts and stored order.
  if (!practice || Number(exerciseNumber) !== 1) return rows;
  const price = rows.find(q => q.dialogue_number === 1 && q.question_number === 1);
  const item = rows.find(q => q.dialogue_number === 1 && q.question_number === 11);
  if (!item || price?.question_text !== 'Wie viel kostet es?' || price.correct_answer !== 'b'
      || price.options?.[1] !== 'b) 2,50 €') return rows;
  return [item, { ...price, question_text: 'Wie viel kostet es? Schreiben Sie den Preis.', question_type: 'dictation',
    correct_answer: '2,50', acceptable_answers: ['2,50', 'zwei Euro fünfzig'], options: null },
  ...rows.filter(row => row !== item && row !== price)];
}

// Short Arabic reading aids in addition to the author's German explanation.
// Kept behind the group check, even for practice.
const notes = {
  1: [
    'سأل الزبون عن الخبز. انتبه لنهاية العدد، خمسون سنتًا لا خمسة عشر.',
    'السعر الأول للتر الواحد. المبلغ بعد Das macht هو المجموع للترين.',
    'السؤال الثاني عن الاتجاه. التفاح على اليسار بجانب الموز.',
    'الجبنة في البراد على اليمين. كلمة Danke تدل على الشكر.',
    'السعر بعد zusammen هو المجموع. طلب الزبون الدفع بالبطاقة.',
    'المبلغ بعد zurück هو الباقي الذي استردته الزبونة.',
    'انتبه للفرق بين اليوم والسبت. يوم السبت يغلق المتجر أبكر.',
    'عبارة pro Kilo تعني لكل كيلوغرام. السعر بالسنت.',
    'بعد in تسمع المدة المتبقية للإغلاق، وبعد ab ساعة الافتتاح غدًا.',
    'كلمة Gang هنا تعني ممرًا. اتجه للأمام ثم إلى اليمين.',
  ],
  2: [
    'ميّز بين عدد الأشخاص ووقت الحجز. الاسم يأتي بعد Auf welchen Namen؟',
    'المكان بجانب النافذة، والطلب كأس ماء.',
    'انتبه إلى اختلاف الطلبين بين المتحدثين. كلمة sofort تعني حالًا.',
    'بعد danach تسمع الطبق الرئيسي. مدة الانتظار تأتي في النهاية.',
    'كلمة Tagesgericht تعني طبق اليوم، والسعر يشمل الخضار والبطاطا.',
    'كلمة ohne تنفي الإضافة، وكلمة mit تعني مع. للكعكة سعر مختلف عن القهوة.',
    'كلمة noch هنا تدلّ على طلب إضافي.',
    'كلمة kalt تصف المشكلة وكلمة neue تدل على استبدال الطبق.',
    'المبلغ الأول هو الحساب والثاني المبلغ المدفوع. عبارة Stimmt so تعني احتفظ بالباقي.',
    'بعد ذكر الخيارات، ركّز على ما طلبه الزبون فعلًا.',
  ],
  3: [
    'عبارة hin und zurück تعني ذهابًا وإيابًا. ميّز بين الساعة والثمن.',
    'كلمة Gleis تعني رصيف القطار هنا، وam Ende تعني في النهاية.',
    'الفعل fährt يخصّ الانطلاق هنا، وkommt … an يخصّ الوصول.',
    'التأخير يُقاس بالدقائق. ساعة وصول القطار تُذكر بعده.',
    'ميّز رقم الرصيف عن رقم القطار الذي يُقرأ رقمًا رقمًا.',
    'بعد nicht تسمع الرصيف الملغى وبعد sondern تسمع الصحيح. الإعلان يكرر الرصيف الجديد.',
    'انتبه لمدة استئجار الخزانة وطريقة الدفع. Münzen تعني قطعًا نقدية.',
    'كلمة Halt تعني محطة توقّف هنا. مدة الرحلة المتبقية بالدقائق.',
    'الفعل umsteigen يعني تبديل القطار. اسمع اسم المدينة ثم رقم الرصيف.',
    'كلمة Endstation تعني المحطة الأخيرة، وعلى الجميع النزول.',
  ],
  4: [
    'ميّز الأعراض التي وصفتها المريضة عن الوقت الذي اقترحته العيادة.',
    'تجيب المريضة بالإيجاب عند طلب بطاقة التأمين، ثم تتجه لغرفة الانتظار.',
    'كلمة seit تسبق المدة، وkein تنفي وجود الحمى في الحوار.',
    'عبارة ein bisschen تعني قليلًا. اسمع اسمَي الدواءين في نهاية الحوار.',
    'كلمة Komma تفصل بين أجزاء درجة الحرارة. عدد الأيام يخص الإجازة المرضية.',
    'كلمة neben تعني بجانب. ميّز اسم المريضة عن موقع الصيدلية.',
    'تصف المريضة مدة الألم بالأسبوع. راجع ما يقترحه الطبيب في نهاية الحوار.',
    'اسمع عدد الأيام ولمن تُسلّم الورقة في هذا الحوار.',
    'ميّز بين عدد المرات يوميًا وتوقيتها في الحوار.',
    'الساعة الأولى للموعد الملغى. انتبه إلى اليوم والوقت الجديدين.',
  ],
  5: [
    'كلمة falsch تعني خطأ. اسم الشركة جاء في سؤال المتصل.',
    'الموظف في اجتماع. عبارة zurückrufen تعني إعادة الاتصال، فانتبه للرقم المتروك.',
    'ألغى المتصل زيارة الغد وأجّل تحديد الموعد الجديد.',
    'المبلغ باليورو، والمدة بالدقائق حتى وصول الطلب.',
    'ميّز بين يوم العشاء واسم الضيفة التي سترافق المتصل.',
    'الفعل verschieben يعني تغيير الموعد مع بقاء وقت اللقاء نفسه.',
    'اسمع الرقم المخصّص للغة ثم مدة الانتظار.',
    'عبارة halb acht تعني السابعة والنصف. اللقاء قبل بداية الفيلم.',
    'انتبه لاختلاف دوام السبت عن باقي أيام العمل. يترك المتصل رقمه في النهاية.',
    'ميّز بين عنوان الانطلاق والوجهة. نصف ساعة يساوي ثلاثين دقيقة.',
  ],
  6: [
    'عبارة pro Nacht تعني لليلة الواحدة. اسمع تاريخ الوصول والمغادرة.',
    'لا تخلط بين عدد الليالي ورقم الغرفة والطابق.',
    'كلمة kostenlos تعني مجانًا، وalles klein تعني كتابة الحروف صغيرة.',
    'بعد موعد الفطور اسمع الأصناف التي يشملها البوفيه.',
    'الفعل funktioniert مع nicht يعني أن الجهاز لا يعمل. انتبه لموعد وصول الفنّي.',
    'ميّز رقم الغرفة عن الوقت اللازم لتوصيل الطلب.',
    'عبارتا halb sieben وsechs Uhr dreißig تعنيان السادسة والنصف.',
    'تصل سيارة الأجرة قبل موعد الرحلة. ميّز وقت السيارة عن وقت الطائرة.',
    'ورد أولًا ثمن الليلة، ثم المجموع لليلتين.',
    'ذكرت الضيفة مشترياتها قبل أن تسأل عن الدفع ببطاقة الائتمان.',
  ],
};

export function dialogueNote(exercise, dialogue) {
  return notes[exercise]?.[dialogue - 1] || null;
}
