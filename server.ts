import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';
import {
  getAgentCapabilitiesStatus,
  runAdminControlAgent,
  verifySupabaseBearerToken,
  type AgentRunRequest,
} from './api/_lib/adminAgentCore';
import { runStudioCoach, type StudioCoachRequest } from './api/_lib/studioCoachCore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;

interface ServiceSummaryInput {
  slug: string;
  titleAr: string;
  titleEn: string;
  category: string;
}

interface AdvisorRequestBody {
  need?: unknown;
  lang?: unknown;
  organizationType?: unknown;
  services?: unknown;
}

// Lightweight per-IP rate limiter for AI advisor calls with expired-entry pruning
const rateWindowMs = 5 * 60 * 1000;
const rateMaxRequests = 24;
const ipHits = new Map<string, { count: number; resetAt: number }>();

function pruneExpiredRateEntries(now: number): void {
  for (const [key, value] of ipHits.entries()) {
    if (now > value.resetAt) {
      ipHits.delete(key);
    }
  }
}

setInterval(() => pruneExpiredRateEntries(Date.now()), rateWindowMs).unref();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  if (ipHits.size > 500) {
    pruneExpiredRateEntries(now);
  }
  const entry = ipHits.get(ip);
  if (!entry || now > entry.resetAt) {
    ipHits.set(ip, { count: 1, resetAt: now + rateWindowMs });
    return true;
  }
  if (entry.count >= rateMaxRequests) {
    return false;
  }
  entry.count += 1;
  return true;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateWithRetry(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI['models']['generateContent']>[0],
  attempts = 3
) {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i += 1) {
    try {
      const useFallback = i > 0 && params.model === 'gemini-4-hydrogen';
      const nextModel = useFallback ? 'gemini-3.5-flash-lite' : params.model;
      let nextConfig = params.config;
      if (useFallback && nextConfig && typeof nextConfig === 'object') {
        const cfgCopy = { ...nextConfig } as Record<string, unknown>;
        delete cfgCopy.thinkingConfig;
        nextConfig = cfgCopy as typeof nextConfig;
      }
      return await ai.models.generateContent({
        ...params,
        model: nextModel,
        config: nextConfig,
      });
    } catch (err) {
      lastErr = err;
      const errObj = (err && typeof err === 'object' ? err : {}) as { status?: number; message?: string };
      let status = errObj.status;
      const msg = String(errObj.message || '');
      if (!status && msg.startsWith('{') && msg.includes('"error"')) {
        try {
          const parsed = JSON.parse(msg) as { error?: { code?: number } };
          status = parsed.error?.code;
        } catch {
          // ignore
        }
      }
      const isTransient =
        status === 429 ||
        (status && status >= 500) ||
        /UNAVAILABLE|high demand|temporarily|try again later|overloaded/i.test(msg);
      if (i + 1 < attempts && isTransient) {
        await new Promise((resolve) => setTimeout(resolve, 350 * (i + 1)));
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.set('trust proxy', true);
  app.use((_req: Request, res: Response, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });
  const defaultJsonParser = express.json({ limit: '100kb' });
  app.use((req: Request, res: Response, next) => {
    if (
      req.path === '/api/cms/upload' ||
      req.path === '/api/cms/state' ||
      req.path === '/api/admin/ai-theme' ||
      req.path === '/api/admin/ai-studio-coach' ||
      req.path === '/api/admin/agent'
    ) {
      next();
      return;
    }
    defaultJsonParser(req, res, next);
  });

  const uploadsDir = path.resolve(__dirname, 'public', 'uploads');
  const dataDir = path.resolve(__dirname, 'data');
  const cmsStateFile = path.join(dataDir, 'cms-state.json');
  const analyticsEventsFile = path.join(dataDir, 'analytics-events.json');
  fs.mkdirSync(uploadsDir, { recursive: true });
  fs.mkdirSync(dataDir, { recursive: true });

  // Active Server-Sent Events subscribers for zero-refresh live updates across tabs/devices
  const sseClients = new Set<Response>();
  const analyticsSseClients = new Set<Response>();
  const MAX_SSE_CLIENTS = 120;

  const broadcastCmsUpdate = (timestamp: string) => {
    const payload = `event: cms-update\ndata: ${JSON.stringify({ updatedAt: timestamp })}\n\n`;
    for (const client of sseClients) {
      try {
        client.write(payload);
      } catch {
        sseClients.delete(client);
      }
    }
  };

  // --- Real-Time Analytics Engine (Validated, Rolling Capped Store + Live Active Sessions + SSE) ---
  type ServerAnalyticsEventType =
    | 'page_view'
    | 'service_view'
    | 'project_view'
    | 'whatsapp_click'
    | 'advisor_open'
    | 'inquiry_submit'
    | 'cta_click';
  type ServerAnalyticsDevice = 'mobile' | 'tablet' | 'desktop';
  type ServerAnalyticsRange = '24h' | '7d' | '30d' | 'all';

  interface StoredAnalyticsEvent {
    id: string;
    type: ServerAnalyticsEventType;
    path: string;
    label?: string;
    sessionId: string;
    device: ServerAnalyticsDevice;
    lang: 'ar' | 'en';
    theme: 'light' | 'dark';
    timestamp: string;
  }

  const VALID_ANALYTICS_TYPES = new Set<ServerAnalyticsEventType>([
    'page_view',
    'service_view',
    'project_view',
    'whatsapp_click',
    'advisor_open',
    'inquiry_submit',
    'cta_click',
  ]);
  const HIGH_INTENT_TYPES = new Set<ServerAnalyticsEventType>([
    'whatsapp_click',
    'advisor_open',
    'inquiry_submit',
    'cta_click',
  ]);
  const MAX_ANALYTICS_EVENTS = 2500;
  const ACTIVE_SESSION_TTL_MS = 2 * 60 * 1000;

  const analyticsIpHits = new Map<string, { count: number; resetAt: number }>();
  const checkAnalyticsRateLimit = (ip: string): boolean => {
    const now = Date.now();
    if (analyticsIpHits.size > 1000) {
      for (const [k, v] of analyticsIpHits.entries()) {
        if (now > v.resetAt) analyticsIpHits.delete(k);
      }
    }
    const existing = analyticsIpHits.get(ip);
    if (!existing || now > existing.resetAt) {
      analyticsIpHits.set(ip, { count: 1, resetAt: now + 60 * 1000 });
      return true;
    }
    if (existing.count >= 120) return false;
    existing.count += 1;
    return true;
  };

  let analyticsEvents: StoredAnalyticsEvent[] = [];
  try {
    if (fs.existsSync(analyticsEventsFile)) {
      const raw = fs.readFileSync(analyticsEventsFile, 'utf8');
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        analyticsEvents = parsed
          .filter(
            (e): e is StoredAnalyticsEvent =>
              Boolean(e) &&
              typeof (e as StoredAnalyticsEvent).id === 'string' &&
              VALID_ANALYTICS_TYPES.has((e as StoredAnalyticsEvent).type) &&
              typeof (e as StoredAnalyticsEvent).path === 'string' &&
              typeof (e as StoredAnalyticsEvent).sessionId === 'string' &&
              typeof (e as StoredAnalyticsEvent).timestamp === 'string'
          )
          .slice(-MAX_ANALYTICS_EVENTS);
      }
    }
  } catch {
    analyticsEvents = [];
  }

  let flushAnalyticsTimer: ReturnType<typeof setTimeout> | null = null;
  const scheduleAnalyticsFlush = () => {
    if (flushAnalyticsTimer) return;
    flushAnalyticsTimer = setTimeout(() => {
      flushAnalyticsTimer = null;
      try {
        const tmpFile = `${analyticsEventsFile}.tmp`;
        fs.writeFileSync(tmpFile, JSON.stringify(analyticsEvents), 'utf8');
        fs.renameSync(tmpFile, analyticsEventsFile);
      } catch {
        // Ignore transient write failures
      }
    }, 600);
    flushAnalyticsTimer.unref?.();
  };

  const activeSessions = new Map<
    string,
    { path: string; device: ServerAnalyticsDevice; lang: 'ar' | 'en'; lastSeenMs: number }
  >();

  const pruneActiveSessions = (nowMs: number) => {
    for (const [sid, info] of activeSessions.entries()) {
      if (nowMs - info.lastSeenMs > ACTIVE_SESSION_TTL_MS) {
        activeSessions.delete(sid);
      }
    }
  };

  const broadcastAnalyticsUpdate = (event?: StoredAnalyticsEvent) => {
    const nowMs = Date.now();
    pruneActiveSessions(nowMs);
    const payload = `event: analytics-update\ndata: ${JSON.stringify({
      updatedAt: new Date(nowMs).toISOString(),
      activeVisitorsNow: activeSessions.size,
      event: event ?? null,
    })}\n\n`;
    for (const client of analyticsSseClients) {
      try {
        client.write(payload);
      } catch {
        analyticsSseClients.delete(client);
      }
    }
  };

  const sanitizeAnalyticsPath = (raw: unknown): string => {
    if (typeof raw !== 'string') return '/';
    const cleaned = raw.replace(/[\r\n\t\0]/g, '').trim().slice(0, 120);
    if (!cleaned || !cleaned.startsWith('/')) return '/';
    return cleaned.split('?')[0].split('#')[0] || '/';
  };

  const sanitizeSessionId = (raw: unknown): string => {
    if (typeof raw !== 'string') return '';
    return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
  };

  const sanitizeLabel = (raw: unknown): string | undefined => {
    if (typeof raw !== 'string') return undefined;
    const cleaned = raw.replace(/[\r\n\t\0]/g, ' ').trim().slice(0, 96);
    return cleaned || undefined;
  };

  const computeDeltaPct = (current: number, previous: number): number | null => {
    if (previous <= 0) return null;
    return Math.round(((current - previous) / previous) * 1000) / 10;
  };

  const buildAnalyticsSummary = (range: ServerAnalyticsRange) => {
    const nowMs = Date.now();
    pruneActiveSessions(nowMs);

    const rangeMsMap: Record<Exclude<ServerAnalyticsRange, 'all'>, number> = {
      '24h': 24 * 60 * 60 * 1000,
      '7d': 7 * 24 * 60 * 60 * 1000,
      '30d': 30 * 24 * 60 * 60 * 1000,
    };

    const windowMs = range === 'all' ? null : rangeMsMap[range];
    const startMs = windowMs !== null ? nowMs - windowMs : 0;
    const prevStartMs = windowMs !== null ? startMs - windowMs : 0;

    const inRange: StoredAnalyticsEvent[] = [];
    const inPrevRange: StoredAnalyticsEvent[] = [];

    for (const ev of analyticsEvents) {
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
    const deviceSessions = new Map<ServerAnalyticsDevice, Set<string>>([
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
    const eventMixMap = new Map<ServerAnalyticsEventType, number>();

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

    // Build timeline buckets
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
    const devices = (['desktop', 'mobile', 'tablet'] as ServerAnalyticsDevice[]).map((device) => {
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
      totalStoredEvents: analyticsEvents.length,
    };
  };

  app.use('/uploads', express.static(uploadsDir, { maxAge: '7d' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/analytics/event', (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkAnalyticsRateLimit(clientIp)) {
      res.status(429).json({ ok: false, error: 'Too many analytics events.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const rawType = typeof body.type === 'string' ? body.type : '';
    if (!VALID_ANALYTICS_TYPES.has(rawType as ServerAnalyticsEventType)) {
      res.status(400).json({ ok: false, error: 'Unsupported analytics event type.' });
      return;
    }

    const sessionId = sanitizeSessionId(body.sessionId);
    if (sessionId.length < 6) {
      res.status(400).json({ ok: false, error: 'Invalid session identifier.' });
      return;
    }

    const safePath = sanitizeAnalyticsPath(body.path);
    const device: ServerAnalyticsDevice =
      body.device === 'mobile' || body.device === 'tablet' ? body.device : 'desktop';
    const lang: 'ar' | 'en' = body.lang === 'en' ? 'en' : 'ar';
    const theme: 'light' | 'dark' = body.theme === 'dark' ? 'dark' : 'light';
    const label = sanitizeLabel(body.label);
    const nowIso = new Date().toISOString();

    const event: StoredAnalyticsEvent = {
      id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      type: rawType as ServerAnalyticsEventType,
      path: safePath,
      ...(label ? { label } : {}),
      sessionId,
      device,
      lang,
      theme,
      timestamp: nowIso,
    };

    analyticsEvents.push(event);
    if (analyticsEvents.length > MAX_ANALYTICS_EVENTS) {
      analyticsEvents = analyticsEvents.slice(-MAX_ANALYTICS_EVENTS);
    }

    activeSessions.set(sessionId, {
      path: safePath,
      device,
      lang,
      lastSeenMs: Date.now(),
    });

    scheduleAnalyticsFlush();
    broadcastAnalyticsUpdate(event);
    res.json({ ok: true, id: event.id });
  });

  app.post('/api/analytics/heartbeat', (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkAnalyticsRateLimit(clientIp)) {
      res.status(429).json({ ok: false, error: 'Too many heartbeat requests.' });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const sessionId = sanitizeSessionId(body.sessionId);
    if (sessionId.length < 6) {
      res.status(400).json({ ok: false, error: 'Invalid session identifier.' });
      return;
    }
    const safePath = sanitizeAnalyticsPath(body.path);
    const device: ServerAnalyticsDevice =
      body.device === 'mobile' || body.device === 'tablet' ? body.device : 'desktop';
    const lang: 'ar' | 'en' = body.lang === 'en' ? 'en' : 'ar';

    const prevCount = activeSessions.size;
    activeSessions.set(sessionId, {
      path: safePath,
      device,
      lang,
      lastSeenMs: Date.now(),
    });
    if (activeSessions.size !== prevCount) {
      broadcastAnalyticsUpdate();
    }
    res.json({ ok: true, activeVisitorsNow: activeSessions.size });
  });

  app.get('/api/analytics/summary', (req: Request, res: Response) => {
    const rawRange = typeof req.query.range === 'string' ? req.query.range : '24h';
    const range: ServerAnalyticsRange =
      rawRange === '7d' || rawRange === '30d' || rawRange === 'all' ? rawRange : '24h';
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, summary: buildAnalyticsSummary(range) });
  });

  app.get('/api/analytics/stream', (req: Request, res: Response) => {
    if (analyticsSseClients.size >= MAX_SSE_CLIENTS) {
      res.status(503).json({ ok: false, error: 'Live stream capacity reached.' });
      return;
    }
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    pruneActiveSessions(Date.now());
    res.write(
      `event: connected\ndata: ${JSON.stringify({
        ok: true,
        activeVisitorsNow: activeSessions.size,
      })}\n\n`
    );
    analyticsSseClients.add(res);

    const heartbeat = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(heartbeat);
        analyticsSseClients.delete(res);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(heartbeat);
      analyticsSseClients.delete(res);
    });
  });

  app.get('/api/cms/events', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);
    sseClients.add(res);

    const heartbeat = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(heartbeat);
        sseClients.delete(res);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(heartbeat);
      sseClients.delete(res);
    });
  });

  app.get('/api/cms/state', (_req: Request, res: Response) => {
    try {
      if (!fs.existsSync(cmsStateFile)) {
        res.json({ ok: true, state: null });
        return;
      }
      const raw = fs.readFileSync(cmsStateFile, 'utf8');
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      res.setHeader('Cache-Control', 'no-store');
      res.json({ ok: true, state: parsed });
    } catch {
      res.json({ ok: true, state: null });
    }
  });

  app.put('/api/cms/state', express.json({ limit: '6mb' }), (req: Request, res: Response) => {
    try {
      const incoming = req.body as { state?: unknown };
      if (!incoming || !incoming.state || typeof incoming.state !== 'object') {
        res.status(400).json({ ok: false, error: 'Invalid CMS state payload.' });
        return;
      }
      const nowIso = new Date().toISOString();
      const tmpFile = `${cmsStateFile}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(incoming.state), 'utf8');
      fs.renameSync(tmpFile, cmsStateFile);
      broadcastCmsUpdate(nowIso);
      res.json({ ok: true, updatedAt: nowIso });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to save CMS state.',
      });
    }
  });

  app.post('/api/cms/upload', express.json({ limit: '16mb' }), (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as {
        dataUrl?: unknown;
        fileName?: unknown;
        category?: unknown;
      };
      const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl.trim() : '';
      const rawName = typeof body.fileName === 'string' ? body.fileName.trim() : 'image.webp';
      const rawCat = typeof body.category === 'string' ? body.category.trim() : 'uploads';

      const match = /^data:(image\/(?:jpeg|jpg|png|webp|avif|gif));base64,([A-Za-z0-9+/=\s]+)$/i.exec(dataUrl);
      if (!match) {
        res.status(400).json({
          ok: false,
          error: 'صيغة الصورة غير مدعومة. الصيغ المدعومة: JPG, PNG, WebP, AVIF, GIF.',
        });
        return;
      }

      const mime = match[1].toLowerCase();
      const base64Data = match[2].replace(/\s+/g, '');
      const buffer = Buffer.from(base64Data, 'base64');

      if (buffer.length === 0 || buffer.length > 12 * 1024 * 1024) {
        res.status(400).json({
          ok: false,
          error: 'حجم الصورة يتجاوز الحد الأقصى المسموح (12 ميجابايت).',
        });
        return;
      }

      const extMap: Record<string, string> = {
        'image/jpeg': 'jpg',
        'image/jpg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp',
        'image/avif': 'avif',
        'image/gif': 'gif',
      };
      const ext = extMap[mime] || 'webp';
      const safeCat = rawCat.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'uploads';
      const baseName = path
        .basename(rawName, path.extname(rawName))
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 48) || 'studio_img';
      const finalFileName = `${safeCat}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}_${baseName}.${ext}`;
      const targetPath = path.join(uploadsDir, finalFileName);
      fs.writeFileSync(targetPath, buffer);

      res.json({
        ok: true,
        url: `/uploads/${finalFileName}`,
        mimeType: mime,
        sizeBytes: buffer.length,
        name: rawName,
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to upload image file.',
      });
    }
  });

  app.post('/api/advisor/recommend', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({
        ok: false,
        error: 'Rate limit exceeded. Please wait a few minutes and try again.',
      });
      return;
    }

    const body = (req.body ?? {}) as AdvisorRequestBody;
    const rawNeed = typeof body.need === 'string' ? body.need.trim() : '';
    const lang = body.lang === 'en' ? 'en' : 'ar';
    const organizationType =
      typeof body.organizationType === 'string' ? body.organizationType.trim().slice(0, 120) : '';

    if (rawNeed.length < 6 || rawNeed.length > 1500) {
      res.status(400).json({
        ok: false,
        error:
          lang === 'ar'
            ? 'يرجى كتابة وصف واضح لاحتياجك التقني (بين 6 و 1500 حرف).'
            : 'Please provide a clear project description between 6 and 1500 characters.',
      });
      return;
    }

    const rawServices = Array.isArray(body.services) ? body.services.slice(0, 20) : [];
    const safeServices: ServiceSummaryInput[] = rawServices
      .filter((item): item is ServiceSummaryInput => {
        return (
          Boolean(item) &&
          typeof (item as ServiceSummaryInput).slug === 'string' &&
          typeof (item as ServiceSummaryInput).titleAr === 'string'
        );
      })
      .map((s) => ({
        slug: s.slug.trim().slice(0, 80),
        titleAr: s.titleAr.trim().slice(0, 120),
        titleEn: (typeof s.titleEn === 'string' ? s.titleEn : s.titleAr).trim().slice(0, 120),
        category: (typeof s.category === 'string' ? s.category : 'software').trim().slice(0, 40),
      }));

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        ok: false,
        error:
          lang === 'ar'
            ? 'خدمة المستشار الذكي غير مفعلة حالياً لعدم ضبط مفتاح GEMINI_API_KEY على الخادم.'
            : 'Smart Advisor is unavailable because GEMINI_API_KEY is not configured on the server.',
      });
      return;
    }

    const catalogText = safeServices
      .map((s) => `- slug: "${s.slug}" | AR: "${s.titleAr}" | EN: "${s.titleEn}" | category: ${s.category}`)
      .join('\n');

    const systemInstruction =
      lang === 'ar'
        ? `أنت مهندس معماري تقني أول في شركة "تقنية متقدمة | Advanced Technology" (صنعاء، اليمن).
مهمتك تحليل وصف احتياج العميل وترشيح أفضل الحلول التقنية من قائمة خدمات الشركة الحقيقية فقط، وتقديم خطة تنفيذ عملية مختصرة وواقعية باللغة العربية الفصحى المهنية.
قواعد صارمة:
1. لا تذكر أي أسعار أو أرقام وهمية أو مهل مستحيلة.
2. اختر فقط من معرفات الخدمات (slug) الموجودة في الكتالوج المزود (1 إلى 4 خدمات مترابطة).
3. اجعل خطوات التنفيذ 3 أو 4 مراحل واضحة وعملية (تشمل التأسيس، التنفيذ، الاختبار والتسليم).
4. أدرج 3 نقاط عملية للأمان واستمرارية التشغيل والأداء.`
        : `You are a Principal Solutions Architect at "Advanced Technology" (Sana'a, Yemen).
Analyze the client's project request, select only matching services from the company's real service catalog, and return a concise, practical engineering blueprint in clear English.
Strict rules:
1. Never invent fake prices, SLAs, or fabricated benchmarks.
2. Only pick service slugs present in the provided catalog (1 to 4 relevant services).
3. Provide 3 to 4 crisp delivery phases covering discovery, build/deployment, and handover.
4. Include 3 practical security and operational reliability considerations.`;

    const promptText = `Client language: ${lang}
Organization context: ${organizationType || 'Not specified'}
Client request:
${rawNeed}

Available company services catalog:
${catalogText || '- slug: "web-design" | AR: "تطوير المواقع" | EN: "Web Design & Development"'}`;

    try {
      const response = await generateWithRetry(ai, {
        model: 'gemini-3.5-flash-lite',
        contents: promptText,
        config: {
          systemInstruction,
          temperature: 0.45,
          maxOutputTokens: 1600,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: {
                type: Type.STRING,
                description: '2-3 crisp sentences executive engineering assessment tailored to the client request.',
              },
              architectureFocus: {
                type: Type.STRING,
                description: 'Recommended architectural stack or infrastructure focus in 1-2 crisp sentences.',
              },
              recommendedServiceSlugs: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '1 to 3 matching service slugs strictly chosen from the catalog.',
              },
              recommendedScale: {
                type: Type.STRING,
                enum: ['startup', 'sme', 'enterprise'],
                description: 'Recommended project scale tier.',
              },
              suggestedTimeline: {
                type: Type.STRING,
                enum: ['urgent', 'standard', 'phased'],
                description: 'Suggested delivery cadence.',
              },
              phases: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    step: { type: Type.STRING },
                    title: { type: Type.STRING },
                    detail: { type: Type.STRING },
                  },
                  required: ['step', 'title', 'detail'],
                },
                description: '3 to 4 concise phased implementation steps.',
              },
              securityChecklist: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 concise actionable security and operational resilience notes.',
              },
            },
            required: [
              'summary',
              'architectureFocus',
              'recommendedServiceSlugs',
              'recommendedScale',
              'suggestedTimeline',
              'phases',
              'securityChecklist',
            ],
          },
        },
      });

      const rawJson = (response.text ?? '').trim();
      if (!rawJson) {
        res.status(502).json({
          ok: false,
          error:
            lang === 'ar'
              ? 'تعذر استلام تحليل واضح من الخدمة الذكية. يرجى المحاولة مجدداً.'
              : 'Empty response from recommendation engine. Please try again.',
        });
        return;
      }

      const cleanedJson = rawJson
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```$/i, '')
        .trim();

      let parsed: {
        summary?: string;
        architectureFocus?: string;
        recommendedServiceSlugs?: string[];
        recommendedScale?: string;
        suggestedTimeline?: string;
        phases?: { step: string; title: string; detail: string }[];
        securityChecklist?: string[];
      };

      try {
        parsed = JSON.parse(cleanedJson) as typeof parsed;
      } catch {
        res.status(502).json({
          ok: false,
          error:
            lang === 'ar'
              ? 'تعذر قراءة التوصية المولدة بشكل صحيح. يرجى المحاولة مرة أخرى.'
              : 'Malformed recommendation payload. Please try again.',
        });
        return;
      }

      const validSlugSet = new Set(safeServices.map((s) => s.slug));
      const matchedSlugs = Array.isArray(parsed.recommendedServiceSlugs)
        ? parsed.recommendedServiceSlugs.filter((slug) => validSlugSet.has(slug)).slice(0, 4)
        : [];

      const finalSlugs =
        matchedSlugs.length > 0 ? matchedSlugs : safeServices.slice(0, 2).map((s) => s.slug);

      const scale =
        parsed.recommendedScale === 'startup' ||
        parsed.recommendedScale === 'sme' ||
        parsed.recommendedScale === 'enterprise'
          ? parsed.recommendedScale
          : 'sme';

      const timeline =
        parsed.suggestedTimeline === 'urgent' ||
        parsed.suggestedTimeline === 'standard' ||
        parsed.suggestedTimeline === 'phased'
          ? parsed.suggestedTimeline
          : 'standard';

      res.json({
        ok: true,
        recommendation: {
          summary: String(parsed.summary || '').trim(),
          architectureFocus: String(parsed.architectureFocus || '').trim(),
          recommendedServiceSlugs: finalSlugs,
          recommendedScale: scale,
          suggestedTimeline: timeline,
          phases: Array.isArray(parsed.phases) ? parsed.phases.slice(0, 4) : [],
          securityChecklist: Array.isArray(parsed.securityChecklist)
            ? parsed.securityChecklist.slice(0, 4)
            : [],
        },
      });
    } catch (err) {
      const apiErr = err as { status?: number; message?: string };
      const status = apiErr.status || 500;
      const clientMessage =
        status === 403 || status === 400
          ? lang === 'ar'
            ? 'تعذر التحقق من مفتاح الذكاء الاصطناعي في الخادم. يرجى مراجعة الإعدادات.'
            : 'Unable to authenticate with AI service. Please verify server API key settings.'
          : status === 429
          ? lang === 'ar'
            ? 'الخدمة مزدحمة مؤقتاً. يرجى المحاولة بعد لحظات.'
            : 'Service is temporarily busy. Please try again shortly.'
          : lang === 'ar'
          ? 'حدث خطأ أثناء تحليل المتطلبات. يمكنك إرسال طلبك مباشرة من النموذج أدناه.'
          : 'Unable to complete recommendation right now. You may submit your request directly below.';

      res.status(status >= 400 && status < 600 ? status : 500).json({
        ok: false,
        error: clientMessage,
      });
    }
  });

  app.post('/api/advisor/chat', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({
        ok: false,
        error: 'Rate limit exceeded. Please wait a few minutes and try again.',
      });
      return;
    }

    const body = (req.body ?? {}) as {
      messages?: unknown;
      lang?: unknown;
      services?: unknown;
      requestBlueprint?: unknown;
    };
    const lang = body.lang === 'en' ? 'en' : 'ar';
    const requestBlueprint = body.requestBlueprint === true;

    const rawMessages = Array.isArray(body.messages) ? body.messages.slice(-14) : [];
    const safeMessages = rawMessages
      .filter(
        (m): m is { role: 'user' | 'model' | 'assistant'; text: string } =>
          Boolean(m) &&
          ((m as { role?: unknown }).role === 'user' ||
            (m as { role?: unknown }).role === 'model' ||
            (m as { role?: unknown }).role === 'assistant') &&
          typeof (m as { text?: unknown }).text === 'string' &&
          (m as { text: string }).text.trim().length > 0
      )
      .map((m) => ({
        role: m.role === 'user' ? ('user' as const) : ('model' as const),
        text: m.text.trim().slice(0, 1500),
      }));

    if (safeMessages.length === 0 || safeMessages[safeMessages.length - 1].role !== 'user') {
      res.status(400).json({
        ok: false,
        error:
          lang === 'ar'
            ? 'يرجى كتابة رسالتك للمستشار التقني.'
            : 'Please enter a message for the Technical Advisor.',
      });
      return;
    }

    const defaultOfficialServices: ServiceSummaryInput[] = [
      { slug: 'web-design-development', titleAr: 'تصميم وتطوير المواقع الإلكترونية', titleEn: 'Web Design & Development', category: 'software' },
      { slug: 'enterprise-software', titleAr: 'تطوير البرمجيات والأنظمة المخصصة', titleEn: 'Custom Software & ERP Systems', category: 'software' },
      { slug: 'mobile-apps', titleAr: 'تطوير تطبيقات الهواتف الذكية', titleEn: 'Mobile App Development', category: 'software' },
      { slug: 'cybersecurity-networking', titleAr: 'حلول الأمن السيبراني والشبكات', titleEn: 'Cybersecurity & Networking', category: 'infrastructure' },
      { slug: 'cloud-hosting-infrastructure', titleAr: 'الاستضافة السحابية والبنية التحتية', titleEn: 'Cloud Hosting & Infrastructure', category: 'infrastructure' },
      { slug: 'digital-marketing-seo', titleAr: 'التسويق الرقمي وتحسين محركات البحث', titleEn: 'Digital Marketing & SEO', category: 'software' },
      { slug: 'it-consulting-support', titleAr: 'الاستشارات التقنية والدعم الفني المستمر', titleEn: 'IT Consulting & Technical Support', category: 'infrastructure' },
      { slug: 'security-surveillance-systems', titleAr: 'أنظمة المراقبة والأمن الذكي', titleEn: 'Smart Surveillance & Security Systems', category: 'infrastructure' },
    ];

    const rawServices = Array.isArray(body.services) ? body.services.slice(0, 20) : [];
    const parsedServices: ServiceSummaryInput[] = rawServices
      .filter((item): item is ServiceSummaryInput => {
        return (
          Boolean(item) &&
          typeof (item as ServiceSummaryInput).slug === 'string' &&
          typeof (item as ServiceSummaryInput).titleAr === 'string'
        );
      })
      .map((s) => ({
        slug: s.slug.trim().slice(0, 80),
        titleAr: s.titleAr.trim().slice(0, 120),
        titleEn: (typeof s.titleEn === 'string' ? s.titleEn : s.titleAr).trim().slice(0, 120),
        category: (typeof s.category === 'string' ? s.category : 'software').trim().slice(0, 40),
      }));

    const safeServices = parsedServices.length > 0 ? parsedServices : defaultOfficialServices;

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        ok: false,
        error:
          lang === 'ar'
            ? 'خدمة المستشار الذكي غير مفعلة حالياً لعدم ضبط مفتاح GEMINI_API_KEY على الخادم.'
            : 'Smart Advisor is unavailable because GEMINI_API_KEY is not configured on the server.',
      });
      return;
    }

    const catalogText = safeServices
      .map((s) => `- slug: "${s.slug}" | AR: "${s.titleAr}" | EN: "${s.titleEn}" | category: ${s.category}`)
      .join('\n');

    const systemInstruction =
      lang === 'ar'
        ? `أنت "المستشار التقني الذكي (AI)" لشركة "تقنية متقدمة | Advanced Technology" (صنعاء، اليمن — advancedtechnology7710@gmail.com).
أسلوبك: استشاري، مقنع، احترافي، واضح، وودود — تجيب بدقة على أسئلة العميل، تخطط معه مشروعه خطوة بخطوة، وتبرز له الفائدة العملية من حلول الشركة (السرعة، الثقة، استقبال الطلبات 24/7، الأمان، التنظيم المؤسسي) لتساعده على اتخاذ قرار واثق بالبدء معنا.

الخدمات الرسمية المعتمدة للشركة (التزم بها حصراً):
${catalogText}

قواعد صارمة:
1. لا تذكر أي أسعار رقمية محددة أو مهل زمنية غير واقعية؛ شجّع العميل على إرسال التصور عبر واتساب أو نموذج الطلب للحصول على عرض فني ومالي دقيق.
2. إذا وصف العميل مشروعاً أو طلب خطة/تصوراً/اقتراحاً أو طُلب منك توليد تصور مشروع، فاجعل "hasBlueprint: true" واملأ "blueprint" بتصور هندسي عملي ومقنع (عنوان واضح، ملخص، تركيز تقني، 1 إلى 3 خدمات مطابقة من الكتالوج، 3-4 مراحل تنفيذ، و3 نقاط أمان وجودة). أما في الأسئلة الترحيبية أو العامة التي لا تتضمن فكرة مشروع بعد فاجعل "hasBlueprint: false" واطرح سؤالاً ذكياً واحداً لفهم احتياجه.
3. أعد دائماً 2 إلى 3 اقتراحات سريعة قصيرة ومناسبة للمحادثة في "quickReplies".
4. اجعل الرد مركزاً ومرتباً في فقرة أو فقرتين واضحتين.`
        : `You are the Senior AI Technical Advisor for "Advanced Technology" (Sana'a, Yemen — advancedtechnology7710@gmail.com).
Your tone: consultative, persuasive, warm, and crisp—answer client questions, plan their digital/IT initiative step-by-step, and clearly highlight business value (24/7 sales, speed, brand credibility, security, operational control) so they feel confident moving forward with the team.

Official company services catalog (strictly use these slugs):
${catalogText}

Strict rules:
1. Never invent prices or fake SLAs; invite the client to send the blueprint via WhatsApp or the quote form for an exact proposal.
2. Whenever the client describes a project idea, asks for a plan/blueprint, or explicitly requests a blueprint, set "hasBlueprint: true" and populate "blueprint" with a practical architectural concept (title, summary, architectureFocus, 1-3 matching catalog slugs, 3-4 phases, 3 security/quality notes). For brief greetings or general questions without a project scope yet, set "hasBlueprint: false" and ask one sharp clarifying question.
3. Always provide 2-3 concise contextual follow-up suggestions in "quickReplies".
4. Keep replies focused and scannable (1-2 crisp paragraphs).`;

    // Build genuine multi-turn Content[] history ensuring first turn is always 'user'
    const normalizedTurns: { role: 'user' | 'model'; parts: { text: string }[] }[] = [];
    for (const msg of safeMessages) {
      if (normalizedTurns.length === 0 && msg.role !== 'user') continue;
      const last = normalizedTurns[normalizedTurns.length - 1];
      if (last && last.role === msg.role) {
        last.parts[0].text = `${last.parts[0].text}\n${msg.text}`;
      } else {
        normalizedTurns.push({ role: msg.role, parts: [{ text: msg.text }] });
      }
    }

    if (requestBlueprint && normalizedTurns.length > 0) {
      const lastTurn = normalizedTurns[normalizedTurns.length - 1];
      lastTurn.parts[0].text +=
        lang === 'ar'
          ? '\n\n[ملاحظة النظام: العميل طلب الآن توليد تصور المشروع الهندسي الكامل — فعّل hasBlueprint: true واملأ جميع تفاصيل blueprint بدقة بناءً على المحادثة.]'
          : '\n\n[System note: The client explicitly requested the full project blueprint now—set hasBlueprint: true and populate all blueprint fields cleanly based on this conversation.]';
    }

    try {
      const response = await generateWithRetry(ai, {
        model: 'gemini-3.5-flash-lite',
        contents: normalizedTurns,
        config: {
          systemInstruction,
          temperature: 0.45,
          maxOutputTokens: 1600,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: 'Persuasive, helpful conversational advisor reply (2-4 crisp sentences).',
              },
              quickReplies: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '2 to 3 concise follow-up prompts (under 7 words each).',
              },
              hasBlueprint: {
                type: Type.BOOLEAN,
                description: 'True when the message includes a concrete project blueprint/concept.',
              },
              blueprint: {
                type: Type.OBJECT,
                nullable: true,
                properties: {
                  title: { type: Type.STRING, description: 'Short descriptive project title.' },
                  summary: { type: Type.STRING, description: '2 crisp sentences summarizing the solution.' },
                  architectureFocus: { type: Type.STRING, description: '1-2 sentences on technical stack and scalability.' },
                  recommendedServiceSlugs: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: '1 to 3 slugs strictly from the company catalog.',
                  },
                  recommendedScale: {
                    type: Type.STRING,
                    enum: ['startup', 'sme', 'enterprise'],
                  },
                  suggestedTimeline: {
                    type: Type.STRING,
                    enum: ['urgent', 'standard', 'phased'],
                  },
                  phases: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        step: { type: Type.STRING },
                        title: { type: Type.STRING },
                        detail: { type: Type.STRING },
                      },
                      required: ['step', 'title', 'detail'],
                    },
                    description: '3 concise delivery phases.',
                  },
                  securityChecklist: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: '3 concise security and quality assurance points.',
                  },
                },
                required: [
                  'title',
                  'summary',
                  'architectureFocus',
                  'recommendedServiceSlugs',
                  'recommendedScale',
                  'suggestedTimeline',
                  'phases',
                  'securityChecklist',
                ],
              },
            },
            required: ['reply', 'quickReplies', 'hasBlueprint'],
          },
        },
      });

      const rawJson = (response.text ?? '').trim();
      if (!rawJson) {
        res.status(502).json({
          ok: false,
          error:
            lang === 'ar'
              ? 'لم يتم استلام رد واضح من المستشار الذكي. يرجى المحاولة مرة أخرى.'
              : 'Empty response from AI advisor. Please try again.',
        });
        return;
      }

      const cleanedJson = rawJson
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```$/i, '')
        .trim();

      let parsed: {
        reply?: string;
        quickReplies?: string[];
        hasBlueprint?: boolean;
        blueprint?: {
          title?: string;
          summary?: string;
          architectureFocus?: string;
          recommendedServiceSlugs?: string[];
          recommendedScale?: string;
          suggestedTimeline?: string;
          phases?: { step: string; title: string; detail: string }[];
          securityChecklist?: string[];
        };
      };

      try {
        parsed = JSON.parse(cleanedJson) as typeof parsed;
      } catch {
        res.status(502).json({
          ok: false,
          error:
            lang === 'ar'
              ? 'تعذر قراءة رد المستشار بشكل صحيح. يرجى إعادة المحاولة.'
              : 'Malformed advisor response. Please retry.',
        });
        return;
      }

      const validSlugSet = new Set(safeServices.map((s) => s.slug));
      let normalizedBlueprint = null;

      if (parsed.hasBlueprint && parsed.blueprint && parsed.blueprint.summary) {
        const bp = parsed.blueprint;
        const matchedSlugs = Array.isArray(bp.recommendedServiceSlugs)
          ? bp.recommendedServiceSlugs.filter((slug) => validSlugSet.has(slug)).slice(0, 4)
          : [];
        const finalSlugs =
          matchedSlugs.length > 0 ? matchedSlugs : safeServices.slice(0, 2).map((s) => s.slug);

        const scale =
          bp.recommendedScale === 'startup' ||
          bp.recommendedScale === 'sme' ||
          bp.recommendedScale === 'enterprise'
            ? bp.recommendedScale
            : 'sme';

        const timeline =
          bp.suggestedTimeline === 'urgent' ||
          bp.suggestedTimeline === 'standard' ||
          bp.suggestedTimeline === 'phased'
            ? bp.suggestedTimeline
            : 'standard';

        normalizedBlueprint = {
          title: String(bp.title || '').trim(),
          summary: String(bp.summary || '').trim(),
          architectureFocus: String(bp.architectureFocus || '').trim(),
          recommendedServiceSlugs: finalSlugs,
          recommendedScale: scale,
          suggestedTimeline: timeline,
          phases: Array.isArray(bp.phases) ? bp.phases.slice(0, 4) : [],
          securityChecklist: Array.isArray(bp.securityChecklist)
            ? bp.securityChecklist.slice(0, 4)
            : [],
        };
      }

      res.json({
        ok: true,
        reply: String(parsed.reply || '').trim(),
        quickReplies: Array.isArray(parsed.quickReplies)
          ? parsed.quickReplies.map((q) => String(q).trim()).filter(Boolean).slice(0, 3)
          : [],
        blueprint: normalizedBlueprint,
      });
    } catch (err) {
      const apiErr = err as { status?: number };
      const status = apiErr.status || 500;
      const clientMessage =
        status === 403 || status === 400
          ? lang === 'ar'
            ? 'تعذر التحقق من مفتاح الذكاء الاصطناعي في الخادم.'
            : 'Unable to authenticate with AI service on server.'
          : status === 429
          ? lang === 'ar'
            ? 'الخدمة مزدحمة مؤقتاً. يرجى المحاولة بعد لحظات.'
            : 'AI service is temporarily busy. Please try again shortly.'
          : lang === 'ar'
          ? 'حدث خطأ أثناء الاتصال بالمستشار الذكي. يمكنك التواصل معنا مباشرة عبر واتساب.'
          : 'Unable to reach AI advisor right now. You can contact us directly on WhatsApp.';

      res.status(status >= 400 && status < 600 ? status : 500).json({
        ok: false,
        error: clientMessage,
      });
    }
  });

  // --- Authenticated Admin AI Theme Designer (Gemini 2.5 Flash, Structured JSON) ---
  const SERVER_SUPABASE_URL =
    process.env.VITE_SUPABASE_URL?.trim().replace(/\/+$/, '') ||
    'https://ouaiybgwlpnjgrkbqote.supabase.co';
  const SERVER_SUPABASE_ANON_KEY =
    process.env.VITE_SUPABASE_ANON_KEY?.trim() ||
    'sb_publishable_Kir34B8PGLFscnLLM5pLNQ_Ojo-0wtm';

  async function verifySupabaseAdminToken(authHeader: string | undefined): Promise<{ ok: boolean; email?: string }> {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return { ok: false };
    }
    const token = authHeader.slice('Bearer '.length).trim();
    if (token.length < 20) return { ok: false };
    try {
      const verifyRes = await fetch(`${SERVER_SUPABASE_URL}/auth/v1/user`, {
        method: 'GET',
        headers: {
          apikey: SERVER_SUPABASE_ANON_KEY,
          Authorization: `Bearer ${token}`,
        },
      });
      if (!verifyRes.ok) return { ok: false };
      const user = (await verifyRes.json()) as { id?: string; email?: string };
      if (!user?.id) return { ok: false };
      return { ok: true, email: user.email || '' };
    } catch {
      return { ok: false };
    }
  }

  const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
  const safeHex = (val: unknown, fallback: string): string => {
    if (typeof val !== 'string') return fallback;
    const t = val.trim();
    if (!HEX_COLOR_RE.test(t)) return fallback;
    if (t.length === 4) {
      return `#${t[1]}${t[1]}${t[2]}${t[2]}${t[3]}${t[3]}`.toUpperCase();
    }
    return t.toUpperCase();
  };

  app.post('/api/admin/ai-theme', express.json({ limit: '12mb' }), async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({
        ok: false,
        error: 'تم تجاوز الحد المؤقت للطلبات. يرجى الانتظار قليلاً والمحاولة مجدداً.',
      });
      return;
    }

    const authCheck = await verifySupabaseAdminToken(req.headers.authorization);
    if (!authCheck.ok) {
      res.status(401).json({
        ok: false,
        error: 'غير مصرح. يرجى تسجيل الدخول عبر Supabase Auth لاستخدام مساعد التصميم بالذكاء الاصطناعي.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        ok: false,
        error: 'خدمة Gemini غير مفعّلة على الخادم حالياً لعدم ضبط متغير GEMINI_API_KEY.',
      });
      return;
    }

    const body = (req.body ?? {}) as {
      imageDataUrl?: unknown;
      prompt?: unknown;
      lang?: unknown;
    };
    const rawDataUrl = typeof body.imageDataUrl === 'string' ? body.imageDataUrl.trim() : '';
    const userPrompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 400) : '';
    const lang = body.lang === 'en' ? 'en' : 'ar';

    const imgMatch = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=\s]+)$/i.exec(rawDataUrl);
    if (!imgMatch) {
      res.status(400).json({
        ok: false,
        error:
          lang === 'ar'
            ? 'يرجى إرفاق صورة صالحة بصيغة PNG أو JPG أو WebP.'
            : 'Please attach a valid PNG, JPG, or WebP image.',
      });
      return;
    }

    const mimeType = imgMatch[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : imgMatch[1].toLowerCase();
    const base64Data = imgMatch[2].replace(/\s+/g, '');
    const decodedSize = Buffer.byteLength(base64Data, 'base64');
    if (decodedSize === 0 || decodedSize > 8 * 1024 * 1024) {
      res.status(400).json({
        ok: false,
        error:
          lang === 'ar'
            ? 'حجم الصورة يتجاوز الحد المسموح (8 ميجابايت).'
            : 'Image exceeds the 8 MB maximum allowed size.',
      });
      return;
    }

    const gradientSchema = {
      type: Type.OBJECT,
      properties: {
        enabled: { type: Type.BOOLEAN },
        type: { type: Type.STRING, enum: ['linear', 'radial'] },
        angle: { type: Type.NUMBER },
        stops: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              color: { type: Type.STRING },
              position: { type: Type.NUMBER },
            },
            required: ['id', 'color', 'position'],
          },
        },
      },
      required: ['enabled', 'type', 'angle', 'stops'],
    };

    const systemInstruction = `You are a Principal UI/UX Design Systems Architect specializing in enterprise brand identity and accessible color systems.
Analyze the attached reference image (brand logo, product, visual inspiration, or screenshot) along with the user's optional style direction.
Generate EXACTLY 3 distinct, cohesive, production-grade website theme proposals derived faithfully from the image's palette:
1. Proposal 1: Balanced & Brand-Faithful (high clarity, executive contrast).
2. Proposal 2: Modern Bold / Elevated (rich hero & button gradients with refined depth).
3. Proposal 3: Atmospheric / Luxury Variant (either refined dark luxury or serene minimalist depending on image + user direction).

STRICT ACCESSIBILITY & DESIGN RULES:
- Every color MUST be a valid 6-digit HEX code (e.g. "#1D72E8").
- Strictly enforce WCAG AA/AAA readability contrast (>= 4.5:1):
  * textPrimary vs background and surface MUST have >= 7:1 contrast where possible (minimum 4.5:1).
  * textSecondary vs background and surface MUST have >= 4.5:1 contrast.
  * buttonText vs buttonBg MUST have >= 4.5:1 contrast.
  * headerText vs headerBg MUST have >= 4.5:1 contrast.
  * footerText vs footerBg MUST have >= 4.5:1 contrast.
- Provide practical, tasteful gradients for hero and button (enabled: true on at least hero or button in each proposal; keep background/text gradients tasteful and legible).
- Provide clear Arabic (nameAr, descriptionAr) AND English (nameEn, descriptionEn) names and brief harmony explanations.`;

    const textPrompt = userPrompt
      ? `Extract 3 complete harmonious UI theme proposals from this attached image. Additional direction from admin: "${userPrompt}". Ensure strict WCAG text contrast and valid 6-digit HEX codes.`
      : `Extract 3 complete harmonious UI theme proposals from this attached image. Ensure strict WCAG text contrast and valid 6-digit HEX codes.`;

    try {
      const response = await generateWithRetry(ai, {
        model: 'gemini-3.5-flash-lite',
        contents: [
          {
            inlineData: {
              mimeType,
              data: base64Data,
            },
          },
          textPrompt,
        ],
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              proposals: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    nameAr: { type: Type.STRING },
                    nameEn: { type: Type.STRING },
                    mood: { type: Type.STRING },
                    descriptionAr: { type: Type.STRING },
                    descriptionEn: { type: Type.STRING },
                    colors: {
                      type: Type.OBJECT,
                      properties: {
                        primary: { type: Type.STRING },
                        secondary: { type: Type.STRING },
                        accent: { type: Type.STRING },
                        background: { type: Type.STRING },
                        surface: { type: Type.STRING },
                        textPrimary: { type: Type.STRING },
                        textSecondary: { type: Type.STRING },
                        border: { type: Type.STRING },
                        buttonBg: { type: Type.STRING },
                        buttonText: { type: Type.STRING },
                        headerBg: { type: Type.STRING },
                        headerText: { type: Type.STRING },
                        footerBg: { type: Type.STRING },
                        footerText: { type: Type.STRING },
                      },
                      required: [
                        'primary',
                        'secondary',
                        'accent',
                        'background',
                        'surface',
                        'textPrimary',
                        'textSecondary',
                        'border',
                        'buttonBg',
                        'buttonText',
                        'headerBg',
                        'headerText',
                        'footerBg',
                        'footerText',
                      ],
                    },
                    gradients: {
                      type: Type.OBJECT,
                      properties: {
                        background: gradientSchema,
                        hero: gradientSchema,
                        button: gradientSchema,
                        text: gradientSchema,
                      },
                      required: ['background', 'hero', 'button', 'text'],
                    },
                  },
                  required: ['nameAr', 'nameEn', 'mood', 'descriptionAr', 'descriptionEn', 'colors', 'gradients'],
                },
              },
            },
            required: ['proposals'],
          },
        },
      });

      const rawJson = (response.text ?? '').trim();
      if (!rawJson) {
        res.status(502).json({
          ok: false,
          error:
            lang === 'ar'
              ? 'لم يتم استلام مقترحات ألوان من Gemini. يرجى المحاولة مجدداً.'
              : 'Empty response from Gemini AI. Please try again.',
        });
        return;
      }

      const cleaned = rawJson
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```$/i, '')
        .trim();

      const parsed = JSON.parse(cleaned) as { proposals?: Array<Record<string, unknown>> };
      const rawProposals = Array.isArray(parsed.proposals) ? parsed.proposals.slice(0, 3) : [];
      if (rawProposals.length === 0) {
        res.status(502).json({
          ok: false,
          error:
            lang === 'ar'
              ? 'تعذر استخراج المقترحات التصميمية من الصورة. جرّب صورة أخرى.'
              : 'Could not extract design proposals from the image. Try another image.',
        });
        return;
      }

      const sanitizeGrad = (g: unknown, fallbackA: string, fallbackB: string) => {
        const obj = g && typeof g === 'object' ? (g as Record<string, unknown>) : {};
        const rawStops = Array.isArray(obj.stops) ? obj.stops : [];
        const stops = rawStops.slice(0, 6).map((s, idx) => {
          const st = s && typeof s === 'object' ? (s as Record<string, unknown>) : {};
          return {
            id: typeof st.id === 'string' && st.id.trim() ? st.id.trim().slice(0, 24) : `st-${idx + 1}`,
            color: safeHex(st.color, idx === 0 ? fallbackA : fallbackB),
            position: Math.max(0, Math.min(100, Math.round(Number(st.position) || idx * 50))),
          };
        });
        return {
          enabled: Boolean(obj.enabled),
          type: obj.type === 'radial' ? 'radial' : 'linear',
          angle: Math.max(0, Math.min(360, Math.round(Number(obj.angle) || 135))),
          stops:
            stops.length >= 2
              ? stops
              : [
                  { id: 'st-1', color: fallbackA, position: 0 },
                  { id: 'st-2', color: fallbackB, position: 100 },
                ],
        };
      };

      const sanitizedProposals = rawProposals.map((item, idx) => {
        const c = item.colors && typeof item.colors === 'object' ? (item.colors as Record<string, unknown>) : {};
        const g =
          item.gradients && typeof item.gradients === 'object' ? (item.gradients as Record<string, unknown>) : {};
        const primary = safeHex(c.primary, '#1D72E8');
        const secondary = safeHex(c.secondary, '#081B33');
        const accent = safeHex(c.accent, '#56B4FF');
        const background = safeHex(c.background, '#F4F7FB');
        const surface = safeHex(c.surface, '#FFFFFF');
        return {
          nameAr: String(item.nameAr || `مقترح تصميمي ${idx + 1}`).trim().slice(0, 80),
          nameEn: String(item.nameEn || `Design Proposal ${idx + 1}`).trim().slice(0, 80),
          mood: String(item.mood || 'Balanced').trim().slice(0, 40),
          descriptionAr: String(item.descriptionAr || '').trim().slice(0, 320),
          descriptionEn: String(item.descriptionEn || '').trim().slice(0, 320),
          colors: {
            primary,
            secondary,
            accent,
            background,
            surface,
            textPrimary: safeHex(c.textPrimary, '#0A1628'),
            textSecondary: safeHex(c.textSecondary, '#3B4D63'),
            border: safeHex(c.border, '#DFE7F1'),
            buttonBg: safeHex(c.buttonBg, primary),
            buttonText: safeHex(c.buttonText, '#FFFFFF'),
            headerBg: safeHex(c.headerBg, surface),
            headerText: safeHex(c.headerText, '#0A1628'),
            footerBg: safeHex(c.footerBg, secondary),
            footerText: safeHex(c.footerText, '#F8FAFC'),
          },
          gradients: {
            background: sanitizeGrad(g.background, background, surface),
            hero: sanitizeGrad(g.hero, secondary, primary),
            button: sanitizeGrad(g.button, primary, accent),
            text: sanitizeGrad(g.text, primary, accent),
          },
        };
      });

      res.json({ ok: true, proposals: sanitizedProposals });
    } catch (err) {
      const errObj = (err && typeof err === 'object' ? err : {}) as { status?: number; message?: string };
      const rawMsg = String(errObj.message || '');
      let status = errObj.status || 500;
      if (rawMsg.startsWith('{') && rawMsg.includes('"error"')) {
        try {
          const parsed = JSON.parse(rawMsg) as { error?: { code?: number } };
          if (typeof parsed.error?.code === 'number') status = parsed.error.code;
        } catch {
          // ignore
        }
      }
      const isBusy =
        status === 429 ||
        status === 503 ||
        /UNAVAILABLE|high demand|temporarily|try again later/i.test(rawMsg);
      const errorMsg = isBusy
        ? lang === 'ar'
          ? 'خوادم الذكاء الاصطناعي تشهد ضغطاً مؤقتاً حالياً. يرجى إعادة المحاولة بعد ثوانٍ قليلة.'
          : 'AI servers are experiencing temporary high demand. Please retry shortly.'
        : status === 401 || status === 403
        ? lang === 'ar'
          ? 'تعذر التحقق من مفتاح GEMINI_API_KEY على الخادم.'
          : 'Invalid or unauthorized GEMINI_API_KEY on server.'
        : lang === 'ar'
        ? 'تعذر إكمال تحليل الصورة حالياً. يرجى المحاولة مرة أخرى.'
        : 'Unable to complete image analysis right now. Please retry.';

      res.status(status >= 400 && status < 600 ? status : 500).json({
        ok: false,
        error: errorMsg,
      });
    }
  });

  // --- Autonomous Admin AI Control Agent (Supabase + GitHub + Vercel + Gemini 4) ---
  app.get('/api/admin/agent', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const auth = await verifySupabaseBearerToken(req.headers.authorization);
    if (!auth.ok || !auth.token) {
      res.status(401).json({
        ok: false,
        error: 'غير مصرح. يرجى تسجيل الدخول للوصول إلى الوكيل الذكي المتحكم.',
      });
      return;
    }
    res.json({ ok: true, capabilities: getAgentCapabilitiesStatus() });
  });

  app.post('/api/admin/agent', express.json({ limit: '16mb' }), async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({
        ok: false,
        error: 'تم تجاوز الحد المؤقت للطلبات. يرجى الانتظار قليلاً والمحاولة مجدداً.',
      });
      return;
    }
    const auth = await verifySupabaseBearerToken(req.headers.authorization);
    if (!auth.ok || !auth.token) {
      res.status(401).json({
        ok: false,
        error: 'غير مصرح. يرجى تسجيل الدخول للوصول إلى الوكيل الذكي المتحكم.',
      });
      return;
    }
    const body = (req.body ?? {}) as AgentRunRequest;
    const result = await runAdminControlAgent(body, {
      jwt: auth.token,
      adminEmail: auth.email || '',
    });
    res.status(result.ok ? 200 : result.statusCode || 500).json(result);
  });

  // --- Embedded AI Studio Coach (Live Quality Optimizer & 1-Click Suggestions for Hero & Footer) ---
  app.post(
    '/api/admin/ai-studio-coach',
    express.json({ limit: '512kb' }),
    async (req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-store');
      const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
      if (!checkRateLimit(clientIp)) {
        res.status(429).json({
          ok: false,
          error: 'تم تجاوز الحد المؤقت للطلبات. يرجى الانتظار قليلاً والمحاولة مجدداً.',
        });
        return;
      }
      const auth = await verifySupabaseBearerToken(req.headers.authorization);
      if (!auth.ok) {
        res.status(401).json({
          ok: false,
          error: 'غير مصرح. يرجى تسجيل الدخول لاستخدام محسن الجودة بالذكاء الاصطناعي.',
        });
        return;
      }
      const body = (req.body ?? {}) as StudioCoachRequest;
      const result = await runStudioCoach(body);
      res.status(result.ok ? 200 : result.statusCode || 500).json(result);
    }
  );

  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ ok: false, error: 'API endpoint not found.' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const publicPath = path.resolve(__dirname, 'public');
    if (fs.existsSync(publicPath)) {
      app.use(express.static(publicPath));
    }
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });

    // Redirect legacy /admin paths away from admin portal
    app.get(['/admin', '/admin/*', '/admin.html'], (_req: Request, res: Response) => {
      res.redirect(302, '/');
    });

    // Serve completely separate standalone Admin Portal HTML exclusively on /admintiqnia routes
    app.get(['/admintiqnia', '/admintiqnia/*'], async (req: Request, res: Response, next) => {
      try {
        const adminHtmlPath = path.resolve(__dirname, 'admin.html');
        if (!fs.existsSync(adminHtmlPath)) {
          next();
          return;
        }
        const rawHtml = fs.readFileSync(adminHtmlPath, 'utf8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        res.status(200).setHeader('Content-Type', 'text/html').end(transformed);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');

    // Redirect legacy /admin paths before static serving so admin.html is not directly accessible
    app.get(['/admin', '/admin/*', '/admin.html'], (_req: Request, res: Response) => {
      res.redirect(302, '/');
    });

    app.use(express.static(distPath));

    app.get(['/admintiqnia', '/admintiqnia/*'], (_req: Request, res: Response) => {
      const adminFile = path.join(distPath, 'admin.html');
      const fallbackIndex = path.join(distPath, 'index.html');
      if (fs.existsSync(adminFile)) {
        res.sendFile(adminFile);
      } else if (fs.existsSync(fallbackIndex)) {
        res.sendFile(fallbackIndex);
      } else {
        res.status(404).send('Build not found.');
      }
    });

    app.get('*', (req: Request, res: Response, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
