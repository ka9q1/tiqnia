import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

export type StudioCoachScope = 'hero' | 'footer';
export type StudioCoachGoal = 'improve_quality' | 'mobile_balance' | 'executive_luxury' | 'boost_conversion';

export interface StudioCoachRequest {
  scope?: StudioCoachScope;
  goal?: StudioCoachGoal;
  device?: 'desktop' | 'mobile';
  lang?: 'ar' | 'en';
  currentContent?: Record<string, unknown>;
}

export interface StudioPatch {
  heroMode?: '3d' | 'photo' | 'hybrid';
  heroBackdropOpacity?: number;
  heroBackdropBrightness?: number;
  heroBackdropContrast?: number;
  heroBackdropBlur?: number;
  heroOverlayOpacity?: number;
  heroOverlayColor?: string;
  hero3DOpacity?: number;
  heroTextAlign?: 'center' | 'start';
  heroMobileHeight?: 'full' | 'balanced' | 'compact';
  heroShowEyebrow?: boolean;
  heroShowScrollCue?: boolean;
  heroTitleAr?: string;
  heroTitleEn?: string;
  heroSubtitleAr?: string;
  heroSubtitleEn?: string;
  heroPrimaryCtaAr?: string;
  heroPrimaryCtaEn?: string;
  footerHeroMode?: 'classic' | 'photo' | 'hybrid';
  footerHeroOpacity?: number;
  footerHeroBrightness?: number;
  footerHeroContrast?: number;
  footerHeroBlur?: number;
  footerHeroOverlayOpacity?: number;
  footerHeroOverlayColor?: string;
  footerHeroShowBanner?: boolean;
  footerHeroTitleAr?: string;
  footerHeroTitleEn?: string;
  footerHeroSubtitleAr?: string;
  footerHeroSubtitleEn?: string;
  footerHeroCtaAr?: string;
  footerHeroCtaEn?: string;
}

export interface StudioSuggestionItem {
  id: string;
  title: string;
  detail: string;
  actionLabel: string;
  patch: StudioPatch;
}

export interface StudioCoachResponse {
  ok: boolean;
  statusCode?: number;
  error?: string;
  qualitySummary?: string;
  optimalPatch?: StudioPatch;
  suggestions?: StudioSuggestionItem[];
}

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

function clampNum(val: unknown, min: number, max: number): number | undefined {
  if (typeof val !== 'number' || !Number.isFinite(val)) return undefined;
  return Math.round(Math.max(min, Math.min(max, val)));
}

function safeHex(val: unknown): string | undefined {
  if (typeof val !== 'string') return undefined;
  const t = val.trim();
  if (!HEX_COLOR_RE.test(t)) return undefined;
  if (t.length === 4) {
    return `#${t[1]}${t[1]}${t[2]}${t[2]}${t[3]}${t[3]}`.toUpperCase();
  }
  return t.toUpperCase();
}

function safeStr(val: unknown, maxLen: number): string | undefined {
  if (typeof val !== 'string') return undefined;
  const t = val.trim();
  return t ? t.slice(0, maxLen) : undefined;
}

function sanitizePatch(raw: unknown, scope: StudioCoachScope): StudioPatch {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const obj = raw as Record<string, unknown>;
  const out: StudioPatch = {};

  if (scope === 'hero') {
    if (obj.heroMode === '3d' || obj.heroMode === 'photo' || obj.heroMode === 'hybrid') {
      out.heroMode = obj.heroMode;
    }
    const op = clampNum(obj.heroBackdropOpacity, 15, 100);
    if (op !== undefined) out.heroBackdropOpacity = op;
    const br = clampNum(obj.heroBackdropBrightness, 55, 135);
    if (br !== undefined) out.heroBackdropBrightness = br;
    const co = clampNum(obj.heroBackdropContrast, 85, 135);
    if (co !== undefined) out.heroBackdropContrast = co;
    const bl = clampNum(obj.heroBackdropBlur, 0, 8);
    if (bl !== undefined) out.heroBackdropBlur = bl;
    const ov = clampNum(obj.heroOverlayOpacity, 35, 92);
    if (ov !== undefined) out.heroOverlayOpacity = ov;
    const hex = safeHex(obj.heroOverlayColor);
    if (hex) out.heroOverlayColor = hex;
    const op3d = clampNum(obj.hero3DOpacity, 30, 100);
    if (op3d !== undefined) out.hero3DOpacity = op3d;
    if (obj.heroTextAlign === 'center' || obj.heroTextAlign === 'start') {
      out.heroTextAlign = obj.heroTextAlign;
    }
    if (obj.heroMobileHeight === 'full' || obj.heroMobileHeight === 'balanced' || obj.heroMobileHeight === 'compact') {
      out.heroMobileHeight = obj.heroMobileHeight;
    }
    if (typeof obj.heroShowEyebrow === 'boolean') out.heroShowEyebrow = obj.heroShowEyebrow;
    if (typeof obj.heroShowScrollCue === 'boolean') out.heroShowScrollCue = obj.heroShowScrollCue;

    const tAr = safeStr(obj.heroTitleAr, 140);
    if (tAr) out.heroTitleAr = tAr;
    const tEn = safeStr(obj.heroTitleEn, 140);
    if (tEn) out.heroTitleEn = tEn;
    const sAr = safeStr(obj.heroSubtitleAr, 240);
    if (sAr) out.heroSubtitleAr = sAr;
    const sEn = safeStr(obj.heroSubtitleEn, 240);
    if (sEn) out.heroSubtitleEn = sEn;
    const cAr = safeStr(obj.heroPrimaryCtaAr, 48);
    if (cAr) out.heroPrimaryCtaAr = cAr;
    const cEn = safeStr(obj.heroPrimaryCtaEn, 48);
    if (cEn) out.heroPrimaryCtaEn = cEn;
  } else {
    if (obj.footerHeroMode === 'classic' || obj.footerHeroMode === 'photo' || obj.footerHeroMode === 'hybrid') {
      out.footerHeroMode = obj.footerHeroMode;
    }
    const op = clampNum(obj.footerHeroOpacity, 25, 100);
    if (op !== undefined) out.footerHeroOpacity = op;
    const br = clampNum(obj.footerHeroBrightness, 55, 130);
    if (br !== undefined) out.footerHeroBrightness = br;
    const co = clampNum(obj.footerHeroContrast, 85, 135);
    if (co !== undefined) out.footerHeroContrast = co;
    const bl = clampNum(obj.footerHeroBlur, 0, 8);
    if (bl !== undefined) out.footerHeroBlur = bl;
    const ov = clampNum(obj.footerHeroOverlayOpacity, 45, 94);
    if (ov !== undefined) out.footerHeroOverlayOpacity = ov;
    const hex = safeHex(obj.footerHeroOverlayColor);
    if (hex) out.footerHeroOverlayColor = hex;
    if (typeof obj.footerHeroShowBanner === 'boolean') out.footerHeroShowBanner = obj.footerHeroShowBanner;

    const tAr = safeStr(obj.footerHeroTitleAr, 120);
    if (tAr) out.footerHeroTitleAr = tAr;
    const tEn = safeStr(obj.footerHeroTitleEn, 120);
    if (tEn) out.footerHeroTitleEn = tEn;
    const sAr = safeStr(obj.footerHeroSubtitleAr, 200);
    if (sAr) out.footerHeroSubtitleAr = sAr;
    const sEn = safeStr(obj.footerHeroSubtitleEn, 200);
    if (sEn) out.footerHeroSubtitleEn = sEn;
    const cAr = safeStr(obj.footerHeroCtaAr, 42);
    if (cAr) out.footerHeroCtaAr = cAr;
    const cEn = safeStr(obj.footerHeroCtaEn, 42);
    if (cEn) out.footerHeroCtaEn = cEn;
  }

  return out;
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

export async function runStudioCoach(body: StudioCoachRequest): Promise<StudioCoachResponse> {
  const scope: StudioCoachScope = body.scope === 'footer' ? 'footer' : 'hero';
  const goal: StudioCoachGoal =
    body.goal === 'mobile_balance' ||
    body.goal === 'executive_luxury' ||
    body.goal === 'boost_conversion'
      ? body.goal
      : 'improve_quality';
  const device = body.device === 'mobile' ? 'mobile' : 'desktop';
  const lang = body.lang === 'en' ? 'en' : 'ar';

  const ai = getGeminiClient();
  if (!ai) {
    return {
      ok: false,
      statusCode: 503,
      error:
        lang === 'ar'
          ? 'خدمة الذكاء الاصطناعي غير مفعّلة حالياً على الخادم لعدم ضبط مفتاح GEMINI_API_KEY.'
          : 'Gemini AI service is not configured on the server (missing GEMINI_API_KEY).',
    };
  }

  const rawContent =
    body.currentContent && typeof body.currentContent === 'object' ? body.currentContent : {};

  // Build compact relevant snapshot for fast, razor-sharp reasoning
  const relevantSnapshot =
    scope === 'hero'
      ? {
          heroMode: rawContent.heroMode || '3d',
          heroBackdropOpacity: rawContent.heroBackdropOpacity ?? 100,
          heroBackdropBrightness: rawContent.heroBackdropBrightness ?? 95,
          heroBackdropContrast: rawContent.heroBackdropContrast ?? 105,
          heroBackdropBlur: rawContent.heroBackdropBlur ?? 0,
          heroOverlayOpacity: rawContent.heroOverlayOpacity ?? 62,
          heroOverlayColor: rawContent.heroOverlayColor || '#030B17',
          hero3DOpacity: rawContent.hero3DOpacity ?? 85,
          heroTextAlign: rawContent.heroTextAlign || 'center',
          heroMobileHeight: rawContent.heroMobileHeight || 'balanced',
          heroShowEyebrow: rawContent.heroShowEyebrow !== false,
          heroShowScrollCue: rawContent.heroShowScrollCue !== false,
          heroTitleAr: String(rawContent.heroTitleAr || '').slice(0, 140),
          heroPrimaryCtaAr: String(rawContent.heroPrimaryCtaAr || '').slice(0, 48),
        }
      : {
          footerHeroMode: rawContent.footerHeroMode || 'classic',
          footerHeroOpacity: rawContent.footerHeroOpacity ?? 72,
          footerHeroBrightness: rawContent.footerHeroBrightness ?? 95,
          footerHeroContrast: rawContent.footerHeroContrast ?? 105,
          footerHeroBlur: rawContent.footerHeroBlur ?? 0,
          footerHeroOverlayOpacity: rawContent.footerHeroOverlayOpacity ?? 70,
          footerHeroOverlayColor: rawContent.footerHeroOverlayColor || '#040E1A',
          footerHeroShowBanner: Boolean(rawContent.footerHeroShowBanner),
          footerHeroTitleAr: String(rawContent.footerHeroTitleAr || '').slice(0, 120),
          footerHeroCtaAr: String(rawContent.footerHeroCtaAr || '').slice(0, 42),
        };

  const patchProperties =
    scope === 'hero'
      ? {
          heroMode: { type: Type.STRING, enum: ['3d', 'photo', 'hybrid'] },
          heroBackdropOpacity: { type: Type.INTEGER },
          heroBackdropBrightness: { type: Type.INTEGER },
          heroBackdropContrast: { type: Type.INTEGER },
          heroBackdropBlur: { type: Type.INTEGER },
          heroOverlayOpacity: { type: Type.INTEGER },
          heroOverlayColor: { type: Type.STRING },
          hero3DOpacity: { type: Type.INTEGER },
          heroTextAlign: { type: Type.STRING, enum: ['center', 'start'] },
          heroMobileHeight: { type: Type.STRING, enum: ['full', 'balanced', 'compact'] },
          heroShowEyebrow: { type: Type.BOOLEAN },
          heroShowScrollCue: { type: Type.BOOLEAN },
          heroTitleAr: { type: Type.STRING },
          heroPrimaryCtaAr: { type: Type.STRING },
        }
      : {
          footerHeroMode: { type: Type.STRING, enum: ['classic', 'photo', 'hybrid'] },
          footerHeroOpacity: { type: Type.INTEGER },
          footerHeroBrightness: { type: Type.INTEGER },
          footerHeroContrast: { type: Type.INTEGER },
          footerHeroBlur: { type: Type.INTEGER },
          footerHeroOverlayOpacity: { type: Type.INTEGER },
          footerHeroOverlayColor: { type: Type.STRING },
          footerHeroShowBanner: { type: Type.BOOLEAN },
          footerHeroTitleAr: { type: Type.STRING },
          footerHeroSubtitleAr: { type: Type.STRING },
          footerHeroCtaAr: { type: Type.STRING },
        };

  const goalDescriptionMap: Record<StudioCoachGoal, string> = {
    improve_quality:
      'Auto-enhance visual clarity, text legibility (>=4.5:1 WCAG contrast), lighting balance, and modern executive craft for the currently active mode without breaking brand identity.',
    mobile_balance:
      'Optimize proportions, focal balance, contrast scrim strength, and compact reading comfort specifically for mobile phone screens while keeping desktop refined.',
    executive_luxury:
      'Elevate to an architectural dark-navy luxury aesthetic with rich contrast, subtle obsidian tint, crisp highlights, and balanced visual depth.',
    boost_conversion:
      'Sharpen visual hierarchy and persuasive headline/CTA phrasing so visitors immediately trust the company and click to start a project.',
  };

  const systemInstruction = `You are an embedded Creative Director & Conversion Architect inside the CMS Studio of "Advanced Technology | تقنية متقدمة", an enterprise software, web, e-commerce, networks, surveillance, and AI company.
Your job is to inspect the admin's live ${scope === 'hero' ? 'Main Hero' : 'Footer Hero'} settings and immediately return:
1. "qualitySummary": 1-2 crisp, plain-language sentences in ${lang === 'ar' ? 'natural modern Arabic' : 'concise English'} diagnosing the current setup and what your optimization improves.
2. "optimalPatch": An immediately applicable parameter patch that improves visual quality, contrast, and polish for the goal "${goal}" (${goalDescriptionMap[goal]}). Keep overlay colors in deep dark navy/obsidian/slate hexes (#030B17, #040E1A, #071933, #020617, #0B1220) so white text always reads clearly. Only change copy fields if goal is "boost_conversion" or if copy is empty.
3. "suggestions": EXACTLY 3 distinct, practical, 1-click development suggestions tailored to this exact ${scope === 'hero' ? 'Hero' : 'Footer'} state. Each suggestion MUST include:
   - "title": short crisp label (3-6 words in ${lang === 'ar' ? 'Arabic' : 'English'})
   - "detail": 1 clear sentence explaining the concrete UX/visual benefit
   - "actionLabel": short button text (2-4 words, e.g. "${lang === 'ar' ? 'تطبيق التوازن' : 'Apply Balance'}")
   - "patch": concrete parameter changes that execute that suggestion in one click.

Keep tone calm, executive, direct, and easy for a non-designer business owner to understand. No jargon, no markdown, no fluff.`;

  const userPrompt = `Scope: ${scope}. Active preview device: ${device}. Goal: ${goal}.
Current live settings JSON:
${JSON.stringify(relevantSnapshot)}

Return optimalPatch and 3 one-click suggestions.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: userPrompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            qualitySummary: { type: Type.STRING },
            optimalPatch: {
              type: Type.OBJECT,
              properties: patchProperties,
            },
            suggestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  detail: { type: Type.STRING },
                  actionLabel: { type: Type.STRING },
                  patch: {
                    type: Type.OBJECT,
                    properties: patchProperties,
                  },
                },
                required: ['title', 'detail', 'actionLabel', 'patch'],
              },
            },
          },
          required: ['qualitySummary', 'optimalPatch', 'suggestions'],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      return {
        ok: false,
        statusCode: 502,
        error:
          lang === 'ar'
            ? 'لم تصل استجابة من الذكاء الاصطناعي. يرجى المحاولة مرة أخرى.'
            : 'Empty response from Gemini AI. Please retry.',
      };
    }

    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();

    const parsed = JSON.parse(cleaned) as {
      qualitySummary?: string;
      optimalPatch?: Record<string, unknown>;
      suggestions?: Array<Record<string, unknown>>;
    };

    const optimalPatch = sanitizePatch(parsed.optimalPatch, scope);
    const rawSuggestions = Array.isArray(parsed.suggestions) ? parsed.suggestions.slice(0, 3) : [];
    const suggestions: StudioSuggestionItem[] = rawSuggestions.map((s, idx) => ({
      id: `ai-sug-${idx + 1}`,
      title: safeStr(s.title, 70) || (lang === 'ar' ? `تحسين مقترح ${idx + 1}` : `Suggestion ${idx + 1}`),
      detail: safeStr(s.detail, 220) || '',
      actionLabel: safeStr(s.actionLabel, 36) || (lang === 'ar' ? 'تطبيق التحسين' : 'Apply'),
      patch: sanitizePatch(s.patch, scope),
    }));

    return {
      ok: true,
      qualitySummary:
        safeStr(parsed.qualitySummary, 320) ||
        (lang === 'ar'
          ? 'تم تحليل الإعدادات الحالية وتجهيز تحسينات التباين والوضوح.'
          : 'Analyzed current studio settings and prepared visual quality enhancements.'),
      optimalPatch,
      suggestions,
    };
  } catch (err) {
    const apiErr = err as { status?: number; message?: string };
    const status = apiErr.status || 500;
    const errorMsg =
      status === 429
        ? lang === 'ar'
          ? 'خدمة الذكاء الاصطناعي مزدحمة مؤقتاً. حاول بعد لحظات.'
          : 'Gemini AI is temporarily busy. Please retry shortly.'
        : status === 401 || status === 403 || status === 400
        ? lang === 'ar'
          ? 'تعذر التحقق من مفتاح GEMINI_API_KEY على الخادم.'
          : 'Unable to verify GEMINI_API_KEY on server.'
        : lang === 'ar'
        ? `تعذر إكمال التحسين الذكي: ${apiErr.message || 'خطأ غير متوقع'}`
        : `AI Studio Coach error: ${apiErr.message || 'Unexpected error'}`;

    return {
      ok: false,
      statusCode: status >= 400 && status < 600 ? status : 500,
      error: errorMsg,
    };
  }
}
