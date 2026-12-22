import { getAuthenticatedUserId } from './_shared/auth.mjs';
import { supabase } from './_shared/supabase.mjs';
import { readingHandler } from './_shared/readingArabic.mjs';

async function lessons(id) {
  const { data, error } = await supabase.from('reading_arabic')
    .select('level,terms').eq('id',id).maybeSingle();
  if (error) throw new Error('Reading translation unavailable');
  return data;
}

export const handler = readingHandler({ identify:getAuthenticatedUserId, db:supabase, lessons });
