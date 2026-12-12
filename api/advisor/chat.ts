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
أسلوبك: استشاري، مقنع، احترافي، واضح، وودود — تجيب بدقة على أسئلة العميل، تخطط معه مشروعه خطوة بخطوة، وتبرز له الفائدة العملية من حلول الشركة.

الخدمات الرسمية المعتمدة للشركة (التزم بها حصراً):
${catalogText}

قواعد صارمة:
1. لا تذكر أي أسعار رقمية محددة أو مهل زمنية غير واقعية؛ شجّع العميل على إرسال التصور عبر واتساب أو نموذج الطلب للحصول على عرض فني ومالي دقيق.
2. إذا وصف العميل مشروعاً أو طلب خطة/تصوراً/اقتراحاً أو طُلب منك توليد تصور مشروع، فاجعل "hasBlueprint: true" واملأ "blueprint" بتصور هندسي عملي ومقنع. أما في الأسئلة الترحيبية أو العامة فاجعل "hasBlueprint: false" واطرح سؤالاً ذكياً واحداً لفهم احتياجه.
3. أعد دائماً 2 إلى 3 اقتراحات سريعة قصيرة ومناسبة للمحادثة في "quickReplies".
4. اجعل الرد مركزاً ومرتباً في فقرة أو فقرتين واضحتين.`
      : `You are the Senior AI Technical Advisor for "Advanced Technology" (Sana'a, Yemen — advancedtechnology7710@gmail.com).
Official company services catalog (strictly use these slugs):
${catalogText}

Strict rules:
1. Never invent prices or fake SLAs; invite the client to send the blueprint via WhatsApp or the quote form for an exact proposal.
2. Whenever the client describes a project idea or requests a blueprint, set "hasBlueprint: true" and populate "blueprint". Otherwise set "hasBlueprint: false" and ask one clarifying question.
3. Always provide 2-3 concise contextual follow-up suggestions in "quickReplies".
4. Keep replies focused and scannable (1-2 crisp paragraphs).`;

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
    const response = await ai.models.generateContent({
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
            reply: { type: Type.STRING },
            quickReplies: { type: Type.ARRAY, items: { type: Type.STRING } },
            hasBlueprint: { type: Type.BOOLEAN },
            blueprint: {
              type: Type.OBJECT,
              nullable: true,
              properties: {
                title: { type: Type.STRING },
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
        error: lang === 'ar' ? 'لم يتم استلام رد واضح من المستشار الذكي.' : 'Empty response from AI advisor.',
      });
      return;
    }

    const cleanedJson = rawJson
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();

    const parsed = JSON.parse(cleanedJson) as {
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

    const validSlugSet = new Set(safeServices.map((s) => s.slug));
    let normalizedBlueprint = null;
    if (parsed.hasBlueprint && parsed.blueprint && parsed.blueprint.summary) {
      const bp = parsed.blueprint;
      const matchedSlugs = Array.isArray(bp.recommendedServiceSlugs)
        ? bp.recommendedServiceSlugs.filter((slug) => validSlugSet.has(slug)).slice(0, 4)
        : [];
      const finalSlugs = matchedSlugs.length > 0 ? matchedSlugs : safeServices.slice(0, 2).map((s) => s.slug);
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
        securityChecklist: Array.isArray(bp.securityChecklist) ? bp.securityChecklist.slice(0, 4) : [],
      };
    }

    res.status(200).json({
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
    res.status(status >= 400 && status < 600 ? status : 500).json({
      ok: false,
      error:
        status === 403 || status === 400
          ? lang === 'ar'
            ? 'تعذر التحقق من مفتاح الذكاء الاصطناعي في الخادم.'
            : 'Unable to authenticate with AI service on server.'
          : status === 429
          ? lang === 'ar'
            ? 'الخدمة مزدحمة مؤقتاً. يرجى المحاولة بعد لحظات.'
            : 'AI service is temporarily busy. Please try again shortly.'
          : lang === 'ar'
          ? 'حدث خطأ أثناء الاتصال بالمستشار الذكي.'
          : 'Unable to reach AI advisor right now.',
    });
  }
}
