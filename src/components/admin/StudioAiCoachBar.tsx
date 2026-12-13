import React, { useState } from 'react';
import { Check, Loader2, RotateCcw, Sparkles, Wand2, X } from 'lucide-react';
import { getSupabaseClient } from '../../lib/supabaseClient';
import type { PageContent } from '../../types/cms';

type StudioScope = 'hero' | 'footer';
type StudioGoal = 'improve_quality' | 'mobile_balance' | 'executive_luxury' | 'boost_conversion';

interface StudioSuggestionItem {
  id: string;
  title: string;
  detail: string;
  actionLabel: string;
  patch: Partial<PageContent>;
}

interface StudioCoachApiResult {
  ok: boolean;
  error?: string;
  qualitySummary?: string;
  optimalPatch?: Partial<PageContent>;
  suggestions?: StudioSuggestionItem[];
}

interface StudioAiCoachBarProps {
  scope: StudioScope;
  device: 'desktop' | 'mobile';
  lang: 'ar' | 'en';
  draft: PageContent;
  onApplyPatch: (patch: Partial<PageContent>) => void;
  notify: (msg: string, isError?: boolean) => void;
}

export const StudioAiCoachBar: React.FC<StudioAiCoachBarProps> = ({
  scope,
  device,
  lang,
  draft,
  onApplyPatch,
  notify,
}) => {
  const isRtl = lang === 'ar';
  const [loadingGoal, setLoadingGoal] = useState<StudioGoal | null>(null);
  const [lastGoal, setLastGoal] = useState<StudioGoal>('improve_quality');
  const [result, setResult] = useState<StudioCoachApiResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [appliedIds, setAppliedIds] = useState<Record<string, boolean>>({});
  const [undoSnapshot, setUndoSnapshot] = useState<Partial<PageContent> | null>(null);

  const captureUndoSnapshot = (patch: Partial<PageContent>) => {
    const snap: Record<string, unknown> = {};
    for (const key of Object.keys(patch) as Array<keyof PageContent>) {
      snap[key] = draft[key];
    }
    setUndoSnapshot(snap as Partial<PageContent>);
  };

  const handleRunCoach = async (goal: StudioGoal) => {
    setLastGoal(goal);
    setLoadingGoal(goal);
    setErrorMsg('');
    try {
      const client = getSupabaseClient();
      const sessionRes = client ? await client.auth.getSession() : null;
      const accessToken = sessionRes?.data?.session?.access_token || '';

      if (!accessToken) {
        const msg = isRtl
          ? 'يرجى تسجيل الدخول بحساب المشرف أولاً لتفعيل التحسين الذكي.'
          : 'Please sign in as an admin to run AI Studio optimization.';
        setErrorMsg(msg);
        notify(msg, true);
        return;
      }

      const res = await fetch('/api/admin/ai-studio-coach', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          scope,
          goal,
          device,
          lang,
          currentContent: draft,
        }),
      });

      const data = (await res.json()) as StudioCoachApiResult;
      if (!res.ok || !data.ok) {
        const rawErr = data.error || '';
        const friendlyErr =
          !rawErr || rawErr.includes('{"error"') || /UNAVAILABLE|high demand/i.test(rawErr)
            ? isRtl
              ? 'خدمة الذكاء الاصطناعي مزدحمة مؤقتاً الآن. اضغط "إعادة المحاولة" خلال ثوانٍ.'
              : 'AI Coach is temporarily busy. Please click Retry in a few seconds.'
            : rawErr;
        setErrorMsg(friendlyErr);
        return;
      }

      setResult(data);
      setAppliedIds({});

      // Automatically apply the optimal quality enhancement immediately when clicking the main button
      if (goal === 'improve_quality' && data.optimalPatch && Object.keys(data.optimalPatch).length > 0) {
        captureUndoSnapshot(data.optimalPatch);
        onApplyPatch(data.optimalPatch);
        setAppliedIds({ optimal: true });
        notify(
          isRtl
            ? 'تم تحسين الجودة وتطبيق أفضل إعدادات التباين والوضوح لحظياً.'
            : 'Quality auto-enhanced and synced live.'
        );
      }
    } catch {
      const msg = isRtl
        ? 'حدث خطأ في الاتصال بخدمة التحسين الذكي. اضغط إعادة المحاولة.'
        : 'Network error while contacting AI Coach. Please retry.';
      setErrorMsg(msg);
    } finally {
      setLoadingGoal(null);
    }
  };

  const applyWithUndo = (id: string, patch: Partial<PageContent>, label: string) => {
    if (!patch || Object.keys(patch).length === 0) return;
    captureUndoSnapshot(patch);
    onApplyPatch(patch);
    setAppliedIds((prev) => ({ ...prev, [id]: true }));
    notify(isRtl ? `تم تطبيق: ${label}` : `Applied: ${label}`);
  };

  const handleUndo = () => {
    if (!undoSnapshot) return;
    onApplyPatch(undoSnapshot);
    setUndoSnapshot(null);
    setAppliedIds({});
    notify(isRtl ? 'تم التراجع عن آخر تعديل ذكي.' : 'Reverted last AI adjustment.');
  };

  const busy = loadingGoal !== null;

  return (
    <div className="rounded-xl border border-[#BFDBFE]/80 dark:border-[#38BDF8]/25 bg-[#F0F7FF]/80 dark:bg-[#0B172B] p-3.5 space-y-3">
      {/* Compact Single-Row AI Enhancement Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="h-4 w-4 text-[#1D72E8] dark:text-[#56B4FF] shrink-0" aria-hidden="true" />
          <span className="text-xs font-bold text-[#0F172A] dark:text-white truncate">
            {isRtl ? 'التحسين والاقتراحات بالذكاء الاصطناعي' : 'AI Quality Enhancer & Suggestions'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleRunCoach('improve_quality')}
            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg bg-[#1D72E8] px-3 text-[11px] font-bold text-white hover:bg-[#155DC0] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
          >
            {loadingGoal === 'improve_quality' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{isRtl ? 'تحسين الجودة تلقائياً' : 'Auto Enhance'}</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleRunCoach('mobile_balance')}
            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] dark:border-white/15 bg-white dark:bg-[#111E33] px-2.5 text-[11px] font-semibold text-[#334155] dark:text-[#E2E8F0] hover:border-[#2D8CFF] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
          >
            {loadingGoal === 'mobile_balance' && (
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            )}
            <span>{isRtl ? 'توازن الهاتف' : 'Mobile Polish'}</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleRunCoach('boost_conversion')}
            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] dark:border-white/15 bg-white dark:bg-[#111E33] px-2.5 text-[11px] font-semibold text-[#334155] dark:text-[#E2E8F0] hover:border-[#2D8CFF] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
          >
            {loadingGoal === 'boost_conversion' && (
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            )}
            <span>{isRtl ? 'اقتراحات تطوير' : 'Growth Ideas'}</span>
          </button>

          {undoSnapshot && (
            <button
              type="button"
              onClick={handleUndo}
              className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-amber-400/50 bg-amber-50 dark:bg-amber-500/10 px-2.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/20 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>{isRtl ? 'تراجع' : 'Undo'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline Error State with 1-click Retry */}
      {errorMsg && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-300/60 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3 py-2">
          <p className="text-[11px] font-medium text-rose-700 dark:text-rose-300">{errorMsg}</p>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleRunCoach(lastGoal)}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-rose-300 dark:border-rose-400/40 bg-white dark:bg-rose-500/20 px-2.5 text-[11px] font-bold text-rose-700 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-500/30 disabled:opacity-60 transition-colors shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>{isRtl ? 'إعادة المحاولة' : 'Retry'}</span>
          </button>
        </div>
      )}

      {/* Clean Actionable AI Quality Analysis + 3 One-Click Suggestions */}
      {result && result.ok && (
        <div className="space-y-2.5 border-t border-[#BFDBFE]/70 dark:border-white/10 pt-2.5">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs leading-relaxed text-[#1E293B] dark:text-[#E2E8F0]">
              {result.qualitySummary}
            </p>
            <button
              type="button"
              onClick={() => setResult(null)}
              aria-label={isRtl ? 'إغلاق الاقتراحات' : 'Close suggestions'}
              className="rounded-md p-1 text-[#64748B] hover:bg-black/5 dark:hover:bg-white/10 shrink-0 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {result.optimalPatch &&
            Object.keys(result.optimalPatch).length > 0 &&
            !appliedIds.optimal && (
              <button
                type="button"
                onClick={() =>
                  applyWithUndo(
                    'optimal',
                    result.optimalPatch!,
                    isRtl ? 'التحسين الموصى به' : 'Recommended polish'
                  )
                }
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#0F172A] dark:bg-[#1D72E8] px-3 text-[11px] font-bold text-white hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isRtl ? 'تطبيق التحسين الموصى به الآن' : 'Apply Recommended Optimization'}</span>
              </button>
            )}

          {Array.isArray(result.suggestions) && result.suggestions.length > 0 && (
            <div className="grid grid-cols-1 gap-2">
              {result.suggestions.map((sug) => {
                const isApplied = Boolean(appliedIds[sug.id]);
                const hasPatch = sug.patch && Object.keys(sug.patch).length > 0;
                return (
                  <div
                    key={sug.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E182B] px-3 py-2"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs font-bold text-[#0F172A] dark:text-white truncate">
                        {sug.title}
                      </p>
                      <p className="text-[11px] leading-snug text-[#475569] dark:text-[#94A3B8] line-clamp-2">
                        {sug.detail}
                      </p>
                    </div>
                    {hasPatch && (
                      <button
                        type="button"
                        onClick={() => applyWithUndo(sug.id, sug.patch, sug.title)}
                        className={`inline-flex h-7 items-center justify-center gap-1 rounded-md px-2.5 text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isApplied
                            ? 'bg-emerald-600 text-white'
                            : 'border border-[#1D72E8]/40 bg-[#1D72E8]/10 text-[#1D72E8] dark:text-[#7DD3FC] hover:bg-[#1D72E8] hover:text-white'
                        }`}
                      >
                        {isApplied && <Check className="h-3 w-3" aria-hidden="true" />}
                        <span>{isApplied ? (isRtl ? 'مُطبّق' : 'Applied') : sug.actionLabel}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
