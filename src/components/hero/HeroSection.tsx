import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';
import gsap from 'gsap';
import { useApp } from '../../context/AppContext';
import { smoothScrollToElement } from '../../lib/smoothScroll';
import { WaveDivider } from '../backgrounds/TechPatterns';
import heroBackdropImg from '../../assets/images/hero_studio_centerpiece_1796852141384.jpg';

const HeroEmblem3D = lazy(() =>
  import('./HeroEmblem3D').catch(() => ({
    default: ({ onFallbackRequired }: { isRtl: boolean; onFallbackRequired?: () => void }) => {
      useEffect(() => {
        onFallbackRequired?.();
      }, [onFallbackRequired]);
      return null;
    },
  }))
);

class Hero3DBoundary extends React.Component<
  { onError: () => void; children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.failed) return null;
    return this.props.children;
  }
}

const HERO_HIGHLIGHTS = [
  { ar: 'المواقع والمتاجر الإلكترونية 24/7', en: 'Websites & 24/7 E-Commerce' },
  { ar: 'الأنظمة الإدارية والشبكات والمراقبة', en: 'Systems, Networks & Surveillance' },
  { ar: 'الذكاء الاصطناعي والسحابة والأمن السيبراني', en: 'AI, Cloud & Cybersecurity' },
];

function sanitizeHeroEyebrow(raw: string, isRtl: boolean): string {
  const cleaned = raw
    .replace(/Advanced Technology\s*[·•-]\s*/gi, '')
    .replace(/صنعاء[،,\s]*اليمن/g, '')
    .replace(/Sana['’]?a[,\s]*Yemen/gi, '')
    .replace(/^[·•\s-]+|[·•\s-]+$/g, '')
    .trim();

  if (cleaned) return cleaned;
  return isRtl
    ? 'بناء المستقبل الرقمي · ابتكار، اتصال، ريادة'
    : 'Building the Digital Future · Innovation, Connection, Leadership';
}

function splitHeadlineLines(raw: string, isRtl: boolean): { primary: string; highlight?: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { primary: trimmed };

  for (const sep of ['…', '...', '—', '|', ':']) {
    const idx = trimmed.indexOf(sep);
    if (idx > 0 && idx < trimmed.length - sep.length) {
      return {
        primary: trimmed.slice(0, idx + sep.length).trim(),
        highlight: trimmed.slice(idx + sep.length).trim(),
      };
    }
  }

  if (!isRtl) {
    const words = trimmed.split(/\s+/);
    if (words.length >= 4) {
      const splitAt = Math.ceil(words.length / 2);
      return {
        primary: words.slice(0, splitAt).join(' '),
        highlight: words.slice(splitAt).join(' '),
      };
    }
  }

  return { primary: trimmed };
}

export const HeroSection: React.FC = () => {
  const { lang, navigate, content, lowBandwidthMode, isDark } = useApp();
  const [webglFailed, setWebglFailed] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const heroCopyRef = useRef<HTMLDivElement | null>(null);

  const isRtl = lang === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const show3D = !prefersReducedMotion && !webglFailed;
  const handleWebglFallback = useCallback(() => setWebglFailed(true), []);

  const eyebrowText = sanitizeHeroEyebrow(
    isRtl ? content.heroEyebrowAr : content.heroEyebrowEn,
    isRtl
  );
  const rawHeadline = isRtl ? content.heroTitleAr : content.heroTitleEn;
  const { primary: headlinePrimary, highlight: headlineHighlight } = splitHeadlineLines(
    rawHeadline,
    isRtl
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPrefersReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  useEffect(() => {
    if (lowBandwidthMode || prefersReducedMotion || !heroCopyRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.hero-reveal',
        { y: 20, opacity: 0.9 },
        {
          y: 0,
          opacity: 1,
          duration: 0.72,
          stagger: 0.08,
          ease: 'power3.out',
        }
      );
    }, heroCopyRef);

    return () => ctx.revert();
  }, [lowBandwidthMode, prefersReducedMotion, lang]);

  return (
    <section
      id="hero"
      aria-labelledby="hero-title"
      className="surface-dark relative isolate flex min-h-[100svh] w-full flex-col justify-between overflow-hidden bg-[#030712] text-[#F8FAFC]"
    >
      {/* Layer 0: Deep Obsidian-Sapphire Atmospheric Field BEHIND the 3D Digital Network */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <img
          src={
            content.heroBackdropUrl &&
            !content.heroBackdropUrl.includes('hero_reel_ai_security')
              ? content.heroBackdropUrl
              : heroBackdropImg
          }
          alt=""
          width={1920}
          height={1080}
          loading="eager"
          decoding="async"
          className={`h-full w-full object-cover object-center transition-opacity duration-700 ${
            show3D ? 'opacity-[0.12] scale-[1.03]' : 'opacity-80'
          }`}
        />
        <div
          className="absolute inset-0"
          style={{
            background: show3D
              ? 'radial-gradient(ellipse 78% 64% at 50% 45%, rgba(56, 189, 248, 0.16) 0%, rgba(16, 46, 94, 0.52) 44%, rgba(4, 11, 22, 0.96) 86%)'
              : 'linear-gradient(180deg, rgba(4, 11, 22, 0.42) 0%, rgba(4, 11, 22, 0.28) 46%, rgba(4, 11, 22, 0.84) 100%)',
          }}
        />
      </div>

      {/* Layer 1: Full-Bleed Live Interactive Transparent 3D Sculpture, Gyroscopic Rings & Moving Aurora */}
      {show3D && (
        <div className="pointer-events-none absolute inset-0 z-[2]">
          <Hero3DBoundary onError={handleWebglFallback}>
            <Suspense fallback={null}>
              <HeroEmblem3D isRtl={isRtl} onFallbackRequired={handleWebglFallback} />
            </Suspense>
          </Hero3DBoundary>
        </div>
      )}

      {/* Layer 2: Soft Radial Reading Scrim + Edge Vignette — Keeps 3D Alive While Guaranteeing 100% Text Clarity */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[3]"
        style={{
          background:
            'radial-gradient(ellipse 68% 46% at 50% 48%, rgba(3, 8, 18, 0.72) 0%, rgba(3, 8, 18, 0.42) 48%, rgba(3, 8, 18, 0) 82%), linear-gradient(180deg, rgba(3, 7, 18, 0.24) 0%, rgba(3, 7, 18, 0) 24%, rgba(3, 7, 18, 0) 74%, rgba(3, 7, 18, 0.72) 100%)',
        }}
      />

      {/* Layer 3: Minimalist Executive Hero Composition (Fazaa-Web Restraint, Breathable Proportions) */}
      <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-4 pt-28 pb-8 text-center sm:px-8 sm:pt-32 sm:pb-12">
        <div ref={heroCopyRef} className="w-full max-w-2xl">
          {/* Quiet Minimal Eyebrow */}
          <div className="hero-reveal mb-3.5 sm:mb-4 flex items-center justify-center gap-2.5">
            <span aria-hidden="true" className="h-px w-6 bg-[#56B4FF]/70" />
            <p className="text-[11px] sm:text-xs font-semibold tracking-wide text-[#BAE6FD] [text-shadow:0_2px_10px_rgba(3,7,18,0.95)]">
              {eyebrowText}
            </p>
            <span aria-hidden="true" className="h-px w-6 bg-[#56B4FF]/70" />
          </div>

          {/* Refined, Compact Display Headline Across All Devices */}
          <h1
            id="hero-title"
            className={`hero-reveal text-balance font-extrabold text-white [text-shadow:0_4px_24px_rgba(3,7,18,0.95)] ${
              isRtl
                ? 'text-[1.45rem] min-[390px]:text-[1.6rem] sm:text-[2.1rem] md:text-[2.45rem] lg:text-[2.75rem] leading-[1.35]'
                : 'text-[1.4rem] min-[390px]:text-[1.55rem] sm:text-[2.05rem] md:text-[2.4rem] lg:text-[2.7rem] leading-[1.2] tracking-[-0.02em]'
            }`}
          >
            {headlinePrimary}
            {headlineHighlight && (
              <span className="mt-1 block bg-gradient-to-l from-white via-[#BAE6FD] to-[#7DD3FC] bg-clip-text text-transparent drop-shadow-[0_3px_14px_rgba(3,7,18,0.98)]">
                {headlineHighlight}
              </span>
            )}
          </h1>

          {/* Compact Side-by-Side Actions on Mobile & Desktop */}
          <div className="hero-reveal mt-5 sm:mt-7 flex flex-row flex-wrap items-center justify-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => smoothScrollToElement('start-project')}
              className="group relative inline-flex h-11 items-center justify-center gap-2 overflow-hidden rounded-xl border border-[#7DD3FC]/50 bg-[#1D72E8] px-4.5 sm:px-6 text-xs sm:text-sm font-bold text-white shadow-[0_10px_28px_rgba(29,114,232,0.42)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#2580F5] hover:shadow-[0_14px_34px_rgba(56,189,248,0.5)] cursor-pointer whitespace-nowrap shrink-0"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 translate-x-[-160%] bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[160%]"
              />
              <span className="relative z-10 inline-flex items-center gap-2">
                <span>{isRtl ? content.heroPrimaryCtaAr : content.heroPrimaryCtaEn}</span>
                <ArrowIcon
                  className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
            </button>

            <a
              href="/services"
              onClick={(e) => {
                e.preventDefault();
                navigate('/services');
              }}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-[#040E1A]/82 backdrop-blur-xs px-4.5 sm:px-6 text-xs sm:text-sm font-semibold text-white shadow-[0_6px_20px_rgba(2,8,18,0.55)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#7DD3FC]/75 hover:bg-[#1D72E8]/28 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{isRtl ? content.heroSecondaryCtaAr : content.heroSecondaryCtaEn}</span>
              <ArrowIcon className="h-3.5 w-3.5 text-[#56B4FF]" aria-hidden="true" />
            </a>
          </div>

          {/* Responsive Highlights Strip: Wraps Gracefully on Narrow Phones, Single Clean Row on Tablet & Desktop */}
          <div className="hero-reveal mx-auto mt-5 sm:mt-7 max-w-xl sm:max-w-2xl">
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 sm:gap-3.5">
              {HERO_HIGHLIGHTS.map((item, idx) => (
                <React.Fragment key={item.en}>
                  {idx > 0 && (
                    <span
                      aria-hidden="true"
                      className="hidden min-[420px]:inline text-[#7DD3FC]/85 text-xs leading-none"
                    >
                      •
                    </span>
                  )}
                  <span className="text-[11px] sm:text-xs font-medium leading-[1.45] text-[#E2E8F0] [text-shadow:0_2px_10px_rgba(3,7,18,0.98)] text-balance">
                    {isRtl ? item.ar : item.en}
                  </span>
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Layer 4: Quiet Minimal Scroll Cue + Seamless Wave Transition */}
      <div className="relative z-10">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-center px-4 pb-2 sm:px-6 lg:px-8">
          <a
            href="#about"
            onClick={(e) => {
              e.preventDefault();
              smoothScrollToElement('about');
            }}
            className="inline-flex items-center gap-1.5 py-1 text-[11px] font-medium text-[#94A3B8]/85 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowDown className="h-3 w-3 text-[#56B4FF]" aria-hidden="true" />
            <span>{isRtl ? 'مرّر لاستكشاف المزيد' : 'Scroll to discover more'}</span>
          </a>
        </div>
        <WaveDivider
          topColor="transparent"
          bottomColor={isDark ? '#0D1320' : '#F4F7FB'}
          accentColor="#38BDF8"
          flip={isRtl}
        />
      </div>
    </section>
  );
};
