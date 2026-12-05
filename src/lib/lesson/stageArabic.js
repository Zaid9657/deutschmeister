import { taskArabic, writingArabic } from './arabicHelp.js';

// Sources are the actions the screen asks for. Sentence cues and dialogue are lesson input,
// not commands; the mode supplies their action, and every printed constraint is added below.
export const STAGE_COMMANDS_AR = {
  scene: [["Listen, choose the meaning, then say it.", "استمعوا إلى الحوار، واختاروا معناه، ثم قولوا الجملة بصوتكم."]],
  sound: [["Listen, then choose.", "استمعوا إلى النموذج، ثم اختاروا الإجابة حسب تعليمات السؤال."]],
  read: [["Read and answer.", "اقرؤوا النص، ثم أجيبوا عن الأسئلة."]],
  fluency: [["Say it from memory.", "قولوا الجملة من الذاكرة قبل سماع النموذج."]],
  check: [["Answer on your own.", "أجيبوا بأنفسكم في Abschlusscheck. يمكنكم الكتابة بدل الكلام. الجواب بعد إظهار النموذج تدريب بمساعدة."]],
  intro: [["Start the lesson", "اطّلعوا على أهداف الدرس، ثم ابدؤوا. يمكنكم المتابعة على مراحل وحفظ موضع التوقّف."]],
  warmup: [["A quick refresher", "راجعوا البطاقة وأجيبوا قبل إظهار الجواب، ثم قيّموا مدى تذكّركم."]],
  pretest: [["Just write what you can.", "اكتبوا ما تستطيعون. هذه محاولة أولى قبل التعلّم، وليست اختبارًا للدرجات."]],
  dialog: [["Listen and read", "استمعوا إلى الحوار واقرؤوه. اعرضوا السطر التالي للمتابعة، أو اعرضوا الحوار كاملًا."]],
  wortfeld: [
    ["Tap a card for the translation, the speaker to hear it.", "اضغطوا البطاقة لعرض الترجمة، وزر الصوت لسماع الكلمة."],
    ["Say the German word to yourself, then tap the card to check.", "قولوا الكلمة الألمانية من الذاكرة، ثم اضغطوا البطاقة للتحقّق."]
  ],
  notice: [["More examples", "اقرؤوا القاعدة والأمثلة. يمكنكم إظهار أمثلة إضافية ثم المتابعة."]],
  phonetik: [
    ["Listen and repeat", "استمعوا ثم كرّروا بصوت مسموع."],
    ["Stress falls on the capitalised syllable.", "يقع النبر على المقطع المكتوب بحروف كبيرة."]
  ],
  practice: [["Your answer", "أجيبوا بحسب المطلوب، ثم اضغطوا زر التحقّق."]],
  derived: [["More practice", "تدرّبوا على مثال آخر، ثم تحقّقوا من جوابكم."]],
  dictation: [
    ["Listen to the line and write it down.", "استمعوا إلى الجملة ثم اكتبوها."],
    ["Your browser can't play audio — here is the line to copy:", "إذا تعذّر تشغيل الصوت، انسخوا الجملة الظاهرة. هذا تدريب على الكتابة، وليس دليلًا على فهم المسموع."]
  ],
  speaking: [
    ["Repeat first, then speak freely", "اقرؤوا الجملة بصوت مسموع أولًا، ثم تكلّموا بحرية بحسب المطلوب."],
    ["The speaking coach listens and gives you feedback automatically. Afterwards you'll come back here.", "يستمع مدرّب المحادثة إلى كلامكم ويقدّم ملاحظات تلقائية، ثم تعودون إلى هنا."]
  ],
  writing: [["You can hand in one improved version. It does not use up another task.", "يمكنكم إرسال نسخة محسّنة واحدة من نصّكم. لن تُحسب مهمة جديدة."]],
  requeue: [["Try again", "حاولوا مرة أخرى في الأسئلة التي تحتاج إلى مراجعة."]],
  recap: [
    ["What you practised in this lesson", "هذه الأهداف التي تدرّبتم عليها في الدرس."],
    ["At the chapter checkpoint", "في نهاية الفصل ستجرّبون مهام جديدة في Checkpoint لتروا ما تستطيعون فعله بأنفسكم. راجعوا بطاقات الدرس في موعد المراجعة."]
  ],
  checkpoint: [
    ["Start the checkpoint", "اقرؤوا تعليمات كل مهمة ثم أجيبوا. استمعوا إلى الصوت قبل الإجابة عن أسئلة الاستماع. السؤال الذي لم يُسمع لا يُقيَّم. يمكنكم قراءة النص بدلًا من الاستماع للتدرّب فقط."],
    ["20 tasks from the chapter", "يتكوّن Checkpoint من عشرين مهمة من دروس الفصل مع مراجعة قواعد سابقة. يشمل الاستماع والقراءة والقواعد والكتابة والقراءة بصوت مسموع. هذا اختبار للمقرّر، وليس محاكاة للامتحان الرسمي."],
    ["Practise first", "تدرّبوا أولًا على المهام المقترحة لمراجعة ما يحتاج إلى تدريب، ثم أعيدوا Checkpoint."],
    ["Without a recording the Sprechen part isn't scored, but it's still part of the test.", "من دون تسجيل صوتي لا يُقيَّم جزء Sprechen، لكنه يبقى ضمن المهام."],
    ["Without an AI assessment this task doesn't count towards the Schreiben result, but it's still part of the test.", "من دون تقييم آلي لا تدخل مهمة الكتابة هذه في نتيجة Schreiben، لكنها تبقى ضمن المهام."],
    ["Try these few turns with the speaking coach, using your own details and without reading a model answer.", "تدرّبوا على خطوات الحوار مع مدرّب المحادثة، باستعمال بياناتكم الشخصية ومن دون قراءة جواب نموذجي."],
    ["In the coach, use “Back to checkpoint”. Then reflect here on how it went.", "استعملوا زر العودة إلى Checkpoint في مدرّب المحادثة. ثم قيّموا هنا كيف سار الحوار."],
    ["I answered personally and asked a question without reading an answer.", "أكّدوا هذه العبارة إذا أجبتم ببياناتكم وطرحتم سؤالًا من دون قراءة جواب."],
    ["Your own self-check, not a conversation score. It does not change the checkpoint result.", "هذا تقييمكم الشخصي، وليس درجة للمحادثة، ولا يغيّر نتيجة Checkpoint."]
  ],
};

export const ITEM_COMMANDS_AR = {
  fill_blank: ["Fill the gap.", "أكملوا الفراغ بالكلمة أو الصيغة المطلوبة."],
  multiple_choice: ["Choose the answer.", "اختاروا الجواب المناسب."],
  sentence_building: ["Build the sentence.", "كوّنوا الجملة بحسب المطلوب."],
  error_correction: ["Correct the error.", "صحّحوا الخطأ المطلوب فقط."],
  word_order: ["Put the words in order.", "رتّبوا الكلمات لتكوين الجملة."],
  match: ["Match the pairs.", "صِلوا كل كلمة بما يناسبها."],
  listen_select: ["Choose the line you heard.", "استمعوا ثم اختاروا الجملة التي سمعتموها. من دون صوت يمكنكم قراءة النموذج للتدرّب فقط."],
};
const entry = ([source, arabic]) => ({ source, arabic });

/** Task type provides the action for a sentence cue; required openings and restrictions stay binding. */
export function itemInstructionEntries(item) {
  const entries = [];
  const mode = ITEM_COMMANDS_AR[item.type];
  entries.push({ source: item.type, arabic: mode?.[1] || null });
  const en = item.questionEn || item.promptEn || '';
  const exact = taskArabic(en);
  if (exact) entries.push({ source: en, arabic: exact });
  for (const match of en.matchAll(/\bUse an? (definite|indefinite) article\b/giu)) entries.push({ source: match[0], arabic: match[1].toLowerCase()==='definite' ? 'استعملوا أداة التعريف.' : 'استعملوا أداة التنكير.' });
  for (const match of en.matchAll(/\buse [“„"']?(ein|eine|einen|einem|einer|eines)[”"']?(?=[).,;\s]|$)/giu)) entries.push({ source: match[0], arabic: 'استعملوا أداة التنكير ' + match[1] + ' بالصيغة المناسبة.' });
  let m = en.match(/Begin with “([^”]+)”/u);
  if (m) entries.push({ source: m[0], arabic: 'ابدؤوا بـ ' + m[1] + '.' });
  if (/Write the (?:whole|complete) sentence/u.test(en)) entries.push({ source: 'Write the whole sentence.', arabic: 'اكتبوا الجملة كاملة، وليس الكلمة الناقصة فقط.' });
  if (/present tense|Präsens/u.test(en)) entries.push({ source: 'Use the present tense (Präsens).', arabic: 'استعملوا زمن الحاضر Präsens.' });
  if (/simple past|Präteritum/u.test(en)) entries.push({ source: 'Use the simple past (Präteritum).', arabic: 'استعملوا الماضي البسيط Präteritum.' });
  if (/perfect tense|Perfekt/u.test(en)) entries.push({ source: 'Use Perfekt.', arabic: 'استعملوا زمن الماضي Perfekt.' });
  if (/number as a word|German number word/u.test(en)) entries.push({ source: 'Write the number as a word.', arabic: 'اكتبوا العدد بالكلمات بالألمانية.' });
  if (/verb (?:comes first|in position 2)/u.test(en)) entries.push({ source: 'Put the verb in the required position.', arabic: /comes first/u.test(en) ? 'ضعوا الفعل في بداية السؤال.' : 'ضعوا الفعل في الموقع الثاني.' });
  if (/Put the infinitive at the end/u.test(en)) entries.push({ source: 'Put the infinitive at the end.', arabic: 'ضعوا الفعل في المصدر في نهاية الجملة.' });
  if ((m = en.match(/change only the word [“„]([^”]+)”/iu))) entries.push({ source: m[0], arabic: 'غيّروا الكلمة ' + m[1] + ' فقط.' });
  else if (/change only the (?:verb|article|error)/iu.test(en)) entries.push({ source: 'Change only the named error.', arabic: /article/iu.test(en) ? 'غيّروا الأداة المطلوبة فقط.' : /verb/iu.test(en) ? 'غيّروا الفعل المطلوب فقط.' : 'غيّروا الخطأ المطلوب فقط.' });
  if (/contracted form/u.test(en)) entries.push({ source: 'Use the contracted form.', arabic: 'استعملوا الصيغة المختصرة.' });
  if (/\bformal\b|\bSie-form\b/iu.test(en) && !exact?.includes('المخاطبة الرسمية')) entries.push({ source: 'Use formal address (Sie).', arabic: 'استعملوا صيغة المخاطبة الرسمية Sie.' });
  if ((m = en.match(/^Ask a friend\b/iu))) {
    const informal = /\b(?:du|dir|dich|dein(?:e|en|em|er|es)?)\b/iu.test(item.questionDe || item.promptDe || '');
    if (!exact?.includes('صديقة') || informal && !exact.includes('du')) {
      entries.push({ source: m[0], arabic: informal
        ? 'اسألوا صديقةً واستعملوا صيغة المخاطبة غير الرسمية du.' : 'اسألوا صديقةً.' });
    }
  }
  if (item.topic === 'imperative' && item.type === 'fill_blank') {
    const person = item.questionDe?.match(/\([^()]*,\s*(du|ihr)\)$/u)?.[1];
    const cue = en.match(/^Ask (Tim|Lena and Tim)\./u);
    if (cue && person) {
      entries.push({ source: cue[0], arabic: person === 'du'
        ? 'خاطبوا Tim بصيغة الأمر غير الرسمية du.'
        : 'خاطبوا Lena وTim بصيغة الأمر غير الرسمية للجمع ihr.' });
    }
  }
  if ((m = en.match(/\bsubject:\s*sie\s*=\s*she\b/iu))) entries.push({ source: m[0], arabic: 'تشير sie هنا إلى امرأة واحدة.' });
  return entries;
}

/** An untranslated actual task produces null: coverage tests walk the built curricula and reject it. */
export function stageInstructionEntries(stage) {
  if (!stage) return [];
  const entries = (STAGE_COMMANDS_AR[stage.kind] || []).map(entry);
  const add = (source, arabic = taskArabic(source)) => { if (source) entries.push({ source, arabic }); };
  if (['scene', 'sound', 'read'].includes(stage.kind)) {
    const walk = (value) => {
      if (!value || typeof value !== 'object') return;
      for (const [key, child] of Object.entries(value)) {
        if (['questionEn', 'instructionEn', 'promptEn', 'taskEn'].includes(key) && typeof child === 'string') add(child);
        else if (child && typeof child === 'object') walk(child);
      }
    };
    walk(stage);
  }
  if (stage.kind === 'pretest') add(stage.pretest?.promptEn);
  if (stage.kind === 'notice') {
    add(stage.notice?.bodyEn, stage.notice?.bodyAr || taskArabic(stage.notice?.bodyEn));
    add(stage.notice?.readingExample?.questionEn);
  }
  if (stage.kind === 'phonetik') add(stage.phonetik?.focus);
  if (stage.kind === 'speaking') add(stage.open?.promptEn);
  if (stage.kind === 'writing') {
    const task = stage.schreiben;
    const ar = writingArabic(task);
    add(task?.taskDe, ar?.[0]);
    const points = task?.kind === 'formular' ? task.fields : task?.leitpunkte;
    for (const [i, source] of (points || []).entries()) add(source, ar?.[i + 1]);
  }
  if (['practice', 'derived', 'requeue'].includes(stage.kind)) {
    for (const item of stage.items || []) entries.push(...itemInstructionEntries(item));
  }
  return entries;
}
// A reading question is present both in the passage and in the interactive items.
// Keep every source for the translation audit, but show each instruction once, in order.
export const stageArabic = (stage) => [...new Set(stageInstructionEntries(stage).map((line) => line.arabic).filter(Boolean))];
