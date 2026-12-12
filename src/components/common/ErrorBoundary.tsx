import React from 'react';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: React.ErrorInfo): void {
    // Error captured by boundary for graceful user recovery
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleGoHome = () => {
    window.history.pushState({}, '', '/');
    this.setState({ hasError: false });
    window.location.href = '/';
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isRtl =
      typeof document !== 'undefined'
        ? document.documentElement.lang !== 'en'
        : true;

    return (
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="flex min-h-screen items-center justify-center bg-[#040E1A] px-4 py-12 text-white"
      >
        <div className="w-full max-w-md rounded-2xl border border-white/12 bg-[#081B33] p-8 text-center shadow-[0_24px_60px_rgba(2,8,18,0.65)] space-y-5">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#38BDF8]/30 bg-[#1D72E8]/15 text-[#56B4FF]">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>

          <div className="space-y-2">
            <h1 className="text-xl font-bold text-white">
              {isRtl ? 'حدث خطأ غير متوقع في العرض' : 'Something Went Wrong'}
            </h1>
            <p className="text-sm leading-relaxed text-[#CBD5E1]">
              {isRtl
                ? 'نعتذر عن هذا الخلل المؤقت. يمكنك تحديث الصفحة أو العودة إلى الصفحة الرئيسية للمتابعة بسلاسة.'
                : 'We encountered an unexpected rendering issue. Please reload the page or return to the homepage to continue.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1D72E8] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#155CC0] transition-colors cursor-pointer min-h-[42px]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{isRtl ? 'تحديث الصفحة' : 'Reload Page'}</span>
            </button>

            <button
              type="button"
              onClick={this.handleGoHome}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-xs font-semibold text-[#E2E8F0] hover:border-[#56B4FF] hover:text-white transition-colors cursor-pointer min-h-[42px]"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              <span>{isRtl ? 'الصفحة الرئيسية' : 'Go Home'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
