import {
  isAdminPath,
  parseJsonBody,
  recordVisitorHeartbeat,
  sanitizeDevice,
  sanitizeLang,
  sanitizePath,
  sanitizeSessionId,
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
  const pathStr = sanitizePath(body.path);
  if (isAdminPath(pathStr)) {
    res.status(200).json({ ok: true, ignored: true });
    return;
  }

  await recordVisitorHeartbeat({
    sessionId: sanitizeSessionId(body.sessionId),
    path: pathStr,
    device: sanitizeDevice(body.device),
    lang: sanitizeLang(body.lang),
  });

  res.status(200).json({ ok: true });
}
