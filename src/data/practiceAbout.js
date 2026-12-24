// What each practice page says about itself, below its controls.
//
// Four app pages were nearly empty for a reader that does not run JavaScript:
// /listening/ served 37 words, /reading/ 48, /speaking/ 133 and /analyze/ 166
// (measured on the live site, 2026-12-23). A crawler or an AI assistant could
// not tell from them what the tool does, what it contains or what it costs.
//
// ONE source for the React page and for scripts/prerender-spa-routes.mjs, so the
// text a crawler reads is the text a visitor sees (tests/practice-about.test.mjs
// holds the two together). Every figure is a constant from marketing.js — none
// is typed here. Plain strings only: the prerender script escapes nothing.

import {
  ANON_DAILY_LIMIT,
  FREE_LEVEL_LABEL,
  LEVEL_COUNT,
  LISTENING_DIALOGUE_COUNT,
  LISTENING_EXERCISE_COUNT,
  PRO_DAILY_LIMIT,
  PRO_SPEAKING_SESSIONS_PER_MONTH,
  READING_LESSON_COUNT,
  TRIAL_DAILY_LIMIT,
  TRIAL_DAYS,
  TRIAL_SPEAKING_SESSIONS,
} from './marketing.js';

/** Plays per dialogue. Source: MAX_PLAYS, src/components/listening/AudioPlayer.jsx (tests hold them together). */
export const LISTENING_MAX_PLAYS = 3;

const PER_LEVEL = LISTENING_EXERCISE_COUNT / LEVEL_COUNT;

export const PRACTICE_ABOUT = {
  listening: {
    en: {
      title: 'How the listening practice works',
      paragraphs: [
        `There are ${LISTENING_EXERCISE_COUNT} listening exercises: ${PER_LEVEL} for each of the ${LEVEL_COUNT} levels from A1.1 to B2.2, built from ${LISTENING_DIALOGUE_COUNT} native-speaker dialogue lines. An exercise is a set of short dialogues with questions, written for its level.`,
        `You listen, answer the questions for each dialogue, and in some tasks type exactly what you heard. The audio can be played ${LISTENING_MAX_PLAYS} times, so you practise understanding without unlimited repeats, as in an exam. When you hand in your answers you see which were right, and the written text of every dialogue opens for review.`,
      ],
      pointsTitle: 'Three habits that help',
      points: [
        'Read the questions before you press play, so you know what to listen for.',
        'Answer while a dialogue is playing instead of waiting for the end.',
        'Afterwards, read the text of the dialogue and listen once more to the lines you missed.',
      ],
      faqTitle: 'Questions about the listening practice',
      faq: [
        { q: 'Is the listening practice free?', a: `Level ${FREE_LEVEL_LABEL} is open without paying and without an account. The higher levels need course access or a qualifying existing subscription.` },
        { q: 'Which level should I start with?', a: 'Take the level test first. It takes about 15 to 20 minutes and places you between A1 and B2. If an exercise feels easy, move up one level.' },
        { q: 'Does it use the format of an exam?', a: 'It trains the skill every listening exam tests: understanding everyday dialogues with a limited number of plays. The exact task types of telc and Goethe exams are described in our exam guides.' },
      ],
    },
    de: {
      title: 'So funktioniert das Hörtraining',
      paragraphs: [
        `Es gibt ${LISTENING_EXERCISE_COUNT} Hörübungen: ${PER_LEVEL} für jede der ${LEVEL_COUNT} Stufen von A1.1 bis B2.2, aufgebaut aus ${LISTENING_DIALOGUE_COUNT} Dialogzeilen von Muttersprachlern. Eine Übung besteht aus kurzen Dialogen mit Fragen, geschrieben für ihre Stufe.`,
        `Sie hören zu, beantworten die Fragen zu jedem Dialog und schreiben in manchen Aufgaben genau auf, was Sie gehört haben. Die Aufnahme lässt sich ${LISTENING_MAX_PLAYS}-mal abspielen — Sie üben also das Verstehen ohne beliebig viele Wiederholungen, wie in einer Prüfung. Nach dem Abgeben sehen Sie, welche Antworten richtig waren, und den geschriebenen Text jedes Dialogs.`,
      ],
      pointsTitle: 'Drei Gewohnheiten, die helfen',
      points: [
        'Lesen Sie die Fragen, bevor Sie auf Abspielen drücken — dann wissen Sie, worauf Sie achten müssen.',
        'Antworten Sie, während ein Dialog läuft, statt bis zum Ende zu warten.',
        'Lesen Sie danach den Text des Dialogs und hören Sie die Stellen, die Sie verpasst haben, noch einmal.',
      ],
      faqTitle: 'Fragen zum Hörtraining',
      faq: [
        { q: 'Ist das Hörtraining kostenlos?', a: `Die Stufe ${FREE_LEVEL_LABEL} ist ohne Bezahlung und ohne Konto offen. Die höheren Stufen setzen einen Kurszugang oder ein bestehendes, dafür gültiges Abo voraus.` },
        { q: 'Mit welcher Stufe soll ich anfangen?', a: 'Machen Sie zuerst den Einstufungstest. Er dauert etwa 15 bis 20 Minuten und ordnet Sie zwischen A1 und B2 ein. Wenn eine Übung leichtfällt, gehen Sie eine Stufe höher.' },
        { q: 'Entspricht es dem Format einer Prüfung?', a: 'Es trainiert, was jede Hörprüfung verlangt: Alltagsdialoge mit begrenzter Zahl von Durchgängen zu verstehen. Die genauen Aufgabentypen der telc- und Goethe-Prüfungen stehen in unseren Prüfungsleitfäden.' },
      ],
    },
  },
  reading: {
    en: {
      title: 'How the reading practice works',
      paragraphs: [
        `There are ${READING_LESSON_COUNT} reading lessons across the ${LEVEL_COUNT} levels from A1.1 to B2.2. Each lesson is one German text written for its level: shorter and simpler at A1, longer and with more complex sentences towards B2.`,
        'Every lesson has the same three parts. You read the text, and you can show a translation when you are stuck. Below it is a list of the key vocabulary. At the end, comprehension questions check whether you understood the text, not just the single words.',
      ],
      pointsTitle: 'Three habits that help',
      points: [
        'Read the whole text once without the translation, even if you miss words.',
        'Look at the vocabulary list, then read the text a second time.',
        'Answer the questions from the German text, and open the translation only to check.',
      ],
      faqTitle: 'Questions about the reading practice',
      faq: [
        { q: 'Is the reading practice free?', a: `Level ${FREE_LEVEL_LABEL} is open without paying and without an account. The higher levels need course access or a qualifying existing subscription.` },
        { q: 'How long is a lesson?', a: 'Texts get longer as the level rises. Each lesson is one text with its vocabulary and its questions, made to be finished in one sitting.' },
        { q: 'Which level should I read at?', a: 'Choose the level where you understand most of a text at first reading. If you are not sure, the level test places you between A1 and B2 in about 15 to 20 minutes.' },
      ],
    },
    de: {
      title: 'So funktioniert das Lesetraining',
      paragraphs: [
        `Es gibt ${READING_LESSON_COUNT} Leselektionen auf den ${LEVEL_COUNT} Stufen von A1.1 bis B2.2. Jede Lektion ist ein deutscher Text für ihre Stufe: kürzer und einfacher auf A1, länger und mit komplexeren Sätzen bis B2.`,
        'Jede Lektion hat dieselben drei Teile. Sie lesen den Text und können eine Übersetzung einblenden, wenn Sie nicht weiterkommen. Darunter steht der wichtigste Wortschatz. Am Ende prüfen Verständnisfragen, ob Sie den Text verstanden haben und nicht nur einzelne Wörter.',
      ],
      pointsTitle: 'Drei Gewohnheiten, die helfen',
      points: [
        'Lesen Sie den ganzen Text einmal ohne Übersetzung, auch wenn Ihnen Wörter fehlen.',
        'Sehen Sie sich die Wortliste an und lesen Sie den Text dann ein zweites Mal.',
        'Beantworten Sie die Fragen aus dem deutschen Text und öffnen Sie die Übersetzung nur zur Kontrolle.',
      ],
      faqTitle: 'Fragen zum Lesetraining',
      faq: [
        { q: 'Ist das Lesetraining kostenlos?', a: `Die Stufe ${FREE_LEVEL_LABEL} ist ohne Bezahlung und ohne Konto offen. Die höheren Stufen setzen einen Kurszugang oder ein bestehendes, dafür gültiges Abo voraus.` },
        { q: 'Wie lang ist eine Lektion?', a: 'Die Texte werden mit der Stufe länger. Jede Lektion ist ein Text mit seinem Wortschatz und seinen Fragen, gedacht für eine Lerneinheit.' },
        { q: 'Auf welcher Stufe soll ich lesen?', a: 'Wählen Sie die Stufe, auf der Sie einen Text beim ersten Lesen größtenteils verstehen. Wenn Sie unsicher sind, ordnet der Einstufungstest Sie in etwa 15 bis 20 Minuten zwischen A1 und B2 ein.' },
      ],
    },
  },
  speaking: {
    en: {
      title: 'How a speaking session works',
      paragraphs: [
        'You choose your level and either a mission, such as ordering in a café or making an appointment, or free conversation. Then you speak German into your microphone. The AI partner listens, answers out loud at your level and keeps the conversation going, so you practise real turns instead of repeating single sentences.',
        'When the session ends you get written feedback: what was right, which mistakes in grammar and vocabulary to fix, and how a native speaker would have said it. No other person is listening, so it is a place to make mistakes before a real conversation or an oral exam.',
      ],
      pointsTitle: 'What you need',
      points: [
        'A free account.',
        'A microphone and a quiet place. A phone or a laptop is enough.',
        'Five minutes. Sessions run 5, 10 or 15 minutes.',
      ],
      faqTitle: 'Questions about the speaking practice',
      faq: [
        { q: 'Is the speaking practice free?', a: `A free account includes ${TRIAL_SPEAKING_SESSIONS} five-minute AI speaking sessions, with no card needed. AI Practice includes ${PRO_SPEAKING_SESSIONS_PER_MONTH} sessions per month.` },
        { q: 'Am I talking to a real person?', a: 'No. The partner is an AI. It answers in spoken German and adapts to the level you choose, from A1.1 to B2.2.' },
        { q: 'Does it help with an oral exam?', a: 'It gives you speaking time and corrections, which is what most learners lack. The tasks of each oral exam, such as planning something together in telc B1, are explained in our exam guides.' },
      ],
    },
  },
  analyze: {
    en: {
      title: 'What the Sentence X-Ray shows',
      paragraphs: [
        'German marks the role of a word with its case. The Sentence X-Ray takes any German sentence and labels every part of it: which words are the subject, the direct object and the indirect object, which case each one is in, and why. It adds an English translation and one short explanation of the most useful rule in that sentence.',
        'The four cases have fixed colours, the same ones used in all our grammar lessons, so you learn to see the structure of a sentence at a glance. The analysis is written by AI and can be wrong. For a rule you want to be sure of, the matching grammar lesson explains it step by step.',
      ],
      pointsTitle: 'Good sentences to try',
      points: [
        'A sentence from your textbook that you can translate but cannot explain.',
        'A sentence with two objects, to see Dative and Accusative side by side.',
        'A sentence with a preposition such as wegen, mit or für, to see which case it takes.',
      ],
      faqTitle: 'Questions about the Sentence X-Ray',
      faq: [
        { q: 'Is the Sentence X-Ray free?', a: `Without an account you can analyse ${ANON_DAILY_LIMIT} sentence per day. A free account gives you ${TRIAL_DAILY_LIMIT} per day during the ${TRIAL_DAYS}-day trial, and AI Practice ${PRO_DAILY_LIMIT} per day.` },
        { q: 'Which sentences can I paste?', a: 'Any German sentence: from a textbook, a message, a newspaper or your own writing. One sentence at a time gives the clearest result.' },
        { q: 'What do the colours mean?', a: 'Each colour stands for one case: Nominative, Accusative, Dative or Genitive. Every coloured word is also labelled with the name of its case.' },
      ],
    },
  },
};

/** The text of one page in one language; English when the page has no German. */
export const practiceAbout = (page, lang = 'en') => PRACTICE_ABOUT[page][lang] || PRACTICE_ABOUT[page].en;
