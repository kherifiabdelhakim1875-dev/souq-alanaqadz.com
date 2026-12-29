import React from 'react';

export interface LoadingSkeletonProps {
  variant?: 'page' | 'compact' | 'modal' | 'chart';
  label?: string;
}

export const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({
  variant = 'page',
  label,
}) => {
  if (variant === 'modal') {
    return (
      <div
        className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-stone-900/90 text-white text-xs font-bold shadow-lg border border-stone-700 flex items-center gap-2 pointer-events-none"
        dir="rtl"
        role="status"
        aria-live="polite"
      >
        <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
        <span>{label || 'جارٍ فتح النافذة...'}</span>
      </div>
    );
  }

  if (variant === 'chart') {
    return (
      <div className="space-y-6 mb-8" dir="rtl" aria-busy="true" aria-label="جارٍ تحميل الرسوم البيانية">
        <div className="bg-stone-900/80 border border-stone-800 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-stone-800">
            <div className="space-y-2">
              <div className="h-3.5 w-44 bg-stone-800 rounded animate-pulse" />
              <div className="h-5 w-72 max-w-full bg-stone-800/80 rounded animate-pulse" />
            </div>
            <div className="flex items-center gap-2">
              <div className="h-8 w-24 bg-stone-800 rounded-xl animate-pulse" />
              <div className="h-8 w-24 bg-stone-800 rounded-xl animate-pulse" />
            </div>
          </div>
          <div className="h-[250px] sm:h-[270px] bg-stone-950/60 border border-stone-800/80 rounded-xl flex items-center justify-center">
            <span className="text-xs font-bold text-stone-400">
              {label || 'جارٍ تحضير الرسوم البيانية التفاعلية...'}
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div
        className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3"
        dir="rtl"
        aria-busy="true"
      >
        <div className="flex items-center justify-between">
          <div className="h-4 w-48 bg-stone-200 rounded animate-pulse" />
          <div className="h-4 w-20 bg-stone-100 rounded animate-pulse" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="h-20 bg-stone-100 rounded-xl animate-pulse" />
          <div className="h-20 bg-stone-100 rounded-xl animate-pulse" />
          <div className="h-20 bg-stone-100 rounded-xl animate-pulse" />
        </div>
        <p className="text-center text-xs font-bold text-stone-500">
          {label || 'جارٍ تحميل الأداة التفاعلية...'}
        </p>
      </div>
    );
  }

  return (
    <div
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6"
      dir="rtl"
      aria-busy="true"
      role="status"
    >
      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
        <div className="h-5 w-48 bg-stone-200 rounded animate-pulse" />
        <div className="h-8 w-80 max-w-full bg-stone-100 rounded animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="h-28 bg-stone-100 rounded-xl animate-pulse" />
          <div className="h-28 bg-stone-100 rounded-xl animate-pulse" />
          <div className="h-28 bg-stone-100 rounded-xl animate-pulse" />
        </div>
      </div>
      <p className="text-center text-xs font-bold text-stone-500">
        {label || 'جارٍ تجهيز القسم الموحد...'}
      </p>
    </div>
  );
};
