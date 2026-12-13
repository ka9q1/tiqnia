import { runStudioCoach, type StudioCoachRequest } from '../_lib/studioCoachCore.js';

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

const SERVER_SUPABASE_URL =
  process.env.VITE_SUPABASE_URL?.trim().replace(/\/+$/, '') ||
  'https://ouaiybgwlpnjgrkbqote.supabase.co';
const SERVER_SUPABASE_ANON_KEY =
  process.env.VITE_SUPABASE_ANON_KEY?.trim() ||
  'sb_publishable_Kir34B8PGLFscnLLM5pLNQ_Ojo-0wtm';

async function verifySupabaseAdminToken(authHeader: string | undefined): Promise<{ ok: boolean }> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return { ok: false };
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
    const user = (await verifyRes.json()) as { id?: string };
    return { ok: Boolean(user?.id) };
  } catch {
    return { ok: false };
  }
}

function parseJsonBody(raw: unknown): StudioCoachRequest {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as StudioCoachRequest;
  }
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as StudioCoachRequest;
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

  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed.' });
    return;
  }

  const rawAuth = req.headers.authorization || req.headers.Authorization;
  const authHeader = Array.isArray(rawAuth) ? rawAuth[0] : rawAuth;
  const authCheck = await verifySupabaseAdminToken(authHeader);
  if (!authCheck.ok) {
    res.status(401).json({
      ok: false,
      error: 'غير مصرح. يرجى تسجيل الدخول لاستخدام محسن الجودة بالذكاء الاصطناعي.',
    });
    return;
  }

  const body = parseJsonBody(req.body);
  const result = await runStudioCoach(body);
  res.status(result.ok ? 200 : result.statusCode || 500).json(result);
}
