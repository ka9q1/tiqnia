import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Globe, Mail, MapPin } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { smoothScrollToElement } from '../../lib/smoothScroll';
import { TechPattern } from '../backgrounds/TechPatterns';
import { PRO_FOOTER_HERO_IMAGE_URL, PRO_FOOTER_HERO_MOBILE_IMAGE_URL } from '../../data/defaultSeed';

function hexToRgba(hex: string, alpha: number): string {
  const cleaned = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `rgba(4, 14, 26, ${alpha})`;
  }
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const Footer: React.FC = () => {
  const { lang, toggleLang, navigate, settings, content } = useApp();
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobileViewport(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  const isRtl = lang === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const links = [
    { path: '/', labelAr: 'الرئيسية', labelEn: 'Home' },
    { path: '/#about', labelAr: 'من نحن', labelEn: 'About' },
    { path: '/services', labelAr: 'الخدمات', labelEn: 'Services' },
    { path: '/projects', labelAr: 'المشاريع', labelEn: 'Projects' },
    { path: '/contact', labelAr: 'تواصل معنا', labelEn: 'Contact' },
  ];

  // Independent Footer Hero Studio settings (Desktop 16:9 + Mobile 9:16 aware)
  const footerMode =
    content.footerHeroMode === 'photo' || content.footerHeroMode === 'hybrid'
      ? content.footerHeroMode
      : 'classic';
  const isHeroFooter = footerMode !== 'classic';

  const desktopFooterImg = content.footerHeroImageUrl || PRO_FOOTER_HERO_IMAGE_URL;
  const mobileFooterImg =
    content.footerHeroMobileImageUrl || PRO_FOOTER_HERO_MOBILE_IMAGE_URL || desktopFooterImg;

  const footerImgSrc = isHeroFooter
    ? isMobileViewport
      ? mobileFooterImg
      : desktopFooterImg
    : content.ctaBackdropUrl || '/src/assets/images/cta_tech_horizon_1796781055521.jpg';

  const footerOpacity =
    typeof content.footerHeroOpacity === 'number'
      ? Math.max(0, Math.min(100, content.footerHeroOpacity)) / 100
      : 0.72;
  const footerBrightness =
    typeof content.footerHeroBrightness === 'number'
      ? Math.max(40, Math.min(160, content.footerHeroBrightness))
      : 95;
  const footerContrast =
    typeof content.footerHeroContrast === 'number'
      ? Math.max(60, Math.min(150, content.footerHeroContrast))
      : 105;
  const footerBlur =
    typeof content.footerHeroBlur === 'number'
      ? Math.max(0, Math.min(12, content.footerHeroBlur))
      : 0;
  const footerOverlayOpacity =
    typeof content.footerHeroOverlayOpacity === 'number'
      ? Math.max(0, Math.min(100, content.footerHeroOverlayOpacity)) / 100
      : 0.7;
  const footerOverlayColor = content.footerHeroOverlayColor || '#040E1A';
  const footerFocalPoint = isMobileViewport
    ? content.footerHeroMobileFocalPoint || content.footerHeroFocalPoint || 'center bottom'
    : content.footerHeroFocalPoint || 'center center';
  const showFooterBanner = Boolean(content.footerHeroShowBanner);

  const footerFilterParts: string[] = [];
  if (footerBrightness !== 100) footerFilterParts.push(`brightness(${footerBrightness}%)`);
  if (footerContrast !== 100) footerFilterParts.push(`contrast(${footerContrast}%)`);
  if (footerBlur > 0) footerFilterParts.push(`blur(${footerBlur}px)`);
  const footerImageFilter = footerFilterParts.length > 0 ? footerFilterParts.join(' ') : undefined;

  const handleFooterBannerCta = () => {
    if (window.location.pathname === '/' && document.getElementById('start-project')) {
      smoothScrollToElement('start-project');
    } else {
      navigate('/contact');
    }
  };

  return (
    <footer className="relative overflow-hidden border-t border-white/10 dark:border-white/[0.07] bg-[#040E1A] dark:bg-[#04070E] text-[#CBD5E1]">
      {/* Backdrop Layer: Classic Subtle Horizon OR Independent Responsive Desktop/Mobile Pro Footer Hero */}
      {isHeroFooter ? (
        <>
          <img
            src={footerImgSrc}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            loading="lazy"
            style={{
              opacity: footerOpacity,
              filter: footerImageFilter,
              objectPosition: footerFocalPoint,
              transform: footerBlur > 0 ? 'scale(1.06)' : undefined,
            }}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-[opacity,filter,transform] duration-300"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              opacity: footerOverlayOpacity,
              background:
                footerMode === 'hybrid'
                  ? `radial-gradient(ellipse 80% 55% at 50% 0%, rgba(56, 189, 248, 0.22) 0%, ${hexToRgba(
                      footerOverlayColor,
                      isMobileViewport ? 0.74 : 0.68
                    )} 48%, ${hexToRgba(footerOverlayColor, 0.96)} 100%)`
                  : `linear-gradient(180deg, ${hexToRgba(
                      footerOverlayColor,
                      isMobileViewport ? 0.78 : 0.72
                    )} 0%, ${hexToRgba(
                      footerOverlayColor,
                      isMobileViewport ? 0.68 : 0.62
                    )} 46%, ${hexToRgba(footerOverlayColor, 0.96)} 100%)`,
            }}
          />
          {footerMode === 'hybrid' && (
            <TechPattern variant="emblem-blueprint" tone="dark" intensity="standard" mask="corners" />
          )}
        </>
      ) : (
        <>
          <img
            src={footerImgSrc}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            loading="lazy"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.07] mix-blend-luminosity"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#040E1A]/95 via-[#040E1A]/85 to-[#040E1A] dark:from-[#04070E]/94 dark:via-[#050A14]/88 dark:to-[#04070E]"
          />
          <TechPattern variant="emblem-blueprint" tone="dark" intensity="standard" mask="corners" />
        </>
      )}

      <div className="relative z-10 mx-auto max-w-7xl px-5 py-11 sm:py-16 sm:px-6 lg:px-8">
        {/* Optional Independent Footer Hero Banner */}
        {showFooterBanner && (
          <div className="mb-9 sm:mb-12 flex flex-col items-start justify-between gap-5 sm:gap-6 border-b border-white/15 pb-7 sm:pb-10 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-balance text-lg sm:text-2xl lg:text-[1.75rem] font-extrabold leading-snug text-white [text-shadow:0_2px_16px_rgba(3,7,18,0.85)]">
                {isRtl
                  ? content.footerHeroTitleAr || 'شريكك التقني الموثوق نحو مستقبل رقمي متكامل'
                  : content.footerHeroTitleEn || 'Your Trusted Technology Partner for a Resilient Digital Future'}
              </h2>
              <p className="text-xs sm:text-base leading-relaxed text-[#E2E8F0] [text-shadow:0_1px_10px_rgba(3,7,18,0.8)]">
                {isRtl
                  ? content.footerHeroSubtitleAr ||
                    'نبني معكم المواقع والأنظمة والبنية التحتية الذكية بأعلى معايير الجودة والاستدامة.'
                  : content.footerHeroSubtitleEn ||
                    'Engineering websites, enterprise platforms, and intelligent infrastructure built to scale.'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleFooterBannerCta}
              className="group inline-flex h-11 w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-[#7DD3FC]/50 bg-[#1D72E8] px-6 text-xs sm:text-sm font-bold text-white shadow-[0_10px_28px_rgba(29,114,232,0.42)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#2580F5] cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>
                {isRtl
                  ? content.footerHeroCtaAr || 'ابدأ مشروعك الآن'
                  : content.footerHeroCtaEn || 'Start Your Project'}
              </span>
              <ArrowIcon
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5"
                aria-hidden="true"
              />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 md:gap-10 md:grid-cols-12">
          {/* Brand Summary */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <img
                src={settings.logoUrl}
                alt={isRtl ? settings.companyNameAr : settings.companyNameEn}
                className="h-11 w-11 rounded-full object-cover border border-white/20"
                width={44}
                height={44}
              />
              <div>
                <p className="text-base font-bold text-white">
                  {isRtl ? settings.companyNameAr : settings.companyNameEn}
                </p>
                <p className="text-xs text-[#94A3B8]">
                  {isRtl ? settings.companyNameEn : settings.companyNameAr}
                </p>
              </div>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-[#CBD5E1]/90">
              {isRtl ? settings.taglineAr : settings.taglineEn}
            </p>
          </div>

          {/* Navigation Links */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold text-white">
              {isRtl ? 'روابط الموقع' : 'Navigation'}
            </h3>
            <ul className="space-y-2.5 text-sm">
              {links.map((item) => (
                <li key={item.path}>
                  <a
                    href={item.path}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(item.path);
                    }}
                    className="text-[#CBD5E1]/85 transition-colors hover:text-white"
                  >
                    {isRtl ? item.labelAr : item.labelEn}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Confirmed Contact & Clean Actions */}
          <div className="md:col-span-4 space-y-3">
            <h3 className="text-sm font-semibold text-white">
              {isRtl ? 'بيانات التواصل' : 'Contact Information'}
            </h3>
            <div className="space-y-2.5 text-sm text-[#CBD5E1]/85">
              <p className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-[#56B4FF] shrink-0" aria-hidden="true" />
                <span>{isRtl ? settings.locationAr : settings.locationEn}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-[#56B4FF] shrink-0" aria-hidden="true" />
                <a
                  href={`mailto:${settings.email}`}
                  className="hover:text-white transition-colors break-all"
                >
                  {settings.email}
                </a>
              </p>
              {settings.phone && (
                <p className="text-sm font-mono-tabular text-[#E2E8F0]">{settings.phone}</p>
              )}
              {settings.facebookUrl && (
                <p>
                  <a
                    href={settings.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#56B4FF] hover:underline"
                  >
                    {isRtl ? 'الصفحة الرسمية على Facebook' : 'Official Facebook Page'}
                  </a>
                </p>
              )}
            </div>

            <div className="pt-4 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={toggleLang}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-[#E2E8F0] hover:border-white/30 hover:text-white transition-colors cursor-pointer"
              >
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isRtl ? 'English' : 'العربية'}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="mt-10 sm:mt-12 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 border-t border-white/15 pt-6 text-center sm:text-start text-xs text-[#94A3B8]">
          <p>
            © {new Date().getFullYear()}{' '}
            {isRtl ? settings.companyNameAr : settings.companyNameEn}.{' '}
            {isRtl ? 'جميع الحقوق محفوظة.' : 'All rights reserved.'}
          </p>
          <p className="font-mono-tabular sm:text-end">
            {isRtl
              ? 'مواقع ومتاجر إلكترونية · أنظمة وشبكات ومراقبة · ذكاء اصطناعي'
              : 'Websites & E-Commerce · Systems & Networks · AI & Cybersecurity'}
          </p>
        </div>
      </div>
    </footer>
  );
};
