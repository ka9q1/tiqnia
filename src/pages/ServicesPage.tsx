import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TechPattern, WaveDivider } from '../components/backgrounds/TechPatterns';
import { SafeImage } from '../components/common/SafeImage';

type ServiceCategoryFilter = 'all' | 'software' | 'infrastructure' | 'intelligence';

function parseCategoryFromSearch(searchStr: string): ServiceCategoryFilter {
  const params = new URLSearchParams(searchStr);
  const raw = params.get('category');
  if (raw === 'software' || raw === 'infrastructure' || raw === 'intelligence') {
    return raw;
  }
  return 'all';
}

export const ServicesPage: React.FC = () => {
  const { lang, search, navigate, services, isDark } = useApp();
  const [filter, setFilter] = useState<ServiceCategoryFilter>(() => parseCategoryFromSearch(search));
  const isRtl = lang === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  useEffect(() => {
    setFilter(parseCategoryFromSearch(search));
  }, [search]);

  const handleSelectFilter = (next: ServiceCategoryFilter) => {
    setFilter(next);
    const nextUrl = next === 'all' ? '/services' : `/services?category=${next}`;
    window.history.replaceState({}, '', nextUrl);
  };

  const published = services.filter((s) => s.isPublished);
  const filtered = filter === 'all' ? published : published.filter((s) => s.category === filter);

  const tabs: { id: ServiceCategoryFilter; ar: string; en: string }[] = [
    { id: 'all', ar: 'جميع الخدمات', en: 'All Services' },
    { id: 'software', ar: 'المواقع والمتاجر والأنظمة', en: 'Web, E-Commerce & Systems' },
    { id: 'infrastructure', ar: 'الشبكات والمراقبة والسحابة', en: 'Networks, Surveillance & Cloud' },
    { id: 'intelligence', ar: 'الذكاء الاصطناعي وIoT والأمن', en: 'AI, IoT & Security' },
  ];

  return (
    <div>
      {/* Dark Header (Abyssal Sapphire / Obsidian Velvet + Subtle Corner Topology) */}
      <section className="surface-dark surface-dark-depth relative overflow-hidden bg-[#040E1A] dark:bg-[#060A13] py-14 sm:py-20 text-white">
        <TechPattern variant="rack-topology" tone="dark" intensity="rich" mask="corners" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-5">
          <p className="type-eyebrow text-[#38BDF8]">
            {isRtl ? 'خدماتنا التقنية' : 'Technology Services'}
          </p>
          <h1 className="max-w-3xl text-[clamp(2rem,3.6vw,3rem)] font-bold leading-tight">
            {isRtl
              ? 'حلول تقنية متكاملة تساعد الشركات والأفراد على تطوير أعمالهم'
              : 'Integrated Technology Solutions Built to Grow Your Business'}
          </h1>
          <p className="max-w-2xl text-base text-[#CBD5E1] dark:text-[#94A3B8]">
            {isRtl
              ? 'اختر أي خدمة للاطلاع على التحدي الذي تعالجه، منهجية الحل، والمزايا العملية لمشروعك.'
              : 'Select any capability to review the business challenge, solution architecture, and practical deliverables.'}
          </p>
        </div>
      </section>

      <WaveDivider
        topColor={isDark ? '#060A13' : '#040E1A'}
        bottomColor={isDark ? '#0E1523' : '#F4F7FB'}
        accentColor="#38BDF8"
        flip={isRtl}
      />

      {/* Filter + Visual Grid (Clean Alabaster / Refined Graphite-Slate) */}
      <section className="relative overflow-hidden bg-[#F4F7FB] dark:bg-[#0E1523] py-12 sm:py-18 text-[#0A1628] dark:text-[#F8FAFC] transition-colors duration-300">
        <TechPattern variant="emblem-blueprint" tone={isDark ? 'dark' : 'light'} intensity="quiet" mask="edges" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
          {/* Interactive Filter Controls */}
          <div
            role="tablist"
            aria-label={isRtl ? 'تصفية الخدمات حسب التخصص' : 'Filter services by category'}
            className="flex w-full sm:inline-flex sm:w-auto flex-wrap items-center gap-1.5 rounded-xl border border-[#DFE7F1] dark:border-white/[0.08] bg-white dark:bg-[#141D2E] p-1.5"
          >
            {tabs.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectFilter(tab.id)}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[38px] cursor-pointer ${
                    active
                      ? 'bg-[#040E1A] dark:bg-[#1D72E8] text-white'
                      : 'text-[#3B4D63] dark:text-[#CBD5E1] hover:text-[#0A1628] dark:hover:text-white hover:bg-[#F4F7FB] dark:hover:bg-white/5'
                  }`}
                >
                  {isRtl ? tab.ar : tab.en}
                </button>
              );
            })}
          </div>

          {/* Service Cards */}
          <div className="grid grid-cols-1 gap-7 md:grid-cols-2">
            {filtered.map((srv, idx) => (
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
                className="group cursor-pointer overflow-hidden rounded-2xl border border-[#DFE7F1] dark:border-white/[0.08] bg-white dark:bg-[#141D2E] transition-colors hover:border-[#1D72E8]/60 dark:hover:border-[#38BDF8]/45 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D72E8] flex flex-col"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-[#040E1A]">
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

                <div className="flex flex-1 flex-col justify-between p-6 sm:p-8 space-y-4">
                  <div className="space-y-3">
                    <h2 className="text-xl font-bold text-[#0A1628] dark:text-white group-hover:text-[#1D72E8] dark:group-hover:text-[#7DD3FC] transition-colors">
                      {isRtl ? srv.titleAr : srv.titleEn}
                    </h2>
                    <p className="text-sm leading-relaxed text-[#3B4D63] dark:text-[#CBD5E1]">
                      {isRtl ? srv.shortDescAr : srv.shortDescEn}
                    </p>
                  </div>
                  <div className="pt-2 flex items-center gap-2 text-xs font-semibold text-[#1D72E8] dark:text-[#56B4FF]">
                    <span>{isRtl ? 'عرض المواصفات والحل' : 'Inspect Full Solution'}</span>
                    <ArrowIcon className="h-4 w-4" aria-hidden="true" />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
