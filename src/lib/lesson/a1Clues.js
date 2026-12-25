// The clue after a first wrong try in the typed exercises of A1.1 and A1.2. Until December 2026 most of them got a general line
// („Lesen Sie den Satz vor und nach der Lücke.“). A clue fits the exercise and never shows the answer. Each rule names what to look at;
// A1.1 does without the terms that only A1.2 teaches (Akkusativ, Subjekt …). guidedFeedback.js drops a clue that holds the answer, so a
// rule may be general without telling it.
import { choiceClues } from './a1ChoiceClues.js';

const t = (de, en, ar) => ({ de, en, ar });
const join = (...parts) => { const p = parts.filter(Boolean); return p.length ? t(...['de', 'en', 'ar'].map((l) => p.map((x) => x[l]).join(' '))) : null; };
const A11 = new Set(['alphabet-pronunciation', 'verb-sein', 'numbers', 'personal-pronouns', 'nouns-gender', 'definite-articles', 'indefinite-articles', 'present-tense-regular',
  'time-and-dates', 'verb-haben', 'yes-no-questions', 'separable-verbs-intro', 'possessive-articles']);
const PREFIX = /^(?:an|auf|ab|mit|ein|aus|zu|vor|fern|weg|zurück|los|um)$/u;
const MODAL = /^(?:müssen|können|sollen|wollen|dürfen|möchten)$/u;
const ASKING = /^(?:wann|wo|wie|was|wer|wohin|woher|warum|welche)\b/iu;
const MOVED = /^(?:am|im|um|in|an|bei|mit|nach|von|neben|vor|hinter|unter|über|links|rechts|dort|da|dann|heute|morgen|gestern|jetzt|früher|hier|fußball|zuerst)\b/iu;
const words = (s) => s.match(/[\p{L}\p{N}]+/gu) || [];

// ---- who does it? the word the verb goes with
const LIKE = { one: t(' (wie „er, sie, es“)', ' (like “er, sie, es”)', ' (مثل «er, sie, es»)'), many: t(' (Plural)', ' (plural)', ' (جمع)'), none: t('', '', '') };
function subjectOf(question, verb) {
  const line = question.replace(/\s*\([^()]*\)/gu, '');
  const sentence = line.split(/(?<=[.!?:–—])\s+/u).find((s) => s.includes('___')) || line;
  const [before, after = ''] = sentence.replace(/^[^:]{2,14}:\s/u, '').split('___').map((s) => s.replace(/[„“]/gu, '').trim());
  const near = before.split(/,\s*/u).pop().replace(/^(?:und|aber)\s+/iu, '');
  const first = !near || ASKING.test(near) || MOVED.test(near) ? after : near;
  const pronoun = /^(?:ich|du|er|sie|es|man|wir|ihr)\b/iu.exec(first)?.[0];
  const one = '(?:(?:(?:mein|dein|sein|ihr|unser|der|die|das|ein)\\p{Ll}*|Herr|Frau|Ana(?=\\s+Chakiri))\\s+)?\\p{Lu}[\\p{L}-]+';
  const name = pronoun || (first === after ? new RegExp(`^${one}(?:\\s+und\\s+${one})?`, 'u').exec(first)?.[0] : first);
  if (!name || words(name).length > 6) return null;
  const woman = pronoun && /^sie$/iu.test(pronoun) && /Singular|eine Frau/u.test(question), several = pronoun && /^sie$/iu.test(pronoun) && /Plural/u.test(question);
  if (woman || several) return { name: 'sie', like: woman ? t(' (eine Frau)', ' (a woman)', ' (امرأة)') : t(' (mehrere Personen)', ' (several people)', ' (عدة أشخاص)') };
  const like = pronoun ? (/^man$/iu.test(pronoun) ? LIKE.one : LIKE.none) : /en$|^sind$/iu.test(verb) ? LIKE.many : LIKE.one;
  return { name: pronoun && pronoun !== 'Sie' ? pronoun.toLowerCase() : name, like };
}
const goesWith = (s, verb) => (verb === 'gehören' ? t(`Das Subjekt ist „${s.name}“${s.like.de}.`, `The subject is “${s.name}”${s.like.en}.`, `الفاعل هو «${s.name}»${s.like.ar}.`) : t(`Das Verb gehört zu „${s.name}“${s.like.de}.`, `The verb goes with “${s.name}”${s.like.en}.`, `الفعل يتبع «${s.name}»${s.like.ar}.`));
const vowel = (s) => /[aeiouäöüy]+/iu.exec(s)?.[0].toLowerCase();
function verbClue(question, infinitive, form) {
  const s = subjectOf(question, form);
  if (!s) return null;
  const base = goesWith(s, infinitive);
  if (infinitive === 'sein' && /^das\b/iu.test(s.name)) { // „Das ist Kaffee.“, „Ist das Gleis vier?“: the verb goes with the noun behind „das“
    const noun = /___\s+das\s+(\p{Lu}\p{L}+\s+\p{Ll}+)\s*\?/iu.exec(question)?.[1] || (/^das$/iu.test(s.name) && /___\s+(?:\p{Ll}+\s+)*(\p{Lu}[\p{L}-]+)/u.exec(question)?.[1]), many = /^sind$/iu.test(form);
    if (noun) return join(t(`Das Verb gehört hier zu „${noun}“ (${many ? 'Plural' : 'Singular'}).`, `The verb goes with “${noun}” here (${many ? 'plural' : 'singular'}).`, `الفعل يتبع هنا «${noun}» (${many ? 'جمع' : 'مفرد'}).`), t('Welche Form von „sein“ passt dazu?', 'Which form of “sein” fits?', 'ما صيغة «sein» المناسبة؟'));
  }
  if (/Präteritum/u.test(question)) return join(t('Gefragt ist die Vergangenheit (Präteritum).', 'You need the past tense here (Präteritum).', 'المطلوب هو الماضي (Präteritum).'), base);
  if (MODAL.test(infinitive)) return join(base, /en$/u.test(form) ? null : t('„ich“ und „er, sie, es“ haben bei Modalverben dieselbe Form.', '“ich” and “er, sie, es” have the same form with modal verbs.', 'في الأفعال الناقصة تكون صيغة «ich» هي نفسها صيغة «er, sie, es».'));
  if (/^(?:sein|haben)$/u.test(infinitive)) return join(base, form.toLowerCase() === infinitive ? t('Wie sieht das Verb dann aus?', 'What does the verb look like then?', 'كيف يكون شكل الفعل إذن؟')
    : t(`Welche Form von „${infinitive}“ passt dazu?`, `Which form of “${infinitive}” fits?`, `ما صيغة «${infinitive}» المناسبة؟`));
  const stem = infinitive.replace(/e?n$/u, '');
  return join(base, infinitive === 'gehören' ? t('Welche Endung braucht das Verb dann?', 'Which ending does the verb need then?', 'ما النهاية التي يحتاجها الفعل إذن؟') : t('Welche Endung braucht es dann?', 'Which ending does it need then?', 'ما النهاية التي يحتاجها إذن؟'),
    vowel(stem) !== vowel(form) ? t('Auch der Vokal ändert sich.', 'The vowel changes too.', 'ويتغيّر حرف العلة أيضًا.') : /[td]$/u.test(stem) && /e(?:t|st)$/u.test(form) ? t('Nach t oder d kommt noch ein e.', 'After t or d there is an extra e.', 'بعد t أو d يُضاف حرف e.') : null);
}

// ---- articles, kein, mein
const REF = { der: ['Tisch', 'Stuhl'], die: ['Lampe', 'Uhr'], das: ['Regal', 'Formular'] };
const CHANGES = (early, after) => (after ? t(`Nach „${after}“ steht der Akkusativ, und das Nomen ist maskulin. Dann ändert sich der Artikel.`, `“${after}” takes the accusative, and the noun is masculine. Then the article changes.`, `بعد «${after}» تأتي حالة «Akkusativ»، والاسم مذكّر. عندئذ تتغيّر الأداة.`)
  : early ? t('Das Nomen ist maskulin. Nach Verben wie „kaufen“ und „brauchen“ ändert sich dann der Artikel.', 'The noun is masculine. After verbs like “kaufen” and “brauchen” the article then changes.', 'الاسم مذكّر. بعد أفعال مثل «kaufen» و«brauchen» تتغيّر الأداة عندئذ.')
    : t('Das Nomen ist maskulin und hier das Objekt (Akkusativ). Dann ändert sich der Artikel.', 'The noun is masculine and the object here (accusative). Then the article changes.', 'الاسم مذكّر وهو هنا المفعول به («Akkusativ»). عندئذ تتغيّر الأداة.'));
const GENDER = { feminin: t('feminin', 'feminine', 'مؤنّث'), Plural: t('Plural', 'plural', 'في صيغة الجمع'), maskulin: t('maskulin', 'masculine', 'مذكّر'), neutral: t('neutral', 'neuter', 'محايد') };
const genderOf = (why, noun, list) => { const at = why.indexOf(noun); return list.find((g) => at >= 0 && new RegExp(`\\b${g}`, 'u').test(why.slice(at))) || null; };
// Nouns whose gender the explanation of the exercise does not name.
const KNOWN = { Spiegel: 'maskulin', Onkel: 'maskulin', Kollege: 'maskulin', Bettdecke: 'feminin', Toilette: 'feminin' };
function articleClue(form, noun, { early, sentence, why = '', printed = '' }) {
  const f = form.toLowerCase(), after = /\b(für|ohne|durch|gegen|um)\s+(?:___|\p{Ll}+en\b)/u.exec(sentence)?.[1];
  if (/\bder oder den\b/u.test(printed)) return t(`Das Nomen ist maskulin. Es hat einen Artikel für das Subjekt und einen anderen für das Objekt (Akkusativ). Was ist „${noun}“ hier?`, `The noun is masculine. It has one article for the subject and another for the object (accusative). Which is “${noun}” here?`, `الاسم مذكّر. له أداة للفاعل وأداة أخرى للمفعول به («Akkusativ»). ما دور «${noun}» هنا؟`);
  if (f === 'keinen' && !early) return t('Das Nomen ist maskulin und hier das Objekt (Akkusativ). Dann ändert sich das Wort davor: „kein“ hat dieselben Endungen wie „ein“.', 'The noun is masculine and the object here (accusative). Then the word before it changes: “kein” has the same endings as “ein”.', 'الاسم مذكّر وهو هنا المفعول به («Akkusativ»). عندئذ تتغيّر الكلمة التي قبله: تأخذ «kein» نهايات «ein» نفسها.');
  if (/^(?:den|einen|keinen|meinen|deinen|seinen|ihren|unseren)$/u.test(f)) return CHANGES(early, after);
  if (/^(?:der|die|das)$/u.test(f)) {
    if (new RegExp(`\\b${f}\\s+${noun}`, 'iu').test(printed)) return t(`Nur maskuline Nomen ändern hier ihren Artikel. Ist „${noun}“ maskulin?`, `Only masculine nouns change their article here. Is “${noun}” masculine?`, `هنا لا تتغيّر إلا أداة الأسماء المذكّرة. هل «${noun}» مذكّر؟`);
    if (f === 'die' && new RegExp(`${noun}\\s+(?:sind|kosten|kommen|\\p{Ll}+en)\\b`, 'u').test(sentence)) return t(`„${noun}“ steht im Plural. Im Plural haben alle Nomen denselben Artikel.`, `“${noun}” is plural. In the plural all nouns have the same article.`, `«${noun}» في صيغة الجمع. وفي الجمع تأخذ كل الأسماء الأداة نفسها.`);
    const ref = REF[f].find((w) => w !== noun);
    return t(`„${noun}“ hat denselben Artikel wie „${ref}“. Kennen Sie ihn noch?`, `“${noun}” has the same article as “${ref}”. Do you remember it?`, `تأخذ كلمة «${noun}» أداة التعريف نفسها التي تأخذها «${ref}». هل تتذكّرها؟`);
  }
  const no = /^kein/u.test(f) ? t('Vor einem Nomen sagt man hier nicht „nicht“, sondern ein anderes Wort.', 'Before a noun you do not say “nicht” here but another word.', 'قبل الاسم لا نقول هنا «nicht» بل كلمة أخرى.') : null;
  const g = GENDER[f === 'eine' || /(?:ung|eit)$/u.test(noun) ? 'feminin' : KNOWN[noun] || genderOf(why, noun, /e$/u.test(f) ? ['feminin', 'Plural'] : ['maskulin', 'neutral'])];
  if (/e$/u.test(f)) return join(no, g ? t(`„${noun}“ ist ${g.de}. Welche Endung kommt dann dazu?`, `“${noun}” is ${g.en}. Which ending is added then?`, `«${noun}» ${g.ar}. ما النهاية التي تُضاف إذن؟`)
    : t(`„${noun}“ ist feminin oder Plural. Welche Endung kommt dann dazu?`, `“${noun}” is feminine or plural. Which ending is added then?`, `«${noun}» مؤنّث أو جمع. ما النهاية التي تُضاف إذن؟`));
  if (g === GENDER.maskulin) return join(no, early && /\bDas ist\b/u.test(sentence) ? t(`„${noun}“ ist maskulin. Im Satz steht „Das ist“, nicht „Ich brauche“. Braucht das Wort vor „${noun}“ dann eine Endung?`, `“${noun}” is masculine. The sentence has “Das ist”, not “Ich brauche”. Does the word before “${noun}” need an ending then?`, `«${noun}» مذكّر. في الجملة «Das ist» لا «Ich brauche». فهل تحتاج الكلمة التي قبل «${noun}» إلى نهاية؟`)
    : early ? t(`„${noun}“ ist maskulin. Braucht das Wort davor hier eine Endung?`, `“${noun}” is masculine. Does the word before it need an ending here?`, `«${noun}» مذكّر. فهل تحتاج الكلمة التي قبله هنا إلى نهاية؟`)
      : t(`„${noun}“ ist maskulin und hier nicht das Objekt. Braucht das Wort davor dann eine Endung?`, `“${noun}” is masculine and not the object here. Does the word before it need an ending then?`, `«${noun}» مذكّر، وهو هنا ليس المفعول به. فهل تحتاج الكلمة التي قبله إلى نهاية؟`));
  return join(no, g ? t(`„${noun}“ ist ${g.de}. Braucht das Wort davor dann eine Endung?`, `“${noun}” is ${g.en}. Does the word before it need an ending then?`, `«${noun}» ${g.ar}. فهل تحتاج الكلمة التي قبله إلى نهاية؟`)
    : t(`„${noun}“ ist nicht feminin und nicht Plural. Braucht das Wort davor dann eine Endung?`, `“${noun}” is neither feminine nor plural. Does the word before it need an ending then?`, `«${noun}» ليس مؤنّثًا ولا جمعًا. فهل تحتاج الكلمة التي قبله إلى نهاية؟`));
}
const owner = (form, noun, who) => join(who === 'Sie' ? t('Höflich mit „Sie“: Das Wort beginnt mit einem großen Buchstaben.', 'Polite, with “Sie”: the word starts with a capital letter.', 'بصيغة الاحترام «Sie»: تبدأ الكلمة بحرف كبير.')
  : t(`Zuerst: Welches Wort gehört zu „${who}“?`, `First: which word goes with “${who}”?`, `أولًا: ما الكلمة التي تناسب «${who}»؟`),
/en$/u.test(form) ? CHANGES(true) : /(?:mein|dein|sein|ihr|unser|eur)e$/iu.test(form) ? t(`Vor „${noun}“ braucht es eine Endung.`, `Before “${noun}” it needs an ending.`, `وقبل «${noun}» تحتاج إلى نهاية.`) : t(`Vor „${noun}“ hat es hier keine Endung.`, `Before “${noun}” it has no ending here.`, `وقبل «${noun}» لا تأخذ هنا نهاية.`));

// ---- small words
const ASKS = { wo: t('einen Ort', 'a place', 'مكانًا'), wohin: t('ein Ziel', 'a destination', 'وجهةً'), woher: t('die Herkunft', 'the place someone comes from', 'الأصل أو بلد القدوم'), wer: t('eine Person', 'a person', 'شخصًا'), wann: t('eine Zeit', 'a time', 'وقتًا'), warum: t('einen Grund', 'a reason', 'سببًا'),
  was: t('eine Sache', 'a thing', 'شيئًا'), 'wie lange': t('eine Dauer', 'a length of time', 'مدةً'), 'wie oft': t('eine Häufigkeit', 'a frequency', 'عدد المرات'), 'wie viele': t('eine Zahl', 'a number', 'عددًا'), 'wie viel': t('eine Menge oder einen Preis', 'an amount or a price', 'كميةً أو سعرًا'), wie: t('einen Namen', 'a name', 'اسمًا') };
const SMALL = {
  dir: t('Hier passt „du“ nicht. Das Verb fragt „Wem?“, und das Pronomen ändert sich.', '“du” does not fit here. The verb asks “Wem?”, and the pronoun changes.', 'لا تصلح «du» هنا. الفعل يسأل «Wem?» فيتغيّر الضمير.'),
  aus: t('Woher? Das ist hier die Heimat: ein Land oder eine Stadt. Welche Präposition passt dann?', 'Where from? This is a home country or home town. Which preposition fits then?', 'من أين؟ هذا هنا بلد الأصل أو مدينة الأصل. ما حرف الجر المناسب إذن؟'),
  von: t('Woher? Das ist ein Startort, kein Land. Welche Präposition passt dann?', 'Where from? This is a starting point, not a country. Which preposition fits then?', 'من أين؟ هذا مكان انطلاق لا بلد. ما حرف الجر المناسب إذن؟'),
  nach: t('Wohin? Das ist ein Land oder eine Stadt ohne Artikel. Welche Präposition passt dann?', 'Where to? This is a country or a town without an article. Which preposition fits then?', 'إلى أين؟ هذا بلد أو مدينة بلا أداة. ما حرف الجر المناسب إذن؟'),
  bei: t('Wo? Sie besuchen eine Person und sind jetzt dort.', 'Where? You are visiting someone and are there now.', 'أين؟ أنت تزور شخصًا وأنت الآن عنده.'),
  schönen: t('Es ist wie bei „Guten Tag“: Welche Endung braucht das Adjektiv?', 'It is like “Guten Tag”: which ending does the adjective need?', 'الأمر مثل «Guten Tag»: ما النهاية التي تحتاجها الصفة؟'),
  nicht: t('Nach der Lücke steht kein Nomen. Welches Wort verneint dann?', 'There is no noun after the gap. Which word makes it negative then?', 'لا يأتي اسم بعد الفراغ. أي كلمة تنفي إذن؟'),
  am: t('Tage und Tageszeiten wie Morgen und Abend haben eine andere Präposition als Uhrzeiten und Monate.', 'Days and times of day such as morning and evening take a different preposition from clock times and months.', 'الأيام وأوقات اليوم مثل الصباح والمساء لها حرف جر غير حرف الساعات والشهور.'),
  im: t('Monate und Jahreszeiten haben eine andere Präposition als Tage und Uhrzeiten.', 'Months and seasons take a different preposition from days and clock times.', 'الشهور والفصول لها حرف جر غير حرف الأيام والساعات.'),
  um: t('Vor einer Uhrzeit steht eine andere Präposition als vor Tagen und Monaten.', 'A clock time takes a different preposition from days and months.', 'قبل الساعة يأتي حرف جر غير حرف الأيام والشهور.'),
  halb: t('Bis zur vollen Stunde fehlen noch dreißig Minuten. Welches kurze Wort sagt das?', 'There are still thirty minutes to the full hour. Which short word says that?', 'بقيت ثلاثون دقيقة حتى الساعة الكاملة. أي كلمة قصيرة تعبّر عن ذلك؟'),
  bis: t('„von“ nennt den Anfang. Welches Wort nennt das Ende?', '“von” gives the start. Which word gives the end?', '«von» تذكر البداية. أي كلمة تذكر النهاية؟'),
  für: t('Jemand bekommt etwas. Welches Wort steht vor dieser Person?', 'Someone gets something. Which word stands before that person?', 'يحصل شخص على شيء. أي كلمة تأتي قبل هذا الشخص؟'),
  ohne: t('Etwas ist nicht dabei. Welches Wort sagt das?', 'Something is not included. Which word says that?', 'هناك شيء غير موجود. أي كلمة تعبّر عن ذلك؟'),
  durch: t('Man geht auf einer Seite hinein und auf der anderen hinaus.', 'You go in on one side and out on the other.', 'تدخل من جهة وتخرج من الجهة الأخرى.'),
  denn: t('Der zweite Satz nennt den Grund, und sein Verb bleibt auf Position 2.', 'The second clause gives the reason, and its verb stays in position 2.', 'الجملة الثانية تذكر السبب، ويبقى فعلها في الموضع الثاني.'),
  besser: t('Der Komparativ von „gut“ ist unregelmäßig: Er beginnt mit einem anderen Buchstaben.', 'The comparative of “gut” is irregular: it begins with another letter.', 'صيغة المقارنة من «gut» غير منتظمة: تبدأ بحرف آخر.'),
  lieber: t('Der Komparativ von „gern“ ist unregelmäßig: Es ist ein ganz anderes Wort.', 'The comparative of “gern” is irregular: it is a completely different word.', 'صيغة المقارنة من «gern» غير منتظمة: إنها كلمة مختلفة تمامًا.'),
  ab: t('Das Wort nennt den Anfang: Vorher geht es nicht, danach geht es.', 'The word gives the start: not before then, but from then on.', 'الكلمة تذكر البداية: قبل ذلك لا، وبعده نعم.'),
  welche: t('Das Fragewort steht hier vor einem Nomen im Plural und braucht eine Endung.', 'The question word stands before a plural noun here and needs an ending.', 'تأتي أداة الاستفهام هنا قبل اسم في صيغة الجمع وتحتاج إلى نهاية.'),
  würde: t('Das ist ein höflicher Wunsch. Welches Verb passt zu „gern“ und zum Infinitiv am Ende?', 'This is a polite wish. Which verb goes with “gern” and the infinitive at the end?', 'هذه رغبة مهذّبة. أي فعل يناسب «gern» والمصدر في النهاية؟'),
  vor: t('Es ist vorbei und dauert nicht bis heute.', 'It is over and does not go on until today.', 'انتهى الأمر ولا يستمر حتى اليوم.'), seit: t('Es dauert bis heute.', 'It is still going on today.', 'الأمر مستمر حتى اليوم.'),
  mir: t('Das Verb fragt „Wem?“. Welche Form von „ich“ passt dazu?', 'The verb asks “Wem?”. Which form of “ich” goes with it?', 'الفعل يسأل «Wem?». أيّ صيغة من «ich» تناسبه؟'),
  ihnen: t('Sie sprechen höflich mit einer Person. Hier passt aber nicht die Form „Sie“.', 'You are speaking politely to one person. But the form “Sie” does not fit here.', 'تخاطب شخصًا بصيغة الاحترام. لكن صيغة «Sie» لا تصلح هنا.'),
};
const WEEK = /^(?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)$/iu;
const auxiliary = (verb = 'essen') => t(`„gehen“ und „fahren“ haben ein anderes Hilfsverb als „kaufen“ und „${verb}“.`, `“gehen” and “fahren” take a different helping verb from “kaufen” and “${verb}”.`, `الفعلان «gehen» و«fahren» يأخذان فعلًا مساعدًا غير الذي يأخذه «kaufen» و«${verb}».`);
const AUXILIARY = auxiliary();
function participle(form, early) {
  if (early) return t('Diese Form ist regelmäßig: vorn ge-, hinten -t oder -et.', 'This form is regular: ge- in front, -t or -et at the end.', 'هذه الصيغة منتظمة: ge- في البداية و-t أو -et في النهاية.');
  if (/^ge.*t$/u.test(form)) return t('Das Partizip ist regelmäßig: vorn ge-, hinten -t.', 'The participle is regular: ge- in front, -t at the end.', 'اسم المفعول منتظم: ge- في البداية و-t في النهاية.');
  if (form === 'gegessen') return t('Das Partizip ist unregelmäßig: vorn ge-, hinten -en. Bei „essen“ kommt nach ge- noch ein Buchstabe dazu.', 'The participle is irregular: ge- in front, -en at the end. With “essen” one more letter is added after ge-.', 'اسم المفعول غير منتظم: ge- في البداية و-en في النهاية. ومع «essen» يُضاف حرف آخر بعد ge-.');
  if (/^ge.*en$/u.test(form)) return t('Das Partizip ist unregelmäßig: vorn ge-, hinten -en. Oft ändert sich auch der Vokal.', 'The participle is irregular: ge- in front, -en at the end. Often the vowel changes too.', 'اسم المفعول غير منتظم: ge- في البداية و-en في النهاية. وكثيرًا ما يتغيّر حرف العلة أيضًا.');
  if (/.ge/u.test(form)) return t('Das Verb ist trennbar. Beim Partizip steht -ge- in der Mitte.', 'The verb is separable. In the participle -ge- stands in the middle.', 'الفعل منفصل. في اسم المفعول تأتي -ge- في الوسط.');
  return t('Dieses Partizip hat vorn kein ge-.', 'This participle has no ge- in front.', 'لا يبدأ اسم المفعول هذا بـ ge-.');
}
function pronounClue(form, question) {
  const f = form.toLowerCase(), [left, right = ''] = question.split('___'), asked = /[?]/u.test(right) && /\p{Ll}$/u.test(left.trim());
  const next = (asked ? words(left).at(-1) : words(right)[0]) || '';
  if (f === 'du') return t(`Das Verb „${next}“ hilft: Zu welcher Person gehört die Endung -st?`, `The verb “${next}” helps: which person has the ending -st?`, `الفعل «${next}» يساعدك: لأي شخص تكون النهاية -st؟`);
  if (form === 'Sie' && /höflich|(?:Herr|Frau)\s+\p{Lu}\p{L}+,/u.test(question)) return t('Höflich zu einer Person: Das Pronomen beginnt mit einem großen Buchstaben.', 'Polite to one person: the pronoun starts with a capital letter.', 'عند مخاطبة شخص باحترام يبدأ الضمير بحرف كبير.');
  if (f === 'ich') return t(`Das Verb „${next}“ hilft: Sie sprechen über sich selbst.`, `The verb “${next}” helps: you are talking about yourself.`, `الفعل «${next}» يساعدك: تتحدّث عن نفسك.`);
  if (f === 'wir') return t('Die Person spricht über sich selbst und andere zusammen.', 'The person is talking about themselves and others together.', 'يتحدّث الشخص عن نفسه وعن آخرين معه.');
  if (f === 'ihr') return t(`Das Verb „${next}“ hilft: Sie sprechen mit mehreren Freunden.`, `The verb “${next}” helps: you are talking to several friends.`, `الفعل «${next}» يساعدك: تخاطب عدة أصدقاء.`);
  if (f === 'es') return t('Achten Sie auf den Artikel „das“. Welches Pronomen passt zu „das“?', 'Look at the article “das”. Which pronoun goes with “das”?', 'انتبه إلى الأداة «das». أي ضمير يناسب «das»؟');
  if (f === 'er') return t('Es geht um einen Mann oder ein maskulines Nomen.', 'It is about a man or a masculine noun.', 'الكلام عن رجل أو عن اسم مذكّر.');
  if (f === 'sie') return /(?:en|sind)$/u.test(next) ? t('Es sind mehrere Personen, aber „ich“ gehört nicht dazu.', 'There are several people, but “ich” is not one of them.', 'هم عدة أشخاص، لكن «ich» ليس منهم.') : t('Es geht um eine Frau oder ein feminines Nomen.', 'It is about a woman or a feminine noun.', 'الكلام عن امرأة أو عن اسم مؤنّث.');
  return null;
}
function numberClue(question, form) {
  if (/\d,\d\d €/u.test(question)) return t('Zuerst die Zahl vor dem Komma, dann das Wort „Euro“, dann die Zahl nach dem Komma.', 'First the number before the comma, then the word “Euro”, then the number after the comma.', 'أولًا العدد قبل الفاصلة ثم كلمة «Euro» ثم العدد بعد الفاصلة.');
  if (/Telefonnummer in Worten/u.test(question)) return t('Sagen Sie jede Ziffer einzeln, von links nach rechts.', 'Say each figure one by one, from left to right.', 'قل كل رقم وحده من اليسار إلى اليمين.');
  if (/^\d+$/u.test(form)) return t('Im Wort kommen die Einer zuerst. In Zahlen stehen sie am Ende.', 'In the word the units come first. In the figure they stand at the end.', 'في الكلمة تأتي الآحاد أولًا. أما في الرقم فتأتي في آخره.');
  if (/\(\d+\.\)/u.test(question) && /en$/u.test(form)) return t('Diese Ordnungszahl ist unregelmäßig. Nach „im“ endet sie auf -n.', 'This ordinal number is irregular. After “im” it ends in -n.', 'هذا العدد الترتيبي غير منتظم. وبعد «im» ينتهي بـ -n.');
  if (/Ordnungszahl|\b\d+\.\s+\p{Lu}/u.test(question)) return /^(?:erste|dritte|siebte|achte)/u.test(form) ? t('Diese Ordnungszahl ist unregelmäßig.', 'This ordinal number is irregular.', 'هذا العدد الترتيبي غير منتظم.')
    : t('Das ist eine Ordnungszahl. Bis 19. ist die Endung -te, ab 20. ist sie -ste.', 'This is an ordinal number. Up to 19 the ending is -te, from 20 on it is -ste.', 'هذا عدد ترتيبي. حتى 19 تكون النهاية -te، ومن 20 فصاعدًا تكون -ste.');
  if (/zusammen/u.test(question) && !/\(\d/u.test(question)) return t('Rechnen Sie zuerst. Schreiben Sie dann das Ergebnis als Wort.', 'Do the sum first. Then write the result as a word.', 'احسب أولًا. ثم اكتب النتيجة بكلمة.');
  if (/ßig$/u.test(form)) return t('Diese Zehnerzahl hat eine andere Endung als die anderen: mit ß.', 'This multiple of ten has a different ending from the others: with ß.', 'نهاية هذا العدد تختلف عن بقية العشرات: تُكتب بحرف ß.');
  if (/^\p{Ll}+zig$/u.test(form) && !/und/u.test(form)) return t('Fast alle Zehnerzahlen enden auf -zig. Achten Sie auch auf den Anfang.', 'Almost all multiples of ten end in -zig. Check the beginning too.', 'تنتهي العشرات كلها تقريبًا بـ -zig. انتبه إلى بداية الكلمة أيضًا.');
  if (/.zehn$/u.test(form)) return t('Zuerst kommt die kleine Zahl, dann „zehn“. Alles ist ein Wort.', 'First comes the small number, then “zehn”. It is all one word.', 'أولًا العدد الصغير ثم «zehn». كلها كلمة واحدة.');
  if (form === 'hundert') return t('Rechnen Sie: zehn mal zehn. Wie heißt diese Zahl?', 'Work it out: ten times ten. What is this number called?', 'احسب: عشرة في عشرة. ما اسم هذا العدد؟');
  if (/hundert/u.test(form)) return t('Zuerst die Hunderter, dann der Rest. Alles ist ein Wort.', 'First the hundreds, then the rest. It is all one word.', 'أولًا المئات ثم الباقي. كلها كلمة واحدة.');
  if (/(?:ein|zwei|drei|vier|fünf|sechs|sieben|acht|neun)und/u.test(form)) return t('Zuerst die Einer, dann „und“, dann die Zehner. Alles ist ein Wort.', 'First the units, then “und”, then the tens. It is all one word.', 'أولًا الآحاد ثم «und» ثم العشرات. كلها كلمة واحدة.');
  return t('Zählen Sie laut von eins bis zu dieser Zahl. Schreiben Sie sie als Wort.', 'Count aloud from one to this number. Write it as a word.', 'عُدّ بصوت عالٍ من واحد إلى هذا العدد. ثم اكتبه بكلمة.');
}
const IMPERATIVE = { du: t('Zu einer Person mit „du“: Das Wort „du“ fällt weg und die Endung -st auch.', 'To one person with “du”: the word “du” is dropped and so is the ending -st.', 'لشخص واحد بصيغة «du»: تُحذف كلمة «du» وتُحذف النهاية -st أيضًا.'),
  ihr: t('Zu mehreren Personen mit „ihr“: Das Wort „ihr“ fällt weg, die Verbform bleibt.', 'To several people with “ihr”: the word “ihr” is dropped, the verb form stays.', 'لعدة أشخاص بصيغة «ihr»: تُحذف كلمة «ihr» وتبقى صيغة الفعل كما هي.'),
  sie: t('Höfliche Bitte: Zuerst kommt das Verb, dann „Sie“.', 'A polite request: the verb comes first, then “Sie”.', 'طلب مهذّب: يأتي الفعل أولًا ثم «Sie».') };
const DATIVE = (p, form) => (form === 'der' ? t(`„${p}“ steht mit Dativ. Auch „die“ ändert sich dann.`, `“${p}” takes the dative. “die” changes then too.`, `بعد «${p}» تأتي حالة «Dativ». وتتغيّر «die» أيضًا عندئذ.`) : t(`„${p}“ steht mit Dativ. Dann ändert sich der Artikel.`, `“${p}” takes the dative. Then the article changes.`, `بعد «${p}» تأتي حالة «Dativ». عندئذ تتغيّر الأداة.`));

function gapClue(item, answer, question, early) {
  let form = answer;
  if (/^Schreiben Sie den ganzen Satz:/u.test(question)) {
    const [before, after] = question.replace(/^[^:]*:\s*/u, '').replace(/\s*\([^()]*\)/gu, '').replace(/\s+—.*$/u, '').split('___').map((x) => x.trim());
    form = answer.slice(before.length, after.length > 1 ? answer.lastIndexOf(after) : answer.length).replace(/[.!?]\s*$/u, '').trim();
  }
  const { topic } = item, cue = [...question.matchAll(/\(([^()]*)\)/gu)].map((m) => m[1]), low = form.toLowerCase();
  const infinitive = cue.map((x) => x.split(/[,;]/u)[0].trim()).find((x) => x !== 'gern' && /^\p{Ll}+(?:en|ern|eln|sein|tun)$|^sein$/u.test(x));
  const noun = /___\s+(?:\p{Ll}+\s+)*(\p{Lu}[\p{L}-]+)/u.exec(question)?.[1];
  if (/^(?:numbers|numbers-counting)$/u.test(topic) || /Zahl in Wort|\(\d+\.\)/u.test(question)) return numberClue(question, low);
  if (/:00, offiziell/u.test(question)) return t('Zuerst die Stunde, dann das Wort „Uhr“. Minuten gibt es hier nicht.', 'First the hour, then the word “Uhr”. There are no minutes here.', 'أولًا الساعة ثم كلمة «Uhr». لا توجد دقائق هنا.');
  if (/offiziell/u.test(question)) return t('Zuerst die Stunde, dann das Wort „Uhr“, dann die Minuten. Schreiben Sie alles in Worten.', 'First the hour, then the word “Uhr”, then the minutes. Write everything in words.', 'أولًا الساعة ثم كلمة «Uhr» ثم الدقائق. اكتب كل شيء بالكلمات.');
  if (/^halb/u.test(low) || /halb ___/u.test(question)) return /umgangssprachlich|halb ___/u.test(question) ? t('Bei „halb“ nennt man die nächste volle Stunde, nicht die alte.', 'With “halb” you name the next full hour, not the last one.', 'مع «halb» نذكر الساعة الكاملة القادمة لا السابقة.') : SMALL.halb;
  if (/^viertel/u.test(low)) return t('Es geht um fünfzehn Minuten. Ist die volle Stunde schon vorbei, oder kommt sie noch?', 'The difference is fifteen minutes. Is the full hour already past, or still to come?', 'الأمر يتعلق بخمس عشرة دقيقة. هل مضت الساعة الكاملة أم لم تأتِ بعد؟');
  if (/^guten /u.test(low)) return t('Zwei Wörter: Das erste endet auf -en, das zweite ist die Tageszeit.', 'Two words: the first ends in -en, the second is the time of day.', 'كلمتان: الأولى تنتهي بـ -en، والثانية هي وقت اليوم.');
  if (low === 'auf wiedersehen') return t('Unter Freunden sagt man „Tschüss“. Und förmlich?', 'Among friends you say “Tschüss”. And formally?', 'بين الأصدقاء نقول «Tschüss». وماذا نقول رسميًا؟');
  if (WEEK.test(form)) return t('Sagen Sie alle Wochentage laut. Beginnen Sie mit Montag. Welcher Tag kommt hier?', 'Say all the days of the week aloud. Start with Monday. Which day goes here?', 'قل كل أيام الأسبوع بصوت عالٍ. ابدأ بيوم الاثنين. أي يوم يأتي هنا؟');
  if (/^Lesen Sie die Buchstaben/u.test(question)) return join(t('Schreiben Sie die Buchstaben ohne Striche als ein Wort.', 'Write the letters as one word, without the dashes.', 'اكتب الحروف كلمة واحدة من دون شرطات.'), /mit Artikel/u.test(question) ? t('Davor kommt der Artikel.', 'The article goes in front.', 'وقبلها تأتي الأداة.') : null);
  if (/^\p{Lu}(?:-\p{Lu})+$/u.test(form)) return t('Schreiben Sie jeden Buchstaben groß und dazwischen einen Strich.', 'Write every letter as a capital, with a dash in between.', 'اكتب كل حرف كبيرًا وبين الحروف شرطة.');
  if (/^Buchstabieren Sie/u.test(question) && form.length === 1) return t('Sagen Sie das ganze Wort laut. Welcher Buchstabe fehlt zwischen den anderen?', 'Say the whole word aloud. Which letter is missing between the others?', 'قل الكلمة كاملة بصوت عالٍ. أي حرف ينقص بين الحروف الأخرى؟');
  if (/Welcher Buchstabe heißt Eszett/u.test(question)) return t('Er sieht fast wie ein großes B aus.', 'It looks almost like a capital B.', 'يشبه حرف B الكبير تقريبًا.');
  if (/^\p{Lu}$/u.test(form) && /Welcher Buchstabe heißt/u.test(question)) return t('Schreiben Sie nur den Buchstaben, nicht seinen Namen.', 'Write just the letter, not its name.', 'اكتب الحرف نفسه لا اسمه.');
  if (/Nomen für den Mann/u.test(question)) return t('Die Form für die Frau endet auf -in. Und die Form für den Mann?', 'The form for a woman ends in -in. And the form for a man?', 'تنتهي صيغة المؤنّث بـ -in. فما صيغة المذكّر؟');
  if (/Der Buchstabe .* heißt|heißt der Buchstabe/u.test(question)) return t('Wie heißt der Buchstabe? Schreiben Sie seinen Namen als Wort.', 'What is the letter called? Write its name as a word.', 'ما اسم هذا الحرف؟ اكتب اسمه كلمةً كاملة.');
  if (/\+/u.test(question) && words(cue.find((x) => x.includes('+')) || '')[0] !== low) return /Kurzform/u.test(question) ? t('Aus zwei Wörtern wird ein kurzes Wort. Es endet auf den letzten Buchstaben vom Artikel.', 'Two words become one short word. It ends in the last letter of the article.', 'تصبح الكلمتان كلمة قصيرة واحدة. تنتهي هذه الكلمة بآخر حرف من الأداة.') : DATIVE(words(cue.find((x) => x.includes('+')) || '')[0]);
  const dative = /^(?:d|ein|mein|dein|sein|ihr)e[mr]$/u.test(low) && /\b(mit|bei|von|zu|aus|nach|seit)\s+___/iu.exec(question)?.[1];
  if (dative) return DATIVE(dative.toLowerCase(), low);
  if (/haben oder sein/u.test(question)) return join(AUXILIARY, subjectOf(question, form) && goesWith(subjectOf(question, form)));
  if (/Perfekt/u.test(question) && !/^(?:sein|haben)$/u.test(infinitive || '') && /^(?:ist|bin|bist|sind|seid|hat|habe|hast|haben|habt)$/u.test(low)) return join(infinitive === 'arbeiten' ? auxiliary('arbeiten') : AUXILIARY, subjectOf(question, form) && goesWith(subjectOf(question, form)));
  if (infinitive && /(?:t|en)$/u.test(low) && /^(?:ge|be|ver|er|ent)|.ge|iert$/u.test(low) && /\b(?:habe|hast|hat|haben|habt|bin|bist|ist|sind|seid)\b/u.test(question) && vowel(low) !== undefined && !/^ge(?:he|ht|hst|hen)$/u.test(low)) return participle(low, early);
  if (/würde/u.test(question) && low === infinitive) return t('Nach „würde gern“ steht das zweite Verb am Ende im Infinitiv.', 'After “würde gern” the second verb stands at the end, in the infinitive.', 'بعد «würde gern» يأتي الفعل الثاني في النهاية بصيغة المصدر (Infinitiv).');
  if (topic === 'imperative' && /___ Sie\b/u.test(question)) return t('Höfliche Bitte mit „Sie“: Das Verb sieht aus wie der Infinitiv.', 'Polite request with “Sie”: the verb looks like the infinitive.', 'طلب مهذّب بصيغة «Sie»: يشبه الفعل صيغة المصدر (Infinitiv).');
  if (topic === 'imperative') return join(IMPERATIVE[/\bihr\b/u.test(cue.join()) ? 'ihr' : /\bdu\b/u.test(cue.join()) ? 'du' : 'sie'], /^[^aeiouäöü]*e/u.test((infinitive || '').replace(/^(?:an|auf|ab|mit|ein|aus|zu|vor|fern|weg|zurück|los|um)(?=\p{Ll}{4})/u, '')) && /^[^aeiouäöü]*i/u.test(low) ? t('Der Vokal ist wie bei „du“.', 'The vowel is the same as with “du”.', 'وحرف العلة مثل صيغة «du».') : null);
  if (PREFIX.test(low) && infinitive?.startsWith(low)) return t(`„${infinitive}“ ist trennbar. Welcher kleine Teil steht am Satzende?`, `“${infinitive}” is separable. Which small part goes to the end of the sentence?`, `الفعل «${infinitive}» منفصل. أي جزء صغير يأتي في آخر الجملة؟`);
  const small = infinitive && /^(?:an|auf|ab|mit|ein|aus|zu|vor|fern|weg|zurück|los|um)(?=\p{Ll}{3})/u.exec(infinitive)?.[0];
  if (small && new RegExp(`\\b${small}\\s*[.?!]`, 'u').test(question.replace(/\s*\([^()]*\)/gu, ''))) { const verb = infinitive.slice(small.length); return join(t('Das Verb ist trennbar. Der kleine Teil ist schon am Ende.', 'The verb is separable. The small part is already at the end.', 'هذا فعل منفصل. الجزء الصغير موجود في النهاية.'), verbClue(question, verb, low)); }
  if (ASKS[low] && /[?]/u.test(question)) {
    if (low === 'wer') return t('Die Antwort nennt eine Person. Welches Fragewort fragt nach einer Person?', 'The answer gives a person. Which question word asks about a person?', 'تذكر الإجابة شخصًا. أي أداة استفهام تسأل عن شخص؟');
    if (low === 'was' && /___\s+machst du/u.test(question)) return t('Die Antwort nennt eine Aktivität. Welches Fragewort passt zu „machst du“?', 'The answer gives an activity. Which question word goes with “machst du”?', 'تذكر الإجابة نشاطًا. أي أداة استفهام تناسب «machst du»؟');
    const x = ASKS[low]; return t(`Die Antwort nennt ${x.de}. Welches Fragewort fragt danach?`, `The answer gives ${x.en}. Which question word asks for it?`, `تذكر الإجابة ${x.ar}. أي أداة استفهام تسأل عن ذلك؟`);
  }
  if (topic === 'personal-pronouns' && /^(?:ich|du|er|sie|es|wir|ihr)$/u.test(low)) return pronounClue(form, question);
  const who = topic === 'possessive-articles' && cue.map((x) => /^(ich|du|er|sie|es|wir|ihr|Sie)\b(.*)/u.exec(x)).find(Boolean);
  if (who && noun) return owner(form, noun, who[2].includes('Plural') ? 'sie (Plural)' : who[1]);
  if (/^(?:der|die|das|den|k?ein(?:e|en)?|(?:mein|dein|sein|ihr|unser)(?:e|en)?)$/u.test(low) && noun) return articleClue(low, noun, { early, sentence: question, why: item.explanationDe || '', printed: cue.join(' ') });
  if (/^(?:den|einen|die|das|eine|ein)\s+\p{Lu}/u.test(form)) return join(t('Schreiben Sie Artikel und Nomen.', 'Write the article and the noun.', 'اكتب الأداة والاسم.'), articleClue(words(form)[0], words(form)[1], { early, sentence: question.replace('___', form), why: item.explanationDe || '', printed: cue.join(' ') }));
  if (SMALL[low] && !infinitive) return SMALL[low];
  if (/^(?:ich|er|sie|es|wir|ihr)$/u.test(low)) return pronounClue(form, question);
  if (infinitive) return verbClue(question, infinitive, low);
  if (topic === 'yes-no-questions') return t('Hier fehlt das Verb. In dieser Frage steht es ganz vorn. Achten Sie auf seine Form.', 'The verb is missing here. In this question it comes first. Watch its form.', 'ينقص الفعل هنا. في هذا السؤال يأتي في البداية. انتبه إلى صيغته.');
  return null;
}

function sentenceClue(item, answer, question) {
  const { topic } = item, tokens = words(answer), end = tokens.at(-1)?.toLowerCase(), opening = /Beginnen Sie mit „([^“]+)“/u.exec(question)?.[1];
  const small = PREFIX.test(end) && new RegExp(`\\b${end}\\p{Ll}{3,}`, 'u').test(question);
  if (topic === 'imperative') return join(/\bSie\b/u.test(answer) ? IMPERATIVE.sie : /\[\s*ihr\b|\/\s*ihr\s*[/\]]/u.test(question) ? IMPERATIVE.ihr : IMPERATIVE.du, small ? t('Der kleine Teil des Verbs steht ganz am Ende.', 'The small part of the verb goes to the very end.', 'والجزء الصغير من الفعل يأتي في آخر الجملة.') : null);
  const asks = /\?\s*$/u.test(answer), w = /^(?:wer|was|wo|wohin|woher|wann|warum|wie|welche)/iu.test(answer);
  const order = asks && !w ? t('Zuerst das Verb, dann die Person oder Sache.', 'First the verb, then the person or thing.', 'أولًا الفعل ثم الشخص أو الشيء.')
    : asks ? t('Zuerst das Fragewort, dann das Verb, dann die Person oder Sache.', 'First the question word, then the verb, then the person or thing.', 'أولًا أداة الاستفهام ثم الفعل ثم الشخص أو الشيء.')
      : opening && MOVED.test(opening) ? t(`Direkt nach „${opening}“ kommt das Verb, dann die Person oder Sache.`, `The verb comes straight after “${opening}”, then the person or thing.`, `يأتي الفعل بعد «${opening}» مباشرة ثم الشخص أو الشيء.`)
        : t('Das Verb steht auf Position 2.', 'The verb goes in position 2.', 'يأتي الفعل في الموضع الثاني.');
  const own = /^Wie geht es\b/u.test(answer) ? t('Zuerst das Fragewort, dann das Verb, dann „es“.', 'First the question word, then the verb, then “es”.', 'أولًا أداة الاستفهام ثم الفعل ثم «es».')
    : /^Wie viele?\s+\p{Lu}/u.test(answer) ? ((noun) => t(`„${tokens.slice(0, 2).join(' ')}“ und „${noun}“ stehen zusammen am Anfang. Dann kommt das Verb, dann die Person.`, `“${tokens.slice(0, 2).join(' ')}” and “${noun}” stand together at the beginning. Then comes the verb, then the person.`, `تأتي «${tokens.slice(0, 2).join(' ')}» و«${noun}» معًا في البداية. ثم يأتي الفعل ثم الشخص.`))(tokens[2]) : null;
  const listedVerb = (question.match(/\[([^\]]*)\]/u)?.[1] || '').split('/').map((x) => x.trim()).find((x) => /^\p{Ll}+n$/u.test(x) && !/^(?:in|an|von|dann|wann|ein|kein|mein|dein|sein)$/u.test(x)) || (/\/\s*sein\s*[/\]]|\[\s*sein\s*\//u.test(question) ? 'sein' : '');
  const used = listedVerb && tokens.find((x) => x.toLowerCase().startsWith(/^[^aeiouäöüy]*/iu.exec(listedVerb)[0]) && x.toLowerCase() !== listedVerb && new RegExp(`${listedVerb.replace(/e?n$/u, '').slice(-1)}(?:e|e?st|e?t|en)?$`, 'iu').test(x));
  const fits = /^(?:sein|haben)$/u.test(listedVerb) ? t(`Welche Form von „${listedVerb}“ passt?`, `Which form of “${listedVerb}” fits?`, `ما صيغة «${listedVerb}» المناسبة؟`)
    : used && !MODAL.test(listedVerb) && vowel(used) !== vowel(listedVerb) ? t('Welche Endung braucht es? Auch der Vokal ändert sich.', 'Which ending does it need? The vowel changes too.', 'ما النهاية التي يحتاجها؟ ويتغيّر حرف العلة أيضًا.')
      : t('Passt die Endung vom Verb?', 'Does the ending of the verb fit?', 'هل نهاية الفعل مناسبة؟');
  if (topic === 'modal-verbs-intro') return join(order, t('Das andere Verb steht ganz am Ende im Infinitiv.', 'The other verb goes to the very end, in the infinitive.', 'أما الفعل الآخر فيأتي في آخر الجملة بصيغة المصدر (Infinitiv).'));
  if (topic === 'perfekt-intro' || /im Perfekt/u.test(question)) return t('Auf Position 2 steht das Hilfsverb. Das Partizip steht ganz am Ende.', 'The helping verb is in position 2. The participle goes to the very end.', 'يأتي الفعل المساعد في الموضع الثاني. ويأتي اسم المفعول في آخر الجملة.');
  if (small) return join(order, t('Das Verb ist trennbar: Der kleine Teil steht ganz am Ende.', 'The verb is separable: the small part goes to the very end.', 'الفعل منفصل: يأتي الجزء الصغير في آخر الجملة.'));
  const dative = topic === 'dative-prepositions-intro' && /\/\s*(mit|bei|von|zu|aus|nach|seit)\b/u.exec(question)?.[1];
  if (dative) return join(order, DATIVE(dative));
  const accusative = /\/\s*(für|ohne|durch|gegen|um)\b/u.exec(question)?.[1], masculine = /\b(?:den|einen|meinen|deinen|keinen)\b/u.test(answer) && !/\b(?:den|einen|meinen|deinen|keinen)\b/u.test(question);
  if (masculine && accusative) return join(order, CHANGES(false, accusative));
  if (masculine) return join(order, CHANGES(A11.has(topic)));
  const listed = /\/\s*(ein|kein|mein|dein|sein|unser)\s*[/\]]/u.exec(question)?.[1];
  if (listed && new RegExp(`\\b${listed}e\\b`, 'u').test(answer)) return join(order, t(`Und welche Endung braucht „${listed}“ vor diesem Nomen?`, `And which ending does “${listed}” need before this noun?`, `وما النهاية التي تحتاجها «${listed}» قبل هذا الاسم؟`));
  return join(own || order, fits);
}

function correctionClue(item, answer, question, early) {
  const wrong = /„([^“]+[.!?])“/u.exec(question)?.[1];
  if (!wrong) return null;
  const a = words(wrong), b = words(answer), at = b.findIndex((x, i) => x !== a[i]);
  if ([...a].sort().join().toLowerCase() === [...b].sort().join().toLowerCase()) return join(t('In der Aufgabe sind alle Wörter richtig. Nur die Reihenfolge ist falsch.', 'In the task all the words are right. Only the order is wrong.', 'في التمرين كل الكلمات صحيحة. الترتيب وحده خطأ.'), /\?$/u.test(answer) ? t('Wo steht das Verb in einer Frage mit Fragewort?', 'Where does the verb go in a question with a question word?', 'أين يأتي الفعل في سؤال فيه أداة استفهام؟') : /Satzende/u.test(question) ? t('Wohin gehört das zweite Verb?', 'Where does the second verb go?', 'أين مكان الفعل الثاني؟') : t('Wohin gehört das Verb?', 'Where does the verb go?', 'أين مكان الفعل؟'));
  if (item.topic === 'imperative') return IMPERATIVE[/^ihr\b/iu.test(wrong) ? 'ihr' : /^du\b/iu.test(wrong) ? 'du' : 'sie'];
  if (b.length < a.length) return t('Lassen Sie ein Wort weg. Alle anderen bleiben gleich.', 'Leave out one word. All the others stay the same.', 'احذف كلمة واحدة. وتبقى الكلمات الأخرى كما هي.');
  const old = a[at], form = b[at];
  if (!form) return null;
  if (old === 'Gute') return t('Am Ende von „Gute“ fehlt ein Buchstabe.', 'One letter is missing at the end of “Gute”.', 'ينقص حرف في آخر كلمة «Gute».');
  const gap = [...b]; gap[at] = '___';
  const noun = b.slice(at + 1).find((x) => /^\p{Lu}/u.test(x));
  const preposition = /^(?:mit|bei|von|zu|aus|nach|seit)$/iu.test(b[at - 1] || '') && b[at - 1].toLowerCase();
  if (preposition && noun && /^(?:d|ein|mein|dein|sein|ihr)er$/u.test(form)) return t(`„${preposition}“ steht mit Dativ, und „${noun}“ ist feminin. Welcher Artikel passt dann?`, `“${preposition}” takes the dative, and “${noun}” is feminine. Which article fits then?`, `بعد «${preposition}» تأتي حالة «Dativ»، و«${noun}» مؤنّث. ما الأداة المناسبة إذن؟`);
  if (preposition && /^(?:d|ein|mein|dein|sein|ihr)em$/u.test(form)) return DATIVE(preposition, form);
  if (/^(?:der|die|das|den|k?ein(?:e|en)?|(?:mein|dein|sein|ihr|unser)(?:e|en)?)$/iu.test(form) && noun) return articleClue(form, noun, { early, sentence: b.join(' '), why: item.explanationDe || '' });
  if (form === 'nicht' && /^kein/u.test(old)) { const place = b.slice(at + 1).join(' ').replace(/[.!?]$/u, ''); return t(`„${place}“ ist ein Ort. Vor einem Ort steht nicht „kein“, sondern ein anderes Wort.`, `“${place}” is a place. Before a place you do not use “kein” but another word.`, `«${place}» مكان. قبل المكان لا نستخدم «kein» بل كلمة أخرى.`); }
  if (SMALL[form.toLowerCase()]) return SMALL[form.toLowerCase()];
  if (/Pronomen/u.test(question)) return pronounClue(form, gap.join(' '));
  if (/^(?:ist|sind|hat|haben|bin)$/u.test(form) && /^(?:ist|sind|hat|haben|bin|habe)$/u.test(old) && item.topic === 'perfekt-intro') return AUXILIARY;
  if (item.topic === 'perfekt-intro') return participle(form);
  if (/würde/u.test(answer)) return t('Nach „würde gern“ steht das zweite Verb am Ende im Infinitiv.', 'After “würde gern” the second verb stands at the end, in the infinitive.', 'بعد «würde gern» يأتي الفعل الثاني في النهاية بصيغة المصدر (Infinitiv).');
  if (/^(?:war|hatte)/u.test(form)) return t('„Gestern“ ist vorbei. In welcher Zeit steht das Verb dann?', '“Gestern” is over. Which tense does the verb take then?', '«Gestern» مضى. في أي زمن يأتي الفعل إذن؟');
  const s = subjectOf(gap.join(' '), form);
  return s && join(goesWith(s), t(`„${old}“ passt nicht dazu. Welche Form ist richtig?`, `“${old}” does not fit. Which form is right?`, `«${old}» لا يناسبه. ما الصيغة الصحيحة؟`), vowel(old) !== vowel(form) && form.length > 4 ? t('Auch der Vokal ändert sich.', 'The vowel changes too.', 'ويتغيّر حرف العلة أيضًا.') : null);
}

/** A verb gap with printed forms names no infinitive: it is one of the forms, or the topic says it. */
function pickedVerb(item, question) {
  const infinitive = { 'verb-sein': 'sein', 'verb-haben': 'haben' }[item.topic] || (item.topic === 'present-tense-regular' && item.options.find((x) => /^\p{Ll}+en$/u.test(x)));
  return infinitive ? verbClue(question, infinitive, item.answer.toLowerCase()) : null;
}

/** The clue for a typed exercise of the A1 pools, or null when no rule fits (the general line speaks then). */
export function a1Clue(item) {
  if (!item?.topic || item.exchange || typeof item.answer !== 'string' || !('minLektion' in item)) return null;
  const question = item.questionDe || '', early = A11.has(item.topic);
  if (item.options?.length) return choiceClues[String(item.id).slice(0, 8)] || (item.type === 'fill_blank' ? pickedVerb(item, question) || gapClue(item, item.answer, question, early) : null);
  if (item.type === 'fill_blank') return gapClue(item, item.answer, question, early);
  if (item.type === 'sentence_building') return sentenceClue(item, item.answer, question);
  return item.type === 'error_correction' ? correctionClue(item, item.answer, question, early) : null;
}
