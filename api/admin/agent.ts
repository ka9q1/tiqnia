import {
  getAgentCapabilitiesStatus,
  runAdminControlAgent,
  verifySupabaseBearerToken,
  type AgentRunRequest,
} from '../_lib/adminAgentCore.js';

interface ServerlessReq {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface ServerlessRes {
  status: (code: number) => ServerlessRes;
  setHeader: (name: string, value: string) => void;
  json: (payload: unknown) => void;
}

function parseJsonBody(raw: unknown): Record<string, unknown> {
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

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  const rawAuth = req.headers.authorization || req.headers.Authorization;
  const authHeader = Array.isArray(rawAuth) ? rawAuth[0] : rawAuth;
  const auth = await verifySupabaseBearerToken(authHeader);

  if (!auth.ok || !auth.token) {
    res.status(401).json({
      ok: false,
      error: 'غير مصرح. يرجى تسجيل الدخول للوصول إلى الوكيل الذكي المتحكم.',
    });
    return;
  }

  if (req.method === 'GET') {
    res.status(200).json({
      ok: true,
      capabilities: getAgentCapabilitiesStatus(),
    });
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed.' });
    return;
  }

  const body = parseJsonBody(req.body) as unknown as AgentRunRequest;
  const result = await runAdminControlAgent(body, {
    jwt: auth.token,
    adminEmail: auth.email || '',
  });

  res.status(result.ok ? 200 : result.statusCode || 500).json(result);
}
