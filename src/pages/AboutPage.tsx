import React from 'react';
import { ArrowLeft, ArrowRight, Mail, MapPin } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TechPattern, WaveDivider } from '../components/backgrounds/TechPatterns';
import { SafeImage } from '../components/common/SafeImage';

export const AboutPage: React.FC = () => {
  const { lang, navigate, content, settings, isDark } = useApp();
  const isRtl = lang === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const values = isRtl ? content.aboutValuesAr : content.aboutValuesEn;

  return (
    <div>
      {/* Header Banner (Abyssal Sapphire / Obsidian Velvet + Subtle Corner Blueprint) */}
      <section className="surface-dark surface-dark-depth relative overflow-hidden bg-[#040E1A] dark:bg-[#060A13] py-20 text-white">
        <TechPattern variant="emblem-blueprint" tone="dark" intensity="rich" mask="corners" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-4">
          <p className="type-eyebrow text-[#56B4FF]">
            {isRtl ? settings.companyNameAr : settings.companyNameEn}
          </p>
          <h1 className="max-w-3xl text-[clamp(2rem,3.6vw,3rem)] font-bold leading-tight">
            {isRtl ? content.introTitleAr : content.introTitleEn}
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-[#CBD5E1] dark:text-[#94A3B8]">
            {isRtl ? settings.taglineAr : settings.taglineEn}
          </p>
        </div>
      </section>

      <WaveDivider
        topColor={isDark ? '#060A13' : '#040E1A'}
        bottomColor={isDark ? '#0D1320' : '#F4F7FB'}
        accentColor="#38BDF8"
        flip={isRtl}
      />

      {/* Company Overview Split (Clean Resting Section) */}
      <section className="relative overflow-hidden bg-[#F4F7FB] dark:bg-[#0D1320] py-20 text-[#0A1628] dark:text-[#F8FAFC] transition-colors duration-300">
        <TechPattern variant="security-mesh" tone={isDark ? 'dark' : 'light'} intensity="quiet" mask="edges" />
        <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6 space-y-6">
            <h2 className="text-2xl font-bold">{isRtl ? 'نبذة عن الشركة' : 'Company Overview'}</h2>
            <p className="text-base leading-[1.8] text-[#3B4D63] dark:text-[#B4C2D6]">
              {isRtl ? content.introBodyAr : content.introBodyEn}
            </p>
            <div className="grid grid-cols-1 gap-6 pt-4 sm:grid-cols-2 border-t border-[#DFE7F1] dark:border-white/[0.09]">
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-[#1D72E8] dark:text-[#38BDF8]">
                  {isRtl ? 'الرؤية' : 'Vision'}
                </h3>
                <p className="text-sm leading-relaxed text-[#3B4D63] dark:text-[#94A3B8]">
                  {isRtl ? content.aboutVisionAr : content.aboutVisionEn}
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-[#1D72E8] dark:text-[#38BDF8]">
                  {isRtl ? 'الرسالة' : 'Mission'}
                </h3>
                <p className="text-sm leading-relaxed text-[#3B4D63] dark:text-[#94A3B8]">
                  {isRtl ? content.aboutMissionAr : content.aboutMissionEn}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[300px] overflow-hidden rounded-2xl border border-[#DFE7F1] dark:border-white/[0.08] bg-white dark:bg-[#131B2B]">
              <SafeImage
                src={content.introImageUrl || '/src/assets/images/intro_workspace_arch_1796781054206.jpg'}
                alt={isRtl ? 'مقر وفريق تقنية متقدمة' : 'Advanced Technology studio'}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Values Grid (Clean Surface + Balanced Tablet/Desktop Dividers) */}
      <section className="relative overflow-hidden border-t border-[#DFE7F1] dark:border-white/[0.08] bg-white dark:bg-[#0F1624] py-20 text-[#0A1628] dark:text-[#F8FAFC] transition-colors duration-300">
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <h2 className="text-2xl font-bold">{isRtl ? 'قيمنا الأساسية' : 'Core Values'}</h2>
          <div className="grid grid-cols-1 border-t border-[#DFE7F1] dark:border-white/[0.09] sm:grid-cols-2 lg:grid-cols-4">
            {values.map((val, idx) => (
              <div
                key={val.title}
                className="border-b border-[#DFE7F1] dark:border-white/[0.09] p-6 sm:border-e sm:[&:nth-child(2n)]:border-e-0 lg:[&:nth-child(2n)]:border-e lg:last:border-e-0 space-y-3"
              >
                <span className="font-mono-tabular text-xs font-semibold text-[#1D72E8] dark:text-[#38BDF8]">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <h3 className="text-base font-bold">{val.title}</h3>
                <p className="text-sm leading-relaxed text-[#3B4D63] dark:text-[#94A3B8]">{val.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <WaveDivider
        topColor={isDark ? '#0F1624' : '#FFFFFF'}
        bottomColor={isDark ? '#050912' : '#081B33'}
        accentColor="#38BDF8"
        flip={!isRtl}
      />

      {/* Approach + Confirmed Location Strip (Midnight Cobalt + Quiet Masked Neural Waves) */}
      <section className="surface-dark surface-dark-depth relative overflow-hidden bg-[#081B33] dark:bg-[#050912] py-20 text-white">
        <TechPattern variant="neural-waves" tone="dark" intensity="standard" mask="edges" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-2xl font-bold">
              {isRtl ? content.approachTitleAr : content.approachTitleEn}
            </h2>
            <button
              type="button"
              onClick={() => navigate('/contact')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1D72E8] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#155CC0] transition-colors self-start"
            >
              <span>{isRtl ? 'ابدأ حواراً تقنياً' : 'Start a Conversation'}</span>
              <ArrowIcon className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {content.approachSteps.map((st) => (
              <div key={st.id} className="rounded-xl border border-[#94B8E8]/15 dark:border-white/[0.08] bg-[#0D2544]/85 dark:bg-[#0C1322]/90 p-6 space-y-2.5">
                <span className="font-mono-tabular text-xs font-semibold text-[#56B4FF]">{st.step}</span>
                <h3 className="text-base font-bold">{isRtl ? st.titleAr : st.titleEn}</h3>
                <p className="text-sm leading-relaxed text-[#CBD5E1] dark:text-[#94A3B8]">
                  {isRtl ? st.descAr : st.descEn}
                </p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-8 border-t border-white/10 pt-8 text-sm text-[#CBD5E1]">
            <span className="inline-flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#56B4FF]" />
              {isRtl ? settings.locationAr : settings.locationEn}
            </span>
            <a href={`mailto:${settings.email}`} className="inline-flex items-center gap-2 hover:text-white">
              <Mail className="h-4 w-4 text-[#56B4FF]" />
              {settings.email}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
