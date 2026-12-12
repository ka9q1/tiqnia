import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const RUNTIME_CONFIG_KEY = 'at_supabase_runtime_config_v1';

// Default project credentials (used as fallback when VITE_SUPABASE_* env vars are not explicitly provided)
export const DEFAULT_SUPABASE_URL = 'https://ouaiybgwlpnjgrkbqote.supabase.co';
export const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_Kir34B8PGLFscnLLM5pLNQ_Ojo-0wtm';

export interface SupabaseRuntimeConfig {
  url: string;
  anonKey: string;
}

let cachedClient: SupabaseClient | null = null;
let cachedSignature = '';

export function getSupabaseConfig(): SupabaseRuntimeConfig {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

  if (envUrl && envKey) {
    return { url: envUrl.replace(/\/+$/, ''), anonKey: envKey };
  }

  try {
    if (typeof window !== 'undefined') {
      const raw = window.localStorage.getItem(RUNTIME_CONFIG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SupabaseRuntimeConfig>;
        if (parsed.url && parsed.anonKey) {
          return {
            url: parsed.url.trim().replace(/\/+$/, ''),
            anonKey: parsed.anonKey.trim(),
          };
        }
      }
    }
  } catch {
    // Ignore storage access errors
  }

  return {
    url: DEFAULT_SUPABASE_URL,
    anonKey: DEFAULT_SUPABASE_ANON_KEY,
  };
}

export function isValidSupabaseUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && parsed.hostname.endsWith('.supabase.co');
  } catch {
    return false;
  }
}

export function saveSupabaseRuntimeConfig(url: string, anonKey: string): { ok: boolean; error?: string } {
  const cleanUrl = url.trim().replace(/\/+$/, '');
  const cleanKey = anonKey.trim();

  if (!isValidSupabaseUrl(cleanUrl)) {
    return { ok: false, error: 'Invalid Supabase URL. Expected https://<project-ref>.supabase.co' };
  }
  if (cleanKey.length < 20 || cleanKey.includes('service_role')) {
    return { ok: false, error: 'Please provide a valid public anon/publishable key (never service_role).' };
  }

  window.localStorage.setItem(RUNTIME_CONFIG_KEY, JSON.stringify({ url: cleanUrl, anonKey: cleanKey }));
  cachedClient = null;
  cachedSignature = '';
  return { ok: true };
}

export function clearSupabaseRuntimeConfig(): void {
  window.localStorage.removeItem(RUNTIME_CONFIG_KEY);
  cachedClient = null;
  cachedSignature = '';
}

export function isSupabaseConfigured(): boolean {
  const { url, anonKey } = getSupabaseConfig();
  return Boolean(url && anonKey && isValidSupabaseUrl(url));
}

export function getSupabaseClient(): SupabaseClient | null {
  const { url, anonKey } = getSupabaseConfig();
  if (!url || !anonKey || !isValidSupabaseUrl(url)) {
    return null;
  }

  const signature = `${url}::${anonKey.slice(0, 16)}`;
  if (!cachedClient || cachedSignature !== signature) {
    cachedClient = createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
    cachedSignature = signature;
  }
  return cachedClient;
}

export async function getSupabaseAccessToken(): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  try {
    const { data } = await client.auth.getSession();
    return data.session?.access_token || null;
  } catch {
    return null;
  }
}
