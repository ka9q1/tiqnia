import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  Layers,
  Loader2,
  Palette,
  Pipette,
  Plus,
  RotateCcw,
  Save,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  deleteThemePreset,
  resetGlobalThemeToDefault,
  saveGlobalTheme,
  savePageThemeOverride,
  saveThemePreset,
} from '../../lib/cmsRepository';
import { getSupabaseAccessToken } from '../../lib/supabaseClient';
import {
  buildGradientCss,
  computeContrastRatio,
  DEFAULT_THEME_COLORS,
  DEFAULT_THEME_GRADIENTS,
  hexToRgb,
  PUBLIC_THEME_ROUTES,
  rgbToHex,
  sanitizeHexColor,
} from '../../lib/themeEngine';
import type {
  AdminRole,
  AiThemeProposal,
  GradientConfig,
  GradientTargetKey,
  ThemeColors,
  ThemeGradients,
} from '../../types/cms';

type StudioTab = 'global' | 'pages' | 'gradients' | 'eyedropper' | 'ai' | 'presets';

interface AdminThemeStudioProps {
  actor: { email: string; role: AdminRole };
  notify: (msg: string, isError?: boolean) => void;
  refreshPrivate: () => Promise<void>;
}

const COLOR_TOKEN_META: {
  key: keyof ThemeColors;
  ar: string;
  en: string;
  group: 'brand' | 'surfaces' | 'text' | 'chrome';
}[] = [
  { key: 'primary', ar: 'اللون الأساسي (Primary)', en: 'Primary Brand', group: 'brand' },
  { key: 'secondary', ar: 'اللون الثانوي (Secondary)', en: 'Secondary Brand', group: 'brand' },
  { key: 'accent', ar: 'لون التمييز (Accent)', en: 'Accent Highlight', group: 'brand' },
  { key: 'background', ar: 'الخلفية الرئيسية', en: 'Main Background', group: 'surfaces' },
  { key: 'surface', ar: 'خلفية البطاقات (Surface)', en: 'Card Surface', group: 'surfaces' },
  { key: 'border', ar: 'لون الحدود والفواصل', en: 'Borders & Dividers', group: 'surfaces' },
  { key: 'textPrimary', ar: 'النصوص الرئيسية', en: 'Primary Text', group: 'text' },
  { key: 'textSecondary', ar: 'النصوص الفرعية', en: 'Secondary Text', group: 'text' },
  { key: 'buttonBg', ar: 'خلفية الأزرار', en: 'Button Background', group: 'chrome' },
  { key: 'buttonText', ar: 'نص الأزرار', en: 'Button Text', group: 'chrome' },
  { key: 'headerBg', ar: 'خلفية الهيدر', en: 'Header Background', group: 'chrome' },
  { key: 'headerText', ar: 'نص الهيدر', en: 'Header Text', group: 'chrome' },
  { key: 'footerBg', ar: 'خلفية الفوتر', en: 'Footer Background', group: 'chrome' },
  { key: 'footerText', ar: 'نص الفوتر', en: 'Footer Text', group: 'chrome' },
];

const GRADIENT_TARGETS: { key: GradientTargetKey; ar: string; en: string }[] = [
  { key: 'hero', ar: 'قسم الهيرو (Hero)', en: 'Hero Section' },
  { key: 'button', ar: 'الأزرار الرئيسية (Buttons)', en: 'Primary Buttons' },
  { key: 'background', ar: 'خلفية الصفحات (Background)', en: 'Page Background' },
  { key: 'text', ar: 'تدرج العناوين (Heading Text)', en: 'Heading Text' },
];

const AI_STYLE_CHIPS = [
  { ar: 'فخم داكن وتقني', en: 'Dark Tech Luxury' },
  { ar: 'عصري هادئ ومشرق', en: 'Modern Calm Light' },
  { ar: 'مؤسسي رسمي عالي التباين', en: 'Executive High Contrast' },
  { ar: 'جريء بتدرجات نيون راقية', en: 'Bold Refined Gradients' },
];

function LiveThemePreviewCard({
  colors,
  gradients,
  lang,
  title,
}: {
  colors: ThemeColors;
  gradients: ThemeGradients;
  lang: 'ar' | 'en';
  title?: string;
}) {
  const heroBg = gradients.hero.enabled ? buildGradientCss(gradients.hero) : colors.secondary;
  const btnBg = gradients.button.enabled ? buildGradientCss(gradients.button) : colors.buttonBg;
  const pageBg = gradients.background.enabled ? buildGradientCss(gradients.background) : colors.background;
  const headingStyle: React.CSSProperties = gradients.text.enabled
    ? {
        backgroundImage: buildGradientCss(gradients.text),
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        color: 'transparent',
      }
    : { color: colors.textPrimary };

  const textContrast = computeContrastRatio(colors.textPrimary, colors.background);
  const btnContrast = computeContrastRatio(colors.buttonText, colors.buttonBg);

  return (
    <div className="rounded-2xl border border-[#E2E8F0] dark:border-white/[0.1] overflow-hidden shadow-sm">
      <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-[#F8FAFC] dark:bg-[#0B1220] border-b border-[#E2E8F0] dark:border-white/[0.08] text-[11px]">
        <span className="inline-flex items-center gap-1.5 font-bold text-[#0F172A] dark:text-[#F8FAFC]">
          <Eye className="h-3.5 w-3.5 text-[#1D72E8]" />
          <span>{title || (lang === 'ar' ? 'معاينة حية للموقع قبل الحفظ' : 'Live Website Preview')}</span>
        </span>
        <div className="flex items-center gap-2 font-mono-tabular">
          <span
            className={`px-1.5 py-0.5 rounded font-semibold ${
              textContrast >= 4.5
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
            }`}
          >
            Text {textContrast}:1
          </span>
          <span
            className={`px-1.5 py-0.5 rounded font-semibold ${
              btnContrast >= 4.5
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
            }`}
          >
            Btn {btnContrast}:1
          </span>
        </div>
      </div>

      {/* Mini Site Shell */}
      <div style={{ background: pageBg, color: colors.textPrimary }}>
        {/* Mini Header */}
        <div
          className="px-4 py-2.5 flex items-center justify-between border-b text-[11px]"
          style={{
            backgroundColor: colors.headerBg,
            color: colors.headerText,
            borderColor: colors.border,
          }}
        >
          <span className="font-bold flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: colors.primary }} />
            <span>{lang === 'ar' ? 'تقنية متقدمة' : 'Advanced Tech'}</span>
          </span>
          <div className="flex items-center gap-2.5 opacity-80">
            <span>{lang === 'ar' ? 'الخدمات' : 'Services'}</span>
            <span>{lang === 'ar' ? 'المشاريع' : 'Projects'}</span>
            <span
              className="px-2 py-0.5 rounded text-[10px] font-semibold"
              style={{ background: btnBg, color: colors.buttonText }}
            >
              {lang === 'ar' ? 'تواصل' : 'Contact'}
            </span>
          </div>
        </div>

        {/* Mini Hero */}
        <div className="p-4 text-white space-y-2" style={{ background: heroBg }}>
          <span className="inline-block text-[10px] font-semibold" style={{ color: colors.accent }}>
            {lang === 'ar' ? 'بناء المستقبل الرقمي' : 'Building the Digital Future'}
          </span>
          <p className="text-sm font-bold leading-snug text-white">
            {lang === 'ar' ? 'حلول تقنية متكاملة تصنع نجاح أعمالك' : 'Integrated Tech Solutions That Drive Growth'}
          </p>
          <div className="flex items-center gap-2 pt-1">
            <span
              className="inline-block rounded-lg px-3 py-1 text-[11px] font-bold"
              style={{ background: btnBg, color: colors.buttonText }}
            >
              {lang === 'ar' ? 'ابدأ مشروعك' : 'Start Project'}
            </span>
            <span className="inline-block rounded-lg border border-white/25 px-2.5 py-1 text-[11px] text-white/90">
              {lang === 'ar' ? 'خدماتنا' : 'Services'}
            </span>
          </div>
        </div>

        {/* Mini Cards Area */}
        <div className="p-4 space-y-3">
          <p className="text-xs font-bold" style={headingStyle}>
            {lang === 'ar' ? 'خدماتنا وحلولنا الذكية' : 'Smart Services & Solutions'}
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className="rounded-xl p-3 border space-y-1.5"
                style={{
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                }}
              >
                <span className="text-[10px] font-bold font-mono-tabular" style={{ color: colors.primary }}>
                  0{idx + 1}.
                </span>
                <p className="text-xs font-bold" style={{ color: colors.textPrimary }}>
                  {idx === 0
                    ? lang === 'ar'
                      ? 'تطوير المواقع'
                      : 'Web Systems'
                    : lang === 'ar'
                    ? 'الأمن السيبراني'
                    : 'Cybersecurity'}
                </p>
                <p className="text-[10px] leading-relaxed" style={{ color: colors.textSecondary }}>
                  {lang === 'ar' ? 'تصميم احترافي وأداء سريع' : 'High-craft engineering & speed'}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Mini Footer */}
        <div
          className="px-4 py-2.5 flex items-center justify-between text-[10px]"
          style={{
            backgroundColor: colors.footerBg,
            color: colors.footerText,
          }}
        >
          <span>© Advanced Technology</span>
          <span style={{ color: colors.accent }}>{lang === 'ar' ? 'جميع الحقوق محفوظة' : 'All Rights Reserved'}</span>
        </div>
      </div>
    </div>
  );
}

export const AdminThemeStudio: React.FC<AdminThemeStudioProps> = ({ actor, notify, refreshPrivate }) => {
  const { lang, themeSettings, pageThemes, themePresets, refreshCms } = useApp();
  const isRtl = lang === 'ar';

  const [subTab, setSubTab] = useState<StudioTab>('global');
  const [saving, setSaving] = useState(false);

  // Global draft state
  const [globalColors, setGlobalColors] = useState<ThemeColors>(themeSettings.colors);
  const [globalGradients, setGlobalGradients] = useState<ThemeGradients>(themeSettings.gradients);
  const [globalCustomized, setGlobalCustomized] = useState<boolean>(themeSettings.isCustomized);

  // Per-page draft state
  const [selectedRoute, setSelectedRoute] = useState<string>(PUBLIC_THEME_ROUTES[0].routePath);
  const [pageEnabled, setPageEnabled] = useState<boolean>(false);
  const [pageColors, setPageColors] = useState<ThemeColors>(themeSettings.colors);
  const [pageGradients, setPageGradients] = useState<ThemeGradients>(themeSettings.gradients);

  // Gradient builder state
  const [gradientScope, setGradientScope] = useState<'global' | 'page'>('global');
  const [gradientTarget, setGradientTarget] = useState<GradientTargetKey>('hero');

  // Image color picker (eyedropper) state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pickerImageLoaded, setPickerImageLoaded] = useState(false);
  const [pickerImageName, setPickerImageName] = useState('');
  const [hoverColor, setHoverColor] = useState<{ hex: string; rgb: string; x: number; y: number } | null>(null);
  const [pickedHex, setPickedHex] = useState<string>('#1D72E8');
  const [pickedHistory, setPickedHistory] = useState<string[]>([]);
  const [assignScope, setAssignScope] = useState<'global' | 'page'>('global');
  const [assignToken, setAssignToken] = useState<keyof ThemeColors>('primary');
  const [copiedHex, setCopiedHex] = useState(false);

  // AI Design Assistant (Gemini) state
  const [aiImageDataUrl, setAiImageDataUrl] = useState<string>('');
  const [aiImageName, setAiImageName] = useState<string>('');
  const [aiPrompt, setAiPrompt] = useState<string>('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string>('');
  const [aiProposals, setAiProposals] = useState<AiThemeProposal[]>([]);
  const [aiTargetPage, setAiTargetPage] = useState<string>(PUBLIC_THEME_ROUTES[0].routePath);

  // Preset save modal/form state
  const [presetNameAr, setPresetNameAr] = useState('');
  const [presetNameEn, setPresetNameEn] = useState('');
  const [presetDescAr, setPresetDescAr] = useState('');

  // Sync global draft when Supabase snapshot updates
  useEffect(() => {
    setGlobalColors(themeSettings.colors);
    setGlobalGradients(themeSettings.gradients);
    setGlobalCustomized(themeSettings.isCustomized);
  }, [themeSettings]);

  // Sync per-page draft when selectedRoute or pageThemes changes
  useEffect(() => {
    const existing = pageThemes.find((p) => p.routePath === selectedRoute);
    if (existing) {
      setPageEnabled(existing.isEnabled);
      setPageColors(existing.colors);
      setPageGradients(existing.gradients);
    } else {
      setPageEnabled(false);
      setPageColors({ ...globalColors });
      setPageGradients(JSON.parse(JSON.stringify(globalGradients)) as ThemeGradients);
    }
  }, [selectedRoute, pageThemes]);

  const activeGradientConfig: GradientConfig = useMemo(() => {
    return gradientScope === 'global' ? globalGradients[gradientTarget] : pageGradients[gradientTarget];
  }, [gradientScope, gradientTarget, globalGradients, pageGradients]);

  const updateActiveGradient = (updater: (prev: GradientConfig) => GradientConfig) => {
    if (gradientScope === 'global') {
      setGlobalGradients((prev) => ({ ...prev, [gradientTarget]: updater(prev[gradientTarget]) }));
    } else {
      setPageGradients((prev) => ({ ...prev, [gradientTarget]: updater(prev[gradientTarget]) }));
    }
  };

  /* --- SAVE / RESET HANDLERS --- */
  const handleSaveGlobalTheme = async () => {
    setSaving(true);
    const res = await saveGlobalTheme(
      {
        id: 'default',
        isCustomized: true,
        colors: globalColors,
        gradients: globalGradients,
        activePresetId: null,
        updatedAt: new Date().toISOString(),
      },
      actor
    );
    setSaving(false);
    if (!res.ok) {
      notify(res.error || (isRtl ? 'تعذر حفظ ألوان الموقع في Supabase.' : 'Failed to save global theme.'), true);
      return;
    }
    setGlobalCustomized(true);
    await refreshCms();
    await refreshPrivate();
    notify(
      isRtl
        ? 'تم حفظ وتطبيق ألوان وتدرجات الموقع العام في Supabase بنجاح.'
        : 'Global website theme saved to Supabase and applied live.'
    );
  };

  const handleResetToOriginal = async () => {
    setSaving(true);
    const res = await resetGlobalThemeToDefault(actor);
    setSaving(false);
    if (!res.ok) {
      notify(res.error || (isRtl ? 'تعذر استعادة الألوان الأصلية.' : 'Failed to reset theme.'), true);
      return;
    }
    setGlobalColors({ ...DEFAULT_THEME_COLORS });
    setGlobalGradients(JSON.parse(JSON.stringify(DEFAULT_THEME_GRADIENTS)) as ThemeGradients);
    setGlobalCustomized(false);
    await refreshCms();
    await refreshPrivate();
    notify(
      isRtl
        ? 'تمت استعادة الألوان والتصميم الأصلي للموقع بالكامل.'
        : 'Original default website colors restored.'
    );
  };

  const handleSavePageTheme = async () => {
    const routeMeta = PUBLIC_THEME_ROUTES.find((r) => r.routePath === selectedRoute);
    setSaving(true);
    const res = await savePageThemeOverride(
      {
        routePath: selectedRoute,
        labelAr: routeMeta?.labelAr || selectedRoute,
        labelEn: routeMeta?.labelEn || selectedRoute,
        isEnabled: pageEnabled,
        colors: pageColors,
        gradients: pageGradients,
      },
      actor
    );
    setSaving(false);
    if (!res.ok) {
      notify(res.error || (isRtl ? 'تعذر حفظ تخصيص الصفحة.' : 'Failed to save page override.'), true);
      return;
    }
    await refreshCms();
    await refreshPrivate();
    notify(
      isRtl
        ? `تم حفظ إعدادات ألوان صفحة "${routeMeta?.labelAr || selectedRoute}" بنجاح.`
        : `Saved theme override for "${routeMeta?.labelEn || selectedRoute}".`
    );
  };

  /* --- IMAGE COLOR PICKER (<canvas>) HANDLERS --- */
  const handleEyedropperFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) {
      notify(isRtl ? 'يرجى اختيار ملف صورة صالح.' : 'Please pick a valid image file.', true);
      return;
    }
    setPickerImageName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const maxW = 680;
        const maxH = 420;
        const ratio = Math.min(maxW / img.width, maxH / img.height, 1);
        canvas.width = Math.max(1, Math.round(img.width * ratio));
        canvas.height = Math.max(1, Math.round(img.height * ratio));
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setPickerImageLoaded(true);
        setHoverColor(null);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const sampleCanvasPixel = (e: React.MouseEvent<HTMLCanvasElement>): { hex: string; rgb: string; x: number; y: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas || !pickerImageLoaded) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(rect.width, 1);
    const scaleY = canvas.height / Math.max(rect.height, 1);
    const x = Math.max(0, Math.min(canvas.width - 1, Math.floor((e.clientX - rect.left) * scaleX)));
    const y = Math.max(0, Math.min(canvas.height - 1, Math.floor((e.clientY - rect.top) * scaleY)));
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    const pixel = ctx.getImageData(x, y, 1, 1).data;
    const hex = rgbToHex(pixel[0], pixel[1], pixel[2]);
    return { hex, rgb: `rgb(${pixel[0]}, ${pixel[1]}, ${pixel[2]})`, x, y };
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const sampled = sampleCanvasPixel(e);
    if (!sampled) return;
    setPickedHex(sampled.hex);
    setPickedHistory((prev) => [sampled.hex, ...prev.filter((c) => c !== sampled.hex)].slice(0, 12));
  };

  const handleAssignPickedColor = () => {
    const safe = sanitizeHexColor(pickedHex, '#1D72E8');
    if (assignScope === 'global') {
      setGlobalColors((prev) => ({ ...prev, [assignToken]: safe }));
    } else {
      setPageColors((prev) => ({ ...prev, [assignToken]: safe }));
      setPageEnabled(true);
    }
    const tokenInfo = COLOR_TOKEN_META.find((t) => t.key === assignToken);
    notify(
      isRtl
        ? `تم تعيين اللون ${safe} إلى "${tokenInfo?.ar || assignToken}" (${assignScope === 'global' ? 'الموقع العام' : selectedRoute}). لا تنسَ الضغط على حفظ.`
        : `Assigned ${safe} to "${tokenInfo?.en || assignToken}". Click Save to publish.`
    );
  };

  const handleAddPickedToGradient = () => {
    const safe = sanitizeHexColor(pickedHex, '#1D72E8');
    updateActiveGradient((prev) => ({
      ...prev,
      enabled: true,
      stops: [
        ...prev.stops,
        { id: `stop-${Date.now()}`, color: safe, position: Math.min(100, Math.round(prev.stops.length * 25)) },
      ].slice(0, 8),
    }));
    notify(
      isRtl
        ? `تمت إضافة اللون ${safe} كنقطة لونية في منشئ التدرجات (${gradientTarget}).`
        : `Added ${safe} as a stop in Gradient Builder (${gradientTarget}).`
    );
  };

  /* --- GEMINI AI THEME ASSISTANT HANDLERS --- */
  const handleAiFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type.toLowerCase())) {
      setAiError(isRtl ? 'يرجى إرفاق صورة بصيغة PNG أو JPG أو WebP.' : 'Please select a PNG, JPG, or WebP image.');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setAiError(isRtl ? 'حجم الصورة يتجاوز الحد الأقصى (8 ميجابايت).' : 'Image exceeds 8 MB limit.');
      return;
    }
    setAiError('');
    setAiImageName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      // Compress large images lightly via canvas before sending to Gemini to ensure fast response
      const rawUrl = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        const maxDim = 1024;
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setAiImageDataUrl(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const outMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        setAiImageDataUrl(canvas.toDataURL(outMime, 0.85));
      };
      img.onerror = () => setAiImageDataUrl(rawUrl);
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateAiThemes = async () => {
    if (!aiImageDataUrl) {
      setAiError(isRtl ? 'يرجى إرفاق صورة أولاً لتحليلها عبر Gemini.' : 'Please attach an image first.');
      return;
    }
    setAiError('');
    setAiLoading(true);
    try {
      const token = await getSupabaseAccessToken();
      if (!token) {
        setAiLoading(false);
        setAiError(
          isRtl
            ? 'جلسة تسجيل الدخول عبر Supabase غير نشطة. يرجى إعادة تسجيل الدخول.'
            : 'Active Supabase session required. Please sign in again.'
        );
        return;
      }

      const res = await fetch('/api/admin/ai-theme', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          imageDataUrl: aiImageDataUrl,
          prompt: aiPrompt.trim(),
          lang,
        }),
      });

      const json = (await res.json()) as {
        ok?: boolean;
        proposals?: AiThemeProposal[];
        error?: string;
      };

      if (!res.ok || !json.ok || !Array.isArray(json.proposals)) {
        setAiError(json.error || (isRtl ? 'تعذر توليد مقترحات الألوان.' : 'Failed to generate AI themes.'));
        setAiLoading(false);
        return;
      }

      setAiProposals(json.proposals);
      setAiLoading(false);
      notify(
        isRtl
          ? `تم تحليل الصورة بنجاح وتوليد ${json.proposals.length} مقترحات تصميمية متكاملة.`
          : `Analyzed image and generated ${json.proposals.length} complete theme proposals.`
      );
    } catch {
      setAiLoading(false);
      setAiError(isRtl ? 'تعذر الاتصال بخدمة Gemini على الخادم.' : 'Network error calling Gemini endpoint.');
    }
  };

  const handleApplyProposalGlobally = async (proposal: AiThemeProposal) => {
    setSaving(true);
    const res = await saveGlobalTheme(
      {
        id: 'default',
        isCustomized: true,
        colors: proposal.colors,
        gradients: proposal.gradients,
        activePresetId: null,
        updatedAt: new Date().toISOString(),
      },
      actor
    );
    setSaving(false);
    if (!res.ok) {
      notify(res.error || (isRtl ? 'تعذر تطبيق المقترح.' : 'Failed to apply proposal.'), true);
      return;
    }
    setGlobalColors(proposal.colors);
    setGlobalGradients(proposal.gradients);
    setGlobalCustomized(true);
    await refreshCms();
    await refreshPrivate();
    notify(
      isRtl
        ? `تم تطبيق مقترح "${proposal.nameAr}" على الموقع بالكامل وحفظه في Supabase.`
        : `Applied "${proposal.nameEn}" globally and saved to Supabase.`
    );
  };

  const handleApplyProposalToPage = async (proposal: AiThemeProposal) => {
    const routeMeta = PUBLIC_THEME_ROUTES.find((r) => r.routePath === aiTargetPage);
    setSaving(true);
    const res = await savePageThemeOverride(
      {
        routePath: aiTargetPage,
        labelAr: routeMeta?.labelAr || aiTargetPage,
        labelEn: routeMeta?.labelEn || aiTargetPage,
        isEnabled: true,
        colors: proposal.colors,
        gradients: proposal.gradients,
      },
      actor
    );
    setSaving(false);
    if (!res.ok) {
      notify(res.error || (isRtl ? 'تعذر تطبيق المقترح على الصفحة.' : 'Failed to apply page theme.'), true);
      return;
    }
    await refreshCms();
    await refreshPrivate();
    notify(
      isRtl
        ? `تم تطبيق مقترح "${proposal.nameAr}" على صفحة "${routeMeta?.labelAr || aiTargetPage}" بنجاح.`
        : `Applied "${proposal.nameEn}" to "${routeMeta?.labelEn || aiTargetPage}".`
    );
  };

  const handleSaveAsPreset = async (
    nameAr: string,
    nameEn: string,
    descriptionAr: string,
    colors: ThemeColors,
    gradients: ThemeGradients
  ) => {
    if (!nameAr.trim()) {
      notify(isRtl ? 'يرجى كتابة اسم القالب أولاً.' : 'Please enter a preset name first.', true);
      return;
    }
    setSaving(true);
    const res = await saveThemePreset(
      {
        nameAr: nameAr.trim(),
        nameEn: nameEn.trim() || nameAr.trim(),
        descriptionAr: descriptionAr.trim(),
        descriptionEn: descriptionAr.trim(),
        colors,
        gradients,
      },
      actor
    );
    setSaving(false);
    if (!res.ok) {
      notify(res.error || (isRtl ? 'تعذر حفظ القالب.' : 'Failed to save preset.'), true);
      return;
    }
    setPresetNameAr('');
    setPresetNameEn('');
    setPresetDescAr('');
    await refreshCms();
    await refreshPrivate();
    notify(isRtl ? `تم حفظ القالب "${nameAr}" في Supabase.` : `Saved preset "${nameAr}" to Supabase.`);
  };

  const handleDeletePreset = async (id: string) => {
    setSaving(true);
    const res = await deleteThemePreset(id, actor);
    setSaving(false);
    if (!res.ok) {
      notify(res.error || (isRtl ? 'تعذر حذف القالب.' : 'Failed to delete preset.'), true);
      return;
    }
    await refreshCms();
    await refreshPrivate();
    notify(isRtl ? 'تم حذف القالب بنجاح.' : 'Preset deleted.');
  };

  const renderColorGrid = (
    colors: ThemeColors,
    onChange: (key: keyof ThemeColors, hex: string) => void
  ) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {COLOR_TOKEN_META.map((token) => (
        <div
          key={token.key}
          className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#111A2B] px-3.5 py-2.5"
        >
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">
              {isRtl ? token.ar : token.en}
            </p>
            <p className="text-[10px] font-mono-tabular text-[#64748B] dark:text-[#94A3B8]">
              {colors[token.key]}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <input
              type="text"
              dir="ltr"
              value={colors[token.key]}
              onChange={(e) => {
                const raw = e.target.value;
                if (/^#[0-9a-fA-F]{0,6}$/.test(raw)) {
                  if (raw.length === 7 || raw.length === 4) {
                    onChange(token.key, sanitizeHexColor(raw, colors[token.key]));
                  }
                }
              }}
              onBlur={(e) => onChange(token.key, sanitizeHexColor(e.target.value, colors[token.key]))}
              aria-label={token.en}
              className="w-20 rounded-md border border-[#CBD5E1] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] px-2 py-1 text-[11px] font-mono-tabular text-[#0F172A] dark:text-[#F8FAFC]"
            />
            <input
              type="color"
              value={sanitizeHexColor(colors[token.key], '#1D72E8')}
              onChange={(e) => onChange(token.key, e.target.value.toUpperCase())}
              aria-label={`${token.en} picker`}
              className="h-8 w-9 cursor-pointer rounded-md border border-[#CBD5E1] dark:border-white/15 bg-transparent p-0.5"
            />
          </div>
        </div>
      ))}
    </div>
  );

  const tabs: { id: StudioTab; ar: string; en: string; icon: React.ReactNode }[] = [
    { id: 'global', ar: 'ألوان الموقع العام', en: 'Global Theme', icon: <Palette className="h-4 w-4" /> },
    { id: 'pages', ar: 'تخصيص كل صفحة', en: 'Per-Page Overrides', icon: <Layers className="h-4 w-4" /> },
    { id: 'gradients', ar: 'منشئ التدرجات', en: 'Gradient Builder', icon: <Sliders className="h-4 w-4" /> },
    { id: 'eyedropper', ar: 'قطّارة الصور', en: 'Image Color Picker', icon: <Pipette className="h-4 w-4" /> },
    { id: 'ai', ar: 'مساعد التصميم AI', en: 'Gemini AI Designer', icon: <Wand2 className="h-4 w-4" /> },
    { id: 'presets', ar: 'قوالب الألوان', en: 'Saved Presets', icon: <Sparkles className="h-4 w-4" /> },
  ];

  const pickedRgb = hexToRgb(pickedHex);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-[#1D72E8] dark:text-[#38BDF8]" />
            <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {isRtl ? 'استوديو المظهر والألوان والتدرجات (Theme Engine)' : 'Visual Theme & Gradient Studio'}
            </h2>
          </div>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            {globalCustomized
              ? isRtl
                ? 'الحالة الحالية: مظهر مخصص نشط على الموقع عبر متغيرات CSS الديناميكية — يمكنك تعديله أو استعادة الألوان الأصلية في أي لحظة.'
                : 'Current status: Custom dynamic theme active on public site — restore defaults anytime.'
              : isRtl
              ? 'الحالة الحالية: ألوان الموقع الأصلية الافتراضية (مطابقة 100% للتصميم الأساسي). عدّل واحفظ لتفعيل التخصيص.'
              : 'Current status: Original default website colors (100% untouched). Save changes to activate custom theme.'}
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => void handleResetToOriginal()}
          className="inline-flex items-center gap-2 rounded-xl border border-rose-300 dark:border-rose-500/35 bg-rose-50 dark:bg-rose-500/10 px-4 py-2.5 text-xs font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-500/20 disabled:opacity-50 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>{isRtl ? 'استعادة الألوان الأصلية للموقع' : 'Restore Original Colors'}</span>
        </button>
      </div>

      {/* Studio Sub-Navigation */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => {
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#1D72E8] text-white shadow-sm'
                  : 'border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] text-[#334155] dark:text-[#CBD5E1] hover:border-[#1D72E8]'
              }`}
            >
              {t.icon}
              <span>{isRtl ? t.ar : t.en}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: GLOBAL THEME */}
      {subTab === 'global' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {isRtl ? 'متغيرات ألوان الموقع العام (Global CSS Variables)' : 'Global Website Color Tokens'}
                </h3>
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  {isRtl
                    ? 'تُطبّق تلقائياً على جميع صفحات الموقع التي لا تملك تخصيصاً مستقلاً.'
                    : 'Applies across all public pages unless overridden by a per-page theme.'}
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveGlobalTheme()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1D72E8] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#155CC0] disabled:opacity-60 cursor-pointer"
              >
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                <span>{isRtl ? 'حفظ وتطبيق على الموقع' : 'Save & Apply Globally'}</span>
              </button>
            </div>

            {renderColorGrid(globalColors, (key, hex) =>
              setGlobalColors((prev) => ({ ...prev, [key]: hex }))
            )}
          </div>

          <div className="lg:col-span-5 space-y-4">
            <LiveThemePreviewCard colors={globalColors} gradients={globalGradients} lang={lang} />

            {/* Quick Save Current as Preset */}
            <div className="rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-5 space-y-3">
              <h4 className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {isRtl ? 'حفظ الألوان الحالية كقالب سريع في Supabase' : 'Save Current Theme as Preset'}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  value={presetNameAr}
                  onChange={(e) => setPresetNameAr(e.target.value)}
                  placeholder={isRtl ? 'اسم القالب (مثال: أزرق فخم)' : 'Preset name (AR)'}
                  className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-[#F8FAFC] dark:bg-[#0B1220] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC]"
                />
                <input
                  value={presetNameEn}
                  onChange={(e) => setPresetNameEn(e.target.value)}
                  placeholder="Preset Name (EN)"
                  className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-[#F8FAFC] dark:bg-[#0B1220] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC]"
                />
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  void handleSaveAsPreset(presetNameAr, presetNameEn, presetDescAr, globalColors, globalGradients)
                }
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#1D72E8] bg-[#1D72E8]/10 px-4 py-2 text-xs font-bold text-[#1D72E8] dark:text-[#38BDF8] hover:bg-[#1D72E8]/15 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{isRtl ? 'حفظ كقالب جديد' : 'Save as New Preset'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PER-PAGE OVERRIDES */}
      {subTab === 'pages' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {isRtl ? 'تخصيص ألوان وتدرجات كل صفحة بشكل مستقل' : 'Independent Per-Page Color Overrides'}
                </h3>
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  {isRtl
                    ? 'اختر أي صفحة وفعّل التخصيص المستقل ليُطبّق تلقائياً عند زيارة تلك الصفحة فقط.'
                    : 'Choose any public page and enable independent styling applied automatically on that route.'}
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSavePageTheme()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1D72E8] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#155CC0] disabled:opacity-60 cursor-pointer"
              >
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                <span>{isRtl ? 'حفظ ألوان الصفحة' : 'Save Page Theme'}</span>
              </button>
            </div>

            {/* Route Selector */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {PUBLIC_THEME_ROUTES.map((r) => {
                const active = selectedRoute === r.routePath;
                const savedEntry = pageThemes.find((p) => p.routePath === r.routePath);
                return (
                  <button
                    key={r.routePath}
                    type="button"
                    onClick={() => setSelectedRoute(r.routePath)}
                    className={`rounded-xl border p-3 text-start transition-colors cursor-pointer ${
                      active
                        ? 'border-[#1D72E8] bg-[#EFF6FF] dark:bg-[#1D72E8]/15'
                        : 'border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#111A2B]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-mono-tabular text-[#64748B] dark:text-[#94A3B8]">
                        {r.routePath}
                      </span>
                      {savedEntry?.isEnabled && (
                        <span className="h-2 w-2 rounded-full bg-emerald-500" title="Custom active" />
                      )}
                    </div>
                    <p className="mt-1 text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                      {isRtl ? r.labelAr : r.labelEn}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Enable Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#111A2B] px-4 py-3.5">
              <div>
                <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {isRtl ? 'تخصيص ألوان هذه الصفحة بشكل مستقل' : 'Enable Custom Theme for This Page'}
                </p>
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  {isRtl
                    ? 'عند التعطيل، تتبع هذه الصفحة ألوان الموقع العام تلقائياً.'
                    : 'When disabled, this page inherits the global website theme.'}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setPageColors({ ...globalColors });
                    setPageGradients(JSON.parse(JSON.stringify(globalGradients)) as ThemeGradients);
                    notify(isRtl ? 'تم نسخ ألوان الموقع العام إلى هذه الصفحة.' : 'Copied global colors to page draft.');
                  }}
                  className="text-[11px] font-semibold text-[#1D72E8] dark:text-[#38BDF8] hover:underline cursor-pointer"
                >
                  {isRtl ? 'نسخ من العام' : 'Copy Global'}
                </button>
                <button
                  type="button"
                  role="switch"
                  aria-checked={pageEnabled}
                  onClick={() => setPageEnabled((v) => !v)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                    pageEnabled ? 'bg-[#1D72E8]' : 'bg-slate-300 dark:bg-slate-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4.5 w-4.5 rounded-full bg-white shadow transition-transform ${
                      pageEnabled
                        ? isRtl
                          ? '-translate-x-5.5'
                          : 'translate-x-5.5'
                        : isRtl
                        ? '-translate-x-1'
                        : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className={pageEnabled ? '' : 'opacity-55 pointer-events-none'}>
              {renderColorGrid(pageColors, (key, hex) =>
                setPageColors((prev) => ({ ...prev, [key]: hex }))
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <LiveThemePreviewCard
              colors={pageColors}
              gradients={pageGradients}
              lang={lang}
              title={
                isRtl
                  ? `معاينة صفحة (${selectedRoute}) ${pageEnabled ? '— مخصص' : '— غير مفعّل'}`
                  : `Page Preview (${selectedRoute})`
              }
            />
          </div>
        </div>
      )}

      {/* TAB 3: GRADIENT BUILDER */}
      {subTab === 'gradients' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {isRtl ? 'منشئ التدرجات اللونية المتقدم (Gradient Builder)' : 'Interactive Gradient Builder'}
                </h3>
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  {isRtl
                    ? 'أنشئ تدرجات خطية أو دائرية مع تحكم كامل بالزاوية ونقاط الألوان وتطبيقها مباشرة.'
                    : 'Build linear or radial gradients with angle and multi-stop controls.'}
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  void (gradientScope === 'global' ? handleSaveGlobalTheme() : handleSavePageTheme())
                }
                className="inline-flex items-center gap-2 rounded-xl bg-[#1D72E8] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#155CC0] disabled:opacity-60 cursor-pointer"
              >
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                <span>{isRtl ? 'حفظ التدرج في Supabase' : 'Save Gradient'}</span>
              </button>
            </div>

            {/* Scope Selector */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setGradientScope('global')}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  gradientScope === 'global'
                    ? 'bg-[#061322] dark:bg-[#1D72E8] text-white'
                    : 'bg-[#F1F5F9] dark:bg-[#141D2E] text-[#475569] dark:text-[#CBD5E1]'
                }`}
              >
                {isRtl ? 'التدرج للموقع العام' : 'Global Site Gradients'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setGradientScope('page');
                  setPageEnabled(true);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  gradientScope === 'page'
                    ? 'bg-[#061322] dark:bg-[#1D72E8] text-white'
                    : 'bg-[#F1F5F9] dark:bg-[#141D2E] text-[#475569] dark:text-[#CBD5E1]'
                }`}
              >
                {isRtl ? `تدرج صفحة (${selectedRoute})` : `Page (${selectedRoute})`}
              </button>
              {gradientScope === 'page' && (
                <select
                  value={selectedRoute}
                  onChange={(e) => setSelectedRoute(e.target.value)}
                  className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] px-2.5 py-1.5 text-xs text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  {PUBLIC_THEME_ROUTES.map((r) => (
                    <option key={r.routePath} value={r.routePath}>
                      {isRtl ? r.labelAr : r.labelEn}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Element Target Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {GRADIENT_TARGETS.map((target) => {
                const gradObj =
                  gradientScope === 'global' ? globalGradients[target.key] : pageGradients[target.key];
                const selected = gradientTarget === target.key;
                return (
                  <button
                    key={target.key}
                    type="button"
                    onClick={() => setGradientTarget(target.key)}
                    className={`rounded-xl border p-2.5 text-start transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#1D72E8] bg-[#EFF6FF] dark:bg-[#1D72E8]/15'
                        : 'border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#111A2B]'
                    }`}
                  >
                    <div
                      className="h-5 w-full rounded-md border border-black/10 mb-1.5"
                      style={{ background: buildGradientCss(gradObj) }}
                    />
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                        {isRtl ? target.ar : target.en}
                      </span>
                      {gradObj.enabled && (
                        <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Enable & Type & Angle */}
            <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#111A2B] p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeGradientConfig.enabled}
                    onChange={(e) =>
                      updateActiveGradient((prev) => ({ ...prev, enabled: e.target.checked }))
                    }
                    className="h-4 w-4 rounded accent-[#1D72E8]"
                  />
                  <span>{isRtl ? 'تفعيل هذا التدرج على العنصر المختار' : 'Enable gradient on selected element'}</span>
                </label>

                <div className="inline-flex rounded-lg border border-[#E2E8F0] dark:border-white/[0.1] overflow-hidden">
                  {(['linear', 'radial'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => updateActiveGradient((prev) => ({ ...prev, type: t }))}
                      className={`px-3 py-1.5 text-xs font-bold cursor-pointer ${
                        activeGradientConfig.type === t
                          ? 'bg-[#1D72E8] text-white'
                          : 'bg-white dark:bg-[#0B1220] text-[#475569] dark:text-[#CBD5E1]'
                      }`}
                    >
                      {t === 'linear' ? (isRtl ? 'خطي (Linear)' : 'Linear') : isRtl ? 'دائري (Radial)' : 'Radial'}
                    </button>
                  ))}
                </div>
              </div>

              {activeGradientConfig.type === 'linear' && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#475569] dark:text-[#CBD5E1]">
                      {isRtl ? 'زاوية التدرج (Angle)' : 'Gradient Angle'}
                    </span>
                    <span className="font-mono-tabular font-bold text-[#1D72E8] dark:text-[#38BDF8]">
                      {activeGradientConfig.angle}°
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    value={activeGradientConfig.angle}
                    onChange={(e) =>
                      updateActiveGradient((prev) => ({ ...prev, angle: Number(e.target.value) }))
                    }
                    className="w-full accent-[#1D72E8]"
                  />
                </div>
              )}

              {/* Color Stops */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {isRtl ? 'نقاط الألوان (Color Stops)' : 'Color Stops'}
                  </span>
                  <button
                    type="button"
                    disabled={activeGradientConfig.stops.length >= 8}
                    onClick={() =>
                      updateActiveGradient((prev) => ({
                        ...prev,
                        stops: [
                          ...prev.stops,
                          { id: `stop-${Date.now()}`, color: '#38BDF8', position: 50 },
                        ],
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-[#1D72E8]/10 px-2.5 py-1 text-xs font-bold text-[#1D72E8] dark:text-[#38BDF8] hover:bg-[#1D72E8]/20 disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{isRtl ? 'إضافة نقطة لون' : 'Add Stop'}</span>
                  </button>
                </div>

                {activeGradientConfig.stops.map((stop, idx) => (
                  <div
                    key={stop.id}
                    className="flex flex-wrap items-center gap-3 rounded-lg border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0B1220] px-3 py-2"
                  >
                    <input
                      type="color"
                      value={sanitizeHexColor(stop.color, '#1D72E8')}
                      onChange={(e) => {
                        const val = e.target.value.toUpperCase();
                        updateActiveGradient((prev) => ({
                          ...prev,
                          stops: prev.stops.map((s, i) => (i === idx ? { ...s, color: val } : s)),
                        }));
                      }}
                      className="h-7 w-8 cursor-pointer rounded border border-[#CBD5E1] dark:border-white/15 bg-transparent"
                    />
                    <span className="font-mono-tabular text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] w-16">
                      {stop.color}
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={stop.position}
                      onChange={(e) => {
                        const pos = Number(e.target.value);
                        updateActiveGradient((prev) => ({
                          ...prev,
                          stops: prev.stops.map((s, i) => (i === idx ? { ...s, position: pos } : s)),
                        }));
                      }}
                      className="flex-1 min-w-[100px] accent-[#1D72E8]"
                    />
                    <span className="font-mono-tabular text-xs font-bold text-[#475569] dark:text-[#CBD5E1] w-10 text-end">
                      {stop.position}%
                    </span>
                    <button
                      type="button"
                      disabled={activeGradientConfig.stops.length <= 2}
                      onClick={() =>
                        updateActiveGradient((prev) => ({
                          ...prev,
                          stops: prev.stops.filter((_, i) => i !== idx),
                        }))
                      }
                      className="rounded p-1 text-rose-500 hover:bg-rose-500/10 disabled:opacity-30 cursor-pointer"
                      aria-label="Remove stop"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Generated Gradient Swatch + CSS */}
              <div className="space-y-2 pt-2">
                <div
                  className="h-24 w-full rounded-xl border border-black/10 shadow-inner"
                  style={{ background: buildGradientCss(activeGradientConfig) }}
                />
                <code
                  dir="ltr"
                  className="block rounded-lg bg-[#061322] px-3 py-2 text-[11px] font-mono-tabular text-[#7DD3FC] break-all"
                >
                  background: {buildGradientCss(activeGradientConfig)};
                </code>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <LiveThemePreviewCard
              colors={gradientScope === 'global' ? globalColors : pageColors}
              gradients={gradientScope === 'global' ? globalGradients : pageGradients}
              lang={lang}
            />
          </div>
        </div>
      )}

      {/* TAB 4: IMAGE COLOR PICKER (EYEDROPPER ON <canvas>) */}
      {subTab === 'eyedropper' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {isRtl ? 'قطّارة استخراج الألوان من الصور (Image Color Picker)' : 'Interactive Image Eyedropper'}
                </h3>
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  {isRtl
                    ? 'ارفع أي صورة أو شعار، ثم حرّك المؤشر وانقر على أي بكسل لاستخراج كود اللون وتعيينه فوراً.'
                    : 'Upload any image or logo, hover to inspect pixels, and click to sample HEX/RGB.'}
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#1D72E8] px-4 py-2 text-xs font-bold text-white hover:bg-[#155CC0]">
                <Upload className="h-3.5 w-3.5" />
                <span>{isRtl ? 'رفع صورة للقطّارة' : 'Load Image'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={handleEyedropperFile}
                />
              </label>
            </div>

            <div className="relative rounded-xl border border-dashed border-[#CBD5E1] dark:border-white/[0.14] bg-[#F8FAFC] dark:bg-[#0B1220] min-h-[280px] flex items-center justify-center overflow-hidden p-3">
              <canvas
                ref={canvasRef}
                onMouseMove={(e) => setHoverColor(sampleCanvasPixel(e))}
                onMouseLeave={() => setHoverColor(null)}
                onClick={handleCanvasClick}
                className={`max-w-full max-h-[420px] rounded-lg shadow-sm cursor-crosshair ${
                  pickerImageLoaded ? 'block' : 'hidden'
                }`}
              />
              {!pickerImageLoaded && (
                <div className="text-center space-y-2 p-6">
                  <Pipette className="h-8 w-8 mx-auto text-[#94A3B8]" />
                  <p className="text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]">
                    {isRtl
                      ? 'ارفع صورة شعار أو واجهة لعرضها هنا واستخراج ألوانها بدقة البكسل'
                      : 'Upload a logo or photo to sample pixel-accurate colors here'}
                  </p>
                </div>
              )}

              {hoverColor && pickerImageLoaded && (
                <div className="pointer-events-none absolute top-3 end-3 flex items-center gap-2 rounded-lg border border-white/20 bg-[#061322]/90 px-3 py-1.5 text-white shadow-lg">
                  <span
                    className="h-5 w-5 rounded border border-white/40"
                    style={{ backgroundColor: hoverColor.hex }}
                  />
                  <div className="text-[11px] font-mono-tabular leading-tight">
                    <p className="font-bold">{hoverColor.hex}</p>
                    <p className="text-[10px] text-slate-300">{hoverColor.rgb}</p>
                  </div>
                </div>
              )}
            </div>

            {pickerImageName && (
              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                {isRtl ? `الصورة المحمّلة: ${pickerImageName}` : `Loaded image: ${pickerImageName}`}
              </p>
            )}
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-5 space-y-4">
              <h4 className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {isRtl ? 'اللون المستخرج وتعيينه المباشر' : 'Sampled Color & Instant Assignment'}
              </h4>

              <div className="flex items-center gap-4 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#111A2B] p-4">
                <div
                  className="h-16 w-16 rounded-xl border border-black/15 shadow-inner shrink-0"
                  style={{ backgroundColor: pickedHex }}
                />
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {pickedHex}
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(pickedHex);
                          setCopiedHex(true);
                          window.setTimeout(() => setCopiedHex(false), 1600);
                        } catch {
                          // ignore
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] dark:border-white/15 px-2 py-1 text-[11px] font-semibold text-[#334155] dark:text-[#CBD5E1] cursor-pointer"
                    >
                      {copiedHex ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                      <span>{copiedHex ? (isRtl ? 'تم النسخ' : 'Copied') : 'HEX'}</span>
                    </button>
                  </div>
                  <p className="font-mono-tabular text-xs text-[#64748B] dark:text-[#94A3B8]">
                    rgb({pickedRgb.r}, {pickedRgb.g}, {pickedRgb.b})
                  </p>
                </div>
              </div>

              {pickedHistory.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
                    {isRtl ? 'الألوان الملتقطة مؤخراً:' : 'Recently Picked:'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {pickedHistory.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setPickedHex(hex)}
                        title={hex}
                        className={`h-7 w-7 rounded-lg border cursor-pointer ${
                          pickedHex === hex ? 'ring-2 ring-[#1D72E8] border-white' : 'border-black/15'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-3 border-t border-[#E2E8F0] dark:border-white/[0.08] pt-4">
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={assignScope}
                    onChange={(e) => setAssignScope(e.target.value as 'global' | 'page')}
                    className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] px-2.5 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC]"
                  >
                    <option value="global">{isRtl ? 'الموقع العام' : 'Global Theme'}</option>
                    <option value="page">{isRtl ? `صفحة (${selectedRoute})` : `Page (${selectedRoute})`}</option>
                  </select>
                  <select
                    value={assignToken}
                    onChange={(e) => setAssignToken(e.target.value as keyof ThemeColors)}
                    className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] px-2.5 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC]"
                  >
                    {COLOR_TOKEN_META.map((t) => (
                      <option key={t.key} value={t.key}>
                        {isRtl ? t.ar : t.en}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleAssignPickedColor}
                  className="w-full rounded-xl bg-[#1D72E8] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#155CC0] cursor-pointer"
                >
                  {isRtl ? 'تعيين هذا اللون للعنصر المختار' : 'Assign Color to Selected Token'}
                </button>

                <button
                  type="button"
                  onClick={handleAddPickedToGradient}
                  className="w-full rounded-xl border border-[#CBD5E1] dark:border-white/[0.12] bg-[#F8FAFC] dark:bg-[#141D2E] px-4 py-2 text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#1D72E8] cursor-pointer"
                >
                  {isRtl ? 'إضافة اللون كنقطة في منشئ التدرجات' : 'Add Color to Gradient Builder'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: GEMINI AI DESIGN ASSISTANT */}
      {subTab === 'ai' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Wand2 className="h-5 w-5 text-[#1D72E8] dark:text-[#38BDF8]" />
                  <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {isRtl
                      ? 'مساعد التصميم بالذكاء الاصطناعي (Gemini AI)'
                      : 'AI UI/UX Theme Designer (Gemini AI)'}
                  </h3>
                </div>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {isRtl
                    ? 'ارفق شعارك أو صورة هوية أو لقطة شاشة، وسيقوم Gemini بتحليلها كـ مصمم UI/UX محترف وتوليد 3 مقترحات ألوان وتدرجات متناسقة بتباين قراءة WCAG.'
                    : 'Attach your logo, brand image, or screenshot to generate 3 WCAG-checked UI color & gradient proposals.'}
                </p>
              </div>
            </div>

            {aiError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 dark:border-red-500/35 bg-red-50 dark:bg-red-500/10 px-4 py-3 text-xs font-semibold text-red-800 dark:text-red-200"
              >
                {aiError}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Upload Zone */}
              <div className="lg:col-span-5 space-y-3">
                <label className="block cursor-pointer rounded-2xl border-2 border-dashed border-[#CBD5E1] dark:border-white/[0.14] bg-[#F8FAFC] dark:bg-[#111A2B] p-4 text-center hover:border-[#1D72E8] transition-colors">
                  {aiImageDataUrl ? (
                    <img
                      src={aiImageDataUrl}
                      alt={aiImageName || 'Reference'}
                      className="mx-auto max-h-48 rounded-xl object-contain"
                    />
                  ) : (
                    <div className="py-8 space-y-2">
                      <Upload className="h-7 w-7 mx-auto text-[#1D72E8] dark:text-[#38BDF8]" />
                      <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                        {isRtl ? 'اضغط لإرفاق صورة (شعار، هوية، منتج، لقطة شاشة)' : 'Attach Logo, Brand, or Reference Image'}
                      </p>
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">PNG, JPG, WebP · Max 8 MB</p>
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={handleAiFilePick}
                    disabled={aiLoading}
                  />
                </label>
                {aiImageName && (
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                    {isRtl ? `الصورة المرفقة: ${aiImageName}` : `Attached: ${aiImageName}`}
                  </p>
                )}
              </div>

              {/* Direction Prompt + Trigger */}
              <div className="lg:col-span-7 space-y-4">
                <label className="block space-y-1.5 text-xs">
                  <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {isRtl ? 'توجيه تصميمي إضافي (اختياري)' : 'Optional Style Direction'}
                  </span>
                  <textarea
                    rows={3}
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder={
                      isRtl
                        ? 'مثال: أريد طابعاً فخماً داكناً بتدرجات زرقاء هادئة، أو مظهر عصري أبيض مريح للعين...'
                        : 'Example: Dark executive luxury with crisp cobalt accents, or serene modern minimalist...'
                    }
                    className="w-full rounded-xl border border-[#E2E8F0] dark:border-white/[0.12] bg-[#F8FAFC] dark:bg-[#0B1220] px-3.5 py-2.5 text-xs text-[#0F172A] dark:text-[#F8FAFC] focus:border-[#1D72E8] focus:outline-none"
                  />
                </label>

                <div className="flex flex-wrap gap-2">
                  {AI_STYLE_CHIPS.map((chip) => (
                    <button
                      key={chip.en}
                      type="button"
                      onClick={() => setAiPrompt(isRtl ? chip.ar : chip.en)}
                      className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.1] bg-[#F8FAFC] dark:bg-[#141D2E] px-2.5 py-1 text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] hover:border-[#1D72E8] cursor-pointer"
                    >
                      {isRtl ? chip.ar : chip.en}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    disabled={aiLoading || !aiImageDataUrl}
                    onClick={() => void handleGenerateAiThemes()}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#1D72E8] px-5 py-3 text-xs font-bold text-white hover:bg-[#155CC0] disabled:opacity-50 cursor-pointer"
                  >
                    {aiLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    <span>
                      {aiLoading
                        ? isRtl
                          ? 'جارٍ التحليل وتصميم 3 مقترحات عبر Gemini...'
                          : 'Analyzing & Generating 3 Proposals...'
                        : isRtl
                        ? 'توليد 3 مقترحات تصميمية بالذكاء الاصطناعي'
                        : 'Generate 3 AI Theme Proposals'}
                    </span>
                  </button>

                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-[#64748B] dark:text-[#94A3B8]">
                      {isRtl ? 'الصفحة المستهدفة للتخصيص:' : 'Target Page:'}
                    </span>
                    <select
                      value={aiTargetPage}
                      onChange={(e) => setAiTargetPage(e.target.value)}
                      className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-white dark:bg-[#0B1220] px-2.5 py-1.5 text-xs text-[#0F172A] dark:text-[#F8FAFC]"
                    >
                      {PUBLIC_THEME_ROUTES.map((r) => (
                        <option key={r.routePath} value={r.routePath}>
                          {isRtl ? r.labelAr : r.labelEn}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 3 AI Proposals Output */}
          {aiProposals.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {aiProposals.map((proposal, idx) => (
                <div
                  key={`${proposal.nameEn}-${idx}`}
                  className="rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-4 flex flex-col justify-between gap-4 shadow-sm"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold font-mono-tabular text-[#1D72E8] dark:text-[#38BDF8]">
                          PROPOSAL 0{idx + 1} · {proposal.mood}
                        </span>
                        <h4 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                          {isRtl ? proposal.nameAr : proposal.nameEn}
                        </h4>
                      </div>
                    </div>

                    <p className="text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                      {isRtl ? proposal.descriptionAr : proposal.descriptionEn}
                    </p>

                    <LiveThemePreviewCard
                      colors={proposal.colors}
                      gradients={proposal.gradients}
                      lang={lang}
                      title={isRtl ? proposal.nameAr : proposal.nameEn}
                    />

                    {/* Color Palette Strip */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(
                        [
                          proposal.colors.primary,
                          proposal.colors.secondary,
                          proposal.colors.accent,
                          proposal.colors.background,
                          proposal.colors.surface,
                          proposal.colors.textPrimary,
                          proposal.colors.footerBg,
                        ] as string[]
                      ).map((hex, cIdx) => (
                        <span
                          key={`${hex}-${cIdx}`}
                          title={hex}
                          className="h-6 w-6 rounded-md border border-black/15"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2 border-t border-[#E2E8F0] dark:border-white/[0.08] pt-3">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleApplyProposalGlobally(proposal)}
                      className="w-full rounded-xl bg-[#1D72E8] px-3 py-2.5 text-xs font-bold text-white hover:bg-[#155CC0] disabled:opacity-50 cursor-pointer"
                    >
                      {isRtl ? 'تطبيق على الموقع كامل' : 'Apply to Entire Site'}
                    </button>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleApplyProposalToPage(proposal)}
                        className="rounded-xl border border-[#CBD5E1] dark:border-white/[0.12] bg-[#F8FAFC] dark:bg-[#141D2E] px-2.5 py-2 text-[11px] font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#1D72E8] cursor-pointer"
                      >
                        {isRtl ? 'تطبيق على صفحة محددة' : 'Apply to Selected Page'}
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() =>
                          void handleSaveAsPreset(
                            proposal.nameAr,
                            proposal.nameEn,
                            proposal.descriptionAr,
                            proposal.colors,
                            proposal.gradients
                          )
                        }
                        className="rounded-xl border border-[#CBD5E1] dark:border-white/[0.12] bg-[#F8FAFC] dark:bg-[#141D2E] px-2.5 py-2 text-[11px] font-bold text-[#1D72E8] dark:text-[#38BDF8] hover:border-[#1D72E8] cursor-pointer"
                      >
                        {isRtl ? 'حفظ كقالب' : 'Save Preset'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: SAVED THEME PRESETS */}
      {subTab === 'presets' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-5 sm:p-6 space-y-4">
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {isRtl ? 'حفظ التصميم الحالي كقالب جديد في قاعدة البيانات' : 'Save Current Theme as Preset'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                value={presetNameAr}
                onChange={(e) => setPresetNameAr(e.target.value)}
                placeholder={isRtl ? 'اسم القالب بالعربية' : 'Arabic Name'}
                className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-[#F8FAFC] dark:bg-[#0B1220] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC]"
              />
              <input
                value={presetNameEn}
                onChange={(e) => setPresetNameEn(e.target.value)}
                placeholder="English Name"
                className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-[#F8FAFC] dark:bg-[#0B1220] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC]"
              />
              <input
                value={presetDescAr}
                onChange={(e) => setPresetDescAr(e.target.value)}
                placeholder={isRtl ? 'وصف مختصر للقالب' : 'Short description'}
                className="rounded-lg border border-[#E2E8F0] dark:border-white/[0.12] bg-[#F8FAFC] dark:bg-[#0B1220] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F8FAFC]"
              />
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                void handleSaveAsPreset(presetNameAr, presetNameEn, presetDescAr, globalColors, globalGradients)
              }
              className="inline-flex items-center gap-2 rounded-xl bg-[#1D72E8] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#155CC0] disabled:opacity-50 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{isRtl ? 'حفظ القالب في Supabase' : 'Save Preset'}</span>
            </button>
          </div>

          {themePresets.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#CBD5E1] dark:border-white/[0.12] p-10 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
              {isRtl
                ? 'لا توجد قوالب ألوان محفوظة بعد. احفظ تصميمك الحالي أو احفظ مقترحاً من مساعد Gemini الذكي.'
                : 'No saved presets yet. Save your current theme or save a Gemini AI proposal.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {themePresets.map((preset) => (
                <div
                  key={preset.id}
                  className="rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-4 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                          {isRtl ? preset.nameAr : preset.nameEn}
                        </h4>
                        {(preset.descriptionAr || preset.descriptionEn) && (
                          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                            {isRtl ? preset.descriptionAr : preset.descriptionEn}
                          </p>
                        )}
                      </div>
                      {!preset.isSystem && (
                        <button
                          type="button"
                          onClick={() => void handleDeletePreset(preset.id)}
                          className="rounded p-1.5 text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                          aria-label="Delete preset"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {[
                        preset.colors.primary,
                        preset.colors.secondary,
                        preset.colors.accent,
                        preset.colors.background,
                        preset.colors.surface,
                        preset.colors.footerBg,
                      ].map((hex, i) => (
                        <span
                          key={`${preset.id}-${i}`}
                          className="h-7 flex-1 rounded-md border border-black/15"
                          style={{ backgroundColor: hex }}
                          title={hex}
                        />
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={async () => {
                      setSaving(true);
                      const res = await saveGlobalTheme(
                        {
                          id: 'default',
                          isCustomized: true,
                          colors: preset.colors,
                          gradients: preset.gradients,
                          activePresetId: preset.id,
                          updatedAt: new Date().toISOString(),
                        },
                        actor
                      );
                      setSaving(false);
                      if (!res.ok) {
                        notify(res.error || 'Failed to apply preset', true);
                        return;
                      }
                      await refreshCms();
                      await refreshPrivate();
                      notify(
                        isRtl
                          ? `تم تطبيق القالب "${preset.nameAr}" على الموقع بنجاح.`
                          : `Applied preset "${preset.nameEn}".`
                      );
                    }}
                    className="w-full rounded-xl bg-[#061322] dark:bg-[#1D72E8] px-4 py-2 text-xs font-bold text-white hover:bg-[#0E2440] dark:hover:bg-[#155CC0] cursor-pointer"
                  >
                    {isRtl ? 'تطبيق هذا القالب' : 'Apply Preset'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
