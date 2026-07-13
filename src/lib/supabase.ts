import { createClient } from '@supabase/supabase-js';

export let supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://placeholder-url.supabase.co';
export const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder-key';

if (supabaseUrl && !supabaseUrl.startsWith('http')) {
  supabaseUrl = `https://${supabaseUrl}`;
}
// Remove trailing slashes and /rest/v1 if it was incorrectly provided
supabaseUrl = supabaseUrl.trim().replace(/\/+$/, '').replace(/\/rest\/v1$/, '');

if (supabaseUrl === 'https://placeholder-url.supabase.co') {
  console.error("VITE_SUPABASE_URL is missing. Please add it to your Secrets or Environment Variables.");
}

export const isSupabaseConfigured = 
  supabaseUrl !== 'https://placeholder-url.supabase.co' && 
  supabaseUrl !== 'https://your-project-ref.supabase.co' &&
  supabaseUrl !== 'https://undefined' &&
  !supabaseUrl.includes('undefined') &&
  !supabaseUrl.includes('placeholder') &&
  !supabaseUrl.includes('your-project-ref') &&
  supabaseUrl !== '' &&
  supabaseKey !== 'placeholder-key' &&
  supabaseKey !== 'your-anon-key-here' &&
  supabaseKey !== 'undefined' &&
  supabaseKey !== '';

export const supabase = createClient(supabaseUrl, supabaseKey);
