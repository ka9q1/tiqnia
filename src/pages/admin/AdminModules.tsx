import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Check,
  Copy,
  Database,
  Download,
  Eye,
  Loader2,
  Monitor,
  Moon,
  Plus,
  Search,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ImageSlotField } from '../../components/admin/ImageSlotField';
import { HeroFooterVisualStudio } from '../../components/admin/HeroFooterVisualStudio';
import {
  deleteFaq,
  deleteInquiry,
  deleteMediaAsset,
  deleteProject,
  deleteService,
  insertProjectDraftTemplates,
  savePageContent,
  saveSeoMeta,
  saveSiteSettings,
  seedInitialContentToSupabase,
  updateAdminRole,
  updateInquiryStatus,
  uploadMediaFile,
  upsertFaq,
  upsertProject,
  upsertService,
} from '../../lib/cmsRepository';
import {
  clearSupabaseRuntimeConfig,
  getSupabaseConfig,
  isSupabaseConfigured,
  saveSupabaseRuntimeConfig,
} from '../../lib/supabaseClient';
import type {
  ActivityLogItem,
  AdminProfile,
  AdminRole,
  FaqItem,
  InquiryItem,
  InquiryStatus,
  PageContent,
  ProjectCategorySlug,
  ProjectItem,
  SeoMetaItem,
  ServiceItem,
  SiteSettings,
  ThemeMode,
} from '../../types/cms';
import { SafeImage } from '../../components/common/SafeImage';

export interface ModuleActor {
  email: string;
  role: AdminRole;
}

interface ModuleSharedProps {
  actor: ModuleActor;
  notify: (msg: string, isError?: boolean) => void;
  refreshPrivate: () => Promise<void>;
}

/* 1. CONTENT MANAGEMENT */
export const ContentModule: React.FC<ModuleSharedProps> = ({ actor, notify }) => {
  const { lang, content, refreshCms } = useApp();
  const [draft, setDraft] = useState<PageContent>(content);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!dirty) {
      setDraft(content);
    }
  }, [content, dirty]);

  const updateField = <K extends keyof PageContent>(key: K, value: PageContent[K]) => {
    setDirty(true);
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const patchDraft = (patch: Partial<PageContent>) => {
    setDirty(true);
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const instantSaveDraft = async (nextDraft: PageContent, successMessage?: string, silent = false) => {
    if (!silent) setSaving(true);
    setDraft(nextDraft);
    const res = await savePageContent(nextDraft, actor);
    if (!silent) setSaving(false);
    if (!res.ok) {
      notify(res.error || 'Error saving content', true);
      return;
    }
    setDirty(false);
    await refreshCms();
    if (!silent) {
      notify(
        successMessage ||
          (lang === 'ar'
            ? 'تم حفظ الإعدادات وتطبيقها مباشرة على الموقع.'
            : 'Settings saved and applied live.')
      );
    }
  };

  const instantSaveImageField = async (
    key: 'heroBackdropUrl' | 'introImageUrl' | 'approachBackdropUrl' | 'techShowcaseImageUrl' | 'ctaBackdropUrl',
    nextUrl: string
  ) => {
    const nextDraft: PageContent = { ...draft, [key]: nextUrl };
    await instantSaveDraft(
      nextDraft,
      lang === 'ar' ? 'تم رفع الصورة وتحديث الموقع لحظياً.' : 'Image uploaded and applied live.'
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await instantSaveDraft(
      draft,
      lang === 'ar'
        ? 'تم حفظ محتوى الصفحات وإعدادات الهيرو والتذييل وظهورها مباشرة في الموقع.'
        : 'Page content, Hero, and Footer Hero settings saved live.'
    );
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            {lang === 'ar' ? 'إدارة نصوص وصور الصفحات (تحديث لحظي مباشر)' : 'Bilingual Page Content & Visuals'}
          </h2>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            {lang === 'ar'
              ? 'أي صورة ترفعها من الاستوديو تُطبّق وتظهر في الموقع فوراً بدون تحديث الصفحة.'
              : 'Any studio image you upload applies live immediately without page refresh.'}
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-[#2D8CFF] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1A6ED8] disabled:opacity-60"
        >
          {saving ? '...' : lang === 'ar' ? 'حفظ التغييرات' : 'Save Changes'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-6 space-y-4">
          <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            {lang === 'ar' ? 'نصوص قسم الهيرو الرئيسي (Hero)' : 'Hero Section Copy'}
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block space-y-1 text-xs">
              <span className="text-[#475569] dark:text-[#CBD5E1]">الشريط التعريفي العلوي (AR)</span>
              <input
                value={draft.heroEyebrowAr}
                onChange={(e) => updateField('heroEyebrowAr', e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-xs focus:outline-none focus:border-[#2D8CFF]"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="text-[#475569] dark:text-[#CBD5E1]">Top Eyebrow (EN)</span>
              <input
                value={draft.heroEyebrowEn}
                onChange={(e) => updateField('heroEyebrowEn', e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-xs focus:outline-none focus:border-[#2D8CFF]"
              />
            </label>
          </div>
          <label className="block space-y-1 text-xs">
            <span className="text-[#475569] dark:text-[#CBD5E1]">العنوان الرئيسي (AR)</span>
            <input
              value={draft.heroTitleAr}
              onChange={(e) => updateField('heroTitleAr', e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
          </label>
          <label className="block space-y-1 text-xs">
            <span className="text-[#475569] dark:text-[#CBD5E1]">Hero Title (EN)</span>
            <input
              value={draft.heroTitleEn}
              onChange={(e) => updateField('heroTitleEn', e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
          </label>
          <label className="block space-y-1 text-xs">
            <span className="text-[#475569] dark:text-[#CBD5E1]">الوصف التمهيدي (AR)</span>
            <textarea
              rows={3}
              value={draft.heroSubtitleAr}
              onChange={(e) => updateField('heroSubtitleAr', e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
          </label>
          <label className="block space-y-1 text-xs">
            <span className="text-[#475569] dark:text-[#CBD5E1]">Hero Subtitle (EN)</span>
            <textarea
              rows={3}
              value={draft.heroSubtitleEn}
              onChange={(e) => updateField('heroSubtitleEn', e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
          </label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-2 border-t border-[#E2E8F0] dark:border-white/[0.08]">
            <label className="block space-y-1 text-xs">
              <span className="text-[#475569] dark:text-[#CBD5E1]">الزر الرئيسي (AR)</span>
              <input
                value={draft.heroPrimaryCtaAr}
                onChange={(e) => updateField('heroPrimaryCtaAr', e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-xs"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="text-[#475569] dark:text-[#CBD5E1]">Primary CTA (EN)</span>
              <input
                value={draft.heroPrimaryCtaEn}
                onChange={(e) => updateField('heroPrimaryCtaEn', e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-xs"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="text-[#475569] dark:text-[#CBD5E1]">الزر الثانوي (AR)</span>
              <input
                value={draft.heroSecondaryCtaAr}
                onChange={(e) => updateField('heroSecondaryCtaAr', e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-xs"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="text-[#475569] dark:text-[#CBD5E1]">Secondary CTA (EN)</span>
              <input
                value={draft.heroSecondaryCtaEn}
                onChange={(e) => updateField('heroSecondaryCtaEn', e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-xs"
              />
            </label>
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-6 space-y-4">
          <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            {lang === 'ar' ? 'المقدمة والرؤية والرسالة' : 'Intro, Vision & Mission'}
          </h3>
          <label className="block space-y-1 text-xs">
            <span className="text-[#475569] dark:text-[#CBD5E1]">عنوان المقدمة (AR)</span>
            <input
              value={draft.introTitleAr}
              onChange={(e) => updateField('introTitleAr', e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
          </label>
          <label className="block space-y-1 text-xs">
            <span className="text-[#475569] dark:text-[#CBD5E1]">Intro Title (EN)</span>
            <input
              value={draft.introTitleEn}
              onChange={(e) => updateField('introTitleEn', e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
          </label>
          <label className="block space-y-1 text-xs">
            <span className="text-[#475569] dark:text-[#CBD5E1]">نص المقدمة (AR)</span>
            <textarea
              rows={2}
              value={draft.introBodyAr}
              onChange={(e) => updateField('introBodyAr', e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
          </label>
          <label className="block space-y-1 text-xs">
            <span className="text-[#475569] dark:text-[#CBD5E1]">Intro Body (EN)</span>
            <textarea
              rows={2}
              value={draft.introBodyEn}
              onChange={(e) => updateField('introBodyEn', e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
          </label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block space-y-1 text-xs">
              <span className="text-[#475569] dark:text-[#CBD5E1]">الرؤية (AR)</span>
              <textarea
                rows={2}
                value={draft.aboutVisionAr}
                onChange={(e) => updateField('aboutVisionAr', e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="text-[#475569] dark:text-[#CBD5E1]">Vision (EN)</span>
              <textarea
                rows={2}
                value={draft.aboutVisionEn}
                onChange={(e) => updateField('aboutVisionEn', e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="text-[#475569] dark:text-[#CBD5E1]">الرسالة (AR)</span>
              <textarea
                rows={2}
                value={draft.aboutMissionAr}
                onChange={(e) => updateField('aboutMissionAr', e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="text-[#475569] dark:text-[#CBD5E1]">Mission (EN)</span>
              <textarea
                rows={2}
                value={draft.aboutMissionEn}
                onChange={(e) => updateField('aboutMissionEn', e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Comprehensive Main Hero & Independent Footer Hero Visual Studio */}
      <HeroFooterVisualStudio
        lang={lang}
        draft={draft}
        saving={saving}
        actor={actor}
        notify={notify}
        onPatchDraft={patchDraft}
        onInstantSave={instantSaveDraft}
      />

      {/* Site Visuals & Section Backdrops (Direct Studio Upload with Instant Live Sync) */}
      <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-6 space-y-5">
        <div>
          <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            {lang === 'ar' ? 'صور باقي أقسام الموقع (رفع مباشر من الاستوديو — ظهور فوري)' : 'Other Section Visuals & Backdrops (Instant Live Sync)'}
          </h3>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            {lang === 'ar'
              ? 'اختر أي صورة من الاستوديو — تُرفع إلى Supabase Storage وتظهر مباشرة في القسم المحدد بالموقع.'
              : 'Pick any image from your device gallery — it uploads to Supabase Storage and appears live immediately.'}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <ImageSlotField
            labelAr="صورة قسم من نحن والمقدمة"
            labelEn="Company Intro & About Visual"
            value={draft.introImageUrl || '/src/assets/images/intro_workspace_arch_1796781054206.jpg'}
            onChange={(url) => updateField('introImageUrl', url)}
            onInstantSave={(url) => instantSaveImageField('introImageUrl', url)}
            category="sections"
            actor={actor}
            notify={notify}
          />
          <ImageSlotField
            labelAr="خلفية قسم منهجية التنفيذ"
            labelEn="Methodology Section Backdrop"
            value={draft.approachBackdropUrl || '/src/assets/images/service_network_datacenter_1796781054805.jpg'}
            onChange={(url) => updateField('approachBackdropUrl', url)}
            onInstantSave={(url) => instantSaveImageField('approachBackdropUrl', url)}
            category="sections"
            actor={actor}
            notify={notify}
          />
          <ImageSlotField
            labelAr="صورة قسم الركائز التقنية والحلول"
            labelEn="Technology Pillars Visual"
            value={draft.techShowcaseImageUrl || '/src/assets/images/digital_platform_showcase_1796945678659.jpg'}
            onChange={(url) => updateField('techShowcaseImageUrl', url)}
            onInstantSave={(url) => instantSaveImageField('techShowcaseImageUrl', url)}
            category="sections"
            actor={actor}
            notify={notify}
          />
          <ImageSlotField
            labelAr="خلفية قسم ابدأ العمل معنا والذيل"
            labelEn="Start With Us & Footer Horizon"
            value={draft.ctaBackdropUrl || '/src/assets/images/cta_tech_horizon_1796781055521.jpg'}
            onChange={(url) => updateField('ctaBackdropUrl', url)}
            onInstantSave={(url) => instantSaveImageField('ctaBackdropUrl', url)}
            category="sections"
            actor={actor}
            notify={notify}
          />
        </div>
      </div>

      {/* Why Us, Methodology Steps & CTA Section (with Reordering) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {lang === 'ar' ? 'عناصر قسم "لماذا تقنية متقدمة" (مع إعادة الترتيب)' : 'Why Choose Us Items (Reorderable)'}
            </h3>
          </div>
          <div className="space-y-3">
            {draft.whyUsItems.map((item, idx) => (
              <div
                key={item.id}
                className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#111A2B] p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tabular text-xs font-bold text-[#1D72E8]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => {
                        const list = [...draft.whyUsItems];
                        [list[idx - 1], list[idx]] = [list[idx], list[idx - 1]];
                        updateField(
                          'whyUsItems',
                          list.map((it, i) => ({ ...it, number: String(i + 1).padStart(2, '0') }))
                        );
                      }}
                      className="rounded p-1 hover:bg-slate-200 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                      aria-label="Move up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === draft.whyUsItems.length - 1}
                      onClick={() => {
                        const list = [...draft.whyUsItems];
                        [list[idx], list[idx + 1]] = [list[idx + 1], list[idx]];
                        updateField(
                          'whyUsItems',
                          list.map((it, i) => ({ ...it, number: String(i + 1).padStart(2, '0') }))
                        );
                      }}
                      className="rounded p-1 hover:bg-slate-200 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                      aria-label="Move down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <input
                  value={item.titleAr}
                  onChange={(e) => {
                    const next = draft.whyUsItems.map((w, i) => (i === idx ? { ...w, titleAr: e.target.value } : w));
                    updateField('whyUsItems', next);
                  }}
                  placeholder="العنوان (AR)"
                  className="w-full rounded-md border border-[#E2E8F0] dark:border-white/[0.1] bg-white dark:bg-[#0B1220] px-2.5 py-1.5 text-xs text-[#0F172A] dark:text-[#F8FAFC]"
                />
                <textarea
                  rows={2}
                  value={item.descAr}
                  onChange={(e) => {
                    const next = draft.whyUsItems.map((w, i) => (i === idx ? { ...w, descAr: e.target.value } : w));
                    updateField('whyUsItems', next);
                  }}
                  placeholder="الوصف (AR)"
                  className="w-full rounded-md border border-[#E2E8F0] dark:border-white/[0.1] bg-white dark:bg-[#0B1220] px-2.5 py-1.5 text-xs text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-6 space-y-4">
          <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            {lang === 'ar' ? 'مراحل التنفيذ وقسم الدعوة للعمل (CTA)' : 'Approach Steps & CTA Section'}
          </h3>
          <div className="space-y-3">
            {draft.approachSteps.map((st, idx) => (
              <div
                key={st.id}
                className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#111A2B] p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tabular text-xs font-bold text-[#1D72E8]">
                    {lang === 'ar' ? `المرحلة ${String(idx + 1).padStart(2, '0')}` : `Step ${String(idx + 1).padStart(2, '0')}`}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => {
                        const list = [...draft.approachSteps];
                        [list[idx - 1], list[idx]] = [list[idx], list[idx - 1]];
                        updateField(
                          'approachSteps',
                          list.map((it, i) => ({ ...it, step: String(i + 1).padStart(2, '0') }))
                        );
                      }}
                      className="rounded p-1 hover:bg-slate-200 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                      aria-label="Move up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === draft.approachSteps.length - 1}
                      onClick={() => {
                        const list = [...draft.approachSteps];
                        [list[idx], list[idx + 1]] = [list[idx + 1], list[idx]];
                        updateField(
                          'approachSteps',
                          list.map((it, i) => ({ ...it, step: String(i + 1).padStart(2, '0') }))
                        );
                      }}
                      className="rounded p-1 hover:bg-slate-200 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                      aria-label="Move down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <input
                  value={st.titleAr}
                  onChange={(e) => {
                    const next = draft.approachSteps.map((s, i) => (i === idx ? { ...s, titleAr: e.target.value } : s));
                    updateField('approachSteps', next);
                  }}
                  className="w-full rounded-md border border-[#E2E8F0] dark:border-white/[0.1] bg-white dark:bg-[#0B1220] px-2.5 py-1.5 text-xs text-[#0F172A] dark:text-[#F8FAFC]"
                />
                <textarea
                  rows={2}
                  value={st.descAr}
                  onChange={(e) => {
                    const next = draft.approachSteps.map((s, i) => (i === idx ? { ...s, descAr: e.target.value } : s));
                    updateField('approachSteps', next);
                  }}
                  className="w-full rounded-md border border-[#E2E8F0] dark:border-white/[0.1] bg-white dark:bg-[#0B1220] px-2.5 py-1.5 text-xs text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </div>
            ))}
          </div>

          <div className="border-t border-[#E2E8F0] dark:border-white/[0.08] pt-4 space-y-2.5">
            <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {lang === 'ar' ? 'نصوص قسم ابدأ مشروعك (CTA)' : 'Final CTA Copy'}
            </p>
            <input
              value={draft.ctaTitleAr}
              onChange={(e) => updateField('ctaTitleAr', e.target.value)}
              placeholder="عنوان CTA (AR)"
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC]"
            />
            <textarea
              rows={2}
              value={draft.ctaSubtitleAr}
              onChange={(e) => updateField('ctaSubtitleAr', e.target.value)}
              placeholder="وصف CTA (AR)"
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC]"
            />
          </div>
        </div>
      </div>
    </form>
  );
};

/* 2. SERVICES MANAGEMENT */
export const ServicesModule: React.FC<ModuleSharedProps> = ({ actor, notify }) => {
  const { lang, services, refreshCms } = useApp();
  const [editing, setEditing] = useState<ServiceItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<ServiceItem | null>(null);
  const [quickUploadingId, setQuickUploadingId] = useState<string | null>(null);

  const openNew = () => {
    setEditing({
      id: crypto.randomUUID(),
      slug: `service-${Date.now()}`,
      category: 'software',
      titleAr: '',
      titleEn: '',
      shortDescAr: '',
      shortDescEn: '',
      problemAr: '',
      problemEn: '',
      solutionAr: '',
      solutionEn: '',
      benefitsAr: [],
      benefitsEn: [],
      imageUrl: '/src/assets/images/service_web_systems_1796781053832.jpg',
      sortOrder: services.length + 1,
      isPublished: true,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const res = await upsertService(editing, actor);
    if (!res.ok) return notify(res.error || 'Failed to save service', true);
    setEditing(null);
    await refreshCms();
    notify(lang === 'ar' ? 'تم حفظ الخدمة وظهورها مباشرة في الموقع.' : 'Service saved live.');
  };

  const handleQuickCoverUpload = async (srv: ServiceItem, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setQuickUploadingId(srv.id);
    const up = await uploadMediaFile(file, 'services', `Service cover: ${srv.slug}`, actor);
    if (!up.ok || !up.asset) {
      setQuickUploadingId(null);
      return notify(up.error || (lang === 'ar' ? 'تعذر رفع الصورة.' : 'Upload failed.'), true);
    }
    const saveRes = await upsertService({ ...srv, imageUrl: up.asset.url }, actor);
    setQuickUploadingId(null);
    if (!saveRes.ok) {
      return notify(saveRes.error || 'Failed to save image', true);
    }
    await refreshCms();
    notify(
      lang === 'ar'
        ? `تم تحديث صورة "${srv.titleAr}" مباشرة في الموقع.`
        : `Updated "${srv.titleEn}" image live.`
    );
  };

  const handleTogglePublished = async (srv: ServiceItem) => {
    const res = await upsertService({ ...srv, isPublished: !srv.isPublished }, actor);
    if (!res.ok) return notify(res.error || 'Failed to update status', true);
    await refreshCms();
    notify(
      lang === 'ar'
        ? srv.isPublished
          ? 'تم إخفاء الخدمة مؤقتاً (مسودة).'
          : 'تم نشر الخدمة مباشرة في الموقع.'
        : srv.isPublished
        ? 'Service moved to draft.'
        : 'Service published live.'
    );
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    const res = await deleteService(confirmDelete.id, actor);
    setConfirmDelete(null);
    if (!res.ok) return notify(res.error || 'Failed to delete', true);
    await refreshCms();
    notify(lang === 'ar' ? 'تم حذف الخدمة مباشرة.' : 'Service deleted live.');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
          {lang === 'ar' ? 'إدارة الخدمات' : 'Services Management'}
        </h2>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#2D8CFF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1A6ED8]"
        >
          <Plus className="h-4 w-4" />
          <span>{lang === 'ar' ? 'إضافة خدمة' : 'Add Service'}</span>
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="rounded-xl border border-[#2D8CFF] bg-white dark:bg-[#0E1523] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">{lang === 'ar' ? 'بيانات الخدمة' : 'Service Editor'}</h3>
            <button type="button" onClick={() => setEditing(null)} className="text-xs text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white">
              {lang === 'ar' ? 'إلغاء' : 'Cancel'}
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <input
              required
              placeholder="Slug (e.g. web-design)"
              value={editing.slug}
              onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-xs font-mono-tabular focus:outline-none focus:border-[#2D8CFF]"
            />
            <select
              value={editing.category}
              onChange={(e) =>
                setEditing({ ...editing, category: e.target.value as ServiceItem['category'] })
              }
              className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-xs focus:outline-none focus:border-[#2D8CFF]"
            >
              <option value="software">Software & Web</option>
              <option value="infrastructure">Infrastructure & Cloud</option>
              <option value="intelligence">AI, IoT & Security</option>
            </select>
            <input
              type="number"
              value={editing.sortOrder}
              onChange={(e) => setEditing({ ...editing, sortOrder: Number(e.target.value) })}
              className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-xs font-mono-tabular focus:outline-none focus:border-[#2D8CFF]"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <input
              required
              placeholder="العنوان (AR)"
              value={editing.titleAr}
              onChange={(e) => setEditing({ ...editing, titleAr: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
            <input
              required
              placeholder="Title (EN)"
              value={editing.titleEn}
              onChange={(e) => setEditing({ ...editing, titleEn: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <textarea
              rows={2}
              required
              placeholder="الوصف المختصر (AR)"
              value={editing.shortDescAr}
              onChange={(e) => setEditing({ ...editing, shortDescAr: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
            <textarea
              rows={2}
              required
              placeholder="Short Description (EN)"
              value={editing.shortDescEn}
              onChange={(e) => setEditing({ ...editing, shortDescEn: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <textarea
              rows={2}
              placeholder="المشكلة (AR)"
              value={editing.problemAr}
              onChange={(e) => setEditing({ ...editing, problemAr: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
            <textarea
              rows={2}
              placeholder="Problem (EN)"
              value={editing.problemEn}
              onChange={(e) => setEditing({ ...editing, problemEn: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
            <textarea
              rows={2}
              placeholder="الحل (AR)"
              value={editing.solutionAr}
              onChange={(e) => setEditing({ ...editing, solutionAr: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
            <textarea
              rows={2}
              placeholder="Solution (EN)"
              value={editing.solutionEn}
              onChange={(e) => setEditing({ ...editing, solutionEn: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
          </div>
          <ImageSlotField
            labelAr="صورة الخدمة"
            labelEn="Service Image"
            value={editing.imageUrl}
            onChange={(url) => setEditing({ ...editing, imageUrl: url })}
            category="services"
            actor={actor}
            notify={notify}
          />
          <div className="flex flex-wrap items-center justify-between gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
              <input
                type="checkbox"
                checked={editing.isPublished}
                onChange={(e) => setEditing({ ...editing, isPublished: e.target.checked })}
              />
              <span>{lang === 'ar' ? 'منشورة' : 'Published'}</span>
            </label>
            <button
              type="submit"
              className="rounded-lg bg-[#061322] dark:bg-[#1D72E8] hover:bg-[#0E2440] dark:hover:bg-[#155CC0] px-5 py-2 text-xs font-semibold text-white transition-colors"
            >
              {lang === 'ar' ? 'حفظ' : 'Save'}
            </button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523]">
        <table className="w-full min-w-[640px] text-start text-sm">
          <thead className="border-b border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#0B1220] text-xs text-[#64748B] dark:text-[#94A3B8]">
            <tr>
              <th className="px-4 py-3 text-start">#</th>
              <th className="px-4 py-3 text-start">{lang === 'ar' ? 'الصورة والخدمة' : 'Image & Service'}</th>
              <th className="px-4 py-3 text-start">{lang === 'ar' ? 'التصنيف' : 'Category'}</th>
              <th className="px-4 py-3 text-start">{lang === 'ar' ? 'الحالة' : 'Status'}</th>
              <th className="px-4 py-3 text-end">{lang === 'ar' ? 'إجراءات سريعة' : 'Quick Actions'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0] dark:divide-white/[0.06]">
            {services.map((srv) => (
              <tr key={srv.id} className="hover:bg-[#F8FAFC] dark:hover:bg-white/[0.03]">
                <td className="px-4 py-3 font-mono-tabular text-xs text-[#64748B] dark:text-[#94A3B8]">{srv.sortOrder}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="relative h-11 w-16 shrink-0 overflow-hidden rounded-lg border border-[#E2E8F0] dark:border-white/[0.1] bg-[#040E1A]">
                      <SafeImage src={srv.imageUrl} alt={srv.titleAr} className="h-full w-full object-cover" />
                      {quickUploadingId === srv.id && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                          <Loader2 className="h-4 w-4 animate-spin text-white" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                        {lang === 'ar' ? srv.titleAr : srv.titleEn}
                      </p>
                      <label className="mt-0.5 inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-[#1D72E8] dark:text-[#38BDF8] hover:underline">
                        <Camera className="h-3 w-3" />
                        <span>{lang === 'ar' ? 'تغيير الصورة من الاستوديو' : 'Change from studio'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          disabled={quickUploadingId === srv.id}
                          onChange={(e) => void handleQuickCoverUpload(srv, e)}
                        />
                      </label>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-xs text-[#475569] dark:text-[#CBD5E1]">{srv.category}</td>
                <td className="px-4 py-3 text-xs">
                  <button
                    type="button"
                    onClick={() => void handleTogglePublished(srv)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      srv.isPublished
                        ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/25'
                        : 'bg-slate-100 dark:bg-white/[0.08] text-[#64748B] dark:text-[#94A3B8] hover:bg-slate-200 dark:hover:bg-white/[0.14]'
                    }`}
                  >
                    {srv.isPublished ? (lang === 'ar' ? 'منشورة' : 'Published') : (lang === 'ar' ? 'مسودة' : 'Draft')}
                  </button>
                </td>
                <td className="px-4 py-3 text-end space-x-2 space-x-reverse">
                  <button
                    type="button"
                    onClick={() => setEditing(srv)}
                    className="text-xs font-semibold text-[#2D8CFF] hover:underline"
                  >
                    {lang === 'ar' ? 'تعديل' : 'Edit'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(srv)}
                    className="text-xs font-semibold text-[#DC2626] dark:text-rose-400 hover:underline"
                  >
                    {lang === 'ar' ? 'حذف' : 'Delete'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[#E2E8F0] dark:border-white/[0.1] bg-white dark:bg-[#0E1523] p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {lang === 'ar' ? 'تأكيد حذف الخدمة' : 'Confirm Delete'}
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              {lang === 'ar'
                ? `هل أنت متأكد من حذف "${confirmDelete.titleAr}"؟`
                : `Delete "${confirmDelete.titleEn}"?`}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] px-4 py-2 text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]"
              >
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="rounded-lg bg-[#DC2626] px-4 py-2 text-xs font-semibold text-white"
              >
                {lang === 'ar' ? 'حذف نهائي' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* 3. PROJECTS MANAGEMENT */
const PROJECT_CATEGORY_OPTIONS: {
  slug: ProjectCategorySlug;
  ar: string;
  en: string;
}[] = [
  { slug: 'software', ar: 'المواقع والأنظمة', en: 'Web & Systems' },
  { slug: 'infrastructure', ar: 'الشبكات والبنية التحتية', en: 'Networks & Infrastructure' },
  { slug: 'surveillance', ar: 'أنظمة المراقبة وIoT', en: 'Surveillance & IoT' },
  { slug: 'cloud-security', ar: 'السحابة والأمن السيبراني', en: 'Cloud & Cybersecurity' },
  { slug: 'intelligence', ar: 'الذكاء الاصطناعي والأتمتة', en: 'AI & Automation' },
];

export const ProjectsModule: React.FC<ModuleSharedProps> = ({ actor, notify }) => {
  const { lang, projects, refreshCms } = useApp();
  const [editing, setEditing] = useState<ProjectItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<ProjectItem | null>(null);
  const [extraGalleryDraft, setExtraGalleryDraft] = useState('');
  const [seedingTemplates, setSeedingTemplates] = useState(false);
  const [quickUploadingId, setQuickUploadingId] = useState<string | null>(null);

  const openNew = () => {
    setExtraGalleryDraft('');
    setEditing({
      id: crypto.randomUUID(),
      slug: `project-${Date.now()}`,
      titleAr: '',
      titleEn: '',
      summaryAr: '',
      summaryEn: '',
      challengeAr: '',
      challengeEn: '',
      solutionAr: '',
      solutionEn: '',
      categoryAr: 'المواقع والأنظمة',
      categoryEn: 'Web & Systems',
      categorySlug: 'software',
      clientName: '',
      completionYear: String(new Date().getFullYear()),
      imageUrl: '/src/assets/images/service_network_datacenter_1796781054805.jpg',
      galleryUrls: [],
      deliverablesAr: [],
      deliverablesEn: [],
      impactSummaryAr: '',
      impactSummaryEn: '',
      isFeatured: false,
      isPublished: true,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const res = await upsertProject(editing, actor);
    if (!res.ok) return notify(res.error || 'Error saving project', true);
    setEditing(null);
    setExtraGalleryDraft('');
    await refreshCms();
    notify(lang === 'ar' ? 'تم حفظ المشروع وظهوره مباشرة في الموقع.' : 'Project saved live.');
  };

  const handleQuickProjectCover = async (proj: ProjectItem, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setQuickUploadingId(proj.id);
    const up = await uploadMediaFile(file, 'projects', `Project cover: ${proj.slug}`, actor);
    if (!up.ok || !up.asset) {
      setQuickUploadingId(null);
      return notify(up.error || (lang === 'ar' ? 'تعذر رفع الصورة.' : 'Upload failed.'), true);
    }
    const saveRes = await upsertProject({ ...proj, imageUrl: up.asset.url }, actor);
    setQuickUploadingId(null);
    if (!saveRes.ok) return notify(saveRes.error || 'Error saving cover image', true);
    await refreshCms();
    notify(
      lang === 'ar'
        ? `تم تحديث صورة غلاف "${proj.titleAr}" مباشرة في الموقع.`
        : `Updated "${proj.titleEn}" cover live.`
    );
  };

  const handleToggleProjectPublished = async (proj: ProjectItem) => {
    const res = await upsertProject({ ...proj, isPublished: !proj.isPublished }, actor);
    if (!res.ok) return notify(res.error || 'Error updating status', true);
    await refreshCms();
    notify(
      lang === 'ar'
        ? proj.isPublished
          ? 'تم تحويل المشروع إلى مسودة.'
          : 'تم نشر المشروع مباشرة في معرض الأعمال.'
        : proj.isPublished
        ? 'Project set to draft.'
        : 'Project published live.'
    );
  };

  const handleSeedDraftTemplates = async () => {
    setSeedingTemplates(true);
    const res = await insertProjectDraftTemplates(actor);
    setSeedingTemplates(false);
    if (!res.ok) return notify(res.error || 'Error inserting templates', true);
    await refreshCms();
    notify(
      lang === 'ar'
        ? `تم إدراج ${res.count} قوالب مشاريع كمسودات غير منشورة للتعديل.`
        : `Inserted ${res.count} draft project templates for editing.`
    );
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    const res = await deleteProject(confirmDelete.id, actor);
    setConfirmDelete(null);
    if (!res.ok) return notify(res.error || 'Error deleting', true);
    await refreshCms();
    notify(lang === 'ar' ? 'تم حذف المشروع مباشرة.' : 'Project deleted live.');
  };

  const addGalleryImages = (urls: string[]) => {
    if (!editing || urls.length === 0) return;
    const existing = editing.galleryUrls || [];
    const merged = [...existing];
    for (const u of urls) {
      const clean = u.trim();
      if (clean && !merged.includes(clean)) {
        merged.push(clean);
      }
    }
    setEditing({ ...editing, galleryUrls: merged });
    setExtraGalleryDraft('');
  };

  const removeGalleryImage = (idx: number) => {
    if (!editing) return;
    const next = (editing.galleryUrls || []).filter((_, i) => i !== idx);
    setEditing({ ...editing, galleryUrls: next });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            {lang === 'ar' ? 'إدارة المشاريع ومعرض الأعمال' : 'Portfolio & Projects Management'}
          </h2>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            {lang === 'ar'
              ? 'إدارة المشاريع الحقيقية، معارض الصور المتعددة، المخرجات، وترتيب البروز في المعرض.'
              : 'Manage verified projects, multi-image galleries, deliverables, and Bento spotlight status.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={seedingTemplates}
            onClick={handleSeedDraftTemplates}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] px-3.5 py-2 text-xs font-semibold text-[#334155] dark:text-[#E2E8F0] hover:border-[#2D8CFF] disabled:opacity-60"
          >
            <span>
              {seedingTemplates
                ? lang === 'ar'
                  ? 'جارٍ الإدراج...'
                  : 'Inserting...'
                : lang === 'ar'
                ? 'إدراج قوالب مشاريع (مسودات)'
                : 'Insert Draft Templates'}
            </span>
          </button>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2D8CFF] px-4 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-4 w-4" />
            <span>{lang === 'ar' ? 'إضافة مشروع موثق' : 'Add Verified Project'}</span>
          </button>
        </div>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="rounded-xl border border-[#2D8CFF] bg-white dark:bg-[#0E1523] p-6 space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <input
              required
              placeholder="اسم المشروع (AR)"
              value={editing.titleAr}
              onChange={(e) => setEditing({ ...editing, titleAr: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
            <input
              required
              placeholder="Project Title (EN)"
              value={editing.titleEn}
              onChange={(e) => setEditing({ ...editing, titleEn: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <textarea
              rows={2}
              required
              placeholder="ملخص المشروع (AR)"
              value={editing.summaryAr}
              onChange={(e) => setEditing({ ...editing, summaryAr: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
            <textarea
              rows={2}
              required
              placeholder="Project Summary (EN)"
              value={editing.summaryEn}
              onChange={(e) => setEditing({ ...editing, summaryEn: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="block space-y-1 text-xs">
              <span className="text-[#475569] dark:text-[#CBD5E1]">{lang === 'ar' ? 'نطاق الفلتر' : 'Filter Category'}</span>
              <select
                value={editing.categorySlug || 'software'}
                onChange={(e) => {
                  const chosen = PROJECT_CATEGORY_OPTIONS.find((c) => c.slug === e.target.value);
                  setEditing({
                    ...editing,
                    categorySlug: e.target.value as ProjectCategorySlug,
                    categoryAr: chosen ? chosen.ar : editing.categoryAr,
                    categoryEn: chosen ? chosen.en : editing.categoryEn,
                  });
                }}
                className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
              >
                {PROJECT_CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.slug} value={opt.slug}>
                    {lang === 'ar' ? opt.ar : opt.en}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1 text-xs">
              <span className="text-[#475569] dark:text-[#CBD5E1]">{lang === 'ar' ? 'تسمية التصنيف (AR)' : 'Label (AR)'}</span>
              <input
                value={editing.categoryAr}
                onChange={(e) => setEditing({ ...editing, categoryAr: e.target.value })}
                className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="text-[#475569] dark:text-[#CBD5E1]">{lang === 'ar' ? 'تسمية التصنيف (EN)' : 'Label (EN)'}</span>
              <input
                value={editing.categoryEn}
                onChange={(e) => setEditing({ ...editing, categoryEn: e.target.value })}
                className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <textarea
              rows={2}
              placeholder="التحدي التشغيلي (AR)"
              value={editing.challengeAr}
              onChange={(e) => setEditing({ ...editing, challengeAr: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
            <textarea
              rows={2}
              placeholder="Operational Challenge (EN)"
              value={editing.challengeEn}
              onChange={(e) => setEditing({ ...editing, challengeEn: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
            <textarea
              rows={2}
              placeholder="الحل الهندسي والتنفيذ (AR)"
              value={editing.solutionAr}
              onChange={(e) => setEditing({ ...editing, solutionAr: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
            <textarea
              rows={2}
              placeholder="Engineering Solution (EN)"
              value={editing.solutionEn}
              onChange={(e) => setEditing({ ...editing, solutionEn: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
            <textarea
              rows={2}
              placeholder="المخرجات التقنية — افصل بفاصلة أو سطر جديد (AR)"
              value={(editing.deliverablesAr || []).join('\n')}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  deliverablesAr: e.target.value.split(/[\n,،]+/).map((s) => s.trim()),
                })
              }
              className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
            <textarea
              rows={2}
              placeholder="Key Deliverables — comma or new line separated (EN)"
              value={(editing.deliverablesEn || []).join('\n')}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  deliverablesEn: e.target.value.split(/[\n,]+/).map((s) => s.trim()),
                })
              }
              className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
            <input
              placeholder="ملخص الأثر التشغيلي / النتيجة (AR)"
              value={editing.impactSummaryAr || ''}
              onChange={(e) => setEditing({ ...editing, impactSummaryAr: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
            <input
              placeholder="Operational Outcome / Impact Summary (EN)"
              value={editing.impactSummaryEn || ''}
              onChange={(e) => setEditing({ ...editing, impactSummaryEn: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <input
              placeholder="Slug"
              value={editing.slug}
              onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-xs font-mono-tabular focus:outline-none focus:border-[#2D8CFF]"
            />
            <input
              placeholder="اسم العميل (اختياري)"
              value={editing.clientName || ''}
              onChange={(e) => setEditing({ ...editing, clientName: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-xs focus:outline-none focus:border-[#2D8CFF]"
            />
            <input
              placeholder="السنة (Year)"
              value={editing.completionYear || ''}
              onChange={(e) => setEditing({ ...editing, completionYear: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-xs font-mono-tabular focus:outline-none focus:border-[#2D8CFF]"
            />
          </div>

          <ImageSlotField
            labelAr="الصورة الرئيسية للمشروع"
            labelEn="Project Cover Image"
            value={editing.imageUrl}
            onChange={(url) => setEditing({ ...editing, imageUrl: url })}
            category="projects"
            actor={actor}
            notify={notify}
          />

          {/* Additional Gallery Images */}
          <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#111A2B] p-4 space-y-3">
            <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {lang === 'ar'
                ? `معرض الصور الإضافية (${(editing.galleryUrls || []).length})`
                : `Project Gallery Images (${(editing.galleryUrls || []).length})`}
            </p>

            {(editing.galleryUrls || []).length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {(editing.galleryUrls || []).map((gUrl, idx) => (
                  <div
                    key={`${gUrl}-${idx}`}
                    className="relative overflow-hidden rounded-lg border border-[#E2E8F0] dark:border-white/[0.1] bg-white dark:bg-[#0B1220]"
                  >
                    <SafeImage src={gUrl} alt="" className="aspect-[4/3] w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeGalleryImage(idx)}
                      className="absolute top-1.5 end-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-white hover:bg-[#DC2626]"
                    >
                      {lang === 'ar' ? 'حذف' : 'Remove'}
                    </button>
                  </div>
                ))}
              </div>
            )}

            <ImageSlotField
              labelAr="إضافة صور متعددة لمعرض المشروع مباشرة من الاستوديو"
              labelEn="Add Multiple Photos to Project Gallery"
              value={extraGalleryDraft}
              onChange={(url) => addGalleryImages([url])}
              onMultiUpload={(urls) => addGalleryImages(urls)}
              multiple
              category="projects"
              actor={actor}
              notify={notify}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#E2E8F0] dark:border-white/[0.08]">
            <div className="flex flex-wrap items-center gap-5">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                <input
                  type="checkbox"
                  checked={editing.isPublished}
                  onChange={(e) => setEditing({ ...editing, isPublished: e.target.checked })}
                />
                <span>{lang === 'ar' ? 'نشر في الموقع العام' : 'Publish on public site'}</span>
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1D72E8] dark:text-[#38BDF8]">
                <input
                  type="checkbox"
                  checked={Boolean(editing.isFeatured)}
                  onChange={(e) => setEditing({ ...editing, isFeatured: e.target.checked })}
                />
                <span>{lang === 'ar' ? 'تمييز في صدارة المعرض (Featured)' : 'Spotlight Featured'}</span>
              </label>
            </div>

            <div className="flex gap-2">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 text-xs text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white">
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
              <button type="submit" className="rounded-lg bg-[#061322] dark:bg-[#1D72E8] hover:bg-[#0E2440] dark:hover:bg-[#155CC0] px-5 py-2 text-xs font-semibold text-white transition-colors">
                {lang === 'ar' ? 'حفظ' : 'Save'}
              </button>
            </div>
          </div>
        </form>
      )}

      {projects.length === 0 ? (
        <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            {lang === 'ar' ? 'لا توجد مشاريع مضافة بعد في قاعدة البيانات' : 'No projects added in database yet'}
          </p>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] max-w-md mx-auto leading-relaxed">
            {lang === 'ar'
              ? 'تم إخفاء أي مشاريع تجريبية من الموقع العام. أضف مشاريعك الحقيقية من هنا لتظهر مباشرة في معرض الأعمال مع كامل صلاحيات التعديل والنشر والحذف.'
              : 'Placeholder projects are hidden from the public site. Add your real projects here with full edit, publish, and delete control.'}
          </p>
        </div>
      ) : (
        <>
          {/* Mobile-friendly project cards with direct Edit / Publish / Delete controls */}
          <div className="space-y-3 md:hidden">
            {projects.map((p) => (
              <div
                key={p.id}
                className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-4 space-y-3"
              >
                <div className="flex items-start gap-3">
                  <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-[#E2E8F0] dark:border-white/[0.1] bg-[#040E1A]">
                    <SafeImage src={p.imageUrl} alt={p.titleAr} className="h-full w-full object-cover" />
                    {quickUploadingId === p.id && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                        <Loader2 className="h-4 w-4 animate-spin text-white" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="font-semibold text-sm text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
                      {lang === 'ar' ? p.titleAr : p.titleEn}
                    </p>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {lang === 'ar' ? p.categoryAr : p.categoryEn}
                    </p>
                    <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-[#1D72E8] dark:text-[#38BDF8]">
                      <Camera className="h-3 w-3" />
                      <span>{lang === 'ar' ? 'تغيير الغلاف' : 'Change cover'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        disabled={quickUploadingId === p.id}
                        onChange={(e) => void handleQuickProjectCover(p, e)}
                      />
                    </label>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0] dark:border-white/[0.06]">
                  <button
                    type="button"
                    onClick={() => void handleToggleProjectPublished(p)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      p.isPublished
                        ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-100 dark:bg-white/[0.08] text-[#64748B] dark:text-[#94A3B8]'
                    }`}
                  >
                    {p.isPublished ? (lang === 'ar' ? 'منشور' : 'Published') : (lang === 'ar' ? 'مسودة' : 'Draft')}
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setExtraGalleryDraft('');
                        setEditing(p);
                      }}
                      className="rounded-lg border border-[#2D8CFF]/40 bg-[#2D8CFF]/10 px-3 py-1.5 text-xs font-semibold text-[#2D8CFF]"
                    >
                      {lang === 'ar' ? 'تعديل' : 'Edit'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(p)}
                      className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-500"
                    >
                      {lang === 'ar' ? 'حذف' : 'Delete'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop project table */}
          <div className="hidden md:block overflow-x-auto rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523]">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="border-b border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#0B1220] text-xs text-[#64748B] dark:text-[#94A3B8]">
                <tr>
                  <th className="px-4 py-3 text-start">{lang === 'ar' ? 'الغلاف والمشروع' : 'Cover & Project'}</th>
                  <th className="px-4 py-3 text-start">{lang === 'ar' ? 'التخصص' : 'Category'}</th>
                  <th className="px-4 py-3 text-start">{lang === 'ar' ? 'الحالة' : 'Status'}</th>
                  <th className="px-4 py-3 text-end">{lang === 'ar' ? 'إجراءات' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-white/[0.06]">
                {projects.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F8FAFC] dark:hover:bg-white/[0.03]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="relative h-11 w-16 shrink-0 overflow-hidden rounded-lg border border-[#E2E8F0] dark:border-white/[0.1] bg-[#040E1A]">
                          <SafeImage src={p.imageUrl} alt={p.titleAr} className="h-full w-full object-cover" />
                          {quickUploadingId === p.id && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                              <Loader2 className="h-4 w-4 animate-spin text-white" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                              {lang === 'ar' ? p.titleAr : p.titleEn}
                            </span>
                            {p.isFeatured && (
                              <span className="text-[11px] font-semibold text-[#1D72E8] dark:text-[#38BDF8]">
                                ({lang === 'ar' ? 'مميز' : 'Featured'})
                              </span>
                            )}
                          </div>
                          <label className="mt-0.5 inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-[#1D72E8] dark:text-[#38BDF8] hover:underline">
                            <Camera className="h-3 w-3" />
                            <span>{lang === 'ar' ? 'تغيير الغلاف من الاستوديو' : 'Change cover from studio'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="sr-only"
                              disabled={quickUploadingId === p.id}
                              onChange={(e) => void handleQuickProjectCover(p, e)}
                            />
                          </label>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#475569] dark:text-[#CBD5E1]">
                      {lang === 'ar' ? p.categoryAr : p.categoryEn}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <button
                        type="button"
                        onClick={() => void handleToggleProjectPublished(p)}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          p.isPublished
                            ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/25'
                            : 'bg-slate-100 dark:bg-white/[0.08] text-[#64748B] dark:text-[#94A3B8] hover:bg-slate-200 dark:hover:bg-white/[0.14]'
                        }`}
                      >
                        {p.isPublished ? (lang === 'ar' ? 'منشور' : 'Published') : (lang === 'ar' ? 'مسودة' : 'Draft')}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-end space-x-2 space-x-reverse">
                      <button
                        type="button"
                        onClick={() => {
                          setExtraGalleryDraft('');
                          setEditing(p);
                        }}
                        className="text-xs text-[#2D8CFF] font-semibold hover:underline"
                      >
                        {lang === 'ar' ? 'تعديل' : 'Edit'}
                      </button>
                      <button type="button" onClick={() => setConfirmDelete(p)} className="text-xs text-[#DC2626] dark:text-rose-400 font-semibold hover:underline">
                        {lang === 'ar' ? 'حذف' : 'Delete'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[#E2E8F0] dark:border-white/[0.1] bg-white dark:bg-[#0E1523] p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">{lang === 'ar' ? 'تأكيد الحذف' : 'Confirm Delete'}</h3>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">{confirmDelete.titleAr}</p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmDelete(null)} className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] px-4 py-2 text-xs text-[#475569] dark:text-[#CBD5E1]">
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
              <button type="button" onClick={handleDelete} className="rounded-lg bg-[#DC2626] px-4 py-2 text-xs text-white">
                {lang === 'ar' ? 'حذف' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* 4. FAQ MANAGEMENT */
export const FaqModule: React.FC<ModuleSharedProps> = ({ actor, notify }) => {
  const { lang, faqs, refreshCms } = useApp();
  const [editing, setEditing] = useState<FaqItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<FaqItem | null>(null);

  const openNew = () => {
    setEditing({
      id: crypto.randomUUID(),
      questionAr: '',
      questionEn: '',
      answerAr: '',
      answerEn: '',
      sortOrder: faqs.length + 1,
      isPublished: true,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const res = await upsertFaq(editing, actor);
    if (!res.ok) return notify(res.error || 'Error saving FAQ', true);
    setEditing(null);
    await refreshCms();
    notify(lang === 'ar' ? 'تم حفظ السؤال.' : 'FAQ saved.');
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    const res = await deleteFaq(confirmDelete.id, actor);
    setConfirmDelete(null);
    if (!res.ok) return notify(res.error || 'Delete failed', true);
    await refreshCms();
    notify(lang === 'ar' ? 'تم الحذف.' : 'FAQ deleted.');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">{lang === 'ar' ? 'إدارة الأسئلة الشائعة' : 'FAQ Management'}</h2>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#2D8CFF] px-4 py-2 text-xs font-semibold text-white"
        >
          <Plus className="h-4 w-4" />
          <span>{lang === 'ar' ? 'إضافة سؤال' : 'Add FAQ'}</span>
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="rounded-xl border border-[#2D8CFF] bg-white dark:bg-[#0E1523] p-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <input
              required
              placeholder="السؤال (AR)"
              value={editing.questionAr}
              onChange={(e) => setEditing({ ...editing, questionAr: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
            <input
              required
              placeholder="Question (EN)"
              value={editing.questionEn}
              onChange={(e) => setEditing({ ...editing, questionEn: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <textarea
              required
              rows={3}
              placeholder="الإجابة (AR)"
              value={editing.answerAr}
              onChange={(e) => setEditing({ ...editing, answerAr: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
            <textarea
              required
              rows={3}
              placeholder="Answer (EN)"
              value={editing.answerEn}
              onChange={(e) => setEditing({ ...editing, answerEn: e.target.value })}
              className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 text-xs text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white">
              {lang === 'ar' ? 'إلغاء' : 'Cancel'}
            </button>
            <button type="submit" className="rounded-lg bg-[#061322] dark:bg-[#1D72E8] hover:bg-[#0E2440] dark:hover:bg-[#155CC0] px-5 py-2 text-xs font-semibold text-white transition-colors">
              {lang === 'ar' ? 'حفظ' : 'Save'}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {faqs.map((f) => (
          <div key={f.id} className="flex items-start justify-between gap-4 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-5">
            <div className="space-y-1">
              <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">{lang === 'ar' ? f.questionAr : f.questionEn}</p>
              <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">{lang === 'ar' ? f.answerAr : f.answerEn}</p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button type="button" onClick={() => setEditing(f)} className="text-xs font-semibold text-[#2D8CFF] hover:underline">
                {lang === 'ar' ? 'تعديل' : 'Edit'}
              </button>
              <button type="button" onClick={() => setConfirmDelete(f)} className="text-xs font-semibold text-[#DC2626] dark:text-rose-400 hover:underline">
                {lang === 'ar' ? 'حذف' : 'Delete'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setConfirmDelete(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-[#E2E8F0] dark:border-white/[0.1] bg-white dark:bg-[#0E1523] p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">{lang === 'ar' ? 'تأكيد الحذف' : 'Confirm Delete'}</h3>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              {lang === 'ar' ? confirmDelete.questionAr : confirmDelete.questionEn}
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmDelete(null)} className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] px-4 py-2 text-xs text-[#475569] dark:text-[#CBD5E1]">
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
              <button type="button" onClick={handleDelete} className="rounded-lg bg-[#DC2626] px-4 py-2 text-xs text-white">
                {lang === 'ar' ? 'حذف' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* 5. MEDIA LIBRARY */
export const MediaModule: React.FC<ModuleSharedProps> = ({ actor, notify }) => {
  const { lang, media, refreshCms } = useApp();
  const [uploading, setUploading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    const res = await uploadMediaFile(file, 'uploads', 'Uploaded via Admin', actor);
    setUploading(false);
    if (!res.ok) return notify(res.error || 'Upload failed', true);
    await refreshCms();
    notify(lang === 'ar' ? 'تم رفع الصورة بنجاح.' : 'Image uploaded.');
  };

  const copyUrl = async (id: string, url: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const area = document.createElement('textarea');
        area.value = url;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        document.body.removeChild(area);
      }
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      notify(
        lang === 'ar'
          ? 'تعذر النسخ التلقائي داخل هذا المتصفح. يمكنك نسخ الرابط يدوياً.'
          : 'Unable to copy automatically in this browser context.',
        true
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">{lang === 'ar' ? 'مكتبة الوسائط' : 'Media Library'}</h2>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">JPEG, PNG, WebP, AVIF · Max 5 MB</p>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#2D8CFF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1A6ED8]">
          <Upload className="h-4 w-4" />
          <span>{uploading ? '...' : lang === 'ar' ? 'رفع صورة جديدة' : 'Upload Image'}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="sr-only"
            onChange={handleFileChange}
            disabled={uploading}
          />
        </label>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {media.map((m) => (
          <div key={m.id} className="overflow-hidden rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523]">
            <div className="aspect-[16/10] bg-[#061322]">
              <SafeImage src={m.url} alt={m.name} className="h-full w-full object-cover" />
            </div>
            <div className="p-4 space-y-2">
              <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">{m.name}</p>
              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">{m.licenseNote}</p>
              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => copyUrl(m.id, m.url)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2D8CFF] hover:underline cursor-pointer"
                >
                  {copiedId === m.id ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedId === m.id ? (lang === 'ar' ? 'تم النسخ' : 'Copied') : (lang === 'ar' ? 'نسخ المسار' : 'Copy URL')}</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await deleteMediaAsset(m.id, m.url, actor);
                    if (!res.ok) return notify(res.error || 'Delete failed', true);
                    await refreshCms();
                    notify(lang === 'ar' ? 'تم حذف الملف من مكتبة الوسائط.' : 'Media asset deleted.');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-rose-500 hover:underline cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{lang === 'ar' ? 'حذف' : 'Delete'}</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* 6. INQUIRIES */
export const InquiriesModule: React.FC<ModuleSharedProps & { inquiries: InquiryItem[] }> = ({
  actor,
  notify,
  refreshPrivate,
  inquiries,
}) => {
  const { lang } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | InquiryStatus>('all');

  const filtered = inquiries.filter((item) => {
    const matchStatus = statusFilter === 'all' || item.status === statusFilter;
    const q = search.toLowerCase();
    const matchText =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.email.toLowerCase().includes(q) ||
      item.message.toLowerCase().includes(q);
    return matchStatus && matchText;
  });

  const changeStatus = async (id: string, status: InquiryStatus) => {
    const res = await updateInquiryStatus(id, status, actor);
    if (!res.ok) return notify(res.error || 'Update failed', true);
    await refreshPrivate();
    notify(lang === 'ar' ? 'تم تحديث حالة الاستفسار.' : 'Inquiry status updated.');
  };

  const handleRemove = async (id: string) => {
    const res = await deleteInquiry(id, actor);
    if (!res.ok) return notify(res.error || 'Delete failed', true);
    await refreshPrivate();
    notify(lang === 'ar' ? 'تم حذف الاستفسار.' : 'Inquiry removed.');
  };

  const escapeCsvCell = (raw: string | undefined) => {
    const val = String(raw ?? '').replace(/\r?\n/g, ' ');
    const safe = /^[=+\-@\t\r]/.test(val) ? `'${val}` : val;
    return `"${safe.replace(/"/g, '""')}"`;
  };

  const handleExportCsv = () => {
    const headers = ['ID', 'Name', 'Email', 'Phone', 'Company', 'Services', 'Status', 'CreatedAt', 'Message'];
    const rows = filtered.map((inq) =>
      [
        escapeCsvCell(inq.id),
        escapeCsvCell(inq.name),
        escapeCsvCell(inq.email),
        escapeCsvCell(inq.phone),
        escapeCsvCell(inq.company),
        escapeCsvCell(inq.serviceSlug),
        escapeCsvCell(inq.status),
        escapeCsvCell(inq.createdAt),
        escapeCsvCell(inq.message),
      ].join(',')
    );
    const csvContent = `\uFEFF${headers.join(',')}\n${rows.join('\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inquiries_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">{lang === 'ar' ? 'استفسارات العملاء' : 'Client Inquiries'}</h2>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-[#64748B] dark:text-[#94A3B8] absolute top-2.5 start-3" />
            <input
              type="search"
              placeholder={lang === 'ar' ? 'بحث بالاسم أو البريد...' : 'Search inquiries...'}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] ps-9 pe-3 py-2 text-xs focus:outline-none focus:border-[#2D8CFF]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | InquiryStatus)}
            className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-xs focus:outline-none focus:border-[#2D8CFF]"
          >
            <option value="all">{lang === 'ar' ? 'كل الحالات' : 'All'}</option>
            <option value="new">{lang === 'ar' ? 'جديد' : 'New'}</option>
            <option value="in_review">{lang === 'ar' ? 'قيد المراجعة' : 'In Review'}</option>
            <option value="resolved">{lang === 'ar' ? 'تمت المعالجة' : 'Resolved'}</option>
            <option value="archived">{lang === 'ar' ? 'مؤرشف' : 'Archived'}</option>
          </select>
          {filtered.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] px-3 py-2 text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] hover:border-[#1D72E8]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{lang === 'ar' ? 'تصدير CSV' : 'Export CSV'}</span>
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-10 text-center text-sm text-[#64748B] dark:text-[#94A3B8]">
          {lang === 'ar' ? 'لا توجد استفسارات مطابقة حالياً.' : 'No matching inquiries yet.'}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((inq) => (
            <div key={inq.id} className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {inq.name} {inq.company ? `· ${inq.company}` : ''}
                  </p>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {inq.email} {inq.phone ? `· ${inq.phone}` : ''} ·{' '}
                    <span className="font-mono-tabular">{new Date(inq.createdAt).toLocaleDateString()}</span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={inq.status}
                    onChange={(e) => changeStatus(inq.id, e.target.value as InquiryStatus)}
                    className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-[#F8FAFC] dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-2.5 py-1.5 text-xs font-medium focus:outline-none focus:border-[#2D8CFF]"
                  >
                    <option value="new">{lang === 'ar' ? 'جديد' : 'New'}</option>
                    <option value="in_review">{lang === 'ar' ? 'قيد المراجعة' : 'In Review'}</option>
                    <option value="resolved">{lang === 'ar' ? 'تمت المعالجة' : 'Resolved'}</option>
                    <option value="archived">{lang === 'ar' ? 'مؤرشف' : 'Archived'}</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => handleRemove(inq.id)}
                    aria-label="Delete inquiry"
                    className="rounded-lg p-1.5 text-[#DC2626] dark:text-rose-400 hover:bg-red-50 dark:hover:bg-rose-500/15"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <p className="text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed whitespace-pre-line">{inq.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* 7. SEO MANAGEMENT */
export const SeoModule: React.FC<ModuleSharedProps> = ({ actor, notify }) => {
  const { lang, seo, refreshCms } = useApp();
  const [items, setItems] = useState<SeoMetaItem[]>(seo);

  useEffect(() => {
    setItems(seo);
  }, [seo]);

  const handleSaveItem = async (item: SeoMetaItem) => {
    const res = await saveSeoMeta(item, actor);
    if (!res.ok) return notify(res.error || 'Error saving SEO', true);
    await refreshCms();
    notify(lang === 'ar' ? `تم تحديث SEO لمسار ${item.routePath}` : `Saved SEO for ${item.routePath}`);
  };

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">{lang === 'ar' ? 'إدارة محركات البحث (SEO)' : 'SEO Metadata'}</h2>
      <div className="space-y-4">
        {items.map((item, idx) => (
          <div key={item.id} className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-mono-tabular text-xs font-bold text-[#2D8CFF] dark:text-[#38BDF8]">{item.routePath}</span>
              <button
                type="button"
                onClick={() => handleSaveItem(item)}
                className="rounded-lg bg-[#061322] dark:bg-[#1D72E8] hover:bg-[#0E2440] dark:hover:bg-[#155CC0] px-4 py-1.5 text-xs font-semibold text-white transition-colors"
              >
                {lang === 'ar' ? 'حفظ المسار' : 'Save Route SEO'}
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                value={item.titleAr}
                onChange={(e) => {
                  const copy = [...items];
                  copy[idx] = { ...item, titleAr: e.target.value };
                  setItems(copy);
                }}
                placeholder="Meta Title (AR)"
                className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-xs focus:outline-none focus:border-[#2D8CFF]"
              />
              <input
                value={item.titleEn}
                onChange={(e) => {
                  const copy = [...items];
                  copy[idx] = { ...item, titleEn: e.target.value };
                  setItems(copy);
                }}
                placeholder="Meta Title (EN)"
                className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-xs focus:outline-none focus:border-[#2D8CFF]"
              />
              <textarea
                rows={2}
                value={item.descriptionAr}
                onChange={(e) => {
                  const copy = [...items];
                  copy[idx] = { ...item, descriptionAr: e.target.value };
                  setItems(copy);
                }}
                placeholder="Meta Description (AR)"
                className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-xs focus:outline-none focus:border-[#2D8CFF]"
              />
              <textarea
                rows={2}
                value={item.descriptionEn}
                onChange={(e) => {
                  const copy = [...items];
                  copy[idx] = { ...item, descriptionEn: e.target.value };
                  setItems(copy);
                }}
                placeholder="Meta Description (EN)"
                className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-xs focus:outline-none focus:border-[#2D8CFF]"
              />
            </div>
            <ImageSlotField
              labelAr="صورة المشاركة الاجتماعية (OpenGraph)"
              labelEn="OpenGraph Share Image"
              value={item.ogImageUrl}
              onChange={(url) => {
                const copy = [...items];
                copy[idx] = { ...item, ogImageUrl: url };
                setItems(copy);
              }}
              category="seo"
              actor={actor}
              notify={notify}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

/* 8. SITE SETTINGS + THEME MODE + SUPABASE LINK */
export const SettingsModule: React.FC<ModuleSharedProps> = ({ actor, notify }) => {
  const { lang, settings, refreshCms } = useApp();
  const [draft, setDraft] = useState<SiteSettings>(settings);
  const [dirty, setDirty] = useState(false);
  const existing = getSupabaseConfig();
  const [sbUrl, setSbUrl] = useState(existing.url);
  const [sbKey, setSbKey] = useState(existing.anonKey);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    if (!dirty) {
      setDraft(settings);
    }
  }, [settings, dirty]);

  const updateSetting = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) => {
    setDirty(true);
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleInstantThemeChange = async (mode: ThemeMode) => {
    const nextDraft: SiteSettings = { ...draft, themeMode: mode };
    setDraft(nextDraft);
    const res = await saveSiteSettings(nextDraft, actor);
    if (!res.ok) return notify(res.error || 'Error saving theme', true);
    setDirty(false);
    notify(
      lang === 'ar'
        ? mode === 'always-dark'
          ? 'تم تفعيل الوضع الليلي الدائم وتطبيقه فوراً على الموقع.'
          : mode === 'always-light'
          ? 'تم تفعيل الوضع الفاتح الدائم وتطبيقه فوراً على الموقع.'
          : 'تم تفعيل الوضع التلقائي حسب إعدادات هاتف وجهاز الزائر.'
        : 'Site appearance policy updated live.'
    );
  };

  const handleInstantShowThemeToggleChange = async (nextShow: boolean) => {
    const nextDraft: SiteSettings = { ...draft, showThemeToggle: nextShow };
    setDraft(nextDraft);
    const res = await saveSiteSettings(nextDraft, actor);
    if (!res.ok) return notify(res.error || 'Error updating toggle visibility', true);
    setDirty(false);
    notify(
      lang === 'ar'
        ? nextShow
          ? 'تم إظهار زر تبديل الوضع للزوار في الشريط العلوي مباشرة.'
          : 'تم إخفاء زر تبديل الوضع عن الزوار في الموقع مباشرة.'
        : nextShow
        ? 'Visitor theme toggle button enabled live.'
        : 'Visitor theme toggle button hidden live.'
    );
  };

  const handleInstantLogoSave = async (nextUrl: string) => {
    const nextDraft: SiteSettings = { ...draft, logoUrl: nextUrl };
    setDraft(nextDraft);
    const res = await saveSiteSettings(nextDraft, actor);
    if (!res.ok) return notify(res.error || 'Error saving logo', true);
    setDirty(false);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await saveSiteSettings(draft, actor);
    if (!res.ok) return notify(res.error || 'Error saving settings', true);
    setDirty(false);
    notify(lang === 'ar' ? 'تم حفظ إعدادات الموقع وتطبيقها فوراً.' : 'Site settings updated live.');
  };

  const handleConnectSupabase = (e: React.FormEvent) => {
    e.preventDefault();
    const res = saveSupabaseRuntimeConfig(sbUrl, sbKey);
    if (!res.ok) return notify(res.error || 'Invalid Supabase credentials', true);
    void refreshCms();
    notify(lang === 'ar' ? 'تم ربط مشروع Supabase بنجاح.' : 'Supabase connected.');
  };

  const handlePushSeed = async () => {
    setSeeding(true);
    const res = await seedInitialContentToSupabase(actor);
    setSeeding(false);
    if (!res.ok) return notify(res.error || 'Seed failed', true);
    await refreshCms();
    notify(lang === 'ar' ? 'تم رفع الخدمات الثماني والمحتوى إلى Supabase.' : 'Seeded default data to Supabase.');
  };

  return (
    <div className="space-y-8">
      {/* Executive Appearance & Dark/Light Mode Startup Policy */}
      <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-6 space-y-5">
        <div>
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            {lang === 'ar' ? 'مظهر الموقع العام والوضع الليلي / الفاتح' : 'Public Site Appearance & Theme Policy'}
          </h2>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
            {lang === 'ar'
              ? 'اختر الوضع الذي يفتتح به الموقع العام للزوار — يُحفظ ويُطبّق لحظياً بشكل مستقل عن مظهر لوحة التحكم.'
              : 'Select how the public website opens for visitors — saved and applied live independently from the Admin portal theme.'}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {(
            [
              {
                id: 'always-light' as ThemeMode,
                icon: <Sun className="h-5 w-5" />,
                titleAr: 'دائم بالوضع الفاتح',
                titleEn: 'Always Light',
                descAr: 'يفتح الموقع دائماً باللون الفاتح المشرق لجميع الزوار.',
                descEn: 'Always opens in bright executive light mode.',
                previewBg: 'bg-white border-slate-200',
                previewBar: 'bg-[#1D72E8]',
              },
              {
                id: 'always-dark' as ThemeMode,
                icon: <Moon className="h-5 w-5" />,
                titleAr: 'دائم بالوضع الليلي',
                titleEn: 'Always Dark',
                descAr: 'يفتح الموقع دائماً بالوضع الليلي الكحلي الفاخر.',
                descEn: 'Always opens in midnight sapphire dark mode.',
                previewBg: 'bg-[#061326] border-[#1D72E8]/40',
                previewBar: 'bg-[#38BDF8]',
              },
              {
                id: 'system' as ThemeMode,
                icon: <Monitor className="h-5 w-5" />,
                titleAr: 'حسب إعدادات الهاتف / الجهاز',
                titleEn: 'Follow User Device',
                descAr: 'يتكيّف تلقائياً مع الوضع الفاتح أو الليلي في هاتف الزائر مع زر تبديل اختياري.',
                descEn: 'Matches visitor phone/OS preference automatically with an optional navbar toggle.',
                previewBg: 'bg-gradient-to-r from-white via-white to-[#061326] border-slate-300',
                previewBar: 'bg-[#1D72E8]',
              },
            ]
          ).map((opt) => {
            const active = (draft.themeMode || 'always-light') === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => void handleInstantThemeChange(opt.id)}
                className={`group rounded-2xl border p-4 text-start transition-all ${
                  active
                    ? 'border-[#1D72E8] bg-[#EFF6FF] dark:bg-[#1D72E8]/15 ring-2 ring-[#1D72E8]/25 shadow-sm'
                    : 'border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#111A2B] hover:border-[#94A3B8] hover:bg-white dark:hover:bg-[#162136]'
                }`}
              >
                <div className={`mb-3 h-12 w-full rounded-lg border p-2 flex items-end justify-between ${opt.previewBg}`}>
                  <span className={`h-2 w-12 rounded-full ${opt.previewBar}`} />
                  {active && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1D72E8] text-white">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className={active ? 'text-[#1D72E8] dark:text-[#38BDF8]' : 'text-[#475569] dark:text-[#94A3B8]'}>{opt.icon}</span>
                  <span className={`text-xs font-bold ${active ? 'text-[#0E4399] dark:text-white' : 'text-[#0F172A] dark:text-[#E2E8F0]'}`}>
                    {lang === 'ar' ? opt.titleAr : opt.titleEn}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
                  {lang === 'ar' ? opt.descAr : opt.descEn}
                </p>
              </button>
            );
          })}
        </div>

        {/* Toggle Visibility of Small Visitor Theme Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#111A2B] px-4 py-3.5">
          <div>
            <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {lang === 'ar'
                ? 'زر تبديل الوضع الصغير للزوار في الموقع'
                : 'Visitor Theme Toggle Button on Website'}
            </p>
            <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">
              {lang === 'ar'
                ? 'اسمح للزائر بالتبديل بين الوضع الفاتح والليلي أو أخفِ الزر ليظهر الموقع بالمظهر المحدد فقط.'
                : 'Allow visitors to switch between light and dark themes, or hide the button to enforce the selected policy.'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={draft.showThemeToggle !== false}
            onClick={() => void handleInstantShowThemeToggleChange(!(draft.showThemeToggle !== false))}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
              draft.showThemeToggle !== false ? 'bg-[#1D72E8]' : 'bg-slate-300 dark:bg-slate-600'
            }`}
          >
            <span
              className={`inline-block h-4.5 w-4.5 rounded-full bg-white shadow transition-transform ${
                draft.showThemeToggle !== false
                  ? lang === 'ar'
                    ? '-translate-x-5.5'
                    : 'translate-x-5.5'
                  : lang === 'ar'
                  ? '-translate-x-1'
                  : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>

      <form onSubmit={handleSaveSettings} className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">{lang === 'ar' ? 'إعدادات الموقع والهوية' : 'Site Settings'}</h2>
          <button type="submit" className="rounded-lg bg-[#2D8CFF] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1A6ED8]">
            {lang === 'ar' ? 'حفظ الإعدادات' : 'Save Settings'}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block space-y-1 text-xs">
            <span className="text-[#475569] dark:text-[#CBD5E1]">اسم الشركة (AR)</span>
            <input
              value={draft.companyNameAr}
              onChange={(e) => updateSetting('companyNameAr', e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
          </label>
          <label className="block space-y-1 text-xs">
            <span className="text-[#475569] dark:text-[#CBD5E1]">Company Name (EN)</span>
            <input
              value={draft.companyNameEn}
              onChange={(e) => updateSetting('companyNameEn', e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
          </label>
          <label className="block space-y-1 text-xs">
            <span className="text-[#475569] dark:text-[#CBD5E1]">البريد الإلكتروني</span>
            <input
              type="email"
              value={draft.email}
              onChange={(e) => updateSetting('email', e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
          </label>
          <label className="block space-y-1 text-xs">
            <span className="text-[#475569] dark:text-[#CBD5E1]">{lang === 'ar' ? 'رقم الهاتف / واتساب' : 'Phone / WhatsApp'}</span>
            <input
              value={draft.phone}
              onChange={(e) => updateSetting('phone', e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm font-mono-tabular focus:outline-none focus:border-[#2D8CFF]"
            />
          </label>
          <label className="block space-y-1 text-xs">
            <span className="text-[#475569] dark:text-[#CBD5E1]">الموقع (AR)</span>
            <input
              value={draft.locationAr}
              onChange={(e) => updateSetting('locationAr', e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
          </label>
          <label className="block space-y-1 text-xs">
            <span className="text-[#475569] dark:text-[#CBD5E1]">Location (EN)</span>
            <input
              value={draft.locationEn}
              onChange={(e) => updateSetting('locationEn', e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
          </label>
          <label className="block space-y-1 text-xs">
            <span className="text-[#475569] dark:text-[#CBD5E1]">الشعار النصي (AR)</span>
            <input
              value={draft.taglineAr}
              onChange={(e) => updateSetting('taglineAr', e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
          </label>
          <label className="block space-y-1 text-xs">
            <span className="text-[#475569] dark:text-[#CBD5E1]">Tagline (EN)</span>
            <input
              value={draft.taglineEn}
              onChange={(e) => updateSetting('taglineEn', e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-sm focus:outline-none focus:border-[#2D8CFF]"
            />
          </label>
          <label className="block space-y-1 text-xs">
            <span className="text-[#475569] dark:text-[#CBD5E1]">Facebook URL</span>
            <input
              dir="ltr"
              value={draft.facebookUrl}
              onChange={(e) => {
                updateSetting('facebookUrl', e.target.value);
                updateSetting('socialLinks', { ...(draft.socialLinks || {}), facebook: e.target.value });
              }}
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-xs font-mono-tabular focus:outline-none focus:border-[#2D8CFF]"
            />
          </label>
          <label className="block space-y-1 text-xs">
            <span className="text-[#475569] dark:text-[#CBD5E1]">Instagram URL</span>
            <input
              dir="ltr"
              value={draft.socialLinks?.instagram || ''}
              onChange={(e) =>
                updateSetting('socialLinks', { ...(draft.socialLinks || {}), instagram: e.target.value })
              }
              placeholder="https://instagram.com/..."
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-xs font-mono-tabular focus:outline-none focus:border-[#2D8CFF]"
            />
          </label>
          <label className="block space-y-1 text-xs">
            <span className="text-[#475569] dark:text-[#CBD5E1]">X / Twitter URL</span>
            <input
              dir="ltr"
              value={draft.socialLinks?.x || ''}
              onChange={(e) =>
                updateSetting('socialLinks', { ...(draft.socialLinks || {}), x: e.target.value })
              }
              placeholder="https://x.com/..."
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-xs font-mono-tabular focus:outline-none focus:border-[#2D8CFF]"
            />
          </label>
          <label className="block space-y-1 text-xs">
            <span className="text-[#475569] dark:text-[#CBD5E1]">LinkedIn URL</span>
            <input
              dir="ltr"
              value={draft.socialLinks?.linkedin || ''}
              onChange={(e) =>
                updateSetting('socialLinks', { ...(draft.socialLinks || {}), linkedin: e.target.value })
              }
              placeholder="https://linkedin.com/company/..."
              className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-xs font-mono-tabular focus:outline-none focus:border-[#2D8CFF]"
            />
          </label>
          <div>
            <ImageSlotField
              labelAr="شعار الشركة الرسمي (Logo)"
              labelEn="Company Brand Logo"
              value={draft.logoUrl}
              onChange={(url) => updateSetting('logoUrl', url)}
              onInstantSave={handleInstantLogoSave}
              category="branding"
              actor={actor}
              notify={notify}
            />
          </div>
          <div>
            <ImageSlotField
              labelAr="أيقونة المتصفح (Favicon)"
              labelEn="Browser Favicon"
              value={draft.faviconUrl || draft.logoUrl}
              onChange={(url) => updateSetting('faviconUrl', url)}
              onInstantSave={async (url) => {
                const nextDraft: SiteSettings = { ...draft, faviconUrl: url };
                setDraft(nextDraft);
                const res = await saveSiteSettings(nextDraft, actor);
                if (!res.ok) notify(res.error || 'Error saving favicon', true);
                else setDirty(false);
              }}
              category="branding"
              actor={actor}
              notify={notify}
            />
          </div>
        </div>

        {/* Section Visibility Toggles */}
        <div className="border-t border-[#E2E8F0] dark:border-white/[0.08] pt-5 space-y-3">
          <div className="flex items-center gap-2">
            <Eye className="h-4 w-4 text-[#1D72E8] dark:text-[#38BDF8]" />
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {lang === 'ar' ? 'إظهار وإخفاء أقسام الصفحة الرئيسية' : 'Homepage Section Visibility'}
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {(
              [
                { key: 'hero', ar: 'قسم الهيرو الرئيسي', en: 'Hero Section' },
                { key: 'about', ar: 'قسم من نحن والرؤية', en: 'About & Vision' },
                { key: 'services', ar: 'قسم الخدمات', en: 'Services Showcase' },
                { key: 'whyUs', ar: 'قسم لماذا نحن والمقارنة', en: 'Why Choose Us' },
                { key: 'approach', ar: 'قسم منهجية التنفيذ', en: 'Engineering Approach' },
                { key: 'projects', ar: 'قسم معرض المشاريع', en: 'Portfolio Projects' },
                { key: 'systems', ar: 'قسم المنصات والأنظمة', en: 'Connected Systems' },
                { key: 'faq', ar: 'قسم الأسئلة الشائعة', en: 'FAQ Accordion' },
                { key: 'startProject', ar: 'قسم ابدأ مشروعك (واتساب)', en: 'Start Project CTA' },
              ] as const
            ).map((sec) => {
              const currentVis = draft.sectionVisibility || {
                hero: true,
                about: true,
                services: true,
                whyUs: true,
                approach: true,
                projects: true,
                systems: true,
                faq: true,
                startProject: true,
              };
              const isVisible = currentVis[sec.key] !== false;
              return (
                <label
                  key={sec.key}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#111A2B] px-3.5 py-2.5 text-xs cursor-pointer"
                >
                  <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    {lang === 'ar' ? sec.ar : sec.en}
                  </span>
                  <input
                    type="checkbox"
                    checked={isVisible}
                    onChange={(e) => {
                      updateSetting('sectionVisibility', {
                        ...currentVis,
                        [sec.key]: e.target.checked,
                      });
                    }}
                    className="h-4 w-4 accent-[#1D72E8]"
                  />
                </label>
              );
            })}
          </div>
        </div>
      </form>

      {/* Supabase Live Connection Panel */}
      <form onSubmit={handleConnectSupabase} className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-[#2D8CFF]" />
            <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {lang === 'ar' ? 'ربط قاعدة بيانات Supabase المباشر' : 'Direct Supabase Connection'}
            </h3>
          </div>
          <span className="text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]">
            {isSupabaseConfigured()
              ? lang === 'ar'
                ? 'متصل'
                : 'Connected'
              : lang === 'ar'
              ? 'غير متصل'
              : 'Disconnected'}
          </span>
        </div>

        <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
          {lang === 'ar'
            ? 'أولاً نفّذ ملف supabase/schema.sql في محرر SQL بمشروعك، ثم أدخل رابط المشروع والمفتاح العام (Anon Key) هنا.'
            : 'Run supabase/schema.sql in your Supabase SQL Editor first, then enter your Project URL and Anon Key.'}
        </p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input
            type="url"
            placeholder="https://xxxxx.supabase.co"
            value={sbUrl}
            onChange={(e) => setSbUrl(e.target.value)}
            className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-xs font-mono-tabular focus:outline-none focus:border-[#2D8CFF]"
          />
          <input
            type="password"
            placeholder="Anon / Publishable Key"
            value={sbKey}
            onChange={(e) => setSbKey(e.target.value)}
            className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-2 text-xs font-mono-tabular focus:outline-none focus:border-[#2D8CFF]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="rounded-lg bg-[#061322] dark:bg-[#1D72E8] hover:bg-[#0E2440] dark:hover:bg-[#155CC0] px-4 py-2 text-xs font-semibold text-white transition-colors">
            {lang === 'ar' ? 'حفظ وتوصيل Supabase' : 'Save & Connect'}
          </button>
          {isSupabaseConfigured() && (
            <>
              <button
                type="button"
                onClick={handlePushSeed}
                disabled={seeding}
                className="rounded-lg border border-[#2D8CFF] px-4 py-2 text-xs font-semibold text-[#2D8CFF] dark:text-[#38BDF8]"
              >
                {seeding
                  ? '...'
                  : lang === 'ar'
                  ? 'مزامنة الخدمات الثماني للقاعدة'
                  : 'Push 8 Default Services to Supabase'}
              </button>
              <button
                type="button"
                onClick={() => {
                  clearSupabaseRuntimeConfig();
                  setSbUrl('');
                  setSbKey('');
                  void refreshCms();
                }}
                className="text-xs text-[#DC2626] dark:text-rose-400 hover:underline"
              >
                {lang === 'ar' ? 'فصل الاتصال' : 'Disconnect'}
              </button>
            </>
          )}
        </div>
      </form>
    </div>
  );
};

/* 9. ACTIVITY LOGS */
export const ActivityLogsModule: React.FC<{ logs: ActivityLogItem[] }> = ({ logs }) => {
  const { lang } = useApp();
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">{lang === 'ar' ? 'سجل النشاط الإداري' : 'Activity Logs'}</h2>
      {logs.length === 0 ? (
        <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-8 text-center text-sm text-[#64748B] dark:text-[#94A3B8]">
          {lang === 'ar' ? 'لم تُسجل عمليات إدارية بعد.' : 'No administrative actions recorded yet.'}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523]">
          <table className="w-full min-w-[600px] text-start text-xs">
            <thead className="border-b border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#0B1220] text-[#64748B] dark:text-[#94A3B8]">
              <tr>
                <th className="px-4 py-3 text-start">{lang === 'ar' ? 'الوقت' : 'Timestamp'}</th>
                <th className="px-4 py-3 text-start">{lang === 'ar' ? 'المسؤول' : 'Actor'}</th>
                <th className="px-4 py-3 text-start">{lang === 'ar' ? 'العملية' : 'Action'}</th>
                <th className="px-4 py-3 text-start">{lang === 'ar' ? 'التفاصيل' : 'Details'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-white/[0.06]">
              {logs.map((l) => (
                <tr key={l.id} className="hover:bg-[#F8FAFC] dark:hover:bg-white/[0.03]">
                  <td className="px-4 py-3 font-mono-tabular text-[#64748B] dark:text-[#94A3B8]">
                    {new Date(l.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                    {l.actorEmail} ({l.actorRole})
                  </td>
                  <td className="px-4 py-3 font-mono-tabular text-[#2D8CFF] dark:text-[#38BDF8]">{l.action}</td>
                  <td className="px-4 py-3 text-[#475569] dark:text-[#CBD5E1]">{l.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

/* 10. ADMIN USERS */
export const AdminUsersModule: React.FC<ModuleSharedProps & { admins: AdminProfile[] }> = ({
  actor,
  notify,
  refreshPrivate,
  admins,
}) => {
  const { lang } = useApp();

  const handleRole = async (id: string, role: AdminRole, isActive: boolean) => {
    const res = await updateAdminRole(id, role, isActive, actor);
    if (!res.ok) return notify(res.error || 'Error updating role', true);
    await refreshPrivate();
    notify(lang === 'ar' ? 'تم تحديث الصلاحية.' : 'Role updated.');
  };

  return (
    <div className="space-y-5">
      <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">{lang === 'ar' ? 'إدارة حسابات المديرين والصلاحيات' : 'Admin Users & Roles'}</h2>
      <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-5 text-xs text-[#475569] dark:text-[#CBD5E1] space-y-1">
        <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
          {lang === 'ar' ? 'حوكمة الأدوار (Owner · Admin · Editor)' : 'Role Governance (Owner · Admin · Editor)'}
        </p>
        <p>
          {lang === 'ar'
            ? 'لا يُسمح بإنشاء حساب Owner عبر التسجيل العام؛ تُضاف الحسابات المصرح لها عبر Supabase Auth وربطها في جدول admin_profiles.'
            : 'Public signup cannot assign Owner privileges; authorized staff are provisioned via Supabase Auth and admin_profiles.'}
        </p>
      </div>

      {admins.length === 0 ? (
        <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-8 text-center text-sm text-[#64748B] dark:text-[#94A3B8]">
          {lang === 'ar'
            ? 'يعرض جدول المديرين الفعلي بمجرد ربط Supabase Auth وإضافة الحسابات.'
            : 'Live administrator accounts appear here once Supabase Auth is linked.'}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523]">
          <table className="w-full min-w-[520px] text-start text-sm">
            <thead className="border-b border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#0B1220] text-xs text-[#64748B] dark:text-[#94A3B8]">
              <tr>
                <th className="px-4 py-3 text-start">{lang === 'ar' ? 'الاسم' : 'Name'}</th>
                <th className="px-4 py-3 text-start">{lang === 'ar' ? 'البريد' : 'Email'}</th>
                <th className="px-4 py-3 text-start">{lang === 'ar' ? 'الدور' : 'Role'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-white/[0.06]">
              {admins.map((u) => (
                <tr key={u.id} className="hover:bg-[#F8FAFC] dark:hover:bg-white/[0.03]">
                  <td className="px-4 py-3 font-medium text-[#0F172A] dark:text-[#F8FAFC]">{u.fullName}</td>
                  <td className="px-4 py-3 text-xs text-[#475569] dark:text-[#CBD5E1]">{u.email}</td>
                  <td className="px-4 py-3">
                    <select
                      disabled={actor.role !== 'Owner'}
                      value={u.role}
                      onChange={(e) => handleRole(u.id, e.target.value as AdminRole, u.isActive)}
                      className="rounded border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-2 py-1 text-xs focus:outline-none focus:border-[#2D8CFF]"
                    >
                      <option value="Owner">Owner</option>
                      <option value="Admin">Admin</option>
                      <option value="Editor">Editor</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
