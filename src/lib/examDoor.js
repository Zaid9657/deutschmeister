// What a visitor asked for when a lock stops them on an exam route.
//
// The lock (LockedContentOverlay) only knew the level it guards, so somebody
// who pressed "Zum 4-Wochen-Plan" on the Start Deutsch 1 page met "A1.2 course,
// €50.00, Buy A1.2" and not one word about the exam. This reads the choice back
// from the address, with every name from examTracks.js and every product from
// pricing.js. Copy and links only: what opens the page stays with the guards.
//
// The guards are in the entry chunk, so nothing here imports a plan or a mock
// exam. PLAN_DAYS repeats the length of the two plans for that reason;
// tests/exam-door.test.mjs counts it against src/data/programs.
import { EXAM_TRACKS, examTrackBySlug } from '../data/examTracks.js';
import { resolveModelltestGate } from '../data/modelltestGate.js';
import { OFFER_PRODUCTS, isProductOnSale, examsForProduct } from '../data/pricing.js';

export const PLAN_DAYS = Object.freeze({ goethe_a1: 30, goethe_a2: 30 });

/** The product on sale that was made for this exam and holds no course, or null. */
export const packForExam = (slug) => Object.values(OFFER_PRODUCTS).find((product) => (
  isProductOnSale(product.key) && product.levels?.length === 0 && examsForProduct(product.key).includes(slug)
)) || null;

const forTrack = (kind, track) => ({
  kind,
  track,
  exam: track.nameDe,
  pack: packForExam(track.slug),
  examPage: `/pruefung/${track.slug}/`,
  guide: track.guideSlug ? `/leitfaden/${track.guideSlug}/` : null,
});

/**
 * @param {string} pathname
 * @returns {null | { kind: 'plan'|'mock'|'courseTest', exam?: string, track?: object, pack?: object|null,
 *                    examPage?: string, guide?: string|null, days?: number, level?: string }}
 */
export function examDoor(pathname) {
  const path = String(pathname || '').replace(/\/+$/, '');
  const plan = EXAM_TRACKS.find((track) => track.courseHref === path && PLAN_DAYS[track.key]);
  if (plan) return { ...forTrack('plan', plan), days: PLAN_DAYS[plan.key] };

  const slug = /^\/modelltest\/([^/]+)/.exec(path)?.[1];
  if (!slug) return null;
  const track = examTrackBySlug(slug);
  if (track) return track.hasMock ? forTrack('mock', track) : null;
  const gate = resolveModelltestGate(slug);
  return gate ? { kind: 'courseTest', level: gate.gateLevel } : null;
}
