import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Download,
  Eye,
  Filter,
  Inbox,
  Laptop,
  MousePointerClick,
  Pause,
  Play,
  Radio,
  RefreshCw,
  Smartphone,
  Tablet,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../../context/AppContext';
import {
  ANALYTICS_BROADCAST_CHANNEL,
  ANALYTICS_REALTIME_CHANNEL,
  fetchAnalyticsSummary,
} from '../../lib/analyticsClient';
import { getSupabaseClient, isSupabaseConfigured } from '../../lib/supabaseClient';
import type {
  AnalyticsEvent,
  AnalyticsEventType,
  AnalyticsFunnelStage,
  AnalyticsSummary,
  AnalyticsTimeRange,
  FaqItem,
  InquiryItem,
  Language,
  MediaAsset,
  ProjectItem,
  ServiceItem,
} from '../../types/cms';

interface AdminAnalyticsPanelProps {
  mode?: 'summary' | 'full';
  lang: Language;
  services: ServiceItem[];
  projects: ProjectItem[];
  faqs: FaqItem[];
  media: MediaAsset[];
  inquiries: InquiryItem[];
  onOpenInquiries: () => void;
  onOpenAnalytics?: () => void;
}

type EventFeedFilter = 'all' | 'visits' | 'catalog' | 'conversions';
type BarChartView = 'pages' | 'services' | 'requests' | 'events';

const INQUIRY_STATUS_META: Record<
  InquiryItem['status'],
  { color: string; ar: string; en: string }
> = {
  new: { color: '#2563EB', ar: 'جديد', en: 'New' },
  in_review: { color: '#D97706', ar: 'قيد المراجعة', en: 'In Review' },
  resolved: { color: '#16A34A', ar: 'مكتمل', en: 'Resolved' },
  archived: { color: '#64748B', ar: 'مؤرشف', en: 'Archived' },
};

const EVENT_TYPE_META: Record<
  AnalyticsEventType,
  { color: string; badgeClass: string; ar: string; en: string }
> = {
  page_view: {
    color: '#1D72E8',
    badgeClass:
      'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE] dark:bg-[#1D72E8]/15 dark:text-[#7DD3FC] dark:border-[#1D72E8]/35',
    ar: 'زيارة صفحة',
    en: 'Page View',
  },
  service_view: {
    color: '#0EA5E9',
    badgeClass:
      'bg-[#F0F9FF] text-[#0369A1] border-[#BAE6FD] dark:bg-[#0EA5E9]/15 dark:text-[#38BDF8] dark:border-[#0EA5E9]/35',
    ar: 'عرض خدمة',
    en: 'Service View',
  },
  project_view: {
    color: '#6366F1',
    badgeClass:
      'bg-[#EEF2FF] text-[#4338CA] border-[#C7D2FE] dark:bg-[#6366F1]/15 dark:text-[#A5B4FC] dark:border-[#6366F1]/35',
    ar: 'عرض مشروع',
    en: 'Project View',
  },
  whatsapp_click: {
    color: '#16A34A',
    badgeClass:
      'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0] dark:bg-[#16A34A]/15 dark:text-[#4ADE80] dark:border-[#16A34A]/35',
    ar: 'نقر واتساب',
    en: 'WhatsApp Click',
  },
  advisor_open: {
    color: '#7C3AED',
    badgeClass:
      'bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE] dark:bg-[#7C3AED]/15 dark:text-[#C4B5FD] dark:border-[#7C3AED]/35',
    ar: 'فتح المستشار الذكي',
    en: 'AI Advisor Open',
  },
  inquiry_submit: {
    color: '#059669',
    badgeClass:
      'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0] dark:bg-[#059669]/15 dark:text-[#34D399] dark:border-[#059669]/35',
    ar: 'إرسال طلب خدمة',
    en: 'Request Sent',
  },
  cta_click: {
    color: '#D97706',
    badgeClass:
      'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A] dark:bg-[#D97706]/15 dark:text-[#FBBF24] dark:border-[#D97706]/35',
    ar: 'تفاعل زر',
    en: 'CTA Click',
  },
};

const FUNNEL_STAGE_META: Record<
  AnalyticsFunnelStage['key'],
  { color: string; ar: string; en: string; descAr: string; descEn: string }
> = {
  visitors: {
    color: '#1D72E8',
    ar: 'إجمالي الزوار (الجلسات)',
    en: 'Total Unique Visitors',
    descAr: 'زوار الموقع العام الفريدون',
    descEn: 'Unique public sessions',
  },
  explorers: {
    color: '#0EA5E9',
    ar: 'استكشاف الخدمات والمشاريع',
    en: 'Explored Services & Projects',
    descAr: 'جلسات تصفحت الخدمات أو الأعمال',
    descEn: 'Viewed service or project pages',
  },
  highIntent: {
    color: '#7C3AED',
    ar: 'تفاعلات عالية النية',
    en: 'High-Intent Engagement',
    descAr: 'واتساب أو المستشار الذكي أو CTA',
    descEn: 'WhatsApp, AI Advisor, or CTA',
  },
  requests: {
    color: '#16A34A',
    ar: 'طلبات خدمة مُرسلة',
    en: 'Service Requests Submitted',
    descAr: 'تحويلات مكتملة عبر نموذج الطلب',
    descEn: 'Completed inquiry submissions',
  },
};

function escapeCsvCell(value: string | number): string {
  const raw = String(value ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(formulaSafe)) {
    return `"${formulaSafe.replace(/"/g, '""')}"`;
  }
  return formulaSafe;
}

function formatClockTime(iso: string, lang: Language): string {
  try {
    return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-YE' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso.slice(11, 19);
  }
}

export const AdminAnalyticsPanel: React.FC<AdminAnalyticsPanelProps> = ({
  mode = 'full',
  lang,
  services,
  projects,
  faqs,
  media,
  inquiries,
  onOpenInquiries,
  onOpenAnalytics,
}) => {
  const { isDark } = useApp();
  const isRtl = lang === 'ar';
  const isSummary = mode === 'summary';

  const [range, setRange] = useState<AnalyticsTimeRange>('24h');
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [livePaused, setLivePaused] = useState<boolean>(false);
  const [streamState, setStreamState] = useState<'connected' | 'reconnecting' | 'paused'>('reconnecting');
  const [feedFilter, setFeedFilter] = useState<EventFeedFilter>('all');
  const [barView, setBarView] = useState<BarChartView>('services');
  const [seriesVisibility, setSeriesVisibility] = useState({
    pageViews: true,
    serviceViews: true,
    engagements: true,
  });

  const rangeRef = useRef<AnalyticsTimeRange>(range);
  rangeRef.current = range;
  const pausedRef = useRef<boolean>(livePaused);
  pausedRef.current = livePaused;
  const debounceFetchRef = useRef<number | null>(null);

  const loadSummary = useCallback(
    async (targetRange: AnalyticsTimeRange, silent = false) => {
      if (!silent) setLoading(true);
      else setRefreshing(true);

      const res = await fetchAnalyticsSummary(targetRange);
      if (res.ok && res.summary) {
        setSummary(res.summary);
        setError(null);
        if (!pausedRef.current && isSupabaseConfigured()) {
          setStreamState('connected');
        }
      } else {
        setError(res.error || (isRtl ? 'تعذر تحميل التحليلات الحية.' : 'Unable to load live analytics.'));
      }

      setLoading(false);
      setRefreshing(false);
    },
    [isRtl]
  );

  useEffect(() => {
    void loadSummary(range, summary !== null);
  }, [range]);

  const scheduleLiveRefresh = useCallback(() => {
    if (pausedRef.current) return;
    if (debounceFetchRef.current !== null) return;
    debounceFetchRef.current = window.setTimeout(() => {
      debounceFetchRef.current = null;
      void loadSummary(rangeRef.current, true);
    }, 350);
  }, [loadSummary]);

  // Real-time sync: Supabase Realtime on Vercel/Production, SSE in local Express mode, plus BroadcastChannel + periodic refresh
  useEffect(() => {
    if (livePaused) {
      setStreamState('paused');
      return;
    }

    const usingSupabase = isSupabaseConfigured();
    setStreamState(usingSupabase ? 'connected' : 'reconnecting');

    let es: EventSource | null = null;
    if (!usingSupabase) {
      try {
        if (typeof EventSource !== 'undefined') {
          es = new EventSource('/api/analytics/stream');
          es.addEventListener('connected', () => {
            setStreamState('connected');
          });
          es.addEventListener('analytics-update', () => {
            setStreamState('connected');
            scheduleLiveRefresh();
          });
          es.onerror = () => {
            setStreamState('reconnecting');
          };
        }
      } catch {
        setStreamState('reconnecting');
      }
    }

    const sbClient = usingSupabase ? getSupabaseClient() : null;
    const sbChannel = sbClient
      ? sbClient
          .channel(ANALYTICS_REALTIME_CHANNEL)
          .on(
            'postgres_changes',
            { event: 'INSERT', schema: 'public', table: 'activity_logs' },
            () => {
              setStreamState('connected');
              scheduleLiveRefresh();
            }
          )
          .subscribe((status) => {
            if (status === 'SUBSCRIBED') {
              setStreamState('connected');
            }
          })
      : null;

    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel(ANALYTICS_BROADCAST_CHANNEL);
        channel.onmessage = () => {
          scheduleLiveRefresh();
        };
      }
    } catch {
      // BroadcastChannel unavailable
    }

    const periodicTimer = window.setInterval(() => {
      if (!pausedRef.current && document.visibilityState === 'visible') {
        void loadSummary(rangeRef.current, true);
      }
    }, 15000);

    return () => {
      es?.close();
      channel?.close();
      if (sbClient && sbChannel) {
        void sbClient.removeChannel(sbChannel);
      }
      window.clearInterval(periodicTimer);
      if (debounceFetchRef.current !== null) {
        window.clearTimeout(debounceFetchRef.current);
        debounceFetchRef.current = null;
      }
    };
  }, [livePaused, loadSummary, scheduleLiveRefresh]);

  const serviceTitleBySlug = useMemo(() => {
    const map = new Map<string, string>();
    for (const svc of services) {
      map.set(svc.slug, isRtl ? svc.titleAr : svc.titleEn);
    }
    return map;
  }, [services, isRtl]);

  const formatRouteLabel = useCallback(
    (path: string): string => {
      if (path === '/' || path === '') return isRtl ? 'الرئيسية (/)' : 'Home (/)';
      if (path === '/services') return isRtl ? 'الخدمات (/services)' : 'Services (/services)';
      if (path === '/projects') return isRtl ? 'المشاريع (/projects)' : 'Projects (/projects)';
      if (path === '/contact') return isRtl ? 'اتصل بنا (/contact)' : 'Contact (/contact)';
      if (path.startsWith('/services/')) {
        const slug = decodeURIComponent(path.replace('/services/', ''));
        return serviceTitleBySlug.get(slug) || slug;
      }
      if (path.startsWith('/projects/')) {
        const slug = decodeURIComponent(path.replace('/projects/', ''));
        const proj = projects.find((p) => p.slug === slug);
        return proj ? (isRtl ? proj.titleAr : proj.titleEn) : slug;
      }
      return path;
    },
    [isRtl, serviceTitleBySlug, projects]
  );

  // Inquiry pipeline breakdown derived directly from live CMS inquiries
  const inquiryPipeline = useMemo(() => {
    const counts: Record<InquiryItem['status'], number> = {
      new: 0,
      in_review: 0,
      resolved: 0,
      archived: 0,
    };
    for (const item of inquiries) {
      if (item.status in counts) {
        counts[item.status] += 1;
      }
    }
    const total = inquiries.length;
    return (['new', 'in_review', 'resolved', 'archived'] as InquiryItem['status'][]).map((status) => ({
      status,
      name: isRtl ? INQUIRY_STATUS_META[status].ar : INQUIRY_STATUS_META[status].en,
      value: counts[status],
      pct: total > 0 ? Math.round((counts[status] / total) * 100) : 0,
      color: INQUIRY_STATUS_META[status].color,
    }));
  }, [inquiries, isRtl]);

  const nonZeroPipeline = useMemo(
    () => inquiryPipeline.filter((d) => d.value > 0),
    [inquiryPipeline]
  );

  // Service requests attributed by serviceSlug from real CMS inquiries
  const serviceInquiryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const inq of inquiries) {
      const slug = (inq.serviceSlug || 'direct-contact').trim();
      map.set(slug, (map.get(slug) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([slug, count]) => ({
        name:
          slug === 'direct-contact'
            ? isRtl
              ? 'تواصل مباشر'
              : 'Direct Contact'
            : serviceTitleBySlug.get(slug) || slug,
        value: count,
        fill: '#16A34A',
      }));
  }, [inquiries, isRtl, serviceTitleBySlug]);

  // Bar chart dataset depending on active sub-view
  const barChartData = useMemo(() => {
    if (barView === 'requests') {
      return serviceInquiryCounts;
    }
    if (!summary) return [];
    if (barView === 'pages') {
      return summary.topPages.slice(0, 6).map((item) => ({
        name: formatRouteLabel(item.path),
        value: item.views,
        fill: '#1D72E8',
      }));
    }
    if (barView === 'services') {
      return summary.topServices.slice(0, 6).map((item) => ({
        name: serviceTitleBySlug.get(item.slug) || item.slug,
        value: item.views,
        fill: '#0EA5E9',
      }));
    }
    return summary.eventMix
      .filter((e) => e.count > 0)
      .sort((a, b) => b.count - a.count)
      .map((item) => ({
        name: isRtl ? EVENT_TYPE_META[item.type].ar : EVENT_TYPE_META[item.type].en,
        value: item.count,
        fill: EVENT_TYPE_META[item.type].color,
      }));
  }, [summary, barView, serviceInquiryCounts, formatRouteLabel, serviceTitleBySlug, isRtl]);

  const funnelStages = useMemo<AnalyticsFunnelStage[]>(() => {
    if (summary?.funnel && summary.funnel.length === 4) {
      return summary.funnel;
    }
    return [
      { key: 'visitors', sessions: 0, conversionFromPrevPct: 0, conversionFromTopPct: 0 },
      { key: 'explorers', sessions: 0, conversionFromPrevPct: 0, conversionFromTopPct: 0 },
      { key: 'highIntent', sessions: 0, conversionFromPrevPct: 0, conversionFromTopPct: 0 },
      { key: 'requests', sessions: 0, conversionFromPrevPct: 0, conversionFromTopPct: 0 },
    ];
  }, [summary]);

  const filteredEvents = useMemo(() => {
    const events = summary?.recentEvents ?? [];
    if (feedFilter === 'all') return events;
    if (feedFilter === 'visits') return events.filter((e) => e.type === 'page_view');
    if (feedFilter === 'catalog') {
      return events.filter((e) => e.type === 'service_view' || e.type === 'project_view');
    }
    return events.filter(
      (e) =>
        e.type === 'whatsapp_click' ||
        e.type === 'advisor_open' ||
        e.type === 'inquiry_submit' ||
        e.type === 'cta_click'
    );
  }, [summary, feedFilter]);

  const hasTimelineActivity = useMemo(
    () =>
      (summary?.timeline ?? []).some(
        (b) => b.pageViews > 0 || b.serviceViews > 0 || b.engagements > 0
      ),
    [summary]
  );

  const handleExportCsv = () => {
    if (!summary) return;
    const rows: (string | number)[][] = [
      ['Bucket', 'Page Views', 'Service & Project Views', 'High-Intent Engagements', 'Unique Sessions'],
      ...summary.timeline.map((b) => [
        b.label,
        b.pageViews,
        b.serviceViews,
        b.engagements,
        b.uniqueSessions,
      ]),
    ];
    const csv = rows.map((r) => r.map(escapeCsvCell).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `analytics-${summary.range}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const renderDeltaBadge = (delta: number | null) => {
    if (delta === null) {
      return (
        <span className="inline-flex items-center rounded-md bg-slate-100 dark:bg-white/[0.06] px-1.5 py-0.5 text-[11px] font-medium font-mono-tabular text-[#64748B] dark:text-[#94A3B8]">
          {isRtl ? 'بث مباشر' : 'Live'}
        </span>
      );
    }
    const positive = delta >= 0;
    return (
      <span
        className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-semibold font-mono-tabular ${
          positive
            ? 'bg-[#F0FDF4] text-[#15803D] dark:bg-[#16A34A]/15 dark:text-[#4ADE80]'
            : 'bg-[#FEF2F2] text-[#B91C1C] dark:bg-[#DC2626]/15 dark:text-[#F87171]'
        }`}
      >
        {positive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
        {positive ? '+' : ''}
        {delta}%
      </span>
    );
  };

  const rangeOptions: { id: AnalyticsTimeRange; ar: string; en: string }[] = [
    { id: '24h', ar: '24 ساعة', en: '24H' },
    { id: '7d', ar: '7 أيام', en: '7D' },
    { id: '30d', ar: '30 يوماً', en: '30D' },
    { id: 'all', ar: 'الكل', en: 'ALL' },
  ];

  const publishedServicesCount = services.filter((s) => s.isPublished).length;
  const publishedProjectsCount = projects.filter((p) => p.isPublished).length;
  const publishedFaqsCount = faqs.filter((f) => f.isPublished).length;
  const newInquiriesCount = inquiries.filter((i) => i.status === 'new').length;

  // Chart theming tokens synced with Admin Light/Dark mode
  const chartGridColor = isDark ? 'rgba(148,163,184,0.12)' : '#EEF2F6';
  const chartAxisTick = isDark ? '#94A3B8' : '#64748B';
  const chartAxisLine = isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0';
  const chartTooltipStyle: React.CSSProperties = {
    borderRadius: '8px',
    border: isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid #E2E8F0',
    backgroundColor: isDark ? '#0E1523' : '#FFFFFF',
    color: isDark ? '#F8FAFC' : '#0F172A',
    fontSize: '12px',
  };

  return (
    <section
      aria-label={isRtl ? 'التحليلات والإحصائيات الفورية' : 'Real-Time Analytics'}
      className="space-y-6"
    >
      {/* Executive Analytics Control Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              {isSummary
                ? isRtl
                  ? 'نظرة عامة على النظام والتفاعل'
                  : 'System Overview & Live Pulse'
                : isRtl
                ? 'مركز التحليلات الفورية ومسار التحويل'
                : 'Real-Time Analytics & Conversion Console'}
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                streamState === 'connected'
                  ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] dark:border-[#16A34A]/35 dark:bg-[#16A34A]/15 dark:text-[#4ADE80]'
                  : streamState === 'paused'
                  ? 'border-[#E2E8F0] bg-slate-100 text-[#475569] dark:border-white/10 dark:bg-white/[0.06] dark:text-[#94A3B8]'
                  : 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309] dark:border-[#D97706]/35 dark:bg-[#D97706]/15 dark:text-[#FBBF24]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  streamState === 'connected'
                    ? 'bg-[#16A34A] dark:bg-[#4ADE80] animate-pulse'
                    : streamState === 'paused'
                    ? 'bg-[#64748B]'
                    : 'bg-[#D97706]'
                }`}
              />
              {streamState === 'connected'
                ? isRtl
                  ? 'البث الحي متصل'
                  : 'Live Stream Active'
                : streamState === 'paused'
                ? isRtl
                  ? 'البث متوقف مؤقتاً'
                  : 'Stream Paused'
                : isRtl
                ? 'جاري الاتصال بالبث...'
                : 'Connecting Stream...'}
            </span>
          </div>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            {isSummary
              ? isRtl
                ? 'ملخص تنفيذي لحظي لأداء الموقع واستفسارات العملاء.'
                : 'Live snapshot of visitor activity and incoming service inquiries.'
              : isRtl
              ? 'مراقبة فورية لتفاعل الزوار، مسار التحويل إلى طلبات خدمة، والطلب على الخدمات.'
              : 'Live monitoring of visitor engagement, visit-to-request funnel, and service demand.'}
            {summary?.generatedAt && (
              <span className="ms-2 font-mono-tabular text-[#94A3B8] dark:text-[#64748B]">
                · {isRtl ? 'آخر تحديث' : 'Updated'} {formatClockTime(summary.generatedAt, lang)}
              </span>
            )}
          </p>
        </div>

        {/* Timeframe + Stream Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {!isSummary && (
            <div
              role="group"
              aria-label={isRtl ? 'نطاق التحليلات الزمني' : 'Analytics Timeframe'}
              className="inline-flex rounded-lg border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-0.5"
            >
              {rangeOptions.map((opt) => {
                const active = range === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setRange(opt.id)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#061322] dark:bg-[#1D72E8] text-white'
                        : 'text-[#475569] dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-[#0F172A] dark:hover:text-white'
                    }`}
                  >
                    {isRtl ? opt.ar : opt.en}
                  </button>
                );
              })}
            </div>
          )}

          {!isSummary && (
            <button
              type="button"
              onClick={() => setLivePaused((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] px-3 py-1.5 text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] hover:border-[#94A3B8] dark:hover:border-white/20 hover:text-[#0F172A] dark:hover:text-white cursor-pointer whitespace-nowrap"
            >
              {livePaused ? (
                <Play className="h-3.5 w-3.5 text-[#16A34A] dark:text-[#4ADE80]" />
              ) : (
                <Pause className="h-3.5 w-3.5 text-[#64748B] dark:text-[#94A3B8]" />
              )}
              <span>{livePaused ? (isRtl ? 'استئناف' : 'Resume') : isRtl ? 'إيقاف مؤقت' : 'Pause'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => void loadSummary(range, true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] px-3 py-1.5 text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] hover:border-[#94A3B8] dark:hover:border-white/20 hover:text-[#0F172A] dark:hover:text-white disabled:opacity-60 cursor-pointer whitespace-nowrap"
            aria-label={isRtl ? 'تحديث التحليلات' : 'Refresh analytics'}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-[#1D72E8] dark:text-[#38BDF8]' : ''}`}
            />
            <span className="hidden sm:inline">{isRtl ? 'تحديث' : 'Refresh'}</span>
          </button>

          {!isSummary && (
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={!summary}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] px-3 py-1.5 text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] hover:border-[#94A3B8] dark:hover:border-white/20 hover:text-[#0F172A] dark:hover:text-white disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{isRtl ? 'تصدير CSV' : 'Export CSV'}</span>
            </button>
          )}

          {isSummary && onOpenAnalytics && (
            <button
              type="button"
              onClick={onOpenAnalytics}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D72E8] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#155CC0] transition-colors cursor-pointer whitespace-nowrap"
            >
              <BarChart3 className="h-3.5 w-3.5" />
              <span>{isRtl ? 'فتح التحليلات المتقدمة' : 'Open Full Analytics'}</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 px-4 py-3 text-xs font-medium text-amber-900 dark:text-amber-200 flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadSummary(range, false)}
            className="font-bold underline cursor-pointer"
          >
            {isRtl ? 'إعادة المحاولة' : 'Retry'}
          </button>
        </div>
      )}

      {/* Primary KPI Stat Strip (4 Executive Metric Cards) */}
      {loading && !summary ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-32 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-5 animate-pulse space-y-3"
            >
              <div className="h-3.5 w-24 rounded bg-slate-200 dark:bg-white/10" />
              <div className="h-7 w-20 rounded bg-slate-200 dark:bg-white/10" />
              <div className="h-3 w-32 rounded bg-slate-100 dark:bg-white/5" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {/* Active Visitors Now */}
          <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                {isRtl ? 'الزوار النشطون الآن' : 'Active Visitors Now'}
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F0FDF4] dark:bg-[#16A34A]/15 text-[#16A34A] dark:text-[#4ADE80]">
                <Radio
                  className={`h-4 w-4 ${(summary?.activeVisitorsNow ?? 0) > 0 ? 'animate-pulse' : ''}`}
                />
              </span>
            </div>
            <div className="flex items-baseline gap-2.5">
              <span className="text-2xl font-bold font-mono-tabular text-[#0F172A] dark:text-[#F8FAFC]">
                {summary?.activeVisitorsNow ?? 0}
              </span>
              <span className="text-[11px] font-medium text-[#15803D] dark:text-[#4ADE80]">
                {isRtl ? 'خلال آخر دقيقتين' : '2-min live window'}
              </span>
            </div>
            <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
              {summary && summary.activeRoutes.length > 0
                ? `${isRtl ? 'أكثر مسار نشط:' : 'Top live route:'} ${formatRouteLabel(summary.activeRoutes[0].path)}`
                : isRtl
                ? 'بانتظار جلسات نشطة على الموقع العام'
                : 'Monitoring active public sessions'}
            </p>
          </div>

          {/* Page Views */}
          <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                {isRtl ? 'إجمالي المشاهدات' : 'Total Page Views'}
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] dark:bg-[#1D72E8]/15 text-[#1D72E8] dark:text-[#38BDF8]">
                <Eye className="h-4 w-4" />
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl font-bold font-mono-tabular text-[#0F172A] dark:text-[#F8FAFC]">
                {(summary?.totals.pageViews ?? 0).toLocaleString()}
              </span>
              {renderDeltaBadge(summary?.deltas.pageViewsPct ?? null)}
            </div>
            <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] font-mono-tabular">
              {isRtl
                ? `${summary?.totals.uniqueSessions ?? 0} جلسة فريدة · ${summary?.totals.serviceViews ?? 0} عرض خدمة`
                : `${summary?.totals.uniqueSessions ?? 0} unique sessions · ${summary?.totals.serviceViews ?? 0} service views`}
            </p>
          </div>

          {/* High-Intent Engagements */}
          <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                {isRtl ? 'تفاعلات العملاء المباشرة' : 'High-Intent Engagements'}
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F5F3FF] dark:bg-[#7C3AED]/15 text-[#7C3AED] dark:text-[#C4B5FD]">
                <MousePointerClick className="h-4 w-4" />
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl font-bold font-mono-tabular text-[#0F172A] dark:text-[#F8FAFC]">
                {(summary?.totals.highIntentActions ?? 0).toLocaleString()}
              </span>
              {renderDeltaBadge(summary?.deltas.highIntentPct ?? null)}
            </div>
            <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] font-mono-tabular">
              {isRtl
                ? `${summary?.totals.whatsappClicks ?? 0} واتساب · ${summary?.totals.advisorOpens ?? 0} مستشار AI · ${summary?.totals.inquirySubmits ?? 0} طلب`
                : `${summary?.totals.whatsappClicks ?? 0} WhatsApp · ${summary?.totals.advisorOpens ?? 0} AI Advisor · ${summary?.totals.inquirySubmits ?? 0} leads`}
            </p>
          </div>

          {/* Conversion Rate & Live Inquiries */}
          <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-5 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                {isRtl ? 'معدل التفاعل والاستفسارات' : 'Engagement Rate & Leads'}
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F0F9FF] dark:bg-[#0EA5E9]/15 text-[#0284C7] dark:text-[#38BDF8]">
                <TrendingUp className="h-4 w-4" />
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl font-bold font-mono-tabular text-[#0F172A] dark:text-[#F8FAFC]">
                {(summary?.totals.conversionRatePct ?? 0).toFixed(1)}%
              </span>
              <button
                type="button"
                onClick={onOpenInquiries}
                className="inline-flex items-center gap-1 rounded-md bg-[#EFF6FF] dark:bg-[#1D72E8]/20 px-2 py-0.5 text-[11px] font-semibold font-mono-tabular text-[#1D72E8] dark:text-[#7DD3FC] hover:bg-[#DBEAFE] dark:hover:bg-[#1D72E8]/30 cursor-pointer whitespace-nowrap"
              >
                <Inbox className="h-3 w-3" />
                {newInquiriesCount} {isRtl ? 'جديد' : 'new'}
              </button>
            </div>
            <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] font-mono-tabular">
              {isRtl
                ? `إجمالي طلبات الخدمة المسجلة: ${inquiries.length}`
                : `Total recorded service requests: ${inquiries.length}`}
            </p>
          </div>
        </div>
      )}

      {/* SUMMARY MODE: Compact Velocity Chart + Funnel Preview */}
      {isSummary && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {isRtl ? 'ملخص حركة الزيارات (آخر 24 ساعة)' : '24-Hour Traffic & Engagement Snapshot'}
                </h2>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                  {isRtl
                    ? 'نظرة سريعة على المشاهدات والتفاعلات'
                    : 'Quick pulse of live page views and engagements'}
                </p>
              </div>
              {onOpenAnalytics && (
                <button
                  type="button"
                  onClick={onOpenAnalytics}
                  className="text-xs font-semibold text-[#1D72E8] dark:text-[#38BDF8] hover:underline cursor-pointer whitespace-nowrap"
                >
                  {isRtl ? 'التفاصيل الكاملة' : 'Full Breakdown'}
                </button>
              )}
            </div>

            <div className="h-[200px] w-full" dir="ltr">
              {!summary || !hasTimelineActivity ? (
                <div className="flex h-full flex-col items-center justify-center rounded-lg border border-dashed border-[#CBD5E1] dark:border-white/15 bg-[#F8FAFC] dark:bg-[#141D2E]/60 px-6 text-center space-y-1.5">
                  <Activity className="h-5 w-5 text-[#94A3B8]" />
                  <p className="text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">
                    {isRtl
                      ? 'بانتظار تسجيل زيارات جديدة على الموقع العام'
                      : 'Waiting for live visitor activity on public pages'}
                  </p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={summary.timeline}
                    margin={{ top: 6, right: 6, left: -20, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="atSummaryViews" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#1D72E8" stopOpacity={0.26} />
                        <stop offset="95%" stopColor="#1D72E8" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chartGridColor} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: chartAxisTick }}
                      tickLine={false}
                      axisLine={{ stroke: chartAxisLine }}
                      minTickGap={22}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: chartAxisTick }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip contentStyle={chartTooltipStyle} />
                    <Area
                      type="monotone"
                      dataKey="pageViews"
                      name={isRtl ? 'المشاهدات' : 'Views'}
                      stroke="#1D72E8"
                      strokeWidth={2}
                      fill="url(#atSummaryViews)"
                    />
                    <Area
                      type="monotone"
                      dataKey="engagements"
                      name={isRtl ? 'التفاعلات' : 'Engagements'}
                      stroke="#16A34A"
                      strokeWidth={2}
                      fill="none"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {isRtl ? 'مسار التحويل إلى طلب خدمة' : 'Visit-to-Request Funnel'}
                </h2>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                  {isRtl ? 'تحويل الزوار عبر المراحل الأربع' : '4-stage conversion efficiency'}
                </p>
              </div>
              {onOpenAnalytics && (
                <button
                  type="button"
                  onClick={onOpenAnalytics}
                  className="text-xs font-semibold text-[#1D72E8] dark:text-[#38BDF8] hover:underline cursor-pointer whitespace-nowrap"
                >
                  {isRtl ? 'عرض القمع' : 'Explore Funnel'}
                </button>
              )}
            </div>

            <div className="space-y-3">
              {funnelStages.map((stage) => {
                const meta = FUNNEL_STAGE_META[stage.key];
                const barWidth = stage.sessions > 0 ? Math.max(stage.conversionFromTopPct, 8) : 0;
                return (
                  <div key={stage.key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-medium text-[#334155] dark:text-[#CBD5E1] truncate">
                        {isRtl ? meta.ar : meta.en}
                      </span>
                      <span className="font-mono-tabular font-semibold text-[#0F172A] dark:text-[#F8FAFC] shrink-0">
                        {stage.sessions}{' '}
                        <span className="font-normal text-[#94A3B8]">
                          ({stage.conversionFromTopPct}%)
                        </span>
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9] dark:bg-white/[0.06]">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${barWidth}%`, backgroundColor: meta.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* FULL ANALYTICS MODE */}
      {!isSummary && (
        <>
          {/* Visit-to-Request Conversion Funnel + Service Request Velocity */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Dedicated Visit-to-Request Conversion Funnel */}
            <div className="lg:col-span-5 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-5 sm:p-6 flex flex-col justify-between gap-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {isRtl ? 'قمع التحويل: من الزيارة إلى طلب الخدمة' : 'Visit-to-Request Conversion Funnel'}
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                    {isRtl
                      ? 'تتبع احتفاظ الجلسات الفريدة عبر كل مرحلة حتى إرسال الطلب'
                      : 'Unique session progression from initial visit to submitted service request'}
                  </p>
                </div>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] dark:bg-[#1D72E8]/15 text-[#1D72E8] dark:text-[#38BDF8]">
                  <Filter className="h-4 w-4" />
                </span>
              </div>

              {funnelStages[0].sessions === 0 ? (
                <div className="flex min-h-[220px] flex-col items-center justify-center rounded-lg border border-dashed border-[#CBD5E1] dark:border-white/15 bg-[#F8FAFC] dark:bg-[#141D2E]/60 px-6 text-center space-y-2">
                  <Filter className="h-6 w-6 text-[#94A3B8]" />
                  <p className="text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">
                    {isRtl
                      ? 'لا توجد جلسات مكتملة لبناء مسار التحويل في هذه الفترة'
                      : 'No visitor sessions recorded for funnel analysis in this range'}
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    {isRtl
                      ? 'تُحسب نسب التحويل تلقائياً بمجرد تصفح الزوار للخدمات والتواصل.'
                      : 'Conversion steps compute automatically as visitors explore services and reach out.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {funnelStages.map((stage, idx) => {
                    const meta = FUNNEL_STAGE_META[stage.key];
                    const barWidth =
                      stage.sessions > 0 ? Math.max(stage.conversionFromTopPct, 10) : 4;
                    return (
                      <div key={stage.key} className="space-y-1.5">
                        <div className="flex items-baseline justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                              {`${idx + 1}. ${isRtl ? meta.ar : meta.en}`}
                            </p>
                            <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
                              {isRtl ? meta.descAr : meta.descEn}
                            </p>
                          </div>
                          <div className="text-end shrink-0">
                            <p className="text-sm font-bold font-mono-tabular text-[#0F172A] dark:text-[#F8FAFC]">
                              {stage.sessions.toLocaleString()}
                            </p>
                            <p className="text-[11px] font-mono-tabular text-[#64748B] dark:text-[#94A3B8]">
                              {idx === 0
                                ? '100%'
                                : isRtl
                                ? `${stage.conversionFromPrevPct}% من السابقة`
                                : `${stage.conversionFromPrevPct}% step`}
                            </p>
                          </div>
                        </div>

                        <div className="relative h-6 w-full overflow-hidden rounded-lg bg-[#F1F5F9] dark:bg-white/[0.06]">
                          <div
                            className="flex h-full items-center justify-end px-2.5 text-[11px] font-bold font-mono-tabular text-white transition-all duration-500 rounded-lg"
                            style={{
                              width: `${barWidth}%`,
                              backgroundColor: meta.color,
                            }}
                          >
                            {stage.conversionFromTopPct}%
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center justify-between border-t border-[#F1F5F9] dark:border-white/[0.08] pt-3 text-xs">
                <span className="text-[#64748B] dark:text-[#94A3B8]">
                  {isRtl ? 'معدل التحويل النهائي للطلبات' : 'End-to-End Request Conversion'}
                </span>
                <span className="font-mono-tabular font-bold text-[#16A34A] dark:text-[#4ADE80]">
                  {funnelStages[3].conversionFromTopPct}%
                </span>
              </div>
            </div>

            {/* Real-Time Traffic & Engagement Velocity Area Chart */}
            <div className="lg:col-span-7 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {isRtl ? 'حركة الزيارات والتفاعلات المباشرة' : 'Real-Time Traffic & Engagement Velocity'}
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                    {range === '24h'
                      ? isRtl
                        ? 'توزيع المشاهدات والتفاعلات لكل ساعة خلال آخر 24 ساعة'
                        : 'Hourly views, catalog exploration, and conversions over the last 24 hours'
                      : isRtl
                      ? 'التطور اليومي لزيارات الموقع وتفاعلات العملاء'
                      : 'Daily visitor traffic and high-intent conversion trend'}
                  </p>
                </div>

                {/* Interactive Series Filter Toggles */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      {
                        key: 'pageViews' as const,
                        color: '#1D72E8',
                        ar: 'المشاهدات',
                        en: 'Views',
                      },
                      {
                        key: 'serviceViews' as const,
                        color: '#0EA5E9',
                        ar: 'الخدمات والمشاريع',
                        en: 'Catalog',
                      },
                      {
                        key: 'engagements' as const,
                        color: '#16A34A',
                        ar: 'التفاعلات',
                        en: 'Engagements',
                      },
                    ]
                  ).map((series) => {
                    const enabled = seriesVisibility[series.key];
                    return (
                      <button
                        key={series.key}
                        type="button"
                        onClick={() =>
                          setSeriesVisibility((prev) => ({
                            ...prev,
                            [series.key]: !prev[series.key],
                          }))
                        }
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                          enabled
                            ? 'border-[#CBD5E1] dark:border-white/20 bg-white dark:bg-[#141D2E] text-[#0F172A] dark:text-[#F8FAFC]'
                            : 'border-transparent bg-slate-100 dark:bg-white/[0.04] text-[#94A3B8] dark:text-[#64748B]'
                        }`}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: enabled ? series.color : '#64748B' }}
                        />
                        {isRtl ? series.ar : series.en}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="h-[275px] w-full" dir="ltr">
                {!summary || !hasTimelineActivity ? (
                  <div className="flex h-full flex-col items-center justify-center rounded-lg border border-dashed border-[#CBD5E1] dark:border-white/15 bg-[#F8FAFC] dark:bg-[#141D2E]/60 px-6 text-center space-y-2">
                    <Activity className="h-6 w-6 text-[#94A3B8]" />
                    <p className="text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">
                      {isRtl
                        ? 'لا توجد زيارات مسجلة في هذا النطاق الزمني بعد'
                        : 'No visitor events recorded in this timeframe yet'}
                    </p>
                    <p className="max-w-sm text-[11px] leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
                      {isRtl
                        ? 'بمجرد تصفح الصفحات العامة أو النقر على الخدمات أو واتساب، ستظهر البيانات هنا لحظياً بدون إعادة تحميل.'
                        : 'As soon as visitors browse public pages, explore services, or interact with WhatsApp and AI Advisor, data plots here live.'}
                    </p>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={summary.timeline}
                      margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="atGradViews" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#1D72E8" stopOpacity={0.28} />
                          <stop offset="95%" stopColor="#1D72E8" stopOpacity={0.01} />
                        </linearGradient>
                        <linearGradient id="atGradCatalog" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.22} />
                          <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0.01} />
                        </linearGradient>
                        <linearGradient id="atGradEngage" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#16A34A" stopOpacity={0.26} />
                          <stop offset="95%" stopColor="#16A34A" stopOpacity={0.01} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chartGridColor} />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 11, fill: chartAxisTick }}
                        tickLine={false}
                        axisLine={{ stroke: chartAxisLine }}
                        minTickGap={18}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: chartAxisTick }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip
                        content={({ active, payload, label }) => {
                          if (!active || !payload || payload.length === 0) return null;
                          const bucket = payload[0]?.payload as {
                            pageViews: number;
                            serviceViews: number;
                            engagements: number;
                            uniqueSessions: number;
                          };
                          return (
                            <div
                              dir={isRtl ? 'rtl' : 'ltr'}
                              className="rounded-lg border border-[#E2E8F0] dark:border-white/15 bg-white dark:bg-[#0E1523] px-3.5 py-2.5 shadow-lg text-xs space-y-1.5"
                            >
                              <p className="font-bold font-mono-tabular text-[#0F172A] dark:text-[#F8FAFC] border-b border-[#F1F5F9] dark:border-white/10 pb-1">
                                {label}
                              </p>
                              <div className="flex items-center justify-between gap-4">
                                <span className="text-[#475569] dark:text-[#94A3B8]">
                                  {isRtl ? 'المشاهدات' : 'Page Views'}
                                </span>
                                <span className="font-bold font-mono-tabular text-[#1D72E8] dark:text-[#38BDF8]">
                                  {bucket.pageViews}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-4">
                                <span className="text-[#475569] dark:text-[#94A3B8]">
                                  {isRtl ? 'الخدمات والمشاريع' : 'Catalog Views'}
                                </span>
                                <span className="font-bold font-mono-tabular text-[#0EA5E9]">
                                  {bucket.serviceViews}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-4">
                                <span className="text-[#475569] dark:text-[#94A3B8]">
                                  {isRtl ? 'التفاعلات المباشرة' : 'Engagements'}
                                </span>
                                <span className="font-bold font-mono-tabular text-[#16A34A] dark:text-[#4ADE80]">
                                  {bucket.engagements}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-4 pt-1 border-t border-[#F1F5F9] dark:border-white/10">
                                <span className="text-[#64748B] dark:text-[#94A3B8]">
                                  {isRtl ? 'جلسات فريدة' : 'Unique Sessions'}
                                </span>
                                <span className="font-semibold font-mono-tabular text-[#0F172A] dark:text-[#F8FAFC]">
                                  {bucket.uniqueSessions}
                                </span>
                              </div>
                            </div>
                          );
                        }}
                      />
                      {seriesVisibility.pageViews && (
                        <Area
                          type="monotone"
                          dataKey="pageViews"
                          stroke="#1D72E8"
                          strokeWidth={2.2}
                          fill="url(#atGradViews)"
                          activeDot={{ r: 4, fill: '#1D72E8', stroke: '#fff', strokeWidth: 2 }}
                        />
                      )}
                      {seriesVisibility.serviceViews && (
                        <Area
                          type="monotone"
                          dataKey="serviceViews"
                          stroke="#0EA5E9"
                          strokeWidth={2}
                          fill="url(#atGradCatalog)"
                          activeDot={{ r: 4, fill: '#0EA5E9', stroke: '#fff', strokeWidth: 2 }}
                        />
                      )}
                      {seriesVisibility.engagements && (
                        <Area
                          type="monotone"
                          dataKey="engagements"
                          stroke="#16A34A"
                          strokeWidth={2}
                          fill="url(#atGradEngage)"
                          activeDot={{ r: 4, fill: '#16A34A', stroke: '#fff', strokeWidth: 2 }}
                        />
                      )}
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          {/* Secondary Analytics Row: Service & Route Demand + Inquiry Status Donut + Audience Platform */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Bar Chart with Services / Requests / Pages / Events switcher */}
            <div className="lg:col-span-5 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {isRtl ? 'مراقبة الطلب على الخدمات والصفحات' : 'Service Demand & Request Attribution'}
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                    {isRtl
                      ? 'الخدمات الأكثر طلباً وزيارة خلال الفترة'
                      : 'Highest-demand services, requests, and routes'}
                  </p>
                </div>
                <div className="inline-flex flex-wrap rounded-lg border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#141D2E] p-0.5">
                  {(
                    [
                      { id: 'services' as const, ar: 'الخدمات', en: 'Services' },
                      { id: 'requests' as const, ar: 'الطلبات', en: 'Requests' },
                      { id: 'pages' as const, ar: 'الصفحات', en: 'Pages' },
                      { id: 'events' as const, ar: 'التفاعلات', en: 'Events' },
                    ]
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setBarView(tab.id)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                        barView === tab.id
                          ? 'bg-white dark:bg-[#1D72E8] text-[#0F172A] dark:text-white shadow-xs'
                          : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white'
                      }`}
                    >
                      {isRtl ? tab.ar : tab.en}
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-[235px] w-full" dir="ltr">
                {barChartData.length === 0 ? (
                  <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-[#CBD5E1] dark:border-white/15 bg-[#F8FAFC] dark:bg-[#141D2E]/60 px-4 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {barView === 'requests'
                      ? isRtl
                        ? 'لا توجد طلبات خدمة واردة مسجلة بعد.'
                        : 'No incoming service requests recorded yet.'
                      : barView === 'services'
                      ? isRtl
                        ? 'لم تُسجل زيارات تفصيلية للخدمات في هذه الفترة بعد.'
                        : 'No detailed service page views recorded in this range yet.'
                      : isRtl
                      ? 'لا توجد بيانات كافية لعرض الرسم البياني بعد.'
                      : 'Not enough activity in this range to plot bars yet.'}
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={barChartData}
                      layout="vertical"
                      margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={chartGridColor} />
                      <XAxis
                        type="number"
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: chartAxisTick }}
                        tickLine={false}
                        axisLine={{ stroke: chartAxisLine }}
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={125}
                        tick={{ fontSize: 11, fill: isDark ? '#CBD5E1' : '#334155' }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : '#F8FAFC' }}
                        contentStyle={chartTooltipStyle}
                      />
                      <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={20}>
                        {barChartData.map((entry, idx) => (
                          <Cell key={`${entry.name}-${idx}`} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Inquiry Pipeline Donut */}
            <div className="lg:col-span-3 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    {isRtl ? 'حالة طلبات الخدمة' : 'Service Request Status'}
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                    {isRtl ? 'بيانات حية من الصندوق' : 'Live inquiry queue'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenInquiries}
                  className="text-xs font-semibold text-[#1D72E8] dark:text-[#38BDF8] hover:underline shrink-0 cursor-pointer"
                >
                  {isRtl ? 'إدارة' : 'Manage'}
                </button>
              </div>

              <div className="relative h-[170px] w-full" dir="ltr">
                {inquiries.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center rounded-lg border border-dashed border-[#CBD5E1] dark:border-white/15 bg-[#F8FAFC] dark:bg-[#141D2E]/60 px-4 text-center">
                    <Inbox className="h-5 w-5 text-[#94A3B8] mb-1.5" />
                    <p className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                      {isRtl ? 'لا توجد طلبات واردة بعد' : 'No inquiries yet'}
                    </p>
                  </div>
                ) : (
                  <>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={nonZeroPipeline}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={48}
                          outerRadius={70}
                          paddingAngle={3}
                          stroke="none"
                        >
                          {nonZeroPipeline.map((entry) => (
                            <Cell key={entry.status} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(val: unknown, name: unknown) => [
                            String(val ?? 0),
                            String(name ?? ''),
                          ]}
                          contentStyle={chartTooltipStyle}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-2xl font-bold font-mono-tabular text-[#0F172A] dark:text-[#F8FAFC]">
                        {inquiries.length}
                      </span>
                      <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        {isRtl ? 'إجمالي' : 'Total'}
                      </span>
                    </div>
                  </>
                )}
              </div>

              <ul className="space-y-2 border-t border-[#F1F5F9] dark:border-white/[0.08] pt-3">
                {inquiryPipeline.map((row) => (
                  <li key={row.status} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-[#334155] dark:text-[#CBD5E1]">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: row.color }}
                      />
                      <span>{row.name}</span>
                    </span>
                    <span className="font-mono-tabular font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      {row.value}{' '}
                      <span className="font-normal text-[#94A3B8]">({row.pct}%)</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Audience & Platform Telemetry + CMS Inventory */}
            <div className="lg:col-span-4 rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-5 sm:p-6 flex flex-col justify-between gap-5">
              <div>
                <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {isRtl ? 'توزيع الأجهزة واللغة والمظهر' : 'Audience & Platform Breakdown'}
                </h2>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                  {isRtl
                    ? 'نسب الجلسات حسب الجهاز واللغة والوضع'
                    : 'Unique sessions by device, language, and theme'}
                </p>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B] dark:text-[#94A3B8]">
                    {isRtl ? 'الأجهزة' : 'Devices'}
                  </p>
                  <div className="space-y-2">
                    {(
                      summary?.devices ?? [
                        { device: 'desktop' as const, count: 0, pct: 0 },
                        { device: 'mobile' as const, count: 0, pct: 0 },
                        { device: 'tablet' as const, count: 0, pct: 0 },
                      ]
                    ).map((item) => {
                      const Icon =
                        item.device === 'mobile'
                          ? Smartphone
                          : item.device === 'tablet'
                          ? Tablet
                          : Laptop;
                      const label =
                        item.device === 'mobile'
                          ? isRtl
                            ? 'هاتف محمول'
                            : 'Mobile'
                          : item.device === 'tablet'
                          ? isRtl
                            ? 'جهاز لوحي'
                            : 'Tablet'
                          : isRtl
                          ? 'كمبيوتر'
                          : 'Desktop';
                      return (
                        <div key={item.device} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="flex items-center gap-2 text-[#334155] dark:text-[#CBD5E1]">
                              <Icon className="h-3.5 w-3.5 text-[#64748B] dark:text-[#94A3B8]" />
                              {label}
                            </span>
                            <span className="font-mono-tabular font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                              {item.count}{' '}
                              <span className="font-normal text-[#94A3B8]">({item.pct}%)</span>
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F1F5F9] dark:bg-white/[0.06]">
                            <div
                              className="h-full rounded-full bg-[#1D72E8] dark:bg-[#38BDF8] transition-all duration-500"
                              style={{ width: `${Math.min(item.pct, 100)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-2 border-t border-[#F1F5F9] dark:border-white/[0.08]">
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B] dark:text-[#94A3B8]">
                      {isRtl ? 'اللغة' : 'Language'}
                    </p>
                    {(
                      summary?.languages ?? [
                        { lang: 'ar' as const, count: 0, pct: 0 },
                        { lang: 'en' as const, count: 0, pct: 0 },
                      ]
                    ).map((item) => (
                      <div key={item.lang} className="flex items-center justify-between text-xs">
                        <span className="text-[#334155] dark:text-[#CBD5E1]">
                          {item.lang === 'ar'
                            ? isRtl
                              ? 'العربية'
                              : 'Arabic'
                            : isRtl
                            ? 'الإنجليزية'
                            : 'English'}
                        </span>
                        <span className="font-mono-tabular font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                          {item.pct}%
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B] dark:text-[#94A3B8]">
                      {isRtl ? 'المظهر' : 'Theme'}
                    </p>
                    {(
                      summary?.themes ?? [
                        { theme: 'light' as const, count: 0, pct: 0 },
                        { theme: 'dark' as const, count: 0, pct: 0 },
                      ]
                    ).map((item) => (
                      <div key={item.theme} className="flex items-center justify-between text-xs">
                        <span className="text-[#334155] dark:text-[#CBD5E1]">
                          {item.theme === 'light'
                            ? isRtl
                              ? 'فاتح'
                              : 'Light'
                            : isRtl
                            ? 'ليلي'
                            : 'Dark'}
                        </span>
                        <span className="font-mono-tabular font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                          {item.pct}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 border-t border-[#F1F5F9] dark:border-white/[0.08] pt-4 text-center">
                <div>
                  <p className="text-base font-bold font-mono-tabular text-[#0F172A] dark:text-[#F8FAFC]">
                    {publishedServicesCount}
                    <span className="text-[11px] font-normal text-[#94A3B8]">
                      /{services.length}
                    </span>
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    {isRtl ? 'الخدمات' : 'Services'}
                  </p>
                </div>
                <div>
                  <p className="text-base font-bold font-mono-tabular text-[#0F172A] dark:text-[#F8FAFC]">
                    {publishedProjectsCount}
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    {isRtl ? 'المشاريع' : 'Projects'}
                  </p>
                </div>
                <div>
                  <p className="text-base font-bold font-mono-tabular text-[#0F172A] dark:text-[#F8FAFC]">
                    {publishedFaqsCount}
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    {isRtl ? 'الأسئلة' : 'FAQs'}
                  </p>
                </div>
                <div>
                  <p className="text-base font-bold font-mono-tabular text-[#0F172A] dark:text-[#F8FAFC]">
                    {media.length}
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    {isRtl ? 'الوسائط' : 'Media'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Live Incoming Event Stream Table */}
          <div className="rounded-xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#0E1523] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {isRtl ? 'سجل الأحداث الحية للزوار' : 'Live Visitor Event Stream'}
                </h2>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                  {isRtl
                    ? 'أحدث الزيارات والتفاعلات فور وصولها إلى الخادم'
                    : 'Most recent public visits and conversion events as they arrive'}
                </p>
              </div>
              <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC] dark:bg-[#141D2E] p-0.5">
                {(
                  [
                    { id: 'all' as const, ar: 'الكل', en: 'All' },
                    { id: 'visits' as const, ar: 'زيارات', en: 'Visits' },
                    { id: 'catalog' as const, ar: 'خدمات ومشاريع', en: 'Catalog' },
                    { id: 'conversions' as const, ar: 'تفاعلات', en: 'Conversions' },
                  ]
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFeedFilter(f.id)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                      feedFilter === f.id
                        ? 'bg-white dark:bg-[#1D72E8] text-[#0F172A] dark:text-white shadow-xs'
                        : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white'
                    }`}
                  >
                    {isRtl ? f.ar : f.en}
                  </button>
                ))}
              </div>
            </div>

            {filteredEvents.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#CBD5E1] dark:border-white/15 bg-[#F8FAFC] dark:bg-[#141D2E]/60 py-8 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
                {isRtl
                  ? 'لا توجد أحداث مطابقة لهذا الفلتر في النطاق المحدد.'
                  : 'No events match this filter in the selected timeframe.'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-start text-xs">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] dark:border-white/[0.08] text-[11px] font-semibold uppercase tracking-wide text-[#64748B] dark:text-[#94A3B8]">
                      <th className="py-2.5 pe-3 text-start">{isRtl ? 'الوقت' : 'Time'}</th>
                      <th className="py-2.5 px-3 text-start">{isRtl ? 'الحدث' : 'Event'}</th>
                      <th className="py-2.5 px-3 text-start">
                        {isRtl ? 'الصفحة / التفاصيل' : 'Route / Target'}
                      </th>
                      <th className="py-2.5 px-3 text-start">
                        {isRtl ? 'الجهاز واللغة' : 'Client'}
                      </th>
                      <th className="py-2.5 ps-3 text-end">{isRtl ? 'الجلسة' : 'Session'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9] dark:divide-white/[0.06]">
                    {filteredEvents.slice(0, 12).map((ev: AnalyticsEvent) => {
                      const meta = EVENT_TYPE_META[ev.type] ?? EVENT_TYPE_META.page_view;
                      return (
                        <tr
                          key={ev.id}
                          className="hover:bg-[#F8FAFC] dark:hover:bg-white/[0.03] transition-colors"
                        >
                          <td className="py-2.5 pe-3 whitespace-nowrap font-mono-tabular text-[#64748B] dark:text-[#94A3B8]">
                            {formatClockTime(ev.timestamp, lang)}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                            >
                              {isRtl ? meta.ar : meta.en}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-medium text-[#0F172A] dark:text-[#F8FAFC] max-w-[260px] truncate">
                            {formatRouteLabel(ev.path)}
                            {ev.label && !ev.path.includes(ev.label) && (
                              <span className="ms-1.5 text-[11px] font-normal text-[#64748B] dark:text-[#94A3B8]">
                                ({ev.label})
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap text-[#475569] dark:text-[#94A3B8]">
                            <span className="capitalize">{ev.device}</span>
                            <span className="mx-1 text-[#CBD5E1] dark:text-white/20">·</span>
                            <span className="uppercase font-mono-tabular">{ev.lang}</span>
                            <span className="mx-1 text-[#CBD5E1] dark:text-white/20">·</span>
                            <span>
                              {ev.theme === 'dark'
                                ? isRtl
                                  ? 'ليلي'
                                  : 'Dark'
                                : isRtl
                                ? 'فاتح'
                                : 'Light'}
                            </span>
                          </td>
                          <td className="py-2.5 ps-3 whitespace-nowrap text-end font-mono-tabular text-[#94A3B8] dark:text-[#64748B]">
                            #{ev.sessionId.slice(-5)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
};
