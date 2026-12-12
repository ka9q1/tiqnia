import type {
  GlobalThemeSettings,
  GradientConfig,
  GradientStop,
  PageThemeOverride,
  ThemeColors,
  ThemeGradients,
} from '../types/cms';

export const PUBLIC_THEME_ROUTES: { routePath: string; labelAr: string; labelEn: string }[] = [
  { routePath: '/', labelAr: 'الصفحة الرئيسية', labelEn: 'Home Page' },
  { routePath: '/services', labelAr: 'صفحة الخدمات', labelEn: 'Services Page' },
  { routePath: '/projects', labelAr: 'صفحة المشاريع', labelEn: 'Projects Page' },
  { routePath: '/contact', labelAr: 'صفحة التواصل وطلب الخدمة', labelEn: 'Contact & Inquiry Page' },
];

export const DEFAULT_THEME_COLORS: ThemeColors = {
  primary: '#1D72E8',
  secondary: '#081B33',
  accent: '#56B4FF',
  background: '#F4F7FB',
  surface: '#FFFFFF',
  textPrimary: '#0A1628',
  textSecondary: '#3B4D63',
  border: '#DFE7F1',
  buttonBg: '#1D72E8',
  buttonText: '#FFFFFF',
  headerBg: '#FFFFFF',
  headerText: '#0A1628',
  footerBg: '#040E1A',
  footerText: '#F8FAFC',
};

export const DEFAULT_THEME_GRADIENTS: ThemeGradients = {
  background: {
    enabled: false,
    type: 'linear',
    angle: 135,
    stops: [
      { id: 'bg-1', color: '#F4F7FB', position: 0 },
      { id: 'bg-2', color: '#E8F1FC', position: 100 },
    ],
  },
  hero: {
    enabled: false,
    type: 'linear',
    angle: 135,
    stops: [
      { id: 'hero-1', color: '#040E1A', position: 0 },
      { id: 'hero-2', color: '#0D2544', position: 55 },
      { id: 'hero-3', color: '#1D72E8', position: 100 },
    ],
  },
  button: {
    enabled: false,
    type: 'linear',
    angle: 135,
    stops: [
      { id: 'btn-1', color: '#1D72E8', position: 0 },
      { id: 'btn-2', color: '#0EA5E9', position: 100 },
    ],
  },
  text: {
    enabled: false,
    type: 'linear',
    angle: 90,
    stops: [
      { id: 'txt-1', color: '#1D72E8', position: 0 },
      { id: 'txt-2', color: '#38BDF8', position: 100 },
    ],
  },
};

export const DEFAULT_GLOBAL_THEME: GlobalThemeSettings = {
  id: 'default',
  isCustomized: false,
  colors: { ...DEFAULT_THEME_COLORS },
  gradients: structuredCloneSafe(DEFAULT_THEME_GRADIENTS),
  activePresetId: null,
  updatedAt: '2026-12-12T00:00:00.000Z',
};

function structuredCloneSafe<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

const HEX_PATTERN = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function sanitizeHexColor(input: unknown, fallback: string): string {
  if (typeof input !== 'string') return fallback;
  const trimmed = input.trim();
  if (!HEX_PATTERN.test(trimmed)) return fallback;
  if (trimmed.length === 4) {
    const r = trimmed[1];
    const g = trimmed[2];
    const b = trimmed[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return trimmed.toUpperCase();
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const safe = sanitizeHexColor(hex, '#000000').slice(1);
  return {
    r: parseInt(safe.slice(0, 2), 16),
    g: parseInt(safe.slice(2, 4), 16),
    b: parseInt(safe.slice(4, 6), 16),
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${[clamp(r), clamp(g), clamp(b)]
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;
}

export function computeContrastRatio(hexA: string, hexB: string): number {
  const lum = (hex: string) => {
    const { r, g, b } = hexToRgb(hex);
    const toLinear = (c: number) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  };
  const l1 = lum(hexA);
  const l2 = lum(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}

export function sanitizeGradientConfig(raw: unknown, fallback: GradientConfig): GradientConfig {
  if (!raw || typeof raw !== 'object') return structuredCloneSafe(fallback);
  const obj = raw as Partial<GradientConfig>;
  const type = obj.type === 'radial' ? 'radial' : 'linear';
  const rawAngle = typeof obj.angle === 'number' && Number.isFinite(obj.angle) ? obj.angle : fallback.angle;
  const angle = Math.max(0, Math.min(360, Math.round(rawAngle)));
  const rawStops = Array.isArray(obj.stops) ? obj.stops : fallback.stops;
  const validStops: GradientStop[] = rawStops
    .slice(0, 8)
    .map((stop, idx) => ({
      id: typeof stop?.id === 'string' && stop.id.trim() ? stop.id.trim().slice(0, 32) : `stop-${idx + 1}`,
      color: sanitizeHexColor(stop?.color, fallback.stops[idx % fallback.stops.length]?.color || '#1D72E8'),
      position: Math.max(
        0,
        Math.min(100, Math.round(typeof stop?.position === 'number' && Number.isFinite(stop.position) ? stop.position : idx * 50))
      ),
    }));

  const finalStops = validStops.length >= 2 ? validStops : structuredCloneSafe(fallback.stops);
  return {
    enabled: Boolean(obj.enabled),
    type,
    angle,
    stops: finalStops,
  };
}

export function normalizeThemeColors(raw: unknown, base: ThemeColors = DEFAULT_THEME_COLORS): ThemeColors {
  const obj = raw && typeof raw === 'object' ? (raw as Partial<ThemeColors>) : {};
  return {
    primary: sanitizeHexColor(obj.primary, base.primary),
    secondary: sanitizeHexColor(obj.secondary, base.secondary),
    accent: sanitizeHexColor(obj.accent, base.accent),
    background: sanitizeHexColor(obj.background, base.background),
    surface: sanitizeHexColor(obj.surface, base.surface),
    textPrimary: sanitizeHexColor(obj.textPrimary, base.textPrimary),
    textSecondary: sanitizeHexColor(obj.textSecondary, base.textSecondary),
    border: sanitizeHexColor(obj.border, base.border),
    buttonBg: sanitizeHexColor(obj.buttonBg, base.buttonBg),
    buttonText: sanitizeHexColor(obj.buttonText, base.buttonText),
    headerBg: sanitizeHexColor(obj.headerBg, base.headerBg),
    headerText: sanitizeHexColor(obj.headerText, base.headerText),
    footerBg: sanitizeHexColor(obj.footerBg, base.footerBg),
    footerText: sanitizeHexColor(obj.footerText, base.footerText),
  };
}

export function normalizeThemeGradients(
  raw: unknown,
  base: ThemeGradients = DEFAULT_THEME_GRADIENTS
): ThemeGradients {
  const obj = raw && typeof raw === 'object' ? (raw as Partial<ThemeGradients>) : {};
  return {
    background: sanitizeGradientConfig(obj.background, base.background),
    hero: sanitizeGradientConfig(obj.hero, base.hero),
    button: sanitizeGradientConfig(obj.button, base.button),
    text: sanitizeGradientConfig(obj.text, base.text),
  };
}

export function buildGradientCss(gradient: GradientConfig): string {
  const safe = sanitizeGradientConfig(gradient, DEFAULT_THEME_GRADIENTS.button);
  const sorted = [...safe.stops].sort((a, b) => a.position - b.position);
  const stopsCss = sorted.map((s) => `${s.color} ${s.position}%`).join(', ');
  if (safe.type === 'radial') {
    return `radial-gradient(circle at center, ${stopsCss})`;
  }
  return `linear-gradient(${safe.angle}deg, ${stopsCss})`;
}

export function normalizeRouteForTheme(route: string): string {
  if (!route || route === '/' || route === '/about') return '/';
  if (route.startsWith('/services')) return '/services';
  if (route.startsWith('/projects')) return '/projects';
  if (route.startsWith('/contact')) return '/contact';
  return route;
}

const DYNAMIC_STYLE_ID = 'at-dynamic-theme-overrides';

const DYNAMIC_VAR_KEYS = [
  '--theme-primary',
  '--theme-secondary',
  '--theme-accent',
  '--theme-bg',
  '--theme-surface',
  '--theme-text',
  '--theme-text-muted',
  '--theme-border',
  '--theme-btn-bg',
  '--theme-btn-text',
  '--theme-header-bg',
  '--theme-header-text',
  '--theme-footer-bg',
  '--theme-footer-text',
  '--theme-bg-gradient',
  '--theme-hero-gradient',
  '--theme-btn-gradient',
  '--theme-text-gradient',
];

export function clearRuntimeThemeFromDocument(): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.removeAttribute('data-custom-theme');
  for (const key of DYNAMIC_VAR_KEYS) {
    root.style.removeProperty(key);
  }
  const existing = document.getElementById(DYNAMIC_STYLE_ID);
  if (existing) existing.remove();
}

/**
 * Applies dynamic CSS variables and scoped theme overrides ONLY when the admin
 * has explicitly customized the global theme or enabled a per-page override.
 * Strictly never modifies the Admin portal or default untouched public styling.
 */
export function applyRuntimeThemeToDocument(
  route: string,
  globalTheme: GlobalThemeSettings,
  pageThemes: PageThemeOverride[],
  isAdminPortal: boolean
): void {
  if (typeof document === 'undefined') return;

  if (
    isAdminPortal ||
    route === '/admin' ||
    route.startsWith('/admin/') ||
    route === '/admintiqnia' ||
    route.startsWith('/admintiqnia/')
  ) {
    clearRuntimeThemeFromDocument();
    return;
  }

  const normalizedRoute = normalizeRouteForTheme(route);
  const matchingPage = pageThemes.find(
    (p) => normalizeRouteForTheme(p.routePath) === normalizedRoute && p.isEnabled
  );

  if (!globalTheme.isCustomized && !matchingPage) {
    clearRuntimeThemeFromDocument();
    return;
  }

  const activeColors = matchingPage
    ? normalizeThemeColors(matchingPage.colors, globalTheme.colors)
    : normalizeThemeColors(globalTheme.colors, DEFAULT_THEME_COLORS);

  const activeGradients = matchingPage
    ? normalizeThemeGradients(matchingPage.gradients, globalTheme.gradients)
    : normalizeThemeGradients(globalTheme.gradients, DEFAULT_THEME_GRADIENTS);

  const root = document.documentElement;
  root.setAttribute('data-custom-theme', 'active');

  root.style.setProperty('--theme-primary', activeColors.primary);
  root.style.setProperty('--theme-secondary', activeColors.secondary);
  root.style.setProperty('--theme-accent', activeColors.accent);
  root.style.setProperty('--theme-bg', activeColors.background);
  root.style.setProperty('--theme-surface', activeColors.surface);
  root.style.setProperty('--theme-text', activeColors.textPrimary);
  root.style.setProperty('--theme-text-muted', activeColors.textSecondary);
  root.style.setProperty('--theme-border', activeColors.border);
  root.style.setProperty('--theme-btn-bg', activeColors.buttonBg);
  root.style.setProperty('--theme-btn-text', activeColors.buttonText);
  root.style.setProperty('--theme-header-bg', activeColors.headerBg);
  root.style.setProperty('--theme-header-text', activeColors.headerText);
  root.style.setProperty('--theme-footer-bg', activeColors.footerBg);
  root.style.setProperty('--theme-footer-text', activeColors.footerText);

  const bgGradientCss = activeGradients.background.enabled ? buildGradientCss(activeGradients.background) : 'none';
  const heroGradientCss = activeGradients.hero.enabled ? buildGradientCss(activeGradients.hero) : 'none';
  const btnGradientCss = activeGradients.button.enabled ? buildGradientCss(activeGradients.button) : 'none';
  const textGradientCss = activeGradients.text.enabled ? buildGradientCss(activeGradients.text) : 'none';

  root.style.setProperty('--theme-bg-gradient', bgGradientCss);
  root.style.setProperty('--theme-hero-gradient', heroGradientCss);
  root.style.setProperty('--theme-btn-gradient', btnGradientCss);
  root.style.setProperty('--theme-text-gradient', textGradientCss);

  const cssBlocks: string[] = [
    `:root[data-custom-theme="active"] {`,
    `  --accent-primary: ${activeColors.primary};`,
    `  --accent-primary-hover: ${activeColors.primary};`,
    `  --accent-sky: ${activeColors.accent};`,
    `  --bg-alabaster: ${activeColors.background};`,
    `  --bg-paper: ${activeColors.surface};`,
    `  --bg-deep-panel: ${activeColors.secondary};`,
    `  --bg-abyss: ${activeColors.footerBg};`,
    `  --text-ink: ${activeColors.textPrimary};`,
    `  --text-slate: ${activeColors.textSecondary};`,
    `  --border-light: ${activeColors.border};`,
    `}`,
    `html[data-custom-theme="active"] body {`,
    `  background-color: var(--theme-bg) !important;`,
    `  color: var(--theme-text) !important;`,
    activeGradients.background.enabled ? `  background-image: var(--theme-bg-gradient) !important; background-attachment: fixed;` : ``,
    `}`,
    `html[data-custom-theme="active"] main {`,
    `  color: var(--theme-text);`,
    `}`,
    `html[data-custom-theme="active"] header {`,
    `  background-color: var(--theme-header-bg) !important;`,
    `  border-color: var(--theme-border) !important;`,
    `  color: var(--theme-header-text) !important;`,
    `}`,
    `html[data-custom-theme="active"] header a,`,
    `html[data-custom-theme="active"] header nav button {`,
    `  color: var(--theme-header-text);`,
    `}`,
    `html[data-custom-theme="active"] footer {`,
    `  background-color: var(--theme-footer-bg) !important;`,
    `  color: var(--theme-footer-text) !important;`,
    `}`,
    `html[data-custom-theme="active"] main section[class*="bg-white"],`,
    `html[data-custom-theme="active"] main section[class*="bg-[#F4F7FB]"],`,
    `html[data-custom-theme="active"] main section[class*="bg-[#EEF3F9]"] {`,
    `  background-color: var(--theme-bg) !important;`,
    `  color: var(--theme-text) !important;`,
    `}`,
    `html[data-custom-theme="active"] main section[class*="bg-[#081B33]"],`,
    `html[data-custom-theme="active"] main section[class*="bg-[#040E1A]"] {`,
    `  background-color: var(--theme-secondary) !important;`,
    `}`,
    `html[data-custom-theme="active"] main [class*="bg-white"][class*="rounded"],`,
    `html[data-custom-theme="active"] main article[class*="rounded"] {`,
    `  background-color: var(--theme-surface) !important;`,
    `  border-color: var(--theme-border) !important;`,
    `}`,
    `html[data-custom-theme="active"] main [class*="text-[#0A1628]"],`,
    `html[data-custom-theme="active"] main [class*="text-[#0F172A]"] {`,
    `  color: var(--theme-text) !important;`,
    `}`,
    `html[data-custom-theme="active"] main [class*="text-[#3B4D63]"],`,
    `html[data-custom-theme="active"] main [class*="text-[#475569]"],`,
    `html[data-custom-theme="active"] main [class*="text-[#5C6F87]"] {`,
    `  color: var(--theme-text-muted) !important;`,
    `}`,
    `html[data-custom-theme="active"] main [class*="text-[#1D72E8]"],`,
    `html[data-custom-theme="active"] main [class*="text-[#2D8CFF]"] {`,
    `  color: var(--theme-primary) !important;`,
    `}`,
    `html[data-custom-theme="active"] main [class*="text-[#56B4FF]"],`,
    `html[data-custom-theme="active"] main [class*="text-[#38BDF8]"] {`,
    `  color: var(--theme-accent) !important;`,
    `}`,
    `html[data-custom-theme="active"] main [class*="border-[#DFE7F1]"],`,
    `html[data-custom-theme="active"] main [class*="border-[#E2E8F0]"] {`,
    `  border-color: var(--theme-border) !important;`,
    `}`,
    `html[data-custom-theme="active"] main button[class*="bg-[#1D72E8]"],`,
    `html[data-custom-theme="active"] main a[class*="bg-[#1D72E8]"],`,
    `html[data-custom-theme="active"] main button[class*="bg-[#0A1628]"],`,
    `html[data-custom-theme="active"] main a[class*="bg-[#0A1628]"],`,
    `html[data-custom-theme="active"] header a[class*="bg-[#1D72E8]"],`,
    `html[data-custom-theme="active"] header button[class*="bg-[#1D72E8]"] {`,
    `  background-color: var(--theme-btn-bg) !important;`,
    `  color: var(--theme-btn-text) !important;`,
    activeGradients.button.enabled ? `  background-image: var(--theme-btn-gradient) !important; border-color: transparent !important;` : ``,
    `}`,
  ];

  if (activeGradients.hero.enabled) {
    cssBlocks.push(
      `html[data-custom-theme="active"] main section:first-of-type {`,
      `  background-image: var(--theme-hero-gradient) !important;`,
      `}`
    );
  }

  if (activeGradients.text.enabled) {
    cssBlocks.push(
      `html[data-custom-theme="active"] main h1,`,
      `html[data-custom-theme="active"] main h2 {`,
      `  background-image: var(--theme-text-gradient) !important;`,
      `  -webkit-background-clip: text !important;`,
      `  background-clip: text !important;`,
      `  color: transparent !important;`,
      `}`
    );
  }

  let styleEl = document.getElementById(DYNAMIC_STYLE_ID) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = DYNAMIC_STYLE_ID;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = cssBlocks.filter(Boolean).join('\n');
}
