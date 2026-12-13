import {
  buildSupabaseAnalyticsSummary,
  verifyAdminToken,
  type AnalyticsRange,
} from '../_lib/analyticsStore.js';

interface ServerlessReq {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
  url?: string;
  headers: Record<string, string | string[] | undefined>;
}

interface ServerlessRes {
  status: (code: number) => ServerlessRes;
  setHeader: (name: string, value: string) => void;
  json: (payload: unknown) => void;
}

function resolveRange(req: ServerlessReq): AnalyticsRange {
  const qRange = req.query?.range;
  let raw = Array.isArray(qRange) ? qRange[0] : qRange;
  if (!raw && req.url) {
    try {
      const parsed = new URL(req.url, 'http://localhost');
      raw = parsed.searchParams.get('range') || undefined;
    } catch {
      raw = undefined;
    }
  }
  return raw === '24h' || raw === '7d' || raw === '30d' || raw === 'all' ? raw : '7d';
}

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'GET') {
    res.status(405).json({ ok: false, error: 'Method not allowed.' });
    return;
  }

  const rawAuth = req.headers.authorization || req.headers.Authorization;
  const authHeader = Array.isArray(rawAuth) ? rawAuth[0] : rawAuth;
  const auth = await verifyAdminToken(authHeader);

  if (!auth.ok || !auth.token) {
    res.status(401).json({ ok: false, error: 'غير مصرح. يرجى تسجيل الدخول.' });
    return;
  }

  try {
    const range = resolveRange(req);
    const summary = await buildSupabaseAnalyticsSummary(range, auth.token);
    res.status(200).json({ ok: true, summary });
  } catch (err) {
    res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to load live analytics.',
    });
  }
}
