// English presentation of the live syllabus. Lesson membership, sequence,
// checkpoint grouping, tasks and German quotations always come from CURRICULA.
import { curriculumFor } from './curricula/index.js';
import { A11_META } from '../../../src/data/curricula/a11.meta.js';

const A12_TITLES = [
  'Ask the way to the town hall', 'Understand a flat advert', 'Get around town',
  'Raise a problem at a hotel', 'Make plans for the weekend', 'At the doctor’s',
  'Describe people and family', 'Ask for help at home', 'Understand rules on the move',
  'Buy clothes', 'Talk about the weather', 'Talk about a celebration',
];
// Parallel translations of selected curriculum canDo entries. The source is
// retained with every card, so it can be inspected beside the English wording.
const A12_OUTCOMES = [
  { nr: 6, index: 2, en: 'Ask for an appointment at the doctor’s.', image: 'cando-appointment', icon: 'book' },
  { nr: 2, index: 0, en: 'Understand a flat advert and its numbers.', image: 'cando-flat', icon: 'layers' },
  { nr: 5, index: 3, en: 'Arrange a trip or a concert.', image: 'cando-chat', icon: 'chat' },
  { nr: 3, index: 1, en: 'Pay at the checkout and ask for a receipt.', image: 'cando-market', icon: 'gift' },
];
// The same for A1.1: English and German wording both come from the course (a11.meta.js, a11.js).
const A11_OUTCOMES = [
  { nr: 1, index: 0, image: 'cando-chat', icon: 'chat' },
  { nr: 4, index: 1, image: 'cando-market', icon: 'gift' },
  { nr: 8, index: 1, image: 'cando-appointment', icon: 'book' },
  { nr: 9, index: 0, image: 'scene-cafe', icon: 'chat' },
];
// A unit's picture shows what its heading, the title of its first lesson, names. `alt` says what is
// in the picture. A unit without a fitting picture has none (A1.2: the hotel, buying clothes).
const UNIT_PICTURES = {
  'a1.1': {
    1: { name: 'cando-chat', alt: 'Two people talking over coffee' },
    2: { name: 'cando-market', alt: 'A customer buying from a market stall' },
    3: { name: 'pricing-hero', alt: 'A woman taking a break by the river' },
    4: { name: 'a11/l10-bahnhof', alt: 'Ana, an otter, asks at the counter of a railway station' },
  },
  'a1.2': {
    1: { name: 'offer-pass', alt: 'Three friends walking through Berlin' },
    3: { name: 'hero-group', alt: 'Three people talking at a café table' },
  },
};
export function salesCurriculum(level) {
  const curriculum = curriculumFor(level);
  if (!curriculum) return null;
  const lessons = curriculum.lektionen.map((lesson) => ({
    ...lesson,
    titleEn: level === 'a1.2' ? A12_TITLES[lesson.nr - 1] : A11_META.lektionIntro[lesson.id]?.situationEn,
  }));
  const units = curriculum.checkpoints.map((cp, i) => ({
    checkpoint: cp,
    picture: UNIT_PICTURES[level]?.[cp.nr] || null,
    lessons: lessons.filter((l) => l.nr > (curriculum.checkpoints[i - 1]?.afterLektion || 0) && l.nr <= cp.afterLektion),
  }));
  const outcomes = (level === 'a1.2' ? A12_OUTCOMES : A11_OUTCOMES).map((o) => {
    const lesson = lessons.find((l) => l.nr === o.nr);
    return { ...o, en: o.en ?? A11_META.lektionIntro[lesson.id].canDoEn[o.index], lessonId: lesson.id, source: lesson.canDo[o.index] };
  });
  return { curriculum, lessons, units, outcomes };
}
