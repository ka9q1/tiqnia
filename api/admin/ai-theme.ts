import { GoogleGenAI, Type } from '@google/genai';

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

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

function safeHex(val: unknown, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  const t = val.trim();
  if (!HEX_COLOR_RE.test(t)) return fallback;
  if (t.length === 4) {
    return `#${t[1]}${t[1]}${t[2]}${t[2]}${t[3]}${t[3]}`.toUpperCase();
  }
  return t.toUpperCase();
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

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
      error: 'غير مصرح. يرجى تسجيل الدخول لاستخدام مساعد التصميم بالذكاء الاصطناعي.',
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

  const body = parseJsonBody(req.body);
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
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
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
      const g = item.gradients && typeof item.gradients === 'object' ? (item.gradients as Record<string, unknown>) : {};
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

    res.status(200).json({ ok: true, proposals: sanitizedProposals });
  } catch (err) {
    const apiErr = err as { status?: number; message?: string };
    const status = apiErr.status || 500;
    const errorMsg =
      status === 429
        ? lang === 'ar'
          ? 'خدمة Gemini مزدحمة مؤقتاً. يرجى المحاولة بعد لحظات.'
          : 'Gemini service is temporarily busy. Please retry shortly.'
        : status === 401 || status === 403 || status === 400
        ? lang === 'ar'
          ? 'تعذر التحقق من مفتاح GEMINI_API_KEY على الخادم.'
          : 'Invalid or unauthorized GEMINI_API_KEY on server.'
        : lang === 'ar'
        ? `حدث خطأ أثناء تحليل الصورة عبر Gemini: ${apiErr.message || 'خطأ غير متوقع'}`
        : `Gemini analysis error: ${apiErr.message || 'Unexpected error'}`;

    res.status(status >= 400 && status < 600 ? status : 500).json({
      ok: false,
      error: errorMsg,
    });
  }
}
