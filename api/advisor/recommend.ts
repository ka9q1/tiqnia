import { GoogleGenAI, Type } from '@google/genai';

interface ServerlessReq {
  method?: string;
  body?: unknown;
}

interface ServerlessRes {
  status: (code: number) => ServerlessRes;
  setHeader: (name: string, value: string) => void;
  json: (payload: unknown) => void;
}

interface ServiceSummaryInput {
  slug: string;
  titleAr: string;
  titleEn: string;
  category: string;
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

  const body = parseJsonBody(req.body);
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
      ? `أنت مهندس معماري تقني أول في شركة "تقنية متقدمة | Advanced Technology" (صنعاء، اليمن). حلّل احتياج العميل ورشّح الخدمات المناسبة فقط من الكتالوج المرفق مع خطة تنفيذ عملية في 3 إلى 4 مراحل و3 نقاط أمان.`
      : `You are a Principal Solutions Architect at "Advanced Technology" (Sana'a, Yemen). Select matching services strictly from the catalog and provide a concise 3-4 phase delivery blueprint with 3 security notes.`;

  const promptText = `Client language: ${lang}\nOrganization: ${organizationType || 'Not specified'}\nRequest:\n${rawNeed}\n\nServices:\n${catalogText || '- slug: "web-design" | AR: "تطوير المواقع" | EN: "Web Design & Development"'}`;

  try {
    const response = await ai.models.generateContent({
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
            summary: { type: Type.STRING },
            architectureFocus: { type: Type.STRING },
            recommendedServiceSlugs: { type: Type.ARRAY, items: { type: Type.STRING } },
            recommendedScale: { type: Type.STRING, enum: ['startup', 'sme', 'enterprise'] },
            suggestedTimeline: { type: Type.STRING, enum: ['urgent', 'standard', 'phased'] },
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
            },
            securityChecklist: { type: Type.ARRAY, items: { type: Type.STRING } },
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
    const cleanedJson = rawJson
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();

    const parsed = JSON.parse(cleanedJson) as {
      summary?: string;
      architectureFocus?: string;
      recommendedServiceSlugs?: string[];
      recommendedScale?: string;
      suggestedTimeline?: string;
      phases?: { step: string; title: string; detail: string }[];
      securityChecklist?: string[];
    };

    const validSlugSet = new Set(safeServices.map((s) => s.slug));
    const matchedSlugs = Array.isArray(parsed.recommendedServiceSlugs)
      ? parsed.recommendedServiceSlugs.filter((slug) => validSlugSet.has(slug)).slice(0, 4)
      : [];

    res.status(200).json({
      ok: true,
      recommendation: {
        summary: String(parsed.summary || '').trim(),
        architectureFocus: String(parsed.architectureFocus || '').trim(),
        recommendedServiceSlugs: matchedSlugs.length > 0 ? matchedSlugs : safeServices.slice(0, 2).map((s) => s.slug),
        recommendedScale:
          parsed.recommendedScale === 'startup' ||
          parsed.recommendedScale === 'sme' ||
          parsed.recommendedScale === 'enterprise'
            ? parsed.recommendedScale
            : 'sme',
        suggestedTimeline:
          parsed.suggestedTimeline === 'urgent' ||
          parsed.suggestedTimeline === 'standard' ||
          parsed.suggestedTimeline === 'phased'
            ? parsed.suggestedTimeline
            : 'standard',
        phases: Array.isArray(parsed.phases) ? parsed.phases.slice(0, 4) : [],
        securityChecklist: Array.isArray(parsed.securityChecklist) ? parsed.securityChecklist.slice(0, 4) : [],
      },
    });
  } catch (err) {
    const apiErr = err as { status?: number };
    const status = apiErr.status || 500;
    res.status(status >= 400 && status < 600 ? status : 500).json({
      ok: false,
      error:
        lang === 'ar'
          ? 'تعذر إتمام التحليل حالياً. يمكنك إرسال طلبك مباشرة من النموذج.'
          : 'Unable to complete recommendation right now.',
    });
  }
}
