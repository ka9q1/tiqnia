import React, { useEffect } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { HomePage } from './pages/HomePage';
import { ServicesPage } from './pages/ServicesPage';
import { ServiceDetailPage } from './pages/ServiceDetailPage';
import { ProjectsPage, ProjectDetailPage } from './pages/ProjectsPage';
import { ContactPage } from './pages/ContactPage';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { FloatingAdvisorWidget } from './components/advisor/FloatingAdvisorWidget';
import { registerLenisInstance } from './lib/smoothScroll';

gsap.registerPlugin(ScrollTrigger);

function AppRouter() {
  const { route, lowBandwidthMode, lang } = useApp();
  const progressBarRef = React.useRef<HTMLDivElement | null>(null);

  // Silky inertia smooth scrolling via Lenis + GSAP ScrollTrigger sync
  useEffect(() => {
    if (lowBandwidthMode) {
      registerLenisInstance(null);
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      registerLenisInstance(null);
      return;
    }

    const lenis = new Lenis({
      lerp: 0.085,
      duration: 1.15,
      smoothWheel: true,
      wheelMultiplier: 1.05,
      touchMultiplier: 1.25,
    });

    registerLenisInstance(lenis);
    lenis.on('scroll', ScrollTrigger.update);

    const raf = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    return () => {
      registerLenisInstance(null);
      gsap.ticker.remove(raf);
      lenis.destroy();
    };
  }, [lowBandwidthMode]);

  // GPU-composited hairline scroll progress bar
  useEffect(() => {
    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const el = progressBarRef.current;
      if (!el) return;
      const doc = document.documentElement;
      const maxScroll = Math.max(doc.scrollHeight - window.innerHeight, 1);
      const ratio = Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
      el.style.transform = `scaleX(${ratio.toFixed(4)})`;
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [route]);

  // Refresh ScrollTrigger cleanly after route changes or viewport resizes
  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    const t = window.setTimeout(() => ScrollTrigger.refresh(), 320);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(t);
    };
  }, [route]);

  let page: React.ReactNode;
  if (route === '/' || route === '' || route === '/about') {
    page = <HomePage />;
  } else if (route === '/services') {
    page = <ServicesPage />;
  } else if (route.startsWith('/services/')) {
    const slug = decodeURIComponent(route.replace('/services/', '').split('?')[0]);
    page = <ServiceDetailPage slug={slug} />;
  } else if (route === '/projects') {
    page = <ProjectsPage />;
  } else if (route.startsWith('/projects/')) {
    const slug = decodeURIComponent(route.replace('/projects/', '').split('?')[0]);
    page = <ProjectDetailPage slug={slug} />;
  } else if (route === '/contact') {
    page = <ContactPage />;
  } else {
    page = <HomePage />;
  }

  const routeGroupKey =
    route === '/' || route === '' || route === '/about' ? 'home' : route;

  return (
    <div className="min-h-screen flex flex-col">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2.5px] bg-transparent"
      >
        <div
          ref={progressBarRef}
          className={`h-full w-full bg-gradient-to-r from-[#1D72E8] via-[#56B4FF] to-[#93C5FD] will-change-transform ${
            lang === 'ar' ? 'origin-right' : 'origin-left'
          }`}
          style={{ transform: 'scaleX(0)' }}
        />
      </div>
      <Navbar />
      <main key={routeGroupKey} className="page-enter flex-1">
        {page}
      </main>
      <Footer />
      <FloatingAdvisorWidget />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppRouter />
      </AppProvider>
    </ErrorBoundary>
  );
}
