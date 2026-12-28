import { supabase } from '../utils/supabase.js';
import { recordFollowupIntent } from './followup.js';

// The page reports only a level and an action. The service validates the
// session and checks a live, address-bound opt-in before storing anything.
export const courseSignal = (type, level, userId) =>
  recordFollowupIntent(supabase, type, level, userId);
