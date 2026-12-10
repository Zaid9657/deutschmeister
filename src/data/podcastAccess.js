// What /podcasts/ says about who may play which level, in one place for the React
// page, the prerender script (scripts/prerender-spa-routes.mjs) and their test.
// Nothing here is typed in: the free level, the levels on sale and the subscription
// cut-off all come from the modules that decide access (podcast access is
// isLevelFree(level) || hasLevelAccess(level), src/lib/levelEntitlement.js), and
// the trial is AI-only (owner decision 2026-11-18).
import { FREE_LEVEL_LABEL, TRIAL_DAYS } from './marketing.js';
import { SELLABLE_LEVELS } from './pricing.js';
import { FREE_LEVELS } from '../config/freeTier.js';
import { COURSE_SUBSCRIPTION_CUTOFF } from '../lib/levelEntitlement.js';

const onSale = SELLABLE_LEVELS.filter((l) => !FREE_LEVELS.includes(l)).map((l) => l.toUpperCase()).join(', ');
const cutoff = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  .format(new Date(COURSE_SUBSCRIPTION_CUTOFF));

/** The access rule for every level except the free one. */
export const PODCAST_OTHER_LEVELS = `Other levels need a purchased course covering that level (on sale today: ${onSale}) or a qualifying existing subscription that started before ${cutoff}.`;

/** The "Are the German podcasts free?" answer (FAQ, JSON-LD and the prerendered FAQ). */
export const PODCAST_ACCESS_FAQ = `${FREE_LEVEL_LABEL} podcasts are free without an account. ${PODCAST_OTHER_LEVELS} The ${TRIAL_DAYS}-day trial adds AI tools only; it does not open more podcast levels.`;

/** The access sentence of the PodcastSeries description. */
export const PODCAST_ACCESS_SERIES = `${FREE_LEVEL_LABEL} is free. ${PODCAST_OTHER_LEVELS}`;
