import { playerCopy } from './playerCopy.js';
import { playerTitles } from './playerTitles.js';

// Only interface copy. The player, including its original scoring, recordings
// and history, stays mounted when a learner changes the reading language.
const words = Object.assign(Object.create(null), playerTitles, playerCopy, {
  'I am a student.': 'أنا طالبة.',
  'Nice to meet you! I am Ana.': 'تشرّفت بمعرفتك! أنا آنا.',
  'What goes on the form? Read the notice. Look for “Formular” (form).': 'ماذا تكتب في الاستمارة؟ اقرأ الإعلان وابحث عن كلمة Formular.',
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
  [/^(\d+) topics to review$/, (_,n) => n + ' موضوعات للمراجعة'],
  [/^([AB][12]\.\d) \/ Unit (\d+[ABCD]?)$/, (_,l,n) => l + ' · الوحدة ' + n],
  [/^About (\d+) (?:minutes?|min)(?: · (?:(\d+) sessions|two sessions))?$/, (_, n, k) => 'نحو ' + n + ' دقيقة' + (k ? ' · ' + k + ' جلسات' : _.includes('two') ? ' · جلستان' : '')],
  [/^(\d+) (sessions|new words|units|chapters)$/, (_, n, k) => n + ' ' + words[k]],
  [/^(\d+) chapters · (\d+) units$/, (_, a,b) => a + ' فصلًا · ' + b + ' وحدة'],
  [/^(Chapter|Session|Activity|Lesson|Unit|Checkpoint|Part|Item|Start part|Practice|Words) (\d+[ABCD]?(?:[–-]\d+)?)(?:( of |\s*\/\s*)(\d+))?$/, (_, k,a,sep,b) => words[k] + ' ' + a + (b ? ' من ' + b : '')],
  [/^([AB][12]\.\d) \/ Lesson (\d+)$/, (_, level,n) => level + ' · الدرس ' + n],
  [/^Play line (\d+)(.*)$/, (_, n,speaker) => 'شغّل الجملة ' + n + speaker],
  [/^Listen to (.+)$/, (_, word) => 'استمع إلى ' + word],
  [/^(\d+\s*\/\s*\d+) confirmed$/, (_, n) => 'تم تأكيد ' + n],
  [/^Play at (\d+(?:\.\d+)?)×$/, (_, n) => 'تشغيل بسرعة ' + n + '×'],
];

function phrase(key) {
  if (words[key]) return words[key];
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
export function localizePlayer(root) {
  const memory = new WeakMap();
  // The document itself may be Arabic. Only boundaries inside this player count.
  const excluded = el => {
    const boundary = el?.closest(skip);
    return boundary && boundary !== root && root.contains(boundary);
  };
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
    const paired = !key && node.parentElement?.matches('summary') &&
      node.parentElement.querySelector(':scope > span[lang="ar"]')?.textContent.trim();
    const ar = paired && value.trim() ? ' ' : interfaceArabic(value);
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
    if (node.nodeType !== 1 || (!restore && excluded(node))) return;
    for (const attr of attrs) apply(node,attr,node.getAttribute(attr),restore);
    for (const child of node.childNodes) visit(child,restore);
  }
  const sourceLang = root.lang;
  root.lang = 'ar';
  root.dataset.reading = 'ar';
  const observer = new MutationObserver(records => {
    for (const r of records) {
      if (!root.contains(r.target)) continue;
      if (r.type === 'attributes') {
        if (!excluded(r.target)) apply(r.target,r.attributeName,r.target.getAttribute(r.attributeName),false);
      } else if (r.type === 'characterData') visit(r.target);
      else for (const child of r.addedNodes) visit(child);
    }
  });
  visit(root);
  observer.observe(root, { subtree:true, childList:true, characterData:true, attributeFilter:attrs });
  return () => {
    observer.disconnect();
    visit(root,true);
    root.lang = sourceLang;
    delete root.dataset.reading;
  };
}
