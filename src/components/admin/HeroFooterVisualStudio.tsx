import React from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Box,
  Image as ImageIcon,
  Layers,
  RotateCcw,
  Save,
  Sparkles,
} from 'lucide-react';
import { ImageSlotField } from './ImageSlotField';
import { PRO_FOOTER_HERO_IMAGE_URL, PRO_HERO_IMAGE_URL } from '../../data/defaultSeed';
import type {
  AdminRole,
  FocalPointValue,
  FooterHeroMode,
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
  onInstantSave: (nextDraft: PageContent, successMessage?: string) => Promise<void>;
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

const HERO_CURATED_IMAGES = [
  {
    url: PRO_HERO_IMAGE_URL,
    labelAr: 'المقر التقني (احترافي)',
    labelEn: 'Executive HQ (Pro)',
  },
  {
    url: '/src/assets/images/hero_studio_centerpiece_1796852141384.jpg',
    labelAr: 'استوديو 3D الأساسي',
    labelEn: 'Studio Centerpiece',
  },
  {
    url: '/src/assets/images/digital_platform_showcase_1796945678659.jpg',
    labelAr: 'منظومة المنصات',
    labelEn: 'Digital Platform',
  },
  {
    url: '/src/assets/images/cta_tech_horizon_1796781055521.jpg',
    labelAr: 'الأفق التقني',
    labelEn: 'Tech Horizon',
  },
];

const FOOTER_CURATED_IMAGES = [
  {
    url: PRO_FOOTER_HERO_IMAGE_URL,
    labelAr: 'أفق معماري ليلي (احترافي)',
    labelEn: 'Twilight Skyline (Pro)',
  },
  {
    url: '/src/assets/images/cta_tech_horizon_1796781055521.jpg',
    labelAr: 'الأفق الكلاسيكي',
    labelEn: 'Classic Horizon',
  },
  {
    url: PRO_HERO_IMAGE_URL,
    labelAr: 'المقر التقني',
    labelEn: 'Executive HQ',
  },
  {
    url: '/src/assets/images/service_network_datacenter_1796781054805.jpg',
    labelAr: 'مركز البيانات',
    labelEn: 'Data Center',
  },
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
    <div className="flex items-center justify-between text-xs">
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

  // --- Resolved Main Hero state ---
  const heroMode: HeroVisualMode =
    draft.heroMode === 'photo' || draft.heroMode === 'hybrid' || draft.heroMode === '3d'
      ? draft.heroMode
      : draft.heroShow3D === false
      ? 'photo'
      : '3d';
  const heroImgUrl = draft.heroBackdropUrl || '/src/assets/images/hero_studio_centerpiece_1796852141384.jpg';
  const heroOpacity = typeof draft.heroBackdropOpacity === 'number' ? draft.heroBackdropOpacity : 12;
  const heroBrightness = typeof draft.heroBackdropBrightness === 'number' ? draft.heroBackdropBrightness : 100;
  const heroContrast = typeof draft.heroBackdropContrast === 'number' ? draft.heroBackdropContrast : 100;
  const heroBlur = typeof draft.heroBackdropBlur === 'number' ? draft.heroBackdropBlur : 0;
  const heroOverlay = typeof draft.heroOverlayOpacity === 'number' ? draft.heroOverlayOpacity : 100;
  const heroOverlayColor = draft.heroOverlayColor || '#040B16';
  const heroFocalPoint: FocalPointValue = draft.heroFocalPoint || 'center center';
  const heroTextAlign: HeroTextAlign = draft.heroTextAlign === 'start' ? 'start' : 'center';
  const hero3DOpacity = typeof draft.hero3DOpacity === 'number' ? draft.hero3DOpacity : 100;
  const heroShowEyebrow = draft.heroShowEyebrow !== false;
  const heroShowHighlights = draft.heroShowHighlights !== false;
  const heroShowScrollCue = draft.heroShowScrollCue !== false;

  const heroFileName = heroImgUrl.split('/').pop()?.split('?')[0] || heroImgUrl;
  const heroIsCloud = /^https?:\/\//i.test(heroImgUrl);

  // --- Resolved Footer Hero state ---
  const footerMode: FooterHeroMode =
    draft.footerHeroMode === 'photo' || draft.footerHeroMode === 'hybrid'
      ? draft.footerHeroMode
      : 'classic';
  const footerImgUrl = draft.footerHeroImageUrl || PRO_FOOTER_HERO_IMAGE_URL;
  const footerOpacity = typeof draft.footerHeroOpacity === 'number' ? draft.footerHeroOpacity : 72;
  const footerBrightness = typeof draft.footerHeroBrightness === 'number' ? draft.footerHeroBrightness : 95;
  const footerContrast = typeof draft.footerHeroContrast === 'number' ? draft.footerHeroContrast : 105;
  const footerBlur = typeof draft.footerHeroBlur === 'number' ? draft.footerHeroBlur : 0;
  const footerOverlay = typeof draft.footerHeroOverlayOpacity === 'number' ? draft.footerHeroOverlayOpacity : 70;
  const footerOverlayColor = draft.footerHeroOverlayColor || '#040E1A';
  const footerFocalPoint: FocalPointValue = draft.footerHeroFocalPoint || 'center center';
  const footerShowBanner = Boolean(draft.footerHeroShowBanner);
  const footerFileName = footerImgUrl.split('/').pop()?.split('?')[0] || footerImgUrl;
  const footerIsCloud = /^https?:\/\//i.test(footerImgUrl);

  // --- Smart Mode Switch Handlers ---
  const handleSelectHeroMode = (mode: HeroVisualMode) => {
    if (mode === '3d') {
      onPatchDraft({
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
        heroImgUrl.includes('hero_studio_centerpiece_1796852141384') && heroOpacity <= 20;
      onPatchDraft({
        heroMode: 'photo',
        heroShow3D: false,
        heroBackdropUrl: shouldPromoteProPhoto ? PRO_HERO_IMAGE_URL : heroImgUrl,
        heroBackdropOpacity: heroOpacity <= 25 ? 92 : heroOpacity,
        heroBackdropBrightness: heroBrightness === 100 ? 102 : heroBrightness,
        heroOverlayOpacity: heroOverlay >= 90 ? 52 : heroOverlay,
      });
      return;
    }

    // Hybrid mode (Photo + live 3D motion layer)
    const shouldPromoteHybridPhoto =
      heroImgUrl.includes('hero_studio_centerpiece_1796852141384') && heroOpacity <= 20;
    onPatchDraft({
      heroMode: 'hybrid',
      heroShow3D: true,
      heroBackdropUrl: shouldPromoteHybridPhoto ? PRO_HERO_IMAGE_URL : heroImgUrl,
      heroBackdropOpacity: heroOpacity <= 25 ? 68 : heroOpacity,
      heroOverlayOpacity: heroOverlay >= 90 ? 64 : heroOverlay,
      hero3DOpacity: hero3DOpacity === 100 ? 74 : hero3DOpacity,
    });
  };

  const handleSelectFooterMode = (mode: FooterHeroMode) => {
    if (mode === 'classic') {
      onPatchDraft({ footerHeroMode: 'classic' });
      return;
    }
    onPatchDraft({
      footerHeroMode: mode,
      footerHeroImageUrl: footerImgUrl || PRO_FOOTER_HERO_IMAGE_URL,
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

  const heroPreviewOverlayBg =
    heroMode === '3d'
      ? `radial-gradient(ellipse 78% 64% at 50% 45%, rgba(56, 189, 248, 0.16) 0%, ${hexToRgba(
          heroOverlayColor,
          0.56
        )} 44%, ${hexToRgba(heroOverlayColor, 0.96)} 86%)`
      : heroTextAlign === 'start'
      ? `linear-gradient(${isRtl ? '270deg' : '90deg'}, ${hexToRgba(
          heroOverlayColor,
          0.88
        )} 0%, ${hexToRgba(heroOverlayColor, 0.56)} 52%, ${hexToRgba(
          heroOverlayColor,
          0.22
        )} 100%)`
      : `linear-gradient(180deg, ${hexToRgba(heroOverlayColor, 0.52)} 0%, ${hexToRgba(
          heroOverlayColor,
          0.34
        )} 46%, ${hexToRgba(heroOverlayColor, 0.86)} 100%)`;

  return (
    <div className="space-y-6">
      {/* ===================================================================== */}
      {/* STUDIO 1: MAIN HERO VISUAL STUDIO (3D / PRO PHOTO / HYBRID)           */}
      {/* ===================================================================== */}
      <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-5 sm:p-6 space-y-5">
        {/* Header + Instant Save */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E8F0] dark:border-white/[0.08] pb-4">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {isRtl ? 'استوديو الهيرو الرئيسي (تبديل الأوضاع والتحكم البصري الشامل)' : 'Main Hero Visual Studio (Live Mode Switcher)'}
            </h3>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              {isRtl
                ? 'اختر وضع عرض الهيرو (ثلاثي الأبعاد 3D، صورة احترافية كاملة، أو وضع هجين) وعدّل كل تفصيل بمزامنة فورية مع الموقع.'
                : 'Switch between 3D WebGL, Full-Bleed Pro Photography, or Hybrid mode with instant live sync.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onPatchDraft({
                  heroMode: '3d',
                  heroShow3D: true,
                  heroBackdropUrl: '/src/assets/images/hero_studio_centerpiece_1796852141384.jpg',
                  heroBackdropOpacity: 12,
                  heroBackdropBrightness: 100,
                  heroBackdropContrast: 100,
                  heroBackdropBlur: 0,
                  heroOverlayOpacity: 100,
                  heroOverlayColor: '#040B16',
                  heroFocalPoint: 'center center',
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
                    ? 'تم تطبيق إعدادات الهيرو الرئيسي مباشرة على الموقع.'
                    : 'Main Hero studio settings applied live.'
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D72E8] px-4 py-2 text-xs font-bold text-white hover:bg-[#155DC0] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{saving ? '...' : isRtl ? 'حفظ وتطبيق لحظي' : 'Apply Live Now'}</span>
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
                descAr: 'صورة عالية الدقة بكامل الشاشة بدون 3D وسرعة تحميل فائقة',
                descEn: 'Crisp full-screen photography without WebGL overhead',
              },
              {
                id: 'hybrid' as HeroVisualMode,
                icon: Layers,
                titleAr: 'وضع هجين (صورة + 3D)',
                titleEn: 'Hybrid (Photo + 3D)',
                descAr: 'دمج الصورة الاحترافية الواضحة مع طبقة الحركة ثلاثية الأبعاد',
                descEn: 'Full photography blended with tunable 3D motion layer',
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
                      {isRtl ? 'نشط' : 'Active'}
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
          {/* Left: Live 16:9 Stage + Quick Curated Images + Upload */}
          <div className="xl:col-span-6 space-y-4">
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-[#DFE7F1] dark:border-white/[0.12] bg-[#030712]">
              <img
                src={heroImgUrl}
                alt="Live Hero Preview"
                referrerPolicy="no-referrer"
                style={{
                  opacity: heroOpacity / 100,
                  filter: heroFilterStyle || undefined,
                  objectPosition: heroFocalPoint,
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
                  <div className="h-32 w-32 rounded-full border border-[#38BDF8]/40 bg-[radial-gradient(circle,rgba(56,189,248,0.22)_0%,transparent_70%)] shadow-[0_0_50px_rgba(29,114,232,0.35)]" />
                </div>
              )}
              <div
                className={`absolute inset-0 flex flex-col justify-center p-5 sm:p-6 ${
                  heroTextAlign === 'start' ? 'items-start text-start' : 'items-center text-center'
                }`}
              >
                {heroShowEyebrow && (
                  <p className="mb-1.5 text-[10px] font-semibold text-[#BAE6FD] drop-shadow">
                    {isRtl ? draft.heroEyebrowAr : draft.heroEyebrowEn}
                  </p>
                )}
                <p className="max-w-md text-sm sm:text-base font-extrabold text-white line-clamp-2 [text-shadow:0_2px_12px_rgba(3,7,18,0.95)]">
                  {isRtl ? draft.heroTitleAr : draft.heroTitleEn}
                </p>
                {heroMode === 'photo' && heroTextAlign === 'start' && (
                  <p className="mt-1.5 max-w-sm text-[11px] text-[#E2E8F0] line-clamp-2">
                    {isRtl ? draft.heroSubtitleAr : draft.heroSubtitleEn}
                  </p>
                )}
                <div className="mt-3 flex items-center gap-2">
                  <span className="rounded-lg bg-[#1D72E8] px-3 py-1 text-[10px] font-bold text-white">
                    {isRtl ? draft.heroPrimaryCtaAr : draft.heroPrimaryCtaEn}
                  </span>
                  <span className="rounded-lg border border-white/30 bg-[#040E1A]/75 px-3 py-1 text-[10px] font-semibold text-white">
                    {isRtl ? draft.heroSecondaryCtaAr : draft.heroSecondaryCtaEn}
                  </span>
                </div>
              </div>
            </div>

            {/* Clean Unboxed Live Metadata Line */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B] dark:text-[#94A3B8] border-b border-[#E2E8F0] dark:border-white/[0.08] pb-3">
              <span className="truncate font-mono-tabular" title={heroImgUrl}>
                {isRtl ? 'الملف النشط:' : 'Active asset:'} {heroFileName}
              </span>
              <span>
                {heroMode === '3d'
                  ? isRtl
                    ? 'الوضع: ثلاثي الأبعاد 3D'
                    : 'Mode: 3D WebGL'
                  : heroMode === 'photo'
                  ? isRtl
                    ? 'الوضع: صورة احترافية كاملة'
                    : 'Mode: Pro Photo'
                  : isRtl
                  ? 'الوضع: هجين (صورة + 3D)'
                  : 'Mode: Hybrid'}{' '}
                ·{' '}
                <strong className="text-[#1D72E8] dark:text-[#38BDF8]">
                  {heroIsCloud
                    ? isRtl
                      ? 'Supabase Storage'
                      : 'Supabase Storage'
                    : isRtl
                    ? 'معرض الموقع'
                    : 'Built-in Gallery'}
                </strong>
              </span>
            </div>

            {/* Quick Curated Hero Gallery */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                {isRtl ? 'صور هيرو احترافية جاهزة (اختيار بنقرة واحدة)' : 'Curated Pro Hero Photography'}
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {HERO_CURATED_IMAGES.map((img) => {
                  const selected = heroImgUrl === img.url;
                  return (
                    <button
                      key={img.url}
                      type="button"
                      onClick={() =>
                        onPatchDraft({
                          heroBackdropUrl: img.url,
                          ...(heroMode !== '3d' && heroOpacity <= 20 ? { heroBackdropOpacity: 92 } : {}),
                        })
                      }
                      className={`group overflow-hidden rounded-lg border text-start transition-all cursor-pointer ${
                        selected
                          ? 'border-[#1D72E8] ring-1 ring-[#1D72E8]'
                          : 'border-[#E2E8F0] dark:border-white/[0.1] hover:border-[#2D8CFF]'
                      }`}
                    >
                      <div className="aspect-[16/10] w-full overflow-hidden bg-[#030712]">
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

            {/* Direct Upload / Media Library Picker */}
            <ImageSlotField
              labelAr="رفع صورة هيرو مخصصة من جهازك أو مكتبة الوسائط"
              labelEn="Upload Custom Hero Image or Pick from Media Library"
              value={heroImgUrl}
              onChange={(url) => onPatchDraft({ heroBackdropUrl: url })}
              onInstantSave={async (url) => {
                const nextDraft: PageContent = {
                  ...draft,
                  heroBackdropUrl: url,
                  ...(heroMode === 'photo' && heroOpacity <= 25 ? { heroBackdropOpacity: 92 } : {}),
                  ...(heroMode === '3d' && heroOpacity <= 20 ? { heroBackdropOpacity: 70 } : {}),
                };
                onPatchDraft(nextDraft);
                await onInstantSave(
                  nextDraft,
                  isRtl ? 'تم رفع وتطبيق صورة الهيرو الجديدة فوراً.' : 'Hero image uploaded and applied live.'
                );
              }}
              category="hero"
              actor={actor}
              notify={notify}
            />
          </div>

          {/* Right: Full Studio Controls (Sliders, Overlay Tint, 9-Point Focal Grid, Alignment, Toggles) */}
          <div className="xl:col-span-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#111A2B] p-4">
              <SliderControl
                label={isRtl ? 'وضوح الصورة (Opacity)' : 'Image Opacity'}
                value={heroOpacity}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => onPatchDraft({ heroBackdropOpacity: v })}
              />
              <SliderControl
                label={isRtl ? 'السطوع (Brightness)' : 'Brightness'}
                value={heroBrightness}
                min={40}
                max={160}
                unit="%"
                onChange={(v) => onPatchDraft({ heroBackdropBrightness: v })}
              />
              <SliderControl
                label={isRtl ? 'التباين (Contrast)' : 'Contrast'}
                value={heroContrast}
                min={60}
                max={150}
                unit="%"
                onChange={(v) => onPatchDraft({ heroBackdropContrast: v })}
              />
              <SliderControl
                label={isRtl ? 'التمويه / الضبابية (Blur)' : 'Backdrop Blur'}
                value={heroBlur}
                min={0}
                max={12}
                unit="px"
                onChange={(v) => onPatchDraft({ heroBackdropBlur: v })}
              />
              <SliderControl
                label={isRtl ? 'شدة طبقة التعتيم (Overlay)' : 'Overlay Strength'}
                value={heroOverlay}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => onPatchDraft({ heroOverlayOpacity: v })}
              />
              {heroMode === 'hybrid' && (
                <SliderControl
                  label={isRtl ? 'شدة طبقة 3D فوق الصورة' : '3D Layer Opacity'}
                  value={hero3DOpacity}
                  min={20}
                  max={100}
                  unit="%"
                  onChange={(v) => onPatchDraft({ hero3DOpacity: v })}
                />
              )}
            </div>

            {/* Overlay Tint Color + Focal Point + Text Alignment */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#111A2B] p-4">
              {/* Overlay Tint */}
              <div className="space-y-2.5">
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
                      onClick={() => onPatchDraft({ heroOverlayColor: sw.hex })}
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
                      onChange={(e) => onPatchDraft({ heroOverlayColor: e.target.value.toUpperCase() })}
                      aria-label={isRtl ? 'اختيار لون تعتيم مخصص' : 'Custom overlay tint'}
                      className="h-10 w-10 cursor-pointer border-0 p-0"
                    />
                  </label>
                </div>

                {/* Text Alignment */}
                <div className="pt-2 space-y-1.5">
                  <span className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                    {isRtl ? 'محاذاة نصوص وأزرار الهيرو' : 'Hero Text Alignment'}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-white dark:bg-[#0B1220] p-1 border border-[#E2E8F0] dark:border-white/[0.1]">
                    <button
                      type="button"
                      onClick={() => onPatchDraft({ heroTextAlign: 'center' })}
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
                      onClick={() => onPatchDraft({ heroTextAlign: 'start' })}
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

              {/* 9-Point Focal Grid */}
              <FocalPointPicker
                label={isRtl ? 'موضع تركيز الصورة (Focal Point)' : 'Image Focal Point'}
                value={heroFocalPoint}
                lang={lang}
                onChange={(v) => onPatchDraft({ heroFocalPoint: v })}
              />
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
                    onChange={(e) => onPatchDraft({ heroShowEyebrow: e.target.checked })}
                    className="h-4 w-4 accent-[#1D72E8]"
                  />
                  <span>{isRtl ? 'الشريط العلوي' : 'Top Eyebrow'}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-[#334155] dark:text-[#CBD5E1]">
                  <input
                    type="checkbox"
                    checked={heroShowHighlights}
                    onChange={(e) => onPatchDraft({ heroShowHighlights: e.target.checked })}
                    className="h-4 w-4 accent-[#1D72E8]"
                  />
                  <span>{isRtl ? 'شريط المزايا' : 'Highlights Strip'}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-[#334155] dark:text-[#CBD5E1]">
                  <input
                    type="checkbox"
                    checked={heroShowScrollCue}
                    onChange={(e) => onPatchDraft({ heroShowScrollCue: e.target.checked })}
                    className="h-4 w-4 accent-[#1D72E8]"
                  />
                  <span>{isRtl ? 'مؤشر التمرير' : 'Scroll Cue'}</span>
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* STUDIO 2: INDEPENDENT FOOTER HERO STUDIO                              */}
      {/* ===================================================================== */}
      <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-5 sm:p-6 space-y-5">
        {/* Header + Instant Save */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E8F0] dark:border-white/[0.08] pb-4">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {isRtl ? 'استوديو هيرو التذييل المستقل (Footer Hero Studio)' : 'Independent Footer Hero Studio'}
            </h3>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              {isRtl
                ? 'تحكم مستقل بالكامل في تذييل الموقع بصورته الاحترافية وإضاءته ومؤثراته وشريط الهيرو الختامي.'
                : 'Independent visual studio for the site footer with its own photography, filters, overlay tint, and optional hero banner.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onPatchDraft({
                  footerHeroMode: 'classic',
                  footerHeroImageUrl: PRO_FOOTER_HERO_IMAGE_URL,
                  footerHeroOpacity: 72,
                  footerHeroBrightness: 95,
                  footerHeroContrast: 105,
                  footerHeroBlur: 0,
                  footerHeroOverlayOpacity: 70,
                  footerHeroOverlayColor: '#040E1A',
                  footerHeroFocalPoint: 'center center',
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
                    ? 'تم تطبيق إعدادات هيرو التذييل مباشرة على الموقع.'
                    : 'Footer Hero studio settings applied live.'
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D72E8] px-4 py-2 text-xs font-bold text-white hover:bg-[#155DC0] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{saving ? '...' : isRtl ? 'حفظ وتطبيق لحظي' : 'Apply Live Now'}</span>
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
                descAr: 'صورة بانورامية كاملة للتذييل بتحكم شامل في السطوع والتباين والتعتيم',
                descEn: 'Full-bleed panoramic footer photo with studio filter controls',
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
                      {isRtl ? 'نشط' : 'Active'}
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

        {/* Footer Live Preview + Controls */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left: Live Footer Preview + Curated Footer Images + Upload */}
          <div className="xl:col-span-6 space-y-4">
            <div className="relative overflow-hidden rounded-xl border border-[#DFE7F1] dark:border-white/[0.12] bg-[#040E1A] p-5 text-[#CBD5E1] min-h-[210px] flex flex-col justify-between">
              <img
                src={footerMode === 'classic' ? draft.ctaBackdropUrl || footerImgUrl : footerImgUrl}
                alt="Footer Hero Preview"
                referrerPolicy="no-referrer"
                style={{
                  opacity: footerMode === 'classic' ? 0.08 : footerOpacity / 100,
                  filter: footerMode === 'classic' ? undefined : footerFilterStyle || undefined,
                  objectPosition: footerFocalPoint,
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
                      : `linear-gradient(180deg, ${hexToRgba(footerOverlayColor, 0.72)} 0%, ${hexToRgba(
                          footerOverlayColor,
                          0.62
                        )} 46%, ${hexToRgba(footerOverlayColor, 0.96)} 100%)`,
                }}
              />

              <div className="relative z-10 space-y-4">
                {footerShowBanner && (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-3.5">
                    <div className="space-y-1 max-w-sm">
                      <p className="text-xs sm:text-sm font-extrabold text-white line-clamp-1">
                        {isRtl ? draft.footerHeroTitleAr : draft.footerHeroTitleEn}
                      </p>
                      <p className="text-[10px] text-[#E2E8F0] line-clamp-2">
                        {isRtl ? draft.footerHeroSubtitleAr : draft.footerHeroSubtitleEn}
                      </p>
                    </div>
                    <span className="rounded-lg bg-[#1D72E8] px-3 py-1 text-[10px] font-bold text-white whitespace-nowrap">
                      {isRtl ? draft.footerHeroCtaAr : draft.footerHeroCtaEn}
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-3 text-[10px]">
                  <div className="space-y-1">
                    <p className="font-bold text-white">{isRtl ? 'تقنية متقدمة' : 'Advanced Technology'}</p>
                    <p className="text-[#94A3B8] line-clamp-2">
                      {isRtl ? 'مواقع ومتاجر · أنظمة وشبكات · ذكاء اصطناعي' : 'Websites · Systems · AI'}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="font-semibold text-white">{isRtl ? 'روابط الموقع' : 'Navigation'}</p>
                    <p className="text-[#94A3B8]">{isRtl ? 'الرئيسية · الخدمات · المشاريع' : 'Home · Services · Projects'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="font-semibold text-white">{isRtl ? 'بيانات التواصل' : 'Contact'}</p>
                    <p className="text-[#94A3B8] truncate">advancedtechnology7710@gmail.com</p>
                  </div>
                </div>
              </div>

              <div className="relative z-10 mt-4 flex items-center justify-between border-t border-white/15 pt-2.5 text-[10px] text-[#94A3B8]">
                <span>© {new Date().getFullYear()} {isRtl ? 'تقنية متقدمة' : 'Advanced Technology'}</span>
                <span className="text-[#38BDF8] font-semibold">
                  {footerMode === 'classic'
                    ? isRtl
                      ? 'وضع كلاسيكي'
                      : 'Classic'
                    : footerMode === 'photo'
                    ? isRtl
                      ? 'هيرو صورة احترافية'
                      : 'Pro Photo Hero'
                    : isRtl
                    ? 'هيرو متوهج مدمج'
                    : 'Hybrid Hero'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B] dark:text-[#94A3B8] border-b border-[#E2E8F0] dark:border-white/[0.08] pb-3">
              <span className="truncate font-mono-tabular" title={footerImgUrl}>
                {isRtl ? 'صورة التذييل:' : 'Footer asset:'} {footerFileName}
              </span>
              <span className="font-semibold text-[#1D72E8] dark:text-[#38BDF8]">
                {footerIsCloud ? 'Supabase Storage' : isRtl ? 'معرض الموقع' : 'Built-in Gallery'}
              </span>
            </div>

            {/* Curated Footer Gallery */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                {isRtl ? 'صور هيرو التذييل الجاهزة' : 'Curated Footer Hero Photography'}
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {FOOTER_CURATED_IMAGES.map((img) => {
                  const selected = footerImgUrl === img.url;
                  return (
                    <button
                      key={img.url}
                      type="button"
                      onClick={() =>
                        onPatchDraft({
                          footerHeroImageUrl: img.url,
                          ...(footerMode === 'classic' ? { footerHeroMode: 'photo' } : {}),
                        })
                      }
                      className={`group overflow-hidden rounded-lg border text-start transition-all cursor-pointer ${
                        selected
                          ? 'border-[#1D72E8] ring-1 ring-[#1D72E8]'
                          : 'border-[#E2E8F0] dark:border-white/[0.1] hover:border-[#2D8CFF]'
                      }`}
                    >
                      <div className="aspect-[16/10] w-full overflow-hidden bg-[#040E1A]">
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
              labelAr="رفع صورة هيرو التذييل المخصصة (تُحفظ وتظهر فوراً)"
              labelEn="Upload Custom Footer Hero Image (Instant Live Sync)"
              value={footerImgUrl}
              onChange={(url) => onPatchDraft({ footerHeroImageUrl: url })}
              onInstantSave={async (url) => {
                const nextDraft: PageContent = {
                  ...draft,
                  footerHeroImageUrl: url,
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

          {/* Right: Footer Sliders + Tint + Focal Grid + Optional Footer Hero Banner Copy */}
          <div className="xl:col-span-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#111A2B] p-4">
              <SliderControl
                label={isRtl ? 'وضوح صورة التذييل' : 'Footer Image Opacity'}
                value={footerOpacity}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => onPatchDraft({ footerHeroOpacity: v })}
              />
              <SliderControl
                label={isRtl ? 'السطوع (Brightness)' : 'Brightness'}
                value={footerBrightness}
                min={40}
                max={160}
                unit="%"
                onChange={(v) => onPatchDraft({ footerHeroBrightness: v })}
              />
              <SliderControl
                label={isRtl ? 'التباين (Contrast)' : 'Contrast'}
                value={footerContrast}
                min={60}
                max={150}
                unit="%"
                onChange={(v) => onPatchDraft({ footerHeroContrast: v })}
              />
              <SliderControl
                label={isRtl ? 'التمويه (Blur)' : 'Backdrop Blur'}
                value={footerBlur}
                min={0}
                max={12}
                unit="px"
                onChange={(v) => onPatchDraft({ footerHeroBlur: v })}
              />
              <div className="sm:col-span-2">
                <SliderControl
                  label={isRtl ? 'شدة طبقة التعتيم فوق صورة التذييل' : 'Footer Overlay Strength'}
                  value={footerOverlay}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => onPatchDraft({ footerHeroOverlayOpacity: v })}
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
                      onClick={() => onPatchDraft({ footerHeroOverlayColor: sw.hex })}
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
                      onChange={(e) => onPatchDraft({ footerHeroOverlayColor: e.target.value.toUpperCase() })}
                      aria-label={isRtl ? 'لون تعتيم مخصص للتذييل' : 'Custom footer overlay tint'}
                      className="h-10 w-10 cursor-pointer border-0 p-0"
                    />
                  </label>
                </div>
              </div>

              <FocalPointPicker
                label={isRtl ? 'موضع تركيز صورة التذييل' : 'Footer Image Focal Point'}
                value={footerFocalPoint}
                lang={lang}
                onChange={(v) => onPatchDraft({ footerHeroFocalPoint: v })}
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
                  onChange={(e) => onPatchDraft({ footerHeroShowBanner: e.target.checked })}
                  className="h-4 w-4 accent-[#1D72E8]"
                />
              </label>

              {footerShowBanner && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 border-t border-[#E2E8F0] dark:border-white/[0.08] pt-3">
                  <label className="block space-y-1 text-xs">
                    <span className="text-[#475569] dark:text-[#CBD5E1]">عنوان هيرو التذييل (AR)</span>
                    <input
                      value={draft.footerHeroTitleAr || ''}
                      onChange={(e) => onPatchDraft({ footerHeroTitleAr: e.target.value })}
                      className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-1.5 text-xs"
                    />
                  </label>
                  <label className="block space-y-1 text-xs">
                    <span className="text-[#475569] dark:text-[#CBD5E1]">Footer Hero Title (EN)</span>
                    <input
                      value={draft.footerHeroTitleEn || ''}
                      onChange={(e) => onPatchDraft({ footerHeroTitleEn: e.target.value })}
                      className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-1.5 text-xs"
                    />
                  </label>
                  <label className="block space-y-1 text-xs">
                    <span className="text-[#475569] dark:text-[#CBD5E1]">وصف هيرو التذييل (AR)</span>
                    <input
                      value={draft.footerHeroSubtitleAr || ''}
                      onChange={(e) => onPatchDraft({ footerHeroSubtitleAr: e.target.value })}
                      className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-1.5 text-xs"
                    />
                  </label>
                  <label className="block space-y-1 text-xs">
                    <span className="text-[#475569] dark:text-[#CBD5E1]">Footer Hero Subtitle (EN)</span>
                    <input
                      value={draft.footerHeroSubtitleEn || ''}
                      onChange={(e) => onPatchDraft({ footerHeroSubtitleEn: e.target.value })}
                      className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-1.5 text-xs"
                    />
                  </label>
                  <label className="block space-y-1 text-xs">
                    <span className="text-[#475569] dark:text-[#CBD5E1]">نص زر الإجراء (AR)</span>
                    <input
                      value={draft.footerHeroCtaAr || ''}
                      onChange={(e) => onPatchDraft({ footerHeroCtaAr: e.target.value })}
                      className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-1.5 text-xs"
                    />
                  </label>
                  <label className="block space-y-1 text-xs">
                    <span className="text-[#475569] dark:text-[#CBD5E1]">Footer CTA Button (EN)</span>
                    <input
                      value={draft.footerHeroCtaEn || ''}
                      onChange={(e) => onPatchDraft({ footerHeroCtaEn: e.target.value })}
                      className="w-full rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] text-[#0F172A] dark:text-[#F8FAFC] px-3 py-1.5 text-xs"
                    />
                  </label>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
