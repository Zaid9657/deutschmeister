// The rows of a study plan (src/data/programs/*.js) in the language of the reader.
//
// A plan is German data. This file turns one row into what the page shows: a short
// title, the skill it trains and the minutes. English and Arabic come from
// src/data/programs/words/<plan>.js (keyed by the German title); grammar topics,
// listening exercises, "one text of your choice" and repeated grammar topics are
// derived from the row itself, so another plan only has to bring its special rows.
import { getTopicsForLevel } from '../data/grammarTopics.js';
import { TOPICS_AR } from '../data/programs/words/topicsAr.js';

/** What a row really is. The data types writing, the guide, the PDFs and the tests all as 'exam'. */
export function rowKind(item) {
  if (item.type === 'exam') {
    if (item.href.startsWith('/schreiben/')) return 'writing';
    if (item.href.startsWith('/leitfaden/')) return 'overview';
    if (item.href.startsWith('https://')) return 'official';
    return 'test';
  }
  return item.href === '/vocabulary' ? 'words' : item.type;
}

// The skills keep their German exam names; the reader needs them on exam day.
// German titles already start with the skill, so German readers get no label.
const KIND = {
  lesson: { en: 'Grammar', ar: 'القواعد' },
  listening: { en: 'Hören (listening)', ar: 'الاستماع (Hören)' },
  reading: { en: 'Lesen (reading)', ar: 'القراءة (Lesen)' },
  writing: { en: 'Schreiben (writing)', ar: 'الكتابة (Schreiben)' },
  speaking: { en: 'Sprechen (speaking)', ar: 'التحدّث (Sprechen)' },
  xray: { en: 'Sentence X-Ray', ar: 'تحليل الجمل (X-Ray)' },
  overview: { en: 'About the exam', ar: 'عن الامتحان' },
  official: { en: 'PDF from the Goethe-Institut', de: 'PDF, öffnet goethe.de', ar: 'ملف PDF من معهد غوته' },
  test: { en: 'Test', ar: 'اختبار' },
  review: { en: 'Grammar, once more', ar: 'مراجعة القواعد' },
  words: { en: 'Words', ar: 'المفردات' },
};

const topicOf = (href) => {
  const [, level, slug] = /^\/grammar\/([^/]+)\/([^/]+)\/$/.exec(href) || [];
  const topic = slug && getTopicsForLevel(level).find((t) => t.slug === slug);
  return topic ? { en: topic.titleEn, ar: TOPICS_AR[`${level}/${slug}`] } : null;
};

const derived = (item) => {
  const topic = topicOf(item.href);
  if (topic && item.type === 'lesson') return topic;
  if (topic && item.title.startsWith('Wiederholen: ')) {
    return / \(zweite Runde\)$/.test(item.title)
      ? { en: `${topic.en}, second round`, ar: `${topic.ar} (الجولة الثانية)` }
      : topic;
  }
  const [, level, n] = /^\/listening\/([^/]+)\/(\d+)$/.exec(item.href) || [];
  if (n) return { en: `${level.toUpperCase()} dialogues, exercise ${n}`, ar: `حوارات ${level.toUpperCase()}، التمرين ${n}` };
  const [, text] = /^Lesen: ein Text auf (\S+)-Niveau$/.exec(item.title) || [];
  if (text) return { en: `One ${text} text of your choice`, ar: `نص من اختيارك من المستوى ${text}` };
  return null;
};

/** The title of a row, or undefined when the plan has no words for it in this language (tests forbid it). */
export function rowTitle(item, lang, words) {
  if (lang === 'de') return item.title;
  return (words.rows[item.title] || derived(item))?.[lang];
}

export const kindLabel = (item, lang) => KIND[rowKind(item)]?.[lang] || '';

// ── Numbers in a sentence ───────────────────────────────────────────────────
const arabicFew = (n) => n % 100 >= 3 && n % 100 <= 10;

export const minutesShort = (n, lang) =>
  lang === 'ar' ? `${n} ${arabicFew(n) ? 'دقائق' : 'دقيقة'}` : `${n} ${lang === 'de' ? 'Min.' : 'min'}`;

export function tasksText(n, lang) {
  if (lang === 'en') return n === 1 ? '1 task' : `${n} tasks`;
  if (lang === 'de') return n === 1 ? '1 Aufgabe' : `${n} Aufgaben`;
  if (n === 1) return 'مهمّة واحدة';
  if (n === 2) return 'مهمّتان';
  return `${n} ${arabicFew(n) ? 'مهمّات' : 'مهمّة'}`;
}

// ── Days ────────────────────────────────────────────────────────────────────
/** The plan as one list of days: { n, week, spare, items, minutes }. `week` is the index in PROGRAM.weeks. */
export const planDays = (program) =>
  program.weeks.flatMap((week, w) => week.days.map((day) => ({ ...day, week: w }))).map((day, i) => ({
    n: i + 1,
    week: day.week,
    spare: /Puffertag/.test(day.label),
    items: day.items,
    minutes: day.items.reduce((sum, item) => sum + (item.minutes || 0), 0),
  }));

export const openItems = (day, done) => day.items.filter((item) => !done.has(item.id));

/**
 * The day the reader is on. The first day without any tick, unless the day before
 * it was begun and not finished. A skipped task therefore never holds the plan
 * back, and a practice test taken early does not jump over the days in between.
 * Null when every task is ticked.
 */
export function currentDay(days, done) {
  const untouched = days.findIndex((day) => day.items.every((item) => !done.has(item.id)));
  const before = days[untouched - 1];
  if (before && openItems(before, done).length) return before;
  if (untouched >= 0) return days[untouched];
  return days.find((day) => openItems(day, done).length) || null;
}
