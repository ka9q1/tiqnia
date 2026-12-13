import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Maximize2,
  MessageCircle,
  Sparkles,
  X,
} from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useApp } from '../../context/AppContext';
import { buildWhatsAppChatUrl } from '../../lib/whatsapp';
import { trackAnalyticsEvent } from '../../lib/analyticsClient';
import { smoothScrollToElement } from '../../lib/smoothScroll';
import { TechPattern, WaveDivider } from '../backgrounds/TechPatterns';
import { SafeImage } from '../common/SafeImage';
import { PortfolioLightbox, type LightboxItem } from '../portfolio/PortfolioLightbox';

gsap.registerPlugin(ScrollTrigger);

interface StarterErrors {
  service?: string;
  name?: string;
  organization?: string;
  brief?: string;
}

const WEBSITE_COMPARISON = {
  pro: [
    { ar: 'تصميم عصري يعكس هوية نشاطك باحترافية', en: 'Modern custom design reflecting your true brand identity' },
    { ar: 'سرعة تحميل وأداء عاليان على جميع الشبكات', en: 'High loading speed and smooth performance on every network' },
    { ar: 'تجربة استخدام سهلة ومميزة تحوّل الزوار لعملاء', en: 'Effortless user experience engineered to convert visitors' },
    { ar: 'توافق كامل مع الهواتف والأجهزة اللوحية والحواسيب', en: 'Complete responsiveness across phones, tablets, and desktops' },
    { ar: 'حماية متقدمة وخصوصية بيانات مع قابلية للتطوير', en: 'Strong data security with open room for future expansion' },
  ],
  traditional: [
    { ar: 'تصميم محدود ومكرر لا يميّز علامتك التجارية', en: 'Generic, outdated design that blends into competitors' },
    { ar: 'بطء في التصفح والأداء يُفقدك العملاء سريعاً', en: 'Slow page loads that drive prospective clients away' },
    { ar: 'تجربة استخدام ضعيفة وصعوبة في الوصول للمعلومة', en: 'Cluttered navigation and weak conversion paths' },
    { ar: 'عدم توافق مثالي مع شاشات الهواتف الذكية', en: 'Broken or cramped layouts on mobile devices' },
    { ar: 'إمكانيات محدودة للتطوير والتوسع المستقبلي', en: 'Rigid foundations with limited scalability or security' },
  ],
};

export const HomeSections: React.FC = () => {
  const {
    lang,
    navigate,
    settings,
    content,
    services,
    projects,
    faqs,
    lowBandwidthMode,
    openAdvisorWithPrompt,
    isDark,
  } = useApp();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const serviceTriggerRef = useRef<HTMLButtonElement | null>(null);
  const starterNameRef = useRef<HTMLInputElement | null>(null);
  const starterOrgRef = useRef<HTMLInputElement | null>(null);
  const starterBriefRef = useRef<HTMLTextAreaElement | null>(null);

  const [openFaqId, setOpenFaqId] = useState<string | null>(faqs[0]?.id ?? null);
  const [lightboxItem, setLightboxItem] = useState<LightboxItem | null>(null);

  // Mandatory Fazaa-Web style WhatsApp Project Starter state
  const [serviceDropdownOpen, setServiceDropdownOpen] = useState(false);
  const [selectedServiceSlug, setSelectedServiceSlug] = useState('');
  const [starterName, setStarterName] = useState('');
  const [starterOrg, setStarterOrg] = useState('');
  const [starterBrief, setStarterBrief] = useState('');
  const [starterErrors, setStarterErrors] = useState<StarterErrors>({});
  const [formHighlighted, setFormHighlighted] = useState(false);
  const highlightTimerRef = useRef<number | null>(null);

  const isRtl = lang === 'ar';
  const publishedServices = useMemo(() => services.filter((s) => s.isPublished), [services]);
  const publishedProjects = useMemo(
    () =>
      projects
        .filter((p) => p.isPublished)
        .sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured))),
    [projects]
  );
  const featuredHomeProjects = useMemo(() => publishedProjects.slice(0, 3), [publishedProjects]);
  const publishedFaqs = useMemo(() => faqs.filter((f) => f.isPublished), [faqs]);
  const coreValues = isRtl ? content.aboutValuesAr : content.aboutValuesEn;
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  // Close project-type popover on outside click or Escape
  useEffect(() => {
    if (!serviceDropdownOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setServiceDropdownOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setServiceDropdownOpen(false);
        serviceTriggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [serviceDropdownOpen]);

  const selectedServiceLabel = useMemo(() => {
    if (!selectedServiceSlug) return '';
    if (selectedServiceSlug === 'custom-multi') {
      return isRtl ? 'مشروع متكامل (أكثر من خدمة)' : 'Integrated Custom Project (Multi-Service)';
    }
    const found = publishedServices.find((srv) => srv.slug === selectedServiceSlug);
    return found ? (isRtl ? found.titleAr : found.titleEn) : '';
  }, [selectedServiceSlug, publishedServices, isRtl]);

  const whatsappStarterUrl = useMemo(() => {
    const message = isRtl
      ? `السلام عليكم فريق ${settings.companyNameAr}،\nأرغب في بدء مشروع جديد عبر الموقع:\n• نوع المشروع: ${selectedServiceLabel || '-'}\n• الاسم الكامل: ${starterName.trim() || '-'}\n• الجهة / الشركة: ${starterOrg.trim() || '-'}\n• تفاصيل المشروع: ${starterBrief.trim() || '-'}\nأرجو التواصل معنا لمناقشة خطة التنفيذ وعرض السعر.`
      : `Hello ${settings.companyNameEn} team,\nI would like to start a new project:\n• Project Type: ${selectedServiceLabel || '-'}\n• Full Name: ${starterName.trim() || '-'}\n• Organization / Company: ${starterOrg.trim() || '-'}\n• Project Brief: ${starterBrief.trim() || '-'}\nPlease share the execution plan and proposal.`;

    return buildWhatsAppChatUrl(settings.phone, message);
  }, [
    isRtl,
    settings.companyNameAr,
    settings.companyNameEn,
    settings.phone,
    selectedServiceLabel,
    starterName,
    starterOrg,
    starterBrief,
  ]);

  const validateStarter = (): StarterErrors => {
    const next: StarterErrors = {};
    if (!selectedServiceSlug) {
      next.service = isRtl
        ? 'يرجى اختيار نوع المشروع من القائمة أولاً.'
        : 'Please select a project type from the list.';
    }
    if (starterName.trim().length < 2) {
      next.name = isRtl
        ? 'يرجى إدخال اسمك الكامل.'
        : 'Please enter your full name.';
    }
    if (starterOrg.trim().length < 2) {
      next.organization = isRtl
        ? 'يرجى إدخال اسم الجهة أو الشركة أو النشاط.'
        : 'Please enter your company or organization name.';
    }
    if (starterBrief.trim().length < 6) {
      next.brief = isRtl
        ? 'يرجى كتابة نبذة مختصرة عن المشروع (6 أحرف على الأقل).'
        : 'Please enter a short project brief (at least 6 characters).';
    }
    return next;
  };

  const handleWhatsAppStartClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const errors = validateStarter();
    setStarterErrors(errors);
    if (Object.keys(errors).length > 0) {
      e.preventDefault();
      if (errors.service) {
        setServiceDropdownOpen(true);
        serviceTriggerRef.current?.focus();
      } else if (errors.name) {
        starterNameRef.current?.focus();
      } else if (errors.organization) {
        starterOrgRef.current?.focus();
      } else if (errors.brief) {
        starterBriefRef.current?.focus();
      }
      return;
    }
    void trackAnalyticsEvent({
      type: 'whatsapp_click',
      path: '/',
      label: selectedServiceSlug || 'project-starter',
      lang,
    });
  };

  const triggerFormHighlight = () => {
    setFormHighlighted(true);
    if (highlightTimerRef.current) {
      window.clearTimeout(highlightTimerRef.current);
    }
    highlightTimerRef.current = window.setTimeout(() => {
      setFormHighlighted(false);
      highlightTimerRef.current = null;
    }, 1500);
  };

  useEffect(() => {
    const onFocusForm = () => triggerFormHighlight();
    window.addEventListener('tiqnia:focus-order-form', onFocusForm);
    return () => {
      window.removeEventListener('tiqnia:focus-order-form', onFocusForm);
      if (highlightTimerRef.current) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  const scrollToProjectStarter = (presetSlug?: string) => {
    if (presetSlug) {
      setSelectedServiceSlug(presetSlug);
      setStarterErrors((prev) => ({ ...prev, service: undefined }));
      void trackAnalyticsEvent({
        type: 'cta_click',
        path: '/',
        label: presetSlug,
        lang,
      });
    }
    if (!smoothScrollToElement('start-project-form')) {
      smoothScrollToElement('start-project');
    }
    triggerFormHighlight();
  };

  useEffect(() => {
    if (lowBandwidthMode || !containerRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const dir = isRtl ? -1 : 1;

    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.gsap-reveal').forEach((el) => {
        gsap.fromTo(
          el,
          { y: 44, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.82,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 87%',
              once: true,
            },
          }
        );
      });

      gsap.utils.toArray<HTMLElement>('.gsap-slide-start').forEach((el) => {
        gsap.fromTo(
          el,
          { x: -38 * dir, y: 20, opacity: 0 },
          {
            x: 0,
            y: 0,
            opacity: 1,
            duration: 0.88,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 86%',
              once: true,
            },
          }
        );
      });

      gsap.utils.toArray<HTMLElement>('.gsap-slide-end').forEach((el) => {
        gsap.fromTo(
          el,
          { x: 38 * dir, y: 20, opacity: 0 },
          {
            x: 0,
            y: 0,
            opacity: 1,
            duration: 0.88,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 86%',
              once: true,
            },
          }
        );
      });

      gsap.utils.toArray<HTMLElement>('.gsap-stagger-grid').forEach((grid) => {
        const items = grid.querySelectorAll<HTMLElement>('.gsap-stagger-item');
        if (items.length === 0) return;
        gsap.fromTo(
          items,
          { y: 46, opacity: 0, scale: 0.96 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.74,
            stagger: 0.085,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: grid,
              start: 'top 85%',
              once: true,
            },
          }
        );
      });

      gsap.utils.toArray<HTMLElement>('.gsap-parallax-frame').forEach((el) => {
        gsap.fromTo(
          el,
          { scale: 1.1, yPercent: -6 },
          {
            scale: 1.0,
            yPercent: 6,
            ease: 'none',
            scrollTrigger: {
              trigger: el,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.55,
            },
          }
        );
      });
    }, containerRef);

    const refreshRaf = window.requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => {
      window.cancelAnimationFrame(refreshRaf);
      ctx.revert();
    };
  }, [lowBandwidthMode, isRtl, publishedServices.length, publishedProjects.length]);

  const categoryLabel = (cat: string) => {
    if (cat === 'software') return isRtl ? 'البرمجيات والويب' : 'Software & Web';
    if (cat === 'infrastructure') return isRtl ? 'البنية التحتية' : 'Infrastructure';
    return isRtl ? 'الذكاء والأمن' : 'AI & Security';
  };

  const vis = settings.sectionVisibility;

  return (
    <div ref={containerRef}>
      {/* SECTION 2: Unified About Us — Story, Vision, Mission & Core Values */}
      {vis?.about !== false && (
      <section
        id="about"
        className="scroll-mt-20 relative overflow-hidden bg-[#F4F7FB] dark:bg-[#0D1320] py-14 sm:py-20 lg:py-28 text-[#0A1628] dark:text-[#F8FAFC] transition-colors duration-300"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 hidden h-80 dark:block bg-[radial-gradient(ellipse_70%_55%_at_50%_0%,rgba(37,128,245,0.11),transparent_72%)]"
        />
        <TechPattern variant="emblem-blueprint" tone={isDark ? 'dark' : 'light'} intensity="standard" mask="edges" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="grid grid-cols-1 items-stretch gap-12 lg:grid-cols-12">
            <div className="gsap-slide-start lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-xs font-semibold tracking-wide text-[#1D72E8] dark:text-[#38BDF8]">
                {isRtl ? 'من نحن · أكثر من مجرد مزوّد تقنية' : 'Who We Are · More Than a Vendor'}
              </p>
              <h2 className="text-[clamp(1.75rem,3vw,2.6rem)] font-bold leading-[1.28] text-[#0A1628] dark:text-[#F8FAFC]">
                {isRtl ? content.introTitleAr : content.introTitleEn}
              </h2>
              <p className="max-w-[65ch] text-base leading-[1.82] text-[#3B4D63] dark:text-[#B4C2D6]">
                {isRtl ? content.introBodyAr : content.introBodyEn}
              </p>

              {/* Vision & Mission Editorial Split right on Homepage */}
              <div className="grid grid-cols-1 gap-6 border-t border-[#DFE7F1] dark:border-white/[0.09] pt-6 sm:grid-cols-2">
                <div className="space-y-2">
                  <p className="text-xs font-bold text-[#1D72E8] dark:text-[#38BDF8]">
                    {isRtl ? '01. رؤيتنا' : '01. Our Vision'}
                  </p>
                  <p className="text-sm leading-relaxed text-[#3B4D63] dark:text-[#94A3B8]">
                    {isRtl ? content.aboutVisionAr : content.aboutVisionEn}
                  </p>
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-bold text-[#1D72E8] dark:text-[#38BDF8]">
                    {isRtl ? '02. رسالتنا' : '02. Our Mission'}
                  </p>
                  <p className="text-sm leading-relaxed text-[#3B4D63] dark:text-[#94A3B8]">
                    {isRtl ? content.aboutMissionAr : content.aboutMissionEn}
                  </p>
                </div>
              </div>

              <div className="pt-1 flex flex-wrap items-center gap-5">
                <button
                  type="button"
                  onClick={() => scrollToProjectStarter()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1D72E8] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#155CC0] transition-colors min-h-[42px] cursor-pointer whitespace-nowrap shadow-[0_8px_22px_rgba(29,114,232,0.3)]"
                >
                  <span>{isRtl ? 'ابدأ مشروعك معنا' : 'Start Working With Us'}</span>
                  <ArrowIcon className="h-4 w-4" aria-hidden="true" />
                </button>
                <a
                  href="#why-us"
                  onClick={(e) => {
                    e.preventDefault();
                    smoothScrollToElement('why-us');
                  }}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#0A1628] dark:text-[#E2E8F0] hover:text-[#1D72E8] dark:hover:text-[#38BDF8] transition-colors cursor-pointer"
                >
                  <span>{isRtl ? 'لماذا يختارنا العملاء؟' : 'Why Clients Choose Us'}</span>
                  <ArrowIcon className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="gsap-slide-end lg:col-span-6">
              <div className="relative h-full min-h-[240px] sm:min-h-[320px] overflow-hidden rounded-2xl border border-[#DFE7F1] dark:border-white/[0.09] bg-white dark:bg-[#131B2B] shadow-[0_20px_50px_rgba(10,22,40,0.08)] dark:shadow-[0_24px_56px_rgba(0,0,0,0.45)]">
                <SafeImage
                  src={content.introImageUrl || '/src/assets/images/intro_workspace_arch_1796781054206.jpg'}
                  alt={isRtl ? 'بيئة العمل الهندسية في تقنية متقدمة' : 'Advanced Technology engineering studio'}
                  className="gsap-parallax-frame h-full w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#040E1A]/45 via-transparent to-transparent"
                />
              </div>
            </div>
          </div>

          {/* Core Values Strip — directly visible on Homepage */}
          {coreValues.length > 0 && (
            <div className="space-y-6 border-t border-[#DFE7F1] dark:border-white/[0.09] pt-12">
              <div className="gsap-reveal">
                <p className="text-xs font-semibold text-[#1D72E8] dark:text-[#38BDF8]">
                  {isRtl ? 'قيمنا الهندسية والتشغيلية' : 'Core Engineering Values'}
                </p>
                <h3 className="mt-1 text-xl sm:text-2xl font-bold text-[#0A1628] dark:text-[#F8FAFC]">
                  {isRtl ? 'المبادئ التي نلتزم بها في كل مشروع' : 'Principles Built Into Every Delivery'}
                </h3>
              </div>

              <div className="gsap-stagger-grid grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {coreValues.map((val, idx) => (
                  <div
                    key={val.title}
                    className="gsap-stagger-item interactive-card-lift rounded-2xl border border-[#DFE7F1] dark:border-white/[0.08] bg-white dark:bg-[#131B2B] p-6 space-y-2.5 hover:border-[#1D72E8]/45 dark:hover:border-[#38BDF8]/40 hover:shadow-[0_14px_32px_rgba(10,22,40,0.06)] dark:hover:shadow-[0_18px_38px_rgba(0,0,0,0.45)]"
                  >
                    <span className="block font-mono-tabular text-xs font-bold text-[#1D72E8] dark:text-[#38BDF8]">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <h4 className="text-base font-bold text-[#0A1628] dark:text-[#F8FAFC]">{val.title}</h4>
                    <p className="text-sm leading-relaxed text-[#3B4D63] dark:text-[#94A3B8]">{val.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
      )}

      {vis?.about !== false && vis?.services !== false && (
      <WaveDivider
        topColor={isDark ? '#0D1320' : '#F4F7FB'}
        bottomColor={isDark ? '#060A13' : '#081B33'}
        accentColor="#38BDF8"
        flip={!isRtl}
      />
      )}

      {/* SECTION 3: Services Bento Showcase (Midnight Cobalt / Obsidian Velvet) */}
      {vis?.services !== false && (
      <section
        id="services"
        className="scroll-mt-20 relative overflow-hidden bg-[#081B33] dark:bg-[#060A13] py-14 sm:py-20 lg:py-28 text-[#F8FAFC]"
      >
        <TechPattern variant="rack-topology" tone="dark" intensity="rich" mask="edges" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-96 bg-[radial-gradient(ellipse_70%_50%_at_50%_0%,rgba(29,114,232,0.16),transparent_72%)]"
        />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="gsap-reveal mb-10 max-w-2xl space-y-3">
            <p className="text-xs font-semibold text-[#56B4FF]">
              {isRtl ? 'منظومة حلول مصممة لنتائج ملموسة' : 'Outcome-Driven Capabilities'}
            </p>
            <h2 className="text-[clamp(1.75rem,3vw,2.6rem)] font-bold leading-[1.28] text-white">
              {isRtl
                ? 'كل ما تحتاجه منشأتك لتتصدّر رقمياً وتعمل بثبات كامل'
                : 'Everything Your Organization Needs to Lead Digitally and Operate Uninterrupted'}
            </h2>
          </div>

          <div className="gsap-stagger-grid grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-12">
            {publishedServices.map((srv, idx) => {
              const isFlagship = idx < 2;
              const remainingCount = Math.max(publishedServices.length - 2, 0);
              const isLastSingle =
                !isFlagship && remainingCount % 3 === 1 && idx === publishedServices.length - 1;
              const colSpanClass = isFlagship
                ? 'md:col-span-6 min-h-[245px] sm:min-h-[295px]'
                : isLastSingle
                ? 'md:col-span-12 min-h-[220px] sm:min-h-[245px]'
                : 'md:col-span-6 lg:col-span-4 min-h-[220px] sm:min-h-[255px]';

              return (
                <article
                  key={srv.id}
                  role="link"
                  tabIndex={0}
                  onClick={() => navigate(`/services/${srv.slug}`)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      navigate(`/services/${srv.slug}`);
                    }
                  }}
                  className={`gsap-stagger-item interactive-card-lift group relative cursor-pointer overflow-hidden rounded-2xl border border-[#94B8E8]/16 dark:border-white/[0.08] bg-[#0D2544] dark:bg-[#0B1220] hover:border-[#38BDF8]/50 hover:shadow-[0_22px_48px_rgba(0,0,0,0.58)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] ${colSpanClass}`}
                >
                  <SafeImage
                    src={srv.imageUrl}
                    alt={isRtl ? srv.titleAr : srv.titleEn}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.06]"
                  />
                  <div
                    aria-hidden="true"
                    className={`absolute inset-0 transition-opacity duration-300 ${
                      isFlagship
                        ? 'bg-gradient-to-t from-[#040E1A] via-[#040E1A]/74 to-[#040E1A]/24 group-hover:via-[#040E1A]/62'
                        : 'bg-gradient-to-t from-[#040E1A] via-[#040E1A]/80 to-[#040E1A]/34 group-hover:via-[#040E1A]/68'
                    }`}
                  />

                  <div className="relative z-10 flex h-full flex-col justify-between p-6 sm:p-7">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-xs font-medium text-[#CBD5E1]">
                        <span className="font-mono-tabular font-bold text-[#56B4FF]">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{categoryLabel(srv.category)}</span>
                      </div>
                      <span
                        aria-hidden="true"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-[#040E1A]/55 text-[#7DD3FC] transition-all duration-200 group-hover:border-[#56B4FF]/60 group-hover:bg-[#1D72E8] group-hover:text-white"
                      >
                        <ArrowIcon className="h-3.5 w-3.5" />
                      </span>
                    </div>

                    <div className={`space-y-2.5 ${isFlagship ? 'pt-20' : 'pt-14'}`}>
                      <h3
                        className={`font-bold text-white group-hover:text-[#7DD3FC] transition-colors ${
                          isFlagship ? 'text-xl sm:text-2xl' : 'text-lg sm:text-[1.15rem]'
                        }`}
                      >
                        {isRtl ? srv.titleAr : srv.titleEn}
                      </h3>
                      <p className="max-w-xl text-xs sm:text-sm leading-relaxed text-[#CBD5E1] line-clamp-2">
                        {isRtl ? srv.shortDescAr : srv.shortDescEn}
                      </p>
                      <span className="inline-flex items-center gap-1.5 pt-1 text-xs font-semibold text-[#56B4FF] group-hover:text-[#BAE6FD] transition-colors">
                        <span>{isRtl ? 'استعراض التفاصيل' : 'Service Details'}</span>
                        <ArrowIcon
                          className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="gsap-reveal mt-10 flex justify-center">
            <a
              href="/services"
              onClick={(e) => {
                e.preventDefault();
                navigate('/services');
              }}
              className="group relative inline-flex items-center justify-center gap-3 overflow-hidden rounded-xl border border-[#7DD3FC]/55 bg-gradient-to-b from-[#2580F5] to-[#1354B5] px-7 py-3.5 text-sm font-bold text-white shadow-[0_12px_32px_rgba(29,114,232,0.44)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#BAE6FD] hover:shadow-[0_16px_40px_rgba(56,189,248,0.54)] hover:brightness-105 whitespace-nowrap min-h-[48px]"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 translate-x-[-160%] bg-gradient-to-r from-transparent via-white/22 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[160%]"
              />
              <span className="relative z-10">
                {isRtl ? 'عرض جميع الخدمات' : 'View All Services'}
              </span>
              <span className="relative z-10 inline-flex h-6 w-6 items-center justify-center rounded-lg bg-white/15 transition-transform duration-200 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5">
                <ArrowIcon className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </a>
          </div>
        </div>
      </section>
      )}

      {/* SECTION 4: Why Choose Us (Crisp Paper / Elevated Charcoal-Slate — Clean Resting Section) */}
      {vis?.whyUs !== false && (
      <section
        id="why-us"
        className="scroll-mt-20 relative overflow-hidden border-t border-white/[0.06] bg-white dark:bg-[#0F1624] py-14 sm:py-20 lg:py-28 text-[#0A1628] dark:text-[#F8FAFC] transition-colors duration-300"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 hidden h-72 dark:block bg-[radial-gradient(ellipse_70%_55%_at_50%_0%,rgba(56,189,248,0.08),transparent_72%)]"
        />
        <TechPattern variant="security-mesh" tone={isDark ? 'dark' : 'light'} intensity="quiet" mask="edges" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="gsap-reveal max-w-2xl space-y-3 mb-14">
            <p className="text-xs font-semibold text-[#1D72E8] dark:text-[#38BDF8]">
              {isRtl ? 'لماذا يختارنا قادة الأعمال' : 'Why Decision-Makers Choose Us'}
            </p>
            <h2 className="text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.28] text-[#0A1628] dark:text-[#F8FAFC]">
              {isRtl ? content.whyUsTitleAr : content.whyUsTitleEn}
            </h2>
          </div>

          <div className="gsap-stagger-grid grid grid-cols-1 border-t border-[#DFE7F1] dark:border-white/[0.09] sm:grid-cols-2 lg:grid-cols-4">
            {content.whyUsItems.map((item) => (
              <div
                key={item.id}
                className="gsap-stagger-item flex flex-col justify-between border-b border-[#DFE7F1] dark:border-white/[0.09] p-6 sm:p-8 sm:border-e sm:[&:nth-child(2n)]:border-e-0 lg:[&:nth-child(2n)]:border-e lg:last:border-e-0"
              >
                <div className="space-y-4">
                  <span className="block font-mono-tabular text-sm font-semibold text-[#1D72E8] dark:text-[#38BDF8]">
                    {item.number}.
                  </span>
                  <h3 className="text-lg font-bold text-[#0A1628] dark:text-[#F8FAFC]">
                    {isRtl ? item.titleAr : item.titleEn}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#3B4D63] dark:text-[#94A3B8]">
                    {isRtl ? item.descAr : item.descEn}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Official Brand Comparison: Professional vs. Traditional Website */}
          <div className="mt-16 border-t border-[#DFE7F1] dark:border-white/[0.09] pt-14">
            <div className="gsap-reveal flex flex-col gap-3 md:flex-row md:items-end md:justify-between mb-8">
              <div className="space-y-2 max-w-2xl">
                <p className="text-xs font-semibold text-[#1D72E8] dark:text-[#38BDF8]">
                  {isRtl ? 'مقارنة تقنية واضحة' : 'Technical Benchmark'}
                </p>
                <h3 className="text-[clamp(1.45rem,2.4vw,2rem)] font-bold text-[#0A1628] dark:text-[#F8FAFC]">
                  {isRtl
                    ? 'ليس كل موقع إلكتروني يصنع النجاح'
                    : 'Not Every Website Delivers Real Growth'}
                </h3>
              </div>
              <p className="text-sm font-medium text-[#3B4D63] dark:text-[#B4C2D6] max-w-md">
                {isRtl
                  ? 'لا تكتفِ بامتلاك موقع إلكتروني… امتلك تجربة رقمية تصنع الفرق!'
                  : "Don't settle for an ordinary site—own a digital experience that makes the difference."}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Professional Website Column */}
              <div className="gsap-slide-start interactive-card-lift rounded-2xl border border-[#1D72E8]/40 dark:border-[#2580F5]/45 bg-[#081B33] dark:bg-gradient-to-b dark:from-[#0B1B36] dark:to-[#071124] p-7 sm:p-8 text-white shadow-[0_18px_46px_rgba(4,14,26,0.16)] dark:shadow-[0_24px_54px_rgba(0,0,0,0.48)]">
                <div className="flex items-center justify-between gap-4 border-b border-white/12 pb-5 mb-6">
                  <div>
                    <p className="text-xs font-semibold text-[#38BDF8]">
                      {isRtl ? 'معيار تقنية متقدمة' : 'Advanced Technology Standard'}
                    </p>
                    <h4 className="mt-1 text-xl font-bold text-white">
                      {isRtl ? 'الموقع الاحترافي' : 'Professional Website'}
                    </h4>
                  </div>
                  <span className="font-mono-tabular text-xs font-semibold text-[#7DD3FC]">
                    01 / PRO
                  </span>
                </div>
                <ul className="space-y-4">
                  {WEBSITE_COMPARISON.pro.map((row) => (
                    <li key={row.en} className="flex items-start gap-3 text-sm leading-relaxed text-[#E2E8F0]">
                      <Check
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#38BDF8]"
                        aria-hidden="true"
                      />
                      <span>{isRtl ? row.ar : row.en}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Traditional Website Column */}
              <div className="gsap-slide-end interactive-card-lift rounded-2xl border border-[#DFE7F1] dark:border-white/[0.07] bg-[#F4F7FB] dark:bg-[#151D2C] p-7 sm:p-8 text-[#0A1628] dark:text-[#E2E8F0]">
                <div className="flex items-center justify-between gap-4 border-b border-[#DFE7F1] dark:border-white/[0.08] pb-5 mb-6">
                  <div>
                    <p className="text-xs font-semibold text-[#5C6F87] dark:text-[#7C8EA6]">
                      {isRtl ? 'القوالب المحدودة' : 'Outdated Approach'}
                    </p>
                    <h4 className="mt-1 text-xl font-bold text-[#0A1628] dark:text-[#F8FAFC]">
                      {isRtl ? 'الموقع التقليدي' : 'Traditional Website'}
                    </h4>
                  </div>
                  <span className="font-mono-tabular text-xs font-semibold text-[#64748B] dark:text-[#7C8EA6]">
                    02 / LEGACY
                  </span>
                </div>
                <ul className="space-y-4">
                  {WEBSITE_COMPARISON.traditional.map((row) => (
                    <li key={row.en} className="flex items-start gap-3 text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                      <X
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#94A3B8] dark:text-[#64748B]"
                        aria-hidden="true"
                      />
                      <span>{isRtl ? row.ar : row.en}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-[#3B4D63] dark:text-[#B4C2D6]">
                {isRtl
                  ? 'اجعل مشروعك متاحاً للعالم… وابدأ حضورك الرقمي بمعايير هندسية احترافية.'
                  : 'Make your business accessible worldwide with modern engineering standards.'}
              </p>
              <button
                type="button"
                onClick={() => scrollToProjectStarter('web-design-development')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1D72E8] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#155CC0] transition-colors cursor-pointer whitespace-nowrap min-h-[42px] shadow-[0_8px_22px_rgba(29,114,232,0.34)]"
              >
                <span>{isRtl ? 'اطلب موقعك الاحترافي الآن' : 'Request Your Professional Website'}</span>
                <ArrowIcon className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>
      )}

      {/* SECTION 5: Engineering Approach (Abyssal Carbon + Subtle Masked Neural Waves) */}
      {vis?.approach !== false && (
      <section className="relative overflow-hidden border-t border-[#DFE7F1] dark:border-white/[0.06] bg-[#040E1A] dark:bg-[#050912] py-14 sm:py-20 lg:py-28 text-[#F8FAFC]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_70%_50%_at_50%_0%,rgba(29,114,232,0.14),transparent_72%)]"
        />
        <TechPattern variant="neural-waves" tone="dark" intensity="rich" mask="edges" />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="gsap-reveal max-w-2xl space-y-3 mb-14">
            <p className="text-xs font-semibold text-[#38BDF8]">
              {isRtl ? 'كيف نحقّق لك النتيجة بأقل جهد ومخاطرة' : 'How We Deliver Without Friction'}
            </p>
            <h2 className="text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.28] text-white">
              {isRtl ? content.approachTitleAr : content.approachTitleEn}
            </h2>
          </div>

          <div className="gsap-stagger-grid grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {content.approachSteps.map((step) => (
              <div
                key={step.id}
                className="gsap-stagger-item interactive-card-lift rounded-2xl border border-[#94B8E8]/18 dark:border-white/[0.08] bg-[#0D2544]/95 dark:bg-[#0C1322]/95 p-6 sm:p-7 space-y-4 hover:border-[#38BDF8]/45"
              >
                <span className="inline-block font-mono-tabular text-xs font-semibold text-[#38BDF8]">
                  {isRtl ? `المرحلة ${step.step}` : `Phase ${step.step}`}
                </span>
                <h3 className="text-lg font-bold text-[#F8FAFC]">
                  {isRtl ? step.titleAr : step.titleEn}
                </h3>
                <p className="text-sm leading-relaxed text-[#CBD5E1] dark:text-[#94A3B8]">
                  {isRtl ? step.descAr : step.descEn}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
      )}

      {/* SECTION 6: Featured Portfolio Projects (Cool Alabaster / Refined Graphite-Slate — Unobstructed Gallery) */}
      {vis?.projects !== false && publishedProjects.length > 0 && (
        <section
          id="projects"
          className="scroll-mt-20 relative overflow-hidden border-t border-white/[0.06] bg-[#F4F7FB] dark:bg-[#0E1523] py-14 sm:py-20 lg:py-28 text-[#0A1628] dark:text-[#F8FAFC] transition-colors duration-300"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 hidden h-72 dark:block bg-[radial-gradient(ellipse_70%_55%_at_50%_0%,rgba(37,128,245,0.09),transparent_72%)]"
          />
          <TechPattern variant="emblem-blueprint" tone={isDark ? 'dark' : 'light'} intensity="quiet" mask="corners" />
          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="gsap-reveal mb-10 max-w-2xl space-y-3">
              <p className="text-xs font-semibold text-[#1D72E8] dark:text-[#38BDF8]">
                {isRtl ? 'معرض الأعمال والنماذج التنفيذية' : 'Selected Portfolio & Showcases'}
              </p>
              <h2 className="text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.28] text-[#0A1628] dark:text-[#F8FAFC]">
                {isRtl
                  ? 'نماذج من الحلول الرقمية والبنية التحتية التي نبنيها'
                  : 'Digital Platforms & Infrastructure Built for Real Growth'}
              </h2>
            </div>

            <div className="gsap-stagger-grid grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featuredHomeProjects.map((proj) => {
                const deliverables = isRtl
                  ? proj.deliverablesAr || []
                  : proj.deliverablesEn || [];
                const gallery = [proj.imageUrl, ...(proj.galleryUrls || [])].filter(
                  (u, i, arr) => Boolean(u) && arr.indexOf(u) === i
                );

                return (
                  <article
                    key={proj.id}
                    role="link"
                    tabIndex={0}
                    onClick={() => navigate(`/projects/${proj.slug}`)}
                    onKeyDown={(e) => {
                      if (e.target !== e.currentTarget) return;
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        navigate(`/projects/${proj.slug}`);
                      }
                    }}
                    className="gsap-stagger-item interactive-card-lift group cursor-pointer overflow-hidden rounded-2xl border border-[#DFE7F1] dark:border-white/[0.08] bg-white dark:bg-[#141D2E] hover:border-[#1D72E8]/60 dark:hover:border-[#38BDF8]/45 hover:shadow-[0_16px_36px_rgba(10,22,40,0.08)] dark:hover:shadow-[0_22px_46px_rgba(0,0,0,0.48)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D72E8] flex flex-col"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden bg-[#040E1A]">
                      <SafeImage
                        src={proj.imageUrl}
                        alt={isRtl ? proj.titleAr : proj.titleEn}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setLightboxItem({
                            title: isRtl ? proj.titleAr : proj.titleEn,
                            subtitle: isRtl ? proj.summaryAr : proj.summaryEn,
                            category: isRtl ? proj.categoryAr : proj.categoryEn,
                            year: proj.completionYear,
                            client: proj.clientName,
                            images: gallery,
                            caseStudyHref: `/projects/${proj.slug}`,
                          });
                        }}
                        aria-label={isRtl ? 'معاينة سريعة' : 'Quick fullscreen preview'}
                        className="absolute top-3.5 end-3.5 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/20 bg-[#040E1A]/75 text-white hover:bg-[#1D72E8] transition-colors"
                      >
                        <Maximize2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-6 space-y-3">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-xs text-[#5C6F87] dark:text-[#94A3B8]">
                          <span className="font-semibold text-[#1D72E8] dark:text-[#56B4FF]">
                            {isRtl ? proj.categoryAr : proj.categoryEn}
                          </span>
                          {proj.completionYear && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-tabular">{proj.completionYear}</span>
                            </>
                          )}
                        </div>
                        <h3 className="text-lg font-bold text-[#0A1628] dark:text-white group-hover:text-[#1D72E8] dark:group-hover:text-[#7DD3FC] transition-colors">
                          {isRtl ? proj.titleAr : proj.titleEn}
                        </h3>
                        <p className="text-sm text-[#3B4D63] dark:text-[#CBD5E1] line-clamp-2">
                          {isRtl ? proj.summaryAr : proj.summaryEn}
                        </p>
                      </div>
                      {deliverables.length > 0 && (
                        <p className="border-t border-[#DFE7F1]/80 dark:border-white/10 pt-3 text-xs text-[#5C6F87] dark:text-[#94A3B8] line-clamp-1">
                          {deliverables.slice(0, 3).join(' · ')}
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="gsap-reveal mt-10 flex justify-center">
              <a
                href="/projects"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/projects');
                }}
                className="group relative inline-flex items-center justify-center gap-3 overflow-hidden rounded-xl border border-[#1D72E8]/45 bg-gradient-to-b from-[#1D72E8] to-[#124FA8] px-7 py-3.5 text-sm font-bold text-white shadow-[0_12px_30px_rgba(29,114,232,0.32)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_38px_rgba(29,114,232,0.46)] hover:brightness-105 whitespace-nowrap min-h-[48px]"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 translate-x-[-160%] bg-gradient-to-r from-transparent via-white/22 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[160%]"
                />
                <span className="relative z-10">
                  {isRtl
                    ? `عرض جميع المشاريع (${publishedProjects.length})`
                    : `View All Projects (${publishedProjects.length})`}
                </span>
                <span className="relative z-10 inline-flex h-6 w-6 items-center justify-center rounded-lg bg-white/16 transition-transform duration-200 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5">
                  <ArrowIcon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </a>
            </div>
          </div>
        </section>
      )}

      <PortfolioLightbox
        item={lightboxItem}
        isRtl={isRtl}
        onClose={() => setLightboxItem(null)}
        onOpenCaseStudy={(href) => navigate(href)}
      />

      {/* SECTION 7: Clear Digital Platform & Connected Systems Showcase (Obsidian Ink) */}
      {vis?.systems !== false && (
      <section className="relative overflow-hidden border-t border-[#DFE7F1] dark:border-white/[0.06] bg-[#081B33] dark:bg-[#060B15] py-14 sm:py-20 lg:py-28 text-[#F8FAFC]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_70%_50%_at_50%_0%,rgba(29,114,232,0.14),transparent_72%)]"
        />
        <TechPattern variant="circuit-conduit" tone="dark" intensity="standard" mask="edges" />
        <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="gsap-slide-start lg:col-span-6 overflow-hidden rounded-2xl border border-[#94B8E8]/20 dark:border-white/[0.09] bg-[#040E1A] dark:bg-[#0B1220]">
            <SafeImage
              src={
                content.techShowcaseImageUrl &&
                !content.techShowcaseImageUrl.includes('service_ai_infrastructure')
                  ? content.techShowcaseImageUrl
                  : '/src/assets/images/digital_platform_showcase_1796945678659.jpg'
              }
              alt={
                isRtl
                  ? 'منظومة منصات رقمية ومواقع وأنظمة إدارية متكاملة على شاشات حديثة'
                  : 'Modern web platforms, dashboards, and mobile systems across connected screens'
              }
              className="gsap-parallax-frame aspect-[16/10] w-full object-cover"
            />
          </div>

          <div className="gsap-slide-end lg:col-span-6 space-y-6">
            <p className="text-xs font-semibold text-[#56B4FF]">
              {isRtl ? 'منظومة رقمية متكاملة لأعمالك' : 'Connected Digital Ecosystem'}
            </p>
            <h2 className="text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.28] text-white">
              {isRtl
                ? 'منصات إلكترونية وأنظمة ذكية تدير عملك بوضوح من أي شاشة'
                : 'Digital Platforms & Smart Systems Engineered for Every Screen'}
            </h2>
            <p className="text-base leading-relaxed text-[#CBD5E1]">
              {isRtl
                ? 'نطوّر لك منظومة رقمية حقيقية تبدأ من موقعك ومتجرك الإلكتروني، وتمتد إلى الأنظمة الإدارية السحابية والذكاء الاصطناعي والأمن السيبراني—بواجهات سريعة وواضحة تمنحك سيطرة كاملة على أعمالك.'
                : 'We build practical digital ecosystems—from high-converting websites and 24/7 stores to cloud management dashboards, applied AI, and enterprise cybersecurity—so your team operates with clarity from any device.'}
            </p>

            <div className="grid grid-cols-1 gap-4 pt-3 border-t border-white/15 sm:grid-cols-2">
              {[
                {
                  ar: 'المواقع والمتاجر الإلكترونية',
                  en: 'Websites & 24/7 E-Commerce',
                  subAr: 'سرعة عالية وتجربة شراء سلسة على الجوال والكمبيوتر',
                  subEn: 'Fast, responsive storefronts built to convert',
                },
                {
                  ar: 'الأنظمة الإدارية ولوحات التحكم',
                  en: 'Enterprise Systems & Dashboards',
                  subAr: 'تقارير فورية وصلاحيات دقيقة لإدارة الفروع والمبيعات',
                  subEn: 'Live analytics, permissions, and branch workflows',
                },
                {
                  ar: 'الحوسبة السحابية والذكاء الاصطناعي',
                  en: 'Cloud Infrastructure & Applied AI',
                  subAr: 'أتمتة ذكية واستضافة موثوقة قابلة للتوسع المستمر',
                  subEn: 'Smart automation on resilient cloud foundations',
                },
                {
                  ar: 'الأمن السيبراني وحماية البيانات',
                  en: 'Cybersecurity & Data Protection',
                  subAr: 'تشفير، نسخ احتياطي، ومراقبة استباقية لاستمرارية العمل',
                  subEn: 'Encryption, backups, and proactive threat defense',
                },
              ].map((pillar) => (
                <div key={pillar.en} className="pt-2 space-y-1">
                  <p className="text-sm font-bold text-white">
                    {isRtl ? pillar.ar : pillar.en}
                  </p>
                  <p className="text-xs leading-relaxed text-[#94A3B8]">
                    {isRtl ? pillar.subAr : pillar.subEn}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
      )}

      {/* SECTION 8: FAQ Accordion (Crisp Paper / Refined Graphite-Slate — Calm Reading Surface) */}
      {vis?.faq !== false && (
      <section className="relative overflow-hidden border-t border-white/[0.06] bg-white dark:bg-[#0E1523] py-14 sm:py-20 lg:py-24 text-[#0A1628] dark:text-[#F8FAFC] transition-colors duration-300">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 hidden h-64 dark:block bg-[radial-gradient(ellipse_70%_55%_at_50%_0%,rgba(56,189,248,0.07),transparent_72%)]"
        />
        <TechPattern variant="circuit-conduit" tone={isDark ? 'dark' : 'light'} intensity="quiet" mask="edges" />
        <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="gsap-reveal space-y-3 mb-10">
            <p className="type-eyebrow text-[#1D72E8] dark:text-[#38BDF8]">
              {isRtl ? 'استيضاحات سريعة' : 'Frequently Asked Questions'}
            </p>
            <h2 className="text-[clamp(1.75rem,2.8vw,2.3rem)] font-bold text-[#0A1628] dark:text-[#F8FAFC]">
              {isRtl ? 'الأسئلة الشائعة' : 'Common Questions'}
            </h2>
          </div>

          <div className="divide-y divide-[#DFE7F1] dark:divide-white/[0.08] rounded-2xl border border-[#DFE7F1] dark:border-white/[0.08] bg-[#F8FAFD] dark:bg-[#131B2B]/90 px-5 sm:px-7">
            {publishedFaqs.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div key={faq.id} className="py-4">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    className="flex w-full items-center justify-between gap-4 py-2 text-start text-base font-semibold text-[#0A1628] dark:text-[#F8FAFC] hover:text-[#1D72E8] dark:hover:text-[#38BDF8] transition-colors min-h-[44px] cursor-pointer"
                  >
                    <span>{isRtl ? faq.questionAr : faq.questionEn}</span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-[#64748B] dark:text-[#94A3B8] transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#1D72E8] dark:text-[#38BDF8]' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <p className="pt-2 pb-2 text-sm leading-relaxed text-[#3B4D63] dark:text-[#B4C2D6] max-w-[70ch]">
                      {isRtl ? faq.answerAr : faq.answerEn}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
      )}

      {vis?.faq !== false && vis?.startProject !== false && (
      <WaveDivider
        topColor={isDark ? '#0E1523' : '#FFFFFF'}
        bottomColor={isDark ? '#050911' : '#040E1A'}
        accentColor="#38BDF8"
        flip={!isRtl}
      />
      )}

      {/* SECTION 9: Unified Finale — Invest in Your Digital Presence + Mandatory WhatsApp Project Starter */}
      {vis?.startProject !== false && (
      <section
        id="start-project"
        className="scroll-mt-24 relative overflow-hidden bg-[#07182E] dark:bg-[#081222] pt-14 pb-16 sm:py-20 lg:py-28 text-white"
      >
        <SafeImage
          src={content.ctaBackdropUrl || '/src/assets/images/cta_tech_horizon_1796781055521.jpg'}
          alt={isRtl ? 'واجهة تقنية متقدمة' : 'Advanced Technology architectural horizon'}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.12] mix-blend-luminosity"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#07182E]/90 via-[#07182E]/84 to-[#07182E] dark:from-[#081222]/92 dark:via-[#081222]/84 dark:to-[#081222]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_70%_50%_at_50%_0%,rgba(29,114,232,0.18),transparent_72%)]"
        />
        <TechPattern variant="rack-topology" tone="dark" intensity="standard" mask="corners" />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Unified Executive Pitch Column (Merged CTA Banner) */}
            <div className="gsap-reveal lg:col-span-5 space-y-6">
              <p className="text-xs font-semibold text-[#56B4FF]">
                {isRtl ? 'ابدأ العمل معنا الآن' : 'Start Working With Us'}
              </p>
              <h2 className="text-[clamp(1.85rem,3.2vw,2.75rem)] font-bold leading-[1.24] text-white">
                {isRtl ? content.ctaTitleAr : content.ctaTitleEn}
              </h2>
              <p className="text-base leading-relaxed text-[#CBD5E1]">
                {isRtl ? content.ctaSubtitleAr : content.ctaSubtitleEn}
              </p>

              <ul className="space-y-3 border-t border-white/12 pt-5 text-sm text-[#E2E8F0]">
                {[
                  {
                    ar: 'تحويل فوري لطلبك إلى محادثة واتساب مباشرة مع فريق التنفيذ',
                    en: 'Direct instant transfer into WhatsApp with our engineering team',
                  },
                  {
                    ar: 'خطة واضحة للمراحل والمخرجات قبل بدء العمل',
                    en: 'Clear deliverables and milestone plan prior to kickoff',
                  },
                  {
                    ar: 'حلول مصممة بعناية للشركات الناشئة والمؤسسات الكبرى',
                    en: 'Tailored solutions for startups, SMEs, and enterprises',
                  },
                ].map((point) => (
                  <li key={point.en} className="flex items-start gap-2.5">
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#56B4FF]"
                      aria-hidden="true"
                    />
                    <span>{isRtl ? point.ar : point.en}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() =>
                    openAdvisorWithPrompt(
                      isRtl
                        ? 'أحتاج مساعدتك في تخطيط مشروعي التقني واختيار أفضل الحلول قبل البدء عبر واتساب.'
                        : 'Help me plan my technology project and choose the best solution before starting on WhatsApp.'
                    )
                  }
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#7DD3FC] hover:text-white transition-colors min-h-[44px] cursor-pointer"
                >
                  <Sparkles className="h-4 w-4 shrink-0 text-[#56B4FF]" aria-hidden="true" />
                  <span>
                    {isRtl
                      ? 'تحتاج تصوراً تقنياً أولاً؟ تحدّث مع المستشار الذكي AI'
                      : 'Need a blueprint first? Plan with our AI Advisor'}
                  </span>
                </button>
              </div>
            </div>

            {/* Harmonized Obsidian-Cobalt Mandatory Project Starter Form */}
            <div id="start-project-form" className="scroll-mt-28 lg:col-span-7">
              <div
                className={`gsap-reveal rounded-2xl border bg-[#081B33]/92 dark:bg-[#0C1424]/95 p-6 sm:p-8 backdrop-blur-md space-y-6 transition-all duration-500 ${
                  formHighlighted
                    ? 'border-[#56B4FF] ring-2 ring-[#56B4FF]/45 shadow-[0_0_48px_rgba(56,189,248,0.34),0_24px_64px_rgba(0,0,0,0.62)]'
                    : 'border-[#56B4FF]/28 dark:border-white/[0.1] shadow-[0_24px_64px_rgba(0,0,0,0.62)]'
                }`}
              >
                <div className="space-y-1 border-b border-white/10 pb-4">
                  <h3 className="text-lg sm:text-xl font-bold text-white">
                    {isRtl
                      ? 'جهّز تفاصيل مشروعك وانطلق مباشرة إلى واتساب'
                      : 'Configure Your Project & Launch Directly on WhatsApp'}
                  </h3>
                  <p className="text-xs text-[#94A3B8]">
                    {isRtl
                      ? 'يرجى تعبئة جميع الحقول الإلزامية (*) لتصلك استجابة دقيقة وسريعة من فريقنا.'
                      : 'All fields marked with (*) are required so our team can respond accurately.'}
                  </p>
                </div>

                {/* 01. Mandatory Popover Dropdown for Project Type */}
                <div ref={dropdownRef} className="relative space-y-1.5">
                  <label
                    htmlFor="project-type-trigger"
                    className="block text-xs font-semibold text-[#E2E8F0]"
                  >
                    {isRtl ? 'نوع المشروع / الخدمة المطلوبة *' : 'Project Type / Service *'}
                  </label>
                  <button
                    id="project-type-trigger"
                    ref={serviceTriggerRef}
                    type="button"
                    role="combobox"
                    aria-expanded={serviceDropdownOpen}
                    aria-haspopup="listbox"
                    aria-controls="project-type-listbox"
                    aria-invalid={Boolean(starterErrors.service)}
                    onClick={() => setServiceDropdownOpen((prev) => !prev)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-start text-sm transition-colors min-h-[48px] cursor-pointer ${
                      starterErrors.service
                        ? 'border-[#FB7185] bg-[#040E1A]/90 text-white'
                        : serviceDropdownOpen
                        ? 'border-[#56B4FF] bg-[#040E1A] text-white'
                        : 'border-[#94B8E8]/25 bg-[#040E1A]/80 text-white hover:border-[#56B4FF]/60'
                    }`}
                  >
                    <span
                      className={`truncate ${
                        selectedServiceLabel ? 'font-semibold text-white' : 'text-[#94A3B8]'
                      }`}
                    >
                      {selectedServiceLabel ||
                        (isRtl
                          ? 'اختر نوع المشروع من القائمة المنبثقة...'
                          : 'Select your project type from the menu...')}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#56B4FF] transition-transform duration-200 ${
                        serviceDropdownOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {serviceDropdownOpen && (
                    <div
                      id="project-type-listbox"
                      role="listbox"
                      aria-label={isRtl ? 'قائمة الخدمات المتاحة' : 'Available Services'}
                      className="dropdown-pop-in absolute inset-x-0 top-full z-30 mt-2 max-h-[55vh] sm:max-h-72 overflow-y-auto rounded-xl border border-[#56B4FF]/40 bg-[#040E1A] p-1.5 shadow-[0_22px_54px_rgba(2,8,18,0.88)]"
                    >
                      {publishedServices.map((srv, idx) => {
                        const active = selectedServiceSlug === srv.slug;
                        return (
                          <button
                            key={srv.id}
                            type="button"
                            role="option"
                            aria-selected={active}
                            onClick={() => {
                              setSelectedServiceSlug(srv.slug);
                              setStarterErrors((prev) => ({ ...prev, service: undefined }));
                              setServiceDropdownOpen(false);
                            }}
                            className={`flex w-full items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 text-start transition-colors min-h-[44px] cursor-pointer ${
                              active
                                ? 'bg-[#1D72E8]/25 text-white'
                                : 'text-[#CBD5E1] hover:bg-[#0D2544] hover:text-white'
                            }`}
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <span className="font-mono-tabular text-[11px] font-semibold text-[#56B4FF] shrink-0">
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              <span className="truncate text-xs sm:text-sm font-medium">
                                {isRtl ? srv.titleAr : srv.titleEn}
                              </span>
                            </span>
                            {active && (
                              <Check className="h-4 w-4 shrink-0 text-[#56B4FF]" aria-hidden="true" />
                            )}
                          </button>
                        );
                      })}

                      <div className="my-1 border-t border-white/10" />
                      <button
                        type="button"
                        role="option"
                        aria-selected={selectedServiceSlug === 'custom-multi'}
                        onClick={() => {
                          setSelectedServiceSlug('custom-multi');
                          setStarterErrors((prev) => ({ ...prev, service: undefined }));
                          setServiceDropdownOpen(false);
                        }}
                        className={`flex w-full items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 text-start transition-colors min-h-[44px] cursor-pointer ${
                          selectedServiceSlug === 'custom-multi'
                            ? 'bg-[#1D72E8]/25 text-white'
                            : 'text-[#CBD5E1] hover:bg-[#0D2544] hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono-tabular text-[11px] font-semibold text-[#56B4FF] shrink-0">
                            09
                          </span>
                          <span className="truncate text-xs sm:text-sm font-medium">
                            {isRtl
                              ? 'مشروع متكامل (أكثر من خدمة)'
                              : 'Integrated Custom Project (Multi-Service)'}
                          </span>
                        </span>
                        {selectedServiceSlug === 'custom-multi' && (
                          <Check className="h-4 w-4 shrink-0 text-[#56B4FF]" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  )}

                  {starterErrors.service && (
                    <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FDA4AF]">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{starterErrors.service}</span>
                    </p>
                  )}
                </div>

                {/* 02 & 03. Mandatory Full Name & Organization */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block space-y-1.5 text-xs">
                    <span className="font-semibold text-[#E2E8F0]">
                      {isRtl ? 'الاسم الكامل *' : 'Full Name *'}
                    </span>
                    <input
                      ref={starterNameRef}
                      type="text"
                      required
                      aria-invalid={Boolean(starterErrors.name)}
                      value={starterName}
                      onChange={(e) => {
                        setStarterName(e.target.value);
                        if (starterErrors.name) {
                          setStarterErrors((prev) => ({ ...prev, name: undefined }));
                        }
                      }}
                      placeholder={isRtl ? 'مثال: م. أحمد السالمي' : 'e.g., Ahmed Al-Salmi'}
                      className={`w-full rounded-xl border bg-[#040E1A]/85 px-3.5 py-2.5 text-sm text-white placeholder:text-[#64748B] focus:outline-none min-h-[46px] ${
                        starterErrors.name
                          ? 'border-[#FB7185] focus:border-[#FB7185]'
                          : 'border-[#94B8E8]/25 focus:border-[#56B4FF]'
                      }`}
                    />
                    {starterErrors.name && (
                      <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FDA4AF]">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{starterErrors.name}</span>
                      </p>
                    )}
                  </label>

                  <label className="block space-y-1.5 text-xs">
                    <span className="font-semibold text-[#E2E8F0]">
                      {isRtl ? 'الجهة / الشركة / النشاط *' : 'Organization / Company *'}
                    </span>
                    <input
                      ref={starterOrgRef}
                      type="text"
                      required
                      aria-invalid={Boolean(starterErrors.organization)}
                      value={starterOrg}
                      onChange={(e) => {
                        setStarterOrg(e.target.value);
                        if (starterErrors.organization) {
                          setStarterErrors((prev) => ({ ...prev, organization: undefined }));
                        }
                      }}
                      placeholder={
                        isRtl ? 'مثال: شركة النخبة للتجارة' : 'e.g., Horizon Trading Co.'
                      }
                      className={`w-full rounded-xl border bg-[#040E1A]/85 px-3.5 py-2.5 text-sm text-white placeholder:text-[#64748B] focus:outline-none min-h-[46px] ${
                        starterErrors.organization
                          ? 'border-[#FB7185] focus:border-[#FB7185]'
                          : 'border-[#94B8E8]/25 focus:border-[#56B4FF]'
                      }`}
                    />
                    {starterErrors.organization && (
                      <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FDA4AF]">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{starterErrors.organization}</span>
                      </p>
                    )}
                  </label>
                </div>

                {/* 04. Mandatory Brief Project Description */}
                <label className="block space-y-1.5 text-xs">
                  <span className="font-semibold text-[#E2E8F0]">
                    {isRtl ? 'نبذة مختصرة عن المشروع المطلوب *' : 'Short Project Brief *'}
                  </span>
                  <textarea
                    ref={starterBriefRef}
                    required
                    rows={3}
                    aria-invalid={Boolean(starterErrors.brief)}
                    value={starterBrief}
                    onChange={(e) => {
                      setStarterBrief(e.target.value);
                      if (starterErrors.brief) {
                        setStarterErrors((prev) => ({ ...prev, brief: undefined }));
                      }
                    }}
                    placeholder={
                      isRtl
                        ? 'مثال: نحتاج متجراً إلكترونياً مرتبطاً بنظام الفواتير والمخزون لفرعين مع عرض منظم للمنتجات...'
                        : 'e.g., We need a 24/7 online store integrated with invoicing and inventory across two branches...'
                    }
                    className={`w-full rounded-xl border bg-[#040E1A]/85 px-3.5 py-2.5 text-sm text-white placeholder:text-[#64748B] focus:outline-none ${
                      starterErrors.brief
                        ? 'border-[#FB7185] focus:border-[#FB7185]'
                        : 'border-[#94B8E8]/25 focus:border-[#56B4FF]'
                    }`}
                  />
                  {starterErrors.brief && (
                    <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FDA4AF]">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{starterErrors.brief}</span>
                    </p>
                  )}
                </label>

                {/* Single Focused Primary CTA -> Direct WhatsApp */}
                <div className="border-t border-white/10 pt-5">
                  <a
                    href={whatsappStarterUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleWhatsAppStartClick}
                    className="group relative inline-flex w-full items-center justify-center gap-2.5 overflow-hidden rounded-xl border border-[#7DD3FC]/45 bg-gradient-to-b from-[#2580F5] to-[#1354B5] px-5 sm:px-7 py-3.5 text-center text-xs sm:text-sm font-bold text-white shadow-[0_10px_30px_rgba(29,114,232,0.42)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_38px_rgba(56,189,248,0.5)] hover:brightness-105 min-h-[50px]"
                  >
                    <MessageCircle className="h-5 w-5 shrink-0 text-[#BAE6FD]" aria-hidden="true" />
                    <span>
                      {isRtl ? 'ابدأ المحادثة عبر واتساب الآن' : 'Start WhatsApp Chat Now'}
                    </span>
                    <ArrowIcon
                      className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5"
                      aria-hidden="true"
                    />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      )}

      {/* Matching Section Wave Transition + Airy Space + Opening Footer Wave (Same Rhythm as Upper Sections) */}
      {vis?.startProject !== false && (
        <>
          <WaveDivider
            topColor={isDark ? '#081222' : '#07182E'}
            bottomColor={isDark ? '#0B111C' : '#F4F7FB'}
            accentColor="#38BDF8"
            flip={isRtl}
          />
          <div
            aria-hidden="true"
            className="h-10 sm:h-16 w-full bg-[#F4F7FB] dark:bg-[#0B111C]"
          />
          <WaveDivider
            topColor={isDark ? '#0B111C' : '#F4F7FB'}
            bottomColor={isDark ? '#02050B' : '#020914'}
            accentColor="#38BDF8"
            flip={!isRtl}
          />
        </>
      )}
    </div>
  );
};
