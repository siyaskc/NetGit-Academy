import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null = null;

function readViteEnv(key: 'VITE_SUPABASE_URL' | 'VITE_SUPABASE_ANON_KEY'): string {
  const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> })?.env;
  return (metaEnv?.[key] ?? '').trim();
}

export function isSupabaseConfigured(): boolean {
  return Boolean(readViteEnv('VITE_SUPABASE_URL') && readViteEnv('VITE_SUPABASE_ANON_KEY'));
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(
      readViteEnv('VITE_SUPABASE_URL'),
      readViteEnv('VITE_SUPABASE_ANON_KEY'),
      {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false,
        },
      }
    );
  }
  return cachedClient;
}
