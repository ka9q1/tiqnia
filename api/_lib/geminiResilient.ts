import type { GoogleGenAI, GenerateContentResponse } from '@google/genai';

export interface ParsedGeminiError {
  status: number;
  code: string;
  message: string;
  isTransient: boolean;
  isAuthError: boolean;
}

export function extractGeminiErrorInfo(err: unknown): ParsedGeminiError {
  const obj = (err && typeof err === 'object' ? err : {}) as {
    status?: number;
    statusCode?: number;
    code?: string | number;
    message?: string;
  };

  let status =
    typeof obj.status === 'number'
      ? obj.status
      : typeof obj.statusCode === 'number'
      ? obj.statusCode
      : 500;
  let code = typeof obj.code === 'string' ? obj.code : '';
  let message = typeof obj.message === 'string' ? obj.message.trim() : String(err || '');

  // @google/genai often embeds raw JSON in err.message: {"error":{"code":503,"message":"...","status":"UNAVAILABLE"}}
  if (message.startsWith('{') && message.includes('"error"')) {
    try {
      const parsed = JSON.parse(message) as {
        error?: { code?: number; message?: string; status?: string };
      };
      if (parsed.error) {
        if (typeof parsed.error.code === 'number') status = parsed.error.code;
        if (typeof parsed.error.status === 'string') code = parsed.error.status;
        if (typeof parsed.error.message === 'string' && parsed.error.message.trim()) {
          message = parsed.error.message.trim();
        }
      }
    } catch {
      // Ignore malformed JSON messages
    }
  }

  const normalized = `${code} ${message}`.toLowerCase();
  const isTransient =
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    code === 'UNAVAILABLE' ||
    code === 'RESOURCE_EXHAUSTED' ||
    /high demand|temporarily|overloaded|try again later|rate limit|quota|timed out|timeout|econnreset|etimedout/i.test(
      normalized
    );

  const isAuthError =
    status === 401 ||
    status === 403 ||
    code === 'PERMISSION_DENIED' ||
    /api[_\s]?key|permission[_\s]?denied|unauthorized|unauthenticated/i.test(normalized);

  return {
    status: status >= 400 && status < 600 ? status : 500,
    code,
    message,
    isTransient,
    isAuthError,
  };
}

export function formatFriendlyGeminiError(err: unknown, lang: 'ar' | 'en', contextPrefix?: string): {
  statusCode: number;
  message: string;
} {
  const info = extractGeminiErrorInfo(err);

  if (info.isAuthError) {
    return {
      statusCode: info.status === 401 || info.status === 403 ? info.status : 403,
      message:
        lang === 'ar'
          ? 'تعذر التحقق من مفتاح الذكاء الاصطناعي GEMINI_API_KEY على الخادم. يرجى مراجعة الإعدادات.'
          : 'Unable to authenticate GEMINI_API_KEY on the server. Please check Settings > Secrets.',
    };
  }

  if (info.isTransient) {
    return {
      statusCode: info.status === 429 ? 429 : 503,
      message:
        lang === 'ar'
          ? 'خوادم الذكاء الاصطناعي تشهد ضغطاً مؤقتاً حالياً. يرجى الضغط على إعادة المحاولة بعد ثوانٍ قليلة.'
          : 'AI servers are experiencing temporary high demand. Please retry in a few seconds.',
    };
  }

  const cleanDetail = info.message.slice(0, 160) || (lang === 'ar' ? 'خطأ غير متوقع' : 'Unexpected error');
  return {
    statusCode: info.status,
    message: contextPrefix ? `${contextPrefix}: ${cleanDetail}` : cleanDetail,
  };
}

export async function generateContentWithFailover(
  ai: GoogleGenAI,
  params: Omit<Parameters<GoogleGenAI['models']['generateContent']>[0], 'model'> & {
    model?: string;
    fallbackModel?: string;
  }
): Promise<{ response: GenerateContentResponse; modelUsed: string }> {
  const primaryModel = params.model || 'gemini-3.5-flash-lite';
  const fallbackModel = params.fallbackModel || 'gemini-3.5-flash-lite';
  const baseRequest = { ...params };
  delete (baseRequest as { fallbackModel?: string }).fallbackModel;

  const sanitizeConfigForModel = (
    modelName: string,
    cfg: Parameters<GoogleGenAI['models']['generateContent']>[0]['config']
  ) => {
    if (!cfg || typeof cfg !== 'object') return cfg;
    if (modelName === 'gemini-3.5-flash-lite') {
      const copy = { ...cfg } as Record<string, unknown>;
      delete copy.thinkingConfig;
      return copy as Parameters<GoogleGenAI['models']['generateContent']>[0]['config'];
    }
    return cfg;
  };

  const modelsToTry =
    primaryModel !== fallbackModel
      ? [primaryModel, fallbackModel, fallbackModel]
      : [primaryModel, primaryModel, primaryModel];

  let lastErr: unknown;
  for (let i = 0; i < modelsToTry.length; i += 1) {
    const modelName = modelsToTry[i];
    try {
      const response = await ai.models.generateContent({
        ...baseRequest,
        model: modelName,
        config: sanitizeConfigForModel(modelName, baseRequest.config),
      });
      return { response, modelUsed: modelName };
    } catch (err) {
      lastErr = err;
      const info = extractGeminiErrorInfo(err);
      if (!info.isTransient || i + 1 >= modelsToTry.length) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 300 * (i + 1)));
    }
  }

  throw lastErr;
}
