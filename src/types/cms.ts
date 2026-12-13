export type Language = 'ar' | 'en';

export type ThemeMode = 'always-light' | 'always-dark' | 'system';

export type AdminRole = 'Owner' | 'Admin' | 'Editor';

export type InquiryStatus = 'new' | 'in_review' | 'resolved' | 'archived';

export interface SocialLinks {
  facebook?: string;
  instagram?: string;
  x?: string;
  linkedin?: string;
  youtube?: string;
  whatsapp?: string;
}

export interface SectionVisibility {
  hero: boolean;
  about: boolean;
  services: boolean;
  whyUs: boolean;
  approach: boolean;
  projects: boolean;
  systems: boolean;
  faq: boolean;
  startProject: boolean;
}

export interface SiteSettings {
  id: string;
  companyNameAr: string;
  companyNameEn: string;
  taglineAr: string;
  taglineEn: string;
  email: string;
  phone: string;
  locationAr: string;
  locationEn: string;
  facebookUrl: string;
  logoUrl: string;
  faviconUrl?: string;
  socialLinks?: SocialLinks;
  sectionVisibility?: SectionVisibility;
  defaultLang: Language;
  themeMode: ThemeMode;
  showThemeToggle?: boolean;
  updatedAt: string;
}

export type HeroVisualMode = '3d' | 'photo' | 'hybrid';
export type FooterHeroMode = 'classic' | 'photo' | 'hybrid';
export type FooterLayout = 'vertical' | 'horizontal';
export type HeroTextAlign = 'center' | 'start';
export type HeroMobileHeight = 'full' | 'balanced' | 'compact';
export type FocalPointValue =
  | 'left top'
  | 'center top'
  | 'right top'
  | 'left center'
  | 'center center'
  | 'right center'
  | 'left bottom'
  | 'center bottom'
  | 'right bottom';

export interface PageContent {
  heroEyebrowAr: string;
  heroEyebrowEn: string;
  heroTitleAr: string;
  heroTitleEn: string;
  heroSubtitleAr: string;
  heroSubtitleEn: string;
  heroPrimaryCtaAr: string;
  heroPrimaryCtaEn: string;
  heroSecondaryCtaAr: string;
  heroSecondaryCtaEn: string;
  introTitleAr: string;
  introTitleEn: string;
  introBodyAr: string;
  introBodyEn: string;
  aboutVisionAr: string;
  aboutVisionEn: string;
  aboutMissionAr: string;
  aboutMissionEn: string;
  aboutValuesAr: { title: string; description: string }[];
  aboutValuesEn: { title: string; description: string }[];
  whyUsTitleAr: string;
  whyUsTitleEn: string;
  whyUsItems: {
    id: string;
    number: string;
    titleAr: string;
    titleEn: string;
    descAr: string;
    descEn: string;
  }[];
  approachTitleAr: string;
  approachTitleEn: string;
  approachSteps: {
    id: string;
    step: string;
    titleAr: string;
    titleEn: string;
    descAr: string;
    descEn: string;
  }[];
  ctaTitleAr: string;
  ctaTitleEn: string;
  ctaSubtitleAr: string;
  ctaSubtitleEn: string;
  ctaButtonAr: string;
  ctaButtonEn: string;
  /* Main Hero Visual Studio */
  heroMode?: HeroVisualMode;
  heroBackdropUrl?: string;
  heroMobileBackdropUrl?: string;
  heroBackdropOpacity?: number;
  heroBackdropBrightness?: number;
  heroBackdropContrast?: number;
  heroBackdropBlur?: number;
  heroOverlayOpacity?: number;
  heroOverlayColor?: string;
  heroFocalPoint?: FocalPointValue;
  heroMobileFocalPoint?: FocalPointValue;
  heroMobileHeight?: HeroMobileHeight;
  heroTextAlign?: HeroTextAlign;
  hero3DOpacity?: number;
  heroShow3D?: boolean;
  heroShowEyebrow?: boolean;
  heroShowHighlights?: boolean;
  heroShowScrollCue?: boolean;
  /* Independent Footer Hero Visual Studio */
  footerHeroMode?: FooterHeroMode;
  footerLayout?: FooterLayout;
  footerHeroImageUrl?: string;
  footerHeroMobileImageUrl?: string;
  footerHeroOpacity?: number;
  footerHeroBrightness?: number;
  footerHeroContrast?: number;
  footerHeroBlur?: number;
  footerHeroOverlayOpacity?: number;
  footerHeroOverlayColor?: string;
  footerHeroFocalPoint?: FocalPointValue;
  footerHeroMobileFocalPoint?: FocalPointValue;
  footerHeroShowBanner?: boolean;
  footerHeroTitleAr?: string;
  footerHeroTitleEn?: string;
  footerHeroSubtitleAr?: string;
  footerHeroSubtitleEn?: string;
  footerHeroCtaAr?: string;
  footerHeroCtaEn?: string;
  /* Other Section Images */
  introImageUrl?: string;
  approachBackdropUrl?: string;
  techShowcaseImageUrl?: string;
  ctaBackdropUrl?: string;
}

export interface AdvisorPhase {
  step: string;
  title: string;
  detail: string;
}

export interface AdvisorRecommendation {
  summary: string;
  architectureFocus: string;
  recommendedServiceSlugs: string[];
  recommendedScale: 'startup' | 'sme' | 'enterprise';
  suggestedTimeline: 'urgent' | 'standard' | 'phased';
  phases: AdvisorPhase[];
  securityChecklist: string[];
  sourceNeed?: string;
}

export interface QuotePrefill {
  serviceSlugs: string[];
  scale: 'startup' | 'sme' | 'enterprise';
  timeline: 'urgent' | 'standard' | 'phased';
  summaryNote: string;
}

export interface ServiceItem {
  id: string;
  slug: string;
  category: 'software' | 'infrastructure' | 'intelligence';
  titleAr: string;
  titleEn: string;
  shortDescAr: string;
  shortDescEn: string;
  problemAr: string;
  problemEn: string;
  solutionAr: string;
  solutionEn: string;
  benefitsAr: string[];
  benefitsEn: string[];
  imageUrl: string;
  sortOrder: number;
  isPublished: boolean;
  updatedAt: string;
}

export type ProjectCategorySlug =
  | 'software'
  | 'infrastructure'
  | 'surveillance'
  | 'cloud-security'
  | 'intelligence';

export interface ProjectItem {
  id: string;
  slug: string;
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  challengeAr: string;
  challengeEn: string;
  solutionAr: string;
  solutionEn: string;
  categoryAr: string;
  categoryEn: string;
  categorySlug?: ProjectCategorySlug;
  clientName?: string;
  completionYear?: string;
  imageUrl: string;
  galleryUrls?: string[];
  deliverablesAr?: string[];
  deliverablesEn?: string[];
  impactSummaryAr?: string;
  impactSummaryEn?: string;
  isFeatured?: boolean;
  isPublished: boolean;
  updatedAt: string;
}

export interface FaqItem {
  id: string;
  questionAr: string;
  questionEn: string;
  answerAr: string;
  answerEn: string;
  sortOrder: number;
  isPublished: boolean;
}

export interface InquiryItem {
  id: string;
  name: string;
  email: string;
  phone: string;
  company?: string;
  serviceSlug: string;
  message: string;
  status: InquiryStatus;
  createdAt: string;
}

export interface MediaAsset {
  id: string;
  name: string;
  url: string;
  category: string;
  mimeType: string;
  sizeBytes?: number;
  licenseNote: string;
  createdAt: string;
}

export interface SeoMetaItem {
  id: string;
  routePath: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  ogImageUrl: string;
  updatedAt: string;
}

export interface AdminProfile {
  id: string;
  email: string;
  fullName: string;
  role: AdminRole;
  isActive: boolean;
  createdAt: string;
}

export interface ActivityLogItem {
  id: string;
  actorEmail: string;
  actorRole: AdminRole | 'System';
  action: string;
  entityType: string;
  entityId?: string;
  details: string;
  createdAt: string;
}

export type AnalyticsEventType =
  | 'page_view'
  | 'service_view'
  | 'project_view'
  | 'whatsapp_click'
  | 'advisor_open'
  | 'inquiry_submit'
  | 'cta_click';

export type AnalyticsDevice = 'mobile' | 'tablet' | 'desktop';

export type AnalyticsTimeRange = '24h' | '7d' | '30d' | 'all';

export interface AnalyticsEvent {
  id: string;
  type: AnalyticsEventType;
  path: string;
  label?: string;
  sessionId: string;
  device: AnalyticsDevice;
  lang: Language;
  theme: 'light' | 'dark';
  timestamp: string;
}

export interface AnalyticsTimeBucket {
  key: string;
  label: string;
  pageViews: number;
  serviceViews: number;
  engagements: number;
  uniqueSessions: number;
}

export interface AnalyticsFunnelStage {
  key: 'visitors' | 'explorers' | 'highIntent' | 'requests';
  sessions: number;
  conversionFromPrevPct: number;
  conversionFromTopPct: number;
}

export interface AnalyticsSummary {
  range: AnalyticsTimeRange;
  generatedAt: string;
  activeVisitorsNow: number;
  activeRoutes: { path: string; visitors: number }[];
  totals: {
    pageViews: number;
    uniqueSessions: number;
    serviceViews: number;
    projectViews: number;
    whatsappClicks: number;
    advisorOpens: number;
    inquirySubmits: number;
    ctaClicks: number;
    highIntentActions: number;
    conversionRatePct: number;
  };
  deltas: {
    pageViewsPct: number | null;
    uniqueSessionsPct: number | null;
    highIntentPct: number | null;
  };
  funnel: AnalyticsFunnelStage[];
  timeline: AnalyticsTimeBucket[];
  topPages: { path: string; views: number; sharePct: number }[];
  topServices: { slug: string; views: number }[];
  devices: { device: AnalyticsDevice; count: number; pct: number }[];
  languages: { lang: Language; count: number; pct: number }[];
  themes: { theme: 'light' | 'dark'; count: number; pct: number }[];
  eventMix: { type: AnalyticsEventType; count: number }[];
  recentEvents: AnalyticsEvent[];
  totalStoredEvents: number;
}

/* --- VISUAL THEME ENGINE & GRADIENT STUDIO TYPES --- */
export type GradientType = 'linear' | 'radial';

export interface GradientStop {
  id: string;
  color: string;
  position: number; // 0 - 100
}

export interface GradientConfig {
  enabled: boolean;
  type: GradientType;
  angle: number; // 0 - 360
  stops: GradientStop[];
}

export type GradientTargetKey = 'background' | 'hero' | 'button' | 'text';

export interface ThemeColors {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  textPrimary: string;
  textSecondary: string;
  border: string;
  buttonBg: string;
  buttonText: string;
  headerBg: string;
  headerText: string;
  footerBg: string;
  footerText: string;
}

export interface ThemeGradients {
  background: GradientConfig;
  hero: GradientConfig;
  button: GradientConfig;
  text: GradientConfig;
}

export interface GlobalThemeSettings {
  id: string;
  isCustomized: boolean;
  colors: ThemeColors;
  gradients: ThemeGradients;
  activePresetId?: string | null;
  updatedAt: string;
}

export interface PageThemeOverride {
  id: string;
  routePath: string;
  labelAr: string;
  labelEn: string;
  isEnabled: boolean;
  colors: ThemeColors;
  gradients: ThemeGradients;
  updatedAt: string;
}

export interface ThemePreset {
  id: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  colors: ThemeColors;
  gradients: ThemeGradients;
  isSystem?: boolean;
  createdAt: string;
}

export interface AiThemeProposal {
  nameAr: string;
  nameEn: string;
  mood: string;
  descriptionAr: string;
  descriptionEn: string;
  colors: ThemeColors;
  gradients: ThemeGradients;
}


