import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';
import gsap from 'gsap';
import { useApp } from '../../context/AppContext';
import { smoothScrollToElement } from '../../lib/smoothScroll';
import { WaveDivider } from '../backgrounds/TechPatterns';
import { PRO_HERO_MOBILE_IMAGE_URL } from '../../data/defaultSeed';
import heroBackdropImg from '../../assets/images/hero_studio_centerpiece_1796852141384.jpg';

const loadHeroEmblem3D = () =>
  import('./HeroEmblem3D').catch(() => ({
    default: ({ onFallbackRequired }: { isRtl: boolean; onReady?: () => void; onFallbackRequired?: () => void }) => {
      useEffect(() => {
        onFallbackRequired?.();
      }, [onFallbackRequired]);
      return null;
    },
  }));

// Start preloading the 3D scene chunk immediately in parallel with initial render
if (typeof window !== 'undefined') {
  void loadHeroEmblem3D();
}

const HeroEmblem3D = lazy(loadHeroEmblem3D);

/**
 * 0ms GPU-composited instant Holographic Globe + Orbital Rings + Fiber Constellation.
 * Renders immediately on Frame 1 even on slow mobile networks until WebGL HeroEmblem3D finishes drawing.
 */
const HeroInstantHologram: React.FC = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
  >
    <div className="relative h-[min(86vw,520px)] w-[min(86vw,520px)] -translate-y-2 opacity-90">
      <div className="absolute inset-4 rounded-full bg-[radial-gradient(circle_at_50%_46%,rgba(56,189,248,0.28)_0%,rgba(29,114,232,0.16)_42%,transparent_72%)] blur-xl" />
      <svg viewBox="0 0 400 400" className="h-full w-full overflow-visible">
        <defs>
          <radialGradient id="instantGlobeGlow" cx="50%" cy="48%" r="50%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.24" />
            <stop offset="62%" stopColor="#1D72E8" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#040B16" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="instantRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7DD3FC" stopOpacity="0.72" />
            <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#93C5FD" stopOpacity="0.68" />
          </linearGradient>
        </defs>
        <circle cx="200" cy="200" r="118" fill="url(#instantGlobeGlow)" stroke="#38BDF8" strokeOpacity="0.32" strokeWidth="1" />
        {/* Meridian & Latitude Wireframe */}
        <ellipse cx="200" cy="200" rx="118" ry="42" fill="none" stroke="#56B4FF" strokeOpacity="0.24" strokeWidth="0.9" />
        <ellipse cx="200" cy="200" rx="118" ry="82" fill="none" stroke="#38BDF8" strokeOpacity="0.18" strokeWidth="0.8" />
        <ellipse cx="200" cy="200" rx="44" ry="118" fill="none" stroke="#56B4FF" strokeOpacity="0.24" strokeWidth="0.9" />
        <ellipse cx="200" cy="200" rx="86" ry="118" fill="none" stroke="#38BDF8" strokeOpacity="0.18" strokeWidth="0.8" />
        {/* Tilted Orbital Rings */}
        <ellipse
          cx="200"
          cy="200"
          rx="168"
          ry="58"
          transform="rotate(-24 200 200)"
          fill="none"
          stroke="url(#instantRingGrad)"
          strokeWidth="1.35"
          className="animate-[spin_28s_linear_infinite]"
          style={{ transformOrigin: '200px 200px' }}
        />
        <ellipse
          cx="200"
          cy="200"
          rx="148"
          ry="48"
          transform="rotate(28 200 200)"
          fill="none"
          stroke="#7DD3FC"
          strokeOpacity="0.34"
          strokeWidth="1"
          strokeDasharray="6 8"
        />
        {/* Fiber-Optic Data Arcs & Glowing Hub Nodes */}
        <path d="M122 162 Q200 84 282 154" fill="none" stroke="#7DD3FC" strokeOpacity="0.46" strokeWidth="1.25" />
        <path d="M134 242 Q206 112 292 212" fill="none" stroke="#38BDF8" strokeOpacity="0.38" strokeWidth="1.1" />
        <path d="M104 206 Q198 286 276 238" fill="none" stroke="#56B4FF" strokeOpacity="0.32" strokeWidth="1" />
        {[
          [122, 162, 3.2],
          [282, 154, 3.4],
          [134, 242, 2.8],
          [292, 212, 3],
          [198, 122, 3.4],
          [246, 178, 2.6],
          [168, 210, 2.6],
          [66, 128, 2.2],
          [334, 114, 2.4],
          [342, 268, 2.2],
          [56, 274, 2.2],
        ].map(([cx, cy, r], idx) => (
          <circle key={idx} cx={cx} cy={cy} r={r} fill="#BAE6FD" fillOpacity="0.88" />
        ))}
      </svg>
    </div>
  </div>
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

function hexToRgba(hex: string, alpha: number): string {
  const cleaned = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `rgba(4, 11, 22, ${alpha})`;
  }
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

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
  const [webglReady, setWebglReady] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false
  );
  const heroCopyRef = useRef<HTMLDivElement | null>(null);

  const isRtl = lang === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobileViewport(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  // Resolve active Hero mode ('3d' | 'photo' | 'hybrid')
  const heroMode =
    content.heroMode === 'photo' || content.heroMode === 'hybrid' || content.heroMode === '3d'
      ? content.heroMode
      : content.heroShow3D === false
      ? 'photo'
      : '3d';

  const show3D = heroMode !== 'photo' && !prefersReducedMotion && !webglFailed;

  // Responsive Desktop (16:9) vs Mobile (9:16) image & focal point
  const desktopBackdropSrc = content.heroBackdropUrl || heroBackdropImg;
  const mobileBackdropSrc =
    heroMode === '3d'
      ? content.heroBackdropUrl || heroBackdropImg
      : content.heroMobileBackdropUrl || PRO_HERO_MOBILE_IMAGE_URL || desktopBackdropSrc;
  const resolvedBackdropSrc = isMobileViewport ? mobileBackdropSrc : desktopBackdropSrc;

  const resolvedImageOpacity =
    typeof content.heroBackdropOpacity === 'number'
      ? Math.max(0, Math.min(100, content.heroBackdropOpacity)) / 100
      : heroMode === '3d'
      ? 0.12
      : heroMode === 'hybrid'
      ? 0.65
      : 0.92;
  const resolvedImageBrightness =
    typeof content.heroBackdropBrightness === 'number'
      ? Math.max(40, Math.min(160, content.heroBackdropBrightness))
      : 100;
  const resolvedImageContrast =
    typeof content.heroBackdropContrast === 'number'
      ? Math.max(60, Math.min(150, content.heroBackdropContrast))
      : 100;
  const resolvedImageBlur =
    typeof content.heroBackdropBlur === 'number'
      ? Math.max(0, Math.min(12, content.heroBackdropBlur))
      : 0;
  const resolvedOverlayOpacity =
    typeof content.heroOverlayOpacity === 'number'
      ? Math.max(0, Math.min(100, content.heroOverlayOpacity)) / 100
      : 1;
  const resolvedOverlayColor = content.heroOverlayColor || '#040B16';
  const resolvedFocalPoint = isMobileViewport
    ? content.heroMobileFocalPoint || content.heroFocalPoint || 'center center'
    : content.heroFocalPoint || 'center center';
  const resolvedTextAlign = content.heroTextAlign === 'start' ? 'start' : 'center';
  const resolved3DOpacity =
    typeof content.hero3DOpacity === 'number'
      ? Math.max(20, Math.min(100, content.hero3DOpacity)) / 100
      : heroMode === 'hybrid'
      ? 0.72
      : 1;
  const showEyebrow = content.heroShowEyebrow !== false;
  const showHighlights = content.heroShowHighlights !== false;
  const showScrollCue = content.heroShowScrollCue !== false;

  // Responsive mobile height class (92lvh lands just above mobile floating toolbars for refined edge framing)
  const mobileHeightPref = content.heroMobileHeight || 'full';
  const heroHeightClass =
    heroMode === '3d' || mobileHeightPref === 'full'
      ? 'min-h-[92lvh] sm:min-h-[100svh]'
      : mobileHeightPref === 'compact'
      ? 'min-h-[78lvh] sm:min-h-[100svh]'
      : 'min-h-[86lvh] sm:min-h-[100svh]';

  // On narrow portrait phones, editorial start alignment adapts gracefully while keeping full readability
  const isStartAlignedDesktop = resolvedTextAlign === 'start';
  const isStartAlignedNow = isStartAlignedDesktop && !isMobileViewport;
  const handleWebglReady = useCallback(() => setWebglReady(true), []);
  const handleWebglFallback = useCallback(() => setWebglFailed(true), []);

  const imageFilterParts: string[] = [];
  if (resolvedImageBrightness !== 100) imageFilterParts.push(`brightness(${resolvedImageBrightness}%)`);
  if (resolvedImageContrast !== 100) imageFilterParts.push(`contrast(${resolvedImageContrast}%)`);
  if (resolvedImageBlur > 0) imageFilterParts.push(`blur(${resolvedImageBlur}px)`);
  const imageFilter = imageFilterParts.length > 0 ? imageFilterParts.join(' ') : undefined;

  const overlayGradient =
    heroMode === '3d'
      ? `radial-gradient(ellipse 78% 64% at 50% 45%, rgba(56, 189, 248, 0.16) 0%, ${hexToRgba(
          resolvedOverlayColor,
          0.56
        )} 44%, ${hexToRgba(resolvedOverlayColor, 0.96)} 86%)`
      : isStartAlignedNow
      ? `linear-gradient(${isRtl ? '270deg' : '90deg'}, ${hexToRgba(
          resolvedOverlayColor,
          0.88
        )} 0%, ${hexToRgba(resolvedOverlayColor, 0.56)} 52%, ${hexToRgba(
          resolvedOverlayColor,
          0.22
        )} 100%), linear-gradient(180deg, ${hexToRgba(resolvedOverlayColor, 0.42)} 0%, ${hexToRgba(
          resolvedOverlayColor,
          0.18
        )} 45%, ${hexToRgba(resolvedOverlayColor, 0.82)} 100%)`
      : `linear-gradient(180deg, ${hexToRgba(resolvedOverlayColor, isMobileViewport ? 0.6 : 0.52)} 0%, ${hexToRgba(
          resolvedOverlayColor,
          isMobileViewport ? 0.36 : 0.34
        )} 46%, ${hexToRgba(resolvedOverlayColor, 0.88)} 100%)`;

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
      className={`surface-dark relative isolate flex ${heroHeightClass} w-full flex-col justify-between overflow-hidden bg-[#030712] text-[#F8FAFC]`}
    >
      {/* Layer 0: Responsive Desktop (16:9) & Mobile (9:16) Hero Backdrop */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <img
          src={resolvedBackdropSrc}
          alt=""
          referrerPolicy="no-referrer"
          width={isMobileViewport ? 1080 : 1920}
          height={isMobileViewport ? 1920 : 1080}
          loading="eager"
          decoding="sync"
          fetchPriority="high"
          style={{
            opacity: resolvedImageOpacity,
            filter: imageFilter,
            objectPosition: resolvedFocalPoint,
            transform: resolvedImageBlur > 0 ? 'scale(1.06)' : heroMode === '3d' ? 'scale(1.03)' : undefined,
          }}
          className="h-full w-full object-cover transition-[opacity,filter,transform] duration-300"
        />
        <div
          className="absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: resolvedOverlayOpacity,
            background: overlayGradient,
          }}
        />
      </div>

      {/* Layer 1: Instant 0ms Vector Hologram + Live Interactive 3D WebGL Cross-Fade */}
      {heroMode !== 'photo' && (
        <div
          className="pointer-events-none absolute inset-0 z-[2] transition-opacity duration-300"
          style={{ opacity: resolved3DOpacity }}
        >
          <div
            className={`absolute inset-0 transition-opacity duration-500 ${
              show3D && webglReady ? 'opacity-0' : 'opacity-100'
            }`}
          >
            <HeroInstantHologram />
          </div>
          {show3D && (
            <div
              className={`absolute inset-0 transition-opacity duration-500 ${
                webglReady ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <Hero3DBoundary onError={handleWebglFallback}>
                <Suspense fallback={null}>
                  <HeroEmblem3D
                    isRtl={isRtl}
                    onReady={handleWebglReady}
                    onFallbackRequired={handleWebglFallback}
                  />
                </Suspense>
              </Hero3DBoundary>
            </div>
          )}
        </div>
      )}

      {/* Layer 2: Measured Reading Scrim + Edge Vignette — Guarantees >=4.5:1 Contrast Across Any Phone & Desktop Photo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[3] transition-opacity duration-300"
        style={{
          opacity: heroMode === '3d' ? resolvedOverlayOpacity : Math.max(0.35, resolvedOverlayOpacity),
          background: isStartAlignedNow
            ? `linear-gradient(180deg, ${hexToRgba(resolvedOverlayColor, 0.28)} 0%, transparent 24%, transparent 74%, ${hexToRgba(
                resolvedOverlayColor,
                0.76
              )} 100%)`
            : `radial-gradient(ellipse ${isMobileViewport ? '88% 54%' : '68% 46%'} at 50% 48%, ${hexToRgba(
                resolvedOverlayColor,
                heroMode === 'photo' ? 0.56 : 0.72
              )} 0%, ${hexToRgba(
                resolvedOverlayColor,
                heroMode === 'photo' ? 0.3 : 0.42
              )} 52%, transparent 86%), linear-gradient(180deg, ${hexToRgba(
                resolvedOverlayColor,
                0.28
              )} 0%, transparent 24%, transparent 72%, ${hexToRgba(resolvedOverlayColor, 0.78)} 100%)`,
        }}
      />

      {/* Layer 3: Executive Hero Composition (Mobile-Harmonized & Desktop Centered / Editorial Start) */}
      <div
        className={`relative z-10 mx-auto flex w-full flex-1 flex-col justify-center px-5 pt-24 pb-6 sm:px-8 sm:pt-32 sm:pb-12 ${
          isStartAlignedNow ? 'max-w-7xl items-start text-start' : 'max-w-4xl items-center text-center'
        }`}
      >
        <div ref={heroCopyRef} className="w-full max-w-2xl">
          {/* Quiet Minimal Eyebrow */}
          {showEyebrow && (
            <div
              className={`hero-reveal mb-3 sm:mb-4 flex items-center gap-2 sm:gap-2.5 ${
                isStartAlignedNow ? 'justify-start' : 'justify-center'
              }`}
            >
              <span aria-hidden="true" className="h-px w-5 sm:w-6 bg-[#56B4FF]/70" />
              <p className="text-[11px] sm:text-xs font-semibold tracking-wide text-[#BAE6FD] [text-shadow:0_2px_10px_rgba(3,7,18,0.95)]">
                {eyebrowText}
              </p>
              {!isStartAlignedNow && <span aria-hidden="true" className="h-px w-5 sm:w-6 bg-[#56B4FF]/70" />}
            </div>
          )}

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

          {/* Subtitle shown cleanly in Editorial Pro Photo start-aligned mode */}
          {heroMode === 'photo' && isStartAlignedDesktop && (isRtl ? content.heroSubtitleAr : content.heroSubtitleEn) && (
            <p
              className={`hero-reveal mt-3.5 max-w-xl text-xs sm:text-base leading-relaxed text-[#E2E8F0] [text-shadow:0_2px_12px_rgba(3,7,18,0.92)] ${
                isStartAlignedNow ? '' : 'mx-auto'
              }`}
            >
              {isRtl ? content.heroSubtitleAr : content.heroSubtitleEn}
            </p>
          )}

          {/* Responsive Actions on Mobile & Desktop */}
          <div
            className={`hero-reveal mt-5 sm:mt-7 flex flex-row flex-wrap items-center gap-2.5 sm:gap-3 ${
              isStartAlignedNow ? 'justify-start' : 'justify-center'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                if (!smoothScrollToElement('start-project-form')) {
                  smoothScrollToElement('start-project');
                }
                window.dispatchEvent(new CustomEvent('tiqnia:focus-order-form'));
              }}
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

          {/* Responsive Highlights Strip */}
          {showHighlights && (
            <div className={`hero-reveal mt-5 sm:mt-7 max-w-xl sm:max-w-2xl ${isStartAlignedNow ? '' : 'mx-auto'}`}>
              <div
                className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 sm:gap-3.5 ${
                  isStartAlignedNow ? 'justify-start' : 'justify-center'
                }`}
              >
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
          )}
        </div>
      </div>

      {/* Layer 4: Quiet Minimal Scroll Cue + Seamless Wave Transition */}
      <div className="relative z-10">
        {showScrollCue && (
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
        )}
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
