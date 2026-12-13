import React, { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Box,
  Check,
  ChevronDown,
  Image as ImageIcon,
  Layers,
  Loader2,
  Monitor,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { ImageSlotField } from './ImageSlotField';
import { StudioAiCoachBar } from './StudioAiCoachBar';
import { preloadImageUrls } from '../../lib/imagePreload';
import {
  PRO_FOOTER_HERO_IMAGE_URL,
  PRO_FOOTER_HERO_MOBILE_IMAGE_URL,
  PRO_HERO_IMAGE_URL,
  PRO_HERO_MOBILE_IMAGE_URL,
} from '../../data/defaultSeed';
import type {
  AdminRole,
  FocalPointValue,
  FooterHeroMode,
  FooterLayout,
  HeroMobileHeight,
  HeroTextAlign,
  HeroVisualMode,
  PageContent,
} from '../../types/cms';

interface HeroFooterVisualStudioProps {
  lang: 'ar' | 'en';
  draft: PageContent;
  saving: boolean;
  actor: { email: string; role: AdminRole };
  notify: (msg: string, isError?: boolean) => void;
  onPatchDraft: (patch: Partial<PageContent>) => void;
  onInstantSave: (nextDraft: PageContent, successMessage?: string, silent?: boolean) => Promise<void>;
}

const FOCAL_GRID: { value: FocalPointValue; labelAr: string; labelEn: string }[] = [
  { value: 'left top', labelAr: 'أعلى يسار', labelEn: 'Top Left' },
  { value: 'center top', labelAr: 'أعلى وسط', labelEn: 'Top Center' },
  { value: 'right top', labelAr: 'أعلى يمين', labelEn: 'Top Right' },
  { value: 'left center', labelAr: 'وسط يسار', labelEn: 'Center Left' },
  { value: 'center center', labelAr: 'المنتصف', labelEn: 'Center' },
  { value: 'right center', labelAr: 'وسط يمين', labelEn: 'Center Right' },
  { value: 'left bottom', labelAr: 'أسفل يسار', labelEn: 'Bottom Left' },
  { value: 'center bottom', labelAr: 'أسفل وسط', labelEn: 'Bottom Center' },
  { value: 'right bottom', labelAr: 'أسفل يمين', labelEn: 'Bottom Right' },
];

const OVERLAY_SWATCHES = [
  { hex: '#040B16', ar: 'كحلي ليلي', en: 'Midnight Navy' },
  { hex: '#020617', ar: 'أسود سينمائي', en: 'Obsidian' },
  { hex: '#071D3B', ar: 'أزرق تقني', en: 'Tech Cobalt' },
  { hex: '#0F172A', ar: 'رمادي فحمي', en: 'Deep Slate' },
  { hex: '#0A192F', ar: 'ياقوتي داكن', en: 'Sapphire Dark' },
];

const HERO_DESKTOP_CURATED = [
  { url: PRO_HERO_IMAGE_URL, labelAr: 'المقر التقني (16:9)', labelEn: 'Executive HQ (16:9)' },
  { url: '/src/assets/images/hero_studio_centerpiece_1796852141384.jpg', labelAr: 'استوديو 3D الأساسي', labelEn: 'Studio Centerpiece' },
  { url: '/src/assets/images/digital_platform_showcase_1796945678659.jpg', labelAr: 'منظومة المنصات', labelEn: 'Digital Platform' },
  { url: '/src/assets/images/cta_tech_horizon_1796781055521.jpg', labelAr: 'الأفق التقني', labelEn: 'Tech Horizon' },
];

const HERO_MOBILE_CURATED = [
  { url: PRO_HERO_MOBILE_IMAGE_URL, labelAr: 'برج التقنية (9:16)', labelEn: 'Tech Tower (9:16)' },
  { url: PRO_FOOTER_HERO_MOBILE_IMAGE_URL, labelAr: 'الأفق المعماري (9:16)', labelEn: 'Skyline (9:16)' },
  { url: PRO_HERO_IMAGE_URL, labelAr: 'المقر التقني', labelEn: 'Executive HQ' },
  { url: '/src/assets/images/hero_studio_centerpiece_1796852141384.jpg', labelAr: 'خلفية 3D', labelEn: '3D Backdrop' },
];

const FOOTER_DESKTOP_CURATED = [
  { url: PRO_FOOTER_HERO_IMAGE_URL, labelAr: 'أفق معماري (16:9)', labelEn: 'Twilight Skyline (16:9)' },
  { url: '/src/assets/images/cta_tech_horizon_1796781055521.jpg', labelAr: 'الأفق الكلاسيكي', labelEn: 'Classic Horizon' },
  { url: PRO_HERO_IMAGE_URL, labelAr: 'المقر التقني', labelEn: 'Executive HQ' },
  { url: '/src/assets/images/service_network_datacenter_1796781054805.jpg', labelAr: 'مركز البيانات', labelEn: 'Data Center' },
];

const FOOTER_MOBILE_CURATED = [
  { url: PRO_FOOTER_HERO_MOBILE_IMAGE_URL, labelAr: 'الأفق المعماري (9:16)', labelEn: 'Twilight Skyline (9:16)' },
  { url: PRO_HERO_MOBILE_IMAGE_URL, labelAr: 'برج التقنية (9:16)', labelEn: 'Tech Tower (9:16)' },
  { url: PRO_FOOTER_HERO_IMAGE_URL, labelAr: 'أفق عريض', labelEn: 'Wide Horizon' },
  { url: '/src/assets/images/cta_tech_horizon_1796781055521.jpg', labelAr: 'الأفق الكلاسيكي', labelEn: 'Classic Horizon' },
];

function hexToRgba(hex: string, alpha: number): string {
  const cleaned = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return `rgba(4, 11, 22, ${alpha})`;
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

interface SliderControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  onChange: (val: number) => void;
}

const SliderControl: React.FC<SliderControlProps> = ({ label, value, min, max, unit, onChange }) => (
  <label className="block space-y-1.5 text-xs">
    <div className="flex items-center justify-between gap-2">
      <span className="font-semibold text-[#0F172A] dark:text-[#E2E8F0]">{label}</span>
      <span className="font-mono-tabular font-bold text-[#1D72E8] dark:text-[#38BDF8]">
        {value}
        {unit}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full accent-[#2D8CFF] cursor-pointer"
    />
  </label>
);

interface FocalGridProps {
  label: string;
  value: FocalPointValue;
  lang: 'ar' | 'en';
  onChange: (val: FocalPointValue) => void;
}

const FocalPointPicker: React.FC<FocalGridProps> = ({ label, value, lang, onChange }) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between text-xs gap-2">
      <span className="font-semibold text-[#0F172A] dark:text-[#E2E8F0]">{label}</span>
      <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
        {FOCAL_GRID.find((f) => f.value === value)?.[lang === 'ar' ? 'labelAr' : 'labelEn'] || value}
      </span>
    </div>
    <div dir="ltr" className="grid grid-cols-3 gap-1 w-28 rounded-lg border border-[#E2E8F0] dark:border-white/[0.1] bg-white dark:bg-[#0B1220] p-1.5">
      {FOCAL_GRID.map((point) => {
        const active = value === point.value;
        return (
          <button
            key={point.value}
            type="button"
            title={lang === 'ar' ? point.labelAr : point.labelEn}
            onClick={() => onChange(point.value)}
            className={`flex h-6 items-center justify-center rounded transition-colors cursor-pointer ${
              active
                ? 'bg-[#1D72E8] text-white'
                : 'bg-[#F1F5F9] dark:bg-white/[0.06] hover:bg-[#DBEAFE] dark:hover:bg-[#1D72E8]/30'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                active ? 'bg-white' : 'bg-[#64748B] dark:bg-[#94A3B8]'
              }`}
            />
          </button>
        );
      })}
    </div>
  </div>
);

export const HeroFooterVisualStudio: React.FC<HeroFooterVisualStudioProps> = ({
  lang,
  draft,
  saving,
  actor,
  notify,
  onPatchDraft,
  onInstantSave,
}) => {
  const isRtl = lang === 'ar';
  const [heroDevice, setHeroDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [footerDevice, setFooterDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [showHeroAdvanced, setShowHeroAdvanced] = useState<boolean>(false);
  const [showFooterAdvanced, setShowFooterAdvanced] = useState<boolean>(false);
  const [syncState, setSyncState] = useState<'idle' | 'syncing' | 'synced'>('idle');
  const debounceTimerRef = useRef<number | null>(null);
  const syncedResetRef = useRef<number | null>(null);

  useEffect(() => {
    // Eagerly warm curated Hero & Footer images so mode/preset switches in Admin are instantaneous
    preloadImageUrls([
      ...HERO_DESKTOP_CURATED.map((i) => i.url),
      ...HERO_MOBILE_CURATED.map((i) => i.url),
      ...FOOTER_DESKTOP_CURATED.map((i) => i.url),
      ...FOOTER_MOBILE_CURATED.map((i) => i.url),
      draft.heroBackdropUrl,
      draft.heroMobileBackdropUrl,
      draft.footerHeroImageUrl,
      draft.footerHeroMobileImageUrl,
    ]);
  }, []);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== null) window.clearTimeout(debounceTimerRef.current);
      if (syncedResetRef.current !== null) window.clearTimeout(syncedResetRef.current);
    };
  }, []);

  // Push change immediately to Supabase (mode buttons, toggles, focal points, swatches, curated images)
  const applyImmediate = (patch: Partial<PageContent>) => {
    const nextDraft: PageContent = { ...draft, ...patch };
    onPatchDraft(patch);
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    setSyncState('syncing');
    void onInstantSave(nextDraft, undefined, true).then(() => {
      setSyncState('synced');
      if (syncedResetRef.current !== null) window.clearTimeout(syncedResetRef.current);
      syncedResetRef.current = window.setTimeout(() => setSyncState('idle'), 2200);
    });
  };

  // Smooth 350ms debounced live auto-sync for sliders & text fields
  const applyDebounced = (patch: Partial<PageContent>) => {
    const nextDraft: PageContent = { ...draft, ...patch };
    onPatchDraft(patch);
    setSyncState('syncing');
    if (debounceTimerRef.current !== null) window.clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      void onInstantSave(nextDraft, undefined, true).then(() => {
        setSyncState('synced');
        if (syncedResetRef.current !== null) window.clearTimeout(syncedResetRef.current);
        syncedResetRef.current = window.setTimeout(() => setSyncState('idle'), 2200);
      });
    }, 350);
  };

  // --- Resolved Main Hero state ---
  const heroMode: HeroVisualMode =
    draft.heroMode === 'photo' || draft.heroMode === 'hybrid' || draft.heroMode === '3d'
      ? draft.heroMode
      : draft.heroShow3D === false
      ? 'photo'
      : '3d';
  const heroDesktopImgUrl = draft.heroBackdropUrl || '/src/assets/images/hero_studio_centerpiece_1796852141384.jpg';
  const heroMobileImgUrl = draft.heroMobileBackdropUrl || PRO_HERO_MOBILE_IMAGE_URL;
  const activeHeroImgUrl =
    heroDevice === 'mobile' && heroMode !== '3d' ? heroMobileImgUrl : heroDesktopImgUrl;
  const heroOpacity = typeof draft.heroBackdropOpacity === 'number' ? draft.heroBackdropOpacity : 12;
  const heroBrightness = typeof draft.heroBackdropBrightness === 'number' ? draft.heroBackdropBrightness : 100;
  const heroContrast = typeof draft.heroBackdropContrast === 'number' ? draft.heroBackdropContrast : 100;
  const heroBlur = typeof draft.heroBackdropBlur === 'number' ? draft.heroBackdropBlur : 0;
  const heroOverlay = typeof draft.heroOverlayOpacity === 'number' ? draft.heroOverlayOpacity : 100;
  const heroOverlayColor = draft.heroOverlayColor || '#040B16';
  const heroFocalPoint: FocalPointValue = draft.heroFocalPoint || 'center center';
  const heroMobileFocalPoint: FocalPointValue = draft.heroMobileFocalPoint || 'center center';
  const activeHeroFocal = heroDevice === 'mobile' ? heroMobileFocalPoint : heroFocalPoint;
  const heroMobileHeight: HeroMobileHeight = draft.heroMobileHeight || 'full';
  const heroTextAlign: HeroTextAlign = draft.heroTextAlign === 'start' ? 'start' : 'center';
  const hero3DOpacity = typeof draft.hero3DOpacity === 'number' ? draft.hero3DOpacity : 100;
  const heroShowEyebrow = draft.heroShowEyebrow !== false;
  const heroShowHighlights = draft.heroShowHighlights !== false;
  const heroShowScrollCue = draft.heroShowScrollCue !== false;

  const heroFileName = activeHeroImgUrl.split('/').pop()?.split('?')[0] || activeHeroImgUrl;
  const heroIsCloud = /^https?:\/\//i.test(activeHeroImgUrl);

  // --- Resolved Footer Hero state ---
  const footerMode: FooterHeroMode =
    draft.footerHeroMode === 'photo' || draft.footerHeroMode === 'hybrid'
      ? draft.footerHeroMode
      : 'classic';
  const footerLayout: FooterLayout = draft.footerLayout === 'horizontal' ? 'horizontal' : 'vertical';
  const footerDesktopImgUrl = draft.footerHeroImageUrl || PRO_FOOTER_HERO_IMAGE_URL;
  const footerMobileImgUrl = draft.footerHeroMobileImageUrl || PRO_FOOTER_HERO_MOBILE_IMAGE_URL;
  const activeFooterImgUrl = footerDevice === 'mobile' ? footerMobileImgUrl : footerDesktopImgUrl;
  const footerOpacity = typeof draft.footerHeroOpacity === 'number' ? draft.footerHeroOpacity : 72;
  const footerBrightness = typeof draft.footerHeroBrightness === 'number' ? draft.footerHeroBrightness : 95;
  const footerContrast = typeof draft.footerHeroContrast === 'number' ? draft.footerHeroContrast : 105;
  const footerBlur = typeof draft.footerHeroBlur === 'number' ? draft.footerHeroBlur : 0;
  const footerOverlay = typeof draft.footerHeroOverlayOpacity === 'number' ? draft.footerHeroOverlayOpacity : 70;
  const footerOverlayColor = draft.footerHeroOverlayColor || '#040E1A';
  const footerFocalPoint: FocalPointValue = draft.footerHeroFocalPoint || 'center center';
  const footerMobileFocalPoint: FocalPointValue = draft.footerHeroMobileFocalPoint || 'center bottom';
  const activeFooterFocal = footerDevice === 'mobile' ? footerMobileFocalPoint : footerFocalPoint;
  const footerShowBanner = Boolean(draft.footerHeroShowBanner);
  const footerFileName = activeFooterImgUrl.split('/').pop()?.split('?')[0] || activeFooterImgUrl;
  const footerIsCloud = /^https?:\/\//i.test(activeFooterImgUrl);

  // --- Smart Mode Switch Handlers (Instant Auto-Sync to Supabase & Live Site!) ---
  const handleSelectHeroMode = (mode: HeroVisualMode) => {
    if (mode === '3d') {
      applyImmediate({
        heroMode: '3d',
        heroShow3D: true,
        heroBackdropOpacity: heroOpacity > 50 ? 14 : heroOpacity,
        heroOverlayOpacity: heroOverlay < 70 ? 100 : heroOverlay,
        hero3DOpacity: 100,
      });
      return;
    }

    if (mode === 'photo') {
      const shouldPromoteProPhoto =
        heroDesktopImgUrl.includes('hero_studio_centerpiece_1796852141384') && heroOpacity <= 20;
      applyImmediate({
        heroMode: 'photo',
        heroShow3D: false,
        heroBackdropUrl: shouldPromoteProPhoto ? PRO_HERO_IMAGE_URL : heroDesktopImgUrl,
        heroMobileBackdropUrl: heroMobileImgUrl || PRO_HERO_MOBILE_IMAGE_URL,
        heroBackdropOpacity: heroOpacity <= 25 ? 92 : heroOpacity,
        heroBackdropBrightness: heroBrightness === 100 ? 102 : heroBrightness,
        heroOverlayOpacity: heroOverlay >= 90 ? 52 : heroOverlay,
      });
      return;
    }

    // Hybrid mode (Photo + live 3D motion layer)
    const shouldPromoteHybridPhoto =
      heroDesktopImgUrl.includes('hero_studio_centerpiece_1796852141384') && heroOpacity <= 20;
    applyImmediate({
      heroMode: 'hybrid',
      heroShow3D: true,
      heroBackdropUrl: shouldPromoteHybridPhoto ? PRO_HERO_IMAGE_URL : heroDesktopImgUrl,
      heroMobileBackdropUrl: heroMobileImgUrl || PRO_HERO_MOBILE_IMAGE_URL,
      heroBackdropOpacity: heroOpacity <= 25 ? 68 : heroOpacity,
      heroOverlayOpacity: heroOverlay >= 90 ? 64 : heroOverlay,
      hero3DOpacity: hero3DOpacity === 100 ? 74 : hero3DOpacity,
    });
  };

  const handleSelectFooterMode = (mode: FooterHeroMode) => {
    if (mode === 'classic') {
      applyImmediate({ footerHeroMode: 'classic' });
      return;
    }
    applyImmediate({
      footerHeroMode: mode,
      footerHeroImageUrl: footerDesktopImgUrl || PRO_FOOTER_HERO_IMAGE_URL,
      footerHeroMobileImageUrl: footerMobileImgUrl || PRO_FOOTER_HERO_MOBILE_IMAGE_URL,
      footerHeroOpacity: footerOpacity <= 20 ? 74 : footerOpacity,
      footerHeroOverlayOpacity: footerOverlay >= 92 ? 68 : footerOverlay,
    });
  };

  const heroFilterStyle = [
    heroBrightness !== 100 ? `brightness(${heroBrightness}%)` : '',
    heroContrast !== 100 ? `contrast(${heroContrast}%)` : '',
    heroBlur > 0 ? `blur(${heroBlur}px)` : '',
  ]
    .filter(Boolean)
    .join(' ');

  const footerFilterStyle = [
    footerBrightness !== 100 ? `brightness(${footerBrightness}%)` : '',
    footerContrast !== 100 ? `contrast(${footerContrast}%)` : '',
    footerBlur > 0 ? `blur(${footerBlur}px)` : '',
  ]
    .filter(Boolean)
    .join(' ');

  const isPreviewStartAligned = heroTextAlign === 'start' && heroDevice === 'desktop';
  const heroPreviewOverlayBg =
    heroMode === '3d'
      ? `radial-gradient(ellipse 78% 64% at 50% 45%, rgba(56, 189, 248, 0.16) 0%, ${hexToRgba(
          heroOverlayColor,
          0.56
        )} 44%, ${hexToRgba(heroOverlayColor, 0.96)} 86%)`
      : isPreviewStartAligned
      ? `linear-gradient(${isRtl ? '270deg' : '90deg'}, ${hexToRgba(
          heroOverlayColor,
          0.88
        )} 0%, ${hexToRgba(heroOverlayColor, 0.56)} 52%, ${hexToRgba(
          heroOverlayColor,
          0.22
        )} 100%)`
      : `linear-gradient(180deg, ${hexToRgba(heroOverlayColor, heroDevice === 'mobile' ? 0.6 : 0.52)} 0%, ${hexToRgba(
          heroOverlayColor,
          0.34
        )} 46%, ${hexToRgba(heroOverlayColor, 0.88)} 100%)`;

  return (
    <div className="space-y-6">
      {/* ===================================================================== */}
      {/* STUDIO 1: MAIN HERO VISUAL STUDIO (DESKTOP 16:9 + MOBILE 9:16)        */}
      {/* ===================================================================== */}
      <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-5 sm:p-6 space-y-5">
        {/* Header + Live Sync Indicator + Instant Save */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E8F0] dark:border-white/[0.08] pb-4">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {isRtl ? 'استوديو الهيرو الرئيسي — متوافق مع اللابتوب والهاتف (تزامن لحظي تلقائي)' : 'Main Hero Visual Studio — Desktop & Mobile (Auto-Synced Live)'}
            </h3>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              {isRtl
                ? 'كل تعديل أو تبديل وضع يُحفظ ويظهر على الموقع (لابتوب وهاتف) فوراً بدون الحاجة لتحديث الصفحة.'
                : 'Every mode switch and edit saves and broadcasts live to desktop & mobile visitors automatically without refresh.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {syncState === 'syncing' && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D72E8] dark:text-[#38BDF8] whitespace-nowrap">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                <span>{isRtl ? 'جاري المزامنة اللحظية...' : 'Syncing live...'}</span>
              </span>
            )}
            {syncState === 'synced' && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#16A34A] dark:text-[#4ADE80] whitespace-nowrap">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isRtl ? 'تم التحديث لحظياً على الموقع' : 'Synced live'}</span>
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                applyImmediate({
                  heroMode: '3d',
                  heroShow3D: true,
                  heroBackdropUrl: '/src/assets/images/hero_studio_centerpiece_1796852141384.jpg',
                  heroMobileBackdropUrl: PRO_HERO_MOBILE_IMAGE_URL,
                  heroBackdropOpacity: 12,
                  heroBackdropBrightness: 100,
                  heroBackdropContrast: 100,
                  heroBackdropBlur: 0,
                  heroOverlayOpacity: 100,
                  heroOverlayColor: '#040B16',
                  heroFocalPoint: 'center center',
                  heroMobileFocalPoint: 'center center',
                  heroMobileHeight: 'balanced',
                  heroTextAlign: 'center',
                  hero3DOpacity: 100,
                  heroShowEyebrow: true,
                  heroShowHighlights: true,
                  heroShowScrollCue: true,
                });
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] px-3 py-2 text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] hover:border-[#2D8CFF] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isRtl ? 'استعادة الافتراضي' : 'Reset'}</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                void onInstantSave(
                  draft,
                  isRtl
                    ? 'تم حفظ ومزامنة الهيرو الرئيسي مباشرة على الموقع.'
                    : 'Main Hero studio synced live.'
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D72E8] px-4 py-2 text-xs font-bold text-white hover:bg-[#155DC0] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{saving ? '...' : isRtl ? 'تأكيد الحفظ' : 'Save Now'}</span>
            </button>
          </div>
        </div>

        {/* 3-Mode Segmented Control */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {(
            [
              {
                id: '3d' as HeroVisualMode,
                icon: Box,
                titleAr: 'مشهد ثلاثي الأبعاد (3D)',
                titleEn: '3D WebGL Scene',
                descAr: 'المجسم التفاعلي ثلاثي الأبعاد مع خلفية داكنة عميقة',
                descEn: 'Interactive 3D centerpiece with subtle atmospheric backdrop',
              },
              {
                id: 'photo' as HeroVisualMode,
                icon: ImageIcon,
                titleAr: 'صورة هيرو احترافية كاملة',
                titleEn: 'Full-Bleed Pro Photo',
                descAr: 'صورة مخصصة للابتوب (16:9) وصورة طولية للهاتف (9:16)',
                descEn: 'Crisp 16:9 desktop & 9:16 mobile portrait hero photography',
              },
              {
                id: 'hybrid' as HeroVisualMode,
                icon: Layers,
                titleAr: 'وضع هجين (صورة + 3D)',
                titleEn: 'Hybrid (Photo + 3D)',
                descAr: 'دمج الصورة الاحترافية المتجاوبة مع طبقة الحركة ثلاثية الأبعاد',
                descEn: 'Responsive photography blended with live 3D motion layer',
              },
            ] as const
          ).map((opt) => {
            const Icon = opt.icon;
            const active = heroMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelectHeroMode(opt.id)}
                className={`flex flex-col items-start gap-1.5 rounded-xl border p-3.5 text-start transition-all cursor-pointer ${
                  active
                    ? 'border-[#1D72E8] bg-[#1D72E8]/[0.08] dark:bg-[#1D72E8]/15'
                    : 'border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#111A2B] hover:border-[#2D8CFF]/50'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-[#0F172A] dark:text-white whitespace-nowrap">
                    <Icon
                      className={`h-4 w-4 ${active ? 'text-[#1D72E8] dark:text-[#38BDF8]' : 'text-[#64748B]'}`}
                      aria-hidden="true"
                    />
                    <span>{isRtl ? opt.titleAr : opt.titleEn}</span>
                  </span>
                  {active && (
                    <span className="text-[10px] font-bold text-[#1D72E8] dark:text-[#38BDF8] whitespace-nowrap">
                      {isRtl ? 'نشط الآن' : 'Active'}
                    </span>
                  )}
                </div>
                <p className="text-[11px] leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
                  {isRtl ? opt.descAr : opt.descEn}
                </p>
              </button>
            );
          })}
        </div>

        {/* Live Stage + Controls Grid */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left: Desktop/Mobile Live Stage + Curated Gallery + Upload */}
          <div className="xl:col-span-6 space-y-4">
            {/* Desktop vs Mobile Preview Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                {isRtl ? 'معاينة حية مطابقة للجهاز:' : 'Live Device Preview:'}
              </span>
              <div className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-white/[0.1] bg-[#F8FAFC] dark:bg-[#111A2B] p-1">
                <button
                  type="button"
                  onClick={() => setHeroDevice('desktop')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    heroDevice === 'desktop'
                      ? 'bg-[#1D72E8] text-white'
                      : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-white'
                  }`}
                >
                  <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isRtl ? 'لابتوب (16:9)' : 'Laptop (16:9)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setHeroDevice('mobile')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    heroDevice === 'mobile'
                      ? 'bg-[#1D72E8] text-white'
                      : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-white'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isRtl ? 'هاتف (9:16)' : 'Phone (9:16)'}</span>
                </button>
              </div>
            </div>

            {/* Live Viewport Stage (16:9 Desktop OR 9:16 Vertical Phone) */}
            <div className="flex items-center justify-center rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F1F5F9] dark:bg-[#080E1A] p-3">
              <div
                className={`relative overflow-hidden bg-[#030712] transition-all duration-300 ${
                  heroDevice === 'mobile'
                    ? 'w-[240px] sm:w-[260px] aspect-[9/16] rounded-[26px] border-2 border-[#334155] shadow-xl'
                    : 'w-full aspect-[16/9] rounded-xl border border-[#DFE7F1] dark:border-white/[0.12]'
                }`}
              >
                <img
                  src={activeHeroImgUrl}
                  alt="Live Hero Preview"
                  referrerPolicy="no-referrer"
                  style={{
                    opacity: heroOpacity / 100,
                    filter: heroFilterStyle || undefined,
                    objectPosition: activeHeroFocal,
                    transform: heroBlur > 0 ? 'scale(1.06)' : undefined,
                  }}
                  className="h-full w-full object-cover transition-all duration-200"
                />
                <div
                  className="absolute inset-0 transition-opacity duration-200"
                  style={{
                    opacity: heroOverlay / 100,
                    background: heroPreviewOverlayBg,
                  }}
                />
                {heroMode !== 'photo' && (
                  <div
                    aria-hidden="true"
                    style={{ opacity: (heroMode === 'hybrid' ? hero3DOpacity : 100) / 100 }}
                    className="pointer-events-none absolute inset-0 flex items-center justify-center"
                  >
                    <div
                      className={`rounded-full border border-[#38BDF8]/40 bg-[radial-gradient(circle,rgba(56,189,248,0.22)_0%,transparent_70%)] shadow-[0_0_50px_rgba(29,114,232,0.35)] ${
                        heroDevice === 'mobile' ? 'h-28 w-28' : 'h-32 w-32'
                      }`}
                    />
                  </div>
                )}
                <div
                  className={`absolute inset-0 flex flex-col justify-center ${
                    heroDevice === 'mobile' ? 'p-4 text-center items-center' : 'p-5 sm:p-6'
                  } ${isPreviewStartAligned ? 'items-start text-start' : 'items-center text-center'}`}
                >
                  {heroShowEyebrow && (
                    <p className="mb-1.5 text-[9px] sm:text-[10px] font-semibold text-[#BAE6FD] drop-shadow">
                      {isRtl ? draft.heroEyebrowAr : draft.heroEyebrowEn}
                    </p>
                  )}
                  <p
                    className={`font-extrabold text-white [text-shadow:0_2px_12px_rgba(3,7,18,0.95)] ${
                      heroDevice === 'mobile' ? 'text-sm leading-snug line-clamp-3' : 'max-w-md text-sm sm:text-base line-clamp-2'
                    }`}
                  >
                    {isRtl ? draft.heroTitleAr : draft.heroTitleEn}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
                    <span className="rounded-lg bg-[#1D72E8] px-2.5 py-1 text-[9px] sm:text-[10px] font-bold text-white">
                      {isRtl ? draft.heroPrimaryCtaAr : draft.heroPrimaryCtaEn}
                    </span>
                    <span className="rounded-lg border border-white/30 bg-[#040E1A]/75 px-2.5 py-1 text-[9px] sm:text-[10px] font-semibold text-white">
                      {isRtl ? draft.heroSecondaryCtaAr : draft.heroSecondaryCtaEn}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Clean Unboxed Live Metadata Line */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B] dark:text-[#94A3B8] border-b border-[#E2E8F0] dark:border-white/[0.08] pb-3">
              <span className="truncate font-mono-tabular" title={activeHeroImgUrl}>
                {heroDevice === 'mobile'
                  ? isRtl
                    ? 'صورة الهاتف (9:16):'
                    : 'Mobile asset (9:16):'
                  : isRtl
                  ? 'صورة اللابتوب (16:9):'
                  : 'Desktop asset (16:9):'}{' '}
                {heroFileName}
              </span>
              <strong className="text-[#1D72E8] dark:text-[#38BDF8]">
                {heroIsCloud ? 'Supabase Storage' : isRtl ? 'معرض الموقع' : 'Built-in Gallery'}
              </strong>
            </div>

            {/* Quick Curated Hero Gallery (Switches Automatically Between 16:9 Desktop & 9:16 Mobile!) */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                {heroDevice === 'mobile'
                  ? isRtl
                    ? 'صور هيرو طولية مخصصة للهاتف (9:16)'
                    : 'Portrait Hero Photography for Mobile (9:16)'
                  : isRtl
                  ? 'صور هيرو عريضة للابتوب (16:9)'
                  : 'Widescreen Hero Photography for Laptop (16:9)'}
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(heroDevice === 'mobile' ? HERO_MOBILE_CURATED : HERO_DESKTOP_CURATED).map((img) => {
                  const selected = activeHeroImgUrl === img.url;
                  return (
                    <button
                      key={`${heroDevice}-${img.url}`}
                      type="button"
                      onClick={() => {
                        if (heroDevice === 'mobile') {
                          applyImmediate({
                            heroMobileBackdropUrl: img.url,
                            ...(heroMode === '3d' ? { heroMode: 'photo', heroShow3D: false, heroBackdropOpacity: 92, heroOverlayOpacity: 52 } : {}),
                          });
                        } else {
                          applyImmediate({
                            heroBackdropUrl: img.url,
                            ...(heroMode !== '3d' && heroOpacity <= 20 ? { heroBackdropOpacity: 92 } : {}),
                          });
                        }
                      }}
                      className={`group overflow-hidden rounded-lg border text-start transition-all cursor-pointer ${
                        selected
                          ? 'border-[#1D72E8] ring-1 ring-[#1D72E8]'
                          : 'border-[#E2E8F0] dark:border-white/[0.1] hover:border-[#2D8CFF]'
                      }`}
                    >
                      <div
                        className={`w-full overflow-hidden bg-[#030712] ${
                          heroDevice === 'mobile' ? 'aspect-[3/4]' : 'aspect-[16/10]'
                        }`}
                      >
                        <img
                          src={img.url}
                          alt={isRtl ? img.labelAr : img.labelEn}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                      <p className="truncate px-2 py-1 text-[10px] font-medium text-[#334155] dark:text-[#CBD5E1]">
                        {isRtl ? img.labelAr : img.labelEn}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Direct Upload / Media Library Picker (Respects Active Device Tab!) */}
            <ImageSlotField
              labelAr={
                heroDevice === 'mobile'
                  ? 'رفع صورة هيرو مخصصة للهاتف (طولية 9:16 — مزامنة فورية)'
                  : 'رفع صورة هيرو مخصصة للابتوب (عريضة 16:9 — مزامنة فورية)'
              }
              labelEn={
                heroDevice === 'mobile'
                  ? 'Upload Custom Mobile Hero Image (Portrait 9:16)'
                  : 'Upload Custom Desktop Hero Image (Landscape 16:9)'
              }
              value={activeHeroImgUrl}
              onChange={(url) =>
                applyImmediate(heroDevice === 'mobile' ? { heroMobileBackdropUrl: url } : { heroBackdropUrl: url })
              }
              onInstantSave={async (url) => {
                const nextDraft: PageContent = {
                  ...draft,
                  ...(heroDevice === 'mobile' ? { heroMobileBackdropUrl: url } : { heroBackdropUrl: url }),
                  ...(heroMode === 'photo' && heroOpacity <= 25 ? { heroBackdropOpacity: 92 } : {}),
                };
                onPatchDraft(nextDraft);
                await onInstantSave(
                  nextDraft,
                  isRtl ? 'تم رفع وتطبيق صورة الهيرو فوراً.' : 'Hero image applied live.'
                );
              }}
              category="hero"
              actor={actor}
              notify={notify}
            />
          </div>

          {/* Right: Embedded AI Quality Coach + Clean Collapsible Fine Controls */}
          <div className="xl:col-span-6 space-y-4">
            <StudioAiCoachBar
              scope="hero"
              device={heroDevice}
              lang={lang}
              draft={draft}
              onApplyPatch={applyImmediate}
              notify={notify}
            />

            <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#111A2B]">
              <button
                type="button"
                onClick={() => setShowHeroAdvanced((prev) => !prev)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#1D72E8] dark:text-[#56B4FF]" aria-hidden="true" />
                  <span>
                    {isRtl
                      ? 'التخصيص الدقيق (السطوع، التباين، التمويه، موضع الصورة والارتفاع)'
                      : 'Fine Visual Controls (Brightness, Contrast, Blur, Focal & Height)'}
                  </span>
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-[#64748B] transition-transform duration-200 ${
                    showHeroAdvanced ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
            </div>

            {showHeroAdvanced && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#111A2B] p-4">
              <SliderControl
                label={isRtl ? 'وضوح الصورة (Opacity)' : 'Image Opacity'}
                value={heroOpacity}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => applyDebounced({ heroBackdropOpacity: v })}
              />
              <SliderControl
                label={isRtl ? 'السطوع (Brightness)' : 'Brightness'}
                value={heroBrightness}
                min={40}
                max={160}
                unit="%"
                onChange={(v) => applyDebounced({ heroBackdropBrightness: v })}
              />
              <SliderControl
                label={isRtl ? 'التباين (Contrast)' : 'Contrast'}
                value={heroContrast}
                min={60}
                max={150}
                unit="%"
                onChange={(v) => applyDebounced({ heroBackdropContrast: v })}
              />
              <SliderControl
                label={isRtl ? 'التمويه / الضبابية (Blur)' : 'Backdrop Blur'}
                value={heroBlur}
                min={0}
                max={12}
                unit="px"
                onChange={(v) => applyDebounced({ heroBackdropBlur: v })}
              />
              <SliderControl
                label={isRtl ? 'شدة طبقة التعتيم (Overlay)' : 'Overlay Strength'}
                value={heroOverlay}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => applyDebounced({ heroOverlayOpacity: v })}
              />
              {heroMode === 'hybrid' && (
                <SliderControl
                  label={isRtl ? 'شدة طبقة 3D فوق الصورة' : '3D Layer Opacity'}
                  value={hero3DOpacity}
                  min={20}
                  max={100}
                  unit="%"
                  onChange={(v) => applyDebounced({ hero3DOpacity: v })}
                />
              )}
            </div>

            {/* Overlay Tint Color + Device-Aware Focal Point + Text Alignment + Mobile Height */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#111A2B] p-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                    {isRtl ? 'لون طبقة التعتيم' : 'Overlay Tint'}
                  </span>
                  <span className="font-mono-tabular text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    {heroOverlayColor}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {OVERLAY_SWATCHES.map((sw) => (
                    <button
                      key={sw.hex}
                      type="button"
                      title={isRtl ? sw.ar : sw.en}
                      onClick={() => applyImmediate({ heroOverlayColor: sw.hex })}
                      style={{ backgroundColor: sw.hex }}
                      className={`h-7 w-7 rounded-md border transition-transform cursor-pointer ${
                        heroOverlayColor.toUpperCase() === sw.hex
                          ? 'scale-110 border-[#38BDF8] ring-2 ring-[#38BDF8]/40'
                          : 'border-white/25 hover:scale-105'
                      }`}
                    />
                  ))}
                  <label className="relative flex h-7 w-7 items-center justify-center overflow-hidden rounded-md border border-[#CBD5E1] dark:border-white/20 cursor-pointer">
                    <input
                      type="color"
                      value={heroOverlayColor}
                      onChange={(e) => applyDebounced({ heroOverlayColor: e.target.value.toUpperCase() })}
                      aria-label={isRtl ? 'اختيار لون تعتيم مخصص' : 'Custom overlay tint'}
                      className="h-10 w-10 cursor-pointer border-0 p-0"
                    />
                  </label>
                </div>

                {/* Text Alignment */}
                <div className="pt-1 space-y-1.5">
                  <span className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                    {isRtl ? 'محاذاة نصوص الهيرو (لابتوب)' : 'Hero Text Alignment (Desktop)'}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-white dark:bg-[#0B1220] p-1 border border-[#E2E8F0] dark:border-white/[0.1]">
                    <button
                      type="button"
                      onClick={() => applyImmediate({ heroTextAlign: 'center' })}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        heroTextAlign === 'center'
                          ? 'bg-[#1D72E8] text-white'
                          : 'text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-white/[0.06]'
                      }`}
                    >
                      <AlignCenter className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isRtl ? 'وسط' : 'Center'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => applyImmediate({ heroTextAlign: 'start' })}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        heroTextAlign === 'start'
                          ? 'bg-[#1D72E8] text-white'
                          : 'text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-white/[0.06]'
                      }`}
                    >
                      {isRtl ? (
                        <AlignRight className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <AlignLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{isRtl ? 'جانبي تحريري' : 'Editorial Start'}</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <FocalPointPicker
                  label={
                    heroDevice === 'mobile'
                      ? isRtl
                        ? 'موضع تركيز صورة الهاتف'
                        : 'Mobile Focal Point'
                      : isRtl
                      ? 'موضع تركيز صورة اللابتوب'
                      : 'Desktop Focal Point'
                  }
                  value={activeHeroFocal}
                  lang={lang}
                  onChange={(v) =>
                    applyImmediate(
                      heroDevice === 'mobile' ? { heroMobileFocalPoint: v } : { heroFocalPoint: v }
                    )
                  }
                />

                {/* Mobile Hero Height Proportion Selector */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                    {isRtl ? 'ارتفاع الهيرو على الهاتف' : 'Mobile Hero Height'}
                  </span>
                  <div className="grid grid-cols-3 gap-1 rounded-lg bg-white dark:bg-[#0B1220] p-1 border border-[#E2E8F0] dark:border-white/[0.1]">
                    {(
                      [
                        { id: 'full' as HeroMobileHeight, ar: 'كامل الشاشة', en: 'Full Screen' },
                        { id: 'balanced' as HeroMobileHeight, ar: 'متوازن', en: 'Balanced' },
                        { id: 'compact' as HeroMobileHeight, ar: 'مدمج', en: 'Compact' },
                      ] as const
                    ).map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => applyImmediate({ heroMobileHeight: h.id })}
                        className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          heroMobileHeight === h.id
                            ? 'bg-[#1D72E8] text-white'
                            : 'text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-white/[0.06]'
                        }`}
                      >
                        {isRtl ? h.ar : h.en}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Visibility Controls */}
            <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#111A2B] p-4 space-y-2.5">
              <p className="text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                {isRtl ? 'التحكم بظهور عناصر الهيرو' : 'Hero Element Visibility'}
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 text-xs">
                <label className="flex items-center gap-2 cursor-pointer text-[#334155] dark:text-[#CBD5E1]">
                  <input
                    type="checkbox"
                    checked={heroShowEyebrow}
                    onChange={(e) => applyImmediate({ heroShowEyebrow: e.target.checked })}
                    className="h-4 w-4 accent-[#1D72E8]"
                  />
                  <span>{isRtl ? 'الشريط العلوي' : 'Top Eyebrow'}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-[#334155] dark:text-[#CBD5E1]">
                  <input
                    type="checkbox"
                    checked={heroShowHighlights}
                    onChange={(e) => applyImmediate({ heroShowHighlights: e.target.checked })}
                    className="h-4 w-4 accent-[#1D72E8]"
                  />
                  <span>{isRtl ? 'شريط المزايا' : 'Highlights Strip'}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-[#334155] dark:text-[#CBD5E1]">
                  <input
                    type="checkbox"
                    checked={heroShowScrollCue}
                    onChange={(e) => applyImmediate({ heroShowScrollCue: e.target.checked })}
                    className="h-4 w-4 accent-[#1D72E8]"
                  />
                  <span>{isRtl ? 'مؤشر التمرير' : 'Scroll Cue'}</span>
                </label>
              </div>
            </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* STUDIO 2: INDEPENDENT FOOTER HERO STUDIO (DESKTOP + MOBILE)           */}
      {/* ===================================================================== */}
      <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E8F0] dark:border-white/[0.08] pb-4">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {isRtl ? 'استوديو هيرو التذييل المستقل — متوافق مع اللابتوب والهاتف' : 'Independent Footer Hero Studio — Desktop & Mobile'}
            </h3>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              {isRtl
                ? 'تحكم مستقل بالكامل في خلفية وصورة هيرو التذييل على اللابتوب والهاتف مع شريط ترحيبي اختياري وتزامن فوري.'
                : 'Independent footer photography, mobile 9:16 framing, filters, overlay tint, and optional hero banner with instant live sync.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                applyImmediate({
                  footerHeroMode: 'classic',
                  footerHeroImageUrl: PRO_FOOTER_HERO_IMAGE_URL,
                  footerHeroMobileImageUrl: PRO_FOOTER_HERO_MOBILE_IMAGE_URL,
                  footerHeroOpacity: 72,
                  footerHeroBrightness: 95,
                  footerHeroContrast: 105,
                  footerHeroBlur: 0,
                  footerHeroOverlayOpacity: 70,
                  footerHeroOverlayColor: '#040E1A',
                  footerHeroFocalPoint: 'center center',
                  footerHeroMobileFocalPoint: 'center bottom',
                  footerHeroShowBanner: false,
                });
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] px-3 py-2 text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] hover:border-[#2D8CFF] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isRtl ? 'استعادة الكلاسيكي' : 'Reset Classic'}</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                void onInstantSave(
                  draft,
                  isRtl
                    ? 'تم حفظ ومزامنة هيرو التذييل مباشرة على الموقع.'
                    : 'Footer Hero studio synced live.'
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D72E8] px-4 py-2 text-xs font-bold text-white hover:bg-[#155DC0] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{saving ? '...' : isRtl ? 'تأكيد الحفظ' : 'Save Now'}</span>
            </button>
          </div>
        </div>

        {/* 3-Mode Footer Switcher */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {(
            [
              {
                id: 'classic' as FooterHeroMode,
                icon: Box,
                titleAr: 'التذييل الكلاسيكي الهادئ',
                titleEn: 'Classic Quiet Footer',
                descAr: 'الخلفية الداكنة الهادئة الأصلية للموقع مع المخطط الهندسي الخفيف',
                descEn: 'Original dark corporate footer with subtle blueprint texture',
              },
              {
                id: 'photo' as FooterHeroMode,
                icon: ImageIcon,
                titleAr: 'هيرو تذييل بصورة احترافية',
                titleEn: 'Pro Photo Footer Hero',
                descAr: 'صورة بانورامية للابتوب وصورة طولية متناسقة للهاتف',
                descEn: 'Panoramic desktop & portrait mobile footer photography',
              },
              {
                id: 'hybrid' as FooterHeroMode,
                icon: Sparkles,
                titleAr: 'هيرو تذييل متوهج مدمج',
                titleEn: 'Luminous Hybrid Footer',
                descAr: 'دمج الصورة الاحترافية مع إضاءة أفق زرقاء متدرجة ومخطط هندسي',
                descEn: 'Footer photography paired with subtle luminous horizon glow',
              },
            ] as const
          ).map((opt) => {
            const Icon = opt.icon;
            const active = footerMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelectFooterMode(opt.id)}
                className={`flex flex-col items-start gap-1.5 rounded-xl border p-3.5 text-start transition-all cursor-pointer ${
                  active
                    ? 'border-[#1D72E8] bg-[#1D72E8]/[0.08] dark:bg-[#1D72E8]/15'
                    : 'border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#111A2B] hover:border-[#2D8CFF]/50'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-[#0F172A] dark:text-white whitespace-nowrap">
                    <Icon
                      className={`h-4 w-4 ${active ? 'text-[#1D72E8] dark:text-[#38BDF8]' : 'text-[#64748B]'}`}
                      aria-hidden="true"
                    />
                    <span>{isRtl ? opt.titleAr : opt.titleEn}</span>
                  </span>
                  {active && (
                    <span className="text-[10px] font-bold text-[#1D72E8] dark:text-[#38BDF8] whitespace-nowrap">
                      {isRtl ? 'نشط الآن' : 'Active'}
                    </span>
                  )}
                </div>
                <p className="text-[11px] leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
                  {isRtl ? opt.descAr : opt.descEn}
                </p>
              </button>
            );
          })}
        </div>

        {/* Footer Orientation Toggle (Vertical vs Horizontal — Live Instant Sync) */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#111A2B] px-4 py-3">
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-[#0F172A] dark:text-white">
              {isRtl ? 'اتجاه وتخطيط التذييل (طولي / عرضي)' : 'Footer Layout Orientation'}
            </p>
            <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              {isRtl
                ? 'اختر عرض روابط وبيانات التذييل بشكل طولي متتالي أو عرضي متجاور — يتحدث فورياً على الموقع.'
                : 'Switch between classic vertical stacking or compact side-by-side horizontal layout live.'}
            </p>
          </div>
          <div className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-white/[0.1] bg-white dark:bg-[#0B1220] p-1">
            <button
              type="button"
              onClick={() => applyImmediate({ footerLayout: 'vertical' })}
              className={`inline-flex h-8 items-center justify-center rounded-md px-3.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                footerLayout === 'vertical'
                  ? 'bg-[#1D72E8] text-white'
                  : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              {isRtl ? 'طولي (عمودي)' : 'Vertical'}
            </button>
            <button
              type="button"
              onClick={() => applyImmediate({ footerLayout: 'horizontal' })}
              className={`inline-flex h-8 items-center justify-center rounded-md px-3.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                footerLayout === 'horizontal'
                  ? 'bg-[#1D72E8] text-white'
                  : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              {isRtl ? 'عرضي (أفقي)' : 'Horizontal'}
            </button>
          </div>
        </div>

        {/* Footer Live Preview + Controls */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left: Desktop/Mobile Live Footer Preview + Curated Gallery + Upload */}
          <div className="xl:col-span-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                {isRtl ? 'معاينة التذييل حسب الجهاز:' : 'Footer Device Preview:'}
              </span>
              <div className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-white/[0.1] bg-[#F8FAFC] dark:bg-[#111A2B] p-1">
                <button
                  type="button"
                  onClick={() => setFooterDevice('desktop')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    footerDevice === 'desktop'
                      ? 'bg-[#1D72E8] text-white'
                      : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-white'
                  }`}
                >
                  <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isRtl ? 'لابتوب (16:9)' : 'Laptop'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFooterDevice('mobile')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    footerDevice === 'mobile'
                      ? 'bg-[#1D72E8] text-white'
                      : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-white'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isRtl ? 'هاتف (9:16)' : 'Phone'}</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-center rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F1F5F9] dark:bg-[#080E1A] p-3">
              <div
                className={`relative overflow-hidden bg-[#020914] text-[#CBD5E1] flex flex-col justify-between transition-all duration-300 ${
                  footerDevice === 'mobile'
                    ? footerLayout === 'vertical'
                      ? 'w-[255px] min-h-[300px] rounded-[20px] border-2 border-[#334155] p-4 shadow-xl'
                      : 'w-[275px] min-h-[215px] rounded-[20px] border-2 border-[#334155] p-3.5 shadow-xl'
                    : 'w-full min-h-[210px] rounded-xl border border-[#DFE7F1] dark:border-white/[0.12] p-5'
                }`}
              >
                <img
                  src={footerMode === 'classic' ? draft.ctaBackdropUrl || activeFooterImgUrl : activeFooterImgUrl}
                  alt="Footer Hero Preview"
                  referrerPolicy="no-referrer"
                  style={{
                    opacity: footerMode === 'classic' ? 0.08 : footerOpacity / 100,
                    filter: footerMode === 'classic' ? undefined : footerFilterStyle || undefined,
                    objectPosition: activeFooterFocal,
                    transform: footerMode !== 'classic' && footerBlur > 0 ? 'scale(1.06)' : undefined,
                  }}
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-all duration-200"
                />
                <div
                  className="pointer-events-none absolute inset-0 transition-opacity duration-200"
                  style={{
                    opacity: footerMode === 'classic' ? 0.92 : footerOverlay / 100,
                    background:
                      footerMode === 'hybrid'
                        ? `radial-gradient(ellipse 80% 55% at 50% 0%, rgba(56, 189, 248, 0.24) 0%, ${hexToRgba(
                            footerOverlayColor,
                            0.68
                          )} 48%, ${hexToRgba(footerOverlayColor, 0.96)} 100%)`
                        : `linear-gradient(180deg, ${hexToRgba(footerOverlayColor, 0.74)} 0%, ${hexToRgba(
                            footerOverlayColor,
                            0.64
                          )} 46%, ${hexToRgba(footerOverlayColor, 0.96)} 100%)`,
                  }}
                />

                <div className="relative z-10 space-y-3">
                  {footerShowBanner && (
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-2.5">
                      <div className="space-y-0.5 max-w-sm">
                        <p className="text-[11px] font-extrabold text-white line-clamp-1">
                          {isRtl ? draft.footerHeroTitleAr : draft.footerHeroTitleEn}
                        </p>
                        <p className="text-[9.5px] text-[#E2E8F0] line-clamp-1">
                          {isRtl ? draft.footerHeroSubtitleAr : draft.footerHeroSubtitleEn}
                        </p>
                      </div>
                      <span className="rounded-lg bg-[#1D72E8] px-2.5 py-1 text-[9.5px] font-bold text-white whitespace-nowrap">
                        {isRtl ? draft.footerHeroCtaAr : draft.footerHeroCtaEn}
                      </span>
                    </div>
                  )}

                  {footerLayout === 'horizontal' ? (
                    <div className="grid grid-cols-12 gap-2.5 text-[9.5px]">
                      <div className="col-span-5 space-y-1">
                        <p className="font-semibold text-white">{isRtl ? 'روابط الموقع' : 'Navigation'}</p>
                        <p className="text-[#CBD5E1]/85 leading-relaxed">
                          {isRtl ? 'الرئيسية · من نحن · الخدمات · المشاريع · تواصل معنا' : 'Home · About · Services · Projects · Contact'}
                        </p>
                      </div>
                      <div className="col-span-7 space-y-1">
                        <p className="font-semibold text-white">{isRtl ? 'بيانات التواصل' : 'Contact'}</p>
                        <p className="text-[#CBD5E1]/85 truncate">advancedtechnology7710@gmail.com</p>
                        <div className="flex flex-wrap items-center gap-1 pt-0.5">
                          <span className="inline-block rounded-md border border-[#56B4FF]/35 bg-[#56B4FF]/15 px-1.5 py-0.5 text-[8.5px] font-semibold text-[#7DD3FC]">
                            {isRtl ? 'صفحة Facebook' : 'Facebook'}
                          </span>
                          <span className="inline-block rounded-md border border-white/20 bg-white/10 px-1.5 py-0.5 text-[8.5px] font-semibold text-white">
                            {isRtl ? 'English' : 'العربية'}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`grid gap-3 text-[9.5px] ${
                        footerDevice === 'mobile' ? 'grid-cols-1' : 'grid-cols-2'
                      }`}
                    >
                      <div className="space-y-1">
                        <p className="font-semibold text-white">{isRtl ? 'روابط الموقع' : 'Navigation'}</p>
                        <div className="space-y-0.5 text-[#CBD5E1]/85">
                          <p>{isRtl ? 'الرئيسية' : 'Home'}</p>
                          <p>{isRtl ? 'من نحن · الخدمات' : 'About · Services'}</p>
                          <p>{isRtl ? 'المشاريع · تواصل معنا' : 'Projects · Contact'}</p>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <p className="font-semibold text-white">{isRtl ? 'بيانات التواصل' : 'Contact'}</p>
                        <p className="text-[#CBD5E1]/85">{isRtl ? 'صنعاء، اليمن' : "Sana'a, Yemen"}</p>
                        <p className="text-[#CBD5E1]/85 truncate">advancedtechnology7710@gmail.com</p>
                        <p className="text-[#56B4FF] text-[8.5px]">{isRtl ? 'الصفحة الرسمية على Facebook' : 'Official Facebook Page'}</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="relative z-10 mt-4 flex items-center justify-between border-t border-white/15 pt-2.5 text-[10px] text-[#94A3B8]">
                  <span>© {new Date().getFullYear()} {isRtl ? 'تقنية متقدمة' : 'AT'}</span>
                  <span className="text-[#38BDF8] font-semibold">
                    {footerLayout === 'vertical' ? (isRtl ? 'طولي' : 'Vertical') : isRtl ? 'عرضي' : 'Horizontal'} · {footerDevice === 'mobile' ? '9:16' : '16:9'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B] dark:text-[#94A3B8] border-b border-[#E2E8F0] dark:border-white/[0.08] pb-3">
              <span className="truncate font-mono-tabular" title={activeFooterImgUrl}>
                {footerDevice === 'mobile'
                  ? isRtl
                    ? 'صورة التذييل للهاتف:'
                    : 'Mobile footer asset:'
                  : isRtl
                  ? 'صورة التذييل للابتوب:'
                  : 'Desktop footer asset:'}{' '}
                {footerFileName}
              </span>
              <span className="font-semibold text-[#1D72E8] dark:text-[#38BDF8]">
                {footerIsCloud ? 'Supabase Storage' : isRtl ? 'معرض الموقع' : 'Built-in Gallery'}
              </span>
            </div>

            {/* Curated Footer Gallery (Desktop 16:9 vs Mobile 9:16) */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                {footerDevice === 'mobile'
                  ? isRtl
                    ? 'صور هيرو التذييل الطولية للهاتف (9:16)'
                    : 'Portrait Footer Photography for Mobile (9:16)'
                  : isRtl
                  ? 'صور هيرو التذييل العريضة للابتوب (16:9)'
                  : 'Widescreen Footer Photography for Laptop (16:9)'}
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(footerDevice === 'mobile' ? FOOTER_MOBILE_CURATED : FOOTER_DESKTOP_CURATED).map((img) => {
                  const selected = activeFooterImgUrl === img.url;
                  return (
                    <button
                      key={`${footerDevice}-${img.url}`}
                      type="button"
                      onClick={() =>
                        applyImmediate({
                          ...(footerDevice === 'mobile'
                            ? { footerHeroMobileImageUrl: img.url }
                            : { footerHeroImageUrl: img.url }),
                          ...(footerMode === 'classic' ? { footerHeroMode: 'photo' } : {}),
                        })
                      }
                      className={`group overflow-hidden rounded-lg border text-start transition-all cursor-pointer ${
                        selected
                          ? 'border-[#1D72E8] ring-1 ring-[#1D72E8]'
                          : 'border-[#E2E8F0] dark:border-white/[0.1] hover:border-[#2D8CFF]'
                      }`}
                    >
                      <div
                        className={`w-full overflow-hidden bg-[#040E1A] ${
                          footerDevice === 'mobile' ? 'aspect-[3/4]' : 'aspect-[16/10]'
                        }`}
                      >
                        <img
                          src={img.url}
                          alt={isRtl ? img.labelAr : img.labelEn}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                      <p className="truncate px-2 py-1 text-[10px] font-medium text-[#334155] dark:text-[#CBD5E1]">
                        {isRtl ? img.labelAr : img.labelEn}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <ImageSlotField
              labelAr={
                footerDevice === 'mobile'
                  ? 'رفع صورة هيرو التذييل للهاتف (طولية 9:16 — مزامنة فورية)'
                  : 'رفع صورة هيرو التذييل للابتوب (عريضة 16:9 — مزامنة فورية)'
              }
              labelEn={
                footerDevice === 'mobile'
                  ? 'Upload Custom Mobile Footer Image (9:16)'
                  : 'Upload Custom Desktop Footer Image (16:9)'
              }
              value={activeFooterImgUrl}
              onChange={(url) =>
                applyImmediate(
                  footerDevice === 'mobile'
                    ? { footerHeroMobileImageUrl: url }
                    : { footerHeroImageUrl: url }
                )
              }
              onInstantSave={async (url) => {
                const nextDraft: PageContent = {
                  ...draft,
                  ...(footerDevice === 'mobile'
                    ? { footerHeroMobileImageUrl: url }
                    : { footerHeroImageUrl: url }),
                  footerHeroMode: footerMode === 'classic' ? 'photo' : footerMode,
                };
                onPatchDraft(nextDraft);
                await onInstantSave(
                  nextDraft,
                  isRtl ? 'تم رفع وتطبيق صورة هيرو التذييل فوراً.' : 'Footer hero image applied live.'
                );
              }}
              category="footer"
              actor={actor}
              notify={notify}
            />
          </div>

          {/* Right: Embedded AI Footer Coach + Clean Collapsible Fine Controls */}
          <div className="xl:col-span-6 space-y-4">
            <StudioAiCoachBar
              scope="footer"
              device={footerDevice}
              lang={lang}
              draft={draft}
              onApplyPatch={applyImmediate}
              notify={notify}
            />

            <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#111A2B]">
              <button
                type="button"
                onClick={() => setShowFooterAdvanced((prev) => !prev)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#1D72E8] dark:text-[#56B4FF]" aria-hidden="true" />
                  <span>
                    {isRtl
                      ? 'التخصيص الدقيق للتذييل (السطوع، التباين، التعتيم، موضع الصورة والشريط الترحيبي)'
                      : 'Fine Footer Controls (Brightness, Contrast, Overlay, Focal & Banner)'}
                  </span>
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-[#64748B] transition-transform duration-200 ${
                    showFooterAdvanced ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
            </div>

            {showFooterAdvanced && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#111A2B] p-4">
              <SliderControl
                label={isRtl ? 'وضوح صورة التذييل' : 'Footer Image Opacity'}
                value={footerOpacity}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => applyDebounced({ footerHeroOpacity: v })}
              />
              <SliderControl
                label={isRtl ? 'السطوع (Brightness)' : 'Brightness'}
                value={footerBrightness}
                min={40}
                max={160}
                unit="%"
                onChange={(v) => applyDebounced({ footerHeroBrightness: v })}
              />
              <SliderControl
                label={isRtl ? 'التباين (Contrast)' : 'Contrast'}
                value={footerContrast}
                min={60}
                max={150}
                unit="%"
                onChange={(v) => applyDebounced({ footerHeroContrast: v })}
              />
              <SliderControl
                label={isRtl ? 'التمويه (Blur)' : 'Backdrop Blur'}
                value={footerBlur}
                min={0}
                max={12}
                unit="px"
                onChange={(v) => applyDebounced({ footerHeroBlur: v })}
              />
              <div className="sm:col-span-2">
                <SliderControl
                  label={isRtl ? 'شدة طبقة التعتيم فوق صورة التذييل' : 'Footer Overlay Strength'}
                  value={footerOverlay}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => applyDebounced({ footerHeroOverlayOpacity: v })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#111A2B] p-4">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                    {isRtl ? 'لون التعتيم للتذييل' : 'Footer Overlay Tint'}
                  </span>
                  <span className="font-mono-tabular text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    {footerOverlayColor}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {OVERLAY_SWATCHES.map((sw) => (
                    <button
                      key={sw.hex}
                      type="button"
                      title={isRtl ? sw.ar : sw.en}
                      onClick={() => applyImmediate({ footerHeroOverlayColor: sw.hex })}
                      style={{ backgroundColor: sw.hex }}
                      className={`h-7 w-7 rounded-md border transition-transform cursor-pointer ${
                        footerOverlayColor.toUpperCase() === sw.hex
                          ? 'scale-110 border-[#38BDF8] ring-2 ring-[#38BDF8]/40'
                          : 'border-white/25 hover:scale-105'
                      }`}
                    />
                  ))}
                  <label className="relative flex h-7 w-7 items-center justify-center overflow-hidden rounded-md border border-[#CBD5E1] dark:border-white/20 cursor-pointer">
                    <input
                      type="color"
                      value={footerOverlayColor}
                      onChange={(e) => applyDebounced({ footerHeroOverlayColor: e.target.value.toUpperCase() })}
                      aria-label={isRtl ? 'لون تعتيم مخصص للتذييل' : 'Custom footer overlay tint'}
                      className="h-10 w-10 cursor-pointer border-0 p-0"
                    />
                  </label>
                </div>
              </div>

              <FocalPointPicker
                label={
                  footerDevice === 'mobile'
                    ? isRtl
                      ? 'موضع تركيز صورة الهاتف'
                      : 'Mobile Footer Focal Point'
                    : isRtl
                    ? 'موضع تركيز صورة اللابتوب'
                    : 'Desktop Footer Focal Point'
                }
                value={activeFooterFocal}
                lang={lang}
                onChange={(v) =>
                  applyImmediate(
                    footerDevice === 'mobile'
                      ? { footerHeroMobileFocalPoint: v }
                      : { footerHeroFocalPoint: v }
                  )
                }
              />
            </div>

            {/* Optional Footer Hero Banner Toggle & Bilingual Copy */}
            <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#111A2B] p-4 space-y-3">
              <label className="flex items-center justify-between gap-3 cursor-pointer text-xs">
                <div>
                  <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    {isRtl ? 'إظهار شريط الهيرو الترحيبي أعلى التذييل' : 'Show Executive Footer Hero Banner'}
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    {isRtl
                      ? 'يعرض عنواناً ووصفاً وزر إجراء رئيسي فوق روابط التذييل مباشرة.'
                      : 'Displays a bilingual headline, summary, and CTA button above the footer links.'}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={footerShowBanner}
                  onChange={(e) => applyImmediate({ footerHeroShowBanner: e.target.checked })}
                  className="h-4 w-4 accent-[#1D72E8]"
                />
              </label>

              {footerShowBanner && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 border-t border-[#E2E8F0] dark:border-white/[0.08] pt-3">
                  <label className="block space-y-1 text-xs">
                    <span className="text-[#475569] dark:text-[#CBD5E1]">عنوان هيرو التذييل (AR)</span>
                    <input
                      value={draft.footerHeroTitleAr || ''}
                      onChange={(e) => applyDebounced({ footerHeroTitleAr: e.target.value })}
                      className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-1.5 text-xs"
                    />
                  </label>
                  <label className="block space-y-1 text-xs">
                    <span className="text-[#475569] dark:text-[#CBD5E1]">Footer Hero Title (EN)</span>
                    <input
                      value={draft.footerHeroTitleEn || ''}
                      onChange={(e) => applyDebounced({ footerHeroTitleEn: e.target.value })}
                      className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-1.5 text-xs"
                    />
                  </label>
                  <label className="block space-y-1 text-xs">
                    <span className="text-[#475569] dark:text-[#CBD5E1]">وصف هيرو التذييل (AR)</span>
                    <input
                      value={draft.footerHeroSubtitleAr || ''}
                      onChange={(e) => applyDebounced({ footerHeroSubtitleAr: e.target.value })}
                      className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-1.5 text-xs"
                    />
                  </label>
                  <label className="block space-y-1 text-xs">
                    <span className="text-[#475569] dark:text-[#CBD5E1]">Footer Hero Subtitle (EN)</span>
                    <input
                      value={draft.footerHeroSubtitleEn || ''}
                      onChange={(e) => applyDebounced({ footerHeroSubtitleEn: e.target.value })}
                      className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-1.5 text-xs"
                    />
                  </label>
                  <label className="block space-y-1 text-xs">
                    <span className="text-[#475569] dark:text-[#CBD5E1]">نص زر الإجراء (AR)</span>
                    <input
                      value={draft.footerHeroCtaAr || ''}
                      onChange={(e) => applyDebounced({ footerHeroCtaAr: e.target.value })}
                      className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-1.5 text-xs"
                    />
                  </label>
                  <label className="block space-y-1 text-xs">
                    <span className="text-[#475569] dark:text-[#CBD5E1]">Footer CTA Button (EN)</span>
                    <input
                      value={draft.footerHeroCtaEn || ''}
                      onChange={(e) => applyDebounced({ footerHeroCtaEn: e.target.value })}
                      className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-1.5 text-xs"
                    />
                  </label>
                </div>
              )}
            </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
