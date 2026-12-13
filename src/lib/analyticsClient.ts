import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient';
import type {
  AnalyticsDevice,
  AnalyticsEventType,
  AnalyticsSummary,
  AnalyticsTimeRange,
  Language,
} from '../types/cms';

export const ANALYTICS_BROADCAST_CHANNEL = 'at_analytics_live';
export const ANALYTICS_REALTIME_CHANNEL = 'at_analytics_realtime_v1';
const SESSION_KEY = 'at_analytics_sid';

export function getAnalyticsSessionId(): string {
  if (typeof window === 'undefined') return 'sid_server';
  try {
    const existing = window.sessionStorage.getItem(SESSION_KEY);
    if (existing && /^[a-zA-Z0-9_-]{6,48}$/.test(existing)) {
      return existing;
    }
    const created = `sid_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(SESSION_KEY, created);
    return created;
  } catch {
    return `sid_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }
}

export function detectAnalyticsDevice(): AnalyticsDevice {
  if (typeof window === 'undefined') return 'desktop';
  const width = window.innerWidth;
  if (width < 768) return 'mobile';
  if (width < 1024) return 'tablet';
  return 'desktop';
}

export function detectResolvedTheme(): 'light' | 'dark' {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

export function detectCurrentLang(): Language {
  if (typeof document === 'undefined') return 'ar';
  return document.documentElement.lang === 'en' ? 'en' : 'ar';
}

function notifyLocalAnalyticsChannel(type: AnalyticsEventType, path: string): void {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(ANALYTICS_BROADCAST_CHANNEL);
      ch.postMessage({ type: 'analytics-event', eventType: type, path, ts: Date.now() });
      ch.close();
    }
  } catch {
    // BroadcastChannel unavailable
  }
}

export async function trackAnalyticsEvent(params: {
  type: AnalyticsEventType;
  path?: string;
  label?: string;
  lang?: Language;
  theme?: 'light' | 'dark';
}): Promise<void> {
  if (typeof window === 'undefined') return;
  const resolvedPath = params.path || window.location.pathname || '/';
  if (
    resolvedPath === '/admin' ||
    resolvedPath.startsWith('/admin/') ||
    resolvedPath === '/admintiqnia' ||
    resolvedPath.startsWith('/admintiqnia/')
  ) {
    return;
  }

  const payload = {
    type: params.type,
    path: resolvedPath,
    label: params.label,
    sessionId: getAnalyticsSessionId(),
    device: detectAnalyticsDevice(),
    lang: params.lang || detectCurrentLang(),
    theme: params.theme || detectResolvedTheme(),
  };

  try {
    await fetch('/api/analytics/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    });
    notifyLocalAnalyticsChannel(params.type, resolvedPath);
  } catch {
    // Non-blocking telemetry
  }
}

export async function sendAnalyticsHeartbeat(params: {
  path?: string;
  lang?: Language;
}): Promise<void> {
  if (typeof window === 'undefined') return;
  const resolvedPath = params.path || window.location.pathname || '/';
  if (
    resolvedPath === '/admin' ||
    resolvedPath.startsWith('/admin/') ||
    resolvedPath === '/admintiqnia' ||
    resolvedPath.startsWith('/admintiqnia/')
  ) {
    return;
  }

  try {
    await fetch('/api/analytics/heartbeat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: getAnalyticsSessionId(),
        path: resolvedPath,
        device: detectAnalyticsDevice(),
        lang: params.lang || detectCurrentLang(),
      }),
      keepalive: true,
    });
  } catch {
    // Non-blocking telemetry
  }
}

export async function fetchAnalyticsSummary(
  range: AnalyticsTimeRange
): Promise<{ ok: boolean; summary?: AnalyticsSummary; error?: string }> {
  try {
    const headers: Record<string, string> = {};
    if (isSupabaseConfigured()) {
      const sb = getSupabaseClient();
      if (sb) {
        const { data } = await sb.auth.getSession();
        const accessToken = data.session?.access_token;
        if (accessToken) {
          headers.Authorization = `Bearer ${accessToken}`;
        }
      }
    }

    const res = await fetch(`/api/analytics/summary?range=${encodeURIComponent(range)}`, {
      cache: 'no-store',
      headers,
    });
    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status}` };
    }
    const json = (await res.json()) as { ok?: boolean; summary?: AnalyticsSummary; error?: string };
    if (json.ok && json.summary) {
      return { ok: true, summary: json.summary };
    }
    return { ok: false, error: json.error || 'Unable to load analytics.' };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
  }
}
