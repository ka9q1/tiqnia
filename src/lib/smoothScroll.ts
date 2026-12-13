import type Lenis from 'lenis';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

let activeLenis: Lenis | null = null;

export function registerLenisInstance(instance: Lenis | null): void {
  activeLenis = instance;
}

export function smoothScrollToTop(immediate = false): void {
  if (typeof window === 'undefined') return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (activeLenis) {
    activeLenis.resize();
    activeLenis.scrollTo(0, {
      immediate: immediate || reduced,
      force: true,
      duration: immediate || reduced ? 0 : 0.75,
    });
    return;
  }
  window.scrollTo({
    top: 0,
    behavior: immediate || reduced ? 'auto' : 'smooth',
  });
}

export function smoothScrollToElement(targetId: string, customOffset?: number): boolean {
  if (typeof window === 'undefined' || !targetId) return false;
  const el = document.getElementById(targetId);
  if (!el) return false;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Compute dynamic navbar clearance so mobile two-row headers never clip the target top edge
  const headerEl = document.querySelector('header');
  const headerHeight = headerEl ? Math.ceil(headerEl.getBoundingClientRect().height) : 72;
  const offset = typeof customOffset === 'number' ? customOffset : -(headerHeight + 14);

  // Compute exact document-relative coordinate after syncing ScrollTrigger & Lenis dimensions
  ScrollTrigger.refresh();
  const exactTop = Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY + offset));

  if (activeLenis) {
    activeLenis.resize();
    activeLenis.scrollTo(exactTop, {
      immediate: reduced,
      force: true,
      duration: reduced ? 0 : 0.85,
      easing: (t: number) => 1 - Math.pow(1 - t, 4),
    });
    return true;
  }

  window.scrollTo({
    top: exactTop,
    behavior: reduced ? 'auto' : 'smooth',
  });
  return true;
}
