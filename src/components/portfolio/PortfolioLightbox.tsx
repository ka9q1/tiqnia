import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { SafeImage } from '../common/SafeImage';

export interface LightboxItem {
  title: string;
  subtitle?: string;
  category?: string;
  year?: string;
  client?: string;
  images: string[];
  initialIndex?: number;
  caseStudyHref?: string;
}

interface PortfolioLightboxProps {
  item: LightboxItem | null;
  isRtl: boolean;
  onClose: () => void;
  onOpenCaseStudy?: (href: string) => void;
}

export const PortfolioLightbox: React.FC<PortfolioLightboxProps> = ({
  item,
  isRtl,
  onClose,
  onOpenCaseStudy,
}) => {
  const [index, setIndex] = useState(0);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (item) {
      setIndex(Math.min(item.initialIndex || 0, Math.max(0, item.images.length - 1)));
    }
  }, [item]);

  useEffect(() => {
    if (!item) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    window.setTimeout(() => closeBtnRef.current?.focus(), 0);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && item.images.length > 1) {
        setIndex((prev) =>
          isRtl
            ? (prev - 1 + item.images.length) % item.images.length
            : (prev + 1) % item.images.length
        );
      } else if (e.key === 'ArrowLeft' && item.images.length > 1) {
        setIndex((prev) =>
          isRtl
            ? (prev + 1) % item.images.length
            : (prev - 1 + item.images.length) % item.images.length
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [item, isRtl, onClose]);

  if (!item || item.images.length === 0) return null;

  const activeSrc = item.images[index] || item.images[0];
  const hasMultiple = item.images.length > 1;
  const CaseArrow = isRtl ? ArrowLeft : ArrowRight;

  const goPrev = () =>
    setIndex((prev) => (prev - 1 + item.images.length) % item.images.length);
  const goNext = () =>
    setIndex((prev) => (prev + 1) % item.images.length);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      onClick={onClose}
      className="fixed inset-0 z-[100] flex flex-col justify-between bg-[#040E1A]/96 p-4 sm:p-8 text-white"
    >
      {/* Top Bar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4"
      >
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
          {item.category && <span className="font-semibold text-[#56B4FF]">{item.category}</span>}
          {item.year && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">{item.year}</span>
            </>
          )}
          {item.client && (
            <>
              <span aria-hidden="true">·</span>
              <span>{item.client}</span>
            </>
          )}
          {hasMultiple && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular text-white">
                {String(index + 1).padStart(2, '0')} / {String(item.images.length).padStart(2, '0')}
              </span>
            </>
          )}
        </div>

        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          aria-label={isRtl ? 'إغلاق المعاينة' : 'Close preview'}
          className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#56B4FF] transition-colors cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Main Media Frame */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative mx-auto my-4 flex w-full max-w-6xl flex-1 items-center justify-center overflow-hidden"
      >
        {hasMultiple && (
          <button
            type="button"
            onClick={goPrev}
            aria-label={isRtl ? 'الصورة السابقة' : 'Previous image'}
            className="absolute start-2 sm:start-4 z-10 inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 bg-[#040E1A]/85 text-white hover:border-[#56B4FF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#56B4FF] transition-colors cursor-pointer"
          >
            <ChevronLeft className={`h-5 w-5 ${isRtl ? 'rotate-180' : ''}`} />
          </button>
        )}

        <div className="max-h-[72vh] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#081B33] flex items-center justify-center">
          <SafeImage
            src={activeSrc}
            alt={item.title}
            className="max-h-[72vh] w-auto max-w-full object-contain"
          />
        </div>

        {hasMultiple && (
          <button
            type="button"
            onClick={goNext}
            aria-label={isRtl ? 'الصورة التالية' : 'Next image'}
            className="absolute end-2 sm:end-4 z-10 inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 bg-[#040E1A]/85 text-white hover:border-[#56B4FF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#56B4FF] transition-colors cursor-pointer"
          >
            <ChevronRight className={`h-5 w-5 ${isRtl ? 'rotate-180' : ''}`} />
          </button>
        )}
      </div>

      {/* Caption & Thumbnail Strip */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="mx-auto w-full max-w-6xl space-y-4 border-t border-white/10 pt-4"
      >
        {hasMultiple && (
          <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
            {item.images.map((src, i) => (
              <button
                key={`${src}-${i}`}
                type="button"
                onClick={() => setIndex(i)}
                className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg border transition-all ${
                  i === index
                    ? 'border-[#56B4FF] opacity-100'
                    : 'border-white/15 opacity-55 hover:opacity-90'
                }`}
              >
                <SafeImage src={src} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <h3 className="text-base sm:text-lg font-bold text-white">{item.title}</h3>
            {item.subtitle && (
              <p className="text-xs sm:text-sm text-[#CBD5E1] line-clamp-2">{item.subtitle}</p>
            )}
          </div>

          {item.caseStudyHref && onOpenCaseStudy && (
            <button
              type="button"
              onClick={() => {
                const target = item.caseStudyHref!;
                onClose();
                onOpenCaseStudy(target);
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1D72E8] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#155CC0] transition-colors min-h-[40px]"
            >
              <span>{isRtl ? 'قراءة دراسة الحالة كاملة' : 'Inspect Case Study'}</span>
              <CaseArrow className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
