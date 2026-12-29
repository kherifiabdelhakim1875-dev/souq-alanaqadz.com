import React from 'react';
import { ShieldCheck, AlertTriangle, Sparkles, CheckCircle2, Lock } from 'lucide-react';
import { PrePublishAuditReport } from '../utils/offlineContinuityEngine';

interface PrePublishAuditCardProps {
  audit: PrePublishAuditReport;
  onAutoFix?: () => void;
}

export const PrePublishAuditCard: React.FC<PrePublishAuditCardProps> = ({ audit, onAutoFix }) => {
  const hasAutoFixableIssues = audit.privacyFindings.length > 0 || audit.warnings.some((w) => w.field === 'phone');

  return (
    <div
      dir="rtl"
      data-testid="pre-publish-audit-card"
      className={`rounded-2xl border p-4 space-y-3 text-xs transition-colors ${
        !audit.canPublish
          ? 'bg-rose-50/80 border-rose-300'
          : audit.privacyFindings.length > 0 || audit.warnings.length > 0
          ? 'bg-amber-50/80 border-amber-300'
          : 'bg-emerald-50/75 border-emerald-200'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200/70 pb-2.5">
        <div className="flex items-center gap-2 font-black text-stone-950">
          <ShieldCheck
            className={`w-4 h-4 shrink-0 ${
              !audit.canPublish
                ? 'text-rose-600'
                : audit.passed
                ? 'text-emerald-700'
                : 'text-amber-700'
            }`}
          />
          <span>تدقيق الأرقام والمعلومات والخصوصية قبل النشر (القانون 18-05 و 18-07)</span>
        </div>
        <span
          className={`px-2.5 py-0.5 rounded-lg font-mono font-black tabular-nums text-[11px] ${
            !audit.canPublish
              ? 'bg-rose-600 text-white'
              : audit.passed
              ? 'bg-emerald-700 text-white'
              : 'bg-amber-400 text-stone-950'
          }`}
        >
          جاهزية النشر: {audit.score}%
        </span>
      </div>

      {/* Verified Numerical Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
        <div className="bg-white/90 rounded-xl border border-stone-200 p-2">
          <span className="text-stone-500 block">السعر / القطعة</span>
          <span className="font-black text-stone-950 tabular-nums">
            {audit.numbersSummary.impliedUnitPriceDZD.toLocaleString('ar-DZ')} د.ج
          </span>
        </div>
        <div className="bg-white/90 rounded-xl border border-stone-200 p-2">
          <span className="text-stone-500 block">صافي التاجر/الورشة</span>
          <span className="font-black text-emerald-800 tabular-nums">
            {audit.numbersSummary.merchantNetDZD.toLocaleString('ar-DZ')} د.ج
          </span>
        </div>
        <div className="bg-white/90 rounded-xl border border-stone-200 p-2">
          <span className="text-stone-500 block">حق المنصة والشركاء</span>
          <span className="font-black text-amber-800 tabular-nums">
            {audit.numbersSummary.platformFeeDZD.toLocaleString('ar-DZ')} د.ج ({audit.numbersSummary.commissionPercent}%)
          </span>
        </div>
        <div className="bg-white/90 rounded-xl border border-stone-200 p-2">
          <span className="text-stone-500 block">رصيد المنفعة المجتمعية</span>
          <span className="font-black text-stone-800 tabular-nums">
            {audit.numbersSummary.solidarityPartnerBenefitDZD.toLocaleString('ar-DZ')} د.ج (0.5%)
          </span>
        </div>
      </div>

      {/* Hard Blocking Errors */}
      {audit.hardErrors.length > 0 && (
        <div className="space-y-1.5">
          {audit.hardErrors.map((err, i) => (
            <div
              key={`${err.code}-${i}`}
              className="flex items-start gap-2 bg-white border border-rose-200 rounded-xl p-2.5 text-rose-950 font-bold"
            >
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <div>{err.messageAr}</div>
                {err.suggestionAr && (
                  <div className="text-[11px] font-medium text-rose-700 mt-0.5">{err.suggestionAr}</div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Privacy Redactions (Law 18-07) */}
      {audit.privacyFindings.length > 0 && (
        <div className="space-y-1.5">
          {audit.privacyFindings.map((item, i) => (
            <div
              key={`${item.code}-${i}`}
              className="flex items-start gap-2 bg-white border border-amber-300 rounded-xl p-2.5 text-amber-950 font-bold"
            >
              <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>{item.messageAr}</span>
            </div>
          ))}
        </div>
      )}

      {/* Non-blocking Warnings */}
      {audit.warnings.length > 0 && (
        <div className="space-y-1">
          {audit.warnings.map((w, i) => (
            <div
              key={`${w.code}-${i}`}
              className="flex items-start gap-2 bg-white/85 border border-amber-200 rounded-xl p-2 text-[11px] text-amber-950 font-semibold"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
              <span>{w.messageAr}</span>
            </div>
          ))}
        </div>
      )}

      {/* Clean pass or Auto-Fix */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
        <span className="text-stone-700 font-semibold flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
          <span>يُعرض فقط ما يخص التجارة والتنسيق وحق المنصة والشركاء مع إخفاء البيانات الخاصة (18-07).</span>
        </span>

        {hasAutoFixableIssues && onAutoFix && (
          <button
            type="button"
            onClick={onAutoFix}
            className="px-3 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-amber-300 font-black flex items-center gap-1.5 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>تصحيح الأرقام وحجب الخصوصية فوراً</span>
          </button>
        )}
      </div>
    </div>
  );
};
