import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  Cloud,
  Database,
  FileText,
  GitBranch,
  Image as ImageIcon,
  Loader2,
  Paperclip,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { broadcastSupabaseCmsChange, uploadMediaFile } from '../../lib/cmsRepository';
import { getSupabaseAccessToken } from '../../lib/supabaseClient';
import type { AdminRole } from '../../types/cms';

interface AgentActionLog {
  tool: string;
  status: 'ok' | 'error';
  summary: string;
}

interface PendingAttachment {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  publicUrl?: string;
  dataUrl?: string;
  textContent?: string;
  uploading?: boolean;
}

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  attachments?: Array<{ name: string; mimeType: string; publicUrl?: string }>;
  actions?: AgentActionLog[];
  mutatedCms?: boolean;
  isError?: boolean;
}

interface CapabilitiesStatus {
  model: string;
  geminiConfigured: boolean;
  supabaseConfigured: boolean;
  githubConfigured: boolean;
  githubRepo: string;
  githubBranch: string;
  vercelConfigured: boolean;
}

interface AdminAiAgentProps {
  actor: { email: string; role: AdminRole };
  notify: (msg: string, isError?: boolean) => void;
  refreshPrivate: () => Promise<void>;
}

const IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif', 'image/avif']);
const TEXT_EXT_RE = /\.(txt|md|json|csv|css|html|xml|svg|ts|tsx|js|jsx|yml|yaml)$/i;

async function compressImageForVision(file: File): Promise<string> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.readAsDataURL(file);
  });

  if (file.type === 'image/gif') return rawUrl;

  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1024;
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const outMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      const compressed = canvas.toDataURL(outMime, 0.84);
      // Fallback to JPEG if PNG dataUrl exceeds 2.5MB for fast Vercel serverless transport
      if (outMime === 'image/png' && compressed.length > 2_500_000) {
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      } else {
        resolve(compressed);
      }
    };
    img.onerror = () => resolve(rawUrl);
    img.src = rawUrl;
  });
}

export const AdminAiAgent: React.FC<AdminAiAgentProps> = ({ actor, notify, refreshPrivate }) => {
  const { lang, refreshCms } = useApp();
  const isAr = lang === 'ar';

  const [capabilities, setCapabilities] = useState<CapabilitiesStatus | null>(null);
  const [capsLoading, setCapsLoading] = useState(true);
  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      id: 'welcome',
      role: 'assistant',
      timestamp: new Date().toISOString(),
      text: isAr
        ? 'أهلاً بك! أنا الوكيل الذكي المتحكم بموقعك (Gemini 4). يمكنك إعطائي أوامر مباشرة لتغيير التصميم والألوان والتدرجات، تعديل نصوص وصور الصفحات، إدارة الخدمات والمشاريع وSEO، رفع صور وتطبيقها فوراً على الموقع، أو تعديل ملفات التصميم ورفعها إلى GitHub والتحقق من نشر Vercel.'
        : 'Welcome! I am your autonomous Website Control Agent (Gemini 4). Give me direct commands to redesign colors & gradients, update page copy or images, manage services/projects/SEO, upload assets directly into live slots, or commit code changes to GitHub and check Vercel deployments.',
    },
  ]);

  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<PendingAttachment[]>([]);
  const [sending, setSending] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const fetchCapabilities = useCallback(async () => {
    setCapsLoading(true);
    try {
      const token = await getSupabaseAccessToken();
      if (!token) {
        setCapsLoading(false);
        return;
      }
      const res = await fetch('/api/admin/agent', {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as { ok?: boolean; capabilities?: CapabilitiesStatus };
      if (res.ok && data.ok && data.capabilities) {
        setCapabilities(data.capabilities);
      }
    } catch {
      // Ignore transient network errors
    } finally {
      setCapsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchCapabilities();
  }, [fetchCapabilities]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files || []);
    e.target.value = '';
    if (fileList.length === 0) return;

    const remainingSlots = Math.max(0, 4 - attachments.length);
    const chosen = fileList.slice(0, remainingSlots);

    for (const file of chosen) {
      if (file.size > 10 * 1024 * 1024) {
        notify(
          isAr ? `الملف ${file.name} أكبر من الحد الأقصى (10 ميجابايت).` : `File ${file.name} exceeds 10 MB limit.`,
          true
        );
        continue;
      }

      const id = crypto.randomUUID();
      const mime = (file.type || '').toLowerCase();
      const isImage = IMAGE_MIMES.has(mime) || /\.(png|jpe?g|webp|gif|avif)$/i.test(file.name);
      const isPdf = mime === 'application/pdf' || /\.pdf$/i.test(file.name);
      const isText = mime.startsWith('text/') || mime === 'application/json' || TEXT_EXT_RE.test(file.name);

      if (!isImage && !isPdf && !isText) {
        notify(
          isAr
            ? `صيغة الملف ${file.name} غير مدعومة (يدعم الصور وPDF والملفات النصية/البرمجية).`
            : `Unsupported file type for ${file.name}.`,
          true
        );
        continue;
      }

      setAttachments((prev) => [
        ...prev,
        {
          id,
          name: file.name,
          mimeType: mime || (isImage ? 'image/jpeg' : isPdf ? 'application/pdf' : 'text/plain'),
          sizeBytes: file.size,
          uploading: true,
        },
      ]);

      try {
        if (isImage) {
          const [uploadRes, visionDataUrl] = await Promise.all([
            uploadMediaFile(file, 'agent', 'Uploaded via Admin AI Control Agent', actor),
            compressImageForVision(file),
          ]);
          const publicUrl = uploadRes.ok ? uploadRes.asset?.url : undefined;
          if (!uploadRes.ok) {
            notify(uploadRes.error || (isAr ? 'تم إرفاق الصورة للتحليل فقط.' : 'Image attached for vision.'), true);
          }
          setAttachments((prev) =>
            prev.map((a) =>
              a.id === id
                ? {
                    ...a,
                    publicUrl,
                    dataUrl: visionDataUrl,
                    uploading: false,
                  }
                : a
            )
          );
        } else if (isPdf) {
          if (file.size > 4 * 1024 * 1024) {
            setAttachments((prev) => prev.filter((a) => a.id !== id));
            notify(isAr ? 'ملف PDF يجب ألا يتجاوز 4 ميجابايت.' : 'PDF must be under 4 MB.', true);
            continue;
          }
          const pdfDataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.onerror = () => reject(new Error('Failed to read PDF'));
            reader.readAsDataURL(file);
          });
          setAttachments((prev) =>
            prev.map((a) => (a.id === id ? { ...a, dataUrl: pdfDataUrl, uploading: false } : a))
          );
        } else {
          const textContent = await file.text();
          setAttachments((prev) =>
            prev.map((a) =>
              a.id === id
                ? { ...a, textContent: textContent.slice(0, 12000), uploading: false }
                : a
            )
          );
        }
      } catch {
        setAttachments((prev) => prev.filter((a) => a.id !== id));
        notify(isAr ? `تعذر معالجة الملف ${file.name}.` : `Failed to process ${file.name}.`, true);
      }
    }
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const sendMessage = async (overrideText?: string) => {
    const trimmed = (overrideText ?? input).trim();
    if ((!trimmed && attachments.length === 0) || sending) return;
    if (attachments.some((a) => a.uploading)) {
      notify(isAr ? 'انتظر اكتمال رفع المرفقات أولاً.' : 'Wait for file upload to finish.', true);
      return;
    }

    const token = await getSupabaseAccessToken();
    if (!token) {
      notify(isAr ? 'يرجى إعادة تسجيل الدخول لتفعيل جلسة Supabase.' : 'Please sign in again.', true);
      return;
    }

    const currentAttachments = [...attachments];
    const userMessageText =
      trimmed ||
      (isAr
        ? 'قمت برفع هذه الملفات/الصور، قم بتحليلها واقتراح أو تطبيق الأنسب للموقع.'
        : 'I uploaded these files/images. Please analyze and apply them appropriately.');

    const userTurn: ChatTurn = {
      id: crypto.randomUUID(),
      role: 'user',
      text: userMessageText,
      timestamp: new Date().toISOString(),
      attachments: currentAttachments.map((a) => ({
        name: a.name,
        mimeType: a.mimeType,
        publicUrl: a.publicUrl,
      })),
    };

    const nextHistory = [...messages, userTurn];
    setMessages(nextHistory);
    setInput('');
    setAttachments([]);
    setSending(true);

    try {
      const historyPayload = nextHistory
        .filter((m) => m.id !== 'welcome')
        .slice(-12)
        .map((m) => ({
          role: m.role,
          text: m.text,
          attachments: m.attachments,
        }));

      const res = await fetch('/api/admin/agent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          lang,
          messages: historyPayload,
          attachments: currentAttachments.map((a) => ({
            name: a.name,
            mimeType: a.mimeType,
            publicUrl: a.publicUrl,
            dataUrl: a.dataUrl,
            textContent: a.textContent,
          })),
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        reply?: string;
        actions?: AgentActionLog[];
        mutatedCms?: boolean;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: 'assistant',
            text: data.error || (isAr ? 'تعذر تنفيذ الأمر حالياً.' : 'Failed to execute command.'),
            timestamp: new Date().toISOString(),
            actions: data.actions,
            isError: true,
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          text: data.reply || (isAr ? 'تم التنفيذ بنجاح.' : 'Done.'),
          timestamp: new Date().toISOString(),
          actions: data.actions || [],
          mutatedCms: Boolean(data.mutatedCms),
        },
      ]);

      if (data.mutatedCms) {
        broadcastSupabaseCmsChange('ai_agent');
        await Promise.all([refreshCms(), refreshPrivate()]);
        notify(
          isAr
            ? 'نفّذ الوكيل التعديلات وتمت مزامنتها لحظياً مع الموقع!'
            : 'Agent changes applied & synced live to the website!'
        );
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          text: isAr
            ? 'حدث خطأ في الاتصال بالخادم أثناء تنفيذ الأمر.'
            : 'Network error communicating with agent server.',
          timestamp: new Date().toISOString(),
          isError: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const quickCommands = isAr
    ? [
        'اعرض ملخص حالة الموقع والخدمات والمشاريع الحالية من قاعدة البيانات',
        'غيّر ألوان الموقع إلى تصميم فخم داكن بتدرجات كحلي وذهبي وتباين قراءة ممتاز',
        'تحقق من آخر عمليات النشر وحالة الموقع على Vercel',
        'استعد الألوان والتدرجات الأصلية للموقع',
      ]
    : [
        'Inspect current live site settings, services, and projects from Supabase',
        'Redesign the site theme to a luxury dark navy & cyan palette with WCAG contrast',
        'Check latest Vercel deployment status',
        'Restore the original default website theme',
      ];

  const handleClearChat = () => {
    setMessages((prev) => [prev[0]]);
    setAttachments([]);
  };

  return (
    <div className="space-y-4">
      {/* Header & Real-Time Integration Status Strip */}
      <div className="rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#1D72E8] to-[#0EA5E9] text-white shadow-sm">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0F172A] dark:text-white flex items-center gap-2">
                <span>{isAr ? 'الوكيل الذكي المتحكم بالموقع' : 'Autonomous AI Website Agent'}</span>
                <span className="rounded-md bg-[#1D72E8]/10 dark:bg-[#38BDF8]/15 px-2 py-0.5 text-[11px] font-mono-tabular font-semibold text-[#1D72E8] dark:text-[#38BDF8]">
                  {capabilities?.model || 'gemini-4-hydrogen'}
                </span>
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {isAr
                  ? 'أعطِ أوامر مباشرة لتعديل التصميم والألوان والصور والمحتوى وقاعدة البيانات، أو ارفع صوراً وملفات ليطبّقها الوكيل فعلياً.'
                  : 'Issue direct commands to redesign themes, update copy/images, manage Supabase data, or commit changes via GitHub & Vercel.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void fetchCapabilities()}
              disabled={capsLoading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-white/10 bg-[#F8FAFC] dark:bg-[#141D2E] px-3 py-1.5 text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] hover:border-[#1D72E8] cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${capsLoading ? 'animate-spin' : ''}`} />
              <span>{isAr ? 'فحص الربط' : 'Refresh'}</span>
            </button>
            <button
              type="button"
              onClick={handleClearChat}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-white/10 bg-white dark:bg-[#141D2E] px-3 py-1.5 text-xs font-semibold text-[#64748B] dark:text-[#94A3B8] hover:text-red-600 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{isAr ? 'محادثة جديدة' : 'New Chat'}</span>
            </button>
          </div>
        </div>

        {/* Live Integrations Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#111A2B] px-3 py-2.5 flex items-center gap-2.5">
            <Sparkles
              className={`h-4 w-4 shrink-0 ${
                capabilities?.geminiConfigured ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'
              }`}
            />
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-[#0F172A] dark:text-white truncate">Gemini 4 AI</p>
              <p className="text-[10px] text-[#64748B] dark:text-[#94A3B8] truncate">
                {capabilities?.geminiConfigured
                  ? isAr
                    ? 'متصل ونشط'
                    : 'Connected'
                  : isAr
                  ? 'يحتاج GEMINI_API_KEY'
                  : 'Needs GEMINI_API_KEY'}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#111A2B] px-3 py-2.5 flex items-center gap-2.5">
            <Database className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-[#0F172A] dark:text-white truncate">Supabase DB & Storage</p>
              <p className="text-[10px] text-[#64748B] dark:text-[#94A3B8] truncate">
                {isAr ? 'تحكم لحظي كامل' : 'Live Full Control'}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#111A2B] px-3 py-2.5 flex items-center gap-2.5">
            <GitBranch
              className={`h-4 w-4 shrink-0 ${
                capabilities?.githubConfigured ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'
              }`}
            />
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-[#0F172A] dark:text-white truncate">
                GitHub ({capabilities?.githubRepo || 'ka9q1/tiqnia'})
              </p>
              <p className="text-[10px] text-[#64748B] dark:text-[#94A3B8] truncate">
                {capabilities?.githubConfigured
                  ? isAr
                    ? 'متصل — تعديل ورفع مباشر'
                    : 'Connected — Direct Commits'
                  : isAr
                  ? 'أضف GITHUB_TOKEN في Vercel'
                  : 'Add GITHUB_TOKEN in Vercel'}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#111A2B] px-3 py-2.5 flex items-center gap-2.5">
            <Cloud
              className={`h-4 w-4 shrink-0 ${
                capabilities?.vercelConfigured ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'
              }`}
            />
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-[#0F172A] dark:text-white truncate">Vercel Deployments</p>
              <p className="text-[10px] text-[#64748B] dark:text-[#94A3B8] truncate">
                {capabilities?.vercelConfigured
                  ? isAr
                    ? 'متصل — مراقبة ونشر'
                    : 'Connected — Status & Deploy'
                  : isAr
                  ? 'أضف VERCEL_TOKEN في Vercel'
                  : 'Add VERCEL_TOKEN in Vercel'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Chat Container */}
      <div className="rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] flex flex-col h-[620px] overflow-hidden">
        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed space-y-2.5 ${
                    isUser
                      ? 'bg-[#0F172A] dark:bg-[#1D72E8] text-white'
                      : msg.isError
                      ? 'border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 text-red-900 dark:text-red-200'
                      : 'border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#141D2E] text-[#0F172A] dark:text-[#F8FAFC]'
                  }`}
                >
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {msg.attachments.map((att, idx) => (
                        <div
                          key={`${att.name}-${idx}`}
                          className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-black/15 px-2.5 py-1.5 text-xs"
                        >
                          {att.publicUrl && att.mimeType.startsWith('image/') ? (
                            <img
                              src={att.publicUrl}
                              alt={att.name}
                              className="h-8 w-8 rounded object-cover border border-white/20"
                            />
                          ) : att.mimeType.startsWith('image/') ? (
                            <ImageIcon className="h-3.5 w-3.5" />
                          ) : (
                            <FileText className="h-3.5 w-3.5" />
                          )}
                          <span className="max-w-[160px] truncate">{att.name}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="whitespace-pre-wrap break-words">{msg.text}</div>

                  {msg.actions && msg.actions.length > 0 && (
                    <div className="pt-2 border-t border-[#E2E8F0] dark:border-white/[0.08] space-y-1.5">
                      <p className="text-[11px] font-bold text-[#475569] dark:text-[#94A3B8]">
                        {isAr ? 'العمليات المنفّذة فعلياً:' : 'Executed Actions:'}
                      </p>
                      <div className="space-y-1">
                        {msg.actions.map((act, idx) => (
                          <div
                            key={`${act.tool}-${idx}`}
                            className="flex items-start gap-1.5 text-[11px] rounded-lg bg-white/80 dark:bg-[#0B1220] px-2.5 py-1.5 border border-[#E2E8F0] dark:border-white/[0.06]"
                          >
                            {act.status === 'ok' ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                            ) : (
                              <AlertCircle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                            )}
                            <span className="text-[#334155] dark:text-[#CBD5E1]">{act.summary}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {sending && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2.5 rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#141D2E] px-4 py-3 text-xs font-medium text-[#475569] dark:text-[#CBD5E1]">
                <Loader2 className="h-4 w-4 animate-spin text-[#1D72E8] dark:text-[#38BDF8]" />
                <span>
                  {isAr
                    ? 'الوكيل الذكي يحلل الأمر وينفّذ التعديلات مباشرة...'
                    : 'AI Agent is analyzing and executing live changes...'}
                </span>
              </div>
            </div>
          )}
          <div ref={scrollEndRef} />
        </div>

        {/* Quick Command Suggestions */}
        <div className="border-t border-[#E2E8F0] dark:border-white/[0.06] bg-[#F8FAFC] dark:bg-[#0B1220] px-4 py-2.5 flex items-center gap-2 overflow-x-auto">
          {quickCommands.map((cmd, idx) => (
            <button
              key={idx}
              type="button"
              disabled={sending}
              onClick={() => void sendMessage(cmd)}
              className="shrink-0 rounded-lg border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#141D2E] px-3 py-1.5 text-[11px] font-medium text-[#334155] dark:text-[#CBD5E1] hover:border-[#1D72E8] dark:hover:border-[#38BDF8] transition-colors cursor-pointer disabled:opacity-50"
            >
              {cmd}
            </button>
          ))}
        </div>

        {/* Pending Attachments Preview */}
        {attachments.length > 0 && (
          <div className="border-t border-[#E2E8F0] dark:border-white/[0.06] bg-white dark:bg-[#0E1523] px-4 py-2.5 flex flex-wrap gap-2">
            {attachments.map((att) => (
              <div
                key={att.id}
                className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] dark:border-white/10 bg-[#F8FAFC] dark:bg-[#141D2E] px-2.5 py-1.5 text-xs text-[#0F172A] dark:text-[#F8FAFC]"
              >
                {att.uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1D72E8]" />
                ) : att.publicUrl && att.mimeType.startsWith('image/') ? (
                  <img src={att.publicUrl} alt={att.name} className="h-6 w-6 rounded object-cover" />
                ) : (
                  <FileText className="h-3.5 w-3.5 text-[#1D72E8]" />
                )}
                <span className="max-w-[150px] truncate">{att.name}</span>
                {att.publicUrl && (
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                    {isAr ? 'مرفوع' : 'Uploaded'}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => removeAttachment(att.id)}
                  className="text-[#64748B] hover:text-red-600 cursor-pointer"
                  aria-label="Remove attachment"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage();
          }}
          className="border-t border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-3 sm:p-4 flex items-end gap-2.5"
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp,image/gif,image/avif,.pdf,.txt,.md,.json,.csv,.css,.html,.ts,.tsx,.js"
            onChange={(e) => void handleFilesSelected(e)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={sending || attachments.length >= 4}
            title={isAr ? 'إرفاق صور أو ملفات' : 'Attach images or files'}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E2E8F0] dark:border-white/10 bg-[#F8FAFC] dark:bg-[#141D2E] text-[#475569] dark:text-[#CBD5E1] hover:border-[#1D72E8] hover:text-[#1D72E8] cursor-pointer disabled:opacity-50"
          >
            <Paperclip className="h-4 w-4" />
          </button>

          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void sendMessage();
              }
            }}
            placeholder={
              isAr
                ? 'اكتب أمرك للوكيل هنا (مثال: غيّر تصميم الموقع إلى ألوان كحلي وذهبي، أو ارفع صورة واجعلها خلفية الهيرو)...'
                : 'Type your command (e.g. redesign site colors, upload an image as hero backdrop, update copy, or commit to GitHub)...'
            }
            className="flex-1 resize-none rounded-xl border border-[#E2E8F0] dark:border-white/10 bg-[#F8FAFC] dark:bg-[#141D2E] px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-white placeholder:text-[#64748B] focus:border-[#1D72E8] focus:bg-white dark:focus:bg-[#0B1220] focus:outline-none min-h-[44px] max-h-32"
          />

          <button
            type="submit"
            disabled={sending || (!input.trim() && attachments.length === 0)}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#1D72E8] px-4 text-sm font-semibold text-white hover:bg-[#155CC0] disabled:opacity-50 cursor-pointer"
          >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            <span className="hidden sm:inline">{isAr ? 'تنفيذ' : 'Execute'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
