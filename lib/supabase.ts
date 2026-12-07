import { createClient, SupabaseClient } from '@supabase/supabase-js';
import WebSocket from 'ws';

let cachedSupabase: SupabaseClient | null = null;

export function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL?.trim();
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.SUPABASE_ANON_KEY?.trim();

  return {
    url,
    key,
    usingServiceRole: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()),
    configured: Boolean(url && key && !url.includes('tu-proyecto-id')),
  };
}

export function getSupabaseClient(): SupabaseClient {
  const { url, key, configured } = getSupabaseConfig();

  if (!configured || !url || !key) {
    throw new Error(
      'Supabase no está configurado. Define SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en .env.local.'
    );
  }

  // En Node.js < 22, @supabase/realtime-js requiere WebSocket polyfill en globalThis
  if (typeof globalThis.WebSocket === 'undefined') {
    (globalThis as unknown as { WebSocket: typeof WebSocket }).WebSocket = WebSocket;
  }

  if (!cachedSupabase) {
    cachedSupabase = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  return cachedSupabase;
}
