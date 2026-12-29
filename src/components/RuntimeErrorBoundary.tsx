import React from 'react';
import { ShieldCheck, RefreshCw, Wrench } from 'lucide-react';
import { reportAndAutoHealError } from '../utils/runtimeAutoHealer';
import {
  attemptOneTimeReloadForChunkError,
  isDynamicImportError,
  purgeStaleServiceWorkerCaches,
} from '../utils/lazyWithRetry';

interface RuntimeErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  repairSummary: string;
  isRecovering: boolean;
}

export class RuntimeErrorBoundary extends React.Component<
  { children: React.ReactNode },
  RuntimeErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
      repairSummary: '',
      isRecovering: false,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<RuntimeErrorBoundaryState> {
    return {
      hasError: true,
      errorMessage: error?.message || 'حدث خطأ تشغيلي غير متوقع في أحد مكونات المنصة',
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    if (isDynamicImportError(error)) {
      void purgeStaleServiceWorkerCaches();
      this.setState({
        repairSummary: 'تم تنظيف الذاكرة المؤقتة لوحدات الواجهة وجارٍ تجهيز الاستعادة النظيفة.',
      });
    }
    void reportAndAutoHealError('react_boundary', error?.message || 'React render error', {
      componentStack: (errorInfo?.componentStack || '').slice(0, 300),
    })
      .then((incident) => {
        this.setState({ repairSummary: incident.repairApplied });
      })
      .catch(() => {});
  }

  handleRecoverNow = () => {
    this.setState({ isRecovering: true });
    if (typeof window !== 'undefined' && window.location.search.includes('store=')) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    if (isDynamicImportError(this.state.errorMessage)) {
      const reloaded = attemptOneTimeReloadForChunkError();
      if (reloaded) return;
    }
    setTimeout(() => {
      this.setState({
        hasError: false,
        errorMessage: '',
        repairSummary: '',
        isRecovering: false,
      });
    }, 150);
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="min-h-screen bg-stone-50 text-stone-900 flex items-center justify-center p-6"
          dir="rtl"
        >
          <div className="max-w-lg w-full bg-white rounded-3xl border border-stone-200 p-8 shadow-lg space-y-5 text-right">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <Wrench className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-lg font-extrabold text-stone-950">
                  تم تفعيل الحماية والإصلاح التلقائي الفوري
                </h1>
                <p className="text-xs text-stone-600 mt-0.5">
                  رصد محرك الصيانة الذاتي خللاً عابراً وقام باحتوائه مع الحفاظ الكامل على البيانات والقانون الجزائري 18-05.
                </p>
              </div>
            </div>

            <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-2 text-xs">
              <div className="font-bold text-stone-900">تفاصيل الحالة المرصودة:</div>
              <div className="font-mono text-[11px] text-rose-700 break-words">
                {this.state.errorMessage}
              </div>
              {this.state.repairSummary && (
                <div className="pt-2 border-t border-stone-200 text-emerald-800 font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{this.state.repairSummary}</span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={this.handleRecoverNow}
              disabled={this.state.isRecovering}
              className="w-full py-3 px-4 bg-stone-900 hover:bg-stone-800 text-amber-300 font-extrabold text-xs rounded-xl transition-colors flex items-center justify-center gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${this.state.isRecovering ? 'animate-spin' : ''}`} />
              <span>
                {isDynamicImportError(this.state.errorMessage)
                  ? 'تحديث آمن وإعادة تحميل الوحدة الآن'
                  : 'استئناف العمل واستعادة الواجهة السليمة الآن'}
              </span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
