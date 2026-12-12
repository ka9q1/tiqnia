import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, FolderOpen, Maximize2, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TechPattern, WaveDivider } from '../components/backgrounds/TechPatterns';
import { SafeImage } from '../components/common/SafeImage';
import {
  PortfolioLightbox,
  type LightboxItem,
} from '../components/portfolio/PortfolioLightbox';
import type { ProjectCategorySlug, ProjectItem } from '../types/cms';

const FILTER_TABS: {
  id: 'all' | ProjectCategorySlug;
  ar: string;
  en: string;
}[] = [
  { id: 'all', ar: 'جميع التخصصات', en: 'All Works' },
  { id: 'software', ar: 'المواقع والأنظمة', en: 'Web & Systems' },
  { id: 'infrastructure', ar: 'الشبكات والبنية التحتية', en: 'Networks & Infra' },
  { id: 'surveillance', ar: 'المراقبة وIoT', en: 'Surveillance & IoT' },
  { id: 'cloud-security', ar: 'السحابة والأمن السيبراني', en: 'Cloud & Security' },
  { id: 'intelligence', ar: 'الذكاء الاصطناعي', en: 'AI & Automation' },
];

function collectProjectImages(project: ProjectItem): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];
  if (project.imageUrl) {
    seen.add(project.imageUrl);
    ordered.push(project.imageUrl);
  }
  (project.galleryUrls || []).forEach((u) => {
    if (u && !seen.has(u)) {
      seen.add(u);
      ordered.push(u);
    }
  });
  return ordered;
}

export const ProjectsPage: React.FC = () => {
  const { lang, navigate, projects, services, isDark } = useApp();
  const isRtl = lang === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const [categoryFilter, setCategoryFilter] = useState<'all' | ProjectCategorySlug>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [lightboxItem, setLightboxItem] = useState<LightboxItem | null>(null);

  const published = useMemo(() => {
    return projects
      .filter((p) => p.isPublished)
      .sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)));
  }, [projects]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return published.filter((p) => {
      const catMatch =
        categoryFilter === 'all' || (p.categorySlug || 'software') === categoryFilter;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        p.titleAr.toLowerCase().includes(q) ||
        p.titleEn.toLowerCase().includes(q) ||
        p.summaryAr.toLowerCase().includes(q) ||
        p.summaryEn.toLowerCase().includes(q) ||
        (p.clientName || '').toLowerCase().includes(q)
      );
    });
  }, [published, categoryFilter, searchQuery]);

  const openProjectLightbox = (proj: ProjectItem, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setLightboxItem({
      title: isRtl ? proj.titleAr : proj.titleEn,
      subtitle: isRtl ? proj.summaryAr : proj.summaryEn,
      category: isRtl ? proj.categoryAr : proj.categoryEn,
      year: proj.completionYear,
      client: proj.clientName,
      images: collectProjectImages(proj),
      caseStudyHref: `/projects/${proj.slug}`,
    });
  };

  // Highlight core technical domains strictly mapped to real company capabilities when no public works are published yet
  const domainBlueprints = useMemo(() => services.filter((s) => s.isPublished).slice(0, 4), [services]);

  return (
    <div>
      {/* Dark Architectural Header */}
      <section className="surface-dark surface-dark-depth relative overflow-hidden bg-[#040E1A] dark:bg-[#060A13] py-14 sm:py-20 text-white">
        <TechPattern variant="emblem-blueprint" tone="dark" intensity="rich" mask="corners" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-4">
          <p className="type-eyebrow text-[#38BDF8]">
            {isRtl ? 'معرض الأعمال ودراسات الحالة' : 'Portfolio & Case Studies'}
          </p>
          <h1 className="text-[clamp(2rem,3.6vw,3rem)] font-bold">
            {isRtl ? 'معرض الأعمال والمشاريع' : 'Portfolio & Showcase Projects'}
          </h1>
          <p className="max-w-2xl text-base text-[#CBD5E1] dark:text-[#94A3B8]">
            {isRtl
              ? 'استعرض نماذج من حلولنا في المواقع والمتاجر الإلكترونية، الأنظمة الإدارية، الشبكات والمراقبة، والذكاء الاصطناعي — مع إمكانية التعديل والإضافة الكاملة من لوحة التحكم.'
              : 'Explore our solutions across websites, 24/7 e-commerce, management systems, networks, surveillance, and AI—fully customizable from the Admin Dashboard.'}
          </p>
        </div>
      </section>

      <WaveDivider
        topColor={isDark ? '#060A13' : '#040E1A'}
        bottomColor={isDark ? '#0E1523' : '#F4F7FB'}
        accentColor="#38BDF8"
        flip={isRtl}
      />

      <section className="relative overflow-hidden bg-[#F4F7FB] dark:bg-[#0E1523] py-12 sm:py-18 text-[#0A1628] dark:text-[#F8FAFC] transition-colors duration-300">
        <TechPattern variant="security-mesh" tone={isDark ? 'dark' : 'light'} intensity="quiet" mask="edges" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
          {published.length === 0 ? (
            <div className="space-y-12">
              <div className="mx-auto max-w-4xl rounded-2xl border border-[#DFE7F1] dark:border-white/[0.08] bg-white dark:bg-[#141D2E] p-6 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 sm:gap-8">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F4F7FB] dark:bg-[#0E1523] border border-[#DFE7F1] dark:border-white/[0.08] text-[#1D72E8] dark:text-[#38BDF8]">
                    <FolderOpen className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-2">
                    <h2 className="text-xl font-bold text-[#0A1628] dark:text-white">
                      {isRtl ? 'لا توجد مشاريع منشورة حالياً' : 'No Published Projects Yet'}
                    </h2>
                    <p className="text-sm leading-relaxed text-[#3B4D63] dark:text-[#94A3B8] max-w-2xl">
                      {isRtl
                        ? 'يمكن لفريق الإدارة إضافة المشاريع وصورها ونشرها مباشرة من لوحة التحكم في أي وقت.'
                        : 'Administrators can add, edit, and publish project galleries directly from the Admin Dashboard at any time.'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => navigate('/contact')}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#1D72E8] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#155CC0] transition-colors min-h-[42px]"
                  >
                    <span>{isRtl ? 'اطلب مشروعك الآن' : 'Start Your Project'}</span>
                    <ArrowIcon className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Architectural Capabilities Blueprint Preview */}
              {domainBlueprints.length > 0 && (
                <div className="space-y-6">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <p className="type-eyebrow text-[#1D72E8]">
                        {isRtl ? 'نطاقات التنفيذ المعتمدة' : 'Core Delivery Domains'}
                      </p>
                      <h3 className="text-2xl font-bold text-[#0A1628]">
                        {isRtl
                          ? 'تعرّف على الحلول التي ننفذها قبل تصفح المشاريع'
                          : 'Engineering Disciplines Ready for Deployment'}
                      </h3>
                    </div>
                    <a
                      href="/services"
                      onClick={(e) => {
                        e.preventDefault();
                        navigate('/services');
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D72E8] hover:underline"
                    >
                      <span>{isRtl ? 'جميع الخدمات الثمان' : 'Explore All 8 Services'}</span>
                      <ArrowIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>

                  <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
                    {domainBlueprints.map((srv, idx) => {
                      const isWide = idx === 0 || idx === 3;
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
                          className={`group cursor-pointer overflow-hidden rounded-2xl border border-[#DFE7F1] bg-white transition-colors hover:border-[#1D72E8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D72E8] flex flex-col ${
                            isWide ? 'md:col-span-7' : 'md:col-span-5'
                          }`}
                        >
                          <div className="relative aspect-[16/9] overflow-hidden bg-[#040E1A]">
                            <SafeImage
                              src={srv.imageUrl}
                              alt={isRtl ? srv.titleAr : srv.titleEn}
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                            />
                            <div
                              aria-hidden="true"
                              className="absolute inset-0 bg-gradient-to-t from-[#040E1A]/80 via-transparent to-transparent"
                            />
                            <span className="absolute bottom-4 start-5 font-mono-tabular text-xs font-semibold text-[#56B4FF]">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                          </div>
                          <div className="p-6 space-y-2">
                            <h4 className="text-lg font-bold text-[#0A1628] group-hover:text-[#1D72E8] transition-colors">
                              {isRtl ? srv.titleAr : srv.titleEn}
                            </h4>
                            <p className="text-sm text-[#3B4D63] line-clamp-2">
                              {isRtl ? srv.shortDescAr : srv.shortDescEn}
                            </p>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Filter Tabs + Search Bar */}
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex w-full sm:inline-flex sm:w-auto flex-wrap items-center gap-1.5 rounded-xl border border-[#DFE7F1] dark:border-white/[0.08] bg-white dark:bg-[#141D2E] p-1.5">
                  {FILTER_TABS.map((tab) => {
                    const active = categoryFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setCategoryFilter(tab.id)}
                        className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[38px] ${
                          active
                            ? 'bg-[#040E1A] dark:bg-[#1D72E8] text-white'
                            : 'text-[#3B4D63] dark:text-[#94A3B8] hover:text-[#0A1628] dark:hover:text-white hover:bg-[#F4F7FB] dark:hover:bg-white/5'
                        }`}
                      >
                        {isRtl ? tab.ar : tab.en}
                      </button>
                    );
                  })}
                </div>

                <div className="relative w-full lg:w-72">
                  <Search
                    className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3.5 h-4 w-4 text-[#5C6F87] dark:text-[#7C8EA6]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={isRtl ? 'ابحث باسم المشروع أو العميل...' : 'Search project or client...'}
                    className="w-full rounded-xl border border-[#DFE7F1] dark:border-white/[0.08] bg-white dark:bg-[#141D2E] ps-10 pe-4 py-2.5 text-sm text-[#0A1628] dark:text-white placeholder:text-[#64748B] dark:placeholder:text-[#64748B] focus:border-[#1D72E8] dark:focus:border-[#38BDF8] focus:outline-none min-h-[42px]"
                  />
                </div>
              </div>

              {filtered.length === 0 ? (
                <div className="rounded-2xl border border-[#DFE7F1] dark:border-white/[0.08] bg-white dark:bg-[#141D2E] p-12 text-center space-y-3">
                  <p className="text-base font-bold text-[#0A1628] dark:text-white">
                    {isRtl ? 'لا توجد مشاريع مطابقة لهذا التصفية' : 'No projects match this filter'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryFilter('all');
                      setSearchQuery('');
                    }}
                    className="text-xs font-semibold text-[#1D72E8] dark:text-[#56B4FF] hover:underline"
                  >
                    {isRtl ? 'إعادة ضبط الفلتر' : 'Reset filters'}
                  </button>
                </div>
              ) : (
                /* Asymmetric Dynamic Bento Portfolio Grid */
                <div className="grid grid-cols-1 gap-7 md:grid-cols-12">
                  {filtered.map((proj, idx) => {
                    const isSpotlight =
                      filtered.length > 1 && (idx === 0 || (idx % 4 === 0 && Boolean(proj.isFeatured)));
                    const deliverables = isRtl
                      ? proj.deliverablesAr || []
                      : proj.deliverablesEn || [];
                    const imgCount = collectProjectImages(proj).length;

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
                        className={`group cursor-pointer overflow-hidden rounded-2xl border border-[#DFE7F1] dark:border-white/[0.08] bg-white dark:bg-[#141D2E] hover:border-[#1D72E8] dark:hover:border-[#38BDF8]/45 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D72E8] transition-colors flex flex-col ${
                          isSpotlight
                            ? 'md:col-span-7 lg:col-span-8'
                            : filtered.length === 1
                            ? 'md:col-span-12'
                            : idx === 1
                            ? 'md:col-span-5 lg:col-span-4'
                            : 'md:col-span-6'
                        }`}
                      >
                        <div
                          className={`relative overflow-hidden bg-[#040E1A] ${
                            isSpotlight ? 'aspect-[16/9]' : 'aspect-[4/3]'
                          }`}
                        >
                          <SafeImage
                            src={proj.imageUrl}
                            alt={isRtl ? proj.titleAr : proj.titleEn}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-gradient-to-t from-[#040E1A]/65 via-transparent to-transparent"
                          />
                          <button
                            type="button"
                            onClick={(e) => openProjectLightbox(proj, e)}
                            aria-label={isRtl ? 'معاينة بملء الشاشة' : 'Fullscreen preview'}
                            className="absolute top-4 end-4 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 bg-[#040E1A]/75 text-white hover:bg-[#1D72E8] hover:border-[#1D72E8] transition-colors"
                          >
                            <Maximize2 className="h-4 w-4" />
                          </button>

                          {imgCount > 1 && (
                            <span className="absolute bottom-3.5 end-4 font-mono-tabular text-[11px] font-semibold text-white/90">
                              {imgCount} {isRtl ? 'صور' : 'photos'}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-1 flex-col justify-between p-6 sm:p-7 space-y-4">
                          <div className="space-y-2.5">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C6F87] dark:text-[#94A3B8]">
                              <span className="font-semibold text-[#1D72E8] dark:text-[#56B4FF]">
                                {isRtl ? proj.categoryAr : proj.categoryEn}
                              </span>
                              {proj.completionYear && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono-tabular">{proj.completionYear}</span>
                                </>
                              )}
                              {proj.clientName && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{proj.clientName}</span>
                                </>
                              )}
                            </div>

                            <h2 className="text-xl font-bold text-[#0A1628] dark:text-white group-hover:text-[#1D72E8] dark:group-hover:text-[#7DD3FC] transition-colors">
                              {isRtl ? proj.titleAr : proj.titleEn}
                            </h2>

                            <p className="text-sm leading-relaxed text-[#3B4D63] dark:text-[#CBD5E1] line-clamp-2">
                              {isRtl ? proj.summaryAr : proj.summaryEn}
                            </p>
                          </div>

                          <div className="space-y-3 pt-2 border-t border-[#DFE7F1]/80 dark:border-white/10">
                            {deliverables.length > 0 && (
                              <p className="text-xs text-[#5C6F87] dark:text-[#94A3B8] line-clamp-1">
                                {deliverables.slice(0, 3).join(' · ')}
                              </p>
                            )}
                            <div className="flex items-center justify-between text-xs font-semibold text-[#1D72E8] dark:text-[#56B4FF]">
                              <span className="inline-flex items-center gap-1.5">
                                <span>{isRtl ? 'عرض دراسة الحالة' : 'Inspect Case Study'}</span>
                                <ArrowIcon className="h-3.5 w-3.5" aria-hidden="true" />
                              </span>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      <PortfolioLightbox
        item={lightboxItem}
        isRtl={isRtl}
        onClose={() => setLightboxItem(null)}
        onOpenCaseStudy={(href) => navigate(href)}
      />
    </div>
  );
};

export const ProjectDetailPage: React.FC<{ slug: string }> = ({ slug }) => {
  const { lang, navigate, projects } = useApp();
  const isRtl = lang === 'ar';
  const project = projects.find((p) => p.slug === slug && p.isPublished);
  const BackIcon = isRtl ? ArrowRight : ArrowLeft;
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const [lightboxItem, setLightboxItem] = useState<LightboxItem | null>(null);

  if (!project) {
    return (
      <section className="relative overflow-hidden bg-[#F4F7FB] dark:bg-[#0E1523] py-24">
        <div className="relative z-10 mx-auto max-w-4xl px-4 text-center space-y-5">
          <h1 className="text-2xl font-bold text-[#0A1628] dark:text-white">
            {isRtl ? 'المشروع غير متاح' : 'Project Not Found'}
          </h1>
          <button
            type="button"
            onClick={() => navigate('/projects')}
            className="rounded-lg bg-[#040E1A] dark:bg-[#1D72E8] px-5 py-2.5 text-sm font-semibold text-white"
          >
            {isRtl ? 'العودة إلى المشاريع' : 'Back to Projects'}
          </button>
        </div>
      </section>
    );
  }

  const allImages = collectProjectImages(project);
  const deliverables = isRtl ? project.deliverablesAr || [] : project.deliverablesEn || [];
  const impactText = isRtl ? project.impactSummaryAr : project.impactSummaryEn;

  const openGalleryAt = (initialIndex: number) => {
    setLightboxItem({
      title: isRtl ? project.titleAr : project.titleEn,
      subtitle: isRtl ? project.summaryAr : project.summaryEn,
      category: isRtl ? project.categoryAr : project.categoryEn,
      year: project.completionYear,
      client: project.clientName,
      images: allImages,
      initialIndex,
    });
  };

  return (
    <section className="relative overflow-hidden bg-[#F4F7FB] dark:bg-[#0E1523] py-16 text-[#0A1628] dark:text-[#F8FAFC] transition-colors duration-300">
      <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-10">
        <a
          href="/projects"
          onClick={(e) => {
            e.preventDefault();
            navigate('/projects');
          }}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#1D72E8] dark:text-[#56B4FF]"
        >
          <BackIcon className="h-4 w-4" aria-hidden="true" />
          <span>{isRtl ? 'العودة لمعرض المشاريع' : 'Back to Portfolio'}</span>
        </a>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C6F87] dark:text-[#94A3B8]">
            <span className="font-semibold text-[#1D72E8] dark:text-[#56B4FF]">
              {isRtl ? project.categoryAr : project.categoryEn}
            </span>
            {project.completionYear && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">{project.completionYear}</span>
              </>
            )}
            {project.clientName && (
              <>
                <span aria-hidden="true">·</span>
                <span>{project.clientName}</span>
              </>
            )}
          </div>
          <h1 className="text-[clamp(1.9rem,3.4vw,2.75rem)] font-bold leading-tight text-[#0A1628] dark:text-white">
            {isRtl ? project.titleAr : project.titleEn}
          </h1>
          <p className="text-base leading-relaxed text-[#3B4D63] dark:text-[#CBD5E1]">
            {isRtl ? project.summaryAr : project.summaryEn}
          </p>
        </div>

        {/* Cover & Clickable Lightbox Trigger */}
        <div className="space-y-3">
          <div
            role="button"
            tabIndex={0}
            aria-label={isRtl ? 'تكبير صورة المشروع' : 'Inspect project image fullscreen'}
            onClick={() => openGalleryAt(0)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openGalleryAt(0);
              }
            }}
            className="group relative cursor-zoom-in overflow-hidden rounded-2xl border border-[#DFE7F1] dark:border-[#38BDF8]/20 bg-[#040E1A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D72E8]"
          >
            <SafeImage
              src={project.imageUrl}
              alt={isRtl ? project.titleAr : project.titleEn}
              className="aspect-[16/9] w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
            />
            <span className="absolute bottom-4 end-4 inline-flex items-center gap-2 rounded-lg border border-white/20 bg-[#040E1A]/80 px-3 py-1.5 text-xs font-semibold text-white">
              <Maximize2 className="h-3.5 w-3.5 text-[#56B4FF]" />
              <span>{isRtl ? 'تكبير الصورة' : 'Inspect Fullscreen'}</span>
            </span>
          </div>

          {allImages.length > 1 && (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
              {allImages.map((imgSrc, i) => (
                <button
                  key={`${imgSrc}-${i}`}
                  type="button"
                  onClick={() => openGalleryAt(i)}
                  className="overflow-hidden rounded-xl border border-[#DFE7F1] dark:border-slate-700/75 bg-white dark:bg-[#1B2437] hover:border-[#1D72E8] transition-colors"
                >
                  <SafeImage
                    src={imgSrc}
                    alt={`${isRtl ? project.titleAr : project.titleEn} ${i + 1}`}
                    className="aspect-[4/3] w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {impactText && (
          <div className="rounded-xl border border-[#C8D5E6] dark:border-white/[0.08] bg-white dark:bg-[#141D2E] p-6 space-y-1.5">
            <p className="type-eyebrow text-[#1D72E8] dark:text-[#38BDF8]">
              {isRtl ? 'الأثر والنتيجة التشغيلية' : 'Operational Outcome'}
            </p>
            <p className="text-sm sm:text-base font-medium text-[#0A1628] dark:text-[#F8FAFC]">{impactText}</p>
          </div>
        )}

        {(project.challengeAr || project.solutionAr) && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {project.challengeAr && (
              <div className="rounded-2xl border border-[#DFE7F1] dark:border-white/[0.08] bg-white dark:bg-[#141D2E] p-7 space-y-2.5">
                <h2 className="text-base font-bold text-[#0A1628] dark:text-[#F8FAFC]">
                  {isRtl ? 'التحدي التشغيلي' : 'Operational Challenge'}
                </h2>
                <p className="text-sm leading-[1.8] text-[#3B4D63] dark:text-[#B4C2D6]">
                  {isRtl ? project.challengeAr : project.challengeEn}
                </p>
              </div>
            )}
            {project.solutionAr && (
              <div className="rounded-2xl border border-[#DFE7F1] dark:border-white/[0.08] bg-white dark:bg-[#141D2E] p-7 space-y-2.5">
                <h2 className="text-base font-bold text-[#0A1628] dark:text-[#F8FAFC]">
                  {isRtl ? 'الحل الهندسي والتنفيذ' : 'Engineering Solution'}
                </h2>
                <p className="text-sm leading-[1.8] text-[#3B4D63] dark:text-[#B4C2D6]">
                  {isRtl ? project.solutionAr : project.solutionEn}
                </p>
              </div>
            )}
          </div>
        )}

        {deliverables.length > 0 && (
          <div className="rounded-2xl border border-[#DFE7F1] dark:border-white/[0.08] bg-white dark:bg-[#141D2E] p-7 space-y-4">
            <h2 className="text-base font-bold text-[#0A1628] dark:text-[#F8FAFC]">
              {isRtl ? 'المخرجات والحزم المنفذة' : 'Delivered Scope & Architecture'}
            </h2>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {deliverables.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 border-b border-[#DFE7F1]/70 dark:border-white/[0.08] pb-2.5 text-sm text-[#3B4D63] dark:text-[#B4C2D6]"
                >
                  <Check className="h-4 w-4 text-[#1D72E8] dark:text-[#38BDF8] shrink-0 mt-1" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#56B4FF]/25 dark:border-white/[0.1] bg-[#040E1A] dark:bg-[#08101E] p-7 text-white">
          <div className="space-y-1">
            <h3 className="text-base font-bold">
              {isRtl ? 'هل تخطط لمشروع بمواصفات مشابهة؟' : 'Planning a similar technical deployment?'}
            </h3>
            <p className="text-xs text-[#CBD5E1]">
              {isRtl
                ? 'اطلب استشارة هندسية أو تواصل معنا مباشرة لمناقشة مشروعك.'
                : 'Request an engineering consultation or connect directly to discuss your scope.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/contact')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1D72E8] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#155CC0] transition-colors min-h-[42px]"
          >
            <span>{isRtl ? 'تواصل مع الفريق' : 'Discuss With Team'}</span>
            <ArrowIcon className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <PortfolioLightbox
        item={lightboxItem}
        isRtl={isRtl}
        onClose={() => setLightboxItem(null)}
      />
    </section>
  );
};
