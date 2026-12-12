import React, { useEffect, useId, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export type TechPatternVariant =
  | 'emblem-blueprint'
  | 'rack-topology'
  | 'neural-waves'
  | 'security-mesh'
  | 'circuit-conduit'
  | 'telemetry-horizon';

interface TechPatternProps {
  variant: TechPatternVariant;
  tone?: 'dark' | 'light';
  intensity?: 'quiet' | 'standard' | 'rich';
  mask?: 'edges' | 'corners' | 'none';
  className?: string;
}

/**
 * Refined architectural background blueprints with gentle edge-masking and
 * restrained opacity so typography, cards, and media stay clean and legible
 * across mobile, tablet, and desktop screens.
 */
export const TechPattern: React.FC<TechPatternProps> = ({
  variant,
  tone = 'dark',
  intensity = 'standard',
  mask = 'edges',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const strokeColor = tone === 'dark' ? '#38BDF8' : '#1D72E8';
  const secondaryColor = tone === 'dark' ? '#60A5FA' : '#0F4C9E';
  const subtleGridColor =
    tone === 'dark' ? 'rgba(148, 163, 184, 0.26)' : 'rgba(29, 114, 232, 0.20)';
  const minorGridColor =
    tone === 'dark' ? 'rgba(148, 163, 184, 0.13)' : 'rgba(29, 114, 232, 0.10)';

  // Crisp, clearly visible architectural blueprint levels with soft central easing
  const baseOpacity =
    tone === 'dark'
      ? intensity === 'rich'
        ? 'opacity-[0.30]'
        : intensity === 'quiet'
        ? 'opacity-[0.16]'
        : 'opacity-[0.23]'
      : intensity === 'rich'
      ? 'opacity-[0.22]'
      : intensity === 'quiet'
      ? 'opacity-[0.11]'
      : 'opacity-[0.16]';

  const maskClass =
    mask === 'corners'
      ? 'tech-pattern-mask-corners'
      : mask === 'none'
      ? ''
      : 'tech-pattern-mask-edges';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${maskClass} ${className}`}
    >
      <div className="absolute -inset-[14%] h-[128%] w-[128%] scale-[0.78] sm:-inset-[6%] sm:h-[112%] sm:w-[112%] sm:scale-[0.9] lg:inset-0 lg:h-full lg:w-full lg:scale-100 transform-gpu">
        {/* 1. Minimal CAD Drafting Grid & Corner Traces */}
      {variant === 'emblem-blueprint' && (
        <svg className={`h-full w-full ${baseOpacity}`} xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id={`cad-sub-${uid}`} width="40" height="40" patternUnits="userSpaceOnUse">
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke={minorGridColor}
                strokeWidth="0.75"
              />
            </pattern>
            <pattern id={`cad-tile-${uid}`} width="320" height="320" patternUnits="userSpaceOnUse">
              <rect width="320" height="320" fill={`url(#cad-sub-${uid})`} />
              <path
                d="M 160 0 V 320 M 0 160 H 320"
                fill="none"
                stroke={subtleGridColor}
                strokeWidth="0.85"
              />
              {/* Sparse CAD Crosshairs */}
              <path
                d="M 154 160 H 166 M 160 154 V 166 M -5 0 H 5 M 0 -5 V 5"
                stroke={strokeColor}
                strokeWidth="0.95"
                strokeOpacity="0.6"
              />
              {/* Clean 45-Degree Architectural Trace */}
              <g fill="none" stroke={strokeColor} strokeWidth="1">
                <path d="M 0 40 H 88 L 120 72 H 232 L 264 40 H 320" strokeOpacity="0.8" />
                <path d="M 0 280 H 72 L 104 248 H 216 L 248 280 H 320" stroke={secondaryColor} strokeOpacity="0.55" />
              </g>
              {/* Minimal Via Points */}
              <circle cx="88" cy="40" r="2.8" fill="none" stroke={strokeColor} strokeWidth="1" />
              <circle cx="232" cy="72" r="2.8" fill="none" stroke={secondaryColor} strokeWidth="1" />
              <circle cx="104" cy="248" r="2.8" fill="none" stroke={strokeColor} strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#cad-tile-${uid})`} />
        </svg>
      )}

      {/* 2. Clean Cloud & Network Routing Grid */}
      {variant === 'rack-topology' && (
        <svg className={`h-full w-full ${baseOpacity}`} xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id={`rack-${uid}`} width="280" height="220" patternUnits="userSpaceOnUse">
              <path
                d="M 56 0 V 220 M 112 0 V 220 M 168 0 V 220 M 224 0 V 220 M 0 55 H 280 M 0 110 H 280 M 0 165 H 280"
                fill="none"
                stroke={minorGridColor}
                strokeWidth="0.75"
              />
              <g fill="none" stroke={strokeColor} strokeWidth="1.05">
                <path d="M 0 44 H 78 L 110 76 H 202 L 234 44 H 280" />
                <path d="M 0 176 H 66 L 98 144 H 214 L 246 176 H 280" stroke={secondaryColor} strokeOpacity="0.65" />
              </g>
              <path
                d="M 140 0 V 76 M 140 144 V 220"
                fill="none"
                stroke={secondaryColor}
                strokeWidth="0.95"
                strokeDasharray="4 5"
                strokeOpacity="0.6"
              />
              <circle cx="78" cy="44" r="3" fill="none" stroke={strokeColor} strokeWidth="1" />
              <circle cx="78" cy="44" r="1.3" fill={strokeColor} />
              <circle cx="202" cy="76" r="3" fill="none" stroke={secondaryColor} strokeWidth="1" />
              <circle cx="202" cy="76" r="1.3" fill={secondaryColor} />
              <circle cx="98" cy="144" r="3" fill="none" stroke={strokeColor} strokeWidth="1" />
              <circle cx="214" cy="144" r="3" fill="none" stroke={secondaryColor} strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#rack-${uid})`} />
        </svg>
      )}

      {/* 3. Calm Seamless Optical Data Waves */}
      {variant === 'neural-waves' && (
        <svg
          className={`h-full w-full animate-wave-drift ${baseOpacity}`}
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id={`wave-net-${uid}`} width="420" height="240" patternUnits="userSpaceOnUse">
              <path
                d="M 105 0 V 240 M 210 0 V 240 M 315 0 V 240"
                fill="none"
                stroke={minorGridColor}
                strokeWidth="0.75"
              />
              <g fill="none" stroke={strokeColor} strokeWidth="1.05">
                <path d="M 0 56 C 105 20, 210 92, 315 56 C 368 38, 394 47, 420 56" strokeOpacity="0.6" />
                <path d="M 0 116 C 105 74, 210 158, 315 116 C 368 95, 394 106, 420 116" stroke={secondaryColor} strokeOpacity="0.8" />
                <path d="M 0 178 C 105 142, 210 214, 315 178 C 368 160, 394 169, 420 178" strokeOpacity="0.52" />
              </g>
              <g fill="none" stroke={strokeColor} strokeWidth="0.95" strokeOpacity="0.55">
                <circle cx="105" cy="96" r="8" />
                <circle cx="210" cy="136" r="10" />
                <circle cx="315" cy="116" r="8" />
              </g>
              <g fill={secondaryColor} fillOpacity="0.75">
                <circle cx="105" cy="96" r="2.2" />
                <circle cx="210" cy="136" r="2.6" />
                <circle cx="315" cy="116" r="2.2" />
              </g>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#wave-net-${uid})`} />
        </svg>
      )}

      {/* 4. Minimal Optical Mesh & Registration Grid */}
      {variant === 'security-mesh' && (
        <svg className={`h-full w-full ${baseOpacity}`} xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id={`sec-${uid}`} width="280" height="240" patternUnits="userSpaceOnUse">
              <path
                d="M 40 0 V 240 M 80 0 V 240 M 120 0 V 240 M 160 0 V 240 M 200 0 V 240 M 240 0 V 240 M 0 40 H 280 M 0 80 H 280 M 0 120 H 280 M 0 160 H 280 M 0 200 H 280"
                fill="none"
                stroke={minorGridColor}
                strokeWidth="0.75"
              />
              <path
                d="M 135 0 H 145 M 140 -5 V 5 M 0 120 H 5 M 275 120 H 280"
                stroke={subtleGridColor}
                strokeWidth="0.95"
              />
              <g fill="none" stroke={strokeColor} strokeWidth="1.05">
                <path d="M 0 40 H 92 L 124 72 H 196 L 228 40 H 280" />
                <path d="M 0 200 H 64 L 96 168 H 184 L 216 200 H 280" stroke={secondaryColor} strokeOpacity="0.62" />
              </g>
              <g fill="none" stroke={secondaryColor} strokeWidth="0.95" strokeOpacity="0.65">
                <circle cx="140" cy="120" r="16" strokeDasharray="3 5" />
                <circle cx="140" cy="120" r="5" stroke={strokeColor} />
              </g>
              <circle cx="92" cy="40" r="2.8" fill="none" stroke={strokeColor} strokeWidth="1" />
              <circle cx="196" cy="72" r="2.8" fill="none" stroke={secondaryColor} strokeWidth="1" />
              <circle cx="96" cy="168" r="2.8" fill="none" stroke={strokeColor} strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#sec-${uid})`} />
        </svg>
      )}

      {/* 5. Streamlined Circuit Bus Conduit */}
      {variant === 'circuit-conduit' && (
        <svg className={`h-full w-full ${baseOpacity}`} xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id={`ckt-${uid}`} width="280" height="200" patternUnits="userSpaceOnUse">
              <path
                d="M 56 0 V 200 M 112 0 V 200 M 168 0 V 200 M 224 0 V 200 M 0 50 H 280 M 0 100 H 280 M 0 150 H 280"
                fill="none"
                stroke={minorGridColor}
                strokeWidth="0.75"
              />
              <g fill="none" stroke={strokeColor} strokeWidth="1.05">
                <path d="M 0 38 H 82 L 114 70 H 206 L 238 38 H 280" />
                <path d="M 0 162 H 58 L 90 130 H 190 L 222 162 H 280" stroke={secondaryColor} strokeOpacity="0.65" />
                <path d="M 140 0 V 70 M 140 130 V 200" strokeDasharray="4 5" strokeOpacity="0.55" />
              </g>
              <g fill="none" stroke={secondaryColor} strokeWidth="1">
                <circle cx="82" cy="38" r="3" />
                <circle cx="206" cy="70" r="3" />
                <circle cx="90" cy="130" r="3" />
                <circle cx="190" cy="130" r="3" />
              </g>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#ckt-${uid})`} />
        </svg>
      )}

      {/* 6. Precision Telemetry Horizon Grid */}
      {variant === 'telemetry-horizon' && (
        <svg className={`h-full w-full ${baseOpacity}`} xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id={`tel-${uid}`} width="240" height="180" patternUnits="userSpaceOnUse">
              <path
                d="M 48 0 V 180 M 96 0 V 180 M 144 0 V 180 M 192 0 V 180 M 0 45 H 240 M 0 90 H 240 M 0 135 H 240"
                fill="none"
                stroke={minorGridColor}
                strokeWidth="0.75"
              />
              <path
                d="M 0 90 H 240 M 120 0 V 180"
                fill="none"
                stroke={subtleGridColor}
                strokeWidth="0.9"
                strokeDasharray="6 6"
              />
              <circle cx="120" cy="90" r="32" fill="none" stroke={strokeColor} strokeWidth="0.95" strokeOpacity="0.6" />
              <circle cx="120" cy="90" r="14" fill="none" stroke={secondaryColor} strokeWidth="0.9" strokeDasharray="3 4" />
              <circle cx="120" cy="90" r="2.2" fill={secondaryColor} />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#tel-${uid})`} />
        </svg>
      )}
      </div>
    </div>
  );
};

interface WaveDividerProps {
  topColor: string;
  bottomColor: string;
  flip?: boolean;
  accentColor?: string;
}

/**
 * Sculpted multi-layer architectural wave bridging adjacent sections.
 * Uses silky SVG linear gradients for both the atmospheric crest wash and
 * a tapered specular hairline rim so transitions between deep luxury dark
 * surfaces read with effortless depth, clarity, and optical restraint.
 */
export const WaveDivider: React.FC<WaveDividerProps> = ({
  topColor,
  bottomColor,
  flip = false,
  accentColor = '#38BDF8',
}) => {
  const uid = useId().replace(/:/g, '');
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const backGroupRef = useRef<SVGGElement | null>(null);
  const midGroupRef = useRef<SVGGElement | null>(null);
  const frontGroupRef = useRef<SVGGElement | null>(null);
  const pointerBackRef = useRef<HTMLDivElement | null>(null);
  const pointerMidRef = useRef<HTMLDivElement | null>(null);
  const pointerFrontRef = useRef<HTMLDivElement | null>(null);
  const glintRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!wrapRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const dir = flip ? -1 : 1;
    const ctx = gsap.context(() => {
      if (backGroupRef.current) {
        gsap.fromTo(
          backGroupRef.current,
          { x: -64 * dir, scaleY: 0.9, transformOrigin: '50% 100%' },
          {
            x: 64 * dir,
            scaleY: 1.12,
            ease: 'none',
            scrollTrigger: {
              trigger: wrapRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.55,
            },
          }
        );
      }

      if (midGroupRef.current) {
        gsap.fromTo(
          midGroupRef.current,
          { x: 48 * dir, scaleY: 1.08, transformOrigin: '50% 100%' },
          {
            x: -48 * dir,
            scaleY: 0.92,
            ease: 'none',
            scrollTrigger: {
              trigger: wrapRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.45,
            },
          }
        );
      }

      if (frontGroupRef.current) {
        gsap.fromTo(
          frontGroupRef.current,
          { x: -24 * dir, scaleY: 0.95, transformOrigin: '50% 100%' },
          {
            x: 24 * dir,
            scaleY: 1.05,
            ease: 'none',
            scrollTrigger: {
              trigger: wrapRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.35,
            },
          }
        );
      }
    }, wrapRef);

    return () => ctx.revert();
  }, [flip]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = (e.clientX - rect.left) / Math.max(rect.width, 1);
    const ratioX = xPct - 0.5;
    const ratioY = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;

    if (pointerBackRef.current) {
      pointerBackRef.current.style.transform = `translate3d(${(ratioX * 30).toFixed(1)}px, ${(ratioY * 5).toFixed(1)}px, 0)`;
    }
    if (pointerMidRef.current) {
      pointerMidRef.current.style.transform = `translate3d(${(ratioX * -22).toFixed(1)}px, ${(ratioY * -4).toFixed(1)}px, 0)`;
    }
    if (pointerFrontRef.current) {
      pointerFrontRef.current.style.transform = `translate3d(${(ratioX * 12).toFixed(1)}px, ${(ratioY * 2.5).toFixed(1)}px, 0)`;
    }
    if (glintRef.current) {
      glintRef.current.style.opacity = '1';
      glintRef.current.style.transform = `translate3d(${(xPct * 100).toFixed(1)}%, 0, 0)`;
    }
  };

  const handlePointerLeave = () => {
    if (pointerBackRef.current) pointerBackRef.current.style.transform = 'translate3d(0, 0, 0)';
    if (pointerMidRef.current) pointerMidRef.current.style.transform = 'translate3d(0, 0, 0)';
    if (pointerFrontRef.current) pointerFrontRef.current.style.transform = 'translate3d(0, 0, 0)';
    if (glintRef.current) glintRef.current.style.opacity = '0';
  };

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative -my-px w-full overflow-hidden leading-none select-none"
      style={{ backgroundColor: topColor }}
    >
      {/* Interactive cursor-tracking subtle optical crest sheen */}
      <div
        ref={glintRef}
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-72 -ml-36 opacity-0 transition-opacity duration-300"
        style={{
          background:
            'radial-gradient(ellipse 60% 70% at 50% 58%, rgba(56,189,248,0.22), transparent 72%)',
        }}
      />

      <div className="relative h-16 w-full sm:h-24">
        {/* Layer 1: Atmospheric gradient crest veil */}
        <div
          ref={pointerBackRef}
          className="absolute inset-0 w-[118%] -mx-[9%] transition-transform duration-500 ease-out will-change-transform"
        >
          <svg
            viewBox="0 0 1440 96"
            preserveAspectRatio="none"
            className={`wave-ambient-slow block h-full w-full ${flip ? 'scale-x-[-1]' : ''}`}
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id={`wave-veil-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={accentColor} stopOpacity="0.24" />
                <stop offset="65%" stopColor={accentColor} stopOpacity="0.07" />
                <stop offset="100%" stopColor={bottomColor} stopOpacity="0" />
              </linearGradient>
            </defs>
            <g ref={backGroupRef}>
              <path
                d="M-240,46 C80,6 360,80 720,36 C1080,-4 1340,68 1680,28 L1680,96 L-240,96 Z"
                fill={`url(#wave-veil-${uid})`}
              />
            </g>
          </svg>
        </div>

        {/* Layer 2: Soft translucent counter-flowing architectural ridge */}
        <div
          ref={pointerMidRef}
          className="absolute inset-0 w-[116%] -mx-[8%] transition-transform duration-500 ease-out will-change-transform"
        >
          <svg
            viewBox="0 0 1440 96"
            preserveAspectRatio="none"
            className={`wave-ambient-mid block h-full w-full ${flip ? 'scale-x-[-1]' : ''}`}
            xmlns="http://www.w3.org/2000/svg"
          >
            <g ref={midGroupRef}>
              <path
                d="M-240,56 C120,86 460,18 820,54 C1140,82 1400,22 1680,50 L1680,96 L-240,96 Z"
                fill={bottomColor}
                fillOpacity="0.54"
              />
            </g>
          </svg>
        </div>

        {/* Layer 3: Solid foreground architectural wave + tapered specular horizon hairline */}
        <div
          ref={pointerFrontRef}
          className="absolute inset-0 w-[112%] -mx-[6%] transition-transform duration-500 ease-out will-change-transform"
        >
          <svg
            viewBox="0 0 1440 96"
            preserveAspectRatio="none"
            className={`wave-ambient-front block h-full w-full ${flip ? 'scale-x-[-1]' : ''}`}
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id={`wave-rim-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={accentColor} stopOpacity="0.06" />
                <stop offset="22%" stopColor={accentColor} stopOpacity="0.38" />
                <stop offset="50%" stopColor="#7DD3FC" stopOpacity="0.62" />
                <stop offset="78%" stopColor={accentColor} stopOpacity="0.38" />
                <stop offset="100%" stopColor={accentColor} stopOpacity="0.06" />
              </linearGradient>
            </defs>
            <g ref={frontGroupRef}>
              <path
                d="M-240,58 C180,90 520,24 900,58 C1180,82 1420,46 1680,42 L1680,96 L-240,96 Z"
                fill={bottomColor}
              />
              <path
                d="M-240,58 C180,90 520,24 900,58 C1180,82 1420,46 1680,42"
                fill="none"
                stroke={`url(#wave-rim-${uid})`}
                strokeWidth="1.75"
              />
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
};
