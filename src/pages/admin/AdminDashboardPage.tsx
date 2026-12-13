import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowUp,
  BarChart3,
  Bot,
  Briefcase,
  Check,
  Copy,
  ExternalLink,
  FileText,
  FolderKanban,
  Globe,
  HelpCircle,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Monitor,
  Moon,
  Palette,
  SearchCode,
  Settings,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  CMS_BROADCAST_CHANNEL,
  CMS_LIVE_EVENT,
  fetchAdminPrivateData,
  saveSiteSettings,
} from '../../lib/cmsRepository';
import { getSupabaseClient, isSupabaseConfigured } from '../../lib/supabaseClient';
import type { ActivityLogItem, AdminProfile, AdminRole, InquiryItem, ThemeMode } from '../../types/cms';
import { AdminAnalyticsPanel } from '../../components/admin/AdminAnalyticsPanel';
import { AdminAiAgent } from '../../components/admin/AdminAiAgent';
import { AdminThemeStudio } from '../../components/admin/AdminThemeStudio';
import { AdminLoginPage, type ActiveAdminSession } from './AdminLoginPage';
import {
  ActivityLogsModule,
  AdminUsersModule,
  ContentModule,
  FaqModule,
  InquiriesModule,
  MediaModule,
  ProjectsModule,
  SeoModule,
  ServicesModule,
  SettingsModule,
} from './AdminModules';

type AdminTab =
  | 'overview'
  | 'agent'
  | 'analytics'
  | 'theme'
  | 'content'
  | 'services'
  | 'projects'
  | 'faqs'
  | 'media'
  | 'inquiries'
  | 'seo'
  | 'settings'
  | 'logs'
  | 'users';

export const AdminDashboardPage: React.FC = () => {
  const {
    lang,
    toggleLang,
    settings,
    services,
    projects,
    faqs,
    media,
    themeMode,
    adminTheme,
    toggleAdminTheme,
  } = useApp();
  const isDarkAdmin = adminTheme === 'dark';

  const [session, setSession] = useState<ActiveAdminSession | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState<{ msg: string; isError?: boolean } | null>(null);
  const [switchingTheme, setSwitchingTheme] = useState(false);
  const [copiedPortalUrl, setCopiedPortalUrl] = useState(false);

  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [admins, setAdmins] = useState<AdminProfile[]>([]);
  const [logs, setLogs] = useState<ActivityLogItem[]>([]);
  const [privateLoading, setPrivateLoading] = useState(false);
  const [scrolledHeader, setScrolledHeader] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((msg: string, isError = false) => {
    setToast({ msg, isError });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen]);

  useEffect(() => {
    const onScroll = () => setScrolledHeader(window.scrollY > 160);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const selectAdminTab = useCallback((tab: AdminTab) => {
    setActiveTab(tab);
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Restore & enforce active Supabase Auth session (with live auth state listener)
  useEffect(() => {
    let active = true;
    const client = getSupabaseClient();
    if (!client || !isSupabaseConfigured()) {
      setCheckingSession(false);
      return;
    }

    const resolveSessionFromUser = async (user: {
      id: string;
      email?: string;
      user_metadata?: Record<string, unknown>;
    }) => {
      let fullName =
        (typeof user.user_metadata?.full_name === 'string' && user.user_metadata.full_name) ||
        user.email?.split('@')[0] ||
        'Administrator';
      let role: AdminRole = 'Owner';

      try {
        const { data: profile, error: profErr } = await client
          .from('admin_profiles')
          .select('id, email, full_name, role, is_active')
          .eq('id', user.id)
          .maybeSingle();
        if (!profErr && profile) {
          if (!profile.is_active) {
            await client.auth.signOut();
            if (active) setSession(null);
            return;
          }
          fullName = profile.full_name || fullName;
          role = (profile.role as AdminRole) || 'Admin';
        }
      } catch {
        // Proceed with verified Supabase user
      }

      if (active) {
        setSession({
          id: user.id,
          email: user.email || '',
          fullName,
          role,
          mode: 'supabase',
        });
      }
    };

    const restore = async () => {
      const { data } = await client.auth.getUser();
      if (data.user) {
        await resolveSessionFromUser(data.user);
      } else if (active) {
        setSession(null);
      }
      if (active) setCheckingSession(false);
    };

    void restore();

    const { data: authSub } = client.auth.onAuthStateChange((_event, nextAuthSession) => {
      if (!active) return;
      if (!nextAuthSession?.user) {
        setSession(null);
      } else {
        void resolveSessionFromUser(nextAuthSession.user);
      }
    });

    return () => {
      active = false;
      authSub.subscription.unsubscribe();
    };
  }, []);

  const refreshPrivate = useCallback(async () => {
    if (!session) return;
    setPrivateLoading(true);
    const res = await fetchAdminPrivateData();
    setInquiries(res.inquiries);
    setAdmins(res.admins);
    setLogs(res.logs);
    setPrivateLoading(false);
  }, [session]);

  useEffect(() => {
    if (session) void refreshPrivate();
  }, [session, refreshPrivate]);

  // Keep inquiries, admins, and logs synced in real time across tabs & server SSE
  useEffect(() => {
    if (!session) return;
    const onCmsUpdate = () => {
      void refreshPrivate();
    };
    window.addEventListener(CMS_LIVE_EVENT, onCmsUpdate);

    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel(CMS_BROADCAST_CHANNEL);
        channel.onmessage = onCmsUpdate;
      }
    } catch {
      // BroadcastChannel unavailable
    }

    let es: EventSource | null = null;
    if (!isSupabaseConfigured()) {
      try {
        if (typeof EventSource !== 'undefined') {
          es = new EventSource('/api/cms/events');
          es.addEventListener('cms-update', onCmsUpdate);
        }
      } catch {
        // EventSource unavailable
      }
    }

    const sbClient = isSupabaseConfigured() ? getSupabaseClient() : null;
    const adminChannel = sbClient
      ? sbClient
          .channel('at_admin_realtime_v1', { config: { broadcast: { self: false } } })
          .on('broadcast', { event: 'cms_changed' }, onCmsUpdate)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'inquiries' }, onCmsUpdate)
          .subscribe()
      : null;

    return () => {
      window.removeEventListener(CMS_LIVE_EVENT, onCmsUpdate);
      channel?.close();
      es?.close();
      if (sbClient && adminChannel) {
        void sbClient.removeChannel(adminChannel);
      }
    };
  }, [session, refreshPrivate]);

  const handleSignOut = async () => {
    const client = getSupabaseClient();
    if (client && session?.mode === 'supabase') {
      await client.auth.signOut();
    }
    setSession(null);
  };

  const handleCopyPortalLink = async () => {
    const portalUrl = `${window.location.origin}/admintiqnia`;
    try {
      await navigator.clipboard.writeText(portalUrl);
      setCopiedPortalUrl(true);
      notify(lang === 'ar' ? `تم نسخ رابط لوحة التحكم المستقل: ${portalUrl}` : `Copied standalone link: ${portalUrl}`);
      window.setTimeout(() => setCopiedPortalUrl(false), 2200);
    } catch {
      notify(portalUrl);
    }
  };

  const handleQuickThemeSwitch = async (nextMode: ThemeMode) => {
    if (!session || switchingTheme) return;
    setSwitchingTheme(true);
    const res = await saveSiteSettings({ ...settings, themeMode: nextMode }, session);
    setSwitchingTheme(false);
    if (!res.ok) {
      notify(res.error || (lang === 'ar' ? 'تعذر تحديث مظهر الموقع.' : 'Failed to update theme.'), true);
      return;
    }
    const label =
      nextMode === 'always-dark'
        ? lang === 'ar'
          ? 'الوضع الليلي الدائم'
          : 'Always Dark Mode'
        : nextMode === 'always-light'
        ? lang === 'ar'
          ? 'الوضع الفاتح الدائم'
          : 'Always Light Mode'
        : lang === 'ar'
        ? 'تلقائي حسب إعدادات هاتف وجهاز الزائر'
        : 'Follow Visitor Device Preference';
    notify(lang === 'ar' ? `تم تطبيق "${label}" على الموقع العام مباشرة.` : `Applied "${label}" to public site.`);
  };

  const handleToggleThemeButtonVisibility = async () => {
    if (!session || switchingTheme) return;
    setSwitchingTheme(true);
    const nextShow = !(settings.showThemeToggle !== false);
    const res = await saveSiteSettings({ ...settings, showThemeToggle: nextShow }, session);
    setSwitchingTheme(false);
    if (!res.ok) {
      notify(res.error || (lang === 'ar' ? 'تعذر تحديث الإعداد.' : 'Failed to update setting.'), true);
      return;
    }
    notify(
      lang === 'ar'
        ? nextShow
          ? 'تم إظهار زر تبديل الوضع للزوار في الموقع العام فوراً.'
          : 'تم إخفاء زر تبديل الوضع عن الزوار في الموقع العام فوراً.'
        : nextShow
        ? 'Visitor theme toggle button is now visible on public site.'
        : 'Visitor theme toggle button is now hidden on public site.'
    );
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#060A13] flex items-center justify-center p-6">
        <div className="space-y-3 w-full max-w-sm">
          <div className="h-6 rounded bg-slate-200 dark:bg-white/10" />
          <div className="h-24 rounded-xl bg-slate-200 dark:bg-white/10" />
        </div>
      </div>
    );
  }

  if (!session) {
    return <AdminLoginPage onAuthenticated={(s) => setSession(s)} />;
  }

  const navLinks: { id: AdminTab; ar: string; en: string; icon: React.ReactNode }[] = [
    { id: 'overview', ar: 'النظرة العامة', en: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'agent', ar: 'الوكيل الذكي AI', en: 'AI Control Agent', icon: <Bot className="h-4 w-4" /> },
    { id: 'analytics', ar: 'التحليلات الفورية', en: 'Analytics', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'theme', ar: 'المظهر والألوان', en: 'Theme & Colors', icon: <Palette className="h-4 w-4" /> },
    { id: 'content', ar: 'إدارة المحتوى', en: 'Content', icon: <FileText className="h-4 w-4" /> },
    { id: 'services', ar: 'الخدمات', en: 'Services', icon: <Briefcase className="h-4 w-4" /> },
    { id: 'projects', ar: 'المشاريع', en: 'Projects', icon: <FolderKanban className="h-4 w-4" /> },
    { id: 'faqs', ar: 'الأسئلة الشائعة', en: 'FAQs', icon: <HelpCircle className="h-4 w-4" /> },
    { id: 'media', ar: 'مكتبة الوسائط', en: 'Media Library', icon: <ImageIcon className="h-4 w-4" /> },
    { id: 'inquiries', ar: 'الاستفسارات', en: 'Inquiries', icon: <Inbox className="h-4 w-4" /> },
    { id: 'seo', ar: 'إدارة SEO', en: 'SEO', icon: <SearchCode className="h-4 w-4" /> },
    { id: 'settings', ar: 'إعدادات الموقع', en: 'Site Settings', icon: <Settings className="h-4 w-4" /> },
    { id: 'logs', ar: 'سجل النشاطات', en: 'Activity Logs', icon: <Activity className="h-4 w-4" /> },
    { id: 'users', ar: 'المديرون', en: 'Admin Users', icon: <Users className="h-4 w-4" /> },
  ];

  const activeNav = navLinks.find((n) => n.id === activeTab) ?? navLinks[0];
  const newInquiriesCount = inquiries.filter((i) => i.status === 'new').length;

  return (
    <div className="admin-portal-root min-h-screen bg-[#F8FAFC] dark:bg-[#060A13] text-[#0F172A] dark:text-[#F8FAFC] flex transition-colors">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/55 lg:hidden"
        />
      )}

      {/* Sidebar (Fixed drawer on mobile, Sticky full-height column on desktop) */}
      <aside
        className={`fixed inset-y-0 start-0 z-40 w-64 bg-[#061322] dark:bg-[#0B1220] border-e border-transparent dark:border-white/[0.08] text-[#CBD5E1] flex flex-col justify-between transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0 ${
          sidebarOpen
            ? 'translate-x-0'
            : lang === 'ar'
            ? 'translate-x-full lg:translate-x-0'
            : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="overflow-y-auto">
          <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 h-16">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={settings.logoUrl}
                alt={settings.companyNameEn}
                className="h-8 w-8 rounded-md object-cover shrink-0"
              />
              <span className="text-sm font-bold text-white truncate">
                {lang === 'ar' ? settings.companyNameAr : settings.companyNameEn}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden text-white p-1"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="p-3 space-y-1">
            {navLinks.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectAdminTab(item.id)}
                  className={`flex w-full items-center justify-between gap-2.5 rounded-lg px-3.5 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#2D8CFF] text-white'
                      : 'text-[#CBD5E1] hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 whitespace-nowrap">
                    {item.icon}
                    <span>{lang === 'ar' ? item.ar : item.en}</span>
                  </span>
                  {item.id === 'inquiries' && newInquiriesCount > 0 && (
                    <span className="font-mono-tabular text-[11px] font-bold">
                      {newInquiriesCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-white/10 p-4 space-y-3">
          <div className="text-xs">
            <p className="font-semibold text-white truncate">{session.fullName}</p>
            <p className="text-[#94A3B8] truncate">
              {session.role} · {session.mode === 'supabase' ? 'Live DB' : 'Preview'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 py-2 text-xs font-medium text-[#CBD5E1] hover:bg-white/5 hover:text-white cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{lang === 'ar' ? 'تسجيل الخروج' : 'Sign Out'}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Top Bar (Stays pinned on mobile & desktop while scrolling) */}
        <header
          className={`sticky top-0 z-30 h-16 border-b border-[#E2E8F0] dark:border-white/[0.08] bg-white/95 dark:bg-[#0B1220]/95 backdrop-blur-md px-4 sm:px-8 flex items-center justify-between gap-3 transition-shadow ${
            scrolledHeader ? 'shadow-[0_6px_24px_rgba(15,23,42,0.08)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.45)]' : ''
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-white/10 bg-[#F8FAFC] dark:bg-[#141D2E] px-2.5 py-1.5 text-xs font-bold text-[#0F172A] dark:text-white hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer shrink-0"
              aria-label={lang === 'ar' ? 'فتح القائمة' : 'Open menu'}
            >
              <Menu className="h-4 w-4" />
              <span>{lang === 'ar' ? 'القائمة' : 'Menu'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              title={lang === 'ar' ? 'العودة لأعلى الصفحة' : 'Scroll to top'}
              className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#94A3B8] truncate hover:text-[#1D72E8] dark:hover:text-[#38BDF8] transition-colors cursor-pointer"
            >
              <span className="hidden sm:inline">{lang === 'ar' ? 'بوابة الإدارة' : 'Admin Portal'}</span>
              <span aria-hidden="true" className="hidden sm:inline">/</span>
              <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                {lang === 'ar' ? activeNav.ar : activeNav.en}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {scrolledHeader && (
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                aria-label={lang === 'ar' ? 'العودة للبداية' : 'Back to top'}
                className="inline-flex items-center gap-1 rounded-lg border border-[#BFDBFE] dark:border-[#38BDF8]/35 bg-[#EFF6FF] dark:bg-[#1D72E8]/20 px-2 py-1.5 text-xs font-bold text-[#1D72E8] dark:text-[#7DD3FC] hover:bg-[#DBEAFE] dark:hover:bg-[#1D72E8]/30 cursor-pointer whitespace-nowrap"
              >
                <ArrowUp className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{lang === 'ar' ? 'للأعلى' : 'Top'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleCopyPortalLink()}
              title={lang === 'ar' ? 'نسخ رابط لوحة التحكم المستقل' : 'Copy standalone admin URL'}
              className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-white/[0.1] bg-[#F8FAFC] dark:bg-[#141D2E] px-2.5 py-1.5 text-xs font-mono-tabular text-[#475569] dark:text-[#CBD5E1] hover:border-[#1D72E8] dark:hover:border-[#38BDF8] cursor-pointer whitespace-nowrap"
            >
              {copiedPortalUrl ? (
                <Check className="h-3.5 w-3.5 text-[#16A34A] dark:text-[#4ADE80]" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>/admintiqnia</span>
            </button>

            <button
              type="button"
              onClick={toggleAdminTheme}
              aria-label={lang === 'ar' ? 'تبديل مظهر لوحة التحكم' : 'Toggle admin theme'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-white/[0.1] bg-white dark:bg-[#141D2E] px-2.5 py-1.5 text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] hover:border-[#0F172A] dark:hover:border-white/25 cursor-pointer whitespace-nowrap"
            >
              {isDarkAdmin ? (
                <Sun className="h-3.5 w-3.5 text-[#38BDF8]" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-[#1D72E8]" />
              )}
              <span className="hidden sm:inline">
                {isDarkAdmin ? (lang === 'ar' ? 'فاتح' : 'Light') : lang === 'ar' ? 'ليلي' : 'Dark'}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-white/[0.1] bg-white dark:bg-[#141D2E] px-2.5 py-1.5 text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] hover:border-[#0F172A] dark:hover:border-white/25 cursor-pointer whitespace-nowrap"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>{lang === 'ar' ? 'EN' : 'AR'}</span>
            </button>

            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#061322] dark:bg-[#1D72E8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0C213A] dark:hover:bg-[#155CC0] whitespace-nowrap"
            >
              <span>{lang === 'ar' ? 'الموقع العام' : 'Public Site'}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </header>

        {/* Live Supabase Auth Connected Strip */}
        <div className="border-b border-emerald-200 dark:border-emerald-500/20 bg-emerald-50/70 dark:bg-emerald-500/10 px-4 sm:px-8 py-2 text-xs text-emerald-900 dark:text-emerald-200 flex flex-wrap items-center justify-between gap-2">
          <span>
            {lang === 'ar'
              ? `متصل بقاعدة بيانات Supabase الحقيقية · مسجّل بحساب: ${session.email}`
              : `Connected to live Supabase database · Signed in as: ${session.email}`}
          </span>
          <button
            type="button"
            onClick={() => setActiveTab('theme')}
            className="font-bold underline hover:opacity-80 cursor-pointer"
          >
            {lang === 'ar' ? 'فتح استوديو الألوان والذكاء الاصطناعي' : 'Open Visual Theme & AI Studio'}
          </button>
        </div>

        {/* Toast Notification */}
        {toast && (
          <div
            role="status"
            className={`fixed bottom-5 end-5 z-50 rounded-xl border px-4 py-3 text-xs font-semibold shadow-lg ${
              toast.isError
                ? 'border-red-200 dark:border-red-500/40 bg-red-50 dark:bg-[#2A1215] text-red-900 dark:text-red-200'
                : 'border-emerald-200 dark:border-emerald-500/40 bg-emerald-50 dark:bg-[#0E241C] text-emerald-900 dark:text-emerald-200'
            }`}
          >
            {toast.msg}
          </div>
        )}

        <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto">
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <AdminAnalyticsPanel
                mode="summary"
                lang={lang}
                services={services}
                projects={projects}
                faqs={faqs}
                media={media}
                inquiries={inquiries}
                onOpenInquiries={() => setActiveTab('inquiries')}
                onOpenAnalytics={() => setActiveTab('analytics')}
              />

              {/* Public Site Startup Theme Control Card */}
              <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {lang === 'ar'
                        ? 'التحكم السريع بمظهر الموقع العام للزوار (فاتح / ليلي / تلقائي)'
                        : 'Public Site Appearance Mode'}
                    </h2>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {lang === 'ar'
                        ? 'يحدد مظهر الموقع العام فقط — بينما يبقى مظهر لوحة التحكم مستقلاً عبر الزر في الأعلى.'
                        : 'Controls how the public website opens for visitors independently of your Admin UI theme.'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {(
                    [
                      {
                        id: 'always-light' as ThemeMode,
                        icon: <Sun className="h-4 w-4" />,
                        titleAr: 'دائم بالوضع الفاتح',
                        titleEn: 'Always Light Mode',
                        descAr: 'يفتح الموقع العام دائماً بالتصميم الفاتح.',
                        descEn: 'Always opens in crisp executive light theme.',
                      },
                      {
                        id: 'always-dark' as ThemeMode,
                        icon: <Moon className="h-4 w-4" />,
                        titleAr: 'دائم بالوضع الليلي',
                        titleEn: 'Always Dark Mode',
                        descAr: 'يفتح الموقع العام دائماً بالوضع الليلي.',
                        descEn: 'Always opens in executive midnight dark theme.',
                      },
                      {
                        id: 'system' as ThemeMode,
                        icon: <Monitor className="h-4 w-4" />,
                        titleAr: 'حسب إعدادات جهاز الزائر',
                        titleEn: 'Follow Device Theme',
                        descAr: 'يتطابق مع وضع هاتف أو جهاز المستخدم.',
                        descEn: 'Adapts to visitor phone/OS setting.',
                      },
                    ]
                  ).map((opt) => {
                    const active = themeMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={switchingTheme}
                        onClick={() => void handleQuickThemeSwitch(opt.id)}
                        className={`flex items-start gap-3 rounded-xl border p-4 text-start transition-all cursor-pointer ${
                          active
                            ? 'border-[#1D72E8] dark:border-[#38BDF8] bg-[#EFF6FF] dark:bg-[#1D72E8]/15 ring-2 ring-[#1D72E8]/20'
                            : 'border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#141D2E] hover:border-[#94A3B8] dark:hover:border-white/20 hover:bg-white dark:hover:bg-[#182338]'
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                            active
                              ? 'bg-[#1D72E8] text-white'
                              : 'bg-white dark:bg-[#0B1220] text-[#475569] dark:text-[#94A3B8] border border-[#E2E8F0] dark:border-white/10'
                          }`}
                        >
                          {opt.icon}
                        </span>
                        <div className="min-w-0">
                          <p
                            className={`text-xs font-bold ${
                              active
                                ? 'text-[#0E4399] dark:text-[#7DD3FC]'
                                : 'text-[#0F172A] dark:text-[#F8FAFC]'
                            }`}
                          >
                            {lang === 'ar' ? opt.titleAr : opt.titleEn}
                          </p>
                          <p className="mt-1 text-[11px] leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
                            {lang === 'ar' ? opt.descAr : opt.descEn}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#141D2E] px-4 py-3">
                  <div>
                    <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {lang === 'ar'
                        ? 'إظهار زر تبديل الوضع للزوار في الموقع العام'
                        : 'Show Light/Dark Toggle Button on Public Site'}
                    </p>
                    <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                      {lang === 'ar'
                        ? 'عند إيقاف هذا الخيار يختفي الزر عن الزوار فوراً ويُلتزم بالمظهر المختار أعلاه.'
                        : 'When disabled, visitors see only the startup theme chosen above.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.showThemeToggle !== false}
                    disabled={switchingTheme}
                    onClick={() => void handleToggleThemeButtonVisibility()}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                      settings.showThemeToggle !== false
                        ? 'bg-[#1D72E8]'
                        : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-4.5 w-4.5 rounded-full bg-white shadow transition-transform ${
                        settings.showThemeToggle !== false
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

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {lang === 'ar' ? 'آخر الاستفسارات' : 'Recent Inquiries'}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('inquiries')}
                      className="text-xs font-semibold text-[#2D8CFF] dark:text-[#38BDF8] cursor-pointer"
                    >
                      {lang === 'ar' ? 'عرض الكل' : 'View All'}
                    </button>
                  </div>
                  {privateLoading ? (
                    <div className="h-24 rounded-lg bg-slate-100 dark:bg-white/5" />
                  ) : inquiries.length === 0 ? (
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {lang === 'ar' ? 'لا توجد استفسارات واردة بعد.' : 'No inquiries received yet.'}
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#E2E8F0] dark:divide-white/[0.08] text-xs">
                      {inquiries.slice(0, 4).map((inq) => (
                        <li key={inq.id} className="py-2.5 flex items-center justify-between gap-2">
                          <div>
                            <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                              {inq.name}
                            </p>
                            <p className="text-[#64748B] dark:text-[#94A3B8]">{inq.email}</p>
                          </div>
                          <span className="font-mono-tabular text-[#475569] dark:text-[#CBD5E1]">
                            {inq.status}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {lang === 'ar' ? 'آخر التعديلات' : 'Recent Activity'}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('logs')}
                      className="text-xs font-semibold text-[#2D8CFF] dark:text-[#38BDF8] cursor-pointer"
                    >
                      {lang === 'ar' ? 'السجل الكامل' : 'Full Log'}
                    </button>
                  </div>
                  {logs.length === 0 ? (
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {lang === 'ar' ? 'لا توجد تعديلات مسجلة بعد.' : 'No edits logged yet.'}
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#E2E8F0] dark:divide-white/[0.08] text-xs">
                      {logs.slice(0, 4).map((l) => (
                        <li key={l.id} className="py-2.5 flex items-center justify-between gap-2">
                          <span className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                            {l.details}
                          </span>
                          <span className="font-mono-tabular text-[#64748B] dark:text-[#94A3B8]">
                            {l.action}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'analytics' && (
            <AdminAnalyticsPanel
              mode="full"
              lang={lang}
              services={services}
              projects={projects}
              faqs={faqs}
              media={media}
              inquiries={inquiries}
              onOpenInquiries={() => setActiveTab('inquiries')}
            />
          )}

          {activeTab === 'agent' && (
            <AdminAiAgent actor={session} notify={notify} refreshPrivate={refreshPrivate} />
          )}

          {activeTab === 'theme' && (
            <AdminThemeStudio actor={session} notify={notify} refreshPrivate={refreshPrivate} />
          )}

          {activeTab === 'content' && (
            <ContentModule actor={session} notify={notify} refreshPrivate={refreshPrivate} />
          )}
          {activeTab === 'services' && (
            <ServicesModule actor={session} notify={notify} refreshPrivate={refreshPrivate} />
          )}
          {activeTab === 'projects' && (
            <ProjectsModule actor={session} notify={notify} refreshPrivate={refreshPrivate} />
          )}
          {activeTab === 'faqs' && (
            <FaqModule actor={session} notify={notify} refreshPrivate={refreshPrivate} />
          )}
          {activeTab === 'media' && (
            <MediaModule actor={session} notify={notify} refreshPrivate={refreshPrivate} />
          )}
          {activeTab === 'inquiries' && (
            <InquiriesModule
              actor={session}
              notify={notify}
              refreshPrivate={refreshPrivate}
              inquiries={inquiries}
            />
          )}
          {activeTab === 'seo' && (
            <SeoModule actor={session} notify={notify} refreshPrivate={refreshPrivate} />
          )}
          {activeTab === 'settings' && (
            <SettingsModule actor={session} notify={notify} refreshPrivate={refreshPrivate} />
          )}
          {activeTab === 'logs' && <ActivityLogsModule logs={logs} />}
          {activeTab === 'users' && (
            <AdminUsersModule
              actor={session}
              notify={notify}
              refreshPrivate={refreshPrivate}
              admins={admins}
            />
          )}
        </main>
      </div>
    </div>
  );
};

export default AdminDashboardPage;

