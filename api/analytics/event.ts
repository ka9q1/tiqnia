import {
  isAdminPath,
  parseJsonBody,
  recordVisitorEvent,
  sanitizeDevice,
  sanitizeLabel,
  sanitizeLang,
  sanitizePath,
  sanitizeSessionId,
  sanitizeTheme,
  VALID_ANALYTICS_TYPES,
  type AnalyticsEventType,
} from '../_lib/analyticsStore.js';

interface ServerlessReq {
  method?: string;
  body?: unknown;
}

interface ServerlessRes {
  status: (code: number) => ServerlessRes;
  setHeader: (name: string, value: string) => void;
  json: (payload: unknown) => void;
}

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed.' });
    return;
  }

  const body = parseJsonBody(req.body);
  const type = body.type as AnalyticsEventType;
  if (!VALID_ANALYTICS_TYPES.has(type)) {
    res.status(400).json({ ok: false, error: 'Unsupported analytics event type.' });
    return;
  }

  const pathStr = sanitizePath(body.path);
  if (isAdminPath(pathStr)) {
    res.status(200).json({ ok: true, ignored: true });
    return;
  }

  const saved = await recordVisitorEvent({
    type,
    path: pathStr,
    label: sanitizeLabel(body.label),
    sessionId: sanitizeSessionId(body.sessionId),
    device: sanitizeDevice(body.device),
    lang: sanitizeLang(body.lang),
    theme: sanitizeTheme(body.theme),
  });

  res.status(200).json({ ok: true, saved });
}
