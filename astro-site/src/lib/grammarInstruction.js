import { grammarCues } from './grammarCues.js';

// The translation is optional help. A task still needs its subject, polarity
// and verb when read without it. Only transfer instructions, never an answer.
const byPrompt = {
  'Anna ist deine Freundin.': 'Which pronoun would you use to address a close friend?',
  'Du sprichst mit deinem Lehrer.': 'Which pronoun would you use to address your teacher formally?',
  'Bist du müde? – ...': 'Say no and explain that you are awake.',
  'Kommst du aus Italien? – ...': 'Say yes and repeat the statement.',
  'Warum kein Artikel?': 'Consider the plural in the sentence “Ich sehe Bücher.”',
  'Wie sagt man das?': 'Introduce yourself as a teacher.',
  'Das Mädchen ist neu. ___ ist nett.': 'Use the grammatical gender of the noun here.',
};

function taskCue(ex, slug) {
  const de = ex.question_de || '';
  const en = ex.question_en || '';
  if (ex.exercise_type === 'sentence_building') {
    // [we] + [play / football] is reduced to [spielen / Fußball] in German.
    if (/\[we\]/i.test(en) && !/\bwir\b/i.test(de)) return 'Write about yourself and your group. Use the first person plural.';
    if (/\[sie \//.test(de) && /\bshe\b/i.test(en)) return 'One woman is the subject.';
    if (/\[sie \//.test(de) && /\bthey\b/i.test(en)) return 'Several people are the subject.';
    if (!/Präteritum|Perfekt/.test(de)) {
      if (/Plusquamperfekt/.test(en) && /Präteritum/.test(en)) return 'Use the past perfect for the earlier event and the simple past for the later one.';
      if (/Präteritum|simple past/i.test(en)) return 'Use the simple past.';
      if (/\bPerfekt\b|present perfect/i.test(en)) return 'Use the perfect tense.';
    }
  }
  if (['definite-articles', 'nouns-gender'].includes(slug) && ['fill_blank', 'sentence_building'].includes(ex.exercise_type)) {
    return 'Use the definite article.';
  }
  if (slug === 'indefinite-articles' && ex.exercise_type === 'fill_blank') {
    return /\bnegation\b/i.test(en) ? 'Make the sentence negative.' : 'Use a positive indefinite article.';
  }
  if (slug === 'personal-pronouns' && /\(formal you\)/i.test(en)) return 'Address the person directly and formally.';
  if (/^Sie ___/.test(de)) {
    if (/\bshe\b/i.test(en) || /\(she\)/i.test(de)) return 'One woman is the subject.';
    if (/\bthey\b/i.test(en)) return 'Several people are the subject.';
    if (/\bformal\b/i.test(en)) return 'Address the person directly and formally.';
  }
  if (['personal-pronouns', 'indefinite-articles', 'yes-no-questions'].includes(slug)) return byPrompt[de];
}

// An initial capital in “Sie ist meine Mutter” is just sentence position.
// Formal address in the middle of a sentence or a formal gap is meaningful.
export function isFormalAddress(ex) {
  const key = String(ex.correct_answer ?? '').trim();
  return /\s(?:Sie|Ihnen|Ihr(?:e[nmsr]?)?)\b/.test(key)
    || (/^(?:Sie|Ihnen|Ihr(?:e[nmsr]?)?)$/.test(key)
      && /\b(?:formal|formell|polite|höflichkeitsform)\b/i.test([ex.question_en, ex.question_de].join(' ')));
}

export function prepareGrammarExercise(ex, slug) {
  const task = { ...ex };
  if (ex.exercise_type === 'fill_blank') {
    Object.assign(task, grammarCues[slug]?.[ex.question_de]);
    if (slug === 'imperative-mood') {
      // The exact same German gap is used for du, ihr and formal Sie.
      const [, address, verb] = ex.question_en?.match(/\((du|ihr|Sie), ([a-zäöüß]+)\)/u) ?? [];
      if (address) {
        task.verbCue = verb;
        task.cue = address === 'du' ? 'Address one friend.' : address === 'ihr'
          ? 'Address several friends.' : 'Address the person directly and formally.';
      }
    }
    if (['nominative-case', 'accusative-intro', 'prepositions-accusative', 'dative-case',
         'two-way-prepositions', 'temporal-prepositions', 'genitive-case', 'genitive-prepositions',
         'passive-voice-present', 'verbs-with-prepositions', 'nominalization'].includes(slug)
         && !ex.question_de?.includes('(')) {
      if (/^(der|die|das|den|dem|des)$/i.test(ex.correct_answer)) task.cue = 'Use the definite article.';
      if (/^ein(?:e[nmsr]?)?$/i.test(ex.correct_answer)) task.cue = 'Use a positive indefinite article.';
    }
  }
  const cue = taskCue(ex, slug);
  if (cue) task.cue = cue;
  if (ex.exercise_type !== 'multiple_choice' && isFormalAddress(ex)) task.formalAddress = true;
  if (ex.exercise_type === 'fill_blank'
      && ['present-tense-regular', 'separable-verbs-intro', 'yes-no-questions'].includes(slug)) {
    const verb = ex.question_en?.match(/(?:\bverb:\s*|\()(sein|[a-zäöüß]+(?:en|ern|eln))\b/iu)?.[1];
    if (verb) task.verbCue = verb;
  }
  return task;
}
