import React, { useEffect, useState } from 'react';
import { Globe, Moon, Sun } from 'lucide-react';
import { useApp } from '../../context/AppContext';

type HomeScrollZone = 'hero' | 'about';

export const Navbar: React.FC = () => {
  const { lang, toggleLang, route, navigate, settings, showThemeToggle, isDark, toggleVisitorTheme } =
    useApp();
  const [scrolled, setScrolled] = useState(false);
  const [subNavVisible, setSubNavVisible] = useState(true);
  const [homeZone, setHomeZone] = useState<HomeScrollZone>('hero');

  const isHomeHeroRoute = route === '/' || route === '' || route === '/about';

  // Reset mobile secondary bar visible whenever route changes
  useEffect(() => {
    setSubNavVisible(true);
  }, [route]);

  // Keep primary top bar always visible; smoothly hide only the small mobile secondary nav bar on scroll down
  useEffect(() => {
    let lastY = window.scrollY;
    let rafId = 0;

    const handleScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const currentY = Math.max(window.scrollY, 0);
        setScrolled(currentY > 24);

        const delta = currentY - lastY;
        if (currentY <= 72) {
          setSubNavVisible(true);
        } else if (delta > 8) {
          setSubNavVisible(false);
        } else if (delta < -6) {
          setSubNavVisible(true);
        }
        lastY = currentY;
      });
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  // Track only Home vs About section accurately on '/' (Services, Projects & Contact are dedicated routes)
  useEffect(() => {
    if (!isHomeHeroRoute) return;
    let rafId = 0;

    const computeZone = () => {
      rafId = 0;
      const aboutEl = document.getElementById('about');
      const servicesEl = document.getElementById('services');
      if (!aboutEl) {
        setHomeZone('hero');
        return;
      }
      const probeY = window.scrollY + window.innerHeight * 0.35;
      const aboutTop = aboutEl.getBoundingClientRect().top + window.scrollY;
      const servicesTop = servicesEl
        ? servicesEl.getBoundingClientRect().top + window.scrollY
        : Number.POSITIVE_INFINITY;

      const nextZone: HomeScrollZone =
        probeY >= aboutTop && probeY < servicesTop ? 'about' : 'hero';
      setHomeZone((prev) => (prev === nextZone ? prev : nextZone));
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(computeZone);
    };

    computeZone();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, [isHomeHeroRoute]);

  const navItems = [
    { path: '/', id: 'home' as const, labelAr: 'الرئيسية', labelEn: 'Home' },
    { path: '/#about', id: 'about' as const, labelAr: 'من نحن', labelEn: 'About' },
    { path: '/services', id: 'services' as const, labelAr: 'الخدمات', labelEn: 'Services' },
    { path: '/projects', id: 'projects' as const, labelAr: 'المشاريع', labelEn: 'Projects' },
    { path: '/contact', id: 'contact' as const, labelAr: 'تواصل معنا', labelEn: 'Contact' },
  ];

  const brandName = lang === 'ar' ? settings.companyNameAr : settings.companyNameEn;

  const handleLink = (path: string) => {
    navigate(path);
  };

  const isNavActive = (id: (typeof navItems)[number]['id']) => {
    if (id === 'home') return isHomeHeroRoute && homeZone === 'hero';
    if (id === 'about') return isHomeHeroRoute && homeZone === 'about';
    if (id === 'services') return route === '/services' || route.startsWith('/services/');
    if (id === 'projects') return route === '/projects' || route.startsWith('/projects/');
    if (id === 'contact') return route === '/contact';
    return false;
  };

  return (
    <header
      className={`${
        isHomeHeroRoute ? 'fixed inset-x-0 top-0' : 'sticky top-0'
      } z-50 w-full transition-[background-color,border-color,box-shadow] duration-300 ${
        isHomeHeroRoute
          ? scrolled
            ? 'border-b border-white/[0.09] bg-[#060A13]/94 text-[#F8FAFC] shadow-[0_12px_34px_rgba(0,0,0,0.62)] backdrop-blur-md'
            : 'border-b border-white/[0.07] bg-gradient-to-b from-[#040812]/90 via-[#040812]/62 to-[#040812]/16 text-[#F8FAFC]'
          : scrolled
          ? 'border-b border-[#C8D5E6] bg-white/98 text-[#0A1628] shadow-xs backdrop-blur-md dark:border-white/[0.09] dark:bg-[#080D18]/96 dark:text-[#F8FAFC]'
          : 'border-b border-[#DFE7F1] bg-white/95 text-[#0A1628] backdrop-blur-md dark:border-white/[0.07] dark:bg-[#080D18]/94 dark:text-[#F8FAFC]'
      }`}
    >
      {/* Primary Top Bar Row — Identical Visual System Across Mobile, Tablet & Laptop */}
      <div
        className={`mx-auto flex max-w-7xl items-center justify-between gap-2 sm:gap-5 px-3.5 transition-all duration-300 sm:px-6 lg:px-8 ${
          isHomeHeroRoute && !scrolled ? 'h-13 sm:h-[4.4rem]' : 'h-13 sm:h-16'
        }`}
      >
        {/* Zone 1: Brand Medallion + Single-Line Company Name */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleLink('/');
          }}
          className="group flex min-w-0 items-center gap-2 sm:gap-3 whitespace-nowrap cursor-pointer focus-visible:rounded-lg"
        >
          <span
            className={`relative flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full p-[1.5px] transition-all duration-300 ${
              isHomeHeroRoute
                ? 'bg-gradient-to-br from-[#7DD3FC] via-[#1D72E8] to-[#081B33] shadow-[0_0_18px_rgba(56,189,248,0.38)] group-hover:shadow-[0_0_26px_rgba(56,189,248,0.6)]'
                : 'bg-gradient-to-br from-[#1D72E8]/80 to-[#0D2544] shadow-xs'
            }`}
          >
            <img
              src={settings.logoUrl}
              alt={brandName}
              loading="eager"
              decoding="sync"
              fetchPriority="high"
              className="h-full w-full rounded-full bg-[#081B33] object-cover brightness-110 contrast-105"
              width={36}
              height={36}
            />
          </span>
          <span
            className={`truncate text-[13px] min-[390px]:text-sm sm:text-base lg:text-[1.0625rem] font-bold tracking-tight transition-colors duration-200 ${
              isHomeHeroRoute
                ? 'text-white group-hover:text-[#7DD3FC]'
                : 'text-[#0A1628] group-hover:text-[#1D72E8] dark:text-white dark:group-hover:text-[#7DD3FC]'
            }`}
          >
            {brandName}
          </span>
        </a>

        {/* Zone 2 (Desktop/Tablet md+): 5 Single-Line Navigation Links */}
        <nav
          aria-label={lang === 'ar' ? 'التنقل الرئيسي' : 'Primary navigation'}
          className="hidden md:flex items-center md:gap-4 lg:gap-8"
        >
          {navItems.map((item) => {
            const active = isNavActive(item.id);
            return (
              <a
                key={item.id}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  handleLink(item.path);
                }}
                aria-current={active ? 'page' : undefined}
                className={`group relative py-1.5 text-[13px] lg:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-200 ${
                  isHomeHeroRoute
                    ? active
                      ? 'text-white font-semibold'
                      : 'text-[#CBD5E1] hover:text-white'
                    : active
                    ? 'text-[#0A1628] font-semibold dark:text-white'
                    : 'text-[#3B4D63] hover:text-[#0A1628] dark:text-[#CBD5E1] dark:hover:text-white'
                }`}
              >
                {lang === 'ar' ? item.labelAr : item.labelEn}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full transition-transform duration-200 origin-center ${
                    isHomeHeroRoute ? 'bg-[#38BDF8]' : 'bg-[#1D72E8] dark:bg-[#38BDF8]'
                  } ${active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}`}
                />
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Small Visitor Theme Toggle (Admin-Controlled) + Language + Compact Primary CTA */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {showThemeToggle && (
            <button
              type="button"
              onClick={toggleVisitorTheme}
              aria-label={
                isDark
                  ? lang === 'ar'
                    ? 'التبديل إلى الوضع الفاتح'
                    : 'Switch to light mode'
                  : lang === 'ar'
                  ? 'التبديل إلى الوضع الليلي'
                  : 'Switch to dark mode'
              }
              title={
                isDark
                  ? lang === 'ar'
                    ? 'الوضع الفاتح'
                    : 'Light Mode'
                  : lang === 'ar'
                  ? 'الوضع الليلي'
                  : 'Dark Mode'
              }
              className={`inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg sm:rounded-xl transition-all duration-200 cursor-pointer shrink-0 ${
                isHomeHeroRoute
                  ? 'border border-white/[0.12] bg-white/[0.04] text-[#7DD3FC] hover:border-[#38BDF8]/55 hover:bg-[#1D72E8]/20 hover:text-white'
                  : 'border border-[#DFE7F1] bg-[#F8FAFC] text-[#3B4D63] hover:border-[#1D72E8]/45 hover:text-[#1D72E8] dark:border-white/[0.12] dark:bg-[#111827] dark:text-[#7DD3FC] dark:hover:border-[#38BDF8]/55 dark:hover:text-white'
              }`}
            >
              {isDark ? (
                <Sun className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={toggleLang}
            aria-label={lang === 'ar' ? 'Switch language to English' : 'تغيير اللغة إلى العربية'}
            className={`group inline-flex h-8 sm:h-9 items-center justify-center gap-1 sm:gap-1.5 rounded-lg sm:rounded-xl px-2 sm:px-3 text-[11px] sm:text-xs font-semibold tracking-wide whitespace-nowrap cursor-pointer transition-all duration-200 shrink-0 ${
              isHomeHeroRoute
                ? 'border border-white/[0.12] bg-white/[0.04] text-[#E2E8F0] hover:border-[#38BDF8]/55 hover:bg-[#1D72E8]/20 hover:text-white'
                : 'border border-[#DFE7F1] bg-[#F8FAFC] text-[#3B4D63] hover:border-[#1D72E8]/45 hover:text-[#0A1628] dark:border-white/[0.12] dark:bg-[#111827] dark:text-[#E2E8F0] dark:hover:border-[#38BDF8]/55 dark:hover:text-white'
            }`}
          >
            <Globe
              aria-hidden="true"
              className={`h-3 w-3 sm:h-3.5 sm:w-3.5 transition-transform duration-300 group-hover:rotate-12 ${
                isHomeHeroRoute ? 'text-[#38BDF8]' : 'text-[#1D72E8] dark:text-[#38BDF8]'
              }`}
            />
            <span>{lang === 'ar' ? 'EN' : 'ع'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleLink('/#start-project-form')}
            className={`group relative inline-flex h-8 sm:h-9 items-center justify-center overflow-hidden rounded-lg sm:rounded-xl px-2.5 sm:px-4.5 text-[11px] sm:text-xs font-bold text-white whitespace-nowrap shrink-0 cursor-pointer transition-all duration-200 ${
              isHomeHeroRoute
                ? 'border border-[#7DD3FC]/45 bg-gradient-to-b from-[#2580F5] to-[#1354B5] shadow-[0_6px_20px_rgba(29,114,232,0.38)] hover:-translate-y-0.5 hover:shadow-[0_8px_26px_rgba(56,189,248,0.5)] hover:brightness-105'
                : 'bg-[#1D72E8] hover:bg-[#155CC0] shadow-xs'
            }`}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 translate-x-[-160%] bg-gradient-to-r from-transparent via-white/18 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[160%]"
            />
            <span className="relative z-10">
              {lang === 'ar' ? 'ابدأ مشروعك' : 'Start Project'}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Integrated Secondary Nav Strip — Collapses Smoothly on Scroll Down While Primary Top Bar Stays Fixed */}
      <div
        className={`grid md:hidden transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          subNavVisible ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'
        }`}
      >
        <div className="overflow-hidden">
          <nav
            aria-label={lang === 'ar' ? 'التنقل الرئيسي للجوال' : 'Mobile primary navigation'}
            className={`flex items-center justify-around gap-1 overflow-x-auto border-t px-2.5 py-1.5 ${
              isHomeHeroRoute
                ? 'border-white/[0.07] bg-[#060A13]/82'
                : 'border-[#DFE7F1]/80 bg-white/92 dark:border-white/[0.07] dark:bg-[#0C1220]/96'
            }`}
          >
            {navItems.map((item) => {
              const active = isNavActive(item.id);
              return (
                <a
                  key={item.id}
                  href={item.path}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLink(item.path);
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-1.5 px-1.5 text-[11.5px] min-[390px]:text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    isHomeHeroRoute
                      ? active
                        ? 'text-white font-semibold'
                        : 'text-[#CBD5E1]/90 hover:text-white'
                      : active
                      ? 'text-[#1D72E8] font-semibold dark:text-[#7DD3FC]'
                      : 'text-[#3B4D63] hover:text-[#0A1628] dark:text-[#CBD5E1] dark:hover:text-white'
                  }`}
                >
                  {lang === 'ar' ? item.labelAr : item.labelEn}
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-1 -bottom-0.5 h-[2px] rounded-full transition-transform duration-200 origin-center ${
                      isHomeHeroRoute ? 'bg-[#38BDF8]' : 'bg-[#1D72E8] dark:bg-[#38BDF8]'
                    } ${active ? 'scale-x-100' : 'scale-x-0'}`}
                  />
                </a>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
};
