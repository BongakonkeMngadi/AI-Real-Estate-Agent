import { createClient } from '@supabase/supabase-js';
import { config } from '../config.js';

export const hasSupabaseConfig = Boolean(config.supabase.url && config.supabase.serviceRoleKey);

export const supabase = hasSupabaseConfig
  ? createClient(config.supabase.url, config.supabase.serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null;
