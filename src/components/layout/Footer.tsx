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
    if (window.location.pathname === '/' && document.getElementById('start-project-form')) {
      smoothScrollToElement('start-project-form');
      window.dispatchEvent(new CustomEvent('tiqnia:focus-order-form'));
    } else if (window.location.pathname === '/' && document.getElementById('start-project')) {
      smoothScrollToElement('start-project');
    } else {
      navigate('/#start-project-form');
    }
  };

  const footerLayout = content.footerLayout === 'horizontal' ? 'horizontal' : 'vertical';
  const isHorizontalFooter = footerLayout === 'horizontal';

  return (
      <footer className="relative overflow-hidden bg-[#020914] dark:bg-[#02050B] text-[#CBD5E1]">
        {/* Backdrop Layer: Classic Subtle Horizon OR Independent Responsive Desktop/Mobile Pro Footer Hero */}
        {isHeroFooter ? (
          <>
            <img
              src={footerImgSrc}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              loading="eager"
              decoding="async"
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
              loading="eager"
              decoding="async"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.07] mix-blend-luminosity"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#020914]/95 via-[#030C1A]/88 to-[#020914] dark:from-[#02050B]/95 dark:via-[#030812]/90 dark:to-[#02050B]"
            />
            <TechPattern variant="emblem-blueprint" tone="dark" intensity="standard" mask="corners" />
          </>
        )}

        <div className="relative z-10 mx-auto max-w-7xl px-5 pt-9 pb-20 sm:px-6 sm:py-12 lg:px-8 lg:py-14">
          {/* Optional Independent Footer Hero Banner */}
          {showFooterBanner && (
            <div className="mb-7 sm:mb-10 flex flex-wrap items-center justify-between gap-3.5 sm:gap-6 border-b border-white/15 pb-6 sm:pb-8">
              <div className="max-w-2xl space-y-1.5">
                <h2 className="text-balance text-base sm:text-2xl lg:text-[1.75rem] font-extrabold leading-snug text-white [text-shadow:0_2px_16px_rgba(3,7,18,0.85)]">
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
                className="group inline-flex h-9 sm:h-11 w-auto items-center justify-center gap-2 rounded-lg border border-[#7DD3FC]/50 bg-[#1D72E8] px-4 sm:px-6 text-xs sm:text-sm font-bold text-white shadow-[0_8px_24px_rgba(29,114,232,0.4)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#2580F5] cursor-pointer whitespace-nowrap shrink-0"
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

          {/* Switchable Footer Orientation: Vertical (Default) OR Horizontal (Controlled Live from Admin) */}
          {isHorizontalFooter ? (
            <div className="grid grid-cols-12 items-start gap-x-4 gap-y-5 sm:gap-8">
              {/* Navigation Links — Horizontal Flow */}
              <div className="col-span-5 sm:col-span-6 space-y-2.5 sm:space-y-3">
                <h3 className="text-xs sm:text-sm font-bold text-white">
                  {isRtl ? 'روابط الموقع' : 'Navigation'}
                </h3>
                <ul className="flex flex-wrap items-center gap-x-3.5 gap-y-2 sm:gap-x-6 sm:gap-y-2.5 text-xs sm:text-sm">
                  {links.map((item) => (
                    <li key={item.path}>
                      <a
                        href={item.path}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(item.path);
                        }}
                        className="inline-flex items-center py-0.5 text-[#CBD5E1]/90 transition-colors hover:text-white whitespace-nowrap"
                      >
                        {isRtl ? item.labelAr : item.labelEn}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Contact Info & Compact Action Buttons */}
              <div className="col-span-7 sm:col-span-6 space-y-2.5 sm:space-y-3">
                <h3 className="text-xs sm:text-sm font-bold text-white">
                  {isRtl ? 'بيانات التواصل' : 'Contact Information'}
                </h3>
                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-y-1.5 sm:gap-x-6 sm:gap-y-2 text-xs sm:text-sm text-[#CBD5E1]/90">
                  <p className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#56B4FF] shrink-0" aria-hidden="true" />
                    <span className="truncate">{isRtl ? settings.locationAr : settings.locationEn}</span>
                  </p>
                  <p className="flex items-center gap-2 min-w-0">
                    <Mail className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#56B4FF] shrink-0" aria-hidden="true" />
                    <a
                      href={`mailto:${settings.email}`}
                      className="hover:text-white transition-colors truncate text-[11px] sm:text-sm"
                      title={settings.email}
                    >
                      {settings.email}
                    </a>
                  </p>
                  {settings.phone && (
                    <p className="text-xs sm:text-sm font-mono-tabular text-[#E2E8F0]">{settings.phone}</p>
                  )}
                </div>

                <div className="pt-1 flex flex-wrap items-center gap-2">
                  {settings.facebookUrl && (
                    <a
                      href={settings.facebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-8 sm:h-9 items-center justify-center gap-1.5 rounded-lg border border-[#56B4FF]/30 bg-[#56B4FF]/10 px-2.5 sm:px-3 text-[11px] sm:text-xs font-semibold text-[#7DD3FC] hover:border-[#56B4FF]/60 hover:bg-[#56B4FF]/20 hover:text-white transition-colors whitespace-nowrap"
                    >
                      <span>{isRtl ? 'صفحة Facebook' : 'Facebook Page'}</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={toggleLang}
                    className="inline-flex h-8 sm:h-9 items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.05] px-2.5 sm:px-3 text-[11px] sm:text-xs font-semibold text-[#E2E8F0] hover:border-white/30 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Globe className="h-3.5 w-3.5 text-[#56B4FF]" aria-hidden="true" />
                    <span>{isRtl ? 'English' : 'العربية'}</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-12">
              {/* Navigation Links — Classic Vertical Stack (No Duplicated Logo/Name) */}
              <div className="space-y-3">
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

              {/* Contact Info — Classic Vertical Stack */}
              <div className="space-y-3">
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

                <div className="pt-3 flex flex-wrap items-center gap-3">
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
          )}

          <div className="mt-7 sm:mt-10 flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-4 border-t border-white/12 pt-5 sm:pt-6 text-center sm:text-start text-[11px] sm:text-xs text-[#94A3B8]">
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
