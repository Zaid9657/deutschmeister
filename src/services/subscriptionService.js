import { supabase } from '../utils/supabase';
import { subscriptionStatus } from '../lib/subscriptionStatus.js';

// A failed read THROWS; it never answers "none". postgrest-js resolves a
// network or 5xx failure as { error }, and these reads used to turn that into
// null / [] / null: a background refresh then replaced a paying learner's
// entitlements with nothing (the level guards sent them to the paywall) and
// /subscription offered a second recurring checkout. SubscriptionContext is
// the only caller; it keeps what the account already had when a read fails
// (tests/checkout-access.test.mjs).

// Fetch the user's most relevant subscription row.
// Keep cancelled and past_due rows visible; their last confirmed paid period
// may still grant access. checkSubscriptionStatus also checks the status.
// Order by subscription_end desc so the row with the furthest-out period wins.
export const getSubscription = async (userId) => {
  const { data, error } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('user_id', userId)
    .order('subscription_end', { ascending: false, nullsFirst: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error('Error fetching subscription:', error);
    throw error;
  }
  return data;
};

// Fetch the user's one-time product purchases (course entitlements).
// RLS lets a user read only their own rows; writes are webhook/service-role
// only (netlify/functions/lemonsqueezy-webhook.mjs). Refunded rows are
// excluded here because a refunded course is no longer an entitlement.
export const getPurchases = async (userId) => {
  const { data, error } = await supabase
    .from('purchases')
    .select('product_key, status, access_until, created_at')
    .eq('user_id', userId)
    .eq('status', 'active');

  if (error) {
    console.error('Error fetching purchases:', error);
    throw error;
  }
  return data || [];
};

// Fetch user profile (for trial info). null means the row is missing (the
// trial backfill may create it); a failed read throws, because an unreadable
// profile is not a missing one.
export const getUserProfile = async (userId) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    console.error('[getUserProfile] error:', error);
    throw error;
  }
  if (!data) {
    console.warn('[getUserProfile] no profile found for user:', userId);
  }
  return data;
};

// Start free trial for a new user (7 days)
export const startFreeTrial = async (userId) => {
  const now = new Date();
  const trialEnd = new Date(now);
  trialEnd.setDate(trialEnd.getDate() + 7);

  // Try update first (profile usually exists from DB trigger)
  const { data: updateData, error: updateError } = await supabase
    .from('profiles')
    .update({
      trial_started_at: now.toISOString(),
      trial_ends_at: trialEnd.toISOString(),
      is_subscribed: false,
      updated_at: now.toISOString(),
    })
    .eq('id', userId)
    .select();

  if (updateError) {
    console.error('[startFreeTrial] update failed:', updateError);
  }

  // If update matched a row, we're done
  if (updateData && updateData.length > 0) {
    return updateData[0];
  }

  // Fallback: profile doesn't exist yet, insert it
  const { data: insertData, error: insertError } = await supabase
    .from('profiles')
    .insert({
      id: userId,
      trial_started_at: now.toISOString(),
      trial_ends_at: trialEnd.toISOString(),
      is_subscribed: false,
      updated_at: now.toISOString(),
    })
    .select();

  if (insertError) {
    console.error('[startFreeTrial] insert failed:', insertError);
    return null;
  }

  return insertData?.[0] || null;
};

// NOTE: subscriptions are created SERVER-SIDE ONLY, by the Lemon Squeezy
// webhook (netlify/functions/lemonsqueezy-webhook.mjs) using the service role.
// The former client-side createSubscription() was removed: it wrote the
// subscriptions row and profiles.is_subscribed directly from the browser,
// which RLS now blocks. Anything that needs to grant access must go through
// the webhook, or /.netlify/functions/verify-subscription to recover a missed
// one.

// Check trial status from profile data
export const checkTrialStatus = (profile) => {
  if (!profile || !profile.trial_started_at || !profile.trial_ends_at) {
    return { isInTrial: false, daysRemaining: 0, hasTrialStarted: false };
  }

  // If user is subscribed, they're no longer in trial
  if (profile.is_subscribed) {
    return { isInTrial: false, daysRemaining: 0, hasTrialStarted: true };
  }

  const now = new Date();
  const trialEnd = new Date(profile.trial_ends_at);
  const diffMs = trialEnd - now;
  const daysRemaining = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));

  return {
    isInTrial: diffMs > 0,
    daysRemaining,
    hasTrialStarted: true,
  };
};

// Is the trial WINDOW still running by its stored dates, whether or not the account has
// since bought something? checkTrialStatus (above) ends the trial the moment is_subscribed
// is set; this does not, and is read only by trialOpensMock (the B-level mock exams, owner
// decision 2026-12-10: a buyer keeps them until the trial's original end date). Missing or
// unparsable dates are closed; nothing here extends a trial.
export const trialWindowRunning = (profile, now = Date.now()) => {
  const started = Date.parse(profile?.trial_started_at);
  const ends = Date.parse(profile?.trial_ends_at);
  return Number.isFinite(started) && Number.isFinite(ends) && ends > now;
};

// subscription_end is the last confirmed paid-through deadline. In past_due,
// Lemon Squeezy's renews_at is a retry attempt, so it never extends this date.
// Cancelled/paused/past_due retain that period, with no extra unpaid grace.
export const checkSubscriptionStatus = subscriptionStatus;
