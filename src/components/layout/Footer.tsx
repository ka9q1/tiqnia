import React from 'react';
import { Globe, Mail, MapPin } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { TechPattern } from '../backgrounds/TechPatterns';

export const Footer: React.FC = () => {
  const { lang, toggleLang, navigate, settings, content } = useApp();

  const links = [
    { path: '/', labelAr: 'الرئيسية', labelEn: 'Home' },
    { path: '/#about', labelAr: 'من نحن', labelEn: 'About' },
    { path: '/services', labelAr: 'الخدمات', labelEn: 'Services' },
    { path: '/projects', labelAr: 'المشاريع', labelEn: 'Projects' },
    { path: '/contact', labelAr: 'تواصل معنا', labelEn: 'Contact' },
  ];

  return (
    <footer className="relative overflow-hidden border-t border-white/10 dark:border-white/[0.07] bg-[#040E1A] dark:bg-[#04070E] text-[#CBD5E1]">
      {/* Domain-Authentic Footer Backdrop: Subtle Architectural Horizon + Emblem Blueprint */}
      <img
        src={content.ctaBackdropUrl || '/src/assets/images/cta_tech_horizon_1796781055521.jpg'}
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.07] mix-blend-luminosity"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#040E1A]/95 via-[#040E1A]/85 to-[#040E1A] dark:from-[#04070E]/94 dark:via-[#050A14]/88 dark:to-[#04070E]"
      />
      <TechPattern variant="emblem-blueprint" tone="dark" intensity="standard" mask="corners" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-12 sm:py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:gap-10 md:grid-cols-12">
          {/* Brand Summary */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <img
                src={settings.logoUrl}
                alt={lang === 'ar' ? settings.companyNameAr : settings.companyNameEn}
                className="h-11 w-11 rounded-full object-cover border border-white/20"
                width={44}
                height={44}
              />
              <div>
                <p className="text-base font-bold text-white">
                  {lang === 'ar' ? settings.companyNameAr : settings.companyNameEn}
                </p>
                <p className="text-xs text-[#94A3B8]">
                  {lang === 'ar' ? settings.companyNameEn : settings.companyNameAr}
                </p>
              </div>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-[#94A3B8]">
              {lang === 'ar' ? settings.taglineAr : settings.taglineEn}
            </p>
          </div>

          {/* Navigation Links */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold text-white">
              {lang === 'ar' ? 'روابط الموقع' : 'Navigation'}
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
                    className="text-[#94A3B8] transition-colors hover:text-white"
                  >
                    {lang === 'ar' ? item.labelAr : item.labelEn}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Confirmed Contact & Clean Actions */}
          <div className="md:col-span-4 space-y-3">
            <h3 className="text-sm font-semibold text-white">
              {lang === 'ar' ? 'بيانات التواصل' : 'Contact Information'}
            </h3>
            <div className="space-y-2.5 text-sm text-[#94A3B8]">
              <p className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-[#56B4FF] shrink-0" aria-hidden="true" />
                <span>{lang === 'ar' ? settings.locationAr : settings.locationEn}</span>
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
                <p className="text-sm font-mono-tabular text-[#CBD5E1]">{settings.phone}</p>
              )}
              {settings.facebookUrl && (
                <p>
                  <a
                    href={settings.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#56B4FF] hover:underline"
                  >
                    {lang === 'ar' ? 'الصفحة الرسمية على Facebook' : 'Official Facebook Page'}
                  </a>
                </p>
              )}
            </div>

            <div className="pt-4 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={toggleLang}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-white/30 hover:text-white transition-colors"
              >
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === 'ar' ? 'English' : 'العربية'}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="mt-10 sm:mt-12 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 border-t border-white/10 pt-6 text-center sm:text-start text-xs text-[#64748B]">
          <p>
            © {new Date().getFullYear()}{' '}
            {lang === 'ar' ? settings.companyNameAr : settings.companyNameEn}.{' '}
            {lang === 'ar' ? 'جميع الحقوق محفوظة.' : 'All rights reserved.'}
          </p>
          <p className="font-mono-tabular sm:text-end">
            {lang === 'ar'
              ? 'مواقع ومتاجر إلكترونية · أنظمة وشبكات ومراقبة · ذكاء اصطناعي'
              : 'Websites & E-Commerce · Systems & Networks · AI & Cybersecurity'}
          </p>
        </div>
      </div>
    </footer>
  );
};
