const SERVER_SUPABASE_URL =
  process.env.VITE_SUPABASE_URL?.trim().replace(/\/+$/, '') ||
  process.env.SUPABASE_URL?.trim().replace(/\/+$/, '') ||
  'https://ouaiybgwlpnjgrkbqote.supabase.co';

const SERVER_SUPABASE_ANON_KEY =
  process.env.VITE_SUPABASE_ANON_KEY?.trim() ||
  process.env.SUPABASE_ANON_KEY?.trim() ||
  'sb_publishable_Kir34B8PGLFscnLLM5pLNQ_Ojo-0wtm';

const SERVER_SUPABASE_SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
  process.env.SUPABASE_SECRET_KEY?.trim() ||
  '';

export type AnalyticsEventType =
  | 'page_view'
  | 'service_view'
  | 'project_view'
  | 'whatsapp_click'
  | 'advisor_open'
  | 'inquiry_submit'
  | 'cta_click';

export type AnalyticsDevice = 'desktop' | 'mobile' | 'tablet';
export type AnalyticsRange = '24h' | '7d' | '30d' | 'all';

export interface StoredAnalyticsEvent {
  id: string;
  type: AnalyticsEventType;
  path: string;
  label?: string;
  sessionId: string;
  device: AnalyticsDevice;
  lang: 'ar' | 'en';
  theme: 'light' | 'dark';
  timestamp: string;
}

interface ActivityLogRow {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: string | null;
  created_at: string;
}

export const VALID_ANALYTICS_TYPES = new Set<AnalyticsEventType>([
  'page_view',
  'service_view',
  'project_view',
  'whatsapp_click',
  'advisor_open',
  'inquiry_submit',
  'cta_click',
]);

const HIGH_INTENT_TYPES = new Set<AnalyticsEventType>([
  'whatsapp_click',
  'advisor_open',
  'inquiry_submit',
  'cta_click',
]);

const ACTIVE_SESSION_TTL_MS = 2 * 60 * 1000;
const HEARTBEAT_THROTTLE_MS = 45 * 1000;
const recentHeartbeatWrites = new Map<string, number>();

export function parseJsonBody(raw: unknown): Record<string, unknown> {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return {};
    }
  }
  return {};
}

export function sanitizePath(raw: unknown): string {
  if (typeof raw !== 'string') return '/';
  const cleaned = raw.trim().split('?')[0].split('#')[0];
  if (!cleaned || !cleaned.startsWith('/')) return '/';
  return cleaned.slice(0, 140);
}

export function isAdminPath(pathStr: string): boolean {
  return (
    pathStr === '/admin' ||
    pathStr.startsWith('/admin/') ||
    pathStr === '/admintiqnia' ||
    pathStr.startsWith('/admintiqnia/')
  );
}

export function sanitizeSessionId(raw: unknown): string {
  if (typeof raw === 'string' && /^[a-zA-Z0-9_-]{6,64}$/.test(raw.trim())) {
    return raw.trim();
  }
  return `sid_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function sanitizeDevice(raw: unknown): AnalyticsDevice {
  return raw === 'mobile' || raw === 'tablet' ? raw : 'desktop';
}

export function sanitizeLang(raw: unknown): 'ar' | 'en' {
  return raw === 'en' ? 'en' : 'ar';
}

export function sanitizeTheme(raw: unknown): 'light' | 'dark' {
  return raw === 'dark' ? 'dark' : 'light';
}

export function sanitizeLabel(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const cleaned = raw.replace(/[\r\n\t\0]/g, ' ').trim().slice(0, 96);
  return cleaned || undefined;
}

export async function verifyAdminToken(authHeader: string | undefined): Promise<{ ok: boolean; token?: string }> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { ok: false };
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (token.length < 20) return { ok: false };
  try {
    const res = await fetch(`${SERVER_SUPABASE_URL}/auth/v1/user`, {
      method: 'GET',
      headers: {
        apikey: SERVER_SUPABASE_ANON_KEY,
        Authorization: `Bearer ${token}`,
      },
    });
    if (!res.ok) return { ok: false };
    const user = (await res.json()) as { id?: string };
    return user?.id ? { ok: true, token } : { ok: false };
  } catch {
    return { ok: false };
  }
}

function getServiceHeaders(): Record<string, string> | null {
  if (!SERVER_SUPABASE_SERVICE_KEY) return null;
  return {
    apikey: SERVER_SUPABASE_SERVICE_KEY,
    Authorization: `Bearer ${SERVER_SUPABASE_SERVICE_KEY}`,
    'Content-Type': 'application/json',
  };
}

export async function recordVisitorEvent(event: {
  type: AnalyticsEventType;
  path: string;
  label?: string;
  sessionId: string;
  device: AnalyticsDevice;
  lang: 'ar' | 'en';
  theme: 'light' | 'dark';
}): Promise<boolean> {
  const headers = getServiceHeaders();
  if (!headers) return false;
  try {
    const res = await fetch(`${SERVER_SUPABASE_URL}/rest/v1/activity_logs`, {
      method: 'POST',
      headers: { ...headers, Prefer: 'return=minimal' },
      body: JSON.stringify({
        actor_email: 'visitor@analytics.local',
        actor_role: 'Visitor',
        action: event.type,
        entity_type: 'analytics_event',
        entity_id: event.sessionId,
        details: JSON.stringify({
          path: event.path,
          label: event.label,
          device: event.device,
          lang: event.lang,
          theme: event.theme,
        }),
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function recordVisitorHeartbeat(hb: {
  sessionId: string;
  path: string;
  device: AnalyticsDevice;
  lang: 'ar' | 'en';
}): Promise<boolean> {
  const now = Date.now();
  const cacheKey = `${hb.sessionId}:${hb.path}`;
  const last = recentHeartbeatWrites.get(cacheKey);
  if (last && now - last < HEARTBEAT_THROTTLE_MS) {
    return true;
  }
  recentHeartbeatWrites.set(cacheKey, now);
  if (recentHeartbeatWrites.size > 500) {
    for (const [k, ts] of recentHeartbeatWrites.entries()) {
      if (now - ts > ACTIVE_SESSION_TTL_MS) recentHeartbeatWrites.delete(k);
    }
  }

  const headers = getServiceHeaders();
  if (!headers) return false;
  try {
    const res = await fetch(`${SERVER_SUPABASE_URL}/rest/v1/activity_logs`, {
      method: 'POST',
      headers: { ...headers, Prefer: 'return=minimal' },
      body: JSON.stringify({
        actor_email: 'visitor@analytics.local',
        actor_role: 'Visitor',
        action: 'heartbeat',
        entity_type: 'analytics_heartbeat',
        entity_id: hb.sessionId,
        details: JSON.stringify({
          path: hb.path,
          device: hb.device,
          lang: hb.lang,
        }),
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function computeDeltaPct(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

export async function buildSupabaseAnalyticsSummary(range: AnalyticsRange, adminJwt?: string) {
  const nowMs = Date.now();
  const readHeaders: Record<string, string> = SERVER_SUPABASE_SERVICE_KEY
    ? {
        apikey: SERVER_SUPABASE_SERVICE_KEY,
        Authorization: `Bearer ${SERVER_SUPABASE_SERVICE_KEY}`,
      }
    : {
        apikey: SERVER_SUPABASE_ANON_KEY,
        Authorization: `Bearer ${adminJwt || SERVER_SUPABASE_ANON_KEY}`,
      };

  const thirtyDaysAgoIso = new Date(nowMs - 60 * 24 * 60 * 60 * 1000).toISOString();
  const activeCutoffIso = new Date(nowMs - ACTIVE_SESSION_TTL_MS).toISOString();

  const [eventsRes, heartbeatsRes] = await Promise.all([
    fetch(
      `${SERVER_SUPABASE_URL}/rest/v1/activity_logs?entity_type=eq.analytics_event&created_at=gte.${encodeURIComponent(
        thirtyDaysAgoIso
      )}&select=id,action,entity_type,entity_id,details,created_at&order=created_at.desc&limit=2500`,
      { headers: readHeaders }
    ),
    fetch(
      `${SERVER_SUPABASE_URL}/rest/v1/activity_logs?entity_type=in.(analytics_heartbeat,analytics_event)&created_at=gte.${encodeURIComponent(
        activeCutoffIso
      )}&select=id,action,entity_type,entity_id,details,created_at&order=created_at.desc&limit=300`,
      { headers: readHeaders }
    ),
  ]);

  const rawEvents: ActivityLogRow[] = eventsRes.ok ? ((await eventsRes.json()) as ActivityLogRow[]) : [];
  const rawHeartbeats: ActivityLogRow[] = heartbeatsRes.ok ? ((await heartbeatsRes.json()) as ActivityLogRow[]) : [];

  const parsedEvents: StoredAnalyticsEvent[] = [];
  for (let i = rawEvents.length - 1; i >= 0; i -= 1) {
    const row = rawEvents[i];
    if (!VALID_ANALYTICS_TYPES.has(row.action as AnalyticsEventType)) continue;
    let meta: Record<string, unknown> = {};
    if (row.details) {
      try {
        meta = JSON.parse(row.details) as Record<string, unknown>;
      } catch {
        meta = {};
      }
    }
    parsedEvents.push({
      id: row.id,
      type: row.action as AnalyticsEventType,
      path: sanitizePath(meta.path),
      label: sanitizeLabel(meta.label),
      sessionId: row.entity_id || 'sid_unknown',
      device: sanitizeDevice(meta.device),
      lang: sanitizeLang(meta.lang),
      theme: sanitizeTheme(meta.theme),
      timestamp: row.created_at,
    });
  }

  const activeSessions = new Map<string, { path: string }>();
  for (const row of rawHeartbeats) {
    const sid = row.entity_id || '';
    if (!sid || activeSessions.has(sid)) continue;
    let pathStr = '/';
    if (row.details) {
      try {
        const meta = JSON.parse(row.details) as Record<string, unknown>;
        pathStr = sanitizePath(meta.path);
      } catch {
        pathStr = '/';
      }
    }
    activeSessions.set(sid, { path: pathStr });
  }

  const rangeMsMap: Record<Exclude<AnalyticsRange, 'all'>, number> = {
    '24h': 24 * 60 * 60 * 1000,
    '7d': 7 * 24 * 60 * 60 * 1000,
    '30d': 30 * 24 * 60 * 60 * 1000,
  };

  const windowMs = range === 'all' ? null : rangeMsMap[range];
  const startMs = windowMs !== null ? nowMs - windowMs : 0;
  const prevStartMs = windowMs !== null ? startMs - windowMs : 0;

  const inRange: StoredAnalyticsEvent[] = [];
  const inPrevRange: StoredAnalyticsEvent[] = [];

  for (const ev of parsedEvents) {
    const ts = Date.parse(ev.timestamp);
    if (Number.isNaN(ts)) continue;
    if (windowMs === null || ts >= startMs) {
      inRange.push(ev);
    } else if (ts >= prevStartMs && ts < startMs) {
      inPrevRange.push(ev);
    }
  }

  const sessionSet = new Set<string>();
  const explorerSessionSet = new Set<string>();
  const highIntentSessionSet = new Set<string>();
  const requestSessionSet = new Set<string>();
  const prevSessionSet = new Set<string>();
  let pageViews = 0;
  let serviceViews = 0;
  let projectViews = 0;
  let whatsappClicks = 0;
  let advisorOpens = 0;
  let inquirySubmits = 0;
  let ctaClicks = 0;

  const pageCounts = new Map<string, number>();
  const serviceCounts = new Map<string, number>();
  const deviceSessions = new Map<AnalyticsDevice, Set<string>>([
    ['desktop', new Set()],
    ['mobile', new Set()],
    ['tablet', new Set()],
  ]);
  const langSessions = new Map<'ar' | 'en', Set<string>>([
    ['ar', new Set()],
    ['en', new Set()],
  ]);
  const themeSessions = new Map<'light' | 'dark', Set<string>>([
    ['light', new Set()],
    ['dark', new Set()],
  ]);
  const eventMixMap = new Map<AnalyticsEventType, number>();

  for (const ev of inRange) {
    sessionSet.add(ev.sessionId);
    eventMixMap.set(ev.type, (eventMixMap.get(ev.type) ?? 0) + 1);
    deviceSessions.get(ev.device)?.add(ev.sessionId);
    langSessions.get(ev.lang)?.add(ev.sessionId);
    themeSessions.get(ev.theme)?.add(ev.sessionId);

    if (ev.type === 'page_view') {
      pageViews += 1;
      pageCounts.set(ev.path, (pageCounts.get(ev.path) ?? 0) + 1);
      if (ev.path.startsWith('/services') || ev.path.startsWith('/projects')) {
        explorerSessionSet.add(ev.sessionId);
      }
    } else if (ev.type === 'service_view') {
      serviceViews += 1;
      explorerSessionSet.add(ev.sessionId);
      const slug = ev.path.replace(/^\/services\//, '') || ev.label || 'service';
      serviceCounts.set(slug, (serviceCounts.get(slug) ?? 0) + 1);
    } else if (ev.type === 'project_view') {
      projectViews += 1;
      explorerSessionSet.add(ev.sessionId);
    } else if (ev.type === 'whatsapp_click') {
      whatsappClicks += 1;
      explorerSessionSet.add(ev.sessionId);
      highIntentSessionSet.add(ev.sessionId);
      if (ev.label && !ev.label.includes('contact')) {
        serviceCounts.set(ev.label, (serviceCounts.get(ev.label) ?? 0) + 1);
      }
    } else if (ev.type === 'advisor_open') {
      advisorOpens += 1;
      explorerSessionSet.add(ev.sessionId);
      highIntentSessionSet.add(ev.sessionId);
    } else if (ev.type === 'inquiry_submit') {
      inquirySubmits += 1;
      explorerSessionSet.add(ev.sessionId);
      highIntentSessionSet.add(ev.sessionId);
      requestSessionSet.add(ev.sessionId);
    } else if (ev.type === 'cta_click') {
      ctaClicks += 1;
      explorerSessionSet.add(ev.sessionId);
      highIntentSessionSet.add(ev.sessionId);
    }
  }

  let prevPageViews = 0;
  let prevHighIntent = 0;
  for (const ev of inPrevRange) {
    prevSessionSet.add(ev.sessionId);
    if (ev.type === 'page_view') prevPageViews += 1;
    if (HIGH_INTENT_TYPES.has(ev.type)) prevHighIntent += 1;
  }

  const highIntentActions = whatsappClicks + advisorOpens + inquirySubmits + ctaClicks;
  const uniqueSessions = sessionSet.size;
  const conversionRatePct =
    uniqueSessions > 0 ? Math.min(100, Math.round((highIntentActions / uniqueSessions) * 1000) / 10) : 0;

  const visitorsCount = sessionSet.size;
  const explorersCount = explorerSessionSet.size;
  const highIntentCount = highIntentSessionSet.size;
  const requestsCount = requestSessionSet.size;
  const safePct = (num: number, den: number): number =>
    den > 0 ? Math.min(100, Math.round((num / den) * 1000) / 10) : 0;

  const funnel = [
    {
      key: 'visitors' as const,
      sessions: visitorsCount,
      conversionFromPrevPct: visitorsCount > 0 ? 100 : 0,
      conversionFromTopPct: visitorsCount > 0 ? 100 : 0,
    },
    {
      key: 'explorers' as const,
      sessions: explorersCount,
      conversionFromPrevPct: safePct(explorersCount, visitorsCount),
      conversionFromTopPct: safePct(explorersCount, visitorsCount),
    },
    {
      key: 'highIntent' as const,
      sessions: highIntentCount,
      conversionFromPrevPct: safePct(highIntentCount, explorersCount),
      conversionFromTopPct: safePct(highIntentCount, visitorsCount),
    },
    {
      key: 'requests' as const,
      sessions: requestsCount,
      conversionFromPrevPct: safePct(requestsCount, highIntentCount),
      conversionFromTopPct: safePct(requestsCount, visitorsCount),
    },
  ];

  const buckets: {
    key: string;
    label: string;
    start: number;
    end: number;
    pageViews: number;
    serviceViews: number;
    engagements: number;
    sessions: Set<string>;
  }[] = [];

  if (range === '24h') {
    const hourMs = 60 * 60 * 1000;
    const currentHourStart = Math.floor(nowMs / hourMs) * hourMs;
    for (let i = 23; i >= 0; i -= 1) {
      const bStart = currentHourStart - i * hourMs;
      const d = new Date(bStart);
      const label = `${String(d.getHours()).padStart(2, '0')}:00`;
      buckets.push({
        key: d.toISOString(),
        label,
        start: bStart,
        end: bStart + hourMs,
        pageViews: 0,
        serviceViews: 0,
        engagements: 0,
        sessions: new Set(),
      });
    }
  } else {
    const dayMs = 24 * 60 * 60 * 1000;
    const daysCount = range === '7d' ? 7 : range === '30d' ? 30 : 14;
    const todayMidnight = new Date(nowMs);
    todayMidnight.setHours(0, 0, 0, 0);
    const baseMs = todayMidnight.getTime();
    for (let i = daysCount - 1; i >= 0; i -= 1) {
      const bStart = baseMs - i * dayMs;
      const d = new Date(bStart);
      const label = `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
      buckets.push({
        key: d.toISOString().slice(0, 10),
        label,
        start: bStart,
        end: bStart + dayMs,
        pageViews: 0,
        serviceViews: 0,
        engagements: 0,
        sessions: new Set(),
      });
    }
  }

  for (const ev of inRange) {
    const ts = Date.parse(ev.timestamp);
    if (Number.isNaN(ts)) continue;
    for (const b of buckets) {
      if (ts >= b.start && ts < b.end) {
        b.sessions.add(ev.sessionId);
        if (ev.type === 'page_view') b.pageViews += 1;
        else if (ev.type === 'service_view' || ev.type === 'project_view') b.serviceViews += 1;
        else if (HIGH_INTENT_TYPES.has(ev.type)) b.engagements += 1;
        break;
      }
    }
  }

  const totalPageCount = Math.max(pageViews, 1);
  const topPages = Array.from(pageCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([p, views]) => ({
      path: p,
      views,
      sharePct: Math.round((views / totalPageCount) * 1000) / 10,
    }));

  const topServices = Array.from(serviceCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([slug, views]) => ({ slug, views }));

  const totalUniqueDevice = Math.max(
    Array.from(deviceSessions.values()).reduce((sum, s) => sum + s.size, 0),
    1
  );
  const devices = (['desktop', 'mobile', 'tablet'] as AnalyticsDevice[]).map((device) => {
    const count = deviceSessions.get(device)?.size ?? 0;
    return {
      device,
      count,
      pct: Math.round((count / totalUniqueDevice) * 1000) / 10,
    };
  });

  const totalUniqueLang = Math.max(
    Array.from(langSessions.values()).reduce((sum, s) => sum + s.size, 0),
    1
  );
  const languages = (['ar', 'en'] as const).map((lng) => {
    const count = langSessions.get(lng)?.size ?? 0;
    return {
      lang: lng,
      count,
      pct: Math.round((count / totalUniqueLang) * 1000) / 10,
    };
  });

  const totalUniqueTheme = Math.max(
    Array.from(themeSessions.values()).reduce((sum, s) => sum + s.size, 0),
    1
  );
  const themes = (['light', 'dark'] as const).map((thm) => {
    const count = themeSessions.get(thm)?.size ?? 0;
    return {
      theme: thm,
      count,
      pct: Math.round((count / totalUniqueTheme) * 1000) / 10,
    };
  });

  const activeRouteCounts = new Map<string, number>();
  for (const info of activeSessions.values()) {
    activeRouteCounts.set(info.path, (activeRouteCounts.get(info.path) ?? 0) + 1);
  }
  const activeRoutes = Array.from(activeRouteCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([p, visitors]) => ({ path: p, visitors }));

  return {
    range,
    generatedAt: new Date(nowMs).toISOString(),
    activeVisitorsNow: activeSessions.size,
    activeRoutes,
    totals: {
      pageViews,
      uniqueSessions,
      serviceViews,
      projectViews,
      whatsappClicks,
      advisorOpens,
      inquirySubmits,
      ctaClicks,
      highIntentActions,
      conversionRatePct,
    },
    deltas: {
      pageViewsPct: windowMs !== null ? computeDeltaPct(pageViews, prevPageViews) : null,
      uniqueSessionsPct: windowMs !== null ? computeDeltaPct(uniqueSessions, prevSessionSet.size) : null,
      highIntentPct: windowMs !== null ? computeDeltaPct(highIntentActions, prevHighIntent) : null,
    },
    funnel,
    timeline: buckets.map((b) => ({
      key: b.key,
      label: b.label,
      pageViews: b.pageViews,
      serviceViews: b.serviceViews,
      engagements: b.engagements,
      uniqueSessions: b.sessions.size,
    })),
    topPages,
    topServices,
    devices,
    languages,
    themes,
    eventMix: Array.from(VALID_ANALYTICS_TYPES).map((t) => ({
      type: t,
      count: eventMixMap.get(t) ?? 0,
    })),
    recentEvents: inRange.slice(-24).reverse(),
    totalStoredEvents: parsedEvents.length,
  };
}
