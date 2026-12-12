import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Layers,
  Loader2,
  MessageCircle,
  RotateCcw,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { buildWhatsAppChatUrl } from '../../lib/whatsapp';
import { trackAnalyticsEvent } from '../../lib/analyticsClient';
import type { AdvisorRecommendation } from '../../types/cms';

interface ChatBlueprint extends AdvisorRecommendation {
  title?: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  blueprint?: ChatBlueprint | null;
  quickReplies?: string[];
}

/**
 * Custom crisp AI neural-star emblem unmistakably communicating
 * an AI Assistant powered by Gemini without generic compass icons.
 */
const AiAssistantEmblem: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M12 2.5C12.7 7.1 14.9 9.3 19.5 10C14.9 10.7 12.7 12.9 12 17.5C11.3 12.9 9.1 10.7 4.5 10C9.1 9.3 11.3 7.1 12 2.5Z"
      fill="currentColor"
    />
    <path
      d="M18.6 15.2C18.9 17.1 19.8 18 21.7 18.3C19.8 18.6 18.9 19.5 18.6 21.4C18.3 19.5 17.4 18.6 15.5 18.3C17.4 18 18.3 17.1 18.6 15.2Z"
      fill="#7DD3FC"
    />
    <circle cx="5.5" cy="17.5" r="1.4" fill="#93C5FD" />
  </svg>
);

export const FloatingAdvisorWidget: React.FC = () => {
  const {
    lang,
    navigate,
    settings,
    services,
    setAdvisorRecommendation,
    setQuotePrefill,
    advisorOpen,
    setAdvisorOpen,
    pendingAdvisorPrompt,
    consumePendingAdvisorPrompt,
  } = useApp();

  const isRtl = lang === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const publishedServices = useMemo(() => services.filter((s) => s.isPublished), [services]);

  const greetingMessage = useMemo<ChatMessage>(
    () => ({
      id: 'welcome',
      role: 'model',
      text: isRtl
        ? `أهلاً بك في ${settings.companyNameAr}! أنا مساعد الذكاء الاصطناعي والمستشار التقني الخاص بك. أخبرني عن مشروعك أو فكرتك، وسأخطط معك خطوة بخطوة وأجهّز لك تصوراً هندسياً متكاملاً جاهزاً للتنفيذ.`
        : `Welcome to ${settings.companyNameEn}! I am your AI Technical Advisor. Tell me about your project or goal, and I will help you plan the architecture, pick the ideal services, and craft an actionable engineering blueprint.`,
      quickReplies: isRtl
        ? [
            'أريد تصميم موقع إلكتروني احترافي لشركتي',
            'أريد متجر إلكتروني يستقبل الطلبات 24/7',
            'أحتاج نظام إداري أو شبكات وكاميرات مراقبة',
          ]
        : [
            'I need a professional corporate website',
            'Build a 24/7 e-commerce online store',
            'Management system or network & surveillance',
          ],
    }),
    [isRtl, settings.companyNameAr, settings.companyNameEn]
  );

  const [messages, setMessages] = useState<ChatMessage[]>([greetingMessage]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const messagesRef = useRef<ChatMessage[]>(messages);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    setMessages((prev) => (prev.length === 1 && prev[0].id === 'welcome' ? [greetingMessage] : prev));
  }, [greetingMessage]);

  useEffect(() => {
    if (advisorOpen) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      window.setTimeout(() => inputRef.current?.focus(), 160);
    }
  }, [advisorOpen, messages, loading]);

  useEffect(() => {
    if (!advisorOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAdvisorOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [advisorOpen, setAdvisorOpen]);

  const sendMessage = useCallback(
    async (rawText: string, requestBlueprint = false) => {
      const trimmed = rawText.trim();
      if (!trimmed || loading) return;

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: trimmed,
      };

      const historyForApi = [...messagesRef.current, userMsg]
        .filter((m) => m.id !== 'welcome')
        .slice(-12)
        .map((m) => ({ role: m.role, text: m.text }));

      setMessages((prev) => [...prev, userMsg]);
      setInput('');
      setError(null);
      setLoading(true);

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 28000);

      try {
        const res = await fetch('/api/advisor/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            lang,
            requestBlueprint,
            messages: historyForApi,
            services: publishedServices.map((s) => ({
              slug: s.slug,
              titleAr: s.titleAr,
              titleEn: s.titleEn,
              category: s.category,
            })),
          }),
        });

        const raw = await res.text();
        let payload: {
          ok?: boolean;
          error?: string;
          reply?: string;
          quickReplies?: string[];
          blueprint?: ChatBlueprint | null;
        } = {};
        try {
          payload = raw ? (JSON.parse(raw) as typeof payload) : {};
        } catch {
          payload = {};
        }

        if (!res.ok || !payload.ok || !payload.reply) {
          setError(
            payload.error ||
              (isRtl
                ? 'تعذر استلام الرد من المستشار الذكي حالياً. يمكنك المحاولة مجدداً أو التواصل عبر واتساب.'
                : 'Unable to reach the AI Advisor right now. Please retry or contact us via WhatsApp.')
          );
          return;
        }

        const aiMsg: ChatMessage = {
          id: `m-${Date.now()}`,
          role: 'model',
          text: payload.reply,
          blueprint: payload.blueprint || null,
          quickReplies: payload.quickReplies || [],
        };

        setMessages((prev) => [...prev, aiMsg]);

        if (payload.blueprint) {
          setAdvisorRecommendation({
            ...payload.blueprint,
            sourceNeed: trimmed,
          });
        }
      } catch (err) {
        const isTimeout = err instanceof DOMException && err.name === 'AbortError';
        setError(
          isTimeout
            ? isRtl
              ? 'استغرق الرد وقتاً أطول من المعتاد. يرجى المحاولة مرة أخرى.'
              : 'The request timed out. Please try again.'
            : isRtl
            ? 'تعذر الاتصال بخدمة المستشار الذكي حالياً.'
            : 'Network error connecting to the AI Advisor.'
        );
      } finally {
        window.clearTimeout(timeoutId);
        setLoading(false);
      }
    },
    [isRtl, lang, loading, publishedServices, setAdvisorRecommendation]
  );

  useEffect(() => {
    if (advisorOpen && pendingAdvisorPrompt && !loading) {
      const prompt = pendingAdvisorPrompt;
      consumePendingAdvisorPrompt();
      void sendMessage(prompt);
    }
  }, [advisorOpen, pendingAdvisorPrompt, loading, consumePendingAdvisorPrompt, sendMessage]);

  const handleReset = () => {
    setMessages([greetingMessage]);
    setError(null);
    setInput('');
  };

  const formatBlueprintSummary = (bp: ChatBlueprint) => {
    const matchedTitles = bp.recommendedServiceSlugs
      .map((slug) => {
        const match = publishedServices.find((s) => s.slug === slug);
        return match ? (isRtl ? match.titleAr : match.titleEn) : slug;
      })
      .join(' · ');

    const phaseLines = bp.phases.map((p) => `${p.step}. ${p.title}`).join(' | ');

    return isRtl
      ? `السلام عليكم فريق ${settings.companyNameAr}،\nقمت بإعداد هذا التصور مع المستشار التقني الذكي (AI) وأرغب ببدء التنفيذ:\n• المشروع: ${bp.title || bp.summary}\n• الخدمات المقترحة: ${matchedTitles}\n• التركيز المعماري: ${bp.architectureFocus}\n• مراحل التنفيذ: ${phaseLines}`
      : `Hello ${settings.companyNameEn} team,\nI prepared this project blueprint with your AI Technical Advisor and would like to get started:\n• Project: ${bp.title || bp.summary}\n• Recommended Services: ${matchedTitles}\n• Architecture: ${bp.architectureFocus}\n• Phases: ${phaseLines}`;
  };

  const handleApplyToContact = (bp: ChatBlueprint) => {
    const summaryNote = formatBlueprintSummary(bp);
    setQuotePrefill({
      serviceSlugs: bp.recommendedServiceSlugs,
      scale: bp.recommendedScale,
      timeline: bp.suggestedTimeline,
      summaryNote,
    });
    setAdvisorOpen(false);
    navigate('/contact');
  };

  const hasUserMessages = messages.some((m) => m.role === 'user');
  const lastModelMsgId = [...messages].reverse().find((m) => m.role === 'model')?.id;

  return (
    <>
      {/* Calm, Sleek Floating AI Advisor Button with Comfortable Fazaa-Web Soft Glow */}
      {!advisorOpen && (
        <div className="advisor-launcher-pop fixed bottom-5 end-5 z-40">
          {/* Gentle Fazaa-Web style expanding luminous halo ring */}
          <span
            aria-hidden="true"
            className="advisor-glow-ring pointer-events-none absolute inset-0 rounded-full border border-[#56B4FF]/55"
          />
          {/* Soft, eye-comfortable breathing ambient glow */}
          <span
            aria-hidden="true"
            className="advisor-glow-halo pointer-events-none absolute -inset-2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(56,189,248,0.46)_0%,rgba(29,114,232,0.26)_52%,transparent_76%)] blur-xl"
          />
          <button
            type="button"
            onClick={() => setAdvisorOpen(true)}
            aria-label={
              isRtl
                ? 'افتح مساعد الذكاء الاصطناعي والمستشار التقني'
                : 'Open AI Technical Advisor Assistant'
            }
            className="group relative inline-flex items-center gap-2.5 rounded-full border border-[#7DD3FC]/50 bg-gradient-to-l from-[#0B2243]/95 via-[#11366E]/95 to-[#1A63D1]/95 backdrop-blur-md ps-1.5 pe-4 py-1.5 text-white shadow-[0_10px_28px_rgba(4,14,26,0.36),0_0_24px_rgba(56,189,248,0.34),inset_0_1px_0_rgba(255,255,255,0.22)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#BAE6FD]/80 hover:shadow-[0_14px_34px_rgba(4,14,26,0.44),0_0_32px_rgba(86,180,255,0.48),inset_0_1px_0_rgba(255,255,255,0.28)] cursor-pointer min-h-[48px]"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#7DD3FC] via-[#2580F5] to-[#124596] text-white shadow-[0_0_16px_rgba(125,211,252,0.5),inset_0_1px_1px_rgba(255,255,255,0.55)] transition-transform duration-200 group-hover:scale-105">
              <AiAssistantEmblem className="h-[18px] w-[18px] drop-shadow-[0_0_6px_rgba(255,255,255,0.55)]" />
            </span>
            <span className="text-[13.5px] font-semibold text-[#F8FAFC] whitespace-nowrap">
              {isRtl ? 'المستشار الذكي' : 'AI Advisor'}
            </span>
          </button>
        </div>
      )}

      {/* Floating Executive AI Chat Drawer */}
      {advisorOpen && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label={isRtl ? 'المستشار التقني بالذكاء الاصطناعي' : 'AI Technical Advisor'}
          className="advisor-drawer-in fixed bottom-4 end-3 sm:bottom-5 sm:end-5 z-50 flex w-[min(440px,calc(100vw-24px))] h-[min(660px,84svh)] flex-col overflow-hidden rounded-2xl border border-[#56B4FF]/40 bg-[#040E1A] text-white shadow-[0_26px_76px_rgba(2,8,18,0.82),0_0_32px_rgba(29,114,232,0.22)]"
        >
          {/* Header */}
          <header className="flex items-center justify-between gap-3 border-b border-white/12 bg-gradient-to-l from-[#081B33] via-[#0D2544] to-[#081B33] px-4 py-3.5 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#38BDF8] via-[#1D72E8] to-[#124596] text-white shadow-[0_4px_14px_rgba(29,114,232,0.45)]">
                <AiAssistantEmblem className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="truncate text-sm font-bold text-white">
                    {isRtl ? 'المستشار التقني الذكي' : 'AI Technical Advisor'}
                  </h2>
                  <span className="font-mono-tabular text-[10px] font-bold text-[#7DD3FC] shrink-0">
                    · AI
                  </span>
                </div>
                <p className="truncate text-[11px] text-[#BAE6FD]">
                  {isRtl
                    ? 'مساعد ذكاء اصطناعي لتخطيط وتصور مشروعك'
                    : 'AI Assistant for Live Architecture Planning'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {hasUserMessages && !loading && (
                <button
                  type="button"
                  onClick={() =>
                    void sendMessage(
                      isRtl
                        ? 'جهّز لي الآن التصور الهندسي الكامل لمشروعي بناءً على محادثتنا.'
                        : 'Generate the complete project blueprint now based on our conversation.',
                      true
                    )
                  }
                  title={isRtl ? 'توليد تصور المشروع الآن' : 'Generate blueprint now'}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#56B4FF]/35 bg-[#1D72E8]/20 px-2.5 text-[11px] font-semibold text-[#E0F2FE] hover:bg-[#1D72E8]/40 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Layers className="h-3.5 w-3.5 shrink-0 text-[#7DD3FC]" aria-hidden="true" />
                  <span className="hidden sm:inline">
                    {isRtl ? 'تصور المشروع' : 'Blueprint'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={handleReset}
                title={isRtl ? 'محادثة جديدة' : 'New chat'}
                aria-label={isRtl ? 'بدء محادثة جديدة' : 'Start new conversation'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setAdvisorOpen(false)}
                title={isRtl ? 'إغلاق' : 'Close'}
                aria-label={isRtl ? 'إغلاق المستشار' : 'Close advisor'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </header>

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const bp = msg.blueprint;
              const matchedServices = bp
                ? bp.recommendedServiceSlugs
                    .map((slug) => publishedServices.find((s) => s.slug === slug))
                    .filter((s): s is NonNullable<typeof s> => Boolean(s))
                : [];

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col gap-2.5 ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-xs sm:text-[13px] leading-[1.75] whitespace-pre-line ${
                      isUser
                        ? 'bg-[#1D72E8] text-white'
                        : 'border border-white/10 bg-[#0D2544]/90 text-[#E2E8F0]'
                    }`}
                  >
                    {msg.text}
                  </div>

                  {/* Structured Engineering Blueprint Card */}
                  {bp && (
                    <div className="w-full rounded-2xl border border-[#56B4FF]/35 bg-[#081B33] p-4 space-y-4">
                      <div className="flex items-start gap-2 border-b border-white/10 pb-3">
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#56B4FF]"
                          aria-hidden="true"
                        />
                        <div className="space-y-1">
                          <p className="text-[11px] font-semibold text-[#56B4FF]">
                            {isRtl ? 'تصور وخارطة مشروعك المقترحة' : 'Recommended Project Blueprint'}
                          </p>
                          {bp.title && (
                            <h3 className="text-sm font-bold text-white">{bp.title}</h3>
                          )}
                          <p className="text-xs leading-relaxed text-[#CBD5E1]">{bp.summary}</p>
                        </div>
                      </div>

                      {bp.architectureFocus && (
                        <p className="text-xs leading-relaxed text-[#CBD5E1]">
                          <strong className="text-[#7DD3FC]">
                            {isRtl ? 'التركيز التقني: ' : 'Technical Focus: '}
                          </strong>
                          {bp.architectureFocus}
                        </p>
                      )}

                      {matchedServices.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-[11px] font-semibold text-[#94A3B8]">
                            {isRtl ? 'الخدمات المقترحة:' : 'Recommended Services:'}
                          </p>
                          <div className="flex flex-col gap-1.5">
                            {matchedServices.map((srv, idx) => (
                              <a
                                key={srv.id}
                                href={`/services/${srv.slug}`}
                                onClick={(e) => {
                                  e.preventDefault();
                                  setAdvisorOpen(false);
                                  navigate(`/services/${srv.slug}`);
                                }}
                                className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#040E1A]/75 px-3 py-2 text-xs font-semibold text-white hover:border-[#56B4FF] transition-colors"
                              >
                                <span className="truncate">
                                  <span className="font-mono-tabular text-[#56B4FF] me-1.5">
                                    {String(idx + 1).padStart(2, '0')}.
                                  </span>
                                  {isRtl ? srv.titleAr : srv.titleEn}
                                </span>
                                <ArrowIcon className="h-3.5 w-3.5 shrink-0 text-[#56B4FF]" />
                              </a>
                            ))}
                          </div>
                        </div>
                      )}

                      {bp.phases.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-[11px] font-semibold text-[#94A3B8]">
                            {isRtl ? 'مراحل التنفيذ:' : 'Delivery Phases:'}
                          </p>
                          <div className="space-y-1.5">
                            {bp.phases.map((ph) => (
                              <div
                                key={`${ph.step}-${ph.title}`}
                                className="rounded-lg border border-white/10 bg-[#040E1A]/60 px-3 py-2 text-xs"
                              >
                                <p className="font-bold text-white">
                                  <span className="font-mono-tabular text-[#56B4FF] me-1">
                                    {ph.step}.
                                  </span>
                                  {ph.title}
                                </p>
                                <p className="mt-0.5 text-[11px] leading-relaxed text-[#CBD5E1]">
                                  {ph.detail}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {bp.securityChecklist.length > 0 && (
                        <div className="space-y-1 border-t border-white/10 pt-3">
                          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#56B4FF]">
                            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {isRtl ? 'ضوابط الجودة والأمان:' : 'Quality & Security Highlights:'}
                            </span>
                          </p>
                          <ul className="space-y-1 text-[11px] text-[#CBD5E1]">
                            {bp.securityChecklist.map((note, idx) => (
                              <li key={idx} className="flex items-start gap-1.5">
                                <span className="text-[#56B4FF]">·</span>
                                <span>{note}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Harmonized Brand Conversion Actions */}
                      <div className="flex flex-col gap-2 pt-2 border-t border-white/10">
                        <a
                          href={buildWhatsAppChatUrl(settings.phone, formatBlueprintSummary(bp))}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() =>
                            void trackAnalyticsEvent({
                              type: 'whatsapp_click',
                              label: 'advisor-blueprint-whatsapp',
                              lang,
                            })
                          }
                          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1D72E8] px-3.5 py-2.5 text-xs font-bold text-white hover:bg-[#2580F5] transition-colors min-h-[42px]"
                        >
                          <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>
                            {isRtl
                              ? 'إرسال التصور والبدء عبر واتساب'
                              : 'Send Blueprint on WhatsApp'}
                          </span>
                        </a>
                        <button
                          type="button"
                          onClick={() => handleApplyToContact(bp)}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#56B4FF]/35 bg-[#040E1A]/75 px-3.5 py-2 text-xs font-semibold text-[#E0F2FE] hover:border-[#56B4FF] hover:bg-[#1D72E8]/20 transition-colors cursor-pointer min-h-[40px]"
                        >
                          <span>
                            {isRtl ? 'إرسال التصور عبر نموذج التواصل' : 'Send via Direct Contact'}
                          </span>
                          <ArrowIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Quick Replies under latest advisor message */}
                  {!isUser &&
                    msg.id === lastModelMsgId &&
                    msg.quickReplies &&
                    msg.quickReplies.length > 0 &&
                    !loading && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {msg.quickReplies.map((qr) => (
                          <button
                            key={qr}
                            type="button"
                            onClick={() => void sendMessage(qr)}
                            className="rounded-xl border border-[#56B4FF]/30 bg-[#081B33] px-3 py-1.5 text-[11px] font-medium text-[#CBD5E1] hover:border-[#56B4FF] hover:text-white transition-colors text-start cursor-pointer"
                          >
                            {qr}
                          </button>
                        ))}
                      </div>
                    )}
                </div>
              );
            })}

            {loading && (
              <div className="flex items-center gap-2 rounded-2xl border border-[#56B4FF]/25 bg-[#0D2544]/85 px-4 py-3 text-xs text-[#BAE6FD] w-fit">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#56B4FF]" aria-hidden="true" />
                <span>
                  {isRtl ? 'جارٍ التحليل وإعداد الرد والتصور...' : 'Analyzing & preparing blueprint...'}
                </span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-400/30 bg-red-950/50 p-3 text-xs text-red-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div ref={listEndRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-white/10 bg-[#081B33] p-3 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={1000}
              placeholder={
                isRtl
                  ? 'صف مشروعك أو اسأل المستشار الذكي...'
                  : 'Describe your project or ask the AI advisor...'
              }
              className="flex-1 rounded-xl border border-white/15 bg-[#040E1A] px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-[#64748B] focus:border-[#56B4FF] focus:outline-none min-h-[44px]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label={isRtl ? 'إرسال' : 'Send'}
              className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl bg-[#1D72E8] text-white hover:bg-[#2580F5] transition-colors disabled:opacity-45 cursor-pointer"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </section>
      )}
    </>
  );
};
