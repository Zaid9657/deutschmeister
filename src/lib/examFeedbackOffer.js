import { examTrackByKey } from '../data/examTracks.js';
import { EXAM_COURSE, stationFor } from '../data/offers.js';

// The AI Practice door: AI Practice is what adds exam-writing evaluations (offers.js PRO_OFFER).
export const proFeedbackDoor = () => ({ title: 'Deutschkurse', href: '/courses/', cta: 'Kurse ansehen' });

// Pure offer selection. The client passes the already sale-gated checkout id
// from lemonsqueezy.js; this module never reads or duplicates the sale switch.
//
// WHO SEES IT (cross-check 2026-10-25, AI-16): a learner who does not PAY for the
// exam's level. The offer used to hide behind hasLevelAccess(level), which the
// 7-day trial makes true — and exam feedback exists only for trial and paid
// tiers, so no reachable state ever showed it. `hasPaidAccess(level)` is true
// for a running subscription or included AI Practice window, or a bought course that
// covers the level: the trial learner sees the offer, AI Practice and owners do not.
export function examFeedbackOffer({ examKey, hasPaidAccess, hasProduct, telcVariantId = '', loading = false } = {}) {
  const track = examTrackByKey(examKey);
  if (loading || !track) return null;
  const level = track.sublevels[track.sublevels.length - 1];
  if (hasPaidAccess?.(level)) return null;

  if (track.key === 'telc_b1') {
    if (hasProduct?.(EXAM_COURSE.key)) return null;
    // The plan is retired (pricing.js): while it has no checkout, the offer is
    // the course of the exam's level like for every other exam, never the page
    // of a product nobody can book.
    if (telcVariantId) return { title: EXAM_COURSE.name, href: `/subscription?buy=${EXAM_COURSE.key}`, cta: 'Kurs ansehen' };
  }

  const station = stationFor(level);
  if (station?.productKey && hasProduct?.(station.productKey)) return null;
  if (station?.status === 'ticket') {
    return { title: station.name, href: station.coursePage, cta: 'Kurs ansehen' };
  }
  return proFeedbackDoor();
}

/**
 * Which offer the writing page shows after evaluate-writing answered, or null.
 * The moments a learner actually reaches (the server's tiers decide them):
 *   - a trial result      → the matching offer: the trial's evaluations are few
 *   - 403 subscription_required (the trial is over)
 *                         → the matching offer, else the AI Practice door (a lapsed
 *                           course window owns its course but not exam feedback)
 *   - 429 limit_reached on the trial → the AI Practice door: AI Practice adds evaluations
 *   - a paid result, AI Practice at its monthly cap, any other error → nothing
 * `result` is the 200 body, `error` a non-OK body, `offer` examFeedbackOffer's answer.
 */
export function writingOfferMoment({ result = null, error = null, offer = null } = {}) {
  if (result) return result.tier === 'free_trial' && offer ? { kind: 'after_feedback', offer } : null;
  if (error?.error === 'subscription_required') return { kind: 'trial_over', offer: offer || proFeedbackDoor() };
  if (error?.error === 'limit_reached' && error.tier === 'free_trial') return { kind: 'trial_limit', offer: proFeedbackDoor() };
  return null;
}
