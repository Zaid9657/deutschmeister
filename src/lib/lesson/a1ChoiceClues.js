// The clue after a first wrong CHOICE in the practice of A1.1 and A1.2 (24 December 2026). 47 of the 84 multiple-choice
// exercises said only „You have one more try"; the typed ones have their rules in a1Clues.js. Keys: the first eight signs of the
// exercise's id. guidedFeedback.js drops a clue that holds the answer (tests/a1-choice-clues.test.mjs: none is dropped).
const c = (de, en, ar) => ({ de, en, ar });
const spelling = c('Prüfen Sie: Fehlt ein Buchstabe? Stimmt die Reihenfolge?', 'Check: is a letter missing? Is the order right?', 'تحقّق: هل ينقص حرف؟ هل الترتيب صحيح؟');
const plural = c('Im Plural haben alle Nomen denselben bestimmten Artikel.', 'In the plural all nouns have the same definite article.', 'في صيغة الجمع لكل الأسماء أداة التعريف نفسها.');
const units = c('Zuerst kommt die Einerzahl, dann „und“, dann die Zehnerzahl.', 'First the ones, then “und”, then the tens.', 'أوّلًا رقم الآحاد، ثم «und»، ثم العشرات.');
const modal = (who) => c(`Das Verb gehört zu „${who}“. „ich“ und „er, sie, es“ haben bei Modalverben dieselbe Form.`, `The verb goes with “${who}”. “ich” and “er, sie, es” have the same form with modal verbs.`, `الفعل يتبع «${who}». في الأفعال الناقصة تكون صيغة «ich» مثل صيغة «er, sie, es».`);
const changes = (word) => c(`Nach „${word}“ steht der Akkusativ, und das Nomen ist maskulin. Dann ändert sich der Artikel.`, `“${word}” takes the accusative, and the noun is masculine. Then the article changes.`, `بعد «${word}» يأتي «Akkusativ»، والاسم مذكّر، فتتغيّر الأداة.`);
const stays = (noun, kind) => c(`„${noun}“ ist ${kind[0]}. Bei ${kind[0]}en Nomen bleibt der Artikel im Akkusativ gleich.`, `“${noun}” is ${kind[1]}. With ${kind[1]} nouns the article stays the same in the accusative.`, `كلمة «${noun}» ${kind[2]}. مع الأسماء ال${kind[2]} تبقى الأداة كما هي في حالة «Akkusativ».`);

export const choiceClues = {
  // A1.1
  '2df8b952': spelling, '87e8f16d': spelling,
  b08c9136: c('Das Wort hat zwei Teile. Prüfen Sie jeden Teil: Fehlt ein Buchstabe? Stimmt die Reihenfolge?', 'The word has two parts. Check each part: is a letter missing? Is the order right?', 'الكلمة من جزأين. تحقّق من كل جزء: هل ينقص حرف؟ هل الترتيب صحيح؟'),
  f2555a1b: c('„Tisch“ hat denselben Artikel wie „Stuhl“. Erinnern Sie sich?', '“Tisch” has the same article as “Stuhl”. Do you remember it?', 'تأخذ كلمة «Tisch» أداة التعريف نفسها التي تأخذها «Stuhl». هل تتذكّرها؟'),
  e0ac0425: plural, be8069b8: plural,
  b269d424: c('„Adresse“ ist feminin. Welches Wort gehört zu „Sie“, und welche Endung braucht es?', '“Adresse” is feminine. Which word goes with “Sie”, and which ending does it need?', 'كلمة «Adresse» مؤنّثة. أيّ كلمة تناسب «Sie»، وما نهايتها؟'),
  '41e1c650': c('Es heißt „das Buch“. Welches Wort gehört zu „es“, und braucht es hier eine Endung?', 'It is “das Buch”. Which word goes with “es”, and does it need an ending here?', 'نقول «das Buch». أيّ كلمة تناسب «es»، وهل تحتاج هنا إلى نهاية؟'),
  '10b25f5c': c('Es heißt „der Name“. Welches Wort gehört zu „Sie“, und braucht es hier eine Endung?', 'It is “der Name”. Which word goes with “Sie”, and does it need an ending here?', 'نقول «der Name». أيّ كلمة تناسب «Sie»، وهل تحتاج هنا إلى نهاية؟'),
  a8759f56: c('Im Alltag sagt man „halb“ und dann die nächste Stunde.', 'In everyday German you say “halb” and then the next hour.', 'في الحديث اليومي نقول «halb» ثم الساعة التالية.'),
  c307bcfa: c('Sagen Sie die Tage der Reihe nach: Montag, Dienstag, …', 'Say the days in order: Montag, Dienstag, …', 'قل أيام الأسبوع بالترتيب، وابدأ بـ «Montag» ثم «Dienstag».'),
  ffec1d33: c('Sie sprechen über sich selbst, also „ich“. Welche Endung hat das Verb dann?', 'You are talking about yourself, so “ich”. Which ending does the verb have then?', 'أنت تتحدّث عن نفسك، أي «ich». ما نهاية الفعل إذن؟'),
  '81cb7d4e': c('Eine Ja/Nein-Frage hat kein Fragewort wie „wann“, „was“ oder „woher“.', 'A yes/no question has no question word such as “wann”, “was” or “woher”.', 'السؤال الذي جوابه نعم أو لا ليس فيه أداة استفهام مثل «wann» أو «was» أو «woher».'),
  // A1.2: articles
  '61b02e29': c('Das Nomen ist maskulin und hier das Objekt (Akkusativ). Dann ändert sich der Artikel.', 'The noun is masculine and the object here (accusative). Then the article changes.', 'الاسم مذكّر وهو هنا المفعول به («Akkusativ»). عندئذ تتغيّر الأداة.'),
  f543962a: stays('Schwester', ['feminin', 'feminine', 'مؤنّثة']), '96fc536b': stays('Auto', ['neutral', 'neuter', 'محايدة']),
  c5971132: c('„Tisch“ ist maskulin. Im Akkusativ ändert sich dann der Artikel.', '“Tisch” is masculine. In the accusative the article then changes.', 'كلمة «Tisch» مذكّرة، فتتغيّر الأداة في حالة «Akkusativ».'),
  b055a395: changes('für'), '07cd3c6a': changes('durch'), '611c4fe9': changes('für'),
  d2c19153: c('Nach „ohne“ steht der Akkusativ. „Schwester“ ist feminin: Dann ist die Form wie im Nominativ.', '“ohne” takes the accusative. “Schwester” is feminine, so the form is the same as in the nominative.', 'بعد «ohne» يأتي «Akkusativ». كلمة «Schwester» مؤنّثة، فتكون الصيغة كما في «Nominativ».'),
  '7d67faf4': c('Der Nominativ ist das Subjekt: die Person oder die Sache, die etwas tut.', 'The nominative is the subject: the person or thing that does something.', '«Nominativ» هو الفاعل: الشخص أو الشيء الذي يقوم بالفعل.'),
  // word order, places
  b3a0ddfa: c('„ich“ steht schon im Satz. Welche Endung hat das Verb bei „ich“?', '“ich” is already in the sentence. Which ending does the verb have with “ich”?', 'الضمير «ich» موجود في الجملة. ما نهاية الفعل مع «ich»؟'),
  '5c8c0938': c('„meine Familie“ steht schon im Satz. Das Verb gehört dazu, und zwar im Singular.', '“meine Familie” is already in the sentence. The verb goes with it, in the singular.', '«meine Familie» موجودة في الجملة. الفعل يتبعها، وهو في صيغة المفرد.'),
  ed269168: c('„zum“ ist die Kurzform von „zu + dem“. Wie ist es bei „von + dem“?', '“zum” is short for “zu + dem”. What about “von + dem”?', '«zum» هي الصيغة المختصرة من «zu + dem». فما الصيغة المختصرة من «von + dem»؟'),
  aa5d74f8: c('„zu Hause“ sagt, wo man ist. Gesucht ist eine Form von „sein“.', '“zu Hause” says where someone is. You need a form of “sein”.', 'تدلّ «zu Hause» على المكان الذي يوجد فيه الشخص. المطلوب صيغة من «sein».'),
  a7a85f73: c('„zu Hause“ heißt: Man ist schon dort. Hier fährt man erst hin.', '“zu Hause” means that you are already there. Here you are still going there.', '«zu Hause» تعني أنّك في المنزل بالفعل. أمّا في هذه الجملة فأنت ذاهب إلى المنزل.'),
  '7227417e': c('„nach“ steht bei Städten und Ländern. Welches Wort steht bei Personen?', '“nach” is used for cities and countries. Which word is used for people?', 'تُستعمل «nach» مع المدن والبلدان. أيّ كلمة تُستعمل مع الأشخاص؟'),
  // imperative, verbs
  f2f96b63: c('Im Sie-Imperativ steht „Sie“ direkt nach dem Verb.', 'In the formal imperative “Sie” comes right after the verb.', 'في صيغة الأمر الرسمية يأتي «Sie» بعد الفعل مباشرةً.'),
  '1d8ab49e': c('Vor „Sie“ sieht das Verb aus wie im Infinitiv.', 'Before “Sie” the verb looks like the infinitive.', 'قبل «Sie» يكون شكل الفعل مثل المصدر.'),
  '11f8fb69': c('Denken Sie an „du isst“: Der Vokal ist ein i. Im Imperativ fällt am Ende das t weg.', 'Think of “du isst”: the vowel is i. In the imperative the t at the end is dropped.', 'فكّر في «du isst»: حرف العلة هو i. وفي صيغة الأمر يُحذف حرف t من النهاية.'),
  '3e570e53': c('Bei „ihr“ ändert sich der Vokal nicht.', 'With “ihr” the vowel does not change.', 'مع «ihr» لا يتغيّر حرف العلة.'),
  '76e16958': modal('ich'), '0a32776c': modal('er'),
  '720fd50e': c('Gesucht ist eine Form von „müssen“: Es ist notwendig.', 'You need a form of “müssen”: it is necessary.', 'المطلوب صيغة من «müssen»، أي إنّ الأمر ضروري.'),
  '0cc83e06': c('Bei „du“ ändert sich der Vokal von „au“ zu „äu“. Welche Endung hat das Verb bei „du“?', 'With “du” the vowel changes from “au” to “äu”. Which ending does the verb have with “du”?', 'مع «du» يتغيّر حرف العلة من «au» إلى «äu». ما نهاية الفعل مع «du»؟'),
  fe82234e: c('Der Vokal ändert sich nur bei „du“ und „er, sie, es“, nicht bei „ihr“.', 'The vowel changes only with “du” and “er, sie, es”, not with “ihr”.', 'يتغيّر حرف العلة مع «du» و«er, sie, es» فقط، لا مع «ihr».'),
  // numbers
  '71cd7363': units, e5359cb4: units,
  '432f86d5': c('16 ist 6 + 10. Von „sechs“ fällt das s am Ende weg.', '16 is 6 + 10. The s at the end of “sechs” is dropped.', '16 هي 6 + 10، ويُحذف حرف s من نهاية «sechs».'),
  '7a32d869': c('17 ist 7 + 10. Von „sieben“ fallen am Ende zwei Buchstaben weg.', '17 is 7 + 10. The last two letters of “sieben” are dropped.', '17 هي 7 + 10، ويُحذف آخر حرفين من «sieben».'),
  '9e49a70d': c('20 und 40 enden auf „-zig“, 30 nicht. Nach „ei“ steht derselbe Buchstabe wie in „heißen“.', '20 and 40 end in “-zig”, 30 does not. After “ei” comes the same letter as in “heißen”.', 'تنتهي 20 و40 بـ «-zig»، أمّا 30 فلا. بعد «ei» يأتي الحرف نفسه الموجود في «heißen».'),
  '6f49e8ce': c('Zuerst kommt die Einerzahl, dann „und“, dann die Zehnerzahl. 70 endet auf „-zig“.', 'First the ones, then “und”, then the tens. 70 ends in “-zig”.', 'أوّلًا رقم الآحاد، ثم «und»، ثم العشرات. وتنتهي 70 بـ «-zig».'),
  '88bbeef2': c('60 endet auf „-zig“. Von „sechs“ fällt das s am Ende weg.', '60 ends in “-zig”. The s at the end of “sechs” is dropped.', 'تنتهي 60 بـ «-zig»، ويُحذف حرف s من نهاية «sechs».'),
  // perfect
  '6868b16e': c('Mit „kommen“ bewegt man sich zu einem Ort. Welches Verb hilft dann im Perfekt: „haben“ oder „sein“?', 'With “kommen” you move to a place. Which verb helps in the perfect then: “haben” or “sein”?', '«kommen» حركة إلى مكان. أيّ فعل مساعد نستعمل إذن في صيغة «Perfekt»: «haben» أم «sein»؟'),
  '279d7e13': c('„kochen“ ist regelmäßig: Das Partizip hat vorn „ge-“ und am Ende „-t“.', '“kochen” is regular: the participle has “ge-” at the front and “-t” at the end.', 'الفعل «kochen» منتظم: يبدأ اسم المفعول منه بـ «ge-» وينتهي بـ «-t».'),
  '8a5bcfc5': c('„essen“ ist keine Bewegung zu einem Ort. Das Hilfsverb gehört zu „ihr“.', '“essen” is not movement to a place. The helping verb goes with “ihr”.', '«essen» ليس حركة إلى مكان. والفعل المساعد يتبع «ihr».'),
  // A1.2: the verb in position 2
  '35e21f71': c('„Heute“ steht auf Position 1. Was kommt auf Position 2: das Verb oder die Person?', '“Heute” is in position 1. What comes in position 2: the verb or the person?', '«Heute» في الموضع الأول. ماذا يأتي في الموضع الثاني: الفعل أم الشخص؟'),
  '7fca6812': c('„Hier“ steht auf Position 1. Was kommt auf Position 2: das Verb oder die Person?', '“Hier” is in position 1. What comes in position 2: the verb or the person?', '«Hier» في الموضع الأول. ماذا يأتي في الموضع الثاني: الفعل أم الشخص؟'),
  acffc729: c('Das Verb gehört zu „wir“ und steht hier im Präsens. Welche Endung braucht es?', 'The verb goes with “wir” and is in the present tense here. Which ending does it need?', 'الفعل يتبع «wir» وهو هنا في المضارع. ما النهاية التي يحتاجها؟'),
  b6a51e96: c('Die Person steht schon nach der Lücke. Das Verb gehört zu „ich“. Welche Endung braucht es?', 'The person already stands after the gap. The verb goes with “ich”. Which ending does it need?', 'الشخص مذكور بعد الفراغ. الفعل يتبع «ich». ما النهاية التي يحتاجها؟'),
  '1c3cdcf7': c('Das Verb gehört zu „wir“. Welche Endung passt zu mehreren Personen?', 'The verb goes with “wir”. Which ending fits several people?', 'الفعل يتبع «wir». أيّ نهاية تناسب عدة أشخاص؟'),
};
