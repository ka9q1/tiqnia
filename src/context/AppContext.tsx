import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_FAQS,
  DEFAULT_MEDIA_ASSETS,
  DEFAULT_PAGE_CONTENT,
  DEFAULT_SEO_META,
  DEFAULT_SERVICES,
  DEFAULT_SITE_SETTINGS,
} from '../data/defaultSeed';
import {
  CMS_BROADCAST_CHANNEL,
  CMS_LIVE_EVENT,
  LOCAL_CACHE_KEY,
  fetchPublicCmsData,
  sanitizeSafeUrl,
  type CmsSnapshot,
} from '../lib/cmsRepository';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabaseClient';
import { applyRuntimeThemeToDocument, DEFAULT_GLOBAL_THEME } from '../lib/themeEngine';
import { smoothScrollToElement, smoothScrollToTop } from '../lib/smoothScroll';
import { sendAnalyticsHeartbeat, trackAnalyticsEvent } from '../lib/analyticsClient';
import { preloadImageUrls } from '../lib/imagePreload';
import type {
  AdvisorRecommendation,
  FaqItem,
  GlobalThemeSettings,
  Language,
  MediaAsset,
  PageContent,
  PageThemeOverride,
  ProjectItem,
  QuotePrefill,
  SeoMetaItem,
  ServiceItem,
  SiteSettings,
  ThemeMode,
  ThemePreset,
} from '../types/cms';

interface NetworkConnectionLike {
  saveData?: boolean;
  effectiveType?: string;
}

function detectLowBandwidth(): boolean {
  if (typeof window === 'undefined') return false;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return true;
  const nav = navigator as Navigator & { connection?: NetworkConnectionLike };
  if (nav.connection?.saveData) return true;
  const eff = nav.connection?.effectiveType;
  if (eff === 'slow-2g' || eff === '2g') return true;
  return false;
}

interface AppContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  route: string;
  search: string;
  navigate: (to: string) => void;
  lowBandwidthMode: boolean;
  setLowBandwidthMode: (val: boolean) => void;
  themeMode: ThemeMode;
  showThemeToggle: boolean;
  resolvedTheme: 'light' | 'dark';
  isDark: boolean;
  toggleVisitorTheme: () => void;
  adminTheme: 'light' | 'dark';
  toggleAdminTheme: () => void;
  isAdminPortal: boolean;
  cmsLoading: boolean;
  dataSource: 'supabase' | 'server_live' | 'local_preview';
  supabaseConfigured: boolean;
  settings: SiteSettings;
  content: PageContent;
  services: ServiceItem[];
  projects: ProjectItem[];
  faqs: FaqItem[];
  media: MediaAsset[];
  seo: SeoMetaItem[];
  themeSettings: GlobalThemeSettings;
  pageThemes: PageThemeOverride[];
  themePresets: ThemePreset[];
  refreshCms: () => Promise<void>;
  advisorRecommendation: AdvisorRecommendation | null;
  setAdvisorRecommendation: (rec: AdvisorRecommendation | null) => void;
  quotePrefill: QuotePrefill | null;
  setQuotePrefill: (prefill: QuotePrefill | null) => void;
  advisorOpen: boolean;
  setAdvisorOpen: (open: boolean) => void;
  pendingAdvisorPrompt: string | null;
  openAdvisorWithPrompt: (prompt?: string) => void;
  consumePendingAdvisorPrompt: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({
  children,
  portal = 'public',
}: {
  children: React.ReactNode;
  portal?: 'public' | 'admin';
}) {
  const isAdminPortal = portal === 'admin';
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = window.localStorage.getItem('at_lang');
      return saved === 'en' ? 'en' : 'ar';
    } catch {
      return 'ar';
    }
  });

  const [route, setRoute] = useState<string>(() => {
    return window.location.pathname || '/';
  });

  const [search, setSearch] = useState<string>(() => {
    return window.location.search || '';
  });

  const [lowBandwidthMode, setLowBandwidthMode] = useState<boolean>(() => detectLowBandwidth());
  const [cmsLoading, setCmsLoading] = useState<boolean>(true);
  const [dataSource, setDataSource] = useState<'supabase' | 'server_live' | 'local_preview'>('server_live');
  const [advisorRecommendation, setAdvisorRecommendation] = useState<AdvisorRecommendation | null>(null);
  const [quotePrefill, setQuotePrefill] = useState<QuotePrefill | null>(null);
  const [advisorOpen, setAdvisorOpenState] = useState<boolean>(false);
  const [pendingAdvisorPrompt, setPendingAdvisorPrompt] = useState<string | null>(null);

  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  const [visitorThemeOverride, setVisitorThemeOverride] = useState<'light' | 'dark' | null>(() => {
    try {
      const saved = window.sessionStorage.getItem('at_visitor_theme');
      return saved === 'dark' || saved === 'light' ? saved : null;
    } catch {
      return null;
    }
  });
  const [adminTheme, setAdminTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = window.localStorage.getItem('at_admin_theme');
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const setAdvisorOpen = useCallback((open: boolean) => {
    setAdvisorOpenState((prev) => {
      if (open && !prev) {
        void trackAnalyticsEvent({ type: 'advisor_open', label: 'AI Advisor' });
      }
      return open;
    });
  }, []);

  const openAdvisorWithPrompt = useCallback((prompt?: string) => {
    if (prompt && prompt.trim()) {
      setPendingAdvisorPrompt(prompt.trim());
    }
    setAdvisorOpen(true);
  }, [setAdvisorOpen]);

  const consumePendingAdvisorPrompt = useCallback(() => {
    setPendingAdvisorPrompt(null);
  }, []);
  const [snapshot, setSnapshot] = useState<CmsSnapshot>(() => {
    const fallback: CmsSnapshot = {
      settings: DEFAULT_SITE_SETTINGS,
      content: DEFAULT_PAGE_CONTENT,
      services: DEFAULT_SERVICES,
      projects: [],
      faqs: DEFAULT_FAQS,
      inquiries: [],
      media: DEFAULT_MEDIA_ASSETS,
      seo: DEFAULT_SEO_META,
      admins: [],
      logs: [],
      themeSettings: DEFAULT_GLOBAL_THEME,
      pageThemes: [],
      themePresets: [],
    };
    try {
      const raw = window.localStorage.getItem(LOCAL_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<CmsSnapshot>;
        if (parsed && parsed.settings && parsed.content) {
          return {
            ...fallback,
            ...parsed,
            settings: { ...fallback.settings, ...parsed.settings },
            content: { ...fallback.content, ...parsed.content },
            themeSettings: parsed.themeSettings
              ? { ...fallback.themeSettings, ...parsed.themeSettings }
              : fallback.themeSettings,
          };
        }
      }
    } catch {
      // Ignore malformed cache
    }
    return fallback;
  });

  const refreshCms = useCallback(async (silent = false) => {
    if (!silent) setCmsLoading(true);
    const res = await fetchPublicCmsData();
    setSnapshot(res.data);
    setDataSource(res.source);
    if (!silent) setCmsLoading(false);
  }, []);

  useEffect(() => {
    void refreshCms(false);
  }, [refreshCms]);

  // Zero-refresh real-time synchronization: local CustomEvent + cross-tab BroadcastChannel + server SSE
  useEffect(() => {
    const onLiveEvent = (evt: Event) => {
      const detail = (evt as CustomEvent<CmsSnapshot>).detail;
      if (detail && detail.settings) {
        setSnapshot(detail);
      }
    };
    window.addEventListener(CMS_LIVE_EVENT, onLiveEvent);

    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel(CMS_BROADCAST_CHANNEL);
        channel.onmessage = (evt: MessageEvent<{ type?: string; snapshot?: CmsSnapshot }>) => {
          if (evt.data?.type === 'cms-snapshot' && evt.data.snapshot?.settings) {
            setSnapshot(evt.data.snapshot);
          }
        };
      }
    } catch {
      // BroadcastChannel unavailable
    }

    let eventSource: EventSource | null = null;
    if (!isSupabaseConfigured()) {
      try {
        if (typeof EventSource !== 'undefined') {
          eventSource = new EventSource('/api/cms/events');
          eventSource.addEventListener('cms-update', () => {
            void refreshCms(true);
          });
        }
      } catch {
        // EventSource unavailable
      }
    }

    // Cross-device real-time sync via Supabase Realtime (Broadcast + Postgres Changes)
    let realtimeDebounce: number | null = null;
    const scheduleRealtimeRefresh = () => {
      if (realtimeDebounce !== null) window.clearTimeout(realtimeDebounce);
      realtimeDebounce = window.setTimeout(() => {
        realtimeDebounce = null;
        void refreshCms(true);
      }, 250);
    };

    const sbClient = isSupabaseConfigured() ? getSupabaseClient() : null;
    const realtimeChannel = sbClient
      ? sbClient
          .channel('at_cms_realtime_v1', { config: { broadcast: { self: false } } })
          .on('broadcast', { event: 'cms_changed' }, () => {
            scheduleRealtimeRefresh();
          })
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'site_settings' },
            scheduleRealtimeRefresh
          )
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'page_contents' },
            scheduleRealtimeRefresh
          )
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'theme_settings' },
            scheduleRealtimeRefresh
          )
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'page_themes' },
            scheduleRealtimeRefresh
          )
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'theme_presets' },
            scheduleRealtimeRefresh
          )
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'services' },
            scheduleRealtimeRefresh
          )
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'projects' },
            scheduleRealtimeRefresh
          )
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'faqs' },
            scheduleRealtimeRefresh
          )
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'seo_meta' },
            scheduleRealtimeRefresh
          )
          .subscribe()
      : null;

    // Instant 0ms same-browser cross-tab sync via localStorage 'storage' event (covers iOS Safari when BroadcastChannel sleeps)
    const onStorageSync = (evt: StorageEvent) => {
      if (evt.key !== LOCAL_CACHE_KEY || !evt.newValue) return;
      try {
        const parsed = JSON.parse(evt.newValue) as CmsSnapshot;
        if (parsed && parsed.settings && parsed.content) {
          setSnapshot(parsed);
        }
      } catch {
        // fallback to silent Supabase fetch
        void refreshCms(true);
      }
    };
    window.addEventListener('storage', onStorageSync);

    // Instant silent resync when returning to tab or refocusing window on phone/laptop
    let lastFocusSync = 0;
    const syncOnReturn = () => {
      if (document.visibilityState === 'hidden') return;
      const now = Date.now();
      if (now - lastFocusSync < 600) return;
      lastFocusSync = now;
      void refreshCms(true);
    };
    document.addEventListener('visibilitychange', syncOnReturn);
    window.addEventListener('focus', syncOnReturn);

    // Lightweight foreground sync every 7s on public pages so two separate devices (e.g. laptop Admin + phone Site) always stay live even if mobile carriers drop WebSockets
    const foregroundPoll = !isAdminPortal
      ? window.setInterval(() => {
          if (document.visibilityState === 'visible') {
            void refreshCms(true);
          }
        }, 7000)
      : null;

    return () => {
      window.removeEventListener(CMS_LIVE_EVENT, onLiveEvent);
      window.removeEventListener('storage', onStorageSync);
      document.removeEventListener('visibilitychange', syncOnReturn);
      window.removeEventListener('focus', syncOnReturn);
      if (foregroundPoll !== null) window.clearInterval(foregroundPoll);
      channel?.close();
      eventSource?.close();
      if (realtimeDebounce !== null) window.clearTimeout(realtimeDebounce);
      if (sbClient && realtimeChannel) {
        void sbClient.removeChannel(realtimeChannel);
      }
    };
  }, [refreshCms, isAdminPortal]);

  // Live OS prefers-color-scheme listener
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    setSystemPrefersDark(mq.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const themeMode: ThemeMode = snapshot.settings.themeMode || 'always-light';
  const showThemeToggle = snapshot.settings.showThemeToggle !== false;
  const prevThemeModeRef = React.useRef<ThemeMode>(themeMode);

  // Reset visitor override whenever Admin switches the startup theme policy or hides the visitor toggle
  useEffect(() => {
    const modeChanged = prevThemeModeRef.current !== themeMode;
    prevThemeModeRef.current = themeMode;
    if ((!showThemeToggle || modeChanged) && visitorThemeOverride !== null) {
      setVisitorThemeOverride(null);
      try {
        window.sessionStorage.removeItem('at_visitor_theme');
      } catch {
        // ignore
      }
    }
  }, [themeMode, showThemeToggle, visitorThemeOverride]);

  const baseTheme: 'light' | 'dark' =
    themeMode === 'always-dark'
      ? 'dark'
      : themeMode === 'always-light'
      ? 'light'
      : systemPrefersDark
      ? 'dark'
      : 'light';

  const publicResolvedTheme: 'light' | 'dark' =
    showThemeToggle && visitorThemeOverride ? visitorThemeOverride : baseTheme;

  const resolvedTheme: 'light' | 'dark' = isAdminPortal ? adminTheme : publicResolvedTheme;

  const isDark = resolvedTheme === 'dark';

  const toggleVisitorTheme = useCallback(() => {
    if (!showThemeToggle) return;
    const next: 'light' | 'dark' = publicResolvedTheme === 'dark' ? 'light' : 'dark';
    setVisitorThemeOverride(next);
    try {
      window.sessionStorage.setItem('at_visitor_theme', next);
    } catch {
      // ignore
    }
  }, [publicResolvedTheme, showThemeToggle]);

  const toggleAdminTheme = useCallback(() => {
    setAdminTheme((prev) => {
      const next: 'light' | 'dark' = prev === 'dark' ? 'light' : 'dark';
      try {
        window.localStorage.setItem('at_admin_theme', next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', isDark ? '#060A13' : isAdminPortal ? '#F8FAFC' : '#081B33');
    }
  }, [isDark, isAdminPortal]);

  // Silent dynamic CSS variable & per-page theme injection (strict no-op when uncustomized or in Admin Portal)
  useEffect(() => {
    applyRuntimeThemeToDocument(route, snapshot.themeSettings, snapshot.pageThemes, isAdminPortal);
  }, [route, snapshot.themeSettings, snapshot.pageThemes, isAdminPortal]);

  // Sync dynamic favicon when customized from Admin Dashboard
  useEffect(() => {
    const iconUrl = snapshot.settings.faviconUrl?.trim();
    if (!iconUrl) return;
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    if (link.getAttribute('href') !== iconUrl) {
      link.setAttribute('href', iconUrl);
    }
  }, [snapshot.settings.faviconUrl]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(window.location.pathname || '/');
      setSearch(window.location.search || '');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Automatic real-time visitor analytics (excludes /admin routes and standalone admin portal)
  useEffect(() => {
    if (
      isAdminPortal ||
      route === '/admin' ||
      route.startsWith('/admin/') ||
      route === '/admintiqnia' ||
      route.startsWith('/admintiqnia/')
    )
      return;
    const normalizedPath = route || '/';
    void trackAnalyticsEvent({
      type: 'page_view',
      path: normalizedPath,
      lang,
      theme: resolvedTheme,
    });
    if (normalizedPath.startsWith('/services/')) {
      const slug = normalizedPath.replace('/services/', '').split('?')[0];
      if (slug) {
        void trackAnalyticsEvent({
          type: 'service_view',
          path: normalizedPath,
          label: decodeURIComponent(slug),
          lang,
          theme: resolvedTheme,
        });
      }
    } else if (normalizedPath.startsWith('/projects/')) {
      const slug = normalizedPath.replace('/projects/', '').split('?')[0];
      if (slug) {
        void trackAnalyticsEvent({
          type: 'project_view',
          path: normalizedPath,
          label: decodeURIComponent(slug),
          lang,
          theme: resolvedTheme,
        });
      }
    }
  }, [route, isAdminPortal]);

  // Active visitor heartbeat every 45s while viewing public pages
  useEffect(() => {
    if (
      isAdminPortal ||
      route === '/admin' ||
      route.startsWith('/admin/') ||
      route === '/admintiqnia' ||
      route.startsWith('/admintiqnia/')
    )
      return;
    const sendBeat = () => {
      if (document.visibilityState === 'visible') {
        void sendAnalyticsHeartbeat({ path: route || '/', lang });
      }
    };
    const timer = window.setInterval(sendBeat, 45000);
    return () => window.clearInterval(timer);
  }, [route, lang, isAdminPortal]);

  const setLang = useCallback((nextLang: Language) => {
    setLangState(nextLang);
    try {
      window.localStorage.setItem('at_lang', nextLang);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'ar' ? 'en' : 'ar');
  }, [lang, setLang]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  // Dynamic SEO document metadata, canonical URL & Schema.org JSON-LD synchronization
  useEffect(() => {
    if (isAdminPortal) {
      const companyName = lang === 'ar' ? snapshot.settings.companyNameAr : snapshot.settings.companyNameEn;
      document.title = lang === 'ar' ? `لوحة التحكم | ${companyName}` : `Admin Portal | ${companyName}`;
      return;
    }
    const normalizedPath = route.startsWith('/services/')
      ? '/services'
      : route.startsWith('/projects/')
      ? '/projects'
      : route;

    const match = snapshot.seo.find((item) => item.routePath === normalizedPath) || snapshot.seo[0];
    const origin = window.location.origin;
    const canonicalUrl = `${origin}${route === '/' ? '/' : route}`;
    const companyName = lang === 'ar' ? snapshot.settings.companyNameAr : snapshot.settings.companyNameEn;

    let title = match ? (lang === 'ar' ? match.titleAr : match.titleEn) : companyName;
    let desc = match ? (lang === 'ar' ? match.descriptionAr : match.descriptionEn) : '';
    let ogImg = match?.ogImageUrl || '/src/assets/images/hero_studio_centerpiece_1796852141384.jpg';

    let serviceSlug = '';
    if (route.startsWith('/services/')) {
      try {
        serviceSlug = decodeURIComponent(route.replace('/services/', '').split('?')[0]);
      } catch {
        serviceSlug = route.replace('/services/', '').split('?')[0];
      }
    }
    const activeService = serviceSlug
      ? snapshot.services.find((s) => s.slug === serviceSlug && s.isPublished)
      : undefined;

    let projectSlug = '';
    if (route.startsWith('/projects/')) {
      try {
        projectSlug = decodeURIComponent(route.replace('/projects/', '').split('?')[0]);
      } catch {
        projectSlug = route.replace('/projects/', '').split('?')[0];
      }
    }
    const activeProject = projectSlug
      ? snapshot.projects.find((p) => p.slug === projectSlug && p.isPublished)
      : undefined;

    if (activeService) {
      title = `${lang === 'ar' ? activeService.titleAr : activeService.titleEn} | ${companyName}`;
      desc = lang === 'ar' ? activeService.shortDescAr : activeService.shortDescEn;
      ogImg = activeService.imageUrl || ogImg;
    } else if (activeProject) {
      title = `${lang === 'ar' ? activeProject.titleAr : activeProject.titleEn} | ${companyName}`;
      desc = lang === 'ar' ? activeProject.summaryAr : activeProject.summaryEn;
      ogImg = activeProject.imageUrl || ogImg;
    }

    let absoluteOgImg = ogImg;
    try {
      if (ogImg && !ogImg.startsWith('data:')) {
        absoluteOgImg = new URL(ogImg, origin).href;
      }
    } catch {
      absoluteOgImg = ogImg;
    }

    document.title = title;
    const setMeta = (selector: string, val: string) => {
      const el = document.querySelector(selector);
      if (el && val) el.setAttribute('content', val);
    };
    setMeta('meta[name="description"]', desc);
    setMeta('meta[property="og:title"]', title);
    setMeta('meta[property="og:description"]', desc);
    setMeta('meta[property="og:url"]', canonicalUrl);
    setMeta('meta[name="twitter:title"]', title);
    setMeta('meta[name="twitter:description"]', desc);
    if (absoluteOgImg && !absoluteOgImg.startsWith('data:')) {
      setMeta('meta[property="og:image"]', absoluteOgImg);
      setMeta('meta[name="twitter:image"]', absoluteOgImg);
    }

    let canonicalEl = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.setAttribute('href', canonicalUrl);

    // Inject/update single deterministic route-aware Schema.org JSON-LD block
    const safeFb = sanitizeSafeUrl(snapshot.settings.facebookUrl || '');
    const orgSchema = {
      '@type': 'Organization',
      name: `${snapshot.settings.companyNameEn} | ${snapshot.settings.companyNameAr}`,
      url: origin,
      email: snapshot.settings.email,
      ...(snapshot.settings.locationAr
        ? {
            address: {
              '@type': 'PostalAddress',
              addressLocality: snapshot.settings.locationAr,
            },
          }
        : {}),
      sameAs: safeFb ? [safeFb] : [],
    };

    const publishedFaqs = snapshot.faqs.filter((f) => f.isPublished);
    let schemaPayload: Record<string, unknown>;

    if (route === '/') {
      schemaPayload = {
        '@context': 'https://schema.org',
        '@graph': [
          orgSchema,
          ...(publishedFaqs.length > 0
            ? [
                {
                  '@type': 'FAQPage',
                  mainEntity: publishedFaqs.map((faq) => ({
                    '@type': 'Question',
                    name: lang === 'ar' ? faq.questionAr : faq.questionEn,
                    acceptedAnswer: {
                      '@type': 'Answer',
                      text: lang === 'ar' ? faq.answerAr : faq.answerEn,
                    },
                  })),
                },
              ]
            : []),
        ],
      };
    } else if (activeService) {
      schemaPayload = {
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: lang === 'ar' ? activeService.titleAr : activeService.titleEn,
        description: lang === 'ar' ? activeService.shortDescAr : activeService.shortDescEn,
        provider: orgSchema,
        areaServed: lang === 'ar' ? snapshot.settings.locationAr : snapshot.settings.locationEn,
        url: canonicalUrl,
      };
    } else if (activeProject) {
      schemaPayload = {
        '@context': 'https://schema.org',
        '@type': 'CreativeWork',
        name: lang === 'ar' ? activeProject.titleAr : activeProject.titleEn,
        description: lang === 'ar' ? activeProject.summaryAr : activeProject.summaryEn,
        creator: orgSchema,
        datePublished: activeProject.completionYear || undefined,
        url: canonicalUrl,
      };
    } else if (normalizedPath === '/projects' || normalizedPath === '/services') {
      schemaPayload = {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: title,
        description: desc,
        url: canonicalUrl,
        publisher: orgSchema,
      };
    } else {
      schemaPayload = {
        '@context': 'https://schema.org',
        '@type': normalizedPath === '/about' ? 'AboutPage' : normalizedPath === '/contact' ? 'ContactPage' : 'WebPage',
        name: title,
        description: desc,
        url: canonicalUrl,
        mainEntity: orgSchema,
      };
    }

    let ldEl = document.getElementById('dynamic-route-jsonld') as HTMLScriptElement | null;
    if (!ldEl) {
      ldEl = document.createElement('script');
      ldEl.id = 'dynamic-route-jsonld';
      ldEl.type = 'application/ld+json';
      document.head.appendChild(ldEl);
    }
    ldEl.textContent = JSON.stringify(schemaPayload);
  }, [route, lang, snapshot.seo, snapshot.settings, snapshot.services, snapshot.projects, snapshot.faqs]);

  // Eagerly warm active Hero & Footer Hero images so mode changes and scrolling render instantaneously
  useEffect(() => {
    const c = snapshot.content;
    const isPhone = typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches;
    const primaryUrls = isPhone
      ? [c.heroMobileBackdropUrl, c.footerHeroMobileImageUrl, c.heroBackdropUrl, c.footerHeroImageUrl]
      : [c.heroBackdropUrl, c.footerHeroImageUrl, c.heroMobileBackdropUrl, c.footerHeroMobileImageUrl];
    preloadImageUrls(primaryUrls, true);
    // Warm secondary above-the-fold visual assets softly in background
    preloadImageUrls([c.introImageUrl, c.ctaBackdropUrl, snapshot.settings.logoUrl], false);
  }, [
    snapshot.content.heroBackdropUrl,
    snapshot.content.heroMobileBackdropUrl,
    snapshot.content.footerHeroImageUrl,
    snapshot.content.footerHeroMobileImageUrl,
    snapshot.content.introImageUrl,
    snapshot.content.ctaBackdropUrl,
    snapshot.settings.logoUrl,
  ]);

  // Scroll to deep-linked hash target on initial page mount
  useEffect(() => {
    const rawHash = window.location.hash?.slice(1);
    if (!rawHash) return;
    const t = window.setTimeout(() => {
      const resolvedId =
        rawHash === 'start-project' && document.getElementById('start-project-form')
          ? 'start-project-form'
          : rawHash;
      if (smoothScrollToElement(resolvedId) && resolvedId === 'start-project-form') {
        window.dispatchEvent(new CustomEvent('tiqnia:focus-order-form'));
      }
    }, 120);
    return () => window.clearTimeout(t);
  }, []);

  const navigate = useCallback(
    (to: string) => {
      const parsed = new URL(to, window.location.origin);
      let nextPathname = parsed.pathname || '/';
      let targetHash = parsed.hash;

      // Keep /about unified inside the single homepage experience
      if (nextPathname === '/about') {
        nextPathname = '/';
        targetHash = '#about';
      }

      const fullTarget = `${nextPathname}${parsed.search}${targetHash}`;
      const isSamePage = nextPathname === route && (parsed.search || '') === search;

      const resolveHashId = (rawId: string) =>
        rawId === 'start-project' && document.getElementById('start-project-form')
          ? 'start-project-form'
          : rawId;

      if (isSamePage) {
        if (targetHash) {
          const targetId = resolveHashId(targetHash.slice(1));
          window.history.replaceState({}, '', fullTarget);
          if (targetId === 'hero') {
            smoothScrollToTop(false);
          } else if (smoothScrollToElement(targetId)) {
            if (targetId === 'start-project-form') {
              window.dispatchEvent(new CustomEvent('tiqnia:focus-order-form'));
            }
          } else {
            smoothScrollToTop(false);
          }
        } else {
          window.history.replaceState({}, '', fullTarget);
          smoothScrollToTop(false);
        }
        return;
      }

      window.history.pushState({}, '', fullTarget);
      setRoute(nextPathname);
      setSearch(parsed.search || '');

      if (targetHash) {
        const rawTargetId = targetHash.slice(1);
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            const targetId = resolveHashId(rawTargetId);
            if (targetId === 'hero') {
              smoothScrollToTop(false);
            } else if (smoothScrollToElement(targetId)) {
              if (targetId === 'start-project-form') {
                window.dispatchEvent(new CustomEvent('tiqnia:focus-order-form'));
              }
            } else {
              smoothScrollToTop(true);
            }
          });
        });
      } else {
        smoothScrollToTop(true);
      }
    },
    [route, search]
  );

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        route,
        search,
        navigate,
        lowBandwidthMode,
        setLowBandwidthMode,
        themeMode,
        showThemeToggle,
        resolvedTheme,
        isDark,
        toggleVisitorTheme,
        adminTheme,
        toggleAdminTheme,
        isAdminPortal,
        cmsLoading,
        dataSource,
        supabaseConfigured: isSupabaseConfigured(),
        settings: snapshot.settings,
        content: snapshot.content,
        services: snapshot.services,
        projects: snapshot.projects,
        faqs: snapshot.faqs,
        media: snapshot.media,
        seo: snapshot.seo,
        themeSettings: snapshot.themeSettings,
        pageThemes: snapshot.pageThemes,
        themePresets: snapshot.themePresets,
        refreshCms: () => refreshCms(true),
        advisorRecommendation,
        setAdvisorRecommendation,
        quotePrefill,
        setQuotePrefill,
        advisorOpen,
        setAdvisorOpen,
        pendingAdvisorPrompt,
        openAdvisorWithPrompt,
        consumePendingAdvisorPrompt,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
