import React from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TechPattern, WaveDivider } from '../components/backgrounds/TechPatterns';
import { SafeImage } from '../components/common/SafeImage';

export const ServiceDetailPage: React.FC<{ slug: string }> = ({ slug }) => {
  const { lang, navigate, services, isDark } = useApp();
  const isRtl = lang === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const BackIcon = isRtl ? ArrowRight : ArrowLeft;

  const service = services.find((s) => s.slug === slug && s.isPublished);

  if (!service) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-24 text-center space-y-6">
        <h1 className="text-2xl font-bold text-[#0A1628] dark:text-white">
          {isRtl ? 'الخدمة غير موجودة' : 'Service Not Found'}
        </h1>
        <button
          type="button"
          onClick={() => navigate('/services')}
          className="rounded-lg bg-[#040E1A] dark:bg-[#1D72E8] px-5 py-2.5 text-sm font-semibold text-white"
        >
          {isRtl ? 'العودة إلى الخدمات' : 'Back to Services'}
        </button>
      </section>
    );
  }

  const benefits = isRtl ? service.benefitsAr : service.benefitsEn;
  const related = services.filter((s) => s.slug !== slug && s.isPublished).slice(0, 3);

  return (
    <div>
      {/* Dark Visual Hero (Abyssal Sapphire / Obsidian Velvet + Subtle Corner Topology) */}
      <section className="surface-dark surface-dark-depth relative overflow-hidden bg-[#040E1A] dark:bg-[#060A13] py-16 sm:py-24 text-white">
        <TechPattern variant="rack-topology" tone="dark" intensity="standard" mask="corners" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
          <a
            href="/services"
            onClick={(e) => {
              e.preventDefault();
              navigate('/services');
            }}
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#56B4FF] hover:text-white transition-colors"
          >
            <BackIcon className="h-4 w-4" aria-hidden="true" />
            <span>{isRtl ? 'جميع الخدمات' : 'All Services'}</span>
          </a>

          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6 space-y-5">
              <h1 className="text-[clamp(1.9rem,3.4vw,2.9rem)] font-bold leading-tight">
                {isRtl ? service.titleAr : service.titleEn}
              </h1>
              <p className="text-base leading-relaxed text-[#CBD5E1]">
                {isRtl ? service.shortDescAr : service.shortDescEn}
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => navigate(`/contact?service=${encodeURIComponent(service.slug)}`)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1D72E8] px-6 py-3 text-sm font-semibold text-white hover:bg-[#155CC0] transition-colors min-h-[44px]"
                >
                  <span>{isRtl ? 'اطلب هذه الخدمة' : 'Request This Service'}</span>
                  <ArrowIcon className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 overflow-hidden rounded-2xl border border-[#94B8E8]/15 bg-[#0D2544]">
              <SafeImage
                src={service.imageUrl}
                alt={isRtl ? service.titleAr : service.titleEn}
                className="aspect-[16/10] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <WaveDivider
        topColor={isDark ? '#060A13' : '#040E1A'}
        bottomColor={isDark ? '#0E1523' : '#F4F7FB'}
        accentColor="#38BDF8"
        flip={isRtl}
      />

      {/* Problem & Solution Analysis */}
      <section className="relative overflow-hidden bg-[#F4F7FB] dark:bg-[#0E1523] py-20 text-[#0A1628] dark:text-[#F8FAFC] transition-colors duration-300">
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="rounded-2xl border border-[#DFE7F1] dark:border-white/[0.08] bg-white dark:bg-[#141D2E] p-8 space-y-3">
              <p className="text-xs font-semibold text-[#64748B] dark:text-[#7C8EA6]">
                {isRtl ? '01. التحدي التشغيلي' : '01. The Challenge'}
              </p>
              <h2 className="text-xl font-bold text-[#0A1628] dark:text-[#F8FAFC]">
                {isRtl ? 'المشكلة التي نعالجها' : 'Problem We Address'}
              </h2>
              <p className="text-sm leading-[1.8] text-[#3B4D63] dark:text-[#B4C2D6]">
                {isRtl ? service.problemAr : service.problemEn}
              </p>
            </div>

            <div className="rounded-2xl border border-[#DFE7F1] dark:border-white/[0.08] bg-white dark:bg-[#141D2E] p-8 space-y-3">
              <p className="text-xs font-semibold text-[#1D72E8] dark:text-[#38BDF8]">
                {isRtl ? '02. المعالجة الهندسية' : '02. Engineering Approach'}
              </p>
              <h2 className="text-xl font-bold text-[#0A1628] dark:text-[#F8FAFC]">
                {isRtl ? 'الحل المقدم' : 'Our Solution'}
              </h2>
              <p className="text-sm leading-[1.8] text-[#3B4D63] dark:text-[#B4C2D6]">
                {isRtl ? service.solutionAr : service.solutionEn}
              </p>
            </div>
          </div>

          {/* Key Benefits */}
          <div className="rounded-2xl border border-[#DFE7F1] dark:border-white/[0.08] bg-white dark:bg-[#141D2E] p-8 sm:p-10 space-y-6">
            <h2 className="text-xl font-bold text-[#0A1628] dark:text-[#F8FAFC]">
              {isRtl ? 'المزايا الرئيسية' : 'Key Capabilities & Benefits'}
            </h2>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {benefits.map((b) => (
                <li
                  key={b}
                  className="flex items-start gap-3 border-b border-[#DFE7F1]/70 dark:border-white/[0.08] pb-2.5 text-sm text-[#3B4D63] dark:text-[#B4C2D6]"
                >
                  <Check className="h-4 w-4 text-[#1D72E8] dark:text-[#38BDF8] shrink-0 mt-1" aria-hidden="true" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Related Services */}
          <div className="space-y-6 pt-4">
            <h2 className="text-lg font-bold text-[#0A1628] dark:text-[#F8FAFC]">
              {isRtl ? 'خدمات أخرى ذات صلة' : 'Explore Other Services'}
            </h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {related.map((rel) => (
                <div
                  key={rel.id}
                  role="link"
                  tabIndex={0}
                  onClick={() => navigate(`/services/${rel.slug}`)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      navigate(`/services/${rel.slug}`);
                    }
                  }}
                  className="cursor-pointer rounded-xl border border-[#DFE7F1] dark:border-white/[0.08] bg-white dark:bg-[#141D2E] p-5 space-y-2 hover:border-[#1D72E8] dark:hover:border-[#38BDF8]/45 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D72E8] transition-colors"
                >
                  <h3 className="text-base font-bold text-[#0A1628] dark:text-[#F8FAFC]">
                    {isRtl ? rel.titleAr : rel.titleEn}
                  </h3>
                  <p className="text-xs text-[#3B4D63] dark:text-[#94A3B8] line-clamp-2">
                    {isRtl ? rel.shortDescAr : rel.shortDescEn}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
